import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Clock, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  ACTIVITY_ASPECT_OPTIONS,
  getAspectBadgeStyle,
} from '../data/students';
import { ScheduleItem, SimulatedTimeOption } from '../types/journal';
import { formatTimeWibDisplay, parseTimeToMinutes } from '../utils/dateFormat';

interface ActivityViewProps {
  scheduleItems: ScheduleItem[];
  activeTimeString: string;
  simulatedTime: SimulatedTimeOption;
  onChangeSimulatedTime: (value: SimulatedTimeOption) => void;
  onSaveScheduleItem: (item: ScheduleItem, isNew: boolean) => void;
  onDeleteScheduleItem: (id: string) => void;
}

const TEST_TIME_PRESETS: { label: string; value: SimulatedTimeOption }[] = [
  { label: '08.15', value: '08:15' },
  { label: '09.30', value: '09:30' },
  { label: '10.15', value: '10:15' },
  { label: 'Jam Asli', value: null },
];

function getCurrentWibSecondsOfDay(date: Date = new Date()): number {
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60_000;
  const wib = new Date(utcMs + 7 * 60 * 60_000);
  return wib.getHours() * 3600 + wib.getMinutes() * 60 + wib.getSeconds();
}

export const ActivityView: React.FC<ActivityViewProps> = ({
  scheduleItems,
  activeTimeString,
  simulatedTime,
  onChangeSimulatedTime,
  onSaveScheduleItem,
  onDeleteScheduleItem,
}) => {
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [formStartTime, setFormStartTime] = useState('09:15');
  const [formEndTime, setFormEndTime] = useState('10:00');
  const [formTitle, setFormTitle] = useState('');
  const [formAspect, setFormAspect] = useState(ACTIVITY_ASPECT_OPTIONS[0]);
  const [formError, setFormError] = useState('');

  const [wibSecondsOfDay, setWibSecondsOfDay] = useState<number>(() =>
    getCurrentWibSecondsOfDay()
  );
  const [simElapsedSeconds, setSimElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    setSimElapsedSeconds(0);
    setWibSecondsOfDay(getCurrentWibSecondsOfDay());

    const intervalId = window.setInterval(() => {
      if (simulatedTime !== null) {
        setSimElapsedSeconds((prev) => prev + 1);
      } else {
        setWibSecondsOfDay(getCurrentWibSecondsOfDay());
      }
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [simulatedTime]);

  const activeSeconds =
    simulatedTime !== null
      ? parseTimeToMinutes(simulatedTime) * 60 + simElapsedSeconds
      : wibSecondsOfDay;

  const findTargetIndexForSeconds = useCallback(
    (seconds: number): number => {
      if (scheduleItems.length === 0) return 0;
      const liveIdx = scheduleItems.findIndex((item) => {
        const startSec = parseTimeToMinutes(item.startTime) * 60;
        const endSec = parseTimeToMinutes(item.endTime) * 60;
        return seconds >= startSec && seconds < endSec;
      });
      if (liveIdx !== -1) return liveIdx;

      const upcomingIdx = scheduleItems.findIndex((item) => {
        const startSec = parseTimeToMinutes(item.startTime) * 60;
        return seconds < startSec;
      });
      if (upcomingIdx !== -1) return upcomingIdx;

      return scheduleItems.length - 1;
    },
    [scheduleItems]
  );

  const carouselRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const hasMountedRef = useRef(false);
  const programmaticScrollTimerRef = useRef<number | null>(null);

  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(() =>
    findTargetIndexForSeconds(
      simulatedTime !== null
        ? parseTimeToMinutes(simulatedTime) * 60
        : getCurrentWibSecondsOfDay()
    )
  );

  const totalSessions = scheduleItems.length;
  const safeActiveIndex = useMemo(
    () =>
      totalSessions === 0
        ? 0
        : Math.min(Math.max(0, activeSlideIndex), totalSessions - 1),
    [activeSlideIndex, totalSessions]
  );

  const scrollToIndex = useCallback(
    (index: number, behavior: ScrollBehavior = 'smooth') => {
      const clamped = Math.min(
        Math.max(0, index),
        Math.max(0, scheduleItems.length - 1)
      );
      setActiveSlideIndex(clamped);

      const targetCard = cardRefs.current[clamped];
      if (!targetCard) return;

      if (programmaticScrollTimerRef.current !== null) {
        window.clearTimeout(programmaticScrollTimerRef.current);
      }
      programmaticScrollTimerRef.current = window.setTimeout(() => {
        programmaticScrollTimerRef.current = null;
      }, behavior === 'smooth' ? 450 : 80);

      targetCard.scrollIntoView({
        behavior,
        inline: 'center',
        block: 'nearest',
      });
    },
    [scheduleItems.length]
  );

  useEffect(() => {
    const baseSeconds =
      simulatedTime !== null
        ? parseTimeToMinutes(simulatedTime) * 60
        : getCurrentWibSecondsOfDay();
    const targetIdx = findTargetIndexForSeconds(baseSeconds);

    const frameId = window.requestAnimationFrame(() => {
      scrollToIndex(targetIdx, hasMountedRef.current ? 'smooth' : 'auto');
      hasMountedRef.current = true;
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [simulatedTime, findTargetIndexForSeconds, scrollToIndex]);

  useEffect(() => {
    return () => {
      if (programmaticScrollTimerRef.current !== null) {
        window.clearTimeout(programmaticScrollTimerRef.current);
      }
    };
  }, []);

  const handleCarouselScroll = useCallback(() => {
    if (programmaticScrollTimerRef.current !== null) return;
    const container = carouselRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const containerCenter = containerRect.left + containerRect.width / 2;

    let closestIdx = 0;
    let minDistance = Number.POSITIVE_INFINITY;

    cardRefs.current.forEach((el, idx) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const distance = Math.abs(cardCenter - containerCenter);
      if (distance < minDistance) {
        minDistance = distance;
        closestIdx = idx;
      }
    });

    setActiveSlideIndex((prev) => (prev === closestIdx ? prev : closestIdx));
  }, []);

  useEffect(() => {
    if (!editingItem && !isCreating) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingItem(null);
        setIsCreating(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [editingItem, isCreating]);

  const openCreateModal = () => {
    const lastItem = scheduleItems[scheduleItems.length - 1];
    setFormStartTime(lastItem ? lastItem.endTime : '07:30');
    setFormEndTime(lastItem ? '11:30' : '08:00');
    setFormTitle('');
    setFormAspect(ACTIVITY_ASPECT_OPTIONS[1]);
    setFormError('');
    setEditingItem(null);
    setIsCreating(true);
  };

  const openEditModal = (item: ScheduleItem) => {
    setFormStartTime(item.startTime);
    setFormEndTime(item.endTime);
    setFormTitle(item.title);
    setFormAspect(item.aspect);
    setFormError('');
    setIsCreating(false);
    setEditingItem(item);
  };

  const closeModal = () => {
    setEditingItem(null);
    setIsCreating(false);
    setFormError('');
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = formTitle.trim();
    if (!trimmedTitle) {
      setFormError('Nama kegiatan tidak boleh kosong.');
      return;
    }
    const startMin = parseTimeToMinutes(formStartTime);
    const endMin = parseTimeToMinutes(formEndTime);
    if (endMin <= startMin) {
      setFormError('Jam selesai harus lebih akhir dari jam mulai.');
      return;
    }

    const payload: ScheduleItem = {
      id: editingItem ? editingItem.id : `sch-${Date.now()}`,
      startTime: formStartTime,
      endTime: formEndTime,
      title: trimmedTitle,
      aspect: formAspect,
    };
    onSaveScheduleItem(payload, isCreating);
    closeModal();
  };

  const isModalOpen = isCreating || editingItem !== null;

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* Header Jadwal + Simulasi Jam Uji Coba */}
      <section
        data-tour="guru-activity-header"
        className="rounded-3xl border border-white/80 bg-gradient-to-br from-sky-500/10 via-purple-400/10 to-rose-500/10 p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800/80 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 leading-tight dark:text-slate-100">
                Jadwal Kegiatan
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-200/80 bg-sky-50/90 px-2.5 py-0.5 text-xs font-bold text-sky-800 tabular-nums dark:border-sky-800/70 dark:bg-sky-950/70 dark:text-sky-200">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{formatTimeWibDisplay(activeTimeString)} WIB</span>
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Timeline pembelajaran harian yang otomatis mengikuti waktu WIB.
            </p>
          </div>

          <button
            type="button"
            data-tour="guru-activity-add-btn"
            onClick={openCreateModal}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-2xl border border-teal-600/50 bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-3 py-2 text-xs font-bold text-white shadow-sm shadow-purple-200/55 transition-all hover:opacity-95 active:translate-y-[1px] dark:border-teal-500/40 dark:shadow-none"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Tambah</span>
          </button>
        </div>

        {/* Jam Uji Coba Ringkas untuk Simulasi */}
        <div className="mt-3.5 border-t border-slate-200/60 pt-3 dark:border-slate-700/70">
          <div
            data-tour="guru-activity-sim-time"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl"
          >
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Jam Uji Coba (Simulasi):
            </span>
            <div
              role="group"
              aria-label="Simulasi Jam Uji Coba"
              className="flex flex-wrap items-center gap-1.5"
            >
              {TEST_TIME_PRESETS.map((preset) => {
                const isSelected = simulatedTime === preset.value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setSimElapsedSeconds(0);
                      onChangeSimulatedTime(preset.value);
                    }}
                    aria-pressed={isSelected}
                    className={`min-h-[34px] rounded-xl border px-2.5 py-1 text-xs font-bold tabular-nums transition-colors ${
                      isSelected
                        ? 'border-sky-600 bg-sky-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                        : 'border-slate-200/80 bg-white/85 text-slate-700 hover:bg-white dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Horizontal Snap Carousel Kegiatan Harian */}
      <section aria-label="Jadwal Kegiatan TK PAUD" className="pt-1 not-italic">
        <div
          ref={carouselRef}
          data-tour="guru-activity-carousel"
          onScroll={handleCarouselScroll}
          className="-mx-4 sm:mx-0 px-[7.5%] flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 no-scrollbar"
        >
          {scheduleItems.map((item, index) => {
            const startMin = parseTimeToMinutes(item.startTime);
            const endMin = parseTimeToMinutes(item.endTime);
            const startSec = startMin * 60;
            const endSec = endMin * 60;

            const isPast = activeSeconds >= endSec;
            const isLive = activeSeconds >= startSec && activeSeconds < endSec;
            const aspectStyle = getAspectBadgeStyle(item.aspect);

            const totalDurationSec = Math.max(1, endSec - startSec);
            const elapsedSec = Math.max(
              0,
              Math.min(totalDurationSec, activeSeconds - startSec)
            );
            const remainingSec = Math.max(0, endSec - activeSeconds);
            const remMinutes = Math.floor(remainingSec / 60);
            const remSeconds = remainingSec % 60;
            const formattedCountdown = `${String(remMinutes).padStart(
              2,
              '0'
            )}:${String(remSeconds).padStart(2, '0')}`;
            const progressPercent = Math.min(
              100,
              Math.max(2, (elapsedSec / totalDurationSec) * 100)
            );

            return (
              <article
                key={item.id}
                data-tour={index === safeActiveIndex ? 'guru-activity-active-card' : undefined}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                className={`relative min-w-[85%] max-w-[85%] snap-center shrink-0 flex flex-col justify-between overflow-hidden rounded-3xl p-4 sm:p-5 transition-all duration-300 ${
                  isLive
                    ? 'bg-gradient-to-br from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white border border-white/25 shadow-lg shadow-purple-500/20 dark:from-slate-800 dark:via-purple-950/75 dark:to-rose-950/65 dark:border-teal-400/25 dark:shadow-none'
                    : 'bg-white/95 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shadow-sm dark:shadow-none'
                }`}
              >
                {isLive && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-white/15 blur-xl"
                  />
                )}

                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {/* Baris Jam & Status Badge */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs sm:text-sm font-bold tabular-nums ${
                          isLive
                            ? 'text-white/95'
                            : isPast
                              ? 'text-slate-500 dark:text-slate-400'
                              : 'text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {formatTimeWibDisplay(item.startTime)}&ndash;
                        {formatTimeWibDisplay(item.endTime)} WIB
                      </span>

                      {isLive ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 shadow-sm">
                          <span className="relative flex h-2 w-2 shrink-0 items-center justify-center">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                          </span>
                          <span className="tabular-nums">
                            Live • {formattedCountdown}
                          </span>
                        </span>
                      ) : isPast ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-teal-200/70 bg-teal-50/90 px-2 py-0.5 text-[11px] font-semibold text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/70 dark:text-teal-300">
                          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Selesai</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-sky-200/80 bg-sky-50/90 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/70 dark:text-sky-300">
                          Berikutnya
                        </span>
                      )}
                    </div>

                    {/* Nama Kegiatan */}
                    <h3
                      className={`mt-2 text-base sm:text-lg font-bold leading-snug ${
                        isLive
                          ? 'text-white'
                          : isPast
                            ? 'text-slate-700 dark:text-slate-200'
                            : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.title}
                    </h3>
                  </div>

                  {/* Tombol Edit Pensil */}
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    aria-label={`Ubah jadwal ${item.title}`}
                    title={`Ubah jadwal ${item.title}`}
                    className={`flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border transition-colors active:scale-[0.96] ${
                      isLive
                        ? 'border-white/30 bg-white/20 text-white backdrop-blur-sm hover:bg-white/30'
                        : 'border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                    }`}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Bagian Bawah: Badge Aspek & Live Progress Bar */}
                <div className="relative z-10 mt-3.5 space-y-3">
                  <div>
                    <span
                      className={`inline-flex items-center rounded-xl px-2.5 py-1 text-xs font-semibold ${
                        isLive
                          ? 'border border-white/30 bg-white/20 text-white backdrop-blur-sm'
                          : isPast
                            ? 'border border-slate-200/70 bg-slate-50/90 text-slate-500 dark:border-slate-700/70 dark:bg-slate-900/60 dark:text-slate-400'
                            : aspectStyle.pill
                      }`}
                    >
                      Aspek: {item.aspect}
                    </span>
                  </div>

                  {isLive && (
                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-white/25"
                      role="progressbar"
                      aria-valuenow={Math.round(progressPercent)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progres kegiatan ${item.title}`}
                    >
                      <div
                        className="h-full rounded-full bg-white transition-all duration-1000 ease-linear"
                        style={{ width: `${progressPercent.toFixed(2)}%` }}
                      />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Indikator Progress & Petunjuk Navigasi */}
        {totalSessions > 0 && (
          <div
            data-tour="guru-activity-dots"
            className="mt-3 flex flex-col items-center gap-2 rounded-2xl px-3 py-1.5"
          >
            <div
              role="group"
              aria-label="Indikator progres sesi kegiatan"
              className="flex items-center justify-center gap-1.5"
            >
              {scheduleItems.map((item, index) => {
                const isViewed = index === safeActiveIndex;
                const isItemPast =
                  activeSeconds >= parseTimeToMinutes(item.endTime) * 60;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToIndex(index, 'smooth')}
                    aria-label={`Lihat sesi ${index + 1}: ${item.title}`}
                    aria-current={isViewed ? 'true' : undefined}
                    className="group flex items-center justify-center py-1 focus:outline-none"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all duration-300 ${
                        isViewed
                          ? 'w-6 bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E]'
                          : isItemPast
                            ? 'w-2 bg-emerald-500 group-hover:bg-emerald-600'
                            : 'w-2 bg-slate-300 dark:bg-slate-600 group-hover:bg-slate-400 dark:group-hover:bg-slate-500'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 text-center tabular-nums">
              Geser kiri atau kanan untuk melihat semua sesi ({safeActiveIndex + 1}/{totalSessions})
            </p>
          </div>
        )}
      </section>

      {/* Modal Tambah / Ubah Jadwal */}
      {isModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 pt-16 pb-20 px-4 backdrop-blur-sm dark:bg-slate-950/75 not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div className="animate-card-enter relative z-[110] w-full max-w-md max-h-[calc(100dvh-144px)] overflow-y-auto rounded-3xl border border-white/80 bg-white/95 p-5 sm:p-6 backdrop-blur-xl shadow-2xl dark:border-slate-700/80 dark:bg-slate-900/95 not-italic">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-700/80">
                <h3
                  id="schedule-modal-title"
                  className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  {isCreating ? 'Tambah Jadwal Kegiatan' : 'Ubah Jadwal Kegiatan'}
                </h3>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Tutup modal jadwal"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100/90 text-slate-600 transition-colors hover:bg-slate-200/90 active:scale-[0.95] dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <form onSubmit={handleSubmitForm} className="mt-4 space-y-4">
                {/* Jam Mulai & Jam Selesai */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="sch-start-time"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      Jam Mulai (WIB)
                    </label>
                    <input
                      id="sch-start-time"
                      type="time"
                      value={formStartTime}
                      onChange={(e) => setFormStartTime(e.target.value)}
                      required
                      className="mt-1.5 min-h-[44px] w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-900 tabular-nums focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sch-end-time"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      Jam Selesai (WIB)
                    </label>
                    <input
                      id="sch-end-time"
                      type="time"
                      value={formEndTime}
                      onChange={(e) => setFormEndTime(e.target.value)}
                      required
                      className="mt-1.5 min-h-[44px] w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-900 tabular-nums focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>

                {/* Nama Kegiatan */}
                <div>
                  <label
                    htmlFor="sch-title"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Nama Kegiatan
                  </label>
                  <input
                    id="sch-title"
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Misal: Mewarnai & Menggunting Bentuk"
                    required
                    className="mt-1.5 min-h-[44px] w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>

                {/* Pilihan Aspek Perkembangan (Dropdown) */}
                <div>
                  <label
                    htmlFor="sch-aspect"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Aspek Perkembangan
                  </label>
                  <div className="relative mt-1.5">
                    <select
                      id="sch-aspect"
                      value={formAspect}
                      onChange={(e) => setFormAspect(e.target.value)}
                      className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 pl-4 pr-10 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 appearance-none cursor-pointer"
                    >
                      {ACTIVITY_ASPECT_OPTIONS.map((aspect) => (
                        <option key={aspect} value={aspect}>
                          {aspect}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {formError}
                  </p>
                )}

                {/* Footer Actions */}
                <div className="grid grid-cols-2 gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="min-h-[44px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] w-full rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-purple-500/20 transition-all hover:opacity-95 active:scale-[0.98] dark:shadow-none"
                  >
                    Simpan
                  </button>
                </div>

                {editingItem && scheduleItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteScheduleItem(editingItem.id);
                      closeModal();
                    }}
                    className="mt-2 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 active:scale-[0.98] dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus Jadwal Ini</span>
                  </button>
                )}
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
