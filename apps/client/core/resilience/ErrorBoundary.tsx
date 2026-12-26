import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    // Structured error logging hook (Crashlytics adapter in native production)
    console.error('[hugei:ErrorBoundary]', error.message);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[280px] p-6 text-center bg-white dark:bg-[#0B0F19] text-[#0F172A] dark:text-[#F8FAFC]">
          <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-[#EF1F2D] flex items-center justify-center mb-3">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold mb-1">
            {this.props.fallbackTitle || 'Something went wrong'}
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-xs mb-4">
            This screen recovered safely without affecting the rest of your app.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B63F6] text-white text-sm font-semibold hover:bg-[#0952CC] transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Validates dynamic image/media URLs to block javascript: or unsafe schemes.
 */
export function safeMediaUrl(url: string | undefined | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/') || trimmed.startsWith('/assets/')) return trimmed;
  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:image/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
    return null;
  } catch {
    return null;
  }
}

/**
 * Lightweight haptic feedback hook for tactile buttons and swipe gestures.
 */
export function triggerHaptic(pattern: 'light' | 'medium' | 'success' = 'light'): void {
  try {
    if (typeof navigator === 'undefined' || !navigator.vibrate) return;
    if (pattern === 'light') navigator.vibrate(10);
    else if (pattern === 'medium') navigator.vibrate(20);
    else navigator.vibrate([12, 40, 16]);
  } catch {
    // ignore unsupported vibration API
  }
}
