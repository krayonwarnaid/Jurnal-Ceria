import React from 'react';
import { RotateCcw } from 'lucide-react';
import { UndoToastState } from '../types/journal';

interface UndoToastProps {
  toast: UndoToastState | null;
}

export const UndoToast: React.FC<UndoToastProps> = ({ toast }) => {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-up fixed bottom-[78px] left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
    >
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-700/20 bg-slate-900/92 px-4 py-3 text-white backdrop-blur-md shadow-[0_10px_30px_rgba(15,23,42,0.18)] dark:border-slate-700/80 dark:bg-slate-800/95 dark:shadow-none">
        <span className="text-sm font-medium not-italic leading-snug">{toast.message}</span>
        {toast.onUndo && (
          <button
            type="button"
            onClick={toast.onUndo}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1 text-sm font-bold text-sky-300 transition-colors hover:bg-white/10 active:scale-[0.97]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Batalkan</span>
          </button>
        )}
      </div>
    </div>
  );
};
