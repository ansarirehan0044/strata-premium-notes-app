import React, { useState, useEffect } from 'react';
import {
  Menu,
  Search,
  Pin,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  CheckSquare,
  Image as ImageIcon,
  Plus,
  MoreVertical,
  X,
  Archive,
  Trash2,
  ArrowUpDown,
  Check,
  FileText,
  Table,
  RotateCcw,
  LayoutList,
  LayoutGrid,
  TrendingUp,
  DollarSign,
  FolderPlus,
} from 'lucide-react';
import { type Note, type Category, type SortOption } from '../types';

interface DashboardProps {
  notes: Note[];
  selectedCategoryId: string;
  selectedSubFilter: 'none' | 'archive' | 'locked' | 'deleted' | 'tracker' | 'expense' | 'details' | 'briefings';
  categories: Category[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectCategory: (id: string) => void;
  onSelectNote: (note: Note) => void;
  onCreateNote: () => void;
  onCreateNoteWithType: (type: 'note' | 'document' | 'sheet' | 'tracker' | 'expense') => void;
  onPinNote: (id: string, e: React.MouseEvent) => void;
  onArchiveNote: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onRestoreNote: (id: string) => void;
  onBatchDelete: (ids: string[]) => void;
  onBatchArchive: (ids: string[], archiveState: boolean) => void;
  onBatchPin: (ids: string[], pinState: boolean) => void;
  onBatchLock: (ids: string[]) => void;
  onBatchRestore: (ids: string[]) => void;
  onUpdateNoteCategory: (noteId: string, categoryId: string | undefined) => void;
  onCreateCategory: (name: string) => void;
  onToggleSidebar: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onToggleLock: (id: string) => void;
  onToggleHideNote: (id: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  onReorderNotes: (draggedId: string, targetId: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  notes,
  selectedCategoryId,
  selectedSubFilter,
  categories,
  searchQuery,
  onSearchChange,
  onSelectCategory,
  onSelectNote,
  onCreateNote,
  onCreateNoteWithType,
  onPinNote,
  onArchiveNote,
  onDeleteNote,
  onRestoreNote,
  onBatchDelete,
  onBatchArchive,
  onBatchPin,
  onBatchLock,
  onBatchRestore,
  onUpdateNoteCategory,
  onCreateCategory,
  onToggleSidebar,
  onToggleLock,
  onToggleHideNote,
  sortBy,
  onSortChange,
  onReorderNotes,
}) => {
  const [activeMenuNoteId, setActiveMenuNoteId] = useState<string | null>(null);
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState<boolean>(false);
  const [isNewMenuOpen, setIsNewMenuOpen] = useState<boolean>(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [selectedNoteIds, setSelectedNoteIds] = useState<Set<string>>(new Set());
  const [layoutMode, setLayoutMode] = useState<'list' | 'grid'>(() => {
    return (localStorage.getItem('strata_layout_mode') as 'list' | 'grid') || 'list';
  });
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    localStorage.setItem('strata_layout_mode', layoutMode);
  }, [layoutMode]);

  const toggleSelectNote = (id: string) => {
    setSelectedNoteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
    }
  };

