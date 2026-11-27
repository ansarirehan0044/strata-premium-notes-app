import React, { useState } from 'react';
import {
  Lock,
  Trash2,
  Folder,
  Archive,
  TrendingUp,
  DollarSign,
  User,
  Calendar,
  Plus,
  FileText,
  MessageSquare,
  Terminal,
  X,
} from 'lucide-react';
import { type Category, type Note } from '../types';

export type SubFilterType =
  | 'none'
  | 'archive'
  | 'locked'
  | 'deleted'
  | 'tracker'
  | 'expense'
  | 'details'
  | 'briefings';

interface SidebarProps {
  selectedSubFilter: SubFilterType;
  selectedCategoryId?: string;
  categories?: Category[];
  notes?: Note[];
  onSelectCategory: (id: string) => void;
  onSelectSubFilter: (filter: SubFilterType) => void;
  onCreateCategory?: (name: string) => void;
  onCreateNew?: () => void;
  onOpenFeedback?: () => void;
  onOpenDevPortal?: () => void;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  selectedSubFilter,
  selectedCategoryId = 'all',
  categories = [],
  notes = [],
  onSelectCategory,
  onSelectSubFilter,
  onCreateCategory,
  onCreateNew,
  onOpenFeedback,
  onOpenDevPortal,
  onCloseMobile,
}) => {
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const activeCount = notes.filter((n) => !n.deleted && !n.archived && !n.hidden).length;
  const trackerCount = notes.filter((n) => n.type === 'tracker' && !n.deleted && !n.archived).length;
  const expenseCount = notes.filter((n) => n.type === 'expense' && !n.deleted && !n.archived).length;
  const lockedCount = notes.filter((n) => n.locked && !n.deleted && !n.archived).length;
  const archiveCount = notes.filter((n) => n.archived && !n.deleted).length;
  const deletedCount = notes.filter((n) => n.deleted).length;

  const handleFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim() && onCreateCategory) {
      onCreateCategory(newFolderName.trim());
      setNewFolderName('');
      setIsAddingFolder(false);
    }
  };

  const navItemClass = (isActive: boolean) =>
    `w-full text-left px-3 py-2 text-xs font-medium transition-colors flex items-center justify-between cursor-pointer border-l-2 ${
      isActive
        ? 'bg-[#1C1E20] text-[#E8E5DE] border-[#C5A46D]'
        : 'text-[#A3A3A3] border-transparent hover:bg-[#1C1E20]/60 hover:text-[#E8E5DE]'
    }`;

  return (
    <aside className="w-full md:w-[256px] h-full flex flex-col bg-[#101112] border-r border-[#2B2E31] select-none shrink-0 overflow-hidden">
      {/* Brand Header */}
      <div className="h-14 px-4 border-b border-[#2B2E31] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 border border-[#C5A46D] bg-[#1C1E20] flex items-center justify-center text-[#C5A46D] font-semibold text-xs tracking-wider">
            S
          </div>
          <div>
            <h1 className="text-xs font-semibold tracking-[0.14em] text-[#E8E5DE] uppercase leading-none">
              STRATA
            </h1>
            <p className="text-[10px] text-[#A3A3A3] tracking-wider uppercase mt-0.5 leading-none">
              Workspace
            </p>
          </div>
        </div>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="md:hidden p-1.5 text-[#A3A3A3] hover:text-[#E8E5DE] border border-transparent hover:border-[#2B2E31] cursor-pointer"
            title="Close Sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Primary Action */}
      {onCreateNew && (
        <div className="p-3 border-b border-[#2B2E31] shrink-0">
          <button
            onClick={onCreateNew}
            className="w-full py-2 px-3 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Document
          </button>
        </div>
      )}

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto py-3 space-y-5">
        {/* Workspace Section */}
        <div>
          <div className="px-4 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E7175]">
            Workspace
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => {
                onSelectSubFilter('none');
                onSelectCategory('all');
              }}
              className={navItemClass(selectedSubFilter === 'none' && selectedCategoryId === 'all')}
            >
              <span className="flex items-center gap-2.5">
                <FileText className={`w-3.5 h-3.5 ${selectedSubFilter === 'none' && selectedCategoryId === 'all' ? 'text-[#C5A46D]' : 'text-[#A3A3A3]'}`} />
                All Notes
              </span>
              <span className="text-[10px] font-mono text-[#A3A3A3]">{activeCount}</span>
            </button>

            <button
              onClick={() => onSelectSubFilter('briefings')}
              className={navItemClass(selectedSubFilter === 'briefings')}
            >
              <span className="flex items-center gap-2.5">
                <Calendar className={`w-3.5 h-3.5 ${selectedSubFilter === 'briefings' ? 'text-[#C5A46D]' : 'text-[#A3A3A3]'}`} />
                Meetings
              </span>
            </button>

            <button
              onClick={() => onSelectSubFilter('tracker')}
              className={navItemClass(selectedSubFilter === 'tracker')}
            >
              <span className="flex items-center gap-2.5">
                <TrendingUp className={`w-3.5 h-3.5 ${selectedSubFilter === 'tracker' ? 'text-[#C5A46D]' : 'text-[#A3A3A3]'}`} />
                Progress Trackers
              </span>
              {trackerCount > 0 && (
                <span className="text-[10px] font-mono text-[#A3A3A3]">{trackerCount}</span>
              )}
            </button>

            <button
              onClick={() => onSelectSubFilter('expense')}
              className={navItemClass(selectedSubFilter === 'expense')}
            >
              <span className="flex items-center gap-2.5">
                <DollarSign className={`w-3.5 h-3.5 ${selectedSubFilter === 'expense' ? 'text-[#C5A46D]' : 'text-[#A3A3A3]'}`} />
                Finance Trackers
              </span>
              {expenseCount > 0 && (
                <span className="text-[10px] font-mono text-[#A3A3A3]">{expenseCount}</span>
              )}
            </button>
          </div>
        </div>

        {/* Folders / Categories Section */}
        <div>
          <div className="px-4 mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E7175]">
              Folders
            </span>
            {onCreateCategory && (
              <button
                onClick={() => setIsAddingFolder(!isAddingFolder)}
                className="text-[#A3A3A3] hover:text-[#C5A46D] transition-colors cursor-pointer p-0.5"
                title="New Folder"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {isAddingFolder && (
            <form onSubmit={handleFolderSubmit} className="px-3 mb-2 flex gap-1">
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#1C1E20] border border-[#2B2E31] focus:border-[#C5A46D] text-xs text-[#E8E5DE] placeholder:text-[#6E7175] outline-none"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 bg-[#C5A46D] text-[#101112] text-[10px] font-semibold uppercase cursor-pointer hover:bg-[#D4B684]"
              >
                Add
              </button>
            </form>
          )}

          <div className="space-y-0.5">
            {categories.length === 0 ? (
              <div className="px-4 py-1.5 text-[11px] text-[#6E7175]">
                No folders yet
              </div>
            ) : (
              categories.map((cat) => {
                const count = notes.filter(
                  (n) => !n.deleted && !n.archived && !n.hidden && n.categoryId === cat.id
                ).length;
                const isActive = selectedSubFilter === 'none' && selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      onSelectSubFilter('none');
                      onSelectCategory(cat.id);
                    }}
                    className={navItemClass(isActive)}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Folder className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#C5A46D]' : 'text-[#A3A3A3]'}`} />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="text-[10px] font-mono text-[#A3A3A3] shrink-0">{count}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Vault & System Section */}
        <div>
          <div className="px-4 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E7175]">
            System
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => onSelectSubFilter('details')}
              className={navItemClass(selectedSubFilter === 'details')}
            >
              <span className="flex items-center gap-2.5">
                <User className={`w-3.5 h-3.5 ${selectedSubFilter === 'details' ? 'text-[#C5A46D]' : 'text-[#A3A3A3]'}`} />
                Basic Details
              </span>
            </button>

            <button
              onClick={() => onSelectSubFilter('locked')}
              className={navItemClass(selectedSubFilter === 'locked')}
            >
              <span className="flex items-center gap-2.5">
                <Lock className={`w-3.5 h-3.5 ${selectedSubFilter === 'locked' ? 'text-[#C5A46D]' : 'text-[#A3A3A3]'}`} />
                Locked Vault
              </span>
              {lockedCount > 0 && (
                <span className="text-[10px] font-mono text-[#A3A3A3]">{lockedCount}</span>
              )}
            </button>

            <button
              onClick={() => onSelectSubFilter('archive')}
              className={navItemClass(selectedSubFilter === 'archive')}
            >
              <span className="flex items-center gap-2.5">
                <Archive className={`w-3.5 h-3.5 ${selectedSubFilter === 'archive' ? 'text-[#C5A46D]' : 'text-[#A3A3A3]'}`} />
                Archive
              </span>
              {archiveCount > 0 && (
                <span className="text-[10px] font-mono text-[#A3A3A3]">{archiveCount}</span>
              )}
            </button>

            <button
              onClick={() => onSelectSubFilter('deleted')}
              className={navItemClass(selectedSubFilter === 'deleted')}
            >
              <span className="flex items-center gap-2.5">
                <Trash2 className={`w-3.5 h-3.5 ${selectedSubFilter === 'deleted' ? 'text-[#C5A46D]' : 'text-[#A3A3A3]'}`} />
                Trash
              </span>
              {deletedCount > 0 && (
                <span className="text-[10px] font-mono text-[#A3A3A3]">{deletedCount}</span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Footer Utilities */}
      <div className="border-t border-[#2B2E31] p-3 flex items-center justify-between gap-2 bg-[#101112] shrink-0">
        {onOpenFeedback && (
          <button
            onClick={onOpenFeedback}
            className="flex-1 py-1.5 px-2.5 border border-[#2B2E31] hover:border-[#C5A46D] text-[11px] font-medium text-[#A3A3A3] hover:text-[#E8E5DE] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3 h-3 text-[#C5A46D]" />
            Feedback
          </button>
        )}
        {onOpenDevPortal && (
          <button
            onClick={onOpenDevPortal}
            className="flex-1 py-1.5 px-2.5 border border-[#2B2E31] hover:border-[#C5A46D] text-[11px] font-medium text-[#A3A3A3] hover:text-[#E8E5DE] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Terminal className="w-3 h-3 text-[#C5A46D]" />
            Dev Portal
          </button>
        )}
      </div>
    </aside>
  );
};
