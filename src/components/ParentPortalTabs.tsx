import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Brain,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  FileText,
  Hand,
  Heart,
  MessageCircleHeart,
  PiggyBank,
  Printer,
  Receipt,
  Timer,
  Wallet,
  X,
} from 'lucide-react';
import { getAspectBadgeStyle } from '../data/students';
import {
  FeePaymentRecord,
  QuickTagCategory,
  SavingsTransaction,
  ScheduleItem,
  SharedMiniReport,
  StudentRecord,
  SubmittedReport,
} from '../types/journal';
import {
  formatRupiah,
  formatTimeWibDisplay,
  getCurrentWibTimeString,
  parseTimeToMinutes,
} from '../utils/dateFormat';
import { generateMonthlyNarrativeDraft } from '../utils/narrativeReportGenerator';
import { generatePoliteParentNote } from '../utils/politeNoteGenerator';

const CATEGORY_TAGS: Record<QuickTagCategory, string[]> = {
  'Sosial-Komunikasi': [
    'Aktif Berinteraksi',
    'Mau Berbagi',
    'Berani Bercerita',
    'Perlu Didampingi',
  ],
  Emosi: ['Ceria', 'Sempat Menangis', 'Mudah Lelah', 'Aktif Bermain'],
  Motorik: ['Pegang Pensil Mantap', 'Gunting/Tempel Rapi', 'Perlu Latihan Motorik'],
  Kognitif: ['Fokus Sangat Baik', 'Cepat Tangkap', 'Butuh Bimbingan Ekstra'],
};

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/* ============================================================================
 * 1. TAB KEGIATAN (Baca-Saja untuk Wali Murid)
 * ========================================================================== */
interface ParentKegiatanViewProps {
  student: StudentRecord;
  scheduleItems: ScheduleItem[];
  activeScheduleItem: ScheduleItem | null;
  activeTimeString: string;
  className: string;
}

