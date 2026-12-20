import React from 'react';
import { RefreshCw, Sparkles, Trash2 } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Jurnal Ceria ErrorBoundary caught an error:', error, errorInfo);
    window.__JURNAL_CERIA_MOUNTED__ = true;
    if (typeof window.__JURNAL_CERIA_BOOT_TIMER__ === 'number') {
      window.clearTimeout(window.__JURNAL_CERIA_BOOT_TIMER__);
      window.__JURNAL_CERIA_BOOT_TIMER__ = undefined;
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearCacheAndReload = async () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && key.startsWith('jurnal_ceria_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => localStorage.removeItem(key));
    } catch {
      // Ignore storage errors
    }

    try {
      if ('caches' in window) {
        const cacheNames = await window.caches.keys();
        await Promise.all(cacheNames.map((name) => window.caches.delete(name)));
      }
    } catch {
      // Ignore cache API errors
    }

    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh w-full items-center justify-center bg-gradient-to-br from-rose-50/60 via-white to-sky-50/60 p-4 text-slate-900 dark:from-slate-950 dark:via-purple-950/25 dark:to-rose-950/20 dark:text-slate-100 not-italic">
          <div className="w-full max-w-md rounded-3xl border border-teal-100/80 bg-white/95 p-6 text-center shadow-xl backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white shadow-md shadow-purple-500/20">
              <Sparkles className="h-7 w-7" aria-hidden="true" />
            </div>

            <p className="mt-4 text-xs font-bold uppercase tracking-wide text-teal-700 dark:text-teal-300">
              Jurnal Ceria
            </p>
            <h1 className="mt-1 text-lg font-bold leading-snug text-slate-900 dark:text-white">
              Tampilan Perlu Dimuat Ulang
            </h1>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Terjadi pembaruan tampilan atau struktur data sementara. Muat ulang aplikasi agar Jurnal Ceria kembali berjalan lancar.
            </p>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-purple-500/20 transition-all hover:opacity-95 active:scale-[0.98]"
              >
                <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Muat Ulang Aplikasi</span>
              </button>

              <button
                type="button"
                onClick={() => void this.handleClearCacheAndReload()}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span>Bersihkan Cache &amp; Muat Ulang</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
