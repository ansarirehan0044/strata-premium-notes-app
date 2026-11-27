import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Unlock,
  Archive,
  Trash2,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  ImageIcon,
  Pencil,
  CheckSquare,
  Sparkles,
  Download,
  Pin,
  Trash,
  Plus,
  ListCheck,
  ChevronLeft,
  Keyboard,
  X,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Table as TableIcon,
  Settings,
  Send,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';
import { type Note, type ChecklistItem, type NoteSnapshot, type Category } from '../types';
import { SpreadsheetEditor, exportToExcel, numberToCol, evaluateFormula } from './SpreadsheetEditor';
import { TrackerEditor } from './TrackerEditor';
import { ExpenseEditor } from './ExpenseEditor';
import { generateText, type AIConfig } from '../utils/aiService';

const exportToWord = (title: string, htmlContent: string, filename: string) => {
  const content = `
    <html xmlns:o='urn:schemas-microsoft-xml-doc:office:office'
          xmlns:w='urn:schemas-microsoft-xml-doc:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <title>${title}</title>
      <style>
        body {
          font-family: 'Inter', 'Segoe UI', Arial, sans-serif;
          line-height: 1.65;
          margin: 1in;
        }
        h1 { font-size: 24pt; color: #101112; margin-bottom: 12pt; }
        h2 { font-size: 18pt; color: #1C1E20; margin-top: 18pt; margin-bottom: 6pt; }
        p { font-size: 11pt; margin-bottom: 6pt; }
        ul, ol { margin-bottom: 12pt; padding-left: 20pt; }
        li { font-size: 11pt; margin-bottom: 3pt; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 12pt; }
        th, td { border: 1px solid #ccc; padding: 8px; font-size: 10.5pt; text-align: left; }
        th { background-color: #f5f5f5; font-weight: bold; }
      </style>
    </head>
    <body>
      <h1>${title || 'Untitled Document'}</h1>
      <div>${htmlContent}</div>
    </body>
    </html>
  `;

  const blob = new Blob([content], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.doc') || filename.endsWith('.docx') ? filename : `${filename}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

interface NoteEditorProps {
  note: Note;
  onUpdateNote: (note: Note) => void;
  onDeleteNote: (id: string) => void;
  onArchiveNote: (id: string) => void;
  onToggleLock: (id: string) => void;
  onOpenDrawing: () => void;
  onCreateNewNote?: () => void;
  onRestoreNote?: (id: string) => void;
  onBackToHome?: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  categories: Category[];
}

export const NoteEditor: React.FC<NoteEditorProps> = ({
  note,
  onUpdateNote,
  onDeleteNote,
  onArchiveNote,
  onToggleLock,
  onOpenDrawing,
  onCreateNewNote,
  onRestoreNote,
  onBackToHome,
  darkMode,
  categories,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [downloadDropdownOpen, setDownloadDropdownOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

  // AI Panel & Output States
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiMode, setAiMode] = useState<'chat' | 'settings'>('chat');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string; id: string }>>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const [aiConfig, setAiConfig] = useState<AIConfig>(() => ({
    provider: (localStorage.getItem('aura_ai_provider') as 'gemini' | 'ollama') || 'gemini',
    apiKey: localStorage.getItem('aura_gemini_api_key') || '',
    ollamaUrl: localStorage.getItem('aura_ollama_url') || 'http://localhost:11434',
    ollamaModel: localStorage.getItem('aura_ollama_model') || 'llama3',
  }));

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [aiMessages, aiLoading]);

  const handleSaveAIConfig = (newConfig: AIConfig) => {
    setAiConfig(newConfig);
    localStorage.setItem('aura_ai_provider', newConfig.provider);
    localStorage.setItem('aura_gemini_api_key', newConfig.apiKey);
    localStorage.setItem('aura_ollama_url', newConfig.ollamaUrl);
    localStorage.setItem('aura_ollama_model', newConfig.ollamaModel);
  };

  // Formatting active states
  const [isBoldActive, setIsBoldActive] = useState(false);
  const [isItalicActive, setIsItalicActive] = useState(false);
  const [isUnderlineActive, setIsUnderlineActive] = useState(false);
  const [activeBlockType, setActiveBlockType] = useState<string>('p');

  // Inline AI Assist States
  const [aiAssistVisible, setAiAssistVisible] = useState(false);
  const [aiAssistPos, setAiAssistPos] = useState({ top: 0, left: 0 });
  const [selectedText, setSelectedText] = useState('');
  const [suggestedPrompts, setSuggestedPrompts] = useState<string[]>([]);
  const [promptLoading, setPromptLoading] = useState(false);
  const [aiDropdownOpen, setAiDropdownOpen] = useState(false);

  // Table Customizer State
  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [tableHasHeader, setTableHasHeader] = useState(true);
  const [tableBorderStyle, setTableBorderStyle] = useState<'solid' | 'dashed' | 'none'>('solid');
  const [tableHeaderTheme, setTableHeaderTheme] = useState<'charcoal' | 'gold' | 'midnight'>('gold');
  const [tableZebra, setTableZebra] = useState(false);

  // Slash Command States
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [slashIndex, setSlashIndex] = useState(0);

  const [localTitle, setLocalTitle] = useState(note?.title || '');
  const [localContent, setLocalContent] = useState(note?.content || '');

  const timerRef = useRef<any>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const recognitionRef = useRef<any | null>(null);

  const undoStackRef = useRef<string[]>([]);
  const redoStackRef = useRef<string[]>([]);
  const lastSavedContentRef = useRef(note?.content || '');
  const noteRef = useRef(note);

  useEffect(() => {
    noteRef.current = note;
  }, [note]);

  useEffect(() => {
    const handleGlobalClick = () => {
      setDownloadDropdownOpen(false);
      setSlashMenuOpen(false);
    };
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, []);

  useEffect(() => {
    const handleSelectionChange = () => {
      if (typeof window === 'undefined') return;
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
        if (!aiDropdownOpen) {
          setAiAssistVisible(false);
        }
        return;
      }

      const text = sel.toString().trim();
      if (text.length > 0 && text.length < 100) {
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        if (rect.width > 0 && rect.height > 0) {
          setAiAssistPos({
            top: rect.top + window.scrollY - 42,
            left: rect.left + window.scrollX + rect.width / 2,
          });
          setSelectedText(text);
          setAiAssistVisible(true);
        }
      } else if (!aiDropdownOpen) {
        setAiAssistVisible(false);
      }
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, [aiDropdownOpen]);

  useEffect(() => {
    if (note) {
      setLocalTitle(note.title);
      setLocalContent(note.content);
      setSaveStatus('saved');

      if (editorRef.current && editorRef.current.innerHTML !== note.content) {
        editorRef.current.innerHTML = note.content;
      }

      undoStackRef.current = [];
      redoStackRef.current = [];
      lastSavedContentRef.current = note.content;

      setAiPanelOpen(false);
      setSlashMenuOpen(false);
    }
  }, [note?.id]);

  useEffect(() => {
    if (note && editorRef.current && editorRef.current.innerHTML !== note.content) {
      editorRef.current.innerHTML = note.content;
      setLocalContent(note.content);
    }
  }, [note?.content]);

  useEffect(() => {
    if (note && note.title !== localTitle) {
      setLocalTitle(note.title);
    }
  }, [note?.title]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      if (synthRef.current) synthRef.current.cancel();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDownloadDropdownOpen(false);
        setSlashMenuOpen(false);
        setShortcutsModalOpen(false);
        setTablePickerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';

        rec.onstart = () => setIsRecording(true);
        rec.onend = () => setIsRecording(false);

        rec.onresult = (event: any) => {
          let finalTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            }
          }
          if (finalTranscript && editorRef.current) {
            const currentContent = editorRef.current.innerHTML;
            const updated =
              currentContent +
              (currentContent.endsWith(' ') || currentContent.length === 0 ? '' : ' ') +
              finalTranscript;
            editorRef.current.innerHTML = updated;
            setLocalContent(updated);
            onUpdateNote({
              ...noteRef.current,
              content: updated,
              updatedAt: new Date().toISOString(),
            });
          }
        };

        rec.onerror = (e: any) => {
          console.error('Speech recognition error', e);
        };

        recognitionRef.current = rec;
      }
    }
  }, []);

  if (!note) {
    return (
      <div className="flex-1 h-full flex flex-col items-center justify-center p-8 text-center text-[#A3A3A3] bg-[#101112] select-none">
        <h3 className="font-semibold text-base text-[#E8E5DE]">Select or Create a Note</h3>
        <p className="text-xs mt-1">Pick a document from the workspace or create a new one.</p>
      </div>
    );
  }

  const addHistorySnapshot = (updatedNote: Note) => {
    const currentHist = updatedNote.history || [];
    const lastSnapshot = currentHist[currentHist.length - 1];
    if (lastSnapshot && lastSnapshot.title === updatedNote.title && lastSnapshot.content === updatedNote.content) {
      return;
    }

    const newSnapshot: NoteSnapshot = {
      id: `snapshot-${Math.random().toString(36).substr(2, 9)}`,
      title: updatedNote.title,
      content: updatedNote.content,
      updatedAt: new Date().toISOString(),
    };

    const nextHist = [...currentHist, newSnapshot].slice(-10);
    onUpdateNote({
      ...updatedNote,
      history: nextHist,
    });
  };

  const pushToUndoStack = (html: string) => {
    if (html === lastSavedContentRef.current) return;
    undoStackRef.current.push(lastSavedContentRef.current);
    if (undoStackRef.current.length > 50) {
      undoStackRef.current.shift();
    }
    redoStackRef.current = [];
    lastSavedContentRef.current = html;
  };

  const sanitizeHtmlContent = (html: string): string => {
    const textOnly = html.replace(/&nbsp;/g, ' ').replace(/<[^>]*>/g, '').trim();
    if (!textOnly && !html.includes('<img') && !html.includes('<table')) {
      return '';
    }
    return html;
  };

  const generatePromptSuggestions = async (word: string) => {
    setPromptLoading(true);
    setAiDropdownOpen(true);
    try {
      const wordClean = word.toLowerCase();
      let suggestions = [
        `Write a detailed section about "${word}"`,
        `Create a step-by-step checklist for "${word}"`,
        `Summarize key concepts related to "${word}"`,
      ];

      if (wordClean.includes('onboard')) {
        suggestions = [
          'Write an onboarding email',
          'Create an onboarding checklist',
          'Summarize onboarding best practices',
        ];
      } else if (wordClean.includes('meeting') || wordClean.includes('sync')) {
        suggestions = [
          'Create a meeting agenda',
          'Write meeting minutes draft',
          'Draft follow-up action items',
        ];
      } else if (wordClean.includes('plan') || wordClean.includes('project')) {
        suggestions = [
          'Outline project timeline',
          'Draft project risk assessment',
          'Create project status update',
        ];
      } else if (wordClean.includes('expense') || wordClean.includes('cost')) {
        suggestions = [
          'Create expense policy guidelines',
          'Draft budget reduction ideas',
          'Summarize expense tracking best practices',
        ];
      }

      setSuggestedPrompts(suggestions);
    } catch (e) {
      console.error(e);
    } finally {
      setPromptLoading(false);
    }
  };

  const executeAiPrompt = (prompt: string) => {
    setAiPrompt(prompt);
    setAiPanelOpen(true);
    handleAIRequest(prompt);
    setAiDropdownOpen(false);
    setAiAssistVisible(false);
  };

  const updateActiveStates = () => {
    if (typeof document === 'undefined') return;
    setIsBoldActive(document.queryCommandState('bold'));
    setIsItalicActive(document.queryCommandState('italic'));
    setIsUnderlineActive(document.queryCommandState('underline'));

    let blockType = 'p';
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      let node = selection.getRangeAt(0).startContainer;
      while (node && node.nodeName !== 'DIV' && node.parentNode) {
        const name = node.nodeName.toLowerCase();
        if (['h1', 'h2', 'h3', 'p', 'blockquote', 'pre'].includes(name)) {
          blockType = name;
          break;
        }
        node = node.parentNode;
      }
    }
    setActiveBlockType(blockType);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocalTitle(val);
    setSaveStatus('saving');

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onUpdateNote({
        ...note,
        title: val,
        updatedAt: new Date().toISOString(),
      });
      setSaveStatus('saved');
    }, 400);
  };

  const saveTitleNow = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const updated = {
      ...note,
      title: localTitle,
      updatedAt: new Date().toISOString(),
    };
    onUpdateNote(updated);
    addHistorySnapshot(updated);
    setSaveStatus('saved');
  };

  const saveContentNow = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const rawHtml = editorRef.current?.innerHTML || '';
    const html = sanitizeHtmlContent(rawHtml);
    const updated = {
      ...note,
      content: html,
      updatedAt: new Date().toISOString(),
    };
    onUpdateNote(updated);
    addHistorySnapshot(updated);
    pushToUndoStack(html);
    setSaveStatus('saved');
  };

  const handleEditableInput = (e: React.FormEvent<HTMLDivElement>) => {
    const rawHtml = e.currentTarget.innerHTML;
    const html = sanitizeHtmlContent(rawHtml);
    setLocalContent(rawHtml);
    setSaveStatus('saving');
    updateActiveStates();

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const updated = {
        ...note,
        content: html,
        updatedAt: new Date().toISOString(),
      };
      onUpdateNote(updated);
      pushToUndoStack(html);
      setSaveStatus('saved');
    }, 400);

    const text = e.currentTarget.innerText;
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const textBeforeCursor = text.slice(0, range.startOffset);
      const words = textBeforeCursor.split(/\s/);
      const lastWord = words[words.length - 1];

      if (lastWord.startsWith('/')) {
        setSlashMenuOpen(true);
        setSlashQuery(lastWord.slice(1));
        setSlashIndex(0);
      } else {
        setSlashMenuOpen(false);
      }
    }
  };

  const handleEditableKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (slashMenuOpen && filteredCommands.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIndex((prev) => (prev + 1) % filteredCommands.length);
        return;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
        return;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeSlashCommand(filteredCommands[slashIndex].id);
        return;
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setSlashMenuOpen(false);
        return;
      }
    }

    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        applyFormat('bold');
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        applyFormat('italic');
      } else if (e.key.toLowerCase() === 'u') {
        e.preventDefault();
        applyFormat('underline');
      } else if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === '/') {
        e.preventDefault();
        setShortcutsModalOpen(true);
      } else if (e.key === '1') {
        e.preventDefault();
        applyFormat('formatBlock', 'h1');
      } else if (e.key === '2') {
        e.preventDefault();
        applyFormat('formatBlock', 'h2');
      } else if (e.key === '3') {
        e.preventDefault();
        applyFormat('formatBlock', 'h3');
      } else if (e.key === '0') {
        e.preventDefault();
        applyFormat('formatBlock', 'p');
      }
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      document.execCommand('insertText', false, '    ');
    }

    setTimeout(updateActiveStates, 10);
  };

  const applyFormat = (command: string, value: string = '') => {
    document.execCommand(command, false, value);
    const editorDiv = editorRef.current;
    if (editorDiv) {
      const rawHtml = editorDiv.innerHTML;
      const html = sanitizeHtmlContent(rawHtml);
      setLocalContent(rawHtml);
      onUpdateNote({
        ...note,
        content: html,
        updatedAt: new Date().toISOString(),
      });
      pushToUndoStack(html);
      updateActiveStates();
      setSaveStatus('saved');
    }
  };

  const handleUndo = () => {
    if (undoStackRef.current.length === 0) return;
    const editorDiv = editorRef.current;
    if (!editorDiv) return;

    const currentHtml = editorDiv.innerHTML;
    redoStackRef.current.push(currentHtml);

    const prevHtml = undoStackRef.current.pop()!;
    lastSavedContentRef.current = prevHtml;
    setLocalContent(prevHtml);
    editorDiv.innerHTML = prevHtml;

    onUpdateNote({
      ...note,
      content: prevHtml,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRedo = () => {
    if (redoStackRef.current.length === 0) return;
    const editorDiv = editorRef.current;
    if (!editorDiv) return;

    const currentHtml = editorDiv.innerHTML;
    undoStackRef.current.push(currentHtml);

    const nextHtml = redoStackRef.current.pop()!;
    lastSavedContentRef.current = nextHtml;
    setLocalContent(nextHtml);
    editorDiv.innerHTML = nextHtml;

    onUpdateNote({
      ...note,
      content: nextHtml,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const base64Data = reader.result as string;
        if (note.type === 'document') {
          const imgHtml = `<p><img src="${base64Data}" style="max-width: 100%; border-radius: 0px; margin: 12px 0; border: 1px solid #2B2E31;" /></p>`;
          applyFormat('insertHTML', imgHtml);
        } else {
          const updated = {
            ...note,
            image: base64Data,
            updatedAt: new Date().toISOString(),
          };
          onUpdateNote(updated);
          addHistorySnapshot(updated);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleSpeakAloud = () => {
    if (!synthRef.current) return;
    if (isPlayingAudio) {
      synthRef.current.cancel();
      setIsPlayingAudio(false);
    } else {
      const textToSpeak = `${noteRef.current.title}. ${editorRef.current?.innerText || ''}`;
      if (!textToSpeak.trim()) return;

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      utteranceRef.current = utterance;
      setIsPlayingAudio(true);
      synthRef.current.speak(utterance);
    }
  };

  const downloadNote = (format: 'txt' | 'md' | 'html' | 'pdf') => {
    const filename = `${note.title.toLowerCase().replace(/\s+/g, '-') || 'untitled'}.${format}`;
    const printScript = `
      <script>
        function startPrint() { window.print(); window.close(); }
        if (document.readyState === 'complete') { setTimeout(startPrint, 500); }
        else { window.addEventListener('load', function() { setTimeout(startPrint, 500); }); setTimeout(startPrint, 2500); }
      </script>
    `;

    if (format === 'pdf') {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert('Please allow popups to export as PDF.');
        return;
      }

      const rawText = editorRef.current?.innerText || '';
      const cleanText = rawText.trim();
      const isFullHtml = cleanText.toLowerCase().startsWith('<!doctype html>') || cleanText.toLowerCase().startsWith('<html');

      if (isFullHtml) {
        let finalHtml = rawText;
        finalHtml = finalHtml.toLowerCase().includes('</body>')
          ? finalHtml.replace(/<\/body>/i, `${printScript}</body>`)
          : finalHtml + printScript;
        printWindow.document.write(finalHtml);
      } else {
        const title = note.title || 'Untitled Note';
        let contentHtml = '';
        if (note.type === 'sheet') {
          try {
            const parsed = JSON.parse(note.content);
            const cells = parsed.data || {};
            const rows = parsed.rowCount || 30;
            const cols = parsed.colCount || 10;

            let tableHtml = '<table style="width:100%; border-collapse:collapse; margin-top:20px; border:1px solid #ddd; font-size:10px;">';
            tableHtml += '<thead><tr style="background-color:#f5f5f5;"><th style="border:1px solid #ddd; padding:6px; width:40px;"></th>';
            for (let c = 1; c <= cols; c++) {
              tableHtml += `<th style="border:1px solid #ddd; padding:6px; text-align:center; font-weight:bold;">${numberToCol(c)}</th>`;
            }
            tableHtml += '</tr></thead><tbody>';
            for (let r = 1; r <= rows; r++) {
              tableHtml += `<tr><td style="border:1px solid #ddd; padding:6px; text-align:center; font-weight:bold; background-color:#f9f9f9; width:40px;">${r}</td>`;
              for (let c = 1; c <= cols; c++) {
                const cellId = `${numberToCol(c)}${r}`;
                const cell = cells[cellId];
                const rawVal = cell ? cell.value : '';
                const val = rawVal.startsWith('=') ? evaluateFormula(rawVal, cells) : rawVal;
                tableHtml += `<td style="border:1px solid #ddd; padding:6px;">${val || ''}</td>`;
              }
              tableHtml += '</tr>';
            }
            tableHtml += '</tbody></table>';
            contentHtml = tableHtml;
          } catch {
            contentHtml = '<p>Spreadsheet Grid</p>';
          }
        } else if (note.type === 'tracker' || note.type === 'expense') {
          try {
            const parsed = JSON.parse(note.content);
            const report = parsed.aiReport || 'No analytics report generated.';
            contentHtml = report
              .split('\n')
              .map((line: string) => {
                if (line.startsWith('# ')) return `<h1>${line.slice(2)}</h1>`;
                if (line.startsWith('## ')) return `<h2>${line.slice(3)}</h2>`;
                if (line.startsWith('### ')) return `<h3>${line.slice(4)}</h3>`;
                if (line.startsWith('* ') || line.startsWith('- ')) return `<li>${line.slice(2)}</li>`;
                if (line.trim() === '') return '<br/>';
                return `<p>${line}</p>`;
              })
              .join('');
          } catch {
            contentHtml = '<p>Analytics Data</p>';
          }
        } else {
          contentHtml = editorRef.current?.innerHTML || '';
        }

        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>${title}</title>
            <style>
              body { font-family: 'Inter', sans-serif; padding: 40px; line-height: 1.65; color: #101112; background: #FFFFFF; }
              .note-title { font-size: 28px; font-weight: 700; margin-bottom: 24px; border-bottom: 2px solid #101112; padding-bottom: 12px; }
              img { max-width: 100%; max-height: 350px; margin: 16px 0; display: block; object-fit: contain; }
              pre { background: #F5F5F5; padding: 12px; font-family: monospace; font-size: 13px; border: 1px solid #ddd; }
              blockquote { border-left: 3px solid #C5A46D; padding-left: 16px; color: #555; font-style: italic; margin: 16px 0; }
            </style>
          </head>
          <body>
            <div class="note-title">${title}</div>
            ${note.drawing ? `<img src="${note.drawing}" alt="Drawing" />` : ''}
            ${note.image ? `<img src="${note.image}" alt="Attachment" />` : ''}
            <div>${contentHtml}</div>
            ${printScript}
          </body>
          </html>
        `);
      }
      printWindow.document.close();
      setDownloadDropdownOpen(false);
      return;
    }

    let content = '';
    if (format === 'md') {
      content = `# ${note.title}\n\n${editorRef.current?.innerText || ''}`;
    } else if (format === 'html') {
      const rawText = editorRef.current?.innerText || '';
      const cleanText = rawText.trim();
      const isFullHtml = cleanText.toLowerCase().startsWith('<!doctype html>') || cleanText.toLowerCase().startsWith('<html');
      content = isFullHtml
        ? rawText
        : `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${note.title}</title></head><body><h1>${note.title}</h1><div>${editorRef.current?.innerHTML || ''}</div></body></html>`;
    } else {
      content = `${note.title}\n\n${editorRef.current?.innerText || ''}`;
    }

    const mimeType = format === 'html' ? 'text/html' : 'text/plain';
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadDropdownOpen(false);
  };

  const toggleDictation = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }
    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      recognitionRef.current.start();
      setIsRecording(true);
    }
  };

  const toggleChecklistItem = (itemId: string) => {
    if (!note.checklist) return;
    const updated = note.checklist.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    onUpdateNote({ ...note, checklist: updated, updatedAt: new Date().toISOString() });
  };

  const addChecklistItem = () => {
    const newItem: ChecklistItem = {
      id: Math.random().toString(36).substr(2, 9),
      text: '',
      completed: false,
    };
    const updated = note.checklist ? [...note.checklist, newItem] : [newItem];
    onUpdateNote({ ...note, checklist: updated, updatedAt: new Date().toISOString() });
  };

  const updateChecklistItemText = (itemId: string, val: string) => {
    if (!note.checklist) return;
    const updated = note.checklist.map((item) => (item.id === itemId ? { ...item, text: val } : item));
    onUpdateNote({ ...note, checklist: updated, updatedAt: new Date().toISOString() });
  };

  const removeChecklistItem = (itemId: string) => {
    if (!note.checklist) return;
    const updated = note.checklist.filter((item) => item.id !== itemId);
    onUpdateNote({
      ...note,
      checklist: updated.length > 0 ? updated : undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleChecklistSupport = () => {
    if (note.checklist) {
      onUpdateNote({ ...note, checklist: undefined, updatedAt: new Date().toISOString() });
    } else {
      addChecklistItem();
    }
  };

  const removeImage = () => {
    onUpdateNote({ ...note, image: undefined, updatedAt: new Date().toISOString() });
  };

  const removeDrawing = () => {
    onUpdateNote({ ...note, drawing: undefined, updatedAt: new Date().toISOString() });
  };

  const executeSlashCommand = (cmd: string) => {
    const editorDiv = editorRef.current;
    if (!editorDiv) return;
    editorDiv.focus();

    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const textNode = range.startContainer;
      const offset = range.startOffset;
      if (textNode.nodeType === Node.TEXT_NODE) {
        const textVal = textNode.nodeValue || '';
        const slashIdx = textVal.lastIndexOf('/', offset - 1);
        if (slashIdx !== -1) {
          textNode.nodeValue = textVal.slice(0, slashIdx) + textVal.slice(offset);
          range.setStart(textNode, slashIdx);
          range.setEnd(textNode, slashIdx);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
    }

    let runSideAction: (() => void) | null = null;
    switch (cmd) {
      case 'h1':
        applyFormat('formatBlock', 'h1');
        break;
      case 'h2':
        applyFormat('formatBlock', 'h2');
        break;
      case 'todo':
        applyFormat(
          'insertHTML',
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;"><input type="checkbox" style="width:14px;height:14px;accent-color:#C5A46D;" />&nbsp;</div>'
        );
        break;
      case 'code':
        applyFormat(
          'insertHTML',
          '<pre style="background:#151618;padding:10px;border:1px solid #2B2E31;border-radius:0px;font-family:monospace;font-size:12px;"><code>Code...</code></pre>'
        );
        break;
      case 'quote':
        applyFormat(
          'insertHTML',
          '<blockquote style="border-left:2px solid #C5A46D;padding-left:12px;color:#A3A3A3;font-style:italic;">Quote...</blockquote>'
        );
        break;
      case 'draw':
        runSideAction = () => onOpenDrawing();
        break;
      case 'voice':
        runSideAction = () => toggleDictation();
        break;
      case 'ai':
        runSideAction = () => setAiPanelOpen(true);
        break;
      case 'wiki':
        applyFormat('insertHTML', '[[Note]]');
        break;
      default:
        break;
    }

    const rawHtml = editorDiv.innerHTML;
    const html = sanitizeHtmlContent(rawHtml);
    setLocalContent(rawHtml);
    onUpdateNote({ ...note, content: html, updatedAt: new Date().toISOString() });
    pushToUndoStack(html);
    setSlashMenuOpen(false);

    if (runSideAction) runSideAction();
  };

  const slashCommands = [
    { id: 'h1', name: 'Heading 1', desc: 'Section heading', icon: 'H1' },
    { id: 'h2', name: 'Heading 2', desc: 'Subheading', icon: 'H2' },
    { id: 'todo', name: 'Checklist Task', desc: 'Inline checkbox item', icon: 'CheckSquare' },
    { id: 'code', name: 'Code Block', desc: 'Monospace code snippet', icon: 'Code' },
    { id: 'quote', name: 'Quote Block', desc: 'Editorial blockquote', icon: 'Quote' },
    { id: 'wiki', name: 'Wiki Link [[Note]]', desc: 'Bidirectional note reference', icon: 'Split' },
    { id: 'draw', name: 'Sketch Canvas', desc: 'Open drawing studio', icon: 'Pencil' },
    { id: 'voice', name: 'Dictate Voice', desc: 'Transcribe speech to text', icon: 'Mic' },
    { id: 'ai', name: 'AI Copilot', desc: 'Open AI writing assistant', icon: 'Sparkles' },
  ];

  const filteredCommands = slashCommands.filter(
    (cmd) =>
      cmd.name.toLowerCase().includes(slashQuery.toLowerCase()) ||
      cmd.id.toLowerCase().includes(slashQuery.toLowerCase())
  );

  const markdownToHtml = (markdown: string): string => {
    let html = markdown.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    html = html.replace(/^### (.*$)/gim, '<h3 style="font-weight:600;color:#C5A46D;margin:10px 0 5px 0;">$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2 style="font-weight:600;margin:12px 0 6px 0;">$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1 style="font-weight:600;margin:15px 0 8px 0;">$1</h1>');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(
      /```([\s\S]*?)```/g,
      '<pre style="background:#151618;padding:10px;border:1px solid #2B2E31;border-radius:0px;font-family:monospace;font-size:0.9em;overflow-x:auto;margin:8px 0;"><code>$1</code></pre>'
    );
    html = html.replace(
      /`(.*?)`/g,
      '<code style="background:rgba(197,164,109,0.12);color:#C5A46D;padding:2px 4px;border-radius:0px;font-family:monospace;">$1</code>'
    );
    html = html.replace(
      /^- \[ \] (.*$)/gim,
      '<div style="display:flex;align-items:center;gap:8px;margin:4px 0;"><input type="checkbox" disabled style="pointer-events:none;accent-color:#C5A46D;" /> <span>$1</span></div>'
    );
    html = html.replace(
      /^- \[x\] (.*$)/gim,
      '<div style="display:flex;align-items:center;gap:8px;margin:4px 0;"><input type="checkbox" checked disabled style="pointer-events:none;accent-color:#C5A46D;" /> <span style="text-decoration:line-through;opacity:0.6;">$1</span></div>'
    );
    html = html.replace(
      /^\s*([-\*•])\s+(.*$)/gim,
      '<ul style="margin-left:20px;list-style-type:disc;margin-top:2px;margin-bottom:2px;"><li style="margin:2px 0;">$2</li></ul>'
    );
    html = html.replace(
      /^\s*(\d+)\.\s+(.*$)/gim,
      '<ol style="margin-left:20px;list-style-type:decimal;margin-top:4px;margin-bottom:4px;"><li value="$1" style="margin:2px 0;">$2</li></ol>'
    );

    const paragraphs = html.split(/\n\n+/);
    html = paragraphs
      .map((p) => {
        const trimmed = p.trim();
        if (!trimmed) return '';
        if (
          trimmed.startsWith('<h') ||
          trimmed.startsWith('<pre') ||
          trimmed.startsWith('<div') ||
          trimmed.startsWith('<li') ||
          trimmed.startsWith('<ul') ||
          trimmed.startsWith('<ol')
        ) {
          return trimmed;
        }
        return `<p style="margin-bottom:8px;">${trimmed.replace(/\n/g, '<br />')}</p>`;
      })
      .join('');

    html = html.replace(/<\/ul>\s*<ul[^>]*>/g, '');
    html = html.replace(/<\/ol>\s*<ol[^>]*>/g, '');
    return html;
  };

  const handleAIRequest = async (promptText: string, presetName?: string) => {
    if (!promptText.trim()) return;
    setAiLoading(true);
    setAiError(null);

    const userMsgId = `user-${Date.now()}`;
    const userMessage = presetName ? `[${presetName}] ${promptText}` : promptText;
    setAiMessages((prev) => [...prev, { sender: 'user', text: userMessage, id: userMsgId }]);
    if (!presetName) setAiPrompt('');

    try {
      const activeContent = editorRef.current?.innerHTML || note.content;
      const response = await generateText({
        config: aiConfig,
        prompt: promptText,
        noteContext: {
          title: localTitle,
          content: activeContent,
          type: note.type,
        },
      });

      const aiMsgId = `ai-${Date.now()}`;
      setAiMessages((prev) => [...prev, { sender: 'ai', text: response, id: aiMsgId }]);
    } catch (err: any) {
      setAiError(err.message || 'An unexpected error occurred.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleInsertAtCursor = (text: string) => {
    const htmlToInsert = markdownToHtml(text);
    if (editorRef.current) {
      editorRef.current.focus();
      try {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          range.deleteContents();
          const el = document.createElement('div');
          el.innerHTML = htmlToInsert;
          const frag = document.createDocumentFragment();
          let node;
          while ((node = el.firstChild)) {
            frag.appendChild(node);
          }
          range.insertNode(frag);
        } else {
          editorRef.current.innerHTML += htmlToInsert;
        }
      } catch {
        editorRef.current.innerHTML += htmlToInsert;
      }

      const rawHtml = editorRef.current.innerHTML;
      const html = sanitizeHtmlContent(rawHtml);
      setLocalContent(rawHtml);
      onUpdateNote({ ...note, content: html, updatedAt: new Date().toISOString() });
    }
  };

  const handleReplaceNoteContent = (text: string) => {
    const htmlToReplace = markdownToHtml(text);
    if (editorRef.current) {
      editorRef.current.innerHTML = htmlToReplace;
      setLocalContent(htmlToReplace);
      onUpdateNote({ ...note, content: htmlToReplace, updatedAt: new Date().toISOString() });
    }
  };

  const handleCopyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(`copied-${index}`);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const plainBodyText = localContent.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const wordCount = plainBodyText ? plainBodyText.split(/\s+/).length : 0;
  const charCount = plainBodyText.length;

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const typeLabel =
    note.type === 'document'
      ? 'DOCUMENT'
      : note.type === 'sheet'
        ? 'SPREADSHEET'
        : note.type === 'tracker'
          ? 'TRACKER'
          : note.type === 'expense'
            ? 'FINANCE'
            : 'NOTE';

  const headerBtnClass = (active?: boolean) =>
    `h-8 px-2.5 border text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
      active
        ? 'border-[#C5A46D] bg-[#C5A46D]/12 text-[#C5A46D]'
        : 'border-[#2B2E31] bg-[#1C1E20] text-[#A3A3A3] hover:text-[#E8E5DE] hover:border-[#3A3E42]'
    }`;

  const fmtBtnClass = (active?: boolean) =>
    `h-8 px-2.5 border text-xs font-medium transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
      active
        ? 'border-[#C5A46D] bg-[#C5A46D] text-[#101112] font-semibold'
        : 'border-[#2B2E31] bg-[#1C1E20] text-[#E8E5DE] hover:border-[#C5A46D]'
    }`;

  return (
    <div className="flex-1 h-full flex flex-col bg-[#101112] text-[#E8E5DE] relative overflow-hidden">
      {/* Minimal Functional Top Toolbar */}
      <header className="h-14 px-4 md:px-6 border-b border-[#2B2E31] bg-[#101112] flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBackToHome && (
            <button
              onClick={onBackToHome}
              className="h-8 px-3 border border-[#2B2E31] bg-[#1C1E20] hover:border-[#C5A46D] text-xs font-medium text-[#E8E5DE] transition-colors flex items-center gap-1 cursor-pointer shrink-0"
              title="Back to Workspace"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#C5A46D]" />
              <span className="hidden sm:inline">Workspace</span>
            </button>
          )}

          <span className="px-2 py-1 border border-[#C5A46D]/40 bg-[#C5A46D]/10 text-[10px] font-mono font-semibold text-[#C5A46D] tracking-wider shrink-0">
            {typeLabel}
          </span>

          {/* Folder Selector */}
          <select
            value={note.categoryId || ''}
            onChange={(e) =>
              onUpdateNote({
                ...note,
                categoryId: e.target.value || undefined,
                updatedAt: new Date().toISOString(),
              })
            }
            className="hidden sm:block h-8 px-2.5 border border-[#2B2E31] bg-[#1C1E20] text-xs text-[#A3A3A3] hover:text-[#E8E5DE] focus:border-[#C5A46D] outline-none cursor-pointer"
            title="Assign Folder"
          >
            <option value="">Uncategorized</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          {/* Save Status Indicator */}
          <div className="hidden md:flex items-center gap-1.5 pl-2 text-[11px] font-mono text-[#A3A3A3]">
            <span className={`w-1.5 h-1.5 ${saveStatus === 'saving' ? 'bg-[#C5A46D]' : 'bg-[#6E7175]'}`} />
            {saveStatus === 'saving' ? 'SAVING...' : `SAVED ${formatTime(note.updatedAt)}`}
          </div>
        </div>

        {/* Right Contextual Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() =>
              onUpdateNote({
                ...note,
                pinned: !note.pinned,
                updatedAt: new Date().toISOString(),
              })
            }
            className={headerBtnClass(note.pinned)}
            title={note.pinned ? 'Unpin' : 'Pin to Top'}
          >
            <Pin className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onToggleLock(note.id)}
            className={headerBtnClass(note.locked)}
            title={note.locked ? 'Locked Settings' : 'Lock Document'}
          >
            {note.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => onArchiveNote(note.id)}
            className={headerBtnClass(note.archived)}
            title={note.archived ? 'Unarchive' : 'Archive'}
          >
            <Archive className="w-3.5 h-3.5" />
          </button>

          {note.type !== 'sheet' && note.type !== 'tracker' && note.type !== 'expense' && (
            <button
              onClick={() => setAiPanelOpen(!aiPanelOpen)}
              className={`h-8 px-3 border text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                aiPanelOpen
                  ? 'bg-[#C5A46D] border-[#C5A46D] text-[#101112]'
                  : 'border-[#C5A46D]/60 bg-[#1C1E20] text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#101112]'
              }`}
              title="Toggle AI Copilot"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">AI Copilot</span>
            </button>
          )}

          {/* Export Dropdown */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setDownloadDropdownOpen(!downloadDropdownOpen);
              }}
              className={headerBtnClass(downloadDropdownOpen)}
              title="Export Document"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Export</span>
            </button>

            {downloadDropdownOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full right-0 mt-1 w-48 bg-[#1C1E20] border border-[#3A3E42] z-30 py-1 text-left"
              >
                <button
                  onClick={() => downloadNote('md')}
                  className="w-full text-left px-3.5 py-2 text-xs text-[#E8E5DE] hover:bg-[#232629] hover:text-[#C5A46D] cursor-pointer"
                >
                  Markdown (.md)
                </button>
                <button
                  onClick={() => downloadNote('txt')}
                  className="w-full text-left px-3.5 py-2 text-xs text-[#E8E5DE] hover:bg-[#232629] hover:text-[#C5A46D] cursor-pointer"
                >
                  Plain Text (.txt)
                </button>
                <button
                  onClick={() => downloadNote('html')}
                  className="w-full text-left px-3.5 py-2 text-xs text-[#E8E5DE] hover:bg-[#232629] hover:text-[#C5A46D] cursor-pointer"
                >
                  Web Page (.html)
                </button>
                <button
                  onClick={() => downloadNote('pdf')}
                  className="w-full text-left px-3.5 py-2 text-xs text-[#E8E5DE] hover:bg-[#232629] hover:text-[#C5A46D] cursor-pointer border-t border-[#2B2E31]"
                >
                  PDF Document (.pdf)
                </button>
                {note.type === 'document' && (
                  <button
                    onClick={() => {
                      exportToWord(localTitle, note.content, localTitle || 'Document');
                      setDownloadDropdownOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#C5A46D] hover:bg-[#232629] cursor-pointer border-t border-[#2B2E31]"
                  >
                    MS Word (.doc)
                  </button>
                )}
                {note.type === 'sheet' && (
                  <button
                    onClick={() => {
                      const parsed = JSON.parse(note.content);
                      exportToExcel(parsed.data, parsed.rowCount || 30, parsed.colCount || 10, localTitle || 'Spreadsheet');
                      setDownloadDropdownOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#C5A46D] hover:bg-[#232629] cursor-pointer border-t border-[#2B2E31]"
                  >
                    MS Excel (.xls)
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => setShortcutsModalOpen(true)}
            className={headerBtnClass()}
            title="Keyboard Shortcuts (Ctrl+/)"
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onDeleteNote(note.id)}
            className="h-8 px-2.5 border border-[#2B2E31] bg-[#1C1E20] text-[#A3A3A3] hover:text-[#E8E5DE] hover:border-[#C5A46D] transition-colors cursor-pointer flex items-center"
            title={note.deleted ? 'Delete Permanently' : 'Move to Trash'}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Specialized Editors vs Text/Document Editor */}
      {note.type === 'sheet' ? (
        <SpreadsheetEditor note={note} onUpdateNote={onUpdateNote} darkMode={darkMode} />
      ) : note.type === 'tracker' ? (
        <TrackerEditor note={note} onUpdateNote={onUpdateNote} darkMode={darkMode} />
      ) : note.type === 'expense' ? (
        <ExpenseEditor note={note} onUpdateNote={onUpdateNote} darkMode={darkMode} categories={categories} />
      ) : (
        <>
          {/* Functional Formatting & Tools Toolbar */}
          <div className="flex items-center gap-1.5 px-4 md:px-6 py-2 bg-[#151618] border-b border-[#2B2E31] text-xs select-none overflow-x-auto no-scrollbar shrink-0">
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormat('formatBlock', activeBlockType === 'h1' ? 'p' : 'h1')}
              className={fmtBtnClass(activeBlockType === 'h1')}
              title="Heading 1 (Ctrl+1)"
            >
              H1
            </button>
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormat('formatBlock', activeBlockType === 'h2' ? 'p' : 'h2')}
              className={fmtBtnClass(activeBlockType === 'h2')}
              title="Heading 2 (Ctrl+2)"
            >
              H2
            </button>
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormat('formatBlock', activeBlockType === 'h3' ? 'p' : 'h3')}
              className={fmtBtnClass(activeBlockType === 'h3')}
              title="Heading 3 (Ctrl+3)"
            >
              H3
            </button>

            <div className="w-[1px] h-5 bg-[#2B2E31] mx-1 shrink-0" />

            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormat('bold')}
              className={`${fmtBtnClass(isBoldActive)} font-bold`}
              title="Bold (Ctrl+B)"
            >
              B
            </button>
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormat('italic')}
              className={`${fmtBtnClass(isItalicActive)} italic`}
              title="Italic (Ctrl+I)"
            >
              I
            </button>
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormat('underline')}
              className={`${fmtBtnClass(isUnderlineActive)} underline`}
              title="Underline (Ctrl+U)"
            >
              U
            </button>

            {note.type === 'document' && (
              <>
                <div className="w-[1px] h-5 bg-[#2B2E31] mx-1 shrink-0" />

                <select
                  onChange={(e) => applyFormat('fontName', e.target.value)}
                  className="h-8 px-2.5 border border-[#2B2E31] bg-[#1C1E20] text-[#E8E5DE] text-xs outline-none cursor-pointer"
                  title="Font Family"
                >
                  <option value="Inter">Inter</option>
                  <option value="Manrope">Manrope</option>
                  <option value="Georgia">Georgia</option>
                  <option value="JetBrains Mono">Mono</option>
                </select>

                <select
                  onChange={(e) => applyFormat('fontSize', e.target.value)}
                  className="h-8 px-2.5 border border-[#2B2E31] bg-[#1C1E20] text-[#E8E5DE] text-xs outline-none cursor-pointer"
                  title="Font Size"
                >
                  <option value="3">12px</option>
                  <option value="2">10px</option>
                  <option value="4">14px</option>
                  <option value="5">18px</option>
                  <option value="6">24px</option>
                  <option value="7">32px</option>
                </select>

                <div className="w-[1px] h-5 bg-[#2B2E31] mx-1 shrink-0" />

                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyFormat('justifyLeft')}
                  className={`${fmtBtnClass()} w-8 px-0`}
                  title="Align Left"
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyFormat('justifyCenter')}
                  className={`${fmtBtnClass()} w-8 px-0`}
                  title="Align Center"
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyFormat('justifyRight')}
                  className={`${fmtBtnClass()} w-8 px-0`}
                  title="Align Right"
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyFormat('justifyFull')}
                  className={`${fmtBtnClass()} w-8 px-0`}
                  title="Justify"
                >
                  <AlignJustify className="w-3.5 h-3.5" />
                </button>

                <div className="w-[1px] h-5 bg-[#2B2E31] mx-1 shrink-0" />

                <select
                  onChange={(e) => applyFormat('foreColor', e.target.value)}
                  className="h-8 px-2.5 border border-[#2B2E31] bg-[#1C1E20] text-[#E8E5DE] text-xs outline-none cursor-pointer"
                  title="Text Color"
                >
                  <option value="#E8E5DE">Bone White</option>
                  <option value="#C5A46D">Muted Gold</option>
                  <option value="#A3A3A3">Silver Gray</option>
                  <option value="#D4B684">Light Gold</option>
                </select>

                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setTablePickerOpen((p) => !p)}
                  className={fmtBtnClass(tablePickerOpen)}
                  title="Insert Table"
                >
                  <TableIcon className="w-3.5 h-3.5 mr-1.5" /> Table
                </button>
              </>
            )}

            <div className="w-[1px] h-5 bg-[#2B2E31] mx-1 shrink-0" />

            {/* Media & Utility Controls */}
            <button
              onClick={toggleSpeakAloud}
              className={fmtBtnClass(isPlayingAudio)}
              title={isPlayingAudio ? 'Stop Reading' : 'Read Aloud'}
            >
              {isPlayingAudio ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={toggleDictation}
              className={fmtBtnClass(isRecording)}
              title={isRecording ? 'Stop Dictation' : 'Voice Dictation'}
            >
              {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>

            <label className={`${fmtBtnClass()} cursor-pointer`} title="Insert Image">
              <ImageIcon className="w-3.5 h-3.5" />
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>

            <button onClick={onOpenDrawing} className={fmtBtnClass()} title="Open Sketch Canvas">
              <Pencil className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={toggleChecklistSupport}
              className={fmtBtnClass(Boolean(note.checklist))}
              title="Toggle Checklist"
            >
              <CheckSquare className="w-3.5 h-3.5 mr-1" />
              <span className="hidden lg:inline">Tasks</span>
            </button>

            {onCreateNewNote && (
              <>
                <div className="w-[1px] h-5 bg-[#2B2E31] mx-1 shrink-0" />
                <button onClick={onCreateNewNote} className={fmtBtnClass()} title="Create New Document">
                  <Plus className="w-3.5 h-3.5 mr-1 text-[#C5A46D]" />
                  <span className="hidden lg:inline">New</span>
                </button>
              </>
            )}
          </div>

          {/* Writing Area */}
          {note.type === 'document' ? (
            <div className="flex-1 overflow-y-auto bg-[#101112] pt-8 px-4 md:px-8 pb-24 flex justify-center items-start">
              <div className="w-full max-w-[812px] min-h-[1000px] bg-[#1C1E20] border border-[#2B2E31] p-8 md:p-14 flex flex-col relative shrink-0">
                {note.deleted && onRestoreNote && (
                  <div className="mb-6 flex items-center justify-between gap-3 p-3.5 bg-[#101112] border border-[#C5A46D] text-xs text-[#E8E5DE]">
                    <span className="font-medium">This document is in the Trash.</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onRestoreNote(note.id)}
                        className="px-3 py-1 bg-[#C5A46D] text-[#101112] text-[11px] font-semibold uppercase cursor-pointer"
                      >
                        Restore
                      </button>
                      <button
                        onClick={() => onDeleteNote(note.id)}
                        className="px-3 py-1 border border-[#2B2E31] text-[#E8E5DE] text-[11px] font-semibold uppercase cursor-pointer"
                      >
                        Delete Permanently
                      </button>
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  value={localTitle}
                  onChange={handleTitleChange}
                  onBlur={saveTitleNow}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      editorRef.current?.focus();
                    }
                  }}
                  placeholder="Untitled Document"
                  className="w-full text-2xl md:text-3xl font-semibold tracking-tight text-[#E8E5DE] bg-transparent border-b border-[#2B2E31] pb-3 mb-6 outline-none placeholder:text-[#6E7175] shrink-0"
                />

                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={handleEditableInput}
                  onKeyDown={handleEditableKeyDown}
                  onBlur={saveContentNow}
                  onMouseUp={updateActiveStates}
                  onKeyUp={updateActiveStates}
                  onFocus={updateActiveStates}
                  onClick={updateActiveStates}
                  data-placeholder="Begin writing your document... (Type '/' for block commands)"
                  className="w-full flex-1 min-h-[500px] text-sm text-[#E8E5DE] bg-transparent border-none outline-none leading-[1.8] select-text note-editor-content max-w-none"
                />

                {note.checklist && (
                  <div className="border-t border-[#2B2E31] pt-5 mt-8 space-y-3 shrink-0">
                    <div className="flex items-center justify-between">
                      <h5 className="text-[10px] font-semibold text-[#C5A46D] uppercase tracking-wider flex items-center gap-1.5">
                        <ListCheck className="w-3.5 h-3.5" />
                        Document Tasks
                      </h5>
                      <span className="text-[10px] font-mono text-[#A3A3A3]">
                        {note.checklist.filter((item) => item.completed).length} / {note.checklist.length} Done
                      </span>
                    </div>

                    <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar">
                      {note.checklist.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 group">
                          <button
                            onClick={() => toggleChecklistItem(item.id)}
                            className={`w-4 h-4 flex items-center justify-center border transition-colors cursor-pointer ${
                              item.completed
                                ? 'bg-[#C5A46D] border-[#C5A46D] text-[#101112]'
                                : 'border-[#3A3E42] bg-[#101112] text-transparent hover:border-[#C5A46D]'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <input
                            type="text"
                            value={item.text}
                            onChange={(e) => updateChecklistItemText(item.id, e.target.value)}
                            placeholder="Task description..."
                            className={`flex-1 text-xs bg-transparent border-none outline-none p-0 ${
                              item.completed ? 'line-through text-[#6E7175]' : 'text-[#E8E5DE]'
                            }`}
                          />
                          <button
                            onClick={() => removeChecklistItem(item.id)}
                            className="p-1 text-[#6E7175] hover:text-[#E8E5DE] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Remove item"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={addChecklistItem}
                      className="text-xs font-medium text-[#C5A46D] hover:text-[#D4B684] transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add item
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto bg-[#101112] px-4 md:px-8 pt-8 pb-24 relative">
              <div className="max-w-[760px] mx-auto space-y-6 flex flex-col">
                {/* Slash Command Menu */}
                {slashMenuOpen && filteredCommands.length > 0 && (
                  <div className="w-64 bg-[#1C1E20] border border-[#3A3E42] z-30 max-h-60 overflow-y-auto py-1 text-xs select-none">
                    <div className="px-3.5 py-1.5 text-[10px] font-semibold text-[#6E7175] uppercase tracking-wider border-b border-[#2B2E31]">
                      Insert Block
                    </div>
                    {filteredCommands.map((cmd, idx) => (
                      <button
                        key={cmd.id}
                        onClick={() => executeSlashCommand(cmd.id)}
                        className={`w-full text-left px-3.5 py-2 flex items-center justify-between transition-colors cursor-pointer ${
                          slashIndex === idx
                            ? 'bg-[#C5A46D]/15 text-[#C5A46D]'
                            : 'text-[#E8E5DE] hover:bg-[#232629]'
                        }`}
                      >
                        <div>
                          <div className="font-medium text-xs">{cmd.name}</div>
                          <div className="text-[10px] text-[#A3A3A3] mt-0.5">{cmd.desc}</div>
                        </div>
                        <span className="text-[10px] font-mono bg-[#101112] border border-[#2B2E31] px-1.5 py-0.5 text-[#A3A3A3]">
                          /{cmd.id}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Deleted Banner */}
                {note.deleted && onRestoreNote && (
                  <div className="flex items-center justify-between gap-3 p-3.5 bg-[#1C1E20] border border-[#C5A46D] text-xs text-[#E8E5DE] select-none shrink-0">
                    <span className="font-medium">This note is currently in the Trash.</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onRestoreNote(note.id)}
                        className="px-3.5 py-1.5 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
                      >
                        Restore
                      </button>
                      <button
                        onClick={() => onDeleteNote(note.id)}
                        className="px-3.5 py-1.5 border border-[#2B2E31] hover:border-[#C5A46D] text-[#E8E5DE] text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
                      >
                        Delete Permanently
                      </button>
                    </div>
                  </div>
                )}

                {note.pinned && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#1C1E20] border border-[#C5A46D]/40 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#C5A46D] w-fit shrink-0">
                    <Pin className="w-3 h-3" />
                    Pinned
                  </div>
                )}

                {/* Title Input */}
                <input
                  type="text"
                  value={localTitle}
                  onChange={handleTitleChange}
                  onBlur={saveTitleNow}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      editorRef.current?.focus();
                    }
                  }}
                  placeholder="Untitled Note"
                  className="w-full text-3xl font-semibold tracking-tight text-[#E8E5DE] bg-transparent border-b border-[#2B2E31] pb-3 outline-none placeholder:text-[#6E7175] shrink-0"
                />

                {/* Attachments */}
                {(note.image || note.drawing) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 select-none shrink-0">
                    {note.image && (
                      <div className="relative group border border-[#2B2E31] bg-[#1C1E20] h-44">
                        <img src={note.image} alt="Uploaded attachment" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-[#101112]/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button
                            onClick={removeImage}
                            className="px-3 py-1.5 border border-[#C5A46D] bg-[#1C1E20] text-[#E8E5DE] text-xs flex items-center gap-1.5 hover:bg-[#C5A46D] hover:text-[#101112] cursor-pointer"
                          >
                            <Trash className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                    )}

                    {note.drawing && (
                      <div className="relative group border border-[#2B2E31] bg-[#1C1E20] h-44">
                        <img src={note.drawing} alt="Sketch attachment" className="w-full h-full object-contain" />
                        <div className="absolute inset-0 bg-[#101112]/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            onClick={onOpenDrawing}
                            className="px-3 py-1.5 bg-[#C5A46D] text-[#101112] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            onClick={removeDrawing}
                            className="px-3 py-1.5 border border-[#2B2E31] bg-[#1C1E20] text-[#E8E5DE] text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Main Content Editable */}
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={handleEditableInput}
                  onKeyDown={handleEditableKeyDown}
                  onBlur={saveContentNow}
                  onMouseUp={updateActiveStates}
                  onKeyUp={updateActiveStates}
                  onFocus={updateActiveStates}
                  onClick={updateActiveStates}
                  data-placeholder="Start writing... (Type '/' to insert headings, code blocks, quotes, or trigger AI)"
                  className="w-full flex-1 min-h-[340px] text-[15px] text-[#E8E5DE] bg-transparent border-none outline-none leading-[1.8] select-text note-editor-content"
                />

                {/* Checklist Block */}
                {note.checklist && (
                  <div className="border-t border-[#2B2E31] pt-5 space-y-3 shrink-0">
                    <div className="flex items-center justify-between">
                      <h5 className="text-[10px] font-semibold text-[#C5A46D] uppercase tracking-wider flex items-center gap-1.5">
                        <ListCheck className="w-3.5 h-3.5" />
                        Tasks
                      </h5>
                      <span className="text-[10px] font-mono text-[#A3A3A3]">
                        {note.checklist.filter((item) => item.completed).length} / {note.checklist.length} Done
                      </span>
                    </div>

                    <div className="space-y-2 max-h-52 overflow-y-auto no-scrollbar">
                      {note.checklist.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 group">
                          <button
                            onClick={() => toggleChecklistItem(item.id)}
                            className={`w-4 h-4 flex items-center justify-center border transition-colors cursor-pointer ${
                              item.completed
                                ? 'bg-[#C5A46D] border-[#C5A46D] text-[#101112]'
                                : 'border-[#3A3E42] bg-[#1C1E20] text-transparent hover:border-[#C5A46D]'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <input
                            type="text"
                            value={item.text}
                            onChange={(e) => updateChecklistItemText(item.id, e.target.value)}
                            placeholder="Task description..."
                            className={`flex-1 text-xs bg-transparent border-none outline-none p-0 ${
                              item.completed ? 'line-through text-[#6E7175]' : 'text-[#E8E5DE]'
                            }`}
                          />
                          <button
                            onClick={() => removeChecklistItem(item.id)}
                            className="p-1 text-[#6E7175] hover:text-[#E8E5DE] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Remove item"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={addChecklistItem}
                      className="text-xs font-medium text-[#C5A46D] hover:text-[#D4B684] transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add checklist item
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Subtle Editorial Status Footer */}
          <footer className="h-8 px-6 border-t border-[#2B2E31] bg-[#101112] flex items-center justify-between text-[11px] font-mono text-[#6E7175] shrink-0 select-none">
            <div className="flex items-center gap-4">
              <span>{wordCount} words</span>
              <span>{charCount} characters</span>
            </div>
            <div>
              {saveStatus === 'saving' ? (
                <span className="text-[#C5A46D]">Saving changes...</span>
              ) : (
                <span>All changes saved</span>
              )}
            </div>
          </footer>
        </>
      )}

      {/* Table Customizer Modal */}
      {tablePickerOpen && (
        <div
          onClick={() => setTablePickerOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101112]/80"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-80 bg-[#1C1E20] border border-[#3A3E42] p-5 flex flex-col gap-4 text-xs text-[#E8E5DE] select-none"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#2B2E31]">
              <p className="font-semibold text-xs uppercase tracking-wider">Insert Table</p>
              <button
                onClick={() => setTablePickerOpen(false)}
                className="p-1 text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">Rows</label>
                <div className="flex items-center gap-2">
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setTableRows((r) => Math.max(1, r - 1))}
                    className="w-7 h-7 border border-[#2B2E31] bg-[#101112] flex items-center justify-center hover:border-[#C5A46D] cursor-pointer font-bold"
                  >
                    −
                  </button>
                  <span className="flex-1 text-center font-mono font-semibold">{tableRows}</span>
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setTableRows((r) => Math.min(10, r + 1))}
                    className="w-7 h-7 border border-[#2B2E31] bg-[#101112] flex items-center justify-center hover:border-[#C5A46D] cursor-pointer font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">Columns</label>
                <div className="flex items-center gap-2">
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setTableCols((c) => Math.max(1, c - 1))}
                    className="w-7 h-7 border border-[#2B2E31] bg-[#101112] flex items-center justify-center hover:border-[#C5A46D] cursor-pointer font-bold"
                  >
                    −
                  </button>
                  <span className="flex-1 text-center font-mono font-semibold">{tableCols}</span>
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setTableCols((c) => Math.min(8, c + 1))}
                    className="w-7 h-7 border border-[#2B2E31] bg-[#101112] flex items-center justify-center hover:border-[#C5A46D] cursor-pointer font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="w-full overflow-auto">
              <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${tableCols}, 1fr)` }}>
                {Array.from({ length: Math.min(tableRows, 5) * tableCols }).map((_, i) => {
                  const row = Math.floor(i / tableCols);
                  const isHeader = tableHasHeader && row === 0;
                  const isZebra = tableZebra && !isHeader && row % 2 === 0;
                  const headerColors: Record<string, string> = {
                    charcoal: '#26292C',
                    gold: '#C5A46D',
                    midnight: '#101112',
                  };
                  return (
                    <div
                      key={i}
                      className="h-4 border"
                      style={{
                        backgroundColor: isHeader ? headerColors[tableHeaderTheme] : isZebra ? '#151618' : '#101112',
                        borderColor: tableBorderStyle === 'none' ? 'transparent' : '#2B2E31',
                        borderStyle: tableBorderStyle === 'dashed' ? 'dashed' : 'solid',
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">Header Row</span>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setTableHasHeader((h) => !h)}
                className={`px-3 py-1 border text-[10px] font-semibold uppercase cursor-pointer ${
                  tableHasHeader
                    ? 'bg-[#C5A46D] border-[#C5A46D] text-[#101112]'
                    : 'bg-[#101112] border-[#2B2E31] text-[#A3A3A3]'
                }`}
              >
                {tableHasHeader ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">Zebra Striping</span>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setTableZebra((z) => !z)}
                className={`px-3 py-1 border text-[10px] font-semibold uppercase cursor-pointer ${
                  tableZebra
                    ? 'bg-[#C5A46D] border-[#C5A46D] text-[#101112]'
                    : 'bg-[#101112] border-[#2B2E31] text-[#A3A3A3]'
                }`}
              >
                {tableZebra ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">Border Style</span>
              <div className="flex gap-1.5">
                {(['solid', 'dashed', 'none'] as const).map((style) => (
                  <button
                    key={style}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setTableBorderStyle(style)}
                    className={`flex-1 py-1.5 border text-[10px] font-semibold uppercase cursor-pointer ${
                      tableBorderStyle === style
                        ? 'border-[#C5A46D] text-[#C5A46D] bg-[#C5A46D]/10'
                        : 'border-[#2B2E31] text-[#A3A3A3]'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            {tableHasHeader && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">Header Theme</span>
                <div className="flex gap-1.5">
                  {(['gold', 'charcoal', 'midnight'] as const).map((theme) => (
                    <button
                      key={theme}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setTableHeaderTheme(theme)}
                      className={`flex-1 py-1.5 border text-[10px] font-semibold uppercase cursor-pointer ${
                        tableHeaderTheme === theme
                          ? 'border-[#C5A46D] text-[#C5A46D] bg-[#C5A46D]/10'
                          : 'border-[#2B2E31] text-[#A3A3A3]'
                      }`}
                    >
                      {theme}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const headerColors: Record<string, { bg: string; text: string }> = {
                  charcoal: { bg: '#26292C', text: '#E8E5DE' },
                  gold: { bg: '#C5A46D', text: '#101112' },
                  midnight: { bg: '#101112', text: '#C5A46D' },
                };
                const hc = headerColors[tableHeaderTheme];
                const borderAttr =
                  tableBorderStyle === 'none' ? 'border: none;' : `border: 1px ${tableBorderStyle} #2B2E31;`;

                let html = `<table style="width:100%;border-collapse:collapse;margin:12px 0;${tableBorderStyle !== 'none' ? 'border:1px ' + tableBorderStyle + ' #2B2E31;' : ''}">`;

                if (tableHasHeader) {
                  html += '<thead><tr>';
                  for (let c = 0; c < tableCols; c++) {
                    html += `<th style="${borderAttr}padding:8px 10px;font-weight:600;font-size:12px;background:${hc.bg};color:${hc.text};text-align:left;">Header ${c + 1}</th>`;
                  }
                  html += '</tr></thead>';
                }

                html += '<tbody>';
                const dataRows = tableHasHeader ? tableRows - 1 : tableRows;
                for (let r = 0; r < dataRows; r++) {
                  const rowBg = tableZebra && r % 2 === 1 ? 'background:#151618;' : '';
                  html += `<tr style="${rowBg}">`;
                  for (let c = 0; c < tableCols; c++) {
                    html += `<td style="${borderAttr}padding:7px 10px;font-size:12px;"> </td>`;
                  }
                  html += '</tr>';
                }
                html += '</tbody></table>';

                applyFormat('insertHTML', html);
                setTablePickerOpen(false);
              }}
              className="w-full py-2 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] font-semibold text-xs uppercase tracking-wider cursor-pointer"
            >
              Insert Table ({tableRows} × {tableCols})
            </button>
          </div>
        </div>
      )}

      {/* AI Copilot Side Drawer */}
      {aiPanelOpen && (
        <div className="absolute right-0 top-14 bottom-0 w-80 md:w-96 bg-[#151618] border-l border-[#2B2E31] z-30 p-5 flex flex-col text-[#E8E5DE]">
          <div className="flex items-center justify-between pb-3 border-b border-[#2B2E31] mb-4 shrink-0">
            <h4 className="font-semibold text-xs uppercase tracking-wider text-[#E8E5DE] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C5A46D]" />
              AI Copilot
            </h4>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAiMode((prev) => (prev === 'chat' ? 'settings' : 'chat'))}
                className="p-1.5 border border-[#2B2E31] hover:border-[#C5A46D] text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
                title="AI Settings"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setAiPanelOpen(false)}
                className="p-1.5 border border-[#2B2E31] hover:border-[#C5A46D] text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
                title="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {aiMode === 'settings' ? (
            <div className="flex-1 flex flex-col justify-between overflow-y-auto pr-1">
              <div className="space-y-4">
                <div>
                  <h5 className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3] mb-2">
                    AI Provider
                  </h5>
                  <div className="flex border border-[#2B2E31] bg-[#101112]">
                    <button
                      onClick={() => handleSaveAIConfig({ ...aiConfig, provider: 'gemini' })}
                      className={`flex-1 py-2 text-xs font-medium cursor-pointer ${
                        aiConfig.provider === 'gemini'
                          ? 'bg-[#C5A46D] text-[#101112] font-semibold'
                          : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
                      }`}
                    >
                      Gemini API
                    </button>
                    <button
                      onClick={() => handleSaveAIConfig({ ...aiConfig, provider: 'ollama' })}
                      className={`flex-1 py-2 text-xs font-medium cursor-pointer border-l border-[#2B2E31] ${
                        aiConfig.provider === 'ollama'
                          ? 'bg-[#C5A46D] text-[#101112] font-semibold'
                          : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
                      }`}
                    >
                      Local Ollama
                    </button>
                  </div>
                </div>

                {aiConfig.provider === 'gemini' ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">
                        Gemini API Key
                      </label>
                      <a
                        href="https://aistudio.google.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-[#C5A46D] hover:underline"
                      >
                        Get Key
                      </a>
                    </div>
                    <input
                      type="password"
                      placeholder="Paste your Gemini API key..."
                      value={aiConfig.apiKey}
                      onChange={(e) => handleSaveAIConfig({ ...aiConfig, apiKey: e.target.value })}
                      className="w-full text-xs p-2.5 border border-[#2B2E31] bg-[#101112] text-[#E8E5DE] outline-none focus:border-[#C5A46D]"
                    />
                    <p className="text-[11px] text-[#6E7175] leading-normal">
                      Saved locally in browser storage.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3] block mb-1">
                        Ollama API URL
                      </label>
                      <input
                        type="text"
                        placeholder="http://localhost:11434"
                        value={aiConfig.ollamaUrl}
                        onChange={(e) => handleSaveAIConfig({ ...aiConfig, ollamaUrl: e.target.value })}
                        className="w-full text-xs p-2.5 border border-[#2B2E31] bg-[#101112] text-[#E8E5DE] outline-none focus:border-[#C5A46D]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3] block mb-1">
                        Model Name
                      </label>
                      <input
                        type="text"
                        placeholder="llama3"
                        value={aiConfig.ollamaModel}
                        onChange={(e) => handleSaveAIConfig({ ...aiConfig, ollamaModel: e.target.value })}
                        className="w-full text-xs p-2.5 border border-[#2B2E31] bg-[#101112] text-[#E8E5DE] outline-none focus:border-[#C5A46D]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#2B2E31] mt-6">
                <button
                  onClick={() => setAiMode('chat')}
                  className="w-full py-2 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              {aiConfig.provider === 'gemini' && !aiConfig.apiKey ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                  <div className="w-10 h-10 border border-[#C5A46D] bg-[#101112] flex items-center justify-center text-[#C5A46D] mb-3">
                    <Settings className="w-5 h-5" />
                  </div>
                  <h5 className="font-semibold text-sm text-[#E8E5DE] mb-1">API Key Required</h5>
                  <p className="text-xs text-[#A3A3A3] mb-5 max-w-[220px] leading-relaxed">
                    Configure a Gemini API Key or switch to Local Ollama in settings.
                  </p>
                  <button
                    onClick={() => setAiMode('settings')}
                    className="px-4 py-2 bg-[#C5A46D] text-[#101112] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                  >
                    Configure Key
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                    {aiMessages.length === 0 ? (
                      <div className="py-4 space-y-4">
                        <div className="space-y-1">
                          <h5 className="font-semibold text-xs text-[#E8E5DE]">Quick Actions</h5>
                          <p className="text-[11px] text-[#A3A3A3]">
                            Select an action or ask a question about this document.
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {[
                            {
                              title: 'Summarize',
                              desc: 'Concise bullet summary.',
                              prompt: 'Summarize this note in 3-4 bullet points.',
                            },
                            {
                              title: 'Action Items',
                              desc: 'Extract checklist tasks.',
                              prompt:
                                'Create a list of action items / tasks based on this note. Format it as checklist checkboxes (- [ ] task).',
                            },
                            {
                              title: 'Refine Writing',
                              desc: 'Improve flow and clarity.',
                              prompt: 'Rewrite this note to improve its flow, structure, and professional tone.',
                            },
                            {
                              title: 'Expand Ideas',
                              desc: 'Generate next steps.',
                              prompt:
                                'Provide 5 expansion topics or next steps related to the topics discussed in this note.',
                            },
                          ].map((preset) => (
                            <button
                              key={preset.title}
                              onClick={() => handleAIRequest(preset.prompt, preset.title)}
                              className="p-3 text-left border border-[#2B2E31] hover:border-[#C5A46D] bg-[#1C1E20] transition-colors text-xs cursor-pointer"
                            >
                              <div className="font-semibold text-[#E8E5DE] mb-0.5">{preset.title}</div>
                              <div className="text-[10px] text-[#A3A3A3] line-clamp-2">{preset.desc}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4 pt-1">
                        {aiMessages.map((msg, index) => (
                          <div
                            key={msg.id}
                            className={`flex flex-col space-y-1.5 ${
                              msg.sender === 'user' ? 'items-end' : 'items-start'
                            }`}
                          >
                            <div className="text-[10px] font-mono uppercase text-[#A3A3A3]">
                              {msg.sender === 'user' ? 'You' : 'Copilot'}
                            </div>
                            <div
                              className={`p-3 text-xs max-w-[92%] leading-relaxed break-words border ${
                                msg.sender === 'user'
                                  ? 'bg-[#C5A46D] text-[#101112] border-[#C5A46D] font-medium'
                                  : 'bg-[#1C1E20] border-[#2B2E31] text-[#E8E5DE]'
                              }`}
                            >
                              {msg.sender === 'user' ? (
                                <p className="whitespace-pre-wrap">{msg.text}</p>
                              ) : (
                                <div
                                  className="max-w-none text-xs space-y-1.5"
                                  dangerouslySetInnerHTML={{ __html: markdownToHtml(msg.text) }}
                                />
                              )}
                            </div>

                            {msg.sender === 'ai' && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  onClick={() => handleCopyToClipboard(msg.text, index)}
                                  className="flex items-center gap-1 px-2 py-1 bg-[#1C1E20] border border-[#2B2E31] hover:border-[#C5A46D] text-[10px] text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
                                >
                                  {copiedIndex === `copied-${index}` ? (
                                    <>
                                      <Check className="w-3 h-3 text-[#C5A46D]" /> Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" /> Copy
                                    </>
                                  )}
                                </button>
                                <button
                                  onClick={() => handleInsertAtCursor(msg.text)}
                                  className="px-2 py-1 bg-[#1C1E20] border border-[#2B2E31] hover:border-[#C5A46D] text-[10px] text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
                                >
                                  Insert
                                </button>
                                <button
                                  onClick={() => handleReplaceNoteContent(msg.text)}
                                  className="px-2 py-1 bg-[#1C1E20] border border-[#2B2E31] hover:border-[#C5A46D] text-[10px] text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
                                >
                                  Replace
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {aiLoading && (
                      <div className="p-3 bg-[#1C1E20] border border-[#2B2E31] text-xs text-[#C5A46D] font-mono">
                        Generating response...
                      </div>
                    )}

                    {aiError && (
                      <div className="p-3 border border-[#C5A46D] bg-[#1C1E20] text-xs text-[#E8E5DE] space-y-2">
                        <div className="font-semibold text-[#C5A46D]">Request Failed</div>
                        <p className="text-[11px] text-[#A3A3A3]">{aiError}</p>
                        <button
                          onClick={() =>
                            handleAIRequest(aiMessages[aiMessages.length - 1]?.text || aiPrompt || 'Retry')
                          }
                          className="flex items-center gap-1 px-2.5 py-1 border border-[#2B2E31] hover:border-[#C5A46D] text-[10px] font-semibold cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" /> Retry
                        </button>
                      </div>
                    )}

                    <div ref={chatEndRef} />
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAIRequest(aiPrompt);
                    }}
                    className="pt-3 border-t border-[#2B2E31] mt-3 shrink-0 flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      placeholder="Ask Copilot..."
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      disabled={aiLoading}
                      className="flex-1 text-xs p-2 border border-[#2B2E31] bg-[#101112] text-[#E8E5DE] focus:outline-none focus:border-[#C5A46D] disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={aiLoading || !aiPrompt.trim()}
                      className="p-2 bg-[#C5A46D] text-[#101112] hover:bg-[#D4B684] disabled:opacity-40 cursor-pointer"
                      title="Send"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                    {aiMessages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAiMessages([])}
                        className="p-2 border border-[#2B2E31] text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
                        title="Clear Chat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {shortcutsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101112]/80"
          onClick={() => setShortcutsModalOpen(false)}
        >
          <div
            className="relative bg-[#1C1E20] border border-[#3A3E42] w-full max-w-xl mx-4 p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#2B2E31]">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[#C5A46D]" />
                <h3 className="font-semibold text-sm uppercase tracking-wider text-[#E8E5DE]">
                  Keyboard Shortcuts
                </h3>
              </div>
              <button
                onClick={() => setShortcutsModalOpen(false)}
                className="p-1.5 border border-[#2B2E31] text-[#A3A3A3] hover:text-[#E8E5DE] hover:border-[#C5A46D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
              <div className="sm:col-span-2 mb-2">
                <div className="text-[10px] font-semibold tracking-widest uppercase text-[#C5A46D]">
                  Global Navigation
                </div>
              </div>
              {[
                { keys: ['Alt', 'N'], desc: 'New note' },
                { keys: ['Alt', 'H'], desc: 'Go to Workspace' },
                { keys: ['Alt', 'S'], desc: 'Toggle Sidebar' },
                { keys: ['Ctrl', 'K'], desc: 'Focus Search' },
                { keys: ['Esc'], desc: 'Close panels' },
              ].map(({ keys, desc }) => (
                <div key={desc} className="flex items-center justify-between py-1.5 border-b border-[#2B2E31]">
                  <span className="text-xs text-[#A3A3A3]">{desc}</span>
                  <div className="flex items-center gap-1">
                    {keys.map((k) => (
                      <kbd
                        key={k}
                        className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[#101112] border border-[#2B2E31] text-[#E8E5DE]"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}

              <div className="sm:col-span-2 mb-2 mt-4">
                <div className="text-[10px] font-semibold tracking-widest uppercase text-[#C5A46D]">
                  Editor Formatting
                </div>
              </div>
              {[
                { keys: ['Ctrl', 'B'], desc: 'Bold' },
                { keys: ['Ctrl', 'I'], desc: 'Italic' },
                { keys: ['Ctrl', 'U'], desc: 'Underline' },
                { keys: ['Ctrl', 'Z'], desc: 'Undo' },
                { keys: ['Ctrl', 'Y'], desc: 'Redo' },
                { keys: ['Ctrl', '1'], desc: 'Heading 1' },
                { keys: ['Ctrl', '2'], desc: 'Heading 2' },
                { keys: ['Ctrl', '3'], desc: 'Heading 3' },
                { keys: ['Ctrl', '0'], desc: 'Paragraph' },
                { keys: ['Ctrl', '/'], desc: 'Shortcuts help' },
              ].map(({ keys, desc }) => (
                <div key={desc} className="flex items-center justify-between py-1.5 border-b border-[#2B2E31]">
                  <span className="text-xs text-[#A3A3A3]">{desc}</span>
                  <div className="flex items-center gap-1">
                    {keys.map((k) => (
                      <kbd
                        key={k}
                        className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[#101112] border border-[#2B2E31] text-[#E8E5DE]"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}

              <div className="sm:col-span-2 mb-2 mt-4">
                <div className="text-[10px] font-semibold tracking-widest uppercase text-[#C5A46D]">
                  Slash Commands
                </div>
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                {['/h1', '/h2', '/todo', '/code', '/quote', '/draw', '/voice', '/ai', '/wiki'].map((cmd) => (
                  <span
                    key={cmd}
                    className="px-2 py-1 text-[10px] font-mono font-semibold bg-[#101112] border border-[#C5A46D]/40 text-[#C5A46D]"
                  >
                    {cmd}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inline Selection AI Assist Bar */}
      {aiAssistVisible && (
        <div
          style={{
            position: 'absolute',
            top: `${aiAssistPos.top}px`,
            left: `${aiAssistPos.left}px`,
            transform: 'translateX(-50%)',
            zIndex: 100,
          }}
          className="flex flex-col items-center select-none"
        >
          <div className="flex items-center bg-[#1C1E20] text-[#E8E5DE] border border-[#C5A46D]">
            <button
              type="button"
              onClick={() => generatePromptSuggestions(selectedText)}
              className="px-3 py-1.5 text-[11px] font-semibold flex items-center gap-1.5 hover:bg-[#C5A46D] hover:text-[#101112] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C5A46D]" /> AI Prompt
            </button>
          </div>

          {aiDropdownOpen && (
            <div className="mt-1 w-64 bg-[#1C1E20] border border-[#3A3E42] p-2 space-y-1 text-left">
              <div className="text-[10px] font-semibold text-[#C5A46D] uppercase px-2 py-1 border-b border-[#2B2E31]">
                Suggestions
              </div>
              {promptLoading ? (
                <div className="text-xs text-[#A3A3A3] px-2 py-1.5">Generating...</div>
              ) : (
                suggestedPrompts.map((promptText, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => executeAiPrompt(promptText)}
                    className="w-full text-left px-2 py-1.5 text-xs text-[#E8E5DE] hover:bg-[#232629] hover:text-[#C5A46D] transition-colors cursor-pointer"
                  >
                    {promptText}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
