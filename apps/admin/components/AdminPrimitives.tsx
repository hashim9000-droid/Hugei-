import React, { useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Copy,
  Check,
  X,
  Inbox,
  Filter,
} from 'lucide-react';
import { useAdmin } from '../core/AdminContext';

export const DateRangeButton: React.FC<{ onChange?: (range: { from: string; to: string; label: string }) => void }> = ({ onChange }) => {
  const { dateRange, setDateRange, t } = useAdmin();
  const [open, setOpen] = useState(false);

  const presets = [
    { label: 'Last 7 Days', from: '2026-12-19', to: '2026-12-25' },
    { label: 'Last 30 Days', from: '2026-11-26', to: '2026-12-25' },
    { label: 'Last 90 Days', from: '2026-09-27', to: '2026-12-25' },
    { label: 'This Year', from: '2026-01-01', to: '2026-12-25' },
  ];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-white dark:bg-[#131A2A] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1C2538] transition-colors whitespace-nowrap shrink-0"
      >
        <Calendar className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8]" />
        <span>{dateRange.label || t('filter_by_date')}</span>
        <ChevronDown className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8]" />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close date menu"
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute end-0 mt-2 z-40 w-48 rounded-xl border border-[#E5E7EB] dark:border-[#243047] bg-white dark:bg-[#131A2A] shadow-lg p-1.5 animate-modal-pop">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setDateRange(preset);
                  onChange?.(preset);
                  setOpen(false);
                }}
                className={`w-full text-start px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  dateRange.label === preset.label
                    ? 'bg-[#5B6BFF]/10 text-[#5B6BFF]'
                    : 'text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export interface KpiCardProps {
  label: string;
  value: string;
  subtext?: string;
  delta?: string;
  icon: React.ReactNode;
  iconTone?: 'indigo' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'violet';
  avatars?: string[];
  onClick?: () => void;
}

const TONE_MAP = {
  indigo: 'bg-[#5B6BFF]/10 text-[#5B6BFF]',
  cyan: 'bg-[#06B6D4]/10 text-[#06B6D4]',
  emerald: 'bg-[#16A34A]/10 text-[#16A34A]',
  amber: 'bg-[#F59E0B]/10 text-[#D97706] dark:text-[#F59E0B]',
  rose: 'bg-[#EF4444]/10 text-[#EF4444]',
  violet: 'bg-[#8B5CF6]/10 text-[#8B5CF6]',
};

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtext,
  delta,
  icon,
  iconTone = 'indigo',
  avatars,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      className={`group rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] p-4 transition-colors ${
        onClick ? 'cursor-pointer hover:border-[#5B6BFF]/50' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${TONE_MAP[iconTone]}`}>
          {icon}
        </div>
        {onClick && (
          <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#5B6BFF] transition-colors rtl-mirror shrink-0" />
        )}
      </div>

      <div className="mt-3">
        <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] truncate">{label}</p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">{value}</p>
      </div>

      {(avatars?.length || delta || subtext) && (
        <div className="mt-3 flex items-center justify-between gap-2">
          {avatars?.length ? (
            <div className="flex -space-x-2 rtl:space-x-reverse">
              {avatars.slice(0, 3).map((src, idx) => (
                <img
                  key={idx}
                  src={src}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover ring-2 ring-white dark:ring-[#131A2A]"
                />
              ))}
            </div>
          ) : (
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">{subtext || ''}</span>
          )}
          {delta && (
            <span className="text-xs font-semibold text-[#16A34A] tabular-nums whitespace-nowrap shrink-0">
              {delta}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export const CopyIdButton: React.FC<{ value: string }> = ({ value }) => {
  const { pushToast, t } = useAdmin();
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(true);
    pushToast(`${t('copied')}: ${value}`, 'success');
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#5B6BFF] tabular-nums transition-colors"
      title={`Copy ${value}`}
    >
      <span>{value}</span>
      {copied ? <Check className="w-3 h-3 text-[#16A34A]" /> : <Copy className="w-3 h-3" />}
    </button>
  );
};

export const FilterAccordion: React.FC<{
  title?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}> = ({ title, children, defaultOpen = false }) => {
  const { t } = useAdmin();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1C2538] transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#5B6BFF]" />
          {title || t('filters')}
        </span>
        <ChevronDown className={`w-4 h-4 text-[#64748B] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 pt-2 border-t border-[#E5E7EB] dark:border-[#243047] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {children}
        </div>
      )}
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, maxWidth = 'max-w-lg', children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-fade-in">
      <button type="button" aria-label="Close backdrop" className="fixed inset-0 cursor-default" onClick={onClose} />
      <div className={`relative w-full ${maxWidth} rounded-2xl bg-white dark:bg-[#131A2A] border border-[#E5E7EB] dark:border-[#243047] shadow-2xl overflow-hidden animate-modal-pop`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB] dark:border-[#243047]">
          <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel, destructive = true, onConfirm, onCancel }) => {
  const { t } = useAdmin();
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-sm">
      <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">{message}</p>
      <div className="mt-5 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#243047] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F4F6FB] dark:hover:bg-[#1C2538] transition-colors"
        >
          {t('cancel')}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition-colors ${
            destructive ? 'bg-[#EF4444] hover:bg-[#DC2626]' : 'bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] hover:opacity-95'
          }`}
        >
          {confirmLabel || t('confirm')}
        </button>
      </div>
    </Modal>
  );
};

export const EmptyState: React.FC<{ message?: string; actionLabel?: string; onAction?: () => void }> = ({
  message,
  actionLabel,
  onAction,
}) => {
  const { t } = useAdmin();
  return (
    <div className="py-12 flex flex-col items-center justify-center text-center">
      <div className="w-11 h-11 rounded-2xl bg-[#F4F6FB] dark:bg-[#1C2538] flex items-center justify-center text-[#64748B] mb-3">
        <Inbox className="w-5 h-5" />
      </div>
      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">{message || t('no_results')}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3 px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="p-4 space-y-3">
    {Array.from({ length: rows }).map((_, idx) => (
      <div key={idx} className="h-11 rounded-xl skeleton-shimmer" />
    ))}
  </div>
);

export const StatusText: React.FC<{
  tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  label: string;
}> = ({ tone, label }) => {
  const classes = {
    success: 'text-[#16A34A]',
    warning: 'text-[#D97706] dark:text-[#F59E0B]',
    danger: 'text-[#EF4444]',
    info: 'text-[#06B6D4]',
    neutral: 'text-[#64748B] dark:text-[#94A3B8]',
  };
  return <span className={`text-xs font-semibold whitespace-nowrap ${classes[tone]}`}>{label}</span>;
};
