import { useState, useEffect } from 'react';
import { Sidebar, type SubFilterType } from './components/Sidebar';
import { NoteEditor } from './components/NoteEditor';
import { LockScreen } from './components/LockScreen';
import { DrawingCanvas } from './components/DrawingCanvas';
import { EmptyState } from './components/EmptyState';
import { Dashboard } from './components/Dashboard';
import { type Note, type Category, type SortOption } from './types';
import { Plus, Menu, X, Trash2, FileText, Table, TrendingUp, DollarSign, CheckCircle } from 'lucide-react';
import { BasicDetails } from './components/BasicDetails';
import { AutoBriefings } from './components/AutoBriefings';

const INITIAL_CATEGORIES: Category[] = [];
const INITIAL_NOTES: Note[] = [];

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem('aura_dark_mode');
    return stored === null ? true : stored === 'true';
  });

  useEffect(() => {
    window.history.pushState({ page: 'home' }, '');

    const handlePopState = () => {
      window.history.pushState({ page: 'home' }, '');
      setSelectedSubFilter('none');
      setSelectedCategoryId('all');
      setViewMode('home');
      setUnlockedNoteIds([]);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Developer Portal & Feedback Modals
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  const [showDevLoginWelcome, setShowDevLoginWelcome] = useState(false);
  const [showDevPortalWelcome, setShowDevPortalWelcome] = useState(false);
  const [devUserWelcome, setDevUserWelcome] = useState('');
  const [devPassWelcome, setDevPassWelcome] = useState('');
  const [devLoginErrorWelcome, setDevLoginErrorWelcome] = useState('');
  const [isDevLoggedWelcome, setIsDevLoggedWelcome] = useState(() => {
    return sessionStorage.getItem('antigravity_dev_logged_in') === 'true';
  });
  const [feedbacksWelcome, setFeedbacksWelcome] = useState<any[]>([]);

  const loadFeedbacksWelcome = () => {
    const saved = localStorage.getItem('antigravity_web_feedback');
    if (saved) {
      try {
        setFeedbacksWelcome(JSON.parse(saved));
      } catch {
        setFeedbacksWelcome([]);
      }
    } else {
      setFeedbacksWelcome([]);
    }
  };

  useEffect(() => {
    if (showDevPortalWelcome) {
      loadFeedbacksWelcome();
    }
  }, [showDevPortalWelcome]);

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    const existing = localStorage.getItem('antigravity_web_feedback');
    const list = existing ? JSON.parse(existing) : [];
    list.push({
      id: 'fb-' + Date.now(),
      text: feedbackText,
      timestamp: new Date().toISOString(),
    });
    localStorage.setItem('antigravity_web_feedback', JSON.stringify(list));
    setFeedbackText('');
    setFeedbackSaved(true);
    setTimeout(() => {
      setFeedbackSaved(false);
      setShowFeedbackModal(false);
    }, 1200);
  };

  const handleDevLoginSubmitWelcome = (e: React.FormEvent) => {
    e.preventDefault();
    if (devUserWelcome === 'developer' && devPassWelcome === 'dev@2024') {
      setIsDevLoggedWelcome(true);
      sessionStorage.setItem('antigravity_dev_logged_in', 'true');
      setShowDevLoginWelcome(false);
      setShowDevPortalWelcome(true);
      setDevUserWelcome('');
      setDevPassWelcome('');
      setDevLoginErrorWelcome('');
    } else {
      setDevLoginErrorWelcome('Invalid credentials. Access denied.');
    }
  };

  const handleDevLogoutWelcome = () => {
    setIsDevLoggedWelcome(false);
    sessionStorage.removeItem('antigravity_dev_logged_in');
    setShowDevPortalWelcome(false);
  };

  const handleDeleteFeedbackWelcome = (id: string) => {
    const saved = localStorage.getItem('antigravity_web_feedback');
    if (saved) {
      try {
        const list = JSON.parse(saved);
        const filtered = list.filter((f: any) => f.id !== id);
        localStorage.setItem('antigravity_web_feedback', JSON.stringify(filtered));
        setFeedbacksWelcome(filtered);
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleClearAllWelcome = () => {
    localStorage.removeItem('antigravity_web_feedback');
    setFeedbacksWelcome([]);
  };

  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem('aura_notes_list_v3');
    const initialNotes: Note[] = saved ? JSON.parse(saved) : INITIAL_NOTES;
    return initialNotes.map((note, index) => {
      if (note.customIndex === undefined) {
        return { ...note, customIndex: index };
      }
      return note;
    });
  });

  const [viewMode, setViewMode] = useState<'home' | 'editor'>('home');

  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('aura_categories_list_v3');
    const list = saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
    return list.filter((c: Category) => !c.isDefault);
  });

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedSubFilter, setSelectedSubFilter] = useState<SubFilterType>('none');
  const [selectedNoteId, setSelectedNoteId] = useState<string>(() => {
    const active = notes.filter((n) => !n.deleted && !n.archived);
    return active.length > 0 ? active[0].id : '';
  });
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [sortBy, setSortBy] = useState<SortOption>(() => {
    const saved = localStorage.getItem('aura_sort_by');
    return (saved as SortOption) || 'updated-desc';
  });

  useEffect(() => {
    localStorage.setItem('aura_sort_by', sortBy);
  }, [sortBy]);

  const [lockedNoteToUnlock, setLockedNoteToUnlock] = useState<Note | null>(null);
  const [setupPasscodeNoteId, setSetupPasscodeNoteId] = useState<string | null>(null);
  const [unlockedNoteIds, setUnlockedNoteIds] = useState<string[]>([]);
  const [lockedNoteToRemoveLock, setLockedNoteToRemoveLock] = useState<string | null>(null);
  const [lockedNoteToDelete, setLockedNoteToDelete] = useState<string | null>(null);
  const [showCreateNoteTypeModal, setShowCreateNoteTypeModal] = useState<boolean>(false);
  const [drawingOpen, setDrawingOpen] = useState<boolean>(false);

  useEffect(() => {
    localStorage.setItem('aura_notes_list_v3', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    cleanUpEmptyNotes();
  }, []);

  useEffect(() => {
    localStorage.setItem('aura_categories_list_v3', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.add('dark');
    localStorage.setItem('aura_dark_mode', darkMode ? 'true' : 'false');
  }, [darkMode]);

  const handleSelectNote = (note: Note): boolean => {
    if (note.locked && !unlockedNoteIds.includes(note.id)) {
      setLockedNoteToUnlock(note);
      return false;
    } else {
      setSelectedNoteId(note.id);
      return true;
    }
  };

  const handleUnlockSuccess = () => {
    if (lockedNoteToUnlock) {
      setUnlockedNoteIds((prev) => [...prev, lockedNoteToUnlock.id]);
      setSelectedNoteId(lockedNoteToUnlock.id);
      setViewMode('editor');
      setLockedNoteToUnlock(null);
    }
  };

  const handleUpdateNote = (updatedNote: Note) => {
    setNotes((prevNotes) => prevNotes.map((n) => (n.id === updatedNote.id ? updatedNote : n)));
  };

  const handlePinNote = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotes((prevNotes) =>
      prevNotes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned, updatedAt: new Date().toISOString() } : n))
    );
  };

  const handleDeleteNote = (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;

    if (note.locked) {
      setLockedNoteToDelete(id);
      return;
    }

    executeDeleteNote(id);
  };

  const executeDeleteNote = (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;

    if (note.deleted) {
      const updatedNotes = notes.filter((n) => n.id !== id);
      setNotes(updatedNotes);
      const remaining = updatedNotes.filter((n) => n.deleted);
      setSelectedNoteId(remaining.length > 0 ? remaining[0].id : '');
    } else {
      const updatedNotes = notes.map((n) =>
        n.id === id ? { ...n, deleted: true, pinned: false, archived: false, updatedAt: new Date().toISOString() } : n
      );
      setNotes(updatedNotes);
      const remaining = updatedNotes.filter((n) => !n.deleted && !n.archived);
      setSelectedNoteId(remaining.length > 0 ? remaining[0].id : '');
    }

    setViewMode('home');
  };

  const cleanUpEmptyNotes = (excludeCurrentId?: string) => {
    setNotes((prevNotes) => {
      const updated = prevNotes.filter((note) => {
        if (excludeCurrentId && note.id === excludeCurrentId) {
          return true;
        }

        const isTitleEmpty = !note.title || note.title.trim() === '';

        let isContentEmpty = false;
        if (!note.type || note.type === 'note' || note.type === 'document') {
          const cleanText = note.content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
          isContentEmpty = cleanText === '' && !note.image && !note.drawing && (!note.checklist || note.checklist.length === 0);
        } else if (note.type === 'sheet') {
          try {
            const parsed = JSON.parse(note.content);
            const cells = parsed.data || {};
            const hasValues = Object.values(cells).some((cell: any) => cell && cell.value && cell.value.trim() !== '');
            isContentEmpty = !hasValues;
          } catch {
            isContentEmpty = true;
          }
        } else if (note.type === 'tracker') {
          try {
            const parsed = JSON.parse(note.content);
            isContentEmpty = !parsed.subjects || parsed.subjects.length === 0;
          } catch {
            isContentEmpty = true;
          }
        } else if (note.type === 'expense') {
          try {
            const parsed = JSON.parse(note.content);
            isContentEmpty = !parsed.transactions || parsed.transactions.length === 0;
          } catch {
            isContentEmpty = true;
          }
        }

        if (isTitleEmpty && isContentEmpty) {
          return false;
        }
        return true;
      });

      if (selectedNoteId && !updated.some((n) => n.id === selectedNoteId)) {
        const remaining = updated.filter((n) => !n.deleted && !n.archived);
        setSelectedNoteId(remaining.length > 0 ? remaining[0].id : '');
      }

      return updated;
    });
  };

  const handleRestoreNote = (id: string) => {
    const updatedNotes = notes.map((n) =>
      n.id === id ? { ...n, deleted: false, updatedAt: new Date().toISOString() } : n
    );
    setNotes(updatedNotes);
    setSelectedNoteId(id);
    setSelectedSubFilter('none');
  };

  const handleArchiveNote = (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;

    const isArchived = !note.archived;
    const updatedNotes = notes.map((n) =>
      n.id === id ? { ...n, archived: isArchived, pinned: false, updatedAt: new Date().toISOString() } : n
    );
    setNotes(updatedNotes);

    if (isArchived) {
      const remaining = updatedNotes.filter((n) => !n.deleted && !n.archived);
      setSelectedNoteId(remaining.length > 0 ? remaining[0].id : '');
    }
  };

  const handleBatchDelete = (ids: string[]) => {
    setNotes((prevNotes) => {
      const firstNote = prevNotes.find((n) => ids.includes(n.id));
      if (!firstNote) return prevNotes;
      if (firstNote.deleted) {
        return prevNotes.filter((n) => !ids.includes(n.id));
      } else {
        return prevNotes.map((n) =>
          ids.includes(n.id) ? { ...n, deleted: true, pinned: false, archived: false, updatedAt: new Date().toISOString() } : n
        );
      }
    });
  };

  const handleBatchArchive = (ids: string[], archiveState: boolean) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) =>
        ids.includes(n.id) ? { ...n, archived: archiveState, pinned: false, updatedAt: new Date().toISOString() } : n
      )
    );
  };

  const handleBatchPin = (ids: string[], pinState: boolean) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => (ids.includes(n.id) ? { ...n, pinned: pinState, updatedAt: new Date().toISOString() } : n))
    );
  };

  const handleBatchLock = (ids: string[]) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => (ids.includes(n.id) ? { ...n, locked: !n.locked, updatedAt: new Date().toISOString() } : n))
    );
  };

  const handleBatchRestore = (ids: string[]) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => (ids.includes(n.id) ? { ...n, deleted: false, updatedAt: new Date().toISOString() } : n))
    );
  };

  const handleToggleLock = (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;

    if (note.locked) {
      setLockedNoteToRemoveLock(id);
    } else {
      setSetupPasscodeNoteId(id);
    }
  };

  const handleToggleHideNote = (id: string) => {
    setNotes((prevNotes) =>
      prevNotes.map((n) => {
        if (n.id === id) {
          return { ...n, hidden: !n.hidden, updatedAt: new Date().toISOString() };
        }
        return n;
      })
    );
  };

  const handleReorderNotes = (draggedId: string, targetId: string) => {
    setNotes((prevNotes) => {
      const draggedIndex = prevNotes.findIndex((n) => n.id === draggedId);
      const targetIndex = prevNotes.findIndex((n) => n.id === targetId);
      if (draggedIndex === -1 || targetIndex === -1) return prevNotes;

      const reordered = [...prevNotes];
      const [removed] = reordered.splice(draggedIndex, 1);
      reordered.splice(targetIndex, 0, removed);

      return reordered.map((note, idx) => ({
        ...note,
        customIndex: idx,
      }));
    });
  };

  const handleSetPasscode = (passcode: string) => {
    if (setupPasscodeNoteId) {
      setNotes((prevNotes) =>
        prevNotes.map((n) => {
          if (n.id === setupPasscodeNoteId) {
            return { ...n, locked: true, passcode, updatedAt: new Date().toISOString() };
          }
          return n;
        })
      );
      setUnlockedNoteIds((prev) => [...prev, setupPasscodeNoteId]);
      setSetupPasscodeNoteId(null);
    }
  };

  const handleCreateNote = (type: 'note' | 'document' | 'sheet' | 'tracker' | 'expense' = 'note') => {
    cleanUpEmptyNotes();
    const minIndex = notes.length > 0 ? Math.min(...notes.map((n) => n.customIndex ?? 0)) : 0;

    let initialTitle = '';
    let initialContent = '';

    if (type === 'sheet') {
      initialContent = JSON.stringify({
        data: {},
        rowCount: 30,
        colCount: 10,
      });
    } else if (type === 'tracker') {
      initialTitle = 'New Progress Tracker';
      initialContent = JSON.stringify({
        milestones: [],
        subjects: [],
        aiReport: '',
        rowLabel: 'Metric',
        columnLabel: 'Interval',
        benchmarkLabel: 'Target',
        unit: '%',
        showBenchmark: true,
        showGrades: false,
      });
    } else if (type === 'expense') {
      initialTitle = 'Monthly Expenses';
      initialContent = JSON.stringify({
        transactions: [],
        categories: ['Salary', 'Rent', 'Food', 'Entertainment'],
        aiReport: '',
      });
    }

    const newNote: Note = {
      id: `note-${Math.random().toString(36).substr(2, 9)}`,
      title: initialTitle,
      content: initialContent,
      type,
      categoryId: selectedCategoryId === 'all' ? undefined : selectedCategoryId,
      updatedAt: new Date().toISOString(),
      pinned: false,
      locked: false,
      archived: false,
      deleted: false,
      customIndex: minIndex - 1,
    };
    setNotes((prev) => [newNote, ...prev]);
    setSelectedNoteId(newNote.id);
    setSelectedSubFilter('none');
    setViewMode('editor');
  };

  const handleCreateCategory = (name: string) => {
    const id = name.toLowerCase().replace(/\s+/g, '-');
    if (categories.some((c) => c.id === id)) return;
    const newCat: Category = {
      id,
      name,
      icon: 'Folder',
      isDefault: false,
    };
    setCategories((prev) => [...prev, newCat]);
  };

  const handleUpdateNoteCategory = (noteId: string, categoryId: string | undefined) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, categoryId, updatedAt: new Date().toISOString() } : n))
    );
  };

  const getFilteredNotes = () => {
    if (selectedSubFilter === 'details' || selectedSubFilter === 'briefings') {
      return [];
    }
    const filtered = notes.filter((note) => {
      if (selectedSubFilter === 'deleted') {
        if (!note.deleted) return false;
      } else if (selectedSubFilter === 'archive') {
        if (!note.archived || note.deleted) return false;
      } else if (selectedSubFilter === 'locked') {
        if (!note.locked || note.deleted || note.archived) return false;
      } else if (selectedSubFilter === 'tracker') {
        if (note.type !== 'tracker' || note.deleted || note.archived) return false;
      } else if (selectedSubFilter === 'expense') {
        if (note.type !== 'expense' || note.deleted || note.archived) return false;
      } else {
        if (note.deleted || note.archived || note.hidden) return false;
        if (selectedCategoryId !== 'all' && note.categoryId !== selectedCategoryId) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchTitle = note.title.toLowerCase().includes(query);
        const matchContent = note.content.toLowerCase().includes(query);
        if (!matchTitle && !matchContent) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'updated-desc') {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
      if (sortBy === 'updated-asc') {
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      }
      if (sortBy === 'title-asc') {
        return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      }
      if (sortBy === 'title-desc') {
        return b.title.localeCompare(a.title, undefined, { sensitivity: 'base' });
      }
      if (sortBy === 'custom') {
        const orderA = a.customIndex ?? 0;
        const orderB = b.customIndex ?? 0;
        return orderA - orderB;
      }
      return 0;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) {
        if (e.key.toLowerCase() === 'n') {
          e.preventDefault();
          handleCreateNote();
          setViewMode('editor');
        } else if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          setViewMode('home');
        } else if (e.key.toLowerCase() === 'd') {
          e.preventDefault();
          setDarkMode((prev) => !prev);
        } else if (e.key.toLowerCase() === 's') {
          e.preventDefault();
          setIsSidebarOpen((prev) => !prev);
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setViewMode('home');
        setSelectedSubFilter('none');

        const searchBtn = document.getElementById('search-toggle-btn');
        if (searchBtn) searchBtn.click();
        setTimeout(() => {
          const searchInput = document.getElementById('dashboard-search-input');
          if (searchInput) {
            searchInput.focus();
            (searchInput as HTMLInputElement).select();
          }
        }, 50);
      }

      if (e.key === 'Escape') {
        setIsSidebarOpen(false);
        setSetupPasscodeNoteId(null);
        setLockedNoteToUnlock(null);
        setDrawingOpen(false);
        setShowCreateNoteTypeModal(false);
        setShowFeedbackModal(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCategoryId]);

  const filteredNotes = getFilteredNotes();
  const activeNote = notes.find((n) => n.id === selectedNoteId) || null;

  const sidebarProps = {
    selectedSubFilter,
    selectedCategoryId,
    categories,
    notes,
    onSelectCategory: (id: string) => {
      setSelectedCategoryId(id);
      setSelectedSubFilter('none');
      setIsSidebarOpen(false);
      setUnlockedNoteIds([]);
      setViewMode('home');
      cleanUpEmptyNotes();
    },
    onSelectSubFilter: (filter: SubFilterType) => {
      setSelectedSubFilter(filter);
      setSelectedCategoryId('all');
      setIsSidebarOpen(false);
      setUnlockedNoteIds([]);
      setViewMode('home');
      cleanUpEmptyNotes();
    },
    onCreateCategory: handleCreateCategory,
    onCreateNew: () => {
      setIsSidebarOpen(false);
      setShowCreateNoteTypeModal(true);
    },
    onOpenFeedback: () => {
      setIsSidebarOpen(false);
      setShowFeedbackModal(true);
    },
    onOpenDevPortal: () => {
      setIsSidebarOpen(false);
      if (isDevLoggedWelcome) {
        setShowDevPortalWelcome(true);
      } else {
        setShowDevLoginWelcome(true);
      }
    },
  };

  return (
    <div className="w-full h-full flex bg-[#101112] text-[#E8E5DE] overflow-hidden relative">
      {/* Persistent Desktop Left Sidebar */}
      <div className="hidden md:flex h-full shrink-0">
        <Sidebar {...sidebarProps} />
      </div>

      {/* Mobile Drawer Sidebar */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-[#101112]/80 z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      <div
        className={`fixed top-0 bottom-0 left-0 z-50 md:hidden transition-transform duration-200 transform ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } w-72 h-full`}
      >
        <Sidebar {...sidebarProps} onCloseMobile={() => setIsSidebarOpen(false)} />
      </div>

      {/* Main Content Workspace */}
      <div className="relative z-10 flex-1 h-full flex flex-col overflow-hidden min-w-0">
        {selectedSubFilter === 'details' ? (
          <div className="flex-1 flex flex-col overflow-hidden bg-[#101112]">
            <div className="px-4 py-2.5 border-b border-[#2B2E31] flex items-center gap-3 md:hidden shrink-0">
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 text-[#E8E5DE] border border-[#2B2E31] hover:border-[#C5A46D] cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <span className="font-semibold text-xs uppercase tracking-wider text-[#E8E5DE]">Navigation</span>
            </div>
            <BasicDetails darkMode={darkMode} onBackToHome={() => setSelectedSubFilter('none')} />
          </div>
        ) : selectedSubFilter === 'briefings' ? (
          <div className="flex-1 flex flex-col overflow-hidden bg-[#101112]">
            <div className="px-4 py-2.5 border-b border-[#2B2E31] flex items-center gap-3 md:hidden shrink-0">
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 text-[#E8E5DE] border border-[#2B2E31] hover:border-[#C5A46D] cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <span className="font-semibold text-xs uppercase tracking-wider text-[#E8E5DE]">Navigation</span>
            </div>
            <AutoBriefings darkMode={darkMode} onBackToHome={() => setSelectedSubFilter('none')} />
          </div>
        ) : viewMode === 'home' ? (
          <Dashboard
            notes={filteredNotes}
            selectedCategoryId={selectedCategoryId}
            selectedSubFilter={selectedSubFilter}
            categories={categories}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSelectCategory={setSelectedCategoryId}
            onSelectNote={(note) => {
              const success = handleSelectNote(note);
              if (success) {
                setViewMode('editor');
              }
            }}
            onCreateNote={() => setShowCreateNoteTypeModal(true)}
            onCreateNoteWithType={handleCreateNote}
            onPinNote={handlePinNote}
            onArchiveNote={handleArchiveNote}
            onDeleteNote={handleDeleteNote}
            onRestoreNote={handleRestoreNote}
            onBatchDelete={handleBatchDelete}
            onBatchArchive={handleBatchArchive}
            onBatchPin={handleBatchPin}
            onBatchLock={handleBatchLock}
            onBatchRestore={handleBatchRestore}
            onUpdateNoteCategory={handleUpdateNoteCategory}
            onCreateCategory={handleCreateCategory}
            onToggleSidebar={() => setIsSidebarOpen(true)}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode(!darkMode)}
            onToggleLock={handleToggleLock}
            onToggleHideNote={handleToggleHideNote}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onReorderNotes={handleReorderNotes}
          />
        ) : (
          <div className="flex-1 h-full overflow-hidden flex flex-col bg-[#101112]">
            {activeNote && (!activeNote.locked || unlockedNoteIds.includes(activeNote.id)) ? (
              <NoteEditor
                note={activeNote}
                onUpdateNote={handleUpdateNote}
                onDeleteNote={handleDeleteNote}
                onArchiveNote={handleArchiveNote}
                onToggleLock={handleToggleLock}
                onOpenDrawing={() => setDrawingOpen(true)}
                onCreateNewNote={() => setShowCreateNoteTypeModal(true)}
                onRestoreNote={handleRestoreNote}
                onBackToHome={() => {
                  setUnlockedNoteIds([]);
                  setViewMode('home');
                  cleanUpEmptyNotes();
                }}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode(!darkMode)}
                categories={categories}
              />
            ) : activeNote && activeNote.locked ? (
              <div className="flex-1 h-full flex flex-col items-center justify-center bg-[#101112] p-8 text-center">
                <EmptyState
                  title="Document Locked"
                  description="Unlock this document from the workspace list to view and edit its contents."
                  onActionClick={() => setViewMode('home')}
                  actionText="Return to Workspace"
                />
              </div>
            ) : (
              <div className="flex-1 h-full flex items-center justify-center bg-[#101112] p-8">
                <EmptyState
                  title="No Document Selected"
                  description="Select a document from the workspace or create a new one to begin writing."
                  onActionClick={() => setShowCreateNoteTypeModal(true)}
                  actionText="Create Document"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lock Passcode Modal */}
      {lockedNoteToUnlock && (
        <LockScreen
          mode="enter"
          correctPasscode={lockedNoteToUnlock.passcode || '1234'}
          onUnlock={handleUnlockSuccess}
          onClose={() => setLockedNoteToUnlock(null)}
        />
      )}

      {/* Remove Lock Passcode Modal */}
      {lockedNoteToRemoveLock && (
        <LockScreen
          mode="enter"
          correctPasscode={notes.find((n) => n.id === lockedNoteToRemoveLock)?.passcode || '1234'}
          onUnlock={() => {
            setNotes((prevNotes) =>
              prevNotes.map((n) => {
                if (n.id === lockedNoteToRemoveLock) {
                  return { ...n, locked: false, hidden: false, passcode: undefined, updatedAt: new Date().toISOString() };
                }
                return n;
              })
            );
            setUnlockedNoteIds((prev) => prev.filter((nid) => nid !== lockedNoteToRemoveLock));
            setLockedNoteToRemoveLock(null);
          }}
          onClose={() => setLockedNoteToRemoveLock(null)}
        />
      )}

      {/* Delete Locked Note Modal */}
      {lockedNoteToDelete && (
        <LockScreen
          mode="enter"
          correctPasscode={notes.find((n) => n.id === lockedNoteToDelete)?.passcode || '1234'}
          onUnlock={() => {
            executeDeleteNote(lockedNoteToDelete);
            setLockedNoteToDelete(null);
          }}
          onClose={() => setLockedNoteToDelete(null)}
        />
      )}

      {/* Set Passcode Setup Modal */}
      {setupPasscodeNoteId && (
        <LockScreen
          mode="setup"
          onSetPasscode={handleSetPasscode}
          onClose={() => setSetupPasscodeNoteId(null)}
        />
      )}

      {/* Drawing Canvas Modal */}
      {drawingOpen && activeNote && (
        <DrawingCanvas
          initialDrawing={activeNote.drawing}
          onSave={(dataUrl) => {
            if (activeNote.type === 'document') {
              const imgHtml = `<p><img src="${dataUrl}" style="max-width: 100%; border-radius: 0px; margin: 12px 0; border: 1px solid #2B2E31;" /></p>`;
              handleUpdateNote({
                ...activeNote,
                content: activeNote.content + imgHtml,
                updatedAt: new Date().toISOString(),
              });
            } else {
              handleUpdateNote({
                ...activeNote,
                drawing: dataUrl,
                updatedAt: new Date().toISOString(),
              });
            }
            setDrawingOpen(false);
          }}
          onClose={() => setDrawingOpen(false)}
        />
      )}

      {/* Create New Workspace Type Modal */}
      {showCreateNoteTypeModal && (
        <div
          className="fixed inset-0 z-50 bg-[#101112]/80 flex items-center justify-center p-4 select-none"
          onClick={() => setShowCreateNoteTypeModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1C1E20] border border-[#3A3E42] p-6 max-w-md w-full text-[#E8E5DE]"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#2B2E31] mb-4">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#E8E5DE]">
                  Create Workspace
                </h3>
                <p className="text-xs text-[#A3A3A3] mt-0.5">Select a document format</p>
              </div>
              <button
                onClick={() => setShowCreateNoteTypeModal(false)}
                className="p-1 text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 mb-5">
              {[
                { type: 'note' as const, label: 'Standard Note', desc: 'Clean rich-text note with tasks & sketches', icon: Plus },
                { type: 'document' as const, label: 'Word Document', desc: 'Structured editorial page with tables', icon: FileText },
                { type: 'sheet' as const, label: 'Spreadsheet', desc: 'Formula-enabled grid with live charts', icon: Table },
                { type: 'tracker' as const, label: 'Progress Tracker', desc: 'Metrics, benchmarks, and trend reports', icon: TrendingUp },
                { type: 'expense' as const, label: 'Expense Tracker', desc: 'Income/expense ledger & cashflow analysis', icon: DollarSign },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.type}
                    onClick={() => {
                      handleCreateNote(item.type);
                      setShowCreateNoteTypeModal(false);
                    }}
                    className="w-full flex items-center gap-3.5 p-3 border border-[#2B2E31] hover:border-[#C5A46D] bg-[#101112] hover:bg-[#151618] transition-colors text-left cursor-pointer group"
                  >
                    <div className="w-9 h-9 border border-[#2B2E31] group-hover:border-[#C5A46D] bg-[#1C1E20] flex items-center justify-center text-[#C5A46D] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-xs text-[#E8E5DE] group-hover:text-[#C5A46D]">
                        {item.label}
                      </h4>
                      <p className="text-[11px] text-[#A3A3A3] mt-0.5">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-3 border-t border-[#2B2E31]">
              <button
                onClick={() => setShowCreateNoteTypeModal(false)}
                className="px-4 py-1.5 border border-[#2B2E31] text-xs font-medium text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div
          className="fixed inset-0 bg-[#101112]/80 z-50 flex items-center justify-center p-4"
          onClick={() => setShowFeedbackModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1C1E20] border border-[#3A3E42] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#2B2E31]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E8E5DE]">
                Workspace Feedback
              </h4>
              <button
                onClick={() => setShowFeedbackModal(false)}
                className="text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#A3A3A3]">
              Share suggestions or comments. Feedback is stored locally for the Developer Portal.
            </p>
            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Write your feedback..."
                className="w-full h-28 p-3 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs text-[#E8E5DE] outline-none resize-none placeholder:text-[#6E7175]"
                required
              />
              <div className="flex justify-between items-center">
                {feedbackSaved ? (
                  <span className="text-xs text-[#C5A46D] font-medium flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5" /> Saved locally.
                  </span>
                ) : (
                  <div />
                )}
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Developer Login Modal */}
      {showDevLoginWelcome && (
        <div className="fixed inset-0 bg-[#101112]/80 z-50 flex items-center justify-center p-4 select-none">
          <div className="w-full max-w-sm bg-[#1C1E20] border border-[#3A3E42] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2B2E31]">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E8E5DE]">Developer Portal</h4>
              <button
                type="button"
                onClick={() => {
                  setShowDevLoginWelcome(false);
                  setDevLoginErrorWelcome('');
                }}
                className="text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDevLoginSubmitWelcome} className="space-y-4 text-xs">
              {devLoginErrorWelcome && (
                <div className="p-2.5 bg-[#101112] text-[#C5A46D] border border-[#C5A46D] text-[11px] font-medium">
                  {devLoginErrorWelcome}
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-[#A3A3A3] font-semibold uppercase tracking-wider text-[10px]">
                  Developer ID
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter developer ID"
                  value={devUserWelcome}
                  onChange={(e) => setDevUserWelcome(e.target.value)}
                  className="w-full px-3 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-[#E8E5DE] outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[#A3A3A3] font-semibold uppercase tracking-wider text-[10px]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter password"
                  value={devPassWelcome}
                  onChange={(e) => setDevPassWelcome(e.target.value)}
                  className="w-full px-3 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-[#E8E5DE] outline-none"
                />
              </div>
              <div className="flex gap-2 justify-end pt-2 border-t border-[#2B2E31]">
                <button
                  type="button"
                  onClick={() => {
                    setShowDevLoginWelcome(false);
                    setDevLoginErrorWelcome('');
                  }}
                  className="px-4 py-2 border border-[#2B2E31] text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] font-semibold uppercase tracking-wider cursor-pointer"
                >
                  Login
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Developer Feedback Portal Modal */}
      {showDevPortalWelcome && (
        <div className="fixed inset-0 bg-[#101112]/80 z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#1C1E20] border border-[#3A3E42] p-6 space-y-4 flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between pb-3 border-b border-[#2B2E31] shrink-0">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E8E5DE]">
                  Developer Feedback Portal
                </h4>
                <p className="text-[11px] text-[#A3A3A3] mt-0.5">Manage locally stored user feedback.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleClearAllWelcome}
                  disabled={feedbacksWelcome.length === 0}
                  className="px-3 py-1.5 border border-[#2B2E31] hover:border-[#C5A46D] disabled:opacity-40 text-[#E8E5DE] text-[10px] font-semibold uppercase cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  onClick={handleDevLogoutWelcome}
                  className="px-3 py-1.5 border border-[#2B2E31] hover:border-[#C5A46D] text-[#A3A3A3] hover:text-[#E8E5DE] text-[10px] font-semibold uppercase cursor-pointer"
                >
                  Logout
                </button>
                <button
                  type="button"
                  onClick={() => setShowDevPortalWelcome(false)}
                  className="p-1 text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 py-1 text-left">
              {feedbacksWelcome.length === 0 ? (
                <div className="text-center py-12 text-[#6E7175] text-xs border border-dashed border-[#2B2E31] bg-[#101112]">
                  No feedback received yet.
                </div>
              ) : (
                feedbacksWelcome.map((fb) => (
                  <div
                    key={fb.id}
                    className="p-4 bg-[#101112] border border-[#2B2E31] flex justify-between items-start gap-4"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#E8E5DE] leading-relaxed whitespace-pre-wrap">{fb.text}</p>
                      <span className="text-[10px] font-mono text-[#6E7175] block">
                        {new Date(fb.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteFeedbackWelcome(fb.id)}
                      className="p-1.5 border border-transparent hover:border-[#C5A46D] text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer shrink-0"
                      title="Delete Feedback"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
