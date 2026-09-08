import React from 'react';
import { Lock, Trash2, Folder, Archive, TrendingUp, DollarSign, User, Calendar } from 'lucide-react';

interface SidebarProps {
  selectedSubFilter: 'none' | 'archive' | 'locked' | 'deleted' | 'tracker' | 'expense' | 'details' | 'briefings';
  onSelectCategory: (id: string) => void;
  onSelectSubFilter: (filter: 'none' | 'archive' | 'locked' | 'deleted' | 'tracker' | 'expense' | 'details' | 'briefings') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  selectedSubFilter,
  onSelectCategory,
  onSelectSubFilter,
}) => {
  return (
    <aside className="w-full md:w-[300px] h-full flex flex-col bg-creamCard dark:bg-charcoalDarkCard rounded-[28px] border border-charcoal/20 dark:border-white/5 shadow-soft dark:shadow-soft-dark p-6 select-none shrink-0 transition-all duration-200 overflow-hidden relative">
      
      {/* Sidebar Header */}
      <div className="mb-6 shrink-0">
        <div className="w-full flex items-center justify-between p-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-warmAmber to-warmAmberHover flex items-center justify-center text-white font-serif font-bold text-sm shadow-md">
              A
            </div>
            <div>
              <h1 className="text-sm font-serif font-bold text-charcoal dark:text-white leading-tight">
                Antigravity Notes
              </h1>
              <p className="text-[10px] font-sans text-charcoalMuted dark:text-gray-400">
                Workspace
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <div className="flex-1 space-y-1 overflow-y-auto">
        <button
          onClick={() => {
            onSelectSubFilter('none');
            onSelectCategory('all');
          }}
          className={`w-full text-left px-4 py-3 text-xs font-sans font-semibold transition-all flex items-center gap-3 cursor-pointer ${
            selectedSubFilter === 'none'
              ? 'bg-charcoal text-white dark:bg-white/10 dark:text-white'
              : 'text-charcoalMuted hover:bg-charcoal/5 dark:hover:bg-white/5 dark:text-gray-400'
          }`}
        >
          <Folder className="w-4 h-4 text-blue-500" /> Active Notes
        </button>

        <button
          onClick={() => {
            onSelectSubFilter('details');
          }}
          className={`w-full text-left px-4 py-3 text-xs font-sans font-semibold transition-all flex items-center gap-3 cursor-pointer ${
            selectedSubFilter === 'details'
              ? 'bg-charcoal text-white dark:bg-white/10 dark:text-white'
              : 'text-charcoalMuted hover:bg-charcoal/5 dark:hover:bg-white/5 dark:text-gray-400'
          }`}
        >
          <User className="w-4 h-4 text-sky-500" /> My Basic Details
        </button>

        <button
          onClick={() => {
            onSelectSubFilter('briefings');
          }}
          className={`w-full text-left px-4 py-3 text-xs font-sans font-semibold transition-all flex items-center gap-3 cursor-pointer ${
            selectedSubFilter === 'briefings'
              ? 'bg-charcoal text-white dark:bg-white/10 dark:text-white'
              : 'text-charcoalMuted hover:bg-charcoal/5 dark:hover:bg-white/5 dark:text-gray-400'
          }`}
        >
          <Calendar className="w-4 h-4 text-emerald-500" /> Meetings
        </button>

        <button
          onClick={() => {
            onSelectSubFilter('tracker');
          }}
          className={`w-full text-left px-4 py-3 text-xs font-sans font-semibold transition-all flex items-center gap-3 cursor-pointer ${
            selectedSubFilter === 'tracker'
              ? 'bg-charcoal text-white dark:bg-white/10 dark:text-white'
              : 'text-charcoalMuted hover:bg-charcoal/5 dark:hover:bg-white/5 dark:text-gray-400'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-orange-500" /> Progress Trackers
        </button>

        <button
          onClick={() => {
            onSelectSubFilter('expense');
          }}
          className={`w-full text-left px-4 py-3 text-xs font-sans font-semibold transition-all flex items-center gap-3 cursor-pointer ${
            selectedSubFilter === 'expense'
              ? 'bg-charcoal text-white dark:bg-white/10 dark:text-white'
              : 'text-charcoalMuted hover:bg-charcoal/5 dark:hover:bg-white/5 dark:text-gray-400'
          }`}
        >
          <DollarSign className="w-4 h-4 text-purple-500" /> Finance Trackers
        </button>

        <button
          onClick={() => {
            onSelectSubFilter('locked');
          }}
          className={`w-full text-left px-4 py-3 text-xs font-sans font-semibold transition-all flex items-center gap-3 cursor-pointer ${
            selectedSubFilter === 'locked'
              ? 'bg-charcoal text-white dark:bg-white/10 dark:text-white'
              : 'text-charcoalMuted hover:bg-charcoal/5 dark:hover:bg-white/5 dark:text-gray-400'
          }`}
        >
          <Lock className="w-4 h-4 text-amber-500" /> Locked Notes
        </button>

        <button
          onClick={() => {
            onSelectSubFilter('archive');
          }}
          className={`w-full text-left px-4 py-3 text-xs font-sans font-semibold transition-all flex items-center gap-3 cursor-pointer ${
            selectedSubFilter === 'archive'
              ? 'bg-charcoal text-white dark:bg-white/10 dark:text-white'
              : 'text-charcoalMuted hover:bg-charcoal/5 dark:hover:bg-white/5 dark:text-gray-400'
          }`}
        >
          <Archive className="w-4 h-4 text-purple-500" /> Archived Notes
        </button>

        <button
          onClick={() => {
            onSelectSubFilter('deleted');
          }}
          className={`w-full text-left px-4 py-3 text-xs font-sans font-semibold transition-all flex items-center gap-3 cursor-pointer ${
            selectedSubFilter === 'deleted'
              ? 'bg-charcoal text-white dark:bg-white/10 dark:text-white'
              : 'text-charcoalMuted hover:bg-charcoal/5 dark:hover:bg-white/5 dark:text-gray-400'
          }`}
        >
          <Trash2 className="w-4 h-4 text-rose-500" /> Trash Bin (Deleted)
        </button>
      </div>

    </aside>
  );
};
