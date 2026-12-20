import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileText,
  Pause,
  Play,
  UserX,
  Volume2,
  X,
} from 'lucide-react';
import { getAbsentReasonMeta, getAspectBadgeStyle } from '../data/students';
import {
  StudentRecord,
  SubmittedReport,
} from '../types/journal';
import { formatDurationSeconds } from '../utils/dateFormat';
import { generatePoliteParentNote } from '../utils/politeNoteGenerator';
import { MonthlyAttendanceChart } from './MonthlyAttendanceChart';
import { StudentAvatar } from './StudentAvatar';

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

type RecapPeriod = 'today' | 'week' | 'month';
type RekapSubTab = 'rekap' | 'riwayat';

interface MiniAudioPlayerProps {
  audioUrl: string;
  duration: number;
  isSimulated?: boolean;
}

const MiniAudioPlayer: React.FC<MiniAudioPlayerProps> = ({
  audioUrl,
  duration,
  isSimulated = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const simTimerRef = useRef<number | null>(null);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (simTimerRef.current !== null) {
      window.clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    setIsPlaying(false);
    setProgress(0);
  };

  useEffect(() => {
    return () => stopPlayback();
  }, [audioUrl]);

  const togglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    const safeDuration = Math.max(1, duration || 8);

    if (isSimulated || audioUrl.startsWith('simulated://')) {
      setIsPlaying(true);
      setProgress(0);
      const totalMs = safeDuration * 1000;
      const startedAt = Date.now();
      simTimerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const pct = Math.min(100, (elapsed / totalMs) * 100);
        setProgress(pct);
        if (elapsed >= totalMs) {
          stopPlayback();
        }
      }, 80);
      return;
    }

    if (!audioRef.current || audioRef.current.src !== audioUrl) {
      audioRef.current = new Audio(audioUrl);
    }
    const audio = audioRef.current;
    audio.onended = () => stopPlayback();
    audio.ontimeupdate = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
      }
    };
    void audio.play().then(() => setIsPlaying(true)).catch(() => stopPlayback());
  };

  return (
    <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-sky-200/80 bg-sky-50/80 p-2 dark:border-sky-800/70 dark:bg-sky-950/60">
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Jeda catatan suara' : 'Putar catatan suara'}
        className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full bg-sky-600 text-white transition-colors hover:bg-sky-700 active:scale-[0.97] dark:bg-teal-600 dark:hover:bg-teal-500"
      >
        {isPlaying ? (
          <Pause className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
        ) : (
          <Play className="h-3.5 w-3.5 fill-white ml-0.5" aria-hidden="true" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200">
          <span className="inline-flex items-center gap-1">
            <Volume2 className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span>{isPlaying ? 'Memutar...' : 'Catatan Suara Guru'}</span>
          </span>
          <span className="tabular-nums text-slate-500 dark:text-slate-400">
            {formatDurationSeconds(duration || 8)}
          </span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-sky-200 dark:bg-sky-900">
          <div
            className="h-full rounded-full bg-sky-600 transition-all duration-100 dark:bg-teal-400"
            style={{ width: `${isPlaying ? progress : 100}%` }}
          />
        </div>
      </div>
    </div>
  );
};

interface RecapViewProps {
  reports: SubmittedReport[];
  todayDate: string;
  schoolName?: string;
  className?: string;
  academicYear?: string;
  teacherName?: string;
  subTab?: RekapSubTab;
  onSubTabChange?: (subTab: RekapSubTab) => void;
  chartGranularity?: 'daily' | 'weekly';
  onChartGranularityChange?: (granularity: 'daily' | 'weekly') => void;
  tourResetCount?: number;
}

export const RecapView: React.FC<RecapViewProps> = ({
  reports,
  todayDate,
  schoolName,
  className,
  academicYear,
  teacherName,
  subTab: controlledSubTab,
  onSubTabChange,
  chartGranularity,
  onChartGranularityChange,
  tourResetCount = 0,
}) => {
  const initialMonth = Math.max(0, Math.min(11, parseInt(todayDate.slice(3, 5), 10) - 1));
  const initialYear = parseInt(todayDate.slice(6, 10), 10) || new Date().getFullYear();

  const [internalSubTab, setInternalSubTab] = useState<RekapSubTab>('rekap');
  const rekapSubTab = controlledSubTab ?? internalSubTab;
  const setRekapSubTab = (next: RekapSubTab) => {
    setInternalSubTab(next);
    onSubTabChange?.(next);
  };
  const [period, setPeriod] = useState<RecapPeriod>('week');
  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [selectedReport, setSelectedReport] = useState<SubmittedReport | null>(null);

  useEffect(() => {
    if (tourResetCount > 0) {
      setSelectedMonth(initialMonth);
      setSelectedYear(initialYear);
      setSelectedReport(null);
    }
  }, [tourResetCount, initialMonth, initialYear]);

  const selectedPeriodLabel = `${INDONESIAN_MONTHS[selectedMonth]} ${selectedYear}`;

  const yearOptions = useMemo(() => {
    return Array.from(
      new Set([2025, 2026, 2027, 2028, 2029, 2030, initialYear])
    ).sort((a, b) => a - b);
  }, [initialYear]);

  useEffect(() => {
    if (!selectedReport) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedReport(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedReport]);

  const filteredReports = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sixDaysAgo = todayStart - 6 * 24 * 60 * 60 * 1000;
    const targetMonthYear = `${String(selectedMonth + 1).padStart(2, '0')}/${selectedYear}`;

    return reports.filter((rep) => {
      if (period === 'today') {
        return rep.date === todayDate;
      }
      if (period === 'week') {
        return rep.timestampMs >= sixDaysAgo;
      }
      return rep.date.endsWith(targetMonthYear);
    });
  }, [reports, period, todayDate, selectedMonth, selectedYear]);

  const monthlyHistoryReports = useMemo(() => {
    const targetMonthYear = `${String(selectedMonth + 1).padStart(2, '0')}/${selectedYear}`;
    return reports
      .filter((rep) => rep.date.endsWith(targetMonthYear))
      .slice()
      .sort((a, b) => b.timestampMs - a.timestampMs);
  }, [reports, selectedMonth, selectedYear]);

  const totals = useMemo(() => {
    return filteredReports.reduce(
      (acc, rep) => ({
        good: acc.good + rep.goodCount,
        note: acc.note + rep.noteCount,
        absent: acc.absent + rep.absentCount,
      }),
      { good: 0, note: 0, absent: 0 }
    );
  }, [filteredReports]);

  const specialStudentsInSelectedReport: StudentRecord[] = useMemo(() => {
    if (!selectedReport) return [];
    return selectedReport.students.filter((s) => s.status !== 'good');
  }, [selectedReport]);

  return (
    <div className="pb-24 not-italic">
      {/* Sub-Tab Navigasi Atas (Segmented Control) */}
      <div
        role="tablist"
        aria-label="Sub-tab Rekap dan Riwayat"
        data-tour="guru-rekap-tabs"
        className="print:hidden grid grid-cols-2 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 border border-teal-100/60 dark:border-slate-700/60 mb-4"
      >
        <button
          type="button"
          role="tab"
          aria-selected={rekapSubTab === 'rekap'}
          onClick={() => setRekapSubTab('rekap')}
          className={
            rekapSubTab === 'rekap'
              ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-purple-200 font-semibold shadow-sm rounded-xl py-2 text-sm transition-all duration-200'
              : 'text-slate-500 dark:text-slate-400 font-medium rounded-xl py-2 text-sm hover:text-slate-700 dark:hover:text-slate-200 transition-all duration-200'
          }
        >
          Rekap
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={rekapSubTab === 'riwayat'}
          onClick={() => setRekapSubTab('riwayat')}
          className={
            rekapSubTab === 'riwayat'
              ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-purple-200 font-semibold shadow-sm rounded-xl py-2 text-sm transition-all duration-200'
              : 'text-slate-500 dark:text-slate-400 font-medium rounded-xl py-2 text-sm hover:text-slate-700 dark:hover:text-slate-200 transition-all duration-200'
          }
        >
          Riwayat
        </button>
      </div>

      {rekapSubTab === 'rekap' ? (
        <div key="rekap" className="animate-tab-enter space-y-4">
          {/* Wrapper Sorotan Langkah 2: Filter Bulan/Tahun + Periode + 3 Kartu Statistik */}
          <div data-tour="guru-rekap-period-summary" className="space-y-4 rounded-3xl">
            {/* 1. Filter Bulan & Tahun + Filter Periode */}
            <section className="print:hidden rounded-3xl border border-white/80 bg-gradient-to-br from-sky-500/10 via-purple-400/10 to-rose-500/10 p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800/80 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45">
            <div className="grid grid-cols-2 gap-2.5">
          <div className="relative flex items-center">
            <select
              aria-label="Pilih Bulan"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(Number(e.target.value));
                setPeriod('month');
              }}
              className="min-h-[44px] w-full cursor-pointer appearance-none rounded-xl border border-slate-200/80 bg-white/80 pl-3.5 pr-9 text-sm font-bold text-slate-900 backdrop-blur-sm transition-colors hover:bg-white focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus:border-teal-400"
            >
              {INDONESIAN_MONTHS.map((monthName, idx) => (
                <option key={monthName} value={idx}>
                  {monthName}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 z-10 h-4 w-4 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
          </div>

          <div className="relative flex items-center">
            <select
              aria-label="Pilih Tahun"
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(Number(e.target.value));
                setPeriod('month');
              }}
              className="min-h-[44px] w-full cursor-pointer appearance-none rounded-xl border border-slate-200/80 bg-white/80 pl-3.5 pr-9 text-sm font-bold text-slate-900 tabular-nums backdrop-blur-sm transition-colors hover:bg-white focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus:border-teal-400"
            >
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 z-10 h-4 w-4 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* 3. Filter Periode (Segmented Pills) */}
        <div
          role="group"
          aria-label="Filter Periode Rekap"
          className="mt-3 grid grid-cols-3 gap-1 rounded-2xl border border-slate-200/70 bg-white/70 p-1 dark:border-slate-700/70 dark:bg-slate-800/80"
        >
          {(
            [
              { id: 'today', label: 'Hari Ini' },
              { id: 'week', label: 'Minggu Ini' },
              { id: 'month', label: 'Per Bulan' },
            ] as const
          ).map((item) => {
            const isActive = period === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                aria-pressed={isActive}
                className={`min-h-[40px] rounded-xl px-2 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Kartu Ringkasan Angka (Horizontal 3 Kolom Seragam) */}
      <section
        aria-label="Ringkasan Akumulasi Periode"
        data-tour="guru-rekap-summary"
        className="print:hidden grid grid-cols-3 items-stretch gap-2.5"
      >
        <div className="flex min-h-[92px] flex-col justify-between rounded-3xl border border-emerald-200/70 bg-emerald-50/85 p-3.5 backdrop-blur-md shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
          <p className="text-[11px] sm:text-xs font-semibold text-emerald-800 leading-snug dark:text-emerald-300">
            Hadir / Baik
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {totals.good}
          </p>
        </div>

        <div className="flex min-h-[92px] flex-col justify-between rounded-3xl border border-amber-300/80 bg-amber-50/85 p-3.5 backdrop-blur-md shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:border-amber-800/60 dark:bg-amber-950/45 dark:shadow-none">
          <p className="text-[11px] sm:text-xs font-semibold text-amber-900 leading-snug dark:text-amber-300">
            Catatan Khusus
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {totals.note}
          </p>
        </div>

        <div className="flex min-h-[92px] flex-col justify-between rounded-3xl border border-rose-200/70 bg-rose-50/85 p-3.5 backdrop-blur-md shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:border-rose-800/60 dark:bg-rose-950/45 dark:shadow-none">
          <p className="text-[11px] sm:text-xs font-semibold text-rose-800 leading-snug dark:text-rose-300">
            Tidak Hadir
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {totals.absent}
          </p>
        </div>
      </section>
          </div>

          {/* 2. Widget Grafik Batang Rekapitulasi Kehadiran Bulanan */}
          <MonthlyAttendanceChart
            reports={reports}
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
            periodLabel={selectedPeriodLabel}
            schoolName={schoolName}
            className={className}
            academicYear={academicYear}
            teacherName={teacherName}
            granularity={chartGranularity}
            onGranularityChange={onChartGranularityChange}
            onSelectReport={(report) => setSelectedReport(report)}
          />
        </div>
      ) : (
        <div key="riwayat" className="animate-tab-enter space-y-4">
          {/* Filter Bulan & Tahun untuk Riwayat */}
          <section className="rounded-3xl border border-white/80 bg-gradient-to-br from-sky-500/10 via-purple-400/10 to-rose-500/10 p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800/80 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="relative flex items-center">
                <select
                  aria-label="Pilih Bulan Riwayat"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="min-h-[44px] w-full cursor-pointer appearance-none rounded-xl border border-slate-200/80 bg-white/80 pl-3.5 pr-9 text-sm font-bold text-slate-900 backdrop-blur-sm transition-colors hover:bg-white focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus:border-teal-400"
                >
                  {INDONESIAN_MONTHS.map((monthName, idx) => (
                    <option key={monthName} value={idx}>
                      {monthName}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 z-10 h-4 w-4 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
              </div>

              <div className="relative flex items-center">
                <select
                  aria-label="Pilih Tahun Riwayat"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="min-h-[44px] w-full cursor-pointer appearance-none rounded-xl border border-slate-200/80 bg-white/80 pl-3.5 pr-9 text-sm font-bold text-slate-900 tabular-nums backdrop-blur-sm transition-colors hover:bg-white focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus:border-teal-400"
                >
                  {yearOptions.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 z-10 h-4 w-4 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
              </div>
            </div>
          </section>

          {/* Daftar Riwayat Laporan Harian */}
          <section aria-label="Riwayat Laporan Terkirim" className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
                Riwayat Laporan Harian
              </h3>
              <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
                {selectedPeriodLabel} · {monthlyHistoryReports.length} Laporan
              </span>
            </div>

            {monthlyHistoryReports.length === 0 ? (
              <div className="rounded-2xl border border-white/75 bg-white/75 p-6 text-center backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Belum ada laporan terkirim pada bulan {selectedPeriodLabel}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Ketuk tombol &ldquo;Kirim Massal Laporan&rdquo; di halaman Beranda untuk mencatat laporan hari ini.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {monthlyHistoryReports.map((report) => {
                  const isToday = report.date === todayDate;
                  return (
                    <button
                      key={report.id}
                      type="button"
                      onClick={() => setSelectedReport(report)}
                      className="group flex flex-col gap-2 w-full cursor-pointer rounded-2xl border border-white/75 bg-white/75 py-3.5 px-3.5 text-left backdrop-blur-md transition-all active:scale-[0.98] hover:bg-white/90 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900/85 dark:hover:bg-slate-800/90 dark:shadow-none"
                    >
                      {/* Baris 1 (Atas - Split Kiri & Kanan) */}
                      <div className="flex items-center justify-between gap-2 w-full">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm sm:text-[15px] font-bold text-slate-900 tabular-nums dark:text-slate-100">
                              {report.date}
                            </span>
                            {isToday && (
                              <span className="text-xs font-semibold text-sky-700 dark:text-teal-300">
                                (Hari Ini)
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
                            {report.goodCount} Baik • {report.noteCount} Catatan •{' '}
                            {report.absentCount} Tidak Hadir
                          </p>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/90 px-2.5 py-1 text-xs font-semibold text-emerald-800 whitespace-nowrap dark:bg-emerald-950/80 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Terkirim</span>
                          </span>
                          <ChevronRight
                            className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 dark:text-slate-500"
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      {/* Baris 2 (Tengah - Lebar Penuh 100%) */}
                      {report.activityTitle && (
                        <div className="w-full">
                          <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {report.activityTitle}
                          </p>
                        </div>
                      )}

                      {/* Baris 3 (Bawah - Lebar Penuh 100%, Horizontal Scroll) */}
                      {report.aspects.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap w-full pb-0.5">
                          {report.aspects.map((aspect) => {
                            const badge = getAspectBadgeStyle(aspect);
                            return (
                              <span
                                key={aspect}
                                className={`shrink-0 inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-semibold ${badge.pill}`}
                              >
                                {aspect}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Modal Detail Laporan Tanggal (Portal ke document.body agar tidak terhalang Header / Bottom Nav) */}
      {selectedReport &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm pt-16 pb-20 px-3 dark:bg-slate-950/75 not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="recap-sheet-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedReport(null);
            }}
          >
            <div className="animate-card-enter relative z-[110] flex w-full max-w-lg max-h-[calc(100dvh-144px)] flex-col rounded-3xl border border-white/75 bg-white/95 p-4 backdrop-blur-xl shadow-2xl dark:border-slate-700/80 dark:bg-slate-900/95 not-italic">
              {/* Handle Tipis Atas */}
              <div
                className="mx-auto mb-2 h-1 w-10 shrink-0 rounded-full bg-slate-300/90 dark:bg-slate-700"
                aria-hidden="true"
              />

              {/* Header Modal Padat */}
              <div className="shrink-0 pb-3 mb-3 border-b border-slate-200/80 dark:border-slate-700/80">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <h3
                      id="recap-sheet-title"
                      className="text-base sm:text-lg font-bold leading-tight text-slate-900 tabular-nums dark:text-slate-100"
                    >
                      Laporan {selectedReport.date}
                      {selectedReport.date === todayDate ? ' (Hari Ini)' : ''}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
                      {selectedReport.goodCount} Baik • {selectedReport.noteCount} Catatan Khusus •{' '}
                      {selectedReport.absentCount} Tidak Hadir
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedReport(null)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100/90 text-slate-700 transition-colors hover:bg-slate-200/90 active:scale-[0.95] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    aria-label="Tutup detail laporan"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              {/* Area Isi Scrollable */}
              <div className="flex-1 min-h-0 space-y-2.5 overflow-y-auto pr-0.5 pb-4">
                {(selectedReport.activityTitle || selectedReport.aspects.length > 0) && (
                  <div className="rounded-2xl border border-sky-200/75 bg-sky-50/75 p-3 dark:border-sky-800/60 dark:bg-sky-950/40">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-sky-800 dark:text-sky-300">
                      Kegiatan / Aspek Hari Ini
                    </p>
                    {selectedReport.activityTitle && (
                      <p className="mt-1 text-sm font-bold leading-snug text-slate-900 dark:text-slate-100">
                        {selectedReport.activityTitle}
                      </p>
                    )}
                    {selectedReport.aspects.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {selectedReport.aspects.map((aspect) => {
                          const badge = getAspectBadgeStyle(aspect);
                          return (
                            <span
                              key={aspect}
                              className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-semibold ${badge.pill}`}
                            >
                              {aspect}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {specialStudentsInSelectedReport.length === 0 ? (
                  <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/80 p-4 text-center dark:border-emerald-800/60 dark:bg-emerald-950/40">
                    <CheckCircle2
                      className="mx-auto h-7 w-7 text-emerald-700 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                      Semua {selectedReport.goodCount} anak dalam kondisi Baik &amp; Ceria
                    </p>
                    <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-300/80">
                      Tidak ada catatan khusus maupun ketidakhadiran pada tanggal ini.
                    </p>
                  </div>
                ) : (
                  specialStudentsInSelectedReport.map((student) => {
                    const isAbsent = student.status === 'absent';
                    const absentMeta = getAbsentReasonMeta(student.absentReason);
                    const politeNote = generatePoliteParentNote(
                      student.name,
                      student.status,
                      student.tags,
                      student.customNote,
                      Boolean(student.audioUrl),
                      student.absentReason
                    );

                    return (
                      <div
                        key={student.id}
                        className={`rounded-2xl border p-3.5 ${
                          isAbsent
                            ? 'border-rose-200/80 bg-rose-50/75 dark:border-rose-800/60 dark:bg-rose-950/40'
                            : 'border-amber-300/80 bg-amber-50/75 dark:border-amber-800/60 dark:bg-amber-950/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <StudentAvatar
                              student={student}
                              sizeClass="h-8 w-8"
                              className={
                                isAbsent
                                  ? 'border-rose-200/80 bg-rose-50/80 dark:border-rose-700/60 dark:bg-rose-950/60'
                                  : ''
                              }
                            />
                            <p className="min-w-0 flex-1 text-sm font-bold leading-snug text-slate-900 dark:text-slate-100">
                              {student.fullName}
                            </p>
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                              isAbsent
                                ? absentMeta.badgeClass
                                : 'bg-amber-200/85 text-amber-950 dark:bg-amber-900/75 dark:text-amber-200'
                            }`}
                          >
                            {isAbsent ? (
                              <>
                                <UserX className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>Tidak Hadir · {absentMeta.label}</span>
                              </>
                            ) : (
                              <>
                                <FileText className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                <span>Catatan</span>
                              </>
                            )}
                          </span>
                        </div>

                        {!isAbsent && student.tags.length > 0 && (
                          <p className="mt-2 text-xs font-semibold text-amber-950 dark:text-amber-200">
                            {student.tags.join(' · ')}
                          </p>
                        )}

                        <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                          {politeNote}
                        </p>

                        {!isAbsent && student.audioUrl && (
                          <MiniAudioPlayer
                            audioUrl={student.audioUrl}
                            duration={student.audioDuration}
                            isSimulated={student.isSimulatedAudio}
                          />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
