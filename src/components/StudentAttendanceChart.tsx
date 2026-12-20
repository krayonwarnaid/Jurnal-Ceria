import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { BarChart3, Check, X } from 'lucide-react';
import { getAbsentReasonMeta } from '../data/students';
import { StudentRecord, StudentStatus, SubmittedReport } from '../types/journal';

type ViewMode = 'week' | 'month';

interface DailyStudentEntry {
  key: string; // DD/MM/YYYY
  dayName: string;
  dateNum: number;
  status: StudentStatus;
  noteText: string;
  absentLabel?: string;
}

interface WeekBarDetail {
  key: string;
  weekNum: number;
  label: string;
  rangeText: string;
  fullRangeText: string;
  good: number;
  note: number;
  absent: number;
  total: number;
  entries: DailyStudentEntry[];
}

interface StudentAttendanceChartProps {
  student: StudentRecord;
  reports: SubmittedReport[];
  todayDate: string; // DD/MM/YYYY
}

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

const INDONESIAN_DAYS_FULL = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function parseDDMMYYYY(dateStr: string): Date {
  const [dd, mm, yyyy] = dateStr.split('/').map(Number);
  return new Date(yyyy || 2026, (mm || 1) - 1, dd || 1, 12, 0, 0, 0);
}

function formatKey(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function buildTeacherNoteText(record: StudentRecord): string {
  const parts: string[] = [];
  if (record.customNote?.trim()) {
    parts.push(record.customNote.trim());
  }
  if (record.tags && record.tags.length > 0) {
    const tagText = record.tags.join(' • ');
    if (!parts.some((p) => p.toLowerCase().includes(record.tags[0].toLowerCase()))) {
      parts.unshift(tagText);
    }
  }
  return parts.join(' — ');
}

export const StudentAttendanceChart: React.FC<StudentAttendanceChartProps> = ({
  student,
  reports,
  todayDate,
}) => {
  const [mode, setMode] = useState<ViewMode>('week');
  const [selectedWeek, setSelectedWeek] = useState<WeekBarDetail | null>(null);

  useEffect(() => {
    if (!selectedWeek) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedWeek(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedWeek]);

  const todayObj = useMemo(() => parseDDMMYYYY(todayDate), [todayDate]);
  const monthIdx = todayObj.getMonth();
  const year = todayObj.getFullYear();
  const monthLabel = INDONESIAN_MONTHS[monthIdx];
  const shortMonth = monthLabel.slice(0, 3);

  // Build map of DD/MM/YYYY -> student's detailed daily entry from submittedReports + live today status
  const entryByDate = useMemo(() => {
    const map = new Map<string, DailyStudentEntry>();
    for (const rep of reports) {
      const found = rep.students.find((s) => s.id === student.id);
      if (found) {
        const d = parseDDMMYYYY(rep.date);
        map.set(rep.date, {
          key: rep.date,
          dayName: INDONESIAN_DAYS_FULL[d.getDay()],
          dateNum: d.getDate(),
          status: found.status,
          noteText: found.status === 'note' ? buildTeacherNoteText(found) : '',
          absentLabel:
            found.status === 'absent'
              ? getAbsentReasonMeta(found.absentReason).label
              : undefined,
        });
      }
    }
    // Always reflect today's live student status
    map.set(todayDate, {
      key: todayDate,
      dayName: INDONESIAN_DAYS_FULL[todayObj.getDay()],
      dateNum: todayObj.getDate(),
      status: student.status,
      noteText: student.status === 'note' ? buildTeacherNoteText(student) : '',
      absentLabel:
        student.status === 'absent'
          ? getAbsentReasonMeta(student.absentReason).label
          : undefined,
    });
    return map;
  }, [reports, student, todayDate, todayObj]);

  // Weekly view data: Sen–Sab of the current week
  const weekData = useMemo(() => {
    const dow = (todayObj.getDay() + 6) % 7; // 0 = Sen, ..., 5 = Sab, 6 = Min
    const monday = new Date(todayObj);
    monday.setDate(todayObj.getDate() - dow);

    let good = 0;
    let note = 0;
    let absent = 0;

    const bars = WEEKDAY_LABELS.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const key = formatKey(d);
      const isToday = key === todayDate;
      const status = entryByDate.get(key)?.status ?? null;

      if (status === 'good') good += 1;
      else if (status === 'note') note += 1;
      else if (status === 'absent') absent += 1;

      return {
        key,
        label,
        dateNum: d.getDate(),
        status,
        isToday,
      };
    });

    const total = good + note + absent;
    const present = good + note;
    const pct = total > 0 ? Math.round((present / total) * 100) : 0;

    return { bars, good, note, absent, total, present, pct };
  }, [todayObj, todayDate, entryByDate]);

  // Monthly view data: Mgg 1–Mgg 4 grouped across the current month
  const monthData = useMemo(() => {
    const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
    const ranges = [
      { weekNum: 1, label: 'Mgg 1', start: 1, end: 7 },
      { weekNum: 2, label: 'Mgg 2', start: 8, end: 14 },
      { weekNum: 3, label: 'Mgg 3', start: 15, end: 21 },
      { weekNum: 4, label: 'Mgg 4', start: 22, end: daysInMonth },
    ];

    let totalGood = 0;
    let totalNote = 0;
    let totalAbsent = 0;

    const bars: WeekBarDetail[] = ranges.map((range) => {
      let good = 0;
      let note = 0;
      let absent = 0;
      const entries: DailyStudentEntry[] = [];

      for (let day = range.start; day <= range.end; day += 1) {
        const key = `${String(day).padStart(2, '0')}/${String(monthIdx + 1).padStart(
          2,
          '0'
        )}/${year}`;
        const entry = entryByDate.get(key);
        if (entry) {
          entries.push(entry);
          if (entry.status === 'good') good += 1;
          else if (entry.status === 'note') note += 1;
          else if (entry.status === 'absent') absent += 1;
        }
      }

      totalGood += good;
      totalNote += note;
      totalAbsent += absent;

      return {
        key: `mgg-${range.weekNum}`,
        weekNum: range.weekNum,
        label: range.label,
        rangeText: `${range.start}–${range.end} ${shortMonth}`,
        fullRangeText: `${range.start}–${range.end} ${shortMonth} ${year}`,
        good,
        note,
        absent,
        total: good + note + absent,
        entries,
      };
    });

    const total = totalGood + totalNote + totalAbsent;
    const present = totalGood + totalNote;
    const pct = total > 0 ? Math.round((present / total) * 100) : 0;
    const maxWeekTotal = Math.max(1, ...bars.map((b) => b.total));

    return {
      bars,
      good: totalGood,
      note: totalNote,
      absent: totalAbsent,
      total,
      present,
      pct,
      maxWeekTotal,
    };
  }, [year, monthIdx, shortMonth, entryByDate]);

  const activeStats = mode === 'week' ? weekData : monthData;

  return (
    <section
      aria-label={`Grafik Kehadiran ${student.fullName}`}
      data-tour="ibu-attendance-chart"
      className="animate-card-enter-delay mt-4 rounded-3xl bg-white/95 dark:bg-slate-900/90 border border-teal-100/70 dark:border-slate-800 p-4 shadow-sm not-italic backdrop-blur-md"
    >
      {/* Header Kartu */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300">
            <BarChart3 className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
              Grafik Kehadiran
            </h3>
            <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
              {student.fullName} &bull; {monthLabel} {year}
            </p>
          </div>
        </div>

        <span
          className="shrink-0 rounded-2xl border border-emerald-200/70 bg-emerald-50/90 px-3 py-1 text-sm font-bold tabular-nums text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400"
          aria-label={`Persentase kehadiran ${activeStats.pct} persen`}
        >
          {activeStats.total > 0 ? `${activeStats.pct}%` : '—'}
        </span>
      </div>

      {/* Segmented Control: Per Minggu | Per Bulan */}
      <div
        role="group"
        aria-label="Periode Grafik Kehadiran"
        className="mt-3.5 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100/90 p-1 dark:bg-slate-800/90"
      >
        {(
          [
            { id: 'week', label: 'Per Minggu' },
            { id: 'month', label: 'Per Bulan' },
          ] as const
        ).map((option) => {
          const isActive = mode === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                setMode(option.id);
                if (option.id === 'week') setSelectedWeek(null);
              }}
              aria-pressed={isActive}
              className={`min-h-[34px] rounded-xl text-xs font-semibold transition-all duration-200 ease-out ${
                isActive
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {/* Petunjuk Interaksi (Hanya Saat Mode Per Bulan Aktif) */}
      {mode === 'month' && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center mt-2">
          Ketuk batang minggu untuk melihat rincian harian
        </p>
      )}

      {/* Area Grafik Batang */}
      <div
        className={`${
          mode === 'month' ? 'mt-2.5' : 'mt-4'
        } rounded-2xl border border-slate-100/90 bg-slate-50/70 px-3 pt-4 pb-3 dark:border-slate-800 dark:bg-slate-950/40`}
      >
        {mode === 'week' ? (
          <div
            key="week-chart"
            className="grid grid-cols-6 gap-2 sm:gap-3 animate-tab-enter"
          >
            {weekData.bars.map((bar) => {
              const barColor =
                bar.status === 'good'
                  ? 'bg-emerald-500 dark:bg-emerald-400'
                  : bar.status === 'note'
                  ? 'bg-amber-400 dark:bg-amber-400'
                  : bar.status === 'absent'
                  ? 'bg-rose-400 dark:bg-rose-400'
                  : '';

              const barHeight =
                bar.status === 'good'
                  ? '100%'
                  : bar.status === 'note'
                  ? '82%'
                  : bar.status === 'absent'
                  ? '46%'
                  : '0%';

              const statusTitle =
                bar.status === 'good'
                  ? 'Hadir Baik'
                  : bar.status === 'note'
                  ? 'Catatan Khusus'
                  : bar.status === 'absent'
                  ? 'Tidak Hadir'
                  : 'Belum ada data';

              return (
                <div
                  key={bar.key}
                  title={`${bar.label}, ${bar.dateNum} ${monthLabel}: ${statusTitle}`}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div className="relative flex h-24 w-full max-w-[32px] items-end justify-center rounded-xl bg-slate-200/50 p-0.5 dark:bg-slate-800/70">
                    {bar.status ? (
                      <div
                        style={{ height: barHeight }}
                        className={`w-full rounded-[10px] transition-all duration-300 ease-out ${barColor} ${
                          bar.isToday
                            ? 'ring-2 ring-teal-500/70 ring-offset-1 ring-offset-slate-50 dark:ring-teal-400 dark:ring-offset-slate-900'
                            : ''
                        }`}
                      />
                    ) : (
                      <div className="h-1.5 w-3/4 rounded-full bg-slate-300/70 mb-1 dark:bg-slate-700" />
                    )}
                  </div>
                  <div className="text-center leading-tight">
                    <span
                      className={`block text-[11px] font-semibold ${
                        bar.isToday
                          ? 'text-teal-700 dark:text-teal-300'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {bar.label}
                    </span>
                    <span className="block text-[10px] font-medium tabular-nums text-slate-400 dark:text-slate-500">
                      {bar.dateNum}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            key="month-chart"
            className="grid grid-cols-4 gap-3 sm:gap-4 animate-tab-enter"
          >
            {monthData.bars.map((bar) => {
              const stackHeightPct =
                bar.total > 0
                  ? Math.max(22, Math.round((bar.total / monthData.maxWeekTotal) * 100))
                  : 0;
              const goodPct = bar.total > 0 ? (bar.good / bar.total) * 100 : 0;
              const notePct = bar.total > 0 ? (bar.note / bar.total) * 100 : 0;
              const absentPct = bar.total > 0 ? (bar.absent / bar.total) * 100 : 0;
              const isInteractive = bar.total > 0;

              const barContent = (
                <>
                  <div className="relative flex h-24 w-full max-w-[44px] items-end justify-center rounded-xl bg-slate-200/50 p-0.5 dark:bg-slate-800/70">
                    {isInteractive ? (
                      <div
                        style={{ height: `${stackHeightPct}%` }}
                        className="flex w-full flex-col-reverse overflow-hidden rounded-[10px] transition-all duration-300 ease-out"
                      >
                        {bar.good > 0 && (
                          <div
                            style={{ height: `${goodPct}%` }}
                            className="w-full bg-emerald-500 dark:bg-emerald-400"
                          />
                        )}
                        {bar.note > 0 && (
                          <div
                            style={{ height: `${notePct}%` }}
                            className="w-full bg-amber-400 dark:bg-amber-400"
                          />
                        )}
                        {bar.absent > 0 && (
                          <div
                            style={{ height: `${absentPct}%` }}
                            className="w-full bg-rose-400 dark:bg-rose-400"
                          />
                        )}
                      </div>
                    ) : (
                      <div className="h-1.5 w-3/4 rounded-full bg-slate-300/70 mb-1 dark:bg-slate-700" />
                    )}
                  </div>
                  <div className="text-center leading-tight">
                    <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {bar.label}
                    </span>
                    <span className="block text-[10px] font-medium tabular-nums text-slate-400 dark:text-slate-500">
                      {isInteractive ? `${bar.total} hr` : '—'}
                    </span>
                  </div>
                </>
              );

              if (isInteractive) {
                return (
                  <button
                    key={bar.key}
                    type="button"
                    onClick={() => setSelectedWeek(bar)}
                    title={`Lihat rincian ${bar.label} (${bar.rangeText})`}
                    aria-label={`Lihat rincian kehadiran Minggu ${bar.weekNum} (${bar.fullRangeText}): ${bar.good} Hadir, ${bar.note} Catatan, ${bar.absent} Tidak Hadir`}
                    className="flex flex-col items-center gap-1.5 rounded-xl cursor-pointer hover:opacity-90 active:scale-95 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                  >
                    {barContent}
                  </button>
                );
              }

              return (
                <div
                  key={bar.key}
                  title={`${bar.label} (${bar.rangeText}): Belum ada data`}
                  className="flex flex-col items-center gap-1.5 cursor-default"
                >
                  {barContent}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Baris Legenda Ringkas */}
      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
          <span className="tabular-nums">Hadir ({activeStats.good})</span>
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
          <span className="tabular-nums">Catatan ({activeStats.note})</span>
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2 w-2 rounded-full bg-rose-400 shrink-0" />
          <span className="tabular-nums">Tidak Hadir ({activeStats.absent})</span>
        </span>
      </div>

      {/* Modal Detail Kehadiran Mingguan (Portal ke document.body) */}
      {selectedWeek &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 dark:bg-slate-950/75 not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="weekly-attendance-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedWeek(null);
            }}
          >
            <div className="animate-card-enter relative z-[110] flex w-full max-w-sm max-h-[calc(100dvh-64px)] flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 p-5 shadow-xl not-italic">
              {/* Header Modal */}
              <div className="shrink-0 flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="min-w-0 flex-1">
                  <h3
                    id="weekly-attendance-modal-title"
                    className="text-base font-bold leading-tight text-slate-900 dark:text-slate-100"
                  >
                    Rincian Kehadiran Minggu {selectedWeek.weekNum}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    {selectedWeek.fullRangeText} &bull; {student.fullName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedWeek(null)}
                  aria-label="Tutup rincian kehadiran mingguan"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 active:scale-95 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Ringkasan Angka (3 Kotak Mini Sejajar) */}
              <div className="shrink-0 mt-3.5 grid grid-cols-3 gap-2">
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/85 p-2.5 text-center dark:border-emerald-800/60 dark:bg-emerald-950/45">
                  <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Hadir
                  </p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {selectedWeek.good}
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-200/90 bg-amber-50/85 p-2.5 text-center dark:border-amber-800/60 dark:bg-amber-950/45">
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    Catatan
                  </p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-amber-700 dark:text-amber-400">
                    {selectedWeek.note}
                  </p>
                </div>

                <div className="rounded-2xl border border-rose-200/80 bg-rose-50/85 p-2.5 text-center dark:border-rose-800/60 dark:bg-rose-950/45">
                  <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 whitespace-nowrap">
                    Tidak Hadir
                  </p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-rose-700 dark:text-rose-400">
                    {selectedWeek.absent}
                  </p>
                </div>
              </div>

              {/* Daftar Rincian Per Hari */}
              <div className="mt-3.5 flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
                {selectedWeek.entries.map((entry) => {
                  const isGood = entry.status === 'good';
                  const isNote = entry.status === 'note';

                  return (
                    <div
                      key={entry.key}
                      className={`rounded-2xl border p-3 ${
                        isGood
                          ? 'border-emerald-100 bg-emerald-50/45 dark:border-emerald-900/50 dark:bg-emerald-950/25'
                          : isNote
                          ? 'border-amber-200/80 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/35'
                          : 'border-rose-200/80 bg-rose-50/65 dark:border-rose-800/60 dark:bg-rose-950/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 tabular-nums dark:text-slate-100">
                          {entry.dayName}, {entry.dateNum} {shortMonth} {year}
                        </span>

                        {isGood && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-100/85 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 whitespace-nowrap dark:border-emerald-700/60 dark:bg-emerald-900/60 dark:text-emerald-300">
                            <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
                            <span>Hadir Baik</span>
                          </span>
                        )}

                        {isNote && (
                          <span className="inline-flex shrink-0 items-center rounded-full border border-amber-300/80 bg-amber-200/80 px-2 py-0.5 text-[10px] font-semibold text-amber-900 whitespace-nowrap dark:border-amber-700/60 dark:bg-amber-900/65 dark:text-amber-200">
                            Catatan Khusus
                          </span>
                        )}

                        {!isGood && !isNote && (
                          <span className="inline-flex shrink-0 items-center rounded-full border border-rose-200/80 bg-rose-100/90 px-2 py-0.5 text-[10px] font-semibold text-rose-700 whitespace-nowrap dark:border-rose-700/60 dark:bg-rose-900/65 dark:text-rose-200">
                            Tidak Hadir
                          </span>
                        )}
                      </div>

                      {isNote && (
                        <p className="mt-1.5 text-xs leading-relaxed text-amber-950/90 line-clamp-2 dark:text-amber-100/90">
                          {entry.noteText || 'Ada catatan khusus dari guru pada hari ini.'}
                        </p>
                      )}

                      {!isGood && !isNote && entry.absentLabel && (
                        <p className="mt-1 text-[11px] font-medium text-rose-800/90 dark:text-rose-200/90">
                          Keterangan: {entry.absentLabel}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Tombol Tutup */}
              <button
                type="button"
                onClick={() => setSelectedWeek(null)}
                className="shrink-0 mt-4 min-h-[44px] w-full rounded-2xl bg-slate-900 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-800 active:scale-[0.98] dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                Tutup
              </button>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
