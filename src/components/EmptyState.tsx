import React from 'react';
import { Plus } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  onActionClick?: () => void;
  actionText?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  onActionClick,
  actionText,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-10 text-center border border-[#2B2E31] bg-[#1C1E20] max-w-md w-full mx-auto">
      <div className="w-16 h-16 mb-6 flex items-center justify-center border border-[#2B2E31] bg-[#101112]">
        <svg
          viewBox="0 0 64 64"
          className="w-10 h-10"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="12" y="8" width="40" height="48" stroke="#E8E5DE" strokeWidth="1.5" fill="#1C1E20" />
          <line x1="20" y1="20" x2="44" y2="20" stroke="#C5A46D" strokeWidth="1.5" />
          <line x1="20" y1="28" x2="44" y2="28" stroke="#A3A3A3" strokeWidth="1.5" strokeOpacity="0.6" />
          <line x1="20" y1="36" x2="36" y2="36" stroke="#A3A3A3" strokeWidth="1.5" strokeOpacity="0.6" />
          <rect x="20" y="44" width="8" height="4" fill="#C5A46D" />
        </svg>
      </div>

      <h3 className="text-base font-semibold tracking-tight text-[#E8E5DE] mb-2">
        {title}
      </h3>
      <p className="text-xs text-[#A3A3A3] max-w-xs mb-6 leading-relaxed">
        {description}
      </p>

      {onActionClick && actionText && (
        <button
          onClick={onActionClick}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C5A46D] text-[#101112] hover:bg-[#D4B684] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {actionText}
        </button>
      )}
    </div>
  );
};
