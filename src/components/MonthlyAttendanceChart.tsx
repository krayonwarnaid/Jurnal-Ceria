import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BarChart3, ChevronRight, Printer } from 'lucide-react';
import { getAbsentReasonMeta } from '../data/students';
import { SubmittedReport } from '../types/journal';

type ChartGranularity = 'daily' | 'weekly';

interface ChartBarItem {
  key: string;
  shortLabel: string;
  fullLabel: string;
  printPeriodTitle: string;
  good: number;
  note: number;
  absent: number;
  total: number;
  attendancePct: number;
  report?: SubmittedReport;
  matchingReports: SubmittedReport[];
}

interface MonthlyAttendanceChartProps {
  reports: SubmittedReport[];
  selectedMonth: number; // 0-11
  selectedYear: number;
  periodLabel: string;
  schoolName?: string;
  className?: string;
  academicYear?: string;
  teacherName?: string;
  granularity?: ChartGranularity;
  onGranularityChange?: (granularity: ChartGranularity) => void;
  onSelectReport?: (report: SubmittedReport) => void;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agt',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const FULL_MONTHS = [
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

function formatDateLongId(dateStr: string): string {
  const parts = dateStr.split('/');
  if (parts.length !== 3) return dateStr;
  const day = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const year = parts[2];
  if (!Number.isFinite(day) || monthIdx < 0 || monthIdx > 11) return dateStr;
  return `${day} ${FULL_MONTHS[monthIdx]} ${year}`;
}

export const MonthlyAttendanceChart: React.FC<MonthlyAttendanceChartProps> = ({
  reports,
  selectedMonth,
  selectedYear,
  periodLabel,
  schoolName = 'TK. HARAPAN BUNDA',
  className = 'Kel. Bintang Kejora',
  academicYear = '2026/2027',
  teacherName = 'Ibu Sari',
  granularity: controlledGranularity,
  onGranularityChange,
  onSelectReport,
}) => {
  const [internalGranularity, setInternalGranularity] = useState<ChartGranularity>('daily');
  const granularity = controlledGranularity ?? internalGranularity;
  const setGranularity = (next: ChartGranularity) => {
    setInternalGranularity(next);
    onGranularityChange?.(next);
  };
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const monthReports = useMemo(() => {
    const targetMonthYear = `${String(selectedMonth + 1).padStart(2, '0')}/${selectedYear}`;
    return reports
      .filter((rep) => rep.date.endsWith(targetMonthYear))
      .slice()
      .sort((a, b) => a.timestampMs - b.timestampMs);
  }, [reports, selectedMonth, selectedYear]);

  const monthlyTotals = useMemo(() => {
    let good = 0;
    let note = 0;
    let absent = 0;
    for (const rep of monthReports) {
      good += rep.goodCount;
      note += rep.noteCount;
      absent += rep.absentCount;
    }
    const total = good + note + absent;
    const present = good + note;
    const attendanceRate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { good, note, absent, total, present, attendanceRate };
  }, [monthReports]);

  const barItems: ChartBarItem[] = useMemo(() => {
    if (monthReports.length === 0) return [];

    if (granularity === 'daily') {
      return monthReports.map((rep) => {
        const dayNum = rep.date.slice(0, 2);
        const total = rep.goodCount + rep.noteCount + rep.absentCount;
        const present = rep.goodCount + rep.noteCount;
        const attendancePct = total > 0 ? Math.round((present / total) * 100) : 0;
        return {
          key: rep.id,
          shortLabel: `${Number(dayNum)} ${SHORT_MONTHS[selectedMonth]}`,
          fullLabel: rep.date,
          printPeriodTitle: `Tanggal ${formatDateLongId(rep.date)}`,
          good: rep.goodCount,
          note: rep.noteCount,
          absent: rep.absentCount,
          total,
          attendancePct,
          report: rep,
          matchingReports: [rep],
        };
      });
    }

    // Weekly grouping (Minggu 1 - Minggu 5)
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const weekRanges = [
      { idx: 1, start: 1, end: 7 },
      { idx: 2, start: 8, end: 14 },
      { idx: 3, start: 15, end: 21 },
      { idx: 4, start: 22, end: 28 },
      ...(daysInMonth > 28 ? [{ idx: 5, start: 29, end: daysInMonth }] : []),
    ];

    return weekRanges.map((wk) => {
      const matching = monthReports.filter((rep) => {
        const day = parseInt(rep.date.slice(0, 2), 10);
        return day >= wk.start && day <= wk.end;
      });
      const good = matching.reduce((sum, r) => sum + r.goodCount, 0);
      const note = matching.reduce((sum, r) => sum + r.noteCount, 0);
      const absent = matching.reduce((sum, r) => sum + r.absentCount, 0);
      const total = good + note + absent;
      const present = good + note;
      const attendancePct = total > 0 ? Math.round((present / total) * 100) : 0;

      return {
        key: `week-${wk.idx}`,
        shortLabel: `Mgg ${wk.idx}`,
        fullLabel: `Minggu ${wk.idx} (${wk.start}–${wk.end} ${SHORT_MONTHS[selectedMonth]})`,
        printPeriodTitle: `Minggu ${wk.idx}: ${wk.start}–${wk.end} ${FULL_MONTHS[selectedMonth]} ${selectedYear}`,
        good,
        note,
        absent,
        total,
        attendancePct,
        matchingReports: matching,
      };
    });
  }, [monthReports, granularity, selectedMonth, selectedYear]);

  // Reset or select most recent populated bar when period or granularity changes
  useEffect(() => {
    const populated = barItems.filter((item) => item.total > 0);
    if (populated.length > 0) {
      setActiveKey(populated[populated.length - 1].key);
    } else {
      setActiveKey(null);
    }
  }, [barItems]);

  const activeItem = useMemo(
    () => barItems.find((item) => item.key === activeKey) ?? null,
    [barItems, activeKey]
  );

  const maxBarTotal = useMemo(() => {
    const maxVal = Math.max(1, ...barItems.map((b) => b.total));
    return maxVal;
  }, [barItems]);

  const studentSummaryRows = useMemo(() => {
    if (!activeItem || activeItem.matchingReports.length === 0) return [];
    const map = new Map<
      string,
      {
        id: string;
        fullName: string;
        good: number;
        note: number;
        absent: number;
        latestStatus: 'good' | 'note' | 'absent';
        notes: string[];
      }
    >();

    for (const rep of activeItem.matchingReports) {
      for (const s of rep.students) {
        const existing = map.get(s.id) ?? {
          id: s.id,
          fullName: s.fullName,
          good: 0,
          note: 0,
          absent: 0,
          latestStatus: s.status,
          notes: [],
        };
        if (s.status === 'good') {
          existing.good += 1;
        } else if (s.status === 'note') {
          existing.note += 1;
          const tagSummary =
            s.tags.length > 0 ? s.tags.join(', ') : s.customNote.trim();
          if (tagSummary) {
            existing.notes.push(
              activeItem.matchingReports.length > 1
                ? `${rep.date.slice(0, 5)}: ${tagSummary}`
                : tagSummary
            );
          }
        } else {
          existing.absent += 1;
          const reasonLabel = getAbsentReasonMeta(s.absentReason).label;
          existing.notes.push(
            activeItem.matchingReports.length > 1
              ? `${rep.date.slice(0, 5)}: Tidak hadir (${reasonLabel})`
              : `Tidak hadir (${reasonLabel})`
          );
        }
        existing.latestStatus = s.status;
        map.set(s.id, existing);
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.fullName.localeCompare(b.fullName, 'id')
    );
  }, [activeItem]);

  const printOpenTimerRef = useRef<number | null>(null);
  const printCleanupTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-attendance-report');
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('printing-attendance-report');
      if (printOpenTimerRef.current !== null) {
        window.clearTimeout(printOpenTimerRef.current);
      }
      if (printCleanupTimerRef.current !== null) {
        window.clearTimeout(printCleanupTimerRef.current);
      }
    };
  }, []);

  const handlePrintPdf = () => {
    if (!activeItem || typeof window === 'undefined') return;
    if (printOpenTimerRef.current !== null) {
      window.clearTimeout(printOpenTimerRef.current);
    }
    if (printCleanupTimerRef.current !== null) {
      window.clearTimeout(printCleanupTimerRef.current);
    }
    document.body.classList.add('printing-attendance-report');
    printOpenTimerRef.current = window.setTimeout(() => {
      window.print();
      printCleanupTimerRef.current = window.setTimeout(() => {
        document.body.classList.remove('printing-attendance-report');
      }, 500);
    }, 60);
  };

  const todayPrintLabel = useMemo(() => {
    const now = new Date();
    return `${now.getDate()} ${FULL_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  }, []);

  return (
    <section
      aria-label={`Grafik Kehadiran Bulanan ${periodLabel}`}
      data-tour="guru-rekap-chart"
      className="print:hidden rounded-3xl border border-white/80 bg-white/80 p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] space-y-3.5 not-italic dark:border-slate-800/80 dark:bg-slate-900/85 dark:shadow-none"
    >
      {/* Header Widget */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300">
            <BarChart3 className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 truncate dark:text-slate-100">
              Grafik Kehadiran Bulanan
            </h3>
            <p className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
              {periodLabel} · {monthReports.length} Hari Tercatat
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Kehadiran
          </p>
          <p className="text-lg font-bold leading-tight text-emerald-700 tabular-nums dark:text-emerald-400">
            {monthReports.length > 0 ? `${monthlyTotals.attendanceRate}%` : '—'}
          </p>
        </div>
      </div>

      {/* Mode Switch: Harian vs Mingguan & Grafik Batang */}
      {monthReports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-center dark:border-slate-700/70 dark:bg-slate-800/40">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Belum ada data kehadiran tercatat pada bulan {periodLabel}.
          </p>
        </div>
      ) : (
        <div className="not-italic">
          <div
            role="group"
            aria-label="Tampilan Grafik"
            className="w-full grid grid-cols-2 gap-1 p-1 rounded-2xl border border-slate-200/80 bg-slate-100/80 text-xs font-semibold dark:border-slate-700/80 dark:bg-slate-800/80"
          >
            <button
              type="button"
              onClick={() => setGranularity('daily')}
              aria-pressed={granularity === 'daily'}
              className={`min-h-[36px] w-full rounded-xl px-3 py-1.5 transition-colors whitespace-nowrap not-italic ${
                granularity === 'daily'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Per Tanggal
            </button>
            <button
              type="button"
              onClick={() => setGranularity('weekly')}
              aria-pressed={granularity === 'weekly'}
              className={`min-h-[36px] w-full rounded-xl px-3 py-1.5 transition-colors whitespace-nowrap not-italic ${
                granularity === 'weekly'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Per Minggu
            </button>
          </div>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-2.5 mb-2 whitespace-nowrap not-italic">
            Ketuk batang untuk detail
          </p>

          <div data-tour="guru-rekap-chart-daily" className="space-y-3.5 rounded-2xl">
            <div className="relative rounded-2xl border border-slate-100 bg-slate-50/70 px-3 pt-4 pb-3 dark:border-slate-800 dark:bg-slate-950/40">
            {/* Garis Referensi Horizontal */}
            <div className="relative h-36 flex items-end gap-2 sm:gap-3 overflow-x-auto no-scrollbar px-1">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-slate-200/80 dark:border-slate-800"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-slate-200/80 dark:border-slate-800"
              />

              {barItems.map((item) => {
                const isSelected = activeKey === item.key;
                const heightPct =
                  item.total > 0 ? Math.max(12, Math.round((item.total / maxBarTotal) * 100)) : 0;
                const goodPct = item.total > 0 ? (item.good / item.total) * 100 : 0;
                const notePct = item.total > 0 ? (item.note / item.total) * 100 : 0;
                const absentPct = item.total > 0 ? (item.absent / item.total) * 100 : 0;

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveKey(item.key)}
                    aria-pressed={isSelected}
                    aria-label={`${item.fullLabel}: ${item.good} hadir baik, ${item.note} catatan khusus, ${item.absent} tidak hadir`}
                    className={`group relative z-10 flex min-w-[44px] flex-1 flex-col items-center justify-end h-full focus:outline-none`}
                  >
                    {/* Angka Persentase Hadir di Atas Batang */}
                    <span
                      className={`mb-1 text-[10px] font-bold tabular-nums transition-colors ${
                        item.total === 0
                          ? 'text-slate-300 dark:text-slate-600'
                          : isSelected
                          ? 'text-teal-700 dark:text-teal-300'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.total > 0 ? `${item.attendancePct}%` : '—'}
                    </span>

                    {/* Batang Bertumpuk (Stacked Bar) */}
                    <div className="flex h-[104px] w-full max-w-[36px] items-end justify-center">
                      {item.total > 0 ? (
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={`flex w-full flex-col-reverse overflow-hidden rounded-t-xl transition-all duration-300 ${
                            isSelected
                              ? 'ring-2 ring-teal-500 ring-offset-2 ring-offset-slate-50 dark:ring-teal-400 dark:ring-offset-slate-900'
                              : 'opacity-85 group-hover:opacity-100'
                          }`}
                        >
                          {item.good > 0 && (
                            <div
                              style={{ height: `${goodPct}%` }}
                              className="w-full bg-emerald-500 dark:bg-emerald-400"
                            />
                          )}
                          {item.note > 0 && (
                            <div
                              style={{ height: `${notePct}%` }}
                              className="w-full bg-amber-400 dark:bg-amber-400"
                            />
                          )}
                          {item.absent > 0 && (
                            <div
                              style={{ height: `${absentPct}%` }}
                              className="w-full bg-rose-400 dark:bg-rose-500"
                            />
                          )}
                        </div>
                      ) : (
                        <div className="h-2 w-full rounded-full border border-dashed border-slate-200 dark:border-slate-700" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Label Sumbu X */}
            <div className="mt-1.5 flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar px-1">
              {barItems.map((item) => {
                const isSelected = activeKey === item.key;
                return (
                  <span
                    key={`${item.key}-label`}
                    className={`min-w-[44px] flex-1 truncate text-center text-[10px] sm:text-[11px] font-semibold tabular-nums ${
                      isSelected
                        ? 'text-slate-900 dark:text-slate-100'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.shortLabel}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Legenda Warna */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500 dark:bg-emerald-400" />
                <span>Hadir Baik</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                <span>Catatan</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-400 dark:bg-rose-500" />
                <span>Tidak Hadir</span>
              </span>
            </div>
            <span className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              Total Hadir: {monthlyTotals.present}/{monthlyTotals.total}
            </span>
          </div>

          {/* Strip Detail Batang Terpilih */}
          {activeItem && activeItem.total > 0 && (
            <div
              data-tour="guru-rekap-weekly-summary"
              className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/30 p-3.5 not-italic"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold leading-snug text-slate-900 tabular-nums dark:text-slate-100">
                  {activeItem.fullLabel} • {activeItem.attendancePct}% Hadir
                </p>
                <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-600 tabular-nums dark:text-slate-300">
                  {activeItem.good} Baik • {activeItem.note} Catatan • {activeItem.absent} Tidak Hadir
                </p>
                {granularity === 'daily' && activeItem.report && onSelectReport && (
                  <button
                    type="button"
                    onClick={() => onSelectReport(activeItem.report!)}
                    className="mt-1.5 inline-flex items-center gap-0.5 text-[11px] font-semibold text-teal-700 hover:text-teal-800 transition-colors dark:text-teal-300 dark:hover:text-teal-200"
                  >
                    <span>Lihat detail tanggal</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {granularity === 'weekly' && (
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="shrink-0 px-3 py-2 rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shadow-sm hover:opacity-95 active:scale-95 transition"
                >
                  <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Cetak PDF</span>
                </button>
              )}
            </div>
          )}
          </div>
        </div>
      )}

      {/* Template Dokumen Cetak Resmi A4 Portrait */}
      {activeItem &&
        activeItem.total > 0 &&
        createPortal(
          <div className="hidden print:block bg-white text-slate-900 p-8 w-full min-h-screen font-sans not-italic">
            {/* Kop Surat Sekolah */}
            <header className="flex items-center gap-4 pb-3 border-b-2 border-slate-900">
              <img
                src="/assets/aistudio/journal_17daf5e4.png"
                alt={`Logo ${schoolName}`}
                className="h-14 w-14 shrink-0 object-contain"
              />
              <div className="flex-1 text-center pr-14">
                <p className="text-xl font-bold uppercase tracking-wider text-slate-900 leading-tight">
                  {schoolName}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-slate-700">
                  Pendidikan Anak Usia Dini &amp; Taman Kanak-Kanak
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  Sistem Jurnal Harian &amp; Rekapitulasi Perkembangan Peserta Didik
                </p>
              </div>
            </header>
            <div className="mt-0.5 border-b border-slate-900" />

            {/* Judul Dokumen */}
            <div className="mt-5 text-center">
              <h1 className="text-base font-bold uppercase tracking-wide text-slate-900">
                LAPORAN REKAPITULASI KEHADIRAN SISWA
              </h1>
              <p className="mt-1 text-xs font-semibold text-slate-700">
                Periode: {activeItem.printPeriodTitle}
              </p>
            </div>

            {/* Metadata Periode & Kelas */}
            <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-1 text-xs text-slate-800 border border-slate-300 rounded-lg p-3 bg-slate-50/70">
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-slate-600">Kelompok / Kelas</span>
                <span className="font-bold text-slate-900">{className}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-slate-600">Tahun Ajaran</span>
                <span className="font-bold text-slate-900 tabular-nums">{academicYear}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-slate-600">Periode Laporan</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {activeItem.printPeriodTitle}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-slate-600">Hari Tercatat</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {activeItem.matchingReports.length} Hari
                </span>
              </div>
            </div>

            {/* Ringkasan Angka (5 Kotak) */}
            <div className="mt-4 grid grid-cols-5 gap-2 text-center">
              <div className="rounded-lg border border-slate-300 p-2.5 bg-white">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                  Total Hadir
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                  {activeItem.good + activeItem.note}
                </p>
              </div>
              <div className="rounded-lg border border-emerald-300 p-2.5 bg-emerald-50/70">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                  Baik
                </p>
                <p className="mt-1 text-lg font-bold text-emerald-900 tabular-nums">
                  {activeItem.good}
                </p>
              </div>
              <div className="rounded-lg border border-amber-300 p-2.5 bg-amber-50/70">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                  Catatan
                </p>
                <p className="mt-1 text-lg font-bold text-amber-900 tabular-nums">
                  {activeItem.note}
                </p>
              </div>
              <div className="rounded-lg border border-rose-300 p-2.5 bg-rose-50/70">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-rose-800">
                  Tidak Hadir
                </p>
                <p className="mt-1 text-lg font-bold text-rose-900 tabular-nums">
                  {activeItem.absent}
                </p>
              </div>
              <div className="rounded-lg border border-teal-300 p-2.5 bg-teal-50/70">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-teal-800">
                  Persentase
                </p>
                <p className="mt-1 text-lg font-bold text-teal-900 tabular-nums">
                  {activeItem.attendancePct}%
                </p>
              </div>
            </div>

            {/* Tabel Rincian Kehadiran Siswa */}
            <div className="mt-5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-800 mb-2">
                Rincian Kehadiran Siswa
              </h2>
              <table className="w-full border-collapse text-xs text-slate-900">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-400 px-2.5 py-2 text-center font-bold w-10">
                      No
                    </th>
                    <th className="border border-slate-400 px-2.5 py-2 text-left font-bold">
                      Nama Lengkap Siswa
                    </th>
                    {activeItem.matchingReports.length === 1 ? (
                      <>
                        <th className="border border-slate-400 px-2.5 py-2 text-center font-bold w-32">
                          Status Kehadiran
                        </th>
                        <th className="border border-slate-400 px-2.5 py-2 text-left font-bold">
                          Catatan / Keterangan
                        </th>
                      </>
                    ) : (
                      <>
                        <th className="border border-slate-400 px-2 py-2 text-center font-bold w-16">
                          Baik
                        </th>
                        <th className="border border-slate-400 px-2 py-2 text-center font-bold w-16">
                          Catatan
                        </th>
                        <th className="border border-slate-400 px-2 py-2 text-center font-bold w-20">
                          Tdk Hadir
                        </th>
                        <th className="border border-slate-400 px-2 py-2 text-center font-bold w-16">
                          % Hadir
                        </th>
                        <th className="border border-slate-400 px-2.5 py-2 text-left font-bold">
                          Keterangan
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {studentSummaryRows.map((row, idx) => {
                    const rowTotal = row.good + row.note + row.absent;
                    const rowPct =
                      rowTotal > 0
                        ? Math.round(((row.good + row.note) / rowTotal) * 100)
                        : 0;
                    const singleStatusLabel =
                      row.latestStatus === 'good'
                        ? 'Hadir Baik'
                        : row.latestStatus === 'note'
                          ? 'Hadir (Catatan)'
                          : 'Tidak Hadir';

                    return (
                      <tr
                        key={row.id}
                        className={`break-inside-avoid ${
                          idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                        }`}
                      >
                        <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                          {row.fullName}
                        </td>
                        {activeItem.matchingReports.length === 1 ? (
                          <>
                            <td className="border border-slate-300 px-2.5 py-1.5 text-center font-medium">
                              {singleStatusLabel}
                            </td>
                            <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                              {row.notes.length > 0 ? row.notes.join('; ') : '-'}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                              {row.good}
                            </td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                              {row.note}
                            </td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                              {row.absent}
                            </td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold tabular-nums">
                              {rowPct}%
                            </td>
                            <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                              {row.notes.length > 0 ? row.notes.join('; ') : '-'}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Ringkasan Harian dalam Periode (Khusus Mingguan) */}
            {activeItem.matchingReports.length > 1 && (
              <div className="mt-5 break-inside-avoid">
                <h2 className="text-xs font-bold uppercase tracking-wide text-slate-800 mb-2">
                  Rekap Harian pada Periode Ini
                </h2>
                <table className="w-full border-collapse text-xs text-slate-900">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-400 px-2.5 py-1.5 text-left font-bold w-28">
                        Tanggal
                      </th>
                      <th className="border border-slate-400 px-2.5 py-1.5 text-left font-bold">
                        Kegiatan Utama
                      </th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center font-bold w-16">
                        Baik
                      </th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center font-bold w-16">
                        Catatan
                      </th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center font-bold w-20">
                        Tdk Hadir
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeItem.matchingReports.map((rep) => (
                      <tr key={rep.id} className="break-inside-avoid">
                        <td className="border border-slate-300 px-2.5 py-1.5 tabular-nums font-semibold">
                          {rep.date}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                          {rep.activityTitle || '-'}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                          {rep.goodCount}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                          {rep.noteCount}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center tabular-nums">
                          {rep.absentCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Blok Tanda Tangan Wali Kelas (Kanan Bawah) */}
            <div className="mt-10 flex justify-end break-inside-avoid">
              <div className="w-60 text-center text-xs text-slate-900">
                <p>Dicetak pada {todayPrintLabel}</p>
                <p className="mt-1 font-semibold">Wali Kelas {className},</p>
                <div className="h-16" />
                <p className="font-bold underline underline-offset-4">{teacherName}</p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
