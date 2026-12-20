import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, X } from 'lucide-react';
import { TourGuide, TourStep } from '../data/tourGuides';
import { AppTab, ParentTab, TreasurerTab } from '../types/journal';
import { ZenoAvatar } from './ZenoAvatar';

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
  borderRadius: string;
}

interface SpotlightTourProps {
  guide: TourGuide | null;
  onNavigateTab: (tab: AppTab | ParentTab | TreasurerTab) => void;
  onStepChange?: (step: TourStep, guide: TourGuide) => void;
  onClose: () => void;
}

const UPPER_THIRD_OFFSET = 88; // Safe clearance below 56px sticky header

function resolveExpandedBorderRadius(computedRadius: string, pad: number): string {
  const trimmed = computedRadius.trim();
  if (!trimmed || trimmed === '0px') {
    return pad > 0 ? `${Math.max(12, pad * 2)}px` : '24px';
  }
  if (trimmed.includes('%')) {
    return trimmed;
  }
  const parts = trimmed.split(/\s+/);
  const expanded = parts.map((part) => {
    const val = parseFloat(part);
    if (!Number.isFinite(val)) return part;
    if (val >= 999) return '9999px';
    return `${Math.max(0, val + pad)}px`;
  });
  return expanded.join(' ');
}

export const SpotlightTour: React.FC<SpotlightTourProps> = ({
  guide,
  onNavigateTab,
  onStepChange,
  onClose,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);

  const steps = guide?.steps ?? [];
  const currentStep = steps[stepIndex] ?? null;

  useEffect(() => {
    setStepIndex(0);
    setTargetRect(null);
  }, [guide?.id]);

  // Add temporary bottom scroll buffer so elements near the end of a page can scroll cleanly into the upper third
  useEffect(() => {
    if (!guide || typeof document === 'undefined') return;
    const prevPaddingBottom = document.body.style.paddingBottom;
    document.body.style.paddingBottom = '240px';
    return () => {
      document.body.style.paddingBottom = prevPaddingBottom;
    };
  }, [guide]);

  const measureElement = useCallback((): SpotlightRect | null => {
    if (!currentStep) return null;
    const el = document.querySelector(currentStep.selector) as HTMLElement | null;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;

    const pad = currentStep.padding ?? 0;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let minTop = 4;
    let maxBottom = vh - 4;
    const dialogEl = el.closest('[role="dialog"]');
    if (dialogEl) {
      let curr: HTMLElement | null = el.parentElement;
      while (curr && curr !== dialogEl) {
        const st = window.getComputedStyle(curr);
        if (
          st.overflowY === 'auto' ||
          st.overflowY === 'scroll' ||
          st.overflowY === 'hidden'
        ) {
          const cr = curr.getBoundingClientRect();
          minTop = Math.max(minTop, cr.top);
          maxBottom = Math.min(maxBottom, cr.bottom);
        }
        curr = curr.parentElement;
      }
    }

    const top = Math.max(minTop, r.top - pad);
    const left = Math.max(4, r.left - pad);
    const right = Math.min(vw - 4, r.right + pad);
    const bottom = Math.min(maxBottom, r.bottom + pad);

    const computedStyle = window.getComputedStyle(el);
    const borderRadius = resolveExpandedBorderRadius(computedStyle.borderRadius, pad);

    return {
      top,
      left,
      width: Math.max(24, right - left),
      height: Math.max(24, bottom - top),
      borderRadius,
    };
  }, [currentStep]);

  useEffect(() => {
    if (!guide || !currentStep) return;

    const targetTab = currentStep.tab ?? guide.targetTab;
    onNavigateTab(targetTab);
    onStepChange?.(currentStep, guide);

    let rafId: number | null = null;
    let cancelled = false;
    let scrollTimeoutId: number | null = null;
    let pollCount = 0;
    let pollTimerId: number | null = null;
    const settleTimeouts: number[] = [];

    const updateRect = () => {
      if (cancelled) return;
      const next = measureElement();
      if (next) setTargetRect(next);
    };

    const locateAndScroll = () => {
      if (cancelled) return;
      const el = document.querySelector(currentStep.selector) as HTMLElement | null;
      if (!el) {
        pollCount += 1;
        if (pollCount < 20) {
          pollTimerId = window.setTimeout(locateAndScroll, 80);
        } else {
          setTargetRect(null);
        }
        return;
      }

      const isStickyHeaderChild = Boolean(el.closest('header'));
      const isInsideDialog = Boolean(el.closest('[role="dialog"]'));
      if (!isStickyHeaderChild && !isInsideDialog) {
        const rect = el.getBoundingClientRect();
        const absoluteTop = window.scrollY + rect.top;
        const desiredScrollY = Math.max(0, absoluteTop - UPPER_THIRD_OFFSET);
        window.scrollTo({ top: desiredScrollY, behavior: 'smooth' });
      }

      updateRect();
      [120, 260, 420, 620].forEach((delay) => {
        settleTimeouts.push(window.setTimeout(updateRect, delay));
      });
    };

    scrollTimeoutId = window.setTimeout(locateAndScroll, 90);

    const handleScrollOrResize = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updateRect);
    };

    window.addEventListener('scroll', handleScrollOrResize, { passive: true, capture: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });

    return () => {
      cancelled = true;
      if (scrollTimeoutId !== null) window.clearTimeout(scrollTimeoutId);
      if (pollTimerId !== null) window.clearTimeout(pollTimerId);
      settleTimeouts.forEach((id) => window.clearTimeout(id));
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [guide, currentStep, measureElement, onNavigateTab, onStepChange]);

  useEffect(() => {
    if (!guide) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        if (stepIndex < steps.length - 1) setStepIndex((prev) => prev + 1);
        else onClose();
      } else if (e.key === 'ArrowLeft') {
        if (stepIndex > 0) setStepIndex((prev) => prev - 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [guide, stepIndex, steps.length, onClose]);

  if (!guide || !currentStep || typeof document === 'undefined') return null;

  const isLast = stepIndex === steps.length - 1;

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      setStepIndex((prev) => prev + 1);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[140] overflow-hidden not-italic"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spotlight-tour-title"
    >
      {/* Interactive backdrop to intercept clicks outside & dim fallback */}
      <div
        className={`fixed inset-0 ${targetRect ? 'bg-transparent' : 'bg-slate-950/72'}`}
        onClick={onClose}
      />

      {/* Precision Rounded Cutout Overlay + Soft White/Teal Breathing Glow */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed transition-all duration-300 ease-out"
          style={{
            top: `${targetRect.top}px`,
            left: `${targetRect.left}px`,
            width: `${targetRect.width}px`,
            height: `${targetRect.height}px`,
            borderRadius: targetRect.borderRadius,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.72)',
          }}
        >
          <div
            className="animate-spotlight-ring h-full w-full ring-[3px] ring-white/85 shadow-[0_0_24px_rgba(45,212,191,0.45)] transition-all duration-300 ease-out"
            style={{
              borderRadius: targetRect.borderRadius,
            }}
          />
        </div>
      )}

      {/* Fixed Bottom Coachmark Sheet (Anti-Tabrakan, selalu rapi di bawah layar) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed bottom-3 left-3 right-3 z-[140] mx-auto max-w-md pb-[env(safe-area-inset-bottom)] transition-all duration-300 ease-out"
      >
        <div className="animate-card-enter rounded-3xl border border-white/60 bg-white/95 p-3.5 shadow-2xl backdrop-blur-xl dark:border-slate-700/60 dark:bg-slate-900/95 not-italic">
          {/* Baris Isi Utama: 2 Kolom Sejajar */}
          <div className="flex items-center gap-3">
            {/* Kolom Kiri: Maskot Zeno */}
            <ZenoAvatar
              sizeClass="h-[72px] w-[72px]"
              variant="portrait"
              floating
              className="shrink-0 drop-shadow-md"
            />

            {/* Kolom Kanan: Badge Langkah + Tutup + Judul + Deskripsi */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
                  Langkah {stepIndex + 1}/{steps.length}
                </span>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup tutorial"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <h3
                id="spotlight-tour-title"
                className="mt-1 text-sm font-bold leading-snug text-slate-800 dark:text-white"
              >
                {currentStep.title}
              </h3>

              <p className="mt-1 text-xs leading-snug text-slate-600 dark:text-slate-300">
                {currentStep.description}
              </p>
            </div>
          </div>

          {/* Footer Navigasi Ringkas */}
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
            {/* Kiri: Lewati */}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[32px] px-1 text-xs font-medium text-slate-400 transition-colors hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap"
            >
              Lewati
            </button>

            {/* Tengah: Indikator Titik / Kapsul Progres */}
            <div
              role="group"
              aria-label="Indikator langkah tutorial"
              className="flex items-center justify-center gap-1.5"
            >
              {steps.map((step, idx) => {
                const isActive = idx === stepIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    aria-label={`Ke langkah ${idx + 1}: ${step.title}`}
                    aria-current={isActive ? 'step' : undefined}
                    className="flex items-center justify-center py-1 focus:outline-none"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all duration-300 ${
                        isActive
                          ? 'w-5 bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E]'
                          : 'w-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Kanan: Lanjut › / Selesai */}
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-3.5 py-1.5 text-xs font-bold text-white shadow-md shadow-purple-500/20 transition-all hover:opacity-95 active:scale-[0.97] whitespace-nowrap"
            >
              <span>{isLast ? 'Selesai' : 'Lanjut'}</span>
              {!isLast && (
                <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