  const handleDragEnter = (targetId: string) => {
    if (draggedId === null || draggedId === targetId) return;
    onReorderNotes(draggedId, targetId);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSortDropdownOpen(false);
        setActiveMenuNoteId(null);
        setIsNewMenuOpen(false);
      }
    };
    const handleGlobalClick = () => {
      setIsSortDropdownOpen(false);
      setActiveMenuNoteId(null);
      setIsNewMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('click', handleGlobalClick);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('click', handleGlobalClick);
    };
  }, []);

  const getSectionTitle = () => {
    if (selectedSubFilter !== 'none') {
      switch (selectedSubFilter) {
        case 'archive':
          return 'Archive';
        case 'locked':
          return 'Locked Vault';
        case 'deleted':
          return 'Trash';
        case 'tracker':
          return 'Progress Trackers';
        case 'expense':
          return 'Finance Trackers';
        default:
          return 'All Notes';
      }
    }
    if (selectedCategoryId === 'all') {
      return 'All Notes';
    }
    const cat = categories.find((c) => c.id === selectedCategoryId);
    return cat ? cat.name : 'All Notes';
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getSnippet = (text: string, maxLen = 120) => {
    const clean = text.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    return clean.length > maxLen ? `${clean.slice(0, maxLen)}...` : clean || 'Empty document';
  };

  const getSheetPreview = (note: Note): string => {
    try {
      const parsed = JSON.parse(note.content);
      const cells = parsed.data || {};
      const cellValues = Object.entries(cells)
        .map(([, info]: any) => info?.value)
        .filter((val): val is string => !!val && val.trim() !== '');
      if (cellValues.length === 0) return 'Empty spreadsheet grid';
      return `Grid: ${cellValues.slice(0, 5).join(', ')}${cellValues.length > 5 ? '...' : ''}`;
    } catch {
      return 'Spreadsheet grid';
    }
  };

  const getTrackerPreview = (note: Note): string => {
    try {
      const parsed = JSON.parse(note.content);
      const subjects = parsed.subjects || [];
      if (subjects.length === 0) return 'Unconfigured progress tracker';
      const items = subjects.map((s: any) => `${s.name}: ${s.marks[s.marks.length - 1] ?? 'N/A'}`);
      return `${items.slice(0, 3).join(' · ')}${items.length > 3 ? '...' : ''}`;
    } catch {
      return 'Progress tracker';
    }
  };

  const getExpensePreview = (note: Note): string => {
    try {
      const parsed = JSON.parse(note.content);
      const txs = parsed.transactions || [];
      if (txs.length === 0) return 'No transactions logged';
      const totalExp = txs
        .filter((t: any) => t.type === 'expense')
        .reduce((sum: number, t: any) => sum + (parseFloat(t.amount) || 0), 0);
      const totalInc = txs
        .filter((t: any) => t.type === 'income')
        .reduce((sum: number, t: any) => sum + (parseFloat(t.amount) || 0), 0);
      return `Expenses: ₹${totalExp.toFixed(2)} · Income: ₹${totalInc.toFixed(2)} (${txs.length} entries)`;
    } catch {
      return 'Finance tracker';
    }
  };

  const getNotePreviewText = (note: Note) => {
    if (note.locked) return 'Passcode protected content';
    if (note.type === 'sheet') return getSheetPreview(note);
    if (note.type === 'tracker') return getTrackerPreview(note);
    if (note.type === 'expense') return getExpensePreview(note);
    if (note.checklist && note.checklist.length > 0) {
      const done = note.checklist.filter((i) => i.completed).length;
      return `Checklist: ${done}/${note.checklist.length} completed — ${getSnippet(note.content, 80)}`;
    }
    return getSnippet(note.content, 130);
  };

  const getTypeLabel = (type?: Note['type']) => {
    switch (type) {
      case 'document':
        return 'DOC';
      case 'sheet':
        return 'SHEET';
      case 'tracker':
        return 'TRACKER';
      case 'expense':
        return 'FINANCE';
      default:
        return 'NOTE';
    }
  };

  const handleCreateCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCategoryName.trim()) {
      onCreateCategory(newCategoryName.trim());
      setNewCategoryName('');
      setIsAddingCategory(false);
    }
  };

  const renderActionMenu = (note: Note) => (
    <div
      onClick={(e) => e.stopPropagation()}
      className="absolute right-0 top-full mt-1 w-48 bg-[#1C1E20] border border-[#3A3E42] z-30 py-1 text-xs text-[#E8E5DE] select-none"
    >
      {note.deleted ? (
        <>
          <button
            onClick={() => {
              onRestoreNote(note.id);
              setActiveMenuNoteId(null);
            }}
            className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore Document
          </button>
          <button
            onClick={() => {
              onDeleteNote(note.id);
              setActiveMenuNoteId(null);
            }}
            className="w-full text-left px-3.5 py-2 hover:bg-[#232629] text-[#E8E5DE] hover:text-[#C5A46D] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Permanently
          </button>
        </>
      ) : (
        <>
          <button
            onClick={(e) => {
              onPinNote(note.id, e);
              setActiveMenuNoteId(null);
            }}
            className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Pin className={`w-3.5 h-3.5 ${note.pinned ? 'text-[#C5A46D]' : ''}`} />
            {note.pinned ? 'Unpin' : 'Pin to Top'}
          </button>

          <button
            onClick={() => {
              onArchiveNote(note.id);
              setActiveMenuNoteId(null);
            }}
            className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5" />
            {note.archived ? 'Unarchive' : 'Archive'}
          </button>

          <button
            onClick={() => {
              onToggleLock(note.id);
              setActiveMenuNoteId(null);
            }}
            className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] transition-colors flex items-center gap-2 cursor-pointer"
          >
            {note.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {note.locked ? 'Remove Lock' : 'Lock with Passcode'}
          </button>

          {note.locked && (
            <button
              onClick={() => {
                onToggleHideNote(note.id);
                setActiveMenuNoteId(null);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] transition-colors flex items-center gap-2 cursor-pointer"
            >
              {note.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {note.hidden ? 'Show in Active List' : 'Hide from Active List'}
            </button>
          )}

          <button
            onClick={() => {
              onDeleteNote(note.id);
              setActiveMenuNoteId(null);
            }}
            className="w-full text-left px-3.5 py-2 hover:bg-[#232629] text-[#A3A3A3] hover:text-[#E8E5DE] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Move to Trash
          </button>

          <div className="h-[1px] bg-[#2B2E31] my-1" />
          <div className="px-3.5 py-1 text-[10px] font-semibold text-[#6E7175] uppercase tracking-wider">
            Folder
          </div>
          <button
            onClick={() => {
              onUpdateNoteCategory(note.id, undefined);
              setActiveMenuNoteId(null);
            }}
            className={`w-full text-left px-3.5 py-1.5 hover:bg-[#232629] transition-colors cursor-pointer flex items-center justify-between ${
              !note.categoryId ? 'text-[#C5A46D] font-semibold' : 'text-[#A3A3A3]'
            }`}
          >
            <span>Uncategorized</span>
            {!note.categoryId && <Check className="w-3 h-3" />}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                onUpdateNoteCategory(note.id, cat.id);
                setActiveMenuNoteId(null);
              }}
              className={`w-full text-left px-3.5 py-1.5 hover:bg-[#232629] transition-colors cursor-pointer flex items-center justify-between ${
                note.categoryId === cat.id ? 'text-[#C5A46D] font-semibold' : 'text-[#A3A3A3]'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              {note.categoryId === cat.id && <Check className="w-3 h-3 shrink-0" />}
            </button>
          ))}
        </>
      )}
    </div>
  );

  const renderListRow = (note: Note) => {
    const categoryObj = categories.find((c) => c.id === note.categoryId);
    const isSelected = selectedNoteIds.has(note.id);

    return (
      <div
        key={note.id}
        onClick={() => {
          if (isEditMode) toggleSelectNote(note.id);
          else onSelectNote(note);
        }}
        draggable={sortBy === 'custom' && !isEditMode}
        onDragStart={(e) => handleDragStart(e, note.id)}
        onDragEnter={() => handleDragEnter(note.id)}
        onDragEnd={handleDragEnd}
        className={`group relative flex items-center gap-4 px-4 py-3 border-b border-[#2B2E31] transition-colors cursor-pointer ${
          isEditMode && isSelected
            ? 'bg-[#C5A46D]/10 border-l-2 border-l-[#C5A46D]'
            : note.pinned
              ? 'bg-[#1C1E20]/70 hover:bg-[#1C1E20] border-l-2 border-l-[#C5A46D]'
              : 'bg-[#101112] hover:bg-[#1C1E20] border-l-2 border-l-transparent'
        } ${draggedId === note.id ? 'opacity-30' : ''} ${
          activeMenuNoteId === note.id ? 'z-30' : ''
        }`}
      >
        {/* Selection Checkbox or Pin Indicator */}
        {isEditMode ? (
          <div
            className={`w-4 h-4 border flex items-center justify-center shrink-0 ${
              isSelected
                ? 'bg-[#C5A46D] border-[#C5A46D] text-[#101112]'
                : 'border-[#3A3E42] bg-[#101112]'
            }`}
          >
            {isSelected && <Check className="w-3 h-3" />}
          </div>
        ) : (
          <div className="w-4 flex items-center justify-center shrink-0">
            {note.locked ? (
              <Lock className="w-3.5 h-3.5 text-[#C5A46D]" />
            ) : note.pinned ? (
              <Pin className="w-3.5 h-3.5 text-[#C5A46D]" />
            ) : (
              <span className="w-1.5 h-1.5 bg-[#3A3E42] group-hover:bg-[#C5A46D] transition-colors" />
            )}
          </div>
        )}

        {/* Title & Snippet */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-medium text-[#E8E5DE] truncate group-hover:text-[#C5A46D] transition-colors">
              {note.title || 'Untitled Note'}
            </h4>
            {note.checklist && note.checklist.length > 0 && (
              <span className="text-[10px] font-mono text-[#A3A3A3] flex items-center gap-1 shrink-0">
                <CheckSquare className="w-3 h-3 text-[#C5A46D]" />
                {note.checklist.filter((i) => i.completed).length}/{note.checklist.length}
              </span>
            )}
            {(note.image || note.drawing) && !note.locked && (
              <ImageIcon className="w-3 h-3 text-[#A3A3A3] shrink-0" />
            )}
          </div>
          <p className="text-xs text-[#A3A3A3] truncate mt-0.5">
            {getNotePreviewText(note)}
          </p>
        </div>

        {/* Folder Column (Desktop) */}
        <div className="hidden md:flex w-32 shrink-0 justify-start">
          {categoryObj ? (
            <span className="px-2 py-0.5 border border-[#2B2E31] bg-[#151618] text-[10px] font-medium text-[#A3A3A3] truncate max-w-full">
              {categoryObj.name}
            </span>
          ) : (
            <span className="text-[10px] text-[#6E7175]">—</span>
          )}
        </div>

        {/* Type Tag */}
        <div className="hidden sm:flex w-20 shrink-0 justify-start">
          <span className="px-2 py-0.5 border border-[#C5A46D]/30 bg-[#C5A46D]/10 text-[10px] font-mono font-medium text-[#C5A46D] tracking-wider">
            {getTypeLabel(note.type)}
          </span>
        </div>

        {/* Date Column */}
        <div className="hidden lg:block w-28 text-right text-[11px] font-mono text-[#A3A3A3] shrink-0">
          {formatDate(note.updatedAt)}
        </div>

        {/* Contextual Actions */}
        <div className="relative flex items-center gap-1 shrink-0">
          {!isEditMode && (
            <>
              <button
                onClick={(e) => onPinNote(note.id, e)}
                className={`p-1.5 border border-transparent hover:border-[#2B2E31] transition-colors cursor-pointer opacity-0 group-hover:opacity-100 ${
                  note.pinned ? 'opacity-100 text-[#C5A46D]' : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
                }`}
                title={note.pinned ? 'Unpin' : 'Pin'}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveMenuNoteId(activeMenuNoteId === note.id ? null : note.id);
                }}
                className="p-1.5 border border-transparent hover:border-[#2B2E31] text-[#A3A3A3] hover:text-[#E8E5DE] transition-colors cursor-pointer"
                title="More Actions"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>
              {activeMenuNoteId === note.id && renderActionMenu(note)}
            </>
          )}
        </div>
      </div>
    );
  };

  const renderGridBlock = (note: Note) => {
    const categoryObj = categories.find((c) => c.id === note.categoryId);
    const isSelected = selectedNoteIds.has(note.id);
    const hasMedia = !note.locked && (note.image || note.drawing);
    const visibleChecklist = (note.checklist || []).slice(0, 4);

    return (
      <div
        key={note.id}
        onClick={() => {
          if (isEditMode) toggleSelectNote(note.id);
          else onSelectNote(note);
        }}
        draggable={sortBy === 'custom' && !isEditMode}
        onDragStart={(e) => handleDragStart(e, note.id)}
        onDragEnter={() => handleDragEnter(note.id)}
        onDragEnd={handleDragEnd}
        className={`group relative flex flex-col justify-between bg-[#1C1E20] border transition-colors cursor-pointer ${
          note.pinned ? 'border-t-2 border-t-[#C5A46D]' : ''
        } ${
          isEditMode && isSelected
            ? 'border-[#C5A46D] bg-[#C5A46D]/10'
            : 'border-[#2B2E31] hover:border-[#C5A46D]/60'
        } ${draggedId === note.id ? 'opacity-30' : ''} ${
          activeMenuNoteId === note.id ? 'z-30' : ''
        }`}
      >
        {hasMedia && (
          <div className="w-full h-32 overflow-hidden bg-[#101112] border-b border-[#2B2E31]">
            <img
              src={note.drawing || note.image}
              alt="Attachment preview"
              className="w-full h-full object-cover opacity-90"
            />
          </div>
        )}

        <div className="p-4 flex flex-col gap-2.5 flex-1">
          {/* Top Meta */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {isEditMode && (
                <div
                  className={`w-3.5 h-3.5 border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-[#C5A46D] border-[#C5A46D] text-[#101112]'
                      : 'border-[#3A3E42] bg-[#101112]'
                  }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5" />}
                </div>
              )}
              <span className="px-1.5 py-0.5 border border-[#C5A46D]/30 bg-[#C5A46D]/10 text-[9px] font-mono font-medium text-[#C5A46D] tracking-wider shrink-0">
                {getTypeLabel(note.type)}
              </span>
              {categoryObj && (
                <span className="text-[10px] text-[#A3A3A3] truncate">
                  {categoryObj.name}
                </span>
              )}
            </div>

            <div className="relative flex items-center gap-1 shrink-0">
              {note.pinned && <Pin className="w-3 h-3 text-[#C5A46D]" />}
              {note.locked && <Lock className="w-3 h-3 text-[#C5A46D]" />}
              {!isEditMode && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenuNoteId(activeMenuNoteId === note.id ? null : note.id);
                    }}
                    className="p-1 text-[#A3A3A3] hover:text-[#E8E5DE] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Actions"
                  >
                    <MoreVertical className="w-3.5 h-3.5" />
                  </button>
                  {activeMenuNoteId === note.id && renderActionMenu(note)}
                </>
              )}
            </div>
          </div>

          {/* Title */}
          <h4 className="font-semibold text-sm text-[#E8E5DE] leading-snug line-clamp-2 group-hover:text-[#C5A46D] transition-colors">
            {note.title || 'Untitled Note'}
          </h4>

          {/* Body */}
          {note.locked ? (
            <p className="text-xs text-[#6E7175] italic">Passcode locked document.</p>
          ) : note.checklist && note.checklist.length > 0 ? (
            <div className="space-y-1.5">
              {visibleChecklist.map((item) => (
                <div key={item.id} className="flex items-center gap-2 text-xs">
                  <div
                    className={`w-3 h-3 border flex items-center justify-center shrink-0 ${
                      item.completed
                        ? 'bg-[#C5A46D] border-[#C5A46D] text-[#101112]'
                        : 'border-[#3A3E42]'
                    }`}
                  >
                    {item.completed && <Check className="w-2 h-2" />}
                  </div>
                  <span
                    className={`truncate ${
                      item.completed ? 'line-through text-[#6E7175]' : 'text-[#A3A3A3]'
                    }`}
                  >
                    {item.text || 'Untitled task'}
                  </span>
                </div>
              ))}
              {note.checklist.length > 4 && (
                <div className="text-[10px] text-[#6E7175] font-mono">
                  +{note.checklist.length - 4} more
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#A3A3A3] leading-relaxed line-clamp-3">
              {getNotePreviewText(note)}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[#2B2E31] flex items-center justify-between text-[10px] font-mono text-[#6E7175]">
          <span>{formatDate(note.updatedAt)}</span>
          <div className="flex items-center gap-2">
            {note.checklist && note.checklist.length > 0 && (
              <span className="flex items-center gap-1">
                <CheckSquare className="w-3 h-3" />
                {note.checklist.filter((i) => i.completed).length}/{note.checklist.length}
              </span>
            )}
            {note.image && <ImageIcon className="w-3 h-3" />}
          </div>
        </div>
      </div>
    );
  };

  const pinnedNotes = notes.filter((n) => n.pinned);
  const otherNotes = notes.filter((n) => !n.pinned);

  return (
    <div className="flex-1 h-full flex flex-col bg-[#101112] text-[#E8E5DE] overflow-hidden relative select-none">
      {/* Minimal Functional Top Toolbar */}
      <header className="h-14 border-b border-[#2B2E31] bg-[#101112] px-4 md:px-6 flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-2 border border-[#2B2E31] text-[#E8E5DE] hover:border-[#C5A46D] transition-colors cursor-pointer shrink-0"
            title="Open Navigation"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-baseline gap-2.5 min-w-0">
            <h2 className="text-sm font-semibold tracking-tight text-[#E8E5DE] truncate">
              {getSectionTitle()}
            </h2>
            <span className="text-[11px] font-mono text-[#A3A3A3] shrink-0">
              {notes.length} {notes.length === 1 ? 'item' : 'items'}
            </span>
          </div>
        </div>

        {/* Search + Controls */}
        <div className="flex items-center gap-2 flex-1 max-w-2xl justify-end">
          {/* Rectangular Search Bar */}
          <div className="flex-1 max-w-sm flex items-center gap-2 bg-[#1C1E20] border border-[#2B2E31] focus-within:border-[#C5A46D] px-3 py-1.5 transition-colors">
            <Search className="w-3.5 h-3.5 text-[#A3A3A3] shrink-0" />
            <input
              id="dashboard-search-input"
              type="text"
              placeholder="Search notes... (Ctrl+K)"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full text-xs bg-transparent border-none outline-none text-[#E8E5DE] placeholder:text-[#6E7175]"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer shrink-0"
                title="Clear Search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            id="search-toggle-btn"
            onClick={() => document.getElementById('dashboard-search-input')?.focus()}
            className="hidden"
            aria-hidden="true"
          />

          {/* Layout Toggle (List vs Grid) */}
          <div className="hidden sm:flex border border-[#2B2E31] bg-[#1C1E20]">
            <button
              onClick={() => setLayoutMode('list')}
              className={`p-1.5 transition-colors cursor-pointer ${
                layoutMode === 'list'
                  ? 'bg-[#C5A46D] text-[#101112]'
                  : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
              }`}
              title="Structured List View"
            >
              <LayoutList className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setLayoutMode('grid')}
              className={`p-1.5 transition-colors cursor-pointer border-l border-[#2B2E31] ${
                layoutMode === 'grid'
                  ? 'bg-[#C5A46D] text-[#101112]'
                  : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Sort Dropdown */}
          <div className="relative shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsSortDropdownOpen(!isSortDropdownOpen);
                setIsNewMenuOpen(false);
              }}
              className="p-1.5 px-2.5 border border-[#2B2E31] bg-[#1C1E20] hover:border-[#C5A46D] text-xs font-medium text-[#E8E5DE] transition-colors cursor-pointer flex items-center gap-1.5"
              title="Sort Documents"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#C5A46D]" />
              <span className="hidden lg:inline">Sort</span>
            </button>

            {isSortDropdownOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-1 w-52 bg-[#1C1E20] border border-[#3A3E42] z-30 py-1 text-xs text-[#E8E5DE]"
              >
                <div className="px-3.5 py-1.5 text-[10px] font-semibold text-[#6E7175] uppercase tracking-wider border-b border-[#2B2E31]">
                  Sort By
                </div>
                {[
                  { value: 'updated-desc', label: 'Updated (Newest)' },
                  { value: 'updated-asc', label: 'Updated (Oldest)' },
                  { value: 'title-asc', label: 'Title (A–Z)' },
                  { value: 'title-desc', label: 'Title (Z–A)' },
                  { value: 'custom', label: 'Manual (Drag & Drop)' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      onSortChange(opt.value as SortOption);
                      setIsSortDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 hover:bg-[#232629] transition-colors cursor-pointer flex items-center justify-between ${
                      sortBy === opt.value ? 'text-[#C5A46D] font-semibold' : 'text-[#E8E5DE]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {sortBy === opt.value && <Check className="w-3.5 h-3.5 text-[#C5A46D]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Multi-Select Mode */}
          <button
            onClick={() => {
              setIsEditMode(!isEditMode);
              setSelectedNoteIds(new Set());
            }}
            className={`px-3 py-1.5 border text-xs font-medium transition-colors cursor-pointer shrink-0 ${
              isEditMode
                ? 'border-[#C5A46D] bg-[#C5A46D]/15 text-[#C5A46D]'
                : 'border-[#2B2E31] bg-[#1C1E20] text-[#A3A3A3] hover:text-[#E8E5DE] hover:border-[#3A3E42]'
            }`}
            title="Select Multiple Notes"
          >
            {isEditMode ? 'Done' : 'Select'}
          </button>

          {/* Primary Create Dropdown */}
          <div className="relative shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsNewMenuOpen(!isNewMenuOpen);
                setIsSortDropdownOpen(false);
              }}
              className="px-3 py-1.5 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New</span>
            </button>

            {isNewMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-1 w-52 bg-[#1C1E20] border border-[#3A3E42] z-30 py-1 text-xs text-[#E8E5DE]"
              >
                <div className="px-3.5 py-1.5 text-[10px] font-semibold text-[#6E7175] uppercase tracking-wider border-b border-[#2B2E31]">
                  Create Workspace
                </div>
                <button
                  onClick={() => {
                    onCreateNoteWithType('note');
                    setIsNewMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] flex items-center gap-2.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C5A46D]" /> Standard Note
                </button>
                <button
                  onClick={() => {
                    onCreateNoteWithType('document');
                    setIsNewMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] flex items-center gap-2.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#C5A46D]" /> Word Document
                </button>
                <button
                  onClick={() => {
                    onCreateNoteWithType('sheet');
                    setIsNewMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] flex items-center gap-2.5 cursor-pointer"
                >
                  <Table className="w-3.5 h-3.5 text-[#C5A46D]" /> Spreadsheet
                </button>
                <button
                  onClick={() => {
                    onCreateNoteWithType('tracker');
                    setIsNewMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] flex items-center gap-2.5 cursor-pointer"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-[#C5A46D]" /> Progress Tracker
                </button>
                <button
                  onClick={() => {
                    onCreateNoteWithType('expense');
                    setIsNewMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-[#232629] hover:text-[#C5A46D] flex items-center gap-2.5 cursor-pointer"
                >
                  <DollarSign className="w-3.5 h-3.5 text-[#C5A46D]" /> Expense Tracker
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Folder Filter Strip */}
      {selectedSubFilter === 'none' && (
        <div className="border-b border-[#2B2E31] bg-[#151618] px-4 md:px-6 flex items-center justify-between gap-2 shrink-0 overflow-x-auto no-scrollbar">
          <div className="flex items-center">
            <button
              onClick={() => onSelectCategory('all')}
              className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategoryId === 'all'
                  ? 'border-[#C5A46D] text-[#E8E5DE]'
                  : 'border-transparent text-[#A3A3A3] hover:text-[#E8E5DE]'
              }`}
            >
              All Folders
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategoryId === cat.id
                    ? 'border-[#C5A46D] text-[#E8E5DE]'
                    : 'border-transparent text-[#A3A3A3] hover:text-[#E8E5DE]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex items-center shrink-0 py-1.5">
            {isAddingCategory ? (
              <form onSubmit={handleCreateCategorySubmit} className="flex items-center gap-1">
                <input
                  type="text"
                  autoFocus
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Folder name..."
                  className="w-32 px-2 py-1 bg-[#1C1E20] border border-[#C5A46D] text-xs text-[#E8E5DE] outline-none"
                />
                <button
                  type="submit"
                  className="px-2 py-1 bg-[#C5A46D] text-[#101112] text-[10px] font-semibold uppercase cursor-pointer"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingCategory(false)}
                  className="p-1 text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <button
                onClick={() => setIsAddingCategory(true)}
                className="px-2.5 py-1 border border-[#2B2E31] hover:border-[#C5A46D] text-[11px] font-medium text-[#A3A3A3] hover:text-[#E8E5DE] flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Create New Folder"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#C5A46D]" />
                New Folder
              </button>
            )}
          </div>
        </div>
      )}

      {/* Custom Reorder Hint */}
      {sortBy === 'custom' && notes.length > 1 && (
        <div className="px-6 py-1.5 bg-[#1C1E20] border-b border-[#2B2E31] text-[11px] text-[#C5A46D] font-mono">
          Manual order active — drag items to reorder.
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6">
        <div className="max-w-6xl mx-auto">
          {notes.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center">
              <div className="border border-[#2B2E31] bg-[#1C1E20] p-10 max-w-md w-full text-center space-y-4">
                <div className="w-12 h-12 mx-auto border border-[#2B2E31] bg-[#101112] flex items-center justify-center text-[#C5A46D]">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#E8E5DE]">
                    {searchQuery ? 'No Matching Documents' : `No Items in ${getSectionTitle()}`}
                  </h3>
                  <p className="text-xs text-[#A3A3A3] mt-1 leading-relaxed">
                    {searchQuery
                      ? 'Adjust your search query or clear filters to view all documents.'
                      : 'Create a new note, document, spreadsheet, or tracker to begin.'}
                  </p>
                </div>
                {!searchQuery && selectedSubFilter !== 'deleted' && selectedSubFilter !== 'archive' && (
                  <button
                    onClick={onCreateNote}
                    className="px-5 py-2 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Create Document
                  </button>
                )}
              </div>
            </div>
          ) : layoutMode === 'list' ? (
            <div className="space-y-6 pb-20">
              {/* Table Column Headers */}
              <div className="flex items-center gap-4 px-4 py-2 border-y border-[#2B2E31] bg-[#151618] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6E7175]">
                <div className="w-4 shrink-0" />
                <div className="flex-1 min-w-0">Document</div>
                <div className="hidden md:block w-32 shrink-0">Folder</div>
                <div className="hidden sm:block w-20 shrink-0">Type</div>
                <div className="hidden lg:block w-28 text-right shrink-0">Modified</div>
                <div className="w-16 text-right shrink-0">Actions</div>
              </div>

              {pinnedNotes.length > 0 && (
                <div>
                  <div className="px-1 mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C5A46D] flex items-center gap-1.5">
                    <Pin className="w-3 h-3" /> Pinned ({pinnedNotes.length})
                  </div>
                  <div className="border-t border-[#2B2E31]">
                    {pinnedNotes.map(renderListRow)}
                  </div>
                </div>
              )}

              {otherNotes.length > 0 && (
                <div>
                  {pinnedNotes.length > 0 && (
                    <div className="px-1 mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A3A3A3]">
                      Documents ({otherNotes.length})
                    </div>
                  )}
                  <div className="border-t border-[#2B2E31]">
                    {otherNotes.map(renderListRow)}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6 pb-20">
              {pinnedNotes.length > 0 && (
                <div>
                  <div className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C5A46D] flex items-center gap-1.5">
                    <Pin className="w-3 h-3" /> Pinned ({pinnedNotes.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {pinnedNotes.map(renderGridBlock)}
                  </div>
                </div>
              )}

              {otherNotes.length > 0 && (
                <div>
                  {pinnedNotes.length > 0 && (
                    <div className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A3A3A3]">
                      Documents ({otherNotes.length})
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {otherNotes.map(renderGridBlock)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Batch Actions Bar */}
      {isEditMode && selectedNoteIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#1C1E20] border border-[#C5A46D] px-5 py-3 z-30 flex items-center gap-5 text-xs text-[#E8E5DE] select-none">
          <div className="font-mono font-semibold text-[#C5A46D]">
            {selectedNoteIds.size} Selected
          </div>

          <div className="w-[1px] h-4 bg-[#2B2E31]" />

          <button
            onClick={() => {
              const allSelected = selectedNoteIds.size === notes.length;
              if (allSelected) {
                setSelectedNoteIds(new Set());
              } else {
                setSelectedNoteIds(new Set(notes.map((n) => n.id)));
              }
            }}
            className="hover:text-[#C5A46D] transition-colors cursor-pointer font-medium"
          >
            {selectedNoteIds.size === notes.length ? 'Deselect All' : 'Select All'}
          </button>

          <div className="w-[1px] h-4 bg-[#2B2E31]" />

          {selectedSubFilter === 'deleted' ? (
            <>
              <button
                onClick={() => {
                  onBatchRestore(Array.from(selectedNoteIds));
                  setSelectedNoteIds(new Set());
                  setIsEditMode(false);
                }}
                className="hover:text-[#C5A46D] transition-colors cursor-pointer flex items-center gap-1.5 font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore
              </button>
              <button
                onClick={() => {
                  onBatchDelete(Array.from(selectedNoteIds));
                  setSelectedNoteIds(new Set());
                  setIsEditMode(false);
                }}
                className="text-[#E8E5DE] hover:text-[#C5A46D] transition-colors cursor-pointer flex items-center gap-1.5 font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Permanently
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  const ids = Array.from(selectedNoteIds);
                  const someUnpinned = ids.some((id) => !notes.find((n) => n.id === id)?.pinned);
                  onBatchPin(ids, someUnpinned);
                  setSelectedNoteIds(new Set());
                  setIsEditMode(false);
                }}
                className="hover:text-[#C5A46D] transition-colors cursor-pointer flex items-center gap-1.5 font-medium"
              >
                <Pin className="w-3.5 h-3.5" /> Pin
              </button>
              <button
                onClick={() => {
                  const ids = Array.from(selectedNoteIds);
                  const someUnarchived = ids.some((id) => !notes.find((n) => n.id === id)?.archived);
                  onBatchArchive(ids, someUnarchived);
                  setSelectedNoteIds(new Set());
                  setIsEditMode(false);
                }}
                className="hover:text-[#C5A46D] transition-colors cursor-pointer flex items-center gap-1.5 font-medium"
              >
                <Archive className="w-3.5 h-3.5" /> Archive
              </button>
              <button
                onClick={() => {
                  onBatchLock(Array.from(selectedNoteIds));
                  setSelectedNoteIds(new Set());
                  setIsEditMode(false);
                }}
                className="hover:text-[#C5A46D] transition-colors cursor-pointer flex items-center gap-1.5 font-medium"
              >
                <Lock className="w-3.5 h-3.5" /> Lock
              </button>
              <button
                onClick={() => {
                  onBatchDelete(Array.from(selectedNoteIds));
                  setSelectedNoteIds(new Set());
                  setIsEditMode(false);
                }}
                className="text-[#A3A3A3] hover:text-[#E8E5DE] transition-colors cursor-pointer flex items-center gap-1.5 font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
