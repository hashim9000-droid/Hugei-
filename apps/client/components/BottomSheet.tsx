import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  showBlueClose?: boolean;
  children: React.ReactNode;
  maxHeightClass?: string;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  showBlueClose = false,
  children,
  maxHeightClass = 'max-h-[85vh]',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-lg bg-white dark:bg-[#131A2A] rounded-t-3xl lg:rounded-3xl ${maxHeightClass} flex flex-col overflow-hidden shadow-2xl animate-sheet-up border border-[#E5E7EB]/60 dark:border-[#243047]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto mt-3 mb-1 lg:hidden" />

        {(title || showBlueClose) && (
          <div className="flex items-center justify-between px-5 py-3 border-b border-[#E5E7EB] dark:border-[#243047]">
            <div className="w-8" />
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
              {title}
            </h3>
            {showBlueClose ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-[#0B63F6] text-white flex items-center justify-center hover:bg-[#0952CC] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <div className="w-8" />
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  );
};

export const FeedSkeleton: React.FC = () => (
  <div className="space-y-4 p-4">
    {[0, 1].map((i) => (
      <div key={i} className="rounded-2xl border border-[#E5E7EB] dark:border-[#243047] p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full skeleton-shimmer" />
          <div className="space-y-1.5 flex-1">
            <div className="h-3 w-32 rounded skeleton-shimmer" />
            <div className="h-2.5 w-20 rounded skeleton-shimmer" />
          </div>
        </div>
        <div className="h-3 w-full rounded skeleton-shimmer" />
        <div className="h-56 w-full rounded-xl skeleton-shimmer" />
      </div>
    ))}
  </div>
);
