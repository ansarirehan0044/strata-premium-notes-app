import React, { useState, useEffect, useRef, useCallback } from 'react';
import { type Note } from '../types';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Trash2,
  Plus,
  Copy,
  Clipboard,
  ChevronDown,
  BarChart2,
  PieChart,
} from 'lucide-react';

const PALETTE = [
  '#C5A46D', // Muted Gold
  '#E8E5DE', // Bone
  '#A88954', // Deep Gold
  '#A3A3A3', // Silver Gray
  '#D4B684', // Light Gold
  '#6E7175', // Slate Charcoal
];

interface CellInfo {
  value: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  color?: string;
  bgColor?: string;
  fontSize?: string;
  fontFamily?: string;
}

interface SpreadsheetData {
  data: Record<string, CellInfo>;
  rowCount: number;
  colCount: number;
  colWidths?: Record<number, number>;
}

interface SpreadsheetEditorProps {
  note: Note;
  onUpdateNote: (note: Note) => void;
  darkMode: boolean;
}

const colToNumber = (col: string): number => {
  let num = 0;
  for (let i = 0; i < col.length; i++) num = num * 26 + (col.charCodeAt(i) - 64);
  return num;
};

export const numberToCol = (num: number): string => {
  let col = '';
  while (num > 0) {
    let rem = num % 26;
    if (rem === 0) {
      rem = 26;
      num = Math.floor(num / 26) - 1;
    } else num = Math.floor(num / 26);
    col = String.fromCharCode(rem + 64) + col;
  }
  return col;
};

const parseCellId = (id: string) => {
  const col = id.match(/[A-Z]+/)?.[0] || 'A';
  const row = parseInt(id.match(/\d+/)?.[0] || '1', 10);
  return { col, row, colNum: colToNumber(col) };
};

const getCellsInRange = (range: string): string[] => {
  const [start, end] = range.split(':');
  if (!start || !end) return [start];
  const s = parseCellId(start),
    e = parseCellId(end);
  const cells: string[] = [];
  for (let r = Math.min(s.row, e.row); r <= Math.max(s.row, e.row); r++)
    for (let c = Math.min(s.colNum, e.colNum); c <= Math.max(s.colNum, e.colNum); c++)
      cells.push(`${numberToCol(c)}${r}`);
  return cells;
};

export const evaluateFormula = (
  formula: string,
  cellData: Record<string, CellInfo>,
  visited: Set<string> = new Set()
): string => {
  if (!formula.startsWith('=')) return formula;
  try {
    const expr = formula.substring(1).toUpperCase().trim();
    const evalRange = (inner: string) => {
      const cells = getCellsInRange(inner);
      return cells.map((c) => {
        if (visited.has(c)) return 0;
        const newVisited = new Set(visited);
        newVisited.add(c);
        const v = cellData[c]?.value || '0';
        return parseFloat(v.startsWith('=') ? evaluateFormula(v, cellData, newVisited) : v) || 0;
      });
    };
    if (expr.startsWith('SUM(') && expr.endsWith(')'))
      return evalRange(expr.slice(4, -1)).reduce((a, b) => a + b, 0).toString();
    if (expr.startsWith('AVERAGE(') && expr.endsWith(')')) {
      const nums = evalRange(expr.slice(8, -1)).filter((n) => !isNaN(n));
      return nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2) : '0';
    }
    if (expr.startsWith('MAX(') && expr.endsWith(')'))
      return Math.max(...evalRange(expr.slice(4, -1))).toString();
    if (expr.startsWith('MIN(') && expr.endsWith(')'))
      return Math.min(...evalRange(expr.slice(4, -1))).toString();
    if (expr.startsWith('COUNT(') && expr.endsWith(')'))
      return evalRange(expr.slice(6, -1)).filter((n) => !isNaN(n)).length.toString();
    let e2 = expr.replace(/[A-Z]+\d+/g, (ref) => {
      if (visited.has(ref)) return '0';
      const cell = cellData[ref];
      if (!cell) return '0';
      const newVisited = new Set(visited);
      newVisited.add(ref);
      return cell.value?.startsWith('=') ? evaluateFormula(cell.value, cellData, newVisited) : cell.value || '0';
    });
    e2 = e2.replace(/[^0-9+\-*/().\s]/g, '');
    const result = Function(`"use strict"; return (${e2})`)();
    return result !== undefined ? result.toString() : '';
  } catch {
    return '#ERR!';
  }
};