export const ParentKegiatanView: React.FC<ParentKegiatanViewProps> = ({
  student,
  scheduleItems,
  activeScheduleItem,
  activeTimeString,
  className,
}) => {
  const politeSummary = generatePoliteParentNote(
    student.name,
    student.status,
    student.tags,
    student.customNote,
    Boolean(student.audioUrl),
    student.absentReason
  );

  const getAspectStatusText = (
    category: QuickTagCategory | null,
    defaultLabel: string
  ) => {
    if (student.status === 'absent') {
      return 'Istirahat di Rumah';
    }
    if (!category) {
      return defaultLabel;
    }
    const matched = student.tags.filter((t) => CATEGORY_TAGS[category].includes(t));
    if (matched.length === 0) {
      return defaultLabel;
    }
    return matched.join(', ');
  };

  const aspectItems = [
    {
      label: 'Komunikasi',
      icon: MessageCircleHeart,
      text: getAspectStatusText('Sosial-Komunikasi', 'Aktif Berinteraksi'),
      cardClass:
        'bg-sky-50/90 border-sky-200/80 text-sky-900 dark:bg-sky-500/15 dark:border-sky-500/30 dark:text-sky-200',
      iconClass: 'text-sky-600 dark:text-sky-300',
      subClass: 'text-sky-700/90 dark:text-sky-300/90',
    },
    {
      label: 'Emosi',
      icon: Heart,
      text: getAspectStatusText('Emosi', 'Ceria & Tenang'),
      cardClass:
        'bg-rose-50/90 border-rose-200/80 text-rose-900 dark:bg-rose-500/15 dark:border-rose-500/30 dark:text-rose-200',
      iconClass: 'text-rose-600 dark:text-rose-300',
      subClass: 'text-rose-700/90 dark:text-rose-300/90',
    },
    {
      label: 'Motorik',
      icon: Hand,
      text: getAspectStatusText('Motorik', 'Terkoordinasi Baik'),
      cardClass:
        'bg-emerald-50/90 border-emerald-200/80 text-emerald-900 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-200',
      iconClass: 'text-emerald-600 dark:text-emerald-300',
      subClass: 'text-emerald-700/90 dark:text-emerald-300/90',
    },
    {
      label: 'Kognitif',
      icon: Brain,
      text: getAspectStatusText('Kognitif', 'Fokus & Antusias'),
      cardClass:
        'bg-amber-50/90 border-amber-200/80 text-amber-900 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-200',
      iconClass: 'text-amber-600 dark:text-amber-300',
      subClass: 'text-amber-700/90 dark:text-amber-300/90',
    },
  ];
  const [tickOffsetSec, setTickOffsetSec] = useState(0);
  const [realSecondsOfDay, setRealSecondsOfDay] = useState(() => {
    const now = new Date();
    const wibMin = parseTimeToMinutes(getCurrentWibTimeString(now));
    return wibMin * 60 + now.getSeconds();
  });

  useEffect(() => {
    setTickOffsetSec(0);
  }, [activeTimeString, activeScheduleItem?.id]);

  useEffect(() => {
    if (!activeScheduleItem) return;
    const timer = window.setInterval(() => {
      const now = new Date();
      const wibMin = parseTimeToMinutes(getCurrentWibTimeString(now));
      setRealSecondsOfDay(wibMin * 60 + now.getSeconds());
      setTickOffsetSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeScheduleItem]);

  const sortedSchedule = useMemo(
    () =>
      [...scheduleItems].sort(
        (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
      ),
    [scheduleItems]
  );

  const currentMinutes = parseTimeToMinutes(activeTimeString);

  const defaultScheduleIndex = useMemo(() => {
    if (sortedSchedule.length === 0) return 0;
    if (activeScheduleItem) {
      const idx = sortedSchedule.findIndex((item) => item.id === activeScheduleItem.id);
      if (idx >= 0) return idx;
    }
    const nextIdx = sortedSchedule.findIndex(
      (item) => parseTimeToMinutes(item.startTime) > currentMinutes
    );
    if (nextIdx >= 0) return nextIdx;
    return sortedSchedule.length - 1;
  }, [sortedSchedule, activeScheduleItem, currentMinutes]);

  const [selectedIndex, setSelectedIndex] = useState(defaultScheduleIndex);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDraggingStack, setIsDraggingStack] = useState(false);

  const stackRef = useRef<HTMLElement | null>(null);
  const pointerStartYRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const wheelLockRef = useRef(0);

  useEffect(() => {
    setSelectedIndex(defaultScheduleIndex);
  }, [defaultScheduleIndex]);

  const liveTiming = (() => {
    if (!activeScheduleItem) {
      return {
        progressPct: 0,
        countdownText: '00:00',
        isEndingSoon: false,
      };
    }
    const startSec = parseTimeToMinutes(activeScheduleItem.startTime) * 60;
    const endSec = parseTimeToMinutes(activeScheduleItem.endTime) * 60;
    const totalSec = Math.max(60, endSec - startSec);
    const isRealWibNow = activeTimeString === getCurrentWibTimeString();
    const baseSec = parseTimeToMinutes(activeTimeString) * 60 + tickOffsetSec;
    const currentSec = isRealWibNow ? realSecondsOfDay : baseSec;
    const elapsedSec = Math.min(totalSec, Math.max(0, currentSec - startSec));
    const remainingSec = Math.max(0, totalSec - elapsedSec);
    const mins = Math.floor(remainingSec / 60);
    const secs = remainingSec % 60;
    return {
      progressPct: Math.min(100, Math.max(0, (elapsedSec / totalSec) * 100)),
      countdownText: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
      isEndingSoon: remainingSec <= 300,
    };
  })();

  const liveScheduleIndex = activeScheduleItem
    ? sortedSchedule.findIndex((item) => item.id === activeScheduleItem.id)
    : -1;

  const stepSelectedSchedule = (delta: -1 | 1) => {
    setSelectedIndex((prev) =>
      Math.max(0, Math.min(sortedSchedule.length - 1, prev + delta))
    );
  };

  const handleStackPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (sortedSchedule.length <= 1) return;
    pointerStartYRef.current = e.clientY;
    suppressClickRef.current = false;
    setIsDraggingStack(true);
  };

  const handleStackPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (pointerStartYRef.current === null) return;
    const deltaY = e.clientY - pointerStartYRef.current;
    if (Math.abs(deltaY) > 7) {
      suppressClickRef.current = true;
    }
    const clamped = Math.max(-44, Math.min(44, deltaY * 0.45));
    setDragOffsetY(clamped);
  };

  const finishStackPointer = (e?: React.PointerEvent<HTMLElement>) => {
    if (pointerStartYRef.current === null) return;
    const deltaY = e ? e.clientY - pointerStartYRef.current : 0;
    pointerStartYRef.current = null;
    setIsDraggingStack(false);
    setDragOffsetY(0);

    if (deltaY < -26 && selectedIndex < sortedSchedule.length - 1) {
      stepSelectedSchedule(1);
    } else if (deltaY > 26 && selectedIndex > 0) {
      stepSelectedSchedule(-1);
    }
  };

  useEffect(() => {
    const el = stackRef.current;
    if (!el || sortedSchedule.length <= 1) return;

    const onNativeWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 10) return;
      const goingDown = e.deltaY > 0;
      const canMove = goingDown
        ? selectedIndex < sortedSchedule.length - 1
        : selectedIndex > 0;

      if (!canMove) return;

      e.preventDefault();
      e.stopPropagation();

      const now = Date.now();
      if (now - wheelLockRef.current < 240) return;
      wheelLockRef.current = now;
      setSelectedIndex((prev) =>
        Math.max(0, Math.min(sortedSchedule.length - 1, prev + (goingDown ? 1 : -1)))
      );
    };

    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [selectedIndex, sortedSchedule.length]);

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* Header Banner */}
      <section className="rounded-3xl border border-white/80 bg-gradient-to-br from-sky-500/10 via-purple-400/10 to-rose-500/10 p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-700/75 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45 dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/90 text-teal-600 shadow-sm dark:bg-slate-800/90 dark:text-teal-300">
              <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                Jadwal Kegiatan Hari Ini
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {className} &bull; {sortedSchedule.length} sesi terstruktur
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-purple-200/80 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 tabular-nums dark:border-purple-700/60 dark:bg-slate-800/90 dark:text-purple-200">
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{formatTimeWibDisplay(activeTimeString)} WIB</span>
          </span>
        </div>
      </section>

      {/* Vertical Stacked Card / Vertical Carousel with Peek: Sedang Berlangsung di Kelas */}
      {sortedSchedule.length > 0 ? (
        <div>
          <div className="flex justify-center mb-1">
            <ChevronUp
              className="h-[18px] w-[18px] text-teal-500/80 animate-bounce"
              aria-hidden="true"
            />
          </div>
          <section
            ref={stackRef}
            data-tour="ibu-kegiatan-live"
            aria-label="Sedang Berlangsung di Kelas"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              stepSelectedSchedule(-1);
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              stepSelectedSchedule(1);
            }
          }}
          onPointerDown={handleStackPointerDown}
          onPointerMove={handleStackPointerMove}
          onPointerUp={finishStackPointer}
          onPointerCancel={() => finishStackPointer()}
          className="relative h-[220px] w-full overflow-hidden select-none touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-3xl"
        >
          <div
            className={`relative h-full w-full ${
              isDraggingStack ? '' : 'transition-transform duration-300 ease-out'
            }`}
            style={{ transform: `translateY(${dragOffsetY}px)` }}
          >
            {sortedSchedule.map((item, idx) => {
              const offset = idx - selectedIndex;
              const isCenter = offset === 0;
              const isLive = activeScheduleItem ? item.id === activeScheduleItem.id : false;
              const isDone =
                !isLive && parseTimeToMinutes(item.endTime) <= currentMinutes;

              let positionClass =
                'top-[104px] translate-y-6 scale-[0.86] opacity-0 pointer-events-none z-0';
              if (offset <= -2) {
                positionClass =
                  'top-[-22px] -translate-y-6 scale-[0.86] opacity-0 pointer-events-none z-0';
              } else if (offset === -1) {
                positionClass =
                  'top-[1px] translate-y-0 scale-[0.95] opacity-85 hover:opacity-100 active:scale-[0.94] z-10 cursor-pointer';
              } else if (offset === 0) {
                positionClass =
                  'top-[41px] translate-y-0 scale-100 opacity-100 z-20';
              } else if (offset === 1) {
                positionClass =
                  'top-[81px] translate-y-0 scale-[0.95] opacity-85 hover:opacity-100 active:scale-[0.94] z-10 cursor-pointer';
              }

              const statusLabel = isLive
                ? 'Live'
                : isDone
                ? 'Selesai'
                : 'Berikutnya';

              const statusPillClass = isLive
                ? 'border-emerald-200/90 bg-white/90 text-emerald-700 shadow-2xs dark:border-emerald-700/60 dark:bg-slate-900/80 dark:text-emerald-300'
                : isDone
                ? 'border-slate-200/90 bg-slate-100 text-slate-600 dark:border-slate-600/80 dark:bg-slate-700/90 dark:text-slate-200'
                : 'border-sky-200/90 bg-sky-50 text-sky-700 dark:border-sky-700/70 dark:bg-sky-900/70 dark:text-sky-200';

              const handleCardClick = () => {
                if (suppressClickRef.current) {
                  suppressClickRef.current = false;
                  return;
                }
                if (offset !== 0) {
                  setSelectedIndex(idx);
                }
              };

              const cardInner = isCenter ? (
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold truncate ${
                        isLive
                          ? 'text-white/90'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isLive
                        ? 'Sedang Berlangsung di Kelas'
                        : 'Jadwal Kegiatan Kelas'}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isLive && liveScheduleIndex >= 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedIndex(liveScheduleIndex);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-teal-200/90 bg-teal-50/90 px-2 py-0.5 text-[11px] font-semibold text-teal-700 hover:bg-teal-100 dark:border-teal-700/60 dark:bg-teal-950/70 dark:text-teal-300 dark:hover:bg-teal-900/80 transition-colors"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          <span>Ke Live</span>
                        </button>
                      )}

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          isLive
                            ? 'border-white/80 bg-white/95 text-indigo-700 shadow-2xs'
                            : statusPillClass
                        }`}
                      >
                        {isLive && (
                          <span className="relative flex h-2 w-2 shrink-0 items-center justify-center">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-85" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                          </span>
                        )}
                        <span>{statusLabel}</span>
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm sm:text-base font-bold ${
                        isLive
                          ? 'text-white'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          isLive
                            ? 'text-white/90'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {formatTimeWibDisplay(item.startTime)} &ndash;{' '}
                        {formatTimeWibDisplay(item.endTime)} WIB
                      </span>
                      <span
                        className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-semibold border ${
                          isLive
                            ? 'bg-white/20 backdrop-blur-sm border-white/30 text-white'
                            : getAspectBadgeStyle(item.aspect).pill
                        }`}
                      >
                        {item.aspect}
                      </span>
                    </div>
                  </div>

                  {isLive ? (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="inline-flex items-center gap-1.5 font-medium text-white/90">
                          <Timer
                            className={`h-3.5 w-3.5 shrink-0 ${
                              liveTiming.isEndingSoon
                                ? 'text-amber-200 animate-pulse'
                                : 'text-white/90'
                            }`}
                            aria-hidden="true"
                          />
                          <span>Sisa waktu sesi</span>
                        </span>

                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums transition-colors shadow-2xs ${
                            liveTiming.isEndingSoon
                              ? 'bg-amber-50/95 text-amber-800 border-amber-200'
                              : 'bg-white/95 text-teal-800 border-white/80'
                          }`}
                        >
                          {liveTiming.isEndingSoon && (
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                          )}
                          <span>{liveTiming.countdownText}</span>
                        </span>
                      </div>

                      <div
                        aria-label={`Progres sesi ${Math.round(liveTiming.progressPct)}%`}
                        className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden"
                      >
                        <div
                          className="h-full rounded-full bg-white transition-all duration-1000 ease-linear"
                          style={{ width: `${liveTiming.progressPct}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                      <span>
                        {isDone
                          ? 'Sesi kegiatan telah terlaksana'
                          : 'Terjadwal berlangsung hari ini'}
                      </span>
                      <span className="tabular-nums">
                        {idx + 1}/{sortedSchedule.length}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className={`flex h-full flex-col px-3.5 ${
                    offset < 0 ? 'justify-start pt-2' : 'justify-end pb-2'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                      {formatTimeWibDisplay(item.startTime)} &ndash;{' '}
                      {formatTimeWibDisplay(item.endTime)} &bull; {item.title}
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPillClass}`}
                      >
                        {isLive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                        )}
                        <span>{statusLabel}</span>
                      </span>
                      {offset < 0 ? (
                        <ChevronUp
                          className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <ChevronDown
                          className="h-3.5 w-3.5 shrink-0 text-teal-500 dark:text-teal-400"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>
                </div>
              );

              if (isCenter && isLive) {
                return (
                  <div
                    key={item.id}
                    onClick={handleCardClick}
                    className={`absolute inset-x-1 h-[138px] rounded-3xl p-[2px] overflow-hidden shadow-lg shadow-purple-500/25 dark:shadow-purple-950/40 transition-all duration-300 ease-out active:scale-[0.99] cursor-pointer ${positionClass}`}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[-100%] bg-[conic-gradient(from_0deg,transparent_0deg,transparent_215deg,rgba(255,255,255,0.4)_270deg,#67e8f9_315deg,#ffffff_360deg)] animate-[spin_5s_linear_infinite] motion-reduce:animate-none"
                    />
                    <div className="relative h-full w-full overflow-hidden rounded-[22px] bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] dark:from-slate-800 dark:via-purple-950/75 dark:to-rose-950/65 text-white px-4 py-3">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl"
                      />
                      <div className="relative z-10 h-full">{cardInner}</div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  onClick={handleCardClick}
                  className={`absolute inset-x-1 h-[138px] rounded-3xl transition-all duration-300 ease-out ${
                    isCenter
                      ? 'border border-teal-100/90 bg-white/95 shadow-md shadow-slate-200/50 dark:border-slate-700/80 dark:bg-slate-900/95 dark:shadow-none px-4 py-3'
                      : 'border border-slate-200/90 bg-white/92 shadow-sm dark:border-slate-700/80 dark:bg-slate-800/90'
                  } backdrop-blur-md ${positionClass}`}
                >
                  {cardInner}
                </div>
              );
            })}
          </div>
          </section>
          <div className="flex justify-center mt-1">
            <ChevronDown
              className="h-[18px] w-[18px] text-teal-500/80 animate-bounce"
              aria-hidden="true"
            />
          </div>
          <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4 px-4">
            Geser ke bawah dan ke atas pada kartu sesi kegiatan untuk melihat sesi kegiatan seluruhnya.
          </p>
        </div>
      ) : (
        <section
          aria-label="Sedang Berlangsung di Kelas"
          className="relative overflow-hidden rounded-3xl border border-amber-200/55 bg-white/85 p-4 shadow-[0_4px_18px_rgba(15,23,42,0.04)] transition-all dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Sedang Berlangsung di Kelas
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-100/85 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-300">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{formatTimeWibDisplay(activeTimeString)} WIB</span>
            </span>
          </div>
          <p className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            Kegiatan Kelas Hari Ini Selesai
          </p>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            Jam belajar hari ini telah berakhir. Silakan simak jadwal kegiatan besok.
          </p>
        </section>
      )}

      {/* Ringkasan Perkembangan Hari Ini (Dipindahkan dari Beranda) */}
      <section
        aria-label="Ringkasan Perkembangan Anak"
        data-tour="ibu-kegiatan-summary"
        className="mt-4 rounded-3xl border border-white/75 bg-white/75 p-5 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-4 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Ringkasan Perkembangan Hari Ini
          </h3>
          <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
            {politeSummary}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-3 not-italic">
          {aspectItems.map(({ label, icon: Icon, text, cardClass, iconClass, subClass }) => (
            <div
              key={label}
              className={`flex flex-col gap-1.5 rounded-2xl border p-3 ${cardClass}`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Icon className={`h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
                <span className="whitespace-nowrap text-xs font-semibold">{label}</span>
              </div>
              <span className={`text-xs font-medium leading-snug ${subClass}`}>
                {text}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

/* ============================================================================
 * 2. TAB TABUNGAN (Saldo & Riwayat Setoran / Penarikan)
 * ========================================================================== */
interface ParentTabunganViewProps {
  student: StudentRecord;
  className: string;
  transactions: SavingsTransaction[];
  todayDate?: string;
  schoolName?: string;
  teacherName?: string;
  onNotice?: (message: string) => void;
}

export const ParentTabunganView: React.FC<ParentTabunganViewProps> = ({
  student,
  className,
  transactions,
  todayDate,
  schoolName,
  teacherName,
  onNotice,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'deposit' | 'withdrawal'>(
    'all'
  );
  const [recapPeriod, setRecapPeriod] = useState<'week' | 'month' | 'year'>(
    'month'
  );
  const [selectedTransaction, setSelectedTransaction] =
    useState<SavingsTransaction | null>(null);

  const activeSchoolName = schoolName || 'TK. Harapan Bunda';
  const activeTeacherName = teacherName || 'Bu Rahma, S.Pd. (Wali Kelas)';
  const activeRefDate = todayDate || '18/12/2026';

  // Ringkasan Total Saldo Keseluruhan
  const summary = useMemo(() => {
    let totalDeposit = 0;
    let totalWithdrawal = 0;
    for (const tx of transactions) {
      if (tx.type === 'deposit') totalDeposit += tx.amount;
      else totalWithdrawal += tx.amount;
    }
    return {
      balance: Math.max(0, totalDeposit - totalWithdrawal),
      totalDeposit,
      totalWithdrawal,
    };
  }, [transactions]);

  // Saldo Akhir Berjalan untuk setiap transaksi
  const runningBalances = useMemo(() => {
    const sortedAsc = [...transactions].sort((a, b) => {
      const [da, ma, ya] = a.date.split('/').map(Number);
      const [db, mb, yb] = b.date.split('/').map(Number);
      return (
        new Date(ya, ma - 1, da).getTime() - new Date(yb, mb - 1, db).getTime()
      );
    });
    const map = new Map<string, number>();
    let current = 0;
    for (const tx of sortedAsc) {
      if (tx.type === 'deposit') {
        current += tx.amount;
      } else {
        current = Math.max(0, current - tx.amount);
      }
      map.set(tx.id, current);
    }
    return map;
  }, [transactions]);

  // Statistik Rekapan Transaksi per Periode (Minggu Ini / Bulan Ini / Tahun Ini)
  const periodStats = useMemo(() => {
    const [refD, refM, refY] = activeRefDate.split('/').map(Number);
    const refDate = new Date(refY, refM - 1, refD);

    let startDate: Date;
    let endDate: Date;

    if (recapPeriod === 'week') {
      const dayOfWeek = (refDate.getDay() + 6) % 7; // 0 = Sen, ..., 6 = Min
      startDate = new Date(refDate);
      startDate.setDate(refDate.getDate() - dayOfWeek);
      startDate.setHours(0, 0, 0, 0);

      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 6);
      endDate.setHours(23, 59, 59, 999);
    } else if (recapPeriod === 'month') {
      startDate = new Date(refY, refM - 1, 1, 0, 0, 0, 0);
      endDate = new Date(refY, refM, 0, 23, 59, 59, 999);
    } else {
      startDate = new Date(refY, 0, 1, 0, 0, 0, 0);
      endDate = new Date(refY, 11, 31, 23, 59, 59, 999);
    }

    let depositTotal = 0;
    let depositCount = 0;
    let withdrawalTotal = 0;
    let withdrawalCount = 0;

    for (const tx of transactions) {
      const [d, m, y] = tx.date.split('/').map(Number);
      const txDate = new Date(y, m - 1, d);
      if (txDate >= startDate && txDate <= endDate) {
        if (tx.type === 'deposit') {
          depositTotal += tx.amount;
          depositCount += 1;
        } else {
          withdrawalTotal += tx.amount;
          withdrawalCount += 1;
        }
      }
    }

    return {
      depositTotal,
      depositCount,
      withdrawalTotal,
      withdrawalCount,
      netGrowth: depositTotal - withdrawalTotal,
    };
  }, [transactions, activeRefDate, recapPeriod]);

  const filteredTransactions = useMemo(() => {
    if (filterType === 'all') return transactions;
    return transactions.filter((tx) => tx.type === filterType);
  }, [transactions, filterType]);

  const getTransactionProofCode = (tx: SavingsTransaction) => {
    const parts = tx.date.split('/');
    if (parts.length === 3) {
      const [d, m, y] = parts;
      return `TBG-${y}-${m}${d}`;
    }
    return `TBG-${tx.id.toUpperCase()}`;
  };

  const handlePrintProof = (tx: SavingsTransaction) => {
    const code = getTransactionProofCode(tx);
    if (onNotice) {
      onNotice(`Membuka dialog cetak bukti transaksi ${code}...`);
    }
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const periodLabelText =
    recapPeriod === 'week'
      ? 'Minggu Ini'
      : recapPeriod === 'month'
      ? 'Bulan Ini'
      : 'Tahun Ini';

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* 1. Kartu Saldo Tabungan Gradasi Sky-Teal-Mint */}
      <section
        aria-label="Saldo Tabungan Siswa"
        data-tour="ibu-tabungan-balance"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] p-5 text-white shadow-lg shadow-purple-500/20 dark:from-slate-800 dark:via-purple-950/75 dark:to-rose-950/65 dark:shadow-none"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-xl"
        />
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                <PiggyBank className="h-5 w-5 text-white" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-white/85">
                  Tabungan Ceria Siswa
                </p>
                <p className="text-xs font-bold text-white">
                  {student.fullName} &bull; {className}
                </p>
              </div>
            </div>

            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
              Aktif
            </span>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium text-white/85">
              Total Saldo Saat Ini
            </p>
            <p className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-white">
              {formatRupiah(summary.balance)}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur-sm">
              <p className="text-[11px] font-medium text-white/80">
                Total Setoran
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-white">
                +{formatRupiah(summary.totalDeposit)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur-sm">
              <p className="text-[11px] font-medium text-white/80">
                Total Penarikan
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-white">
                -{formatRupiah(summary.totalWithdrawal)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Kartu Rekapan Transaksi Tabungan (Minggu / Bulan / Tahun) */}
      <section
        aria-label="Rekapan Transaksi Tabungan"
        data-tour="ibu-tabungan-recap"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
              Rekapan Transaksi
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Ringkasan arus kas tabungan siswa
            </p>
          </div>

          {/* Segmented Control 3 Pilihan Periode */}
          <div className="inline-flex items-center rounded-xl bg-slate-100/90 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'week', label: 'Minggu Ini' },
                { id: 'month', label: 'Bulan Ini' },
                { id: 'year', label: 'Tahun Ini' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setRecapPeriod(p.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                  recapPeriod === p.id
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid 2 Kolom Ringkasan Angka */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/30">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                Total Setoran
              </span>
              <span className="text-[10px] font-medium text-emerald-600/80 dark:text-emerald-400/80">
                {periodStats.depositCount}x transaksi
              </span>
            </div>
            <p className="mt-1 text-base sm:text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              +{formatRupiah(periodStats.depositTotal)}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-3 dark:border-amber-900/40 dark:bg-amber-950/30">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                Total Penarikan
              </span>
              <span className="text-[10px] font-medium text-amber-600/80 dark:text-amber-400/80">
                {periodStats.withdrawalCount}x transaksi
              </span>
            </div>
            <p className="mt-1 text-base sm:text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
              -{formatRupiah(periodStats.withdrawalTotal)}
            </p>
          </div>
        </div>

        {/* 1 Baris Tipis Selisih Bersih / Pertumbuhan */}
        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/50">
          <span className="text-slate-600 dark:text-slate-400 font-medium">
            Pertumbuhan Bersih ({periodLabelText})
          </span>
          <span
            className={`font-bold tabular-nums ${
              periodStats.netGrowth >= 0
                ? 'text-teal-700 dark:text-teal-300'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {periodStats.netGrowth >= 0 ? '+' : ''}
            {formatRupiah(periodStats.netGrowth)}
          </span>
        </div>
      </section>

      {/* 3. Filter & Riwayat Transaksi Interaktif */}
      <section
        aria-label="Riwayat Setoran dan Penarikan"
        data-tour="ibu-tabungan-history"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3.5 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-0.5">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Riwayat Transaksi Terbaru
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Ketuk transaksi untuk melihat bukti & rincian
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1 dark:bg-slate-800 self-start sm:self-auto shrink-0 mt-1 sm:mt-0">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'deposit', label: 'Setoran' },
                { id: 'withdrawal', label: 'Penarikan' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterType(opt.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                  filterType === opt.id
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredTransactions.map((tx) => {
            const isDeposit = tx.type === 'deposit';
            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => setSelectedTransaction(tx)}
                className="w-full flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white/90 px-3.5 py-3 hover:border-purple-200/80 hover:bg-purple-50/25 cursor-pointer active:scale-[0.98] transition-all dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-purple-700/60 dark:hover:bg-purple-950/25 text-left group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      isDeposit
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300'
                    }`}
                  >
                    {isDeposit ? (
                      <ArrowDownLeft
                        className="h-4.5 w-4.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <ArrowUpRight
                        className="h-4.5 w-4.5"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                      {isDeposit ? 'Setoran Tabungan' : 'Penarikan Dana'}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {tx.date} &bull; {tx.note}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs sm:text-sm font-bold tabular-nums ${
                      isDeposit
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {isDeposit ? '+' : '-'}
                    {formatRupiah(tx.amount)}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 text-slate-400 group-hover:text-teal-600 dark:text-slate-500 dark:group-hover:text-teal-400 transition-colors"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Modal Detail Transaksi Tabungan (Compact, Center Layar, Tanpa Scroll) */}
      {selectedTransaction &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="savings-modal-title"
            onClick={() => setSelectedTransaction(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] rounded-3xl bg-white dark:bg-slate-900 p-4 shadow-2xl border border-slate-100 dark:border-slate-800 animate-sheet-up space-y-3"
            >
              {/* Header Modal */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      selectedTransaction.type === 'deposit'
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300'
                    }`}
                  >
                    {selectedTransaction.type === 'deposit' ? (
                      <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h3
                      id="savings-modal-title"
                      className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      Bukti Transaksi Tabungan
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap leading-tight mt-0.5">
                      {activeSchoolName} &bull; {className}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTransaction(null)}
                  aria-label="Tutup detail transaksi"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Nominal & Jenis Transaksi */}
              <div className="text-center rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 p-3 border border-slate-100 dark:border-slate-800">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold mb-1 ${
                    selectedTransaction.type === 'deposit'
                      ? 'border border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300'
                      : 'border border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/70 dark:text-amber-300'
                  }`}
                >
                  {selectedTransaction.type === 'deposit'
                    ? 'Setoran Tabungan'
                    : 'Penarikan Dana'}
                </span>
                <p
                  className={`text-2xl font-bold tabular-nums tracking-tight ${
                    selectedTransaction.type === 'deposit'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {selectedTransaction.type === 'deposit' ? '+' : '-'}
                  {formatRupiah(selectedTransaction.amount)}
                </p>
              </div>

              {/* Kotak Rincian Kompak */}
              <div className="rounded-2xl border border-teal-100/80 bg-teal-50/40 p-3 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    No. Bukti
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                    {getTransactionProofCode(selectedTransaction)}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    Nama Siswa
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[170px]">
                    {student.fullName}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    Tanggal & Jam
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {selectedTransaction.date} &bull; 08:30 WIB
                  </span>
                </div>
                <div className="flex justify-between items-start gap-2">
                  <span className="text-slate-500 dark:text-slate-400 shrink-0">
                    Keterangan
                  </span>
                  <span className="font-semibold text-right text-slate-900 dark:text-slate-100">
                    {selectedTransaction.note}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    Guru Pencatat
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[170px]">
                    {activeTeacherName}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 border-t border-teal-200/60 pt-2 dark:border-slate-700">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    Saldo Akhir
                  </span>
                  <span className="text-sm font-bold tabular-nums text-teal-700 dark:text-teal-300">
                    {formatRupiah(
                      runningBalances.get(selectedTransaction.id) ??
                        summary.balance
                    )}
                  </span>
                </div>
              </div>

              {/* 2 Tombol Aksi Sejajar */}
              <div className="grid grid-cols-2 gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={() => setSelectedTransaction(null)}
                  className="py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintProof(selectedTransaction)}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm hover:opacity-95 active:scale-[0.99] transition-all"
                >
                  <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">Cetak Bukti</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

/* ============================================================================
 * 3. TAB RAPOR (Arsip Rapor Narasi Bulanan Wali Murid)
 * ========================================================================== */
interface ParentRaporViewProps {
  student: StudentRecord;
  reports: SubmittedReport[];
  todayDate: string;
  liveAspects: string[];
  sharedMiniReports: Record<string, SharedMiniReport>;
  className: string;
  schoolName: string;
  teacherName: string;
  onNotice: (message: string) => void;
}

export const ParentRaporView: React.FC<ParentRaporViewProps> = ({
  student,
  reports,
  todayDate,
  liveAspects,
  sharedMiniReports,
  className,
  schoolName,
  teacherName,
  onNotice,
}) => {
  const initialMonth = Math.max(
    0,
    Math.min(11, parseInt(todayDate.slice(3, 5), 10) - 1)
  );
  const initialYear =
    parseInt(todayDate.slice(6, 10), 10) || new Date().getFullYear();

  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [isReadingModalOpen, setIsReadingModalOpen] = useState(false);

  const yearOptions = useMemo(
    () =>
      Array.from(
        new Set([2025, 2026, 2027, 2028, 2029, 2030, initialYear])
      ).sort((a, b) => a - b),
    [initialYear]
  );

  const buildArchiveEntry = (monthIdx: number, year: number) => {
    const periodLabel = `${INDONESIAN_MONTHS[monthIdx]} ${year}`;
    const shared = sharedMiniReports[student.id];
    const isTeacherShared = Boolean(shared && shared.periodLabel === periodLabel);

    const summary = generateMonthlyNarrativeDraft({
      student,
      periodLabel,
      monthIndex: monthIdx,
      year,
      reports,
      todayDate,
      liveStudents: [student],
      liveAspects,
      className,
    });

    const narrativeText = isTeacherShared && shared
      ? shared.narrativeText
      : summary.draftText;

    return {
      periodLabel,
      isTeacherShared,
      sharedAt: isTeacherShared && shared ? shared.sharedAt : todayDate,
      presentDays: summary.presentDays,
      topAspectsText: summary.topAspectsText,
      narrativeText,
    };
  };

  const activeEntry = useMemo(
    () => buildArchiveEntry(selectedMonth, selectedYear),
    [
      selectedMonth,
      selectedYear,
      student,
      reports,
      todayDate,
      liveAspects,
      sharedMiniReports,
      className,
    ]
  );

  // Recent 3 months quick list
  const recentPeriods = useMemo(() => {
    const list: { monthIdx: number; year: number }[] = [];
    for (let i = 0; i < 3; i += 1) {
      let m = initialMonth - i;
      let y = initialYear;
      if (m < 0) {
        m += 12;
        y -= 1;
      }
      if (y >= 2025 && y <= 2030) {
        list.push({ monthIdx: m, year: y });
      }
    }
    return list;
  }, [initialMonth, initialYear]);

  const handlePrintPdf = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      onNotice('Mohon izinkan pop-up peramban untuk mencetak PDF rapor.');
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="UTF-8" />
          <title>Rapor Perkembangan Bulanan - ${student.fullName}</title>
          <style>
            @page { size: A4; margin: 20mm; }
            body {
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
              color: #0f172a;
              line-height: 1.6;
              margin: 0;
              padding: 0;
              background: #ffffff;
            }
            .container { max-width: 190mm; margin: 0 auto; padding: 10mm; }
            .header {
              text-align: center;
              border-bottom: 2px solid #0f172a;
              padding-bottom: 15px;
              margin-bottom: 25px;
            }
            .school-name { font-size: 18px; font-weight: bold; text-transform: uppercase; }
            .report-title { font-size: 14px; font-weight: 600; color: #334155; margin-top: 4px; }
            .student-info {
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              padding: 15px;
              margin-bottom: 25px;
            }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 13px; }
            .narrative-box { font-size: 14px; white-space: pre-line; text-align: justify; margin-bottom: 40px; }
            .signature-section { display: flex; justify-content: space-between; margin-top: 50px; }
            .signature-box { text-align: center; width: 200px; }
            .signature-space { height: 60px; }
            .signature-name { font-weight: bold; border-bottom: 1px solid #0f172a; padding-bottom: 2px; }
            .signature-role { font-size: 12px; color: #475569; margin-top: 4px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="school-name">${schoolName} &bull; Rapor Perkembangan Bulanan</div>
              <div class="report-title">Kurikulum Merdeka PAUD/TK &bull; Periode ${activeEntry.periodLabel}</div>
            </div>
            <div class="student-info">
              <div class="info-grid">
                <div><strong>Nama Anak:</strong> ${student.fullName}</div>
                <div><strong>Kelompok / Kelas:</strong> ${className}</div>
                <div><strong>Orang Tua / Wali:</strong> ${student.parentName}</div>
                <div><strong>Periode:</strong> ${activeEntry.periodLabel}</div>
              </div>
            </div>
            <div class="narrative-box">${activeEntry.narrativeText}</div>
            <div class="signature-section">
              <div class="signature-box">
                <div>Mengetahui,</div>
                <div>Orang Tua / Wali Murid</div>
                <div class="signature-space"></div>
                <div class="signature-name">${student.parentName}</div>
              </div>
              <div class="signature-box">
                <div>Guru Kelas,</div>
                <div>${className}</div>
                <div class="signature-space"></div>
                <div class="signature-name">${teacherName}</div>
              </div>
            </div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 250);
            };
          </script>
        </body>
      </html>
    `;
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div className="space-y-4 pb-6 not-italic">
      {/* Filter Periode Bulan & Tahun 2025-2030 */}
      <section
        data-tour="ibu-rapor-filter"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300">
            <FileText className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Arsip Rapor Bulanan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Catatan narasi perkembangan {student.name} dari Bu Guru
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="relative">
            <select
              aria-label="Pilih Bulan Rapor"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200/90 bg-white px-3.5 pr-9 text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {INDONESIAN_MONTHS.map((month, idx) => (
                <option key={month} value={idx}>
                  {month}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Pilih Tahun Rapor"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200/90 bg-white px-3.5 pr-9 text-sm font-semibold tabular-nums text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* Kartu Rapor Terpilih */}
      <section
        data-tour="ibu-rapor-card"
        className="rounded-3xl border border-purple-200/75 bg-gradient-to-br from-sky-50/85 via-purple-50/60 to-rose-50/80 p-5 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3.5 dark:border-purple-800/50 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45 dark:shadow-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
              Periode {activeEntry.periodLabel}
            </p>
            <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
              Rapor Narasi {student.name}
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              activeEntry.isTeacherShared
                ? 'border-emerald-200/90 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300'
                : 'border-sky-200/90 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/70 dark:text-sky-300'
            }`}
          >
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            <span>
              {activeEntry.isTeacherShared ? 'Dibagikan Guru' : 'Tersedia'}
            </span>
          </span>
        </div>

        <p className="line-clamp-4 rounded-2xl border border-white/90 bg-white/80 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-700 dark:border-slate-700/70 dark:bg-slate-800/75 dark:text-slate-200">
          {activeEntry.narrativeText}
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setIsReadingModalOpen(true)}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-3 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 active:scale-[0.99]"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Baca Rapor</span>
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-purple-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-indigo-700 transition-colors hover:bg-purple-50 active:scale-[0.99] dark:border-purple-800/60 dark:bg-slate-800 dark:text-purple-200 dark:hover:bg-slate-700"
          >
            <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </section>

      {/* Daftar Arsip Periode Sebelumnya */}
      <section
        data-tour="ibu-rapor-archive"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md space-y-2.5 dark:border-slate-700/75 dark:bg-slate-900/85"
      >
        <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Periode Terbaru
        </h3>
        <div className="space-y-2">
          {recentPeriods.map(({ monthIdx, year }) => {
            const label = `${INDONESIAN_MONTHS[monthIdx]} ${year}`;
            const isSelected = monthIdx === selectedMonth && year === selectedYear;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setSelectedMonth(monthIdx);
                  setSelectedYear(year);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-teal-300 bg-teal-50/80 dark:border-teal-700 dark:bg-teal-950/60'
                    : 'border-slate-100 bg-white/90 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Calendar className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                  <span className="truncate text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                    {label}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                  {isSelected ? 'Sedang Dibuka' : 'Pilih'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Modal Baca Rapor Penuh */}
      {isReadingModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm dark:bg-slate-950/80 not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="read-rapor-title"
            onClick={() => setIsReadingModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative z-[110] w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-3xl border border-white/80 bg-white/95 p-5 backdrop-blur-xl shadow-2xl space-y-4 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                    {schoolName} &bull; {className}
                  </p>
                  <h3
                    id="read-rapor-title"
                    className="text-base font-bold text-slate-900 dark:text-slate-100"
                  >
                    Rapor Narasi {activeEntry.periodLabel}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReadingModalOpen(false)}
                  aria-label="Tutup baca rapor"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4.5 w-4.5" aria-hidden="true" />
                </button>
              </div>

              <div className="rounded-2xl border border-teal-100/80 bg-sky-50/50 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-line dark:border-slate-700 dark:bg-slate-800/75 dark:text-slate-200">
                {activeEntry.narrativeText}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsReadingModalOpen(false)}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2 text-sm font-semibold text-white"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>Cetak PDF</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

/* ============================================================================
 * 4. TAB KEUANGAN (Status Pembayaran SPP & Riwayat Kuitansi)
 * ========================================================================== */
interface ParentKeuanganViewProps {
  student: StudentRecord;
  className: string;
  schoolName: string;
  payments: FeePaymentRecord[];
  tourResetKey?: number;
  activeTourStepId?: string | null;
  onNotice: (message: string) => void;
}

export const ParentKeuanganView: React.FC<ParentKeuanganViewProps> = ({
  student,
  className,
  schoolName,
  payments,
  tourResetKey,
  activeTourStepId = null,
  onNotice,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid'>(
    'all'
  );
  const [selectedReceipt, setSelectedReceipt] = useState<FeePaymentRecord | null>(
    null
  );
  const [selectedPendingBill, setSelectedPendingBill] =
    useState<FeePaymentRecord | null>(null);
  const prevTourStepRef = useRef<string | null>(null);

  useEffect(() => {
    if (!tourResetKey) return;
    setStatusFilter('all');
    setSelectedReceipt(null);
    setSelectedPendingBill(null);
  }, [tourResetKey]);

  useEffect(() => {
    const prevStep = prevTourStepRef.current;
    prevTourStepRef.current = activeTourStepId;

    if (activeTourStepId === 'ibu-keuangan-filter') {
      setStatusFilter('all');
      setSelectedPendingBill(null);
      setSelectedReceipt(null);
    } else if (activeTourStepId === 'ibu-keuangan-info-bayar') {
      setStatusFilter('all');
      setSelectedReceipt(null);
      const firstPending = payments.find((p) => p.status === 'pending') ?? null;
      setSelectedPendingBill(firstPending);
    } else if (activeTourStepId === 'ibu-keuangan-kuitansi') {
      setStatusFilter('all');
      setSelectedPendingBill(null);
      const firstPaid = payments.find((p) => p.status === 'paid') ?? null;
      setSelectedReceipt(firstPaid);
    } else if (prevStep && !activeTourStepId) {
      setSelectedPendingBill(null);
      setSelectedReceipt(null);
    }
  }, [activeTourStepId, payments]);

  const summary = useMemo(() => {
    let pendingAmount = 0;
    let pendingCount = 0;
    let paidCount = 0;
    for (const item of payments) {
      if (item.status === 'pending') {
        pendingAmount += item.amount;
        pendingCount += 1;
      } else {
        paidCount += 1;
      }
    }
    return { pendingAmount, pendingCount, paidCount };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    if (statusFilter === 'all') return payments;
    return payments.filter((p) => p.status === statusFilter);
  }, [payments, statusFilter]);

  const firstPendingPaymentId = useMemo(
    () => filteredPayments.find((p) => p.status === 'pending')?.id ?? null,
    [filteredPayments]
  );

  const firstPaidPaymentId = useMemo(
    () => filteredPayments.find((p) => p.status === 'paid')?.id ?? null,
    [filteredPayments]
  );

  const isAdministrasiTourModalStep =
    activeTourStepId === 'ibu-keuangan-info-bayar' ||
    activeTourStepId === 'ibu-keuangan-kuitansi';

  const handlePrintReceipt = (receipt: FeePaymentRecord) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      onNotice('Mohon izinkan pop-up peramban untuk mencetak kuitansi.');
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="UTF-8" />
          <title>Kuitansi Pembayaran - ${receipt.receiptNumber || 'SPP'}</title>
          <style>
            @page { size: A5 landscape; margin: 15mm; }
            body {
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
              color: #0f172a;
              line-height: 1.5;
              margin: 0;
              padding: 0;
              background: #ffffff;
            }
            .container {
              max-width: 170mm;
              margin: 0 auto;
              border: 2px solid #0f766e;
              border-radius: 12px;
              padding: 20px 24px;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 2px solid #ccfbf1;
              padding-bottom: 12px;
              margin-bottom: 16px;
            }
            .school-title {
              font-size: 16px;
              font-weight: bold;
              color: #0f766e;
              text-transform: uppercase;
            }
            .receipt-badge {
              font-size: 13px;
              font-weight: bold;
              color: #0f172a;
              background: #f0fdfa;
              border: 1px solid #99f6e4;
              padding: 4px 12px;
              border-radius: 999px;
            }
            .table-info {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 16px;
              font-size: 13px;
            }
            .table-info td {
              padding: 6px 4px;
              vertical-align: top;
            }
            .table-info td.label {
              width: 140px;
              color: #475569;
            }
            .table-info td.colon {
              width: 12px;
            }
            .table-info td.val {
              font-weight: 600;
              color: #0f172a;
            }
            .amount-box {
              background: #f0fdf4;
              border: 1px solid #bbf7d0;
              border-radius: 8px;
              padding: 10px 14px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 20px;
            }
            .amount-label { font-size: 13px; font-weight: bold; color: #166534; }
            .amount-val { font-size: 18px; font-weight: bold; color: #15803d; }
            .status-lunas {
              display: inline-block;
              color: #15803d;
              font-weight: bold;
              background: #dcfce7;
              padding: 2px 8px;
              border-radius: 6px;
              font-size: 12px;
            }
            .footer-sig {
              display: flex;
              justify-content: flex-end;
              margin-top: 10px;
            }
            .sig-box {
              text-align: center;
              width: 180px;
              font-size: 12px;
            }
            .sig-space { height: 45px; }
            .sig-name { font-weight: bold; border-bottom: 1px solid #0f172a; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div>
                <div class="school-title">${schoolName}</div>
                <div style="font-size: 12px; color: #64748b;">Kelompok / Kelas: ${className}</div>
              </div>
              <div class="receipt-badge">KUITANSI RESMI</div>
            </div>
            <table class="table-info">
              <tr>
                <td class="label">No. Kuitansi</td>
                <td class="colon">:</td>
                <td class="val">${receipt.receiptNumber || '-'}</td>
              </tr>
              <tr>
                <td class="label">Telah Diterima Dari</td>
                <td class="colon">:</td>
                <td class="val">${student.parentName} (${student.fullName})</td>
              </tr>
              <tr>
                <td class="label">Untuk Pembayaran</td>
                <td class="colon">:</td>
                <td class="val">${receipt.title} (${receipt.periodLabel})</td>
              </tr>
              <tr>
                <td class="label">Tanggal Bayar</td>
                <td class="colon">:</td>
                <td class="val">${receipt.paidDate || '-'}</td>
              </tr>
              <tr>
                <td class="label">Metode Pembayaran</td>
                <td class="colon">:</td>
                <td class="val">${receipt.paymentMethod || '-'}</td>
              </tr>
              <tr>
                <td class="label">Status</td>
                <td class="colon">:</td>
                <td><span class="status-lunas">&#10003; LUNAS</span></td>
              </tr>
            </table>
            <div class="amount-box">
              <span class="amount-label">Jumlah Dibayar</span>
              <span class="amount-val">${formatRupiah(receipt.amount)}</span>
            </div>
            <div class="footer-sig">
              <div class="sig-box">
                <div>Petugas Administrasi / TU</div>
                <div class="sig-space"></div>
                <div class="sig-name">Tata Usaha Sekolah</div>
              </div>
            </div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 250);
            };
          </script>
        </body>
      </html>
    `;
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div className="space-y-4 pb-6 not-italic">
      {/* Kartu Ringkasan SPP */}
      <section
        aria-label="Ringkasan Status Pembayaran SPP"
        data-tour="ibu-keuangan-summary"
        className="rounded-3xl border border-white/80 bg-gradient-to-br from-sky-500/12 via-purple-400/10 to-rose-500/12 p-5 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] dark:border-slate-700/75 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white shadow-sm">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Administrasi &amp; SPP
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {student.fullName} &bull; {className}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              summary.pendingCount > 0
                ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/70 dark:text-amber-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/70 dark:text-emerald-300'
            }`}
          >
            {summary.pendingCount > 0
              ? `${summary.pendingCount} Menunggu Pembayaran`
              : 'Semua Lunas'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-white/80 bg-white/85 px-3.5 py-2.5 dark:border-slate-700/70 dark:bg-slate-800/75">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Tagihan Berjalan
            </p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {formatRupiah(summary.pendingAmount)}
            </p>
          </div>
          <div className="rounded-2xl border border-white/80 bg-white/85 px-3.5 py-2.5 dark:border-slate-700/70 dark:bg-slate-800/75">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Bulan Lunas
            </p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {summary.paidCount} Periode
            </p>
          </div>
        </div>
      </section>

      {/* Daftar Tagihan & Kuitansi */}
      <section
        data-tour="ibu-keuangan-list"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3.5 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div
          data-tour="ibu-keuangan-header"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl p-1"
        >
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            Riwayat Tagihan &amp; Kuitansi
          </h3>

          <div className="flex items-center gap-1 rounded-xl bg-slate-100/90 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'pending', label: 'Tagihan' },
                { id: 'paid', label: 'Lunas' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === opt.id
                    ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-purple-200'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredPayments.map((payment) => {
            const isPaid = payment.status === 'paid';
            const isFirstPending = !isPaid && payment.id === firstPendingPaymentId;
            const isFirstPaid = isPaid && payment.id === firstPaidPaymentId;
            return (
              <div
                key={payment.id}
                className="rounded-2xl border border-slate-100 bg-white/95 p-3.5 space-y-2.5 dark:border-slate-800 dark:bg-slate-800/60"
              >
                {/* Baris Atas: Status & Bulan di Kiri, Tombol Aksi di Kanan */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold mb-1 ${
                        isPaid
                          ? 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : 'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/70 dark:text-amber-300'
                      }`}
                    >
                      {isPaid && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                      <span>{isPaid ? 'Lunas' : 'Menunggu Pembayaran'}</span>
                    </span>
                    <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                      {payment.periodLabel}
                    </p>
                  </div>

                  {isPaid ? (
                    <button
                      type="button"
                      data-tour={isFirstPaid ? 'btn-kuitansi-lunas' : undefined}
                      onClick={() => setSelectedReceipt(payment)}
                      className="shrink-0 inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/90 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 transition-colors dark:border-teal-800/70 dark:bg-teal-950/70 dark:text-teal-300"
                    >
                      <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Kuitansi</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-tour={isFirstPending ? 'btn-info-bayar' : undefined}
                      onClick={() => setSelectedPendingBill(payment)}
                      className="shrink-0 inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95 transition-opacity shadow-sm"
                    >
                      <span>Info Bayar</span>
                    </button>
                  )}
                </div>

                {/* Baris Tengah: Deskripsi Tagihan 1 Kolom Penuh (w-full) */}
                <div className="w-full">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {payment.title}
                  </h4>
                </div>

                <div className="border-t border-slate-100 pt-2.5 dark:border-slate-700/60 w-full">
                  <p className="text-sm sm:text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatRupiah(payment.amount)}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {isPaid
                      ? `Dibayar ${payment.paidDate} • ${payment.paymentMethod}`
                      : `Jatuh tempo ${payment.dueDate}`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modal Detail Kuitansi */}
      {selectedReceipt &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-[100] flex justify-center p-4 not-italic ${
              isAdministrasiTourModalStep
                ? 'items-start pt-[142px] bg-transparent'
                : 'items-center bg-slate-900/50 backdrop-blur-sm'
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-modal-title"
            onClick={() => setSelectedReceipt(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] rounded-3xl bg-white dark:bg-slate-900 p-4 shadow-2xl border border-slate-100 dark:border-slate-800 animate-sheet-up space-y-3"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300">
                    <Receipt className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3
                      id="receipt-modal-title"
                      className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      Kuitansi Pembayaran
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap leading-tight mt-0.5">
                      {schoolName} &bull; {className}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReceipt(null)}
                  aria-label="Tutup kuitansi"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Kotak Rincian Kompak */}
              <div className="rounded-2xl border border-teal-100/80 bg-teal-50/40 p-3 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">No. Kuitansi</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                    {selectedReceipt.receiptNumber || '-'}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Nama Siswa</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[170px]">
                    {student.fullName}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Bulan / Tagihan</span>
                  <span className="font-semibold text-right text-slate-900 dark:text-slate-100 truncate max-w-[170px]">
                    {selectedReceipt.title}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Tanggal Bayar</span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {selectedReceipt.paidDate || '-'}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Metode</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedReceipt.paymentMethod || '-'}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Status</span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300">
                    <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>Lunas</span>
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 border-t border-teal-200/60 pt-2 dark:border-slate-700">
                  <span className="font-bold text-slate-700 dark:text-slate-200">Total Dibayar</span>
                  <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatRupiah(selectedReceipt.amount)}
                  </span>
                </div>
              </div>

              {/* 2 Tombol Aksi */}
              <div className="grid grid-cols-2 gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={() => setSelectedReceipt(null)}
                  className="py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintReceipt(selectedReceipt)}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm hover:opacity-95 active:scale-[0.99] transition-all"
                >
                  <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">Cetak PDF</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal Rincian Tagihan & Cara Pembayaran (Info Bayar) */}
      {selectedPendingBill &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-[100] flex justify-center p-4 not-italic ${
              isAdministrasiTourModalStep
                ? 'items-start pt-[142px] bg-transparent'
                : 'items-center bg-slate-900/50 backdrop-blur-sm'
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="bill-modal-title"
            onClick={() => setSelectedPendingBill(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] rounded-3xl bg-white dark:bg-slate-900 p-4 shadow-2xl border border-slate-100 dark:border-slate-800 animate-sheet-up space-y-3 not-italic"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300">
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3
                      id="bill-modal-title"
                      className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      Rincian Tagihan &amp; Cara Bayar
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
                      {schoolName} &bull; {className}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPendingBill(null)}
                  aria-label="Tutup rincian tagihan"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Kotak Rincian Tagihan */}
              <div className="rounded-2xl border border-amber-100/90 bg-amber-50/45 p-3 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Nama Siswa</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[170px]">
                    {student.fullName}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Periode</span>
                  <span className="font-semibold text-teal-700 dark:text-teal-300">
                    {selectedPendingBill.periodLabel}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Tagihan</span>
                  <span className="font-semibold text-right text-slate-900 dark:text-slate-100 truncate max-w-[175px]">
                    {selectedPendingBill.title}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Jatuh Tempo</span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {selectedPendingBill.dueDate}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 border-t border-amber-200/60 pt-2 dark:border-slate-700">
                  <span className="font-bold text-slate-700 dark:text-slate-200">Total Tagihan</span>
                  <span className="text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400">
                    {formatRupiah(selectedPendingBill.amount)}
                  </span>
                </div>
              </div>

              {/* Kotak Cara Pembayaran */}
              <div className="rounded-2xl border border-sky-100/90 bg-sky-50/55 p-3 space-y-1.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
                <p className="font-bold text-slate-800 dark:text-slate-100">
                  Cara Pembayaran
                </p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Transfer melalui Virtual Account BSI{' '}
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    8801 0023 4567
                  </span>{' '}
                  atau bayar langsung di Tata Usaha sekolah (Senin–Jumat, 07.30–13.00 WIB).
                </p>
              </div>

              {/* 2 Tombol Aksi */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedPendingBill(null)}
                  className="py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard?.writeText) {
                      void navigator.clipboard
                        .writeText('880100234567')
                        .then(() => onNotice('✓ Nomor Virtual Account disalin'))
                        .catch(() => onNotice('No. VA BSI: 880100234567'));
                    } else {
                      onNotice('No. VA BSI: 880100234567');
                    }
                  }}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm hover:opacity-95 active:scale-[0.99] transition-all"
                >
                  <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">Salin No. VA</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