export const exportToExcel = (
  cellData: Record<string, CellInfo>,
  rowCount: number,
  colCount: number,
  filename: string
) => {
  let xml = `<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:shapes-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n <Worksheet ss:Name="Notes Sheet">\n  <Table>`;
  for (let r = 1; r <= rowCount; r++) {
    xml += '\n   <Row>';
    for (let c = 1; c <= colCount; c++) {
      const id = `${numberToCol(c)}${r}`,
        cell = cellData[id],
        val = cell?.value || '';
      if (val.startsWith('=')) {
        const ev = evaluateFormula(val, cellData);
        xml += `\n    <Cell><Data ss:Type="${isNaN(+ev) ? 'String' : 'Number'}">${ev}</Data></Cell>`;
      } else {
        xml += `\n    <Cell><Data ss:Type="${isNaN(+val) || val === '' ? 'String' : 'Number'}">${val}</Data></Cell>`;
      }
    }
    xml += '\n   </Row>';
  }
  xml += '\n  </Table>\n </Worksheet>\n</Workbook>';
  const blob = new Blob([xml], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xls') ? filename : `${filename}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const SpreadsheetEditor: React.FC<SpreadsheetEditorProps> = ({ note, onUpdateNote }) => {
  const parsed: SpreadsheetData = (() => {
    try {
      return JSON.parse(note.content) as SpreadsheetData;
    } catch {
      return { data: {}, rowCount: 30, colCount: 10 };
    }
  })();

  const [cellData, setCellData] = useState<Record<string, CellInfo>>(parsed.data || {});
  const [rowCount, setRowCount] = useState(parsed.rowCount || 30);
  const [colCount, setColCount] = useState(parsed.colCount || 10);
  const [colWidths, setColWidths] = useState<Record<number, number>>(parsed.colWidths || {});

  const [selectedCell, setSelectedCell] = useState<string | null>(null);
  const [selectionRange, setSelectionRange] = useState<{ anchor: string; focus: string } | null>(null);
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [selectedCols, setSelectedCols] = useState<Set<number>>(new Set());
  const [allSelected, setAllSelected] = useState(false);

  const [isDraggingRange, setIsDraggingRange] = useState(false);
  const [dragAnchorCell, setDragAnchorCell] = useState<string | null>(null);

  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [formulaInput, setFormulaInput] = useState('');

  const [showCharts, setShowCharts] = useState(false);
  const [chartType, setChartType] = useState<'bar' | 'pie'>('bar');
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    type: 'cell' | 'row' | 'col';
    target: string | number;
  } | null>(null);
  const [clipboard, setClipboard] = useState<{
    cells: Record<string, CellInfo>;
    rows: number;
    cols: number;
  } | null>(null);

  const resizingCol = useRef<{ colNum: number; startX: number; startWidth: number } | null>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const lastSavedContentRef = useRef(note.content);
  const prevNoteIdRef = useRef(note.id);
  const stateRef = useRef({ cellData, rowCount, colCount, colWidths });

  useEffect(() => {
    stateRef.current = { cellData, rowCount, colCount, colWidths };
  }, [cellData, rowCount, colCount, colWidths]);

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      setIsDraggingRange(false);
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const { cellData: cData, rowCount: rCount, colCount: cCount, colWidths: cWidths } = stateRef.current;
      try {
        const parsedData = JSON.parse(note.content) as SpreadsheetData;
        const propSerialized = JSON.stringify({
          data: parsedData.data || {},
          rowCount: parsedData.rowCount || 30,
          colCount: parsedData.colCount || 10,
          colWidths: parsedData.colWidths || {},
        });
        const currentSerialized = JSON.stringify({
          data: cData,
          rowCount: rCount,
          colCount: cCount,
          colWidths: cWidths,
        });

        if (currentSerialized !== propSerialized) {
          const newContent = JSON.stringify({
            data: cData,
            rowCount: rCount,
            colCount: cCount,
            colWidths: cWidths,
          });
          lastSavedContentRef.current = newContent;
          onUpdateNote({
            ...note,
            content: newContent,
            updatedAt: new Date().toISOString(),
          });
        }
      } catch {
        // ignore
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [cellData, rowCount, colCount, colWidths, note, onUpdateNote]);

  useEffect(() => {
    const isNoteSwitch = prevNoteIdRef.current !== note.id;
    prevNoteIdRef.current = note.id;
    const isExternalChange = note.content !== lastSavedContentRef.current;

    if (isNoteSwitch || isExternalChange) {
      try {
        const parsedData = JSON.parse(note.content) as SpreadsheetData;
        setCellData(parsedData.data || {});
        setRowCount(parsedData.rowCount || 30);
        setColCount(parsedData.colCount || 10);
        setColWidths(parsedData.colWidths || {});
        lastSavedContentRef.current = note.content;

        if (isNoteSwitch) {
          setSelectedCell(null);
          setSelectionRange(null);
          setEditingCell(null);
          setFormulaInput('');
        }
      } catch {
        // ignore
      }
    }
  }, [note.content, note.id]);

  const saveState = useCallback(
    (
      data: Record<string, CellInfo>,
      rows: number,
      cols: number,
      widths: Record<number, number>,
      instant = false
    ) => {
      setCellData(data);
      setRowCount(rows);
      setColCount(cols);
      setColWidths(widths);

      if (instant) {
        const newContent = JSON.stringify({ data, rowCount: rows, colCount: cols, colWidths: widths });
        lastSavedContentRef.current = newContent;
        onUpdateNote({
          ...note,
          content: newContent,
          updatedAt: new Date().toISOString(),
        });
      }
    },
    [note, onUpdateNote]
  );

  const getSelectedCells = useCallback((): Set<string> => {
    if (allSelected) {
      const s = new Set<string>();
      for (let r = 1; r <= rowCount; r++)
        for (let c = 1; c <= colCount; c++) s.add(`${numberToCol(c)}${r}`);
      return s;
    }
    if (selectedRows.size > 0) {
      const s = new Set<string>();
      selectedRows.forEach((r) => {
        for (let c = 1; c <= colCount; c++) s.add(`${numberToCol(c)}${r}`);
      });
      return s;
    }
    if (selectedCols.size > 0) {
      const s = new Set<string>();
      selectedCols.forEach((cn) => {
        for (let r = 1; r <= rowCount; r++) s.add(`${numberToCol(cn)}${r}`);
      });
      return s;
    }
    if (selectionRange) {
      return new Set(getCellsInRange(`${selectionRange.anchor}:${selectionRange.focus}`));
    }
    if (selectedCell) return new Set([selectedCell]);
    return new Set();
  }, [allSelected, selectedRows, selectedCols, selectionRange, selectedCell, rowCount, colCount]);

  const selectedCells = getSelectedCells();

  const clearMultiSelection = () => {
    setSelectedRows(new Set());
    setSelectedCols(new Set());
    setAllSelected(false);
    setSelectionRange(null);
  };

  const handleCellClick = (cellId: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (e.shiftKey && selectedCell) {
      setSelectedRows(new Set());
      setSelectedCols(new Set());
      setAllSelected(false);
      setSelectionRange({ anchor: selectedCell, focus: cellId });
    } else if (!selectionRange || selectionRange.anchor === selectionRange.focus) {
      clearMultiSelection();
      setSelectedCell(cellId);
    }
    setFormulaInput(cellData[cellId]?.value || '');
    setEditingCell(null);
  };

  const handleCellMouseDown = (cellId: string, e: React.MouseEvent) => {
    if (e.button !== 0 || e.shiftKey) return;
    setIsDraggingRange(true);
    setDragAnchorCell(cellId);
    setSelectedCell(cellId);
    setSelectionRange({ anchor: cellId, focus: cellId });
    setFormulaInput(cellData[cellId]?.value || '');
    setEditingCell(null);
    setSelectedRows(new Set());
    setSelectedCols(new Set());
    setAllSelected(false);
  };

  const handleCellMouseEnter = (cellId: string) => {
    if (isDraggingRange && dragAnchorCell) {
      setSelectionRange({ anchor: dragAnchorCell, focus: cellId });
    }
  };

  const handleCellDoubleClick = (cellId: string) => {
    clearMultiSelection();
    setSelectedCell(cellId);
    setEditingCell(cellId);
    setFormulaInput(cellData[cellId]?.value || '');
  };

  const handleCellChange = (cellId: string, val: string) => {
    const updated = { ...cellData, [cellId]: { ...(cellData[cellId] || {}), value: val } };
    setCellData(updated);
    saveState(updated, rowCount, colCount, colWidths);
  };

  const applyFormulaOperator = (operator: string) => {
    if (!selectedCell) return;
    const match = selectedCell.match(/^([A-Z]+)([0-9]+)$/);
    if (!match) return;
    const colLetter = match[1];
    const rowNum = parseInt(match[2], 10);
    let startRow = 1;
    let endRow = rowNum - 1;
    if (endRow < 1) {
      startRow = rowNum + 1;
      endRow = rowNum + 4;
    }
    const formula = `=${operator}(${colLetter}${startRow}:${colLetter}${endRow})`;
    setFormulaInput(formula);
    handleCellChange(selectedCell, formula);
  };

  const handleRowHeaderClick = (rowNum: number, e: React.MouseEvent) => {
    setEditingCell(null);
    setSelectedCell(null);
    setSelectionRange(null);
    setSelectedCols(new Set());
    setAllSelected(false);
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      setSelectedRows((prev) => {
        const n = new Set(prev);
        n.has(rowNum) ? n.delete(rowNum) : n.add(rowNum);
        return n;
      });
    } else {
      setSelectedRows(new Set([rowNum]));
    }
    setFormulaInput('');
  };

  const handleColHeaderClick = (colNum: number, e: React.MouseEvent) => {
    setEditingCell(null);
    setSelectedCell(null);
    setSelectionRange(null);
    setSelectedRows(new Set());
    setAllSelected(false);
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      setSelectedCols((prev) => {
        const n = new Set(prev);
        n.has(colNum) ? n.delete(colNum) : n.add(colNum);
        return n;
      });
    } else {
      setSelectedCols(new Set([colNum]));
    }
    setFormulaInput('');
  };

  const handleSelectAll = () => {
    setAllSelected(true);
    setSelectedRows(new Set());
    setSelectedCols(new Set());
    setSelectedCell(null);
    setSelectionRange(null);
    setEditingCell(null);
  };

  const applyToSelection = (patch: Partial<CellInfo>) => {
    const targets =
      selectedCells.size > 0
        ? selectedCells
        : selectedCell
          ? new Set([selectedCell])
          : new Set<string>();
    if (targets.size === 0) return;
    const updated = { ...cellData };
    targets.forEach((id) => {
      updated[id] = { ...(updated[id] || { value: '' }), ...patch };
    });
    setCellData(updated);
    saveState(updated, rowCount, colCount, colWidths, true);
  };

  const toggleBold = () => applyToSelection({ bold: !(selectedCell && cellData[selectedCell]?.bold) });
  const toggleItalic = () => applyToSelection({ italic: !(selectedCell && cellData[selectedCell]?.italic) });
  const toggleUnderline = () =>
    applyToSelection({ underline: !(selectedCell && cellData[selectedCell]?.underline) });
  const setAlignment = (align: 'left' | 'center' | 'right') => applyToSelection({ align });
  const setCellColor = (color: string) => applyToSelection({ color });
  const setCellBgColor = (bgColor: string) => applyToSelection({ bgColor });
  const setCellFontSize = (fontSize: string) => applyToSelection({ fontSize });
  const setCellFontFamily = (fontFamily: string) => applyToSelection({ fontFamily });

  const clearCells = () => {
    const targets =
      selectedCells.size > 0
        ? selectedCells
        : selectedCell
          ? new Set([selectedCell])
          : new Set<string>();
    if (targets.size === 0) return;
    const updated = { ...cellData };
    targets.forEach((id) => {
      updated[id] = { ...(updated[id] || {}), value: '' };
    });
    setCellData(updated);
    setFormulaInput('');
    saveState(updated, rowCount, colCount, colWidths, true);
  };

  const copySelection = useCallback(() => {
    const targets = selectedCells;
    if (targets.size === 0) return;
    const ids = Array.from(targets);
    const minRow = Math.min(...ids.map((id) => parseCellId(id).row));
    const minCol = Math.min(...ids.map((id) => parseCellId(id).colNum));
    const copied: Record<string, CellInfo> = {};
    const maxRow = Math.max(...ids.map((id) => parseCellId(id).row));
    const maxCol = Math.max(...ids.map((id) => parseCellId(id).colNum));
    ids.forEach((id) => {
      if (cellData[id]) {
        const { row, colNum } = parseCellId(id);
        copied[`${numberToCol(colNum - minCol + 1)}${row - minRow + 1}`] = { ...cellData[id] };
      }
    });
    setClipboard({ cells: copied, rows: maxRow - minRow + 1, cols: maxCol - minCol + 1 });
  }, [selectedCells, cellData]);

  const pasteSelection = useCallback(() => {
    if (!clipboard || !selectedCell) return;
    const { row: startRow, colNum: startColNum } = parseCellId(selectedCell);
    const updated = { ...cellData };
    Object.entries(clipboard.cells).forEach(([relId, info]) => {
      const { row: relRow, colNum: relCol } = parseCellId(relId);
      const targetId = `${numberToCol(startColNum + relCol - 1)}${startRow + relRow - 1}`;
      updated[targetId] = { ...info };
    });
    setCellData(updated);
    saveState(updated, rowCount, colCount, colWidths, true);
  }, [clipboard, selectedCell, cellData, rowCount, colCount, colWidths, saveState]);

  const addRow = () => {
    const n = rowCount + 1;
    setRowCount(n);
    saveState(cellData, n, colCount, colWidths, true);
  };
  const addColumn = () => {
    const n = colCount + 1;
    setColCount(n);
    saveState(cellData, rowCount, n, colWidths, true);
  };

  const deleteRows = (rows: number[]) => {
    const sorted = [...rows].sort((a, b) => b - a);
    let data = { ...cellData };
    let newRowCount = rowCount;
    sorted.forEach((delRow) => {
      const updated: Record<string, CellInfo> = {};
      Object.entries(data).forEach(([id, info]) => {
        const { col, row } = parseCellId(id);
        if (row < delRow) updated[id] = info;
        else if (row > delRow) updated[`${col}${row - 1}`] = info;
      });
      data = updated;
      newRowCount--;
    });
    setCellData(data);
    setRowCount(Math.max(1, newRowCount));
    setSelectedRows(new Set());
    setSelectedCell(null);
    saveState(data, Math.max(1, newRowCount), colCount, colWidths, true);
  };

  const deleteCols = (cols: number[]) => {
    const sorted = [...cols].sort((a, b) => b - a);
    let data = { ...cellData };
    let newColCount = colCount;
    sorted.forEach((delCol) => {
      const updated: Record<string, CellInfo> = {};
      Object.entries(data).forEach(([id, info]) => {
        const { row, colNum } = parseCellId(id);
        if (colNum < delCol) updated[id] = info;
        else if (colNum > delCol) updated[`${numberToCol(colNum - 1)}${row}`] = info;
      });
      data = updated;
      newColCount--;
    });
    setCellData(data);
    setColCount(Math.max(1, newColCount));
    setSelectedCols(new Set());
    setSelectedCell(null);
    saveState(data, rowCount, Math.max(1, newColCount), colWidths, true);
  };

  const insertRowAbove = (rowNum: number) => {
    const updated: Record<string, CellInfo> = {};
    Object.entries(cellData).forEach(([id, info]) => {
      const { col, row } = parseCellId(id);
      updated[row < rowNum ? id : `${col}${row + 1}`] = info;
    });
    const n = rowCount + 1;
    setCellData(updated);
    setRowCount(n);
    saveState(updated, n, colCount, colWidths, true);
  };

  const insertColLeft = (colNum: number) => {
    const updated: Record<string, CellInfo> = {};
    Object.entries(cellData).forEach(([id, info]) => {
      const { row, colNum: cn } = parseCellId(id);
      updated[cn < colNum ? id : `${numberToCol(cn + 1)}${row}`] = info;
    });
    const n = colCount + 1;
    setCellData(updated);
    setColCount(n);
    saveState(updated, rowCount, n, colWidths, true);
  };

  const handleResizeMouseDown = (e: React.MouseEvent, colNum: number) => {
    e.preventDefault();
    e.stopPropagation();
    resizingCol.current = { colNum, startX: e.clientX, startWidth: colWidths[colNum] || 100 };
    const onMove = (ev: MouseEvent) => {
      if (!resizingCol.current) return;
      const delta = ev.clientX - resizingCol.current.startX;
      const newWidth = Math.max(48, resizingCol.current.startWidth + delta);
      setColWidths((prev) => ({ ...prev, [resizingCol.current!.colNum]: newWidth }));
    };
    const onUp = () => {
      if (resizingCol.current) {
        setColWidths((prev) => {
          saveState(cellData, rowCount, colCount, prev, true);
          return prev;
        });
      }
      resizingCol.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editingCell) return;

      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') return;

      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        copySelection();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        pasteSelection();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault();
        handleSelectAll();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !editingCell) {
        clearCells();
        setFormulaInput('');
        e.preventDefault();
        return;
      }

      if (!selectedCell) return;

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
        setEditingCell(selectedCell);
        handleCellChange(selectedCell, e.key);
        setFormulaInput(e.key);
        return;
      }

      const { row, colNum } = parseCellId(selectedCell);
      let nr = row,
        nc = colNum;

      if (e.key === 'ArrowUp') {
        nr = Math.max(1, row - 1);
        e.preventDefault();
      } else if (e.key === 'ArrowDown') {
        nr = Math.min(rowCount, row + 1);
        e.preventDefault();
      } else if (e.key === 'ArrowLeft') {
        nc = Math.max(1, colNum - 1);
        e.preventDefault();
      } else if (e.key === 'ArrowRight') {
        nc = Math.min(colCount, colNum + 1);
        e.preventDefault();
      } else if (e.key === 'Tab') {
        nc = Math.min(colCount, colNum + 1);
        e.preventDefault();
      } else if (e.key === 'Enter') {
        setEditingCell(selectedCell);
        e.preventDefault();
        return;
      } else return;

      if (nr !== row || nc !== colNum) {
        const next = `${numberToCol(nc)}${nr}`;
        clearMultiSelection();
        setSelectedCell(next);
        setFormulaInput(cellData[next]?.value || '');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedCell, editingCell, rowCount, colCount, cellData, copySelection, pasteSelection]);

  useEffect(() => {
    if (editingCell && inlineInputRef.current) {
      inlineInputRef.current.focus();
      inlineInputRef.current.select();
    }
  }, [editingCell]);

  useEffect(() => {
    const handler = () => setContextMenu(null);
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, []);

  const handleContextMenu = (e: React.MouseEvent, type: 'cell' | 'row' | 'col', target: string | number) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, type, target });
  };

  const activeCellInfo = selectedCell ? cellData[selectedCell] : null;

  const isCellInSelection = (cellId: string): boolean => {
    if (selectedCells.has(cellId)) return true;
    if (selectionRange) return getCellsInRange(`${selectionRange.anchor}:${selectionRange.focus}`).includes(cellId);
    return false;
  };

  const isRowSelected = (r: number) =>
    selectedRows.has(r) ||
    allSelected ||
    (selectionRange &&
      Array.from({ length: colCount }, (_, i) => `${numberToCol(i + 1)}${r}`).every((id) =>
        selectedCells.has(id)
      ));

  const isColSelected = (c: number) => selectedCols.has(c) || allSelected;

  const selectionLabel = (() => {
    if (allSelected) return 'All';
    if (selectedRows.size > 0) return `Row ${Array.from(selectedRows).join(', ')}`;
    if (selectedCols.size > 0) return Array.from(selectedCols).map(numberToCol).join(', ');
    if (selectionRange && selectionRange.anchor !== selectionRange.focus)
      return `${selectionRange.anchor}:${selectionRange.focus}`;
    return selectedCell || '--';
  })();

  const getSpreadsheetChartData = () => {
    const selectedIds = Array.from(selectedCells);
    if (selectedIds.length > 0) {
      const rows = selectedIds.map((id) => parseCellId(id).row);
      const cols = selectedIds.map((id) => parseCellId(id).colNum);
      const uniqueRows = Array.from(new Set(rows)).sort((a, b) => a - b);
      const uniqueCols = Array.from(new Set(cols)).sort((a, b) => a - b);

      if (uniqueCols.length >= 1) {
        const labelColNum = uniqueCols[0];
        const valColNum = uniqueCols[uniqueCols.length - 1];
        const items: { label: string; value: number }[] = [];

        uniqueRows.forEach((r) => {
          const labelCellId = `${numberToCol(labelColNum)}${r}`;
          const valCellId = `${numberToCol(valColNum)}${r}`;
          const labelStr = cellData[labelCellId]?.value || `Row ${r}`;
          const rawVal = cellData[valCellId]?.value || '0';
          const valNum = parseFloat(rawVal.startsWith('=') ? evaluateFormula(rawVal, cellData) : rawVal) || 0;
          items.push({ label: labelStr, value: valNum });
        });

        const filtered = items.filter((item) => !isNaN(item.value) && item.value !== 0);
        if (filtered.length > 0) return filtered;
      }
    }

    const items: { label: string; value: number }[] = [];
    for (let r = 1; r <= Math.min(rowCount, 15); r++) {
      const labelStr = cellData[`A${r}`]?.value;
      const rawVal = cellData[`B${r}`]?.value;
      if (labelStr && rawVal && labelStr.trim() !== '') {
        const valNum = parseFloat(rawVal.startsWith('=') ? evaluateFormula(rawVal, cellData) : rawVal) || 0;
        if (!isNaN(valNum)) {
          items.push({ label: labelStr, value: valNum });
        }
      }
    }

    if (items.length > 0) return items;

    return [
      { label: 'Q1', value: 40 },
      { label: 'Q2', value: 65 },
      { label: 'Q3', value: 25 },
      { label: 'Q4', value: 80 },
    ];
  };

  const renderSpreadsheetBarChart = () => {
    const chartData = getSpreadsheetChartData();
    const width = 240;
    const height = 180;
    const padL = 35;
    const padB = 25;
    const padT = 15;
    const padR = 10;

    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const maxVal = Math.max(...chartData.map((d) => d.value), 10);
    const getY = (val: number) => padT + (1 - val / maxVal) * chartH;
    const getX = (idx: number) => padL + (idx * chartW) / chartData.length;
    const colW = Math.max(8, chartW / chartData.length - 6);

    return (
      <svg width={width} height={height} className="overflow-visible select-none">
        <line x1={padL} y1={padT} x2={padL} y2={height - padB} stroke="#2B2E31" strokeWidth={1} />
        <line x1={padL} y1={height - padB} x2={width - padR} y2={height - padB} stroke="#2B2E31" strokeWidth={1} />
        {chartData.map((d, idx) => {
          const x = getX(idx) + 3;
          const y = getY(d.value);
          const h = Math.max(0, height - padB - y);
          const color = PALETTE[idx % PALETTE.length];

          return (
            <g key={`sbar-${idx}`} className="group/sbar">
              <rect x={x} y={y} width={colW} height={h} rx={0} fill={color} className="hover:opacity-85" />
              <text
                x={x + colW / 2}
                y={Math.max(y - 4, 10)}
                textAnchor="middle"
                className="text-[8px] font-mono font-bold fill-[#E8E5DE] opacity-0 group-hover/sbar:opacity-100 transition-opacity"
              >
                {d.value}
              </text>
              <text
                x={x + colW / 2}
                y={height - padB + 12}
                textAnchor="middle"
                className="text-[8px] font-mono fill-[#A3A3A3]"
              >
                {d.label.length > 5 ? d.label.substring(0, 4) + '..' : d.label}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  const renderSpreadsheetPieChart = () => {
    const chartData = getSpreadsheetChartData();
    const total = chartData.reduce((sum, d) => sum + d.value, 0) || 1;
    const width = 240;
    const height = 180;
    const cx = width / 2;
    const cy = height / 2;
    const radius = 60;

    let startAngle = 0;
    const slices = chartData.map((d, idx) => {
      const angle = (d.value / total) * 360;
      const endAngle = startAngle + angle;
      const color = PALETTE[idx % PALETTE.length];

      const radStart = ((startAngle - 90) * Math.PI) / 180;
      const radEnd = ((endAngle - 90) * Math.PI) / 180;
      const x1 = cx + radius * Math.cos(radStart);
      const y1 = cy + radius * Math.sin(radStart);
      const x2 = cx + radius * Math.cos(radEnd);
      const y2 = cy + radius * Math.sin(radEnd);

      const largeArcFlag = angle > 180 ? 1 : 0;
      const pathData = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
      startAngle = endAngle;

      return (
        <g key={`spie-${idx}`}>
          <path d={pathData} fill={color} stroke="#101112" strokeWidth={1.5} className="hover:opacity-85" />
          <title>
            {d.label}: {d.value} ({Math.round((d.value / total) * 100)}%)
          </title>
        </g>
      );
    });

    return (
      <div className="flex flex-col items-center gap-3">
        <svg width={width} height={height} className="overflow-visible select-none">
          {slices}
        </svg>
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 justify-center max-w-[230px]">
          {chartData.map((d, idx) => (
            <div key={`plegend-${idx}`} className="flex items-center gap-1.5 text-[10px] font-mono text-[#A3A3A3]">
              <span className="w-2 h-2" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} />
              <span className="truncate max-w-[56px]">{d.label}</span>
              <span>({Math.round((d.value / total) * 100)}%)</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const toolBtn = (active?: boolean) =>
    `h-8 px-2.5 border text-xs font-medium transition-colors cursor-pointer flex items-center justify-center ${
      active
        ? 'border-[#C5A46D] text-[#C5A46D] bg-[#C5A46D]/12'
        : 'border-[#2B2E31] bg-[#1C1E20] text-[#E8E5DE] hover:border-[#C5A46D]/60'
    }`;

  return (
    <div className="flex-1 h-full flex flex-col bg-[#101112] text-[#E8E5DE] select-none overflow-hidden" ref={gridRef}>
      {/* Spreadsheet Toolbar */}
      <div className="px-4 py-2 bg-[#151618] border-b border-[#2B2E31] flex items-center gap-1.5 flex-wrap shrink-0">
        <button onClick={toggleBold} title="Bold" className={`${toolBtn(activeCellInfo?.bold)} font-bold`}>
          B
        </button>
        <button onClick={toggleItalic} title="Italic" className={`${toolBtn(activeCellInfo?.italic)} italic`}>
          I
        </button>
        <button onClick={toggleUnderline} title="Underline" className={`${toolBtn(activeCellInfo?.underline)} underline`}>
          U
        </button>

        <div className="w-[1px] h-5 bg-[#2B2E31] mx-1" />

        <select
          onChange={(e) => setCellFontFamily(e.target.value)}
          value={activeCellInfo?.fontFamily || 'Inter'}
          className="h-8 px-2 border border-[#2B2E31] bg-[#1C1E20] text-[#E8E5DE] text-xs outline-none cursor-pointer"
        >
          {['Inter', 'Manrope', 'JetBrains Mono', 'Georgia', 'Arial'].map((f) => (
            <option key={f} value={f} className="bg-[#1C1E20]">
              {f}
            </option>
          ))}
        </select>

        <select
          onChange={(e) => setCellFontSize(e.target.value)}
          value={activeCellInfo?.fontSize || '12'}
          className="h-8 px-2 border border-[#2B2E31] bg-[#1C1E20] text-[#E8E5DE] text-xs outline-none cursor-pointer w-16"
        >
          {['10', '11', '12', '14', '16', '18', '20', '24'].map((s) => (
            <option key={s} value={s} className="bg-[#1C1E20]">
              {s}
            </option>
          ))}
        </select>

        <div className="w-[1px] h-5 bg-[#2B2E31] mx-1" />

        {(['left', 'center', 'right'] as const).map((align) => {
          const Icon = align === 'left' ? AlignLeft : align === 'center' ? AlignCenter : AlignRight;
          return (
            <button
              key={align}
              onClick={() => setAlignment(align)}
              title={`Align ${align}`}
              className={`h-8 w-8 border flex items-center justify-center transition-colors cursor-pointer ${
                (activeCellInfo?.align || 'left') === align
                  ? 'border-[#C5A46D] text-[#C5A46D] bg-[#C5A46D]/12'
                  : 'border-[#2B2E31] bg-[#1C1E20] text-[#A3A3A3] hover:text-[#E8E5DE]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          );
        })}

        <div className="w-[1px] h-5 bg-[#2B2E31] mx-1" />

        <select
          onChange={(e) => setCellColor(e.target.value)}
          value={activeCellInfo?.color || '#E8E5DE'}
          className="h-8 px-2 border border-[#2B2E31] bg-[#1C1E20] text-[#E8E5DE] text-xs outline-none cursor-pointer"
          title="Text Color"
        >
          <option value="#E8E5DE">Text: Bone</option>
          <option value="#C5A46D">Text: Gold</option>
          <option value="#A3A3A3">Text: Muted</option>
          <option value="#101112">Text: Black</option>
        </select>

        <select
          onChange={(e) => setCellBgColor(e.target.value)}
          value={activeCellInfo?.bgColor || ''}
          className="h-8 px-2 border border-[#2B2E31] bg-[#1C1E20] text-[#E8E5DE] text-xs outline-none cursor-pointer"
          title="Cell Background"
        >
          <option value="">Fill: None</option>
          <option value="#1C1E20">Fill: Surface</option>
          <option value="#26292C">Fill: Elevated</option>
          <option value="#2C2418">Fill: Gold Tint</option>
          <option value="#C5A46D">Fill: Gold Solid</option>
        </select>

        <div className="w-[1px] h-5 bg-[#2B2E31] mx-1" />

        <button onClick={clearCells} title="Clear selected cells" className={toolBtn()}>
          <Trash2 className="w-3.5 h-3.5 mr-1 text-[#A3A3A3]" /> Clear
        </button>
        <button onClick={copySelection} title="Copy (Ctrl+C)" className={toolBtn()}>
          <Copy className="w-3.5 h-3.5 mr-1 text-[#A3A3A3]" /> Copy
        </button>
        <button
          onClick={pasteSelection}
          title="Paste (Ctrl+V)"
          disabled={!clipboard}
          className={`${toolBtn()} disabled:opacity-40`}
        >
          <Clipboard className="w-3.5 h-3.5 mr-1 text-[#A3A3A3]" /> Paste
        </button>

        <div className="w-[1px] h-5 bg-[#2B2E31] mx-1" />

        <button onClick={addRow} className={toolBtn()}>
          <Plus className="w-3.5 h-3.5 mr-1 text-[#C5A46D]" /> Row
        </button>
        <button onClick={addColumn} className={toolBtn()}>
          <Plus className="w-3.5 h-3.5 mr-1 text-[#C5A46D]" /> Col
        </button>

        {selectedRows.size > 0 && (
          <button
            onClick={() => deleteRows(Array.from(selectedRows))}
            className="h-8 px-2.5 border border-[#C5A46D] text-[#C5A46D] bg-[#C5A46D]/10 text-xs cursor-pointer flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Row{selectedRows.size > 1 ? 's' : ''}
          </button>
        )}
        {selectedCols.size > 0 && (
          <button
            onClick={() => deleteCols(Array.from(selectedCols))}
            className="h-8 px-2.5 border border-[#C5A46D] text-[#C5A46D] bg-[#C5A46D]/10 text-xs cursor-pointer flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Col{selectedCols.size > 1 ? 's' : ''}
          </button>
        )}

        <div className="w-[1px] h-5 bg-[#2B2E31] mx-1" />

        <button onClick={() => setShowCharts(!showCharts)} className={toolBtn(showCharts)}>
          <BarChart2 className="w-3.5 h-3.5 mr-1.5 text-[#C5A46D]" /> Charts
        </button>
      </div>

      {/* Formula Bar */}
      <div className="px-4 py-2 bg-[#101112] border-b border-[#2B2E31] flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0 select-text">
        <div className="flex items-center gap-2">
          <div className="min-w-[68px] py-1 px-2 text-center text-[11px] font-mono font-semibold bg-[#1C1E20] border border-[#2B2E31] text-[#C5A46D] truncate">
            {selectionLabel}
          </div>
          <div className="text-xs font-mono font-semibold text-[#A3A3A3] italic px-1">fx</div>
        </div>

        <div className="flex flex-wrap gap-1">
          {['SUM', 'AVERAGE', 'COUNT', 'MAX', 'MIN'].map((op) => (
            <button
              key={op}
              type="button"
              disabled={!selectedCell}
              onClick={() => applyFormulaOperator(op)}
              className="px-2 py-1 bg-[#1C1E20] hover:border-[#C5A46D] border border-[#2B2E31] text-[10px] font-mono font-medium text-[#E8E5DE] transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
              title={`Calculate ${op} of cells above`}
            >
              {op}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Enter value or formula (=SUM, =AVERAGE, =MAX, =MIN, =COUNT...)"
          value={formulaInput}
          onChange={(e) => {
            setFormulaInput(e.target.value);
            if (selectedCell) handleCellChange(selectedCell, e.target.value);
          }}
          disabled={!selectedCell}
          className="flex-1 bg-[#1C1E20] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-1 text-xs font-mono outline-none text-[#E8E5DE] placeholder:text-[#6E7175] disabled:opacity-50"
        />
      </div>

      {/* Grid + Charts Split */}
      <div className="flex-1 flex overflow-hidden">
        <div
          className="flex-1 overflow-auto bg-[#101112]"
          onContextMenu={(e) => {
            if (selectedCell) handleContextMenu(e, 'cell', selectedCell);
          }}
        >
          <table className="border-collapse table-fixed w-max text-xs">
            <thead>
              <tr>
                <th
                  onClick={handleSelectAll}
                  className={`w-10 border border-[#2B2E31] sticky top-0 left-0 z-20 cursor-pointer transition-colors ${
                    allSelected ? 'bg-[#C5A46D]/20 text-[#C5A46D]' : 'bg-[#151618] hover:bg-[#1C1E20]'
                  }`}
                  title="Select All"
                >
                  <ChevronDown className="w-3 h-3 mx-auto text-[#A3A3A3]" />
                </th>
                {Array.from({ length: colCount }).map((_, c) => {
                  const colNum = c + 1;
                  const label = numberToCol(colNum);
                  const w = colWidths[colNum] || 100;
                  const active =
                    isColSelected(colNum) || (selectedCell ? parseCellId(selectedCell).colNum === colNum : false);
                  return (
                    <th
                      key={label}
                      style={{ width: w, minWidth: w, maxWidth: w }}
                      className={`relative border border-[#2B2E31] sticky top-0 z-10 text-center font-mono font-medium transition-colors cursor-pointer select-none ${
                        active
                          ? 'bg-[#C5A46D]/20 text-[#C5A46D]'
                          : 'bg-[#151618] text-[#A3A3A3] hover:bg-[#1C1E20] hover:text-[#E8E5DE]'
                      }`}
                      onClick={(e) => handleColHeaderClick(colNum, e)}
                      onContextMenu={(e) => handleContextMenu(e, 'col', colNum)}
                    >
                      <span className="px-2 py-1.5 block">{label}</span>
                      <div
                        className="absolute right-0 top-0 h-full w-1.5 cursor-col-resize hover:bg-[#C5A46D] z-10"
                        onMouseDown={(e) => handleResizeMouseDown(e, colNum)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: rowCount }).map((_, r) => {
                const rowNum = r + 1;
                const rowActive =
                  isRowSelected(rowNum) || (selectedCell ? parseCellId(selectedCell).row === rowNum : false);
                return (
                  <tr key={rowNum}>
                    <td
                      className={`w-10 border border-[#2B2E31] text-center font-mono text-[11px] sticky left-0 z-10 transition-colors cursor-pointer select-none ${
                        rowActive
                          ? 'bg-[#C5A46D]/20 text-[#C5A46D] font-semibold'
                          : 'bg-[#151618] text-[#A3A3A3] hover:bg-[#1C1E20] hover:text-[#E8E5DE]'
                      }`}
                      onClick={(e) => handleRowHeaderClick(rowNum, e)}
                      onContextMenu={(e) => handleContextMenu(e, 'row', rowNum)}
                    >
                      {rowNum}
                    </td>

                    {Array.from({ length: colCount }).map((_, c) => {
                      const colNum = c + 1;
                      const cellId = `${numberToCol(colNum)}${rowNum}`;
                      const cell = cellData[cellId];
                      const isSelected = selectedCell === cellId;
                      const isInSel = isCellInSelection(cellId);
                      const isEditing = editingCell === cellId;
                      const rawVal = cell?.value || '';
                      const evalVal = rawVal.startsWith('=') ? evaluateFormula(rawVal, cellData) : rawVal;
                      const w = colWidths[colNum] || 100;

                      return (
                        <td
                          key={cellId}
                          style={{
                            width: w,
                            minWidth: w,
                            maxWidth: w,
                            color: cell?.color || (cell?.bgColor === '#C5A46D' ? '#101112' : '#E8E5DE'),
                            backgroundColor: cell?.bgColor || undefined,
                            fontSize: cell?.fontSize ? `${cell.fontSize}px` : undefined,
                            fontFamily: cell?.fontFamily || undefined,
                          }}
                          className={`h-7 border border-[#2B2E31] relative overflow-hidden ${
                            cell?.bold ? 'font-bold' : ''
                          } ${cell?.italic ? 'italic' : ''} ${cell?.underline ? 'underline' : ''} ${
                            cell?.align === 'center'
                              ? 'text-center'
                              : cell?.align === 'right'
                                ? 'text-right'
                                : 'text-left'
                          } ${isSelected ? 'outline outline-2 outline-[#C5A46D] z-10' : ''} ${
                            isInSel && !isSelected ? 'bg-[#C5A46D]/12' : ''
                          } ${!isInSel && !cell?.bgColor ? 'bg-[#101112]' : ''}`}
                          onMouseDown={(e) => handleCellMouseDown(cellId, e)}
                          onMouseEnter={() => handleCellMouseEnter(cellId)}
                          onClick={(e) => handleCellClick(cellId, e)}
                          onDoubleClick={() => handleCellDoubleClick(cellId)}
                          onContextMenu={(e) => {
                            handleCellClick(cellId, e);
                            handleContextMenu(e, 'cell', cellId);
                          }}
                        >
                          {isEditing ? (
                            <input
                              ref={inlineInputRef}
                              type="text"
                              value={rawVal}
                              onChange={(e) => {
                                handleCellChange(cellId, e.target.value);
                                setFormulaInput(e.target.value);
                              }}
                              onBlur={() => setEditingCell(null)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  setEditingCell(null);
                                  const { col, row } = parseCellId(cellId);
                                  const next = `${col}${Math.min(rowCount, row + 1)}`;
                                  setTimeout(() => {
                                    setSelectedCell(next);
                                    setFormulaInput(cellData[next]?.value || '');
                                  }, 40);
                                  e.preventDefault();
                                } else if (e.key === 'Tab') {
                                  setEditingCell(null);
                                  const { colNum: cn, row } = parseCellId(cellId);
                                  const next = `${numberToCol(Math.min(colCount, cn + 1))}${row}`;
                                  setTimeout(() => {
                                    setSelectedCell(next);
                                    setFormulaInput(cellData[next]?.value || '');
                                  }, 40);
                                  e.preventDefault();
                                } else if (e.key === 'Escape') {
                                  setEditingCell(null);
                                  e.preventDefault();
                                }
                              }}
                              className="absolute inset-0 w-full h-full bg-[#1C1E20] text-[#E8E5DE] px-2 outline-none text-xs z-20"
                            />
                          ) : (
                            <span className="px-2 block pointer-events-none truncate leading-7">{evalVal}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Charts Sidebar */}
        {showCharts && (
          <div className="w-80 border-l border-[#2B2E31] bg-[#151618] p-5 flex flex-col overflow-y-auto shrink-0 select-none">
            <div className="flex items-center justify-between pb-3 border-b border-[#2B2E31] mb-4">
              <h4 className="font-semibold text-xs uppercase tracking-wider text-[#E8E5DE] flex items-center gap-1.5">
                <BarChart2 className="w-4 h-4 text-[#C5A46D]" /> Range Charts
              </h4>
              <button
                onClick={() => setShowCharts(false)}
                className="text-xs text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="flex border border-[#2B2E31] mb-4 bg-[#101112]">
              <button
                onClick={() => setChartType('bar')}
                className={`flex-1 py-1.5 text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  chartType === 'bar'
                    ? 'bg-[#C5A46D] text-[#101112] font-semibold'
                    : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" /> Bar
              </button>
              <button
                onClick={() => setChartType('pie')}
                className={`flex-1 py-1.5 text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 border-l border-[#2B2E31] ${
                  chartType === 'pie'
                    ? 'bg-[#C5A46D] text-[#101112] font-semibold'
                    : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
                }`}
              >
                <PieChart className="w-3.5 h-3.5" /> Distribution
              </button>
            </div>

            <p className="text-[11px] text-[#A3A3A3] mb-4 leading-relaxed">
              Range: <span className="text-[#C5A46D] font-mono font-semibold">{selectionLabel}</span>. Select a label
              column adjacent to numeric values to visualize live.
            </p>

            <div className="bg-[#1C1E20] p-4 border border-[#2B2E31] flex items-center justify-center min-h-[220px]">
              {chartType === 'bar' ? renderSpreadsheetBarChart() : renderSpreadsheetPieChart()}
            </div>
          </div>
        )}
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="fixed z-50 bg-[#1C1E20] border border-[#3A3E42] py-1 text-xs text-[#E8E5DE] min-w-[175px]"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              copySelection();
              setContextMenu(null);
            }}
            className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] flex items-center gap-2 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> Copy
          </button>
          {clipboard && (
            <button
              onClick={() => {
                pasteSelection();
                setContextMenu(null);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] flex items-center gap-2 cursor-pointer"
            >
              <Clipboard className="w-3.5 h-3.5" /> Paste
            </button>
          )}
          <button
            onClick={() => {
              clearCells();
              setContextMenu(null);
            }}
            className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Cell{selectedCells.size > 1 ? 's' : ''}
          </button>

          <div className="h-[1px] bg-[#2B2E31] my-1" />

          {(contextMenu.type === 'row' || contextMenu.type === 'cell') && (
            <>
              <button
                onClick={() => {
                  insertRowAbove(
                    contextMenu.type === 'row'
                      ? (contextMenu.target as number)
                      : parseCellId(contextMenu.target as string).row
                  );
                  setContextMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Insert Row Above
              </button>
              <button
                onClick={() => {
                  deleteRows([
                    contextMenu.type === 'row'
                      ? (contextMenu.target as number)
                      : parseCellId(contextMenu.target as string).row,
                  ]);
                  setContextMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-[#232629] text-[#A3A3A3] hover:text-[#E8E5DE] flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Row
              </button>
            </>
          )}

          {(contextMenu.type === 'col' || contextMenu.type === 'cell') && (
            <>
              <button
                onClick={() => {
                  insertColLeft(
                    contextMenu.type === 'col'
                      ? (contextMenu.target as number)
                      : parseCellId(contextMenu.target as string).colNum
                  );
                  setContextMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Insert Column Left
              </button>
              <button
                onClick={() => {
                  deleteCols([
                    contextMenu.type === 'col'
                      ? (contextMenu.target as number)
                      : parseCellId(contextMenu.target as string).colNum,
                  ]);
                  setContextMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-[#232629] text-[#A3A3A3] hover:text-[#E8E5DE] flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Column
              </button>
            </>
          )}

          <div className="h-[1px] bg-[#2B2E31] my-1" />
          <div className="px-3.5 py-1 text-[10px] font-mono text-[#6E7175]">
            {selectedCells.size} cell{selectedCells.size !== 1 ? 's' : ''} selected
          </div>
        </div>
      )}
    </div>
  );
};
