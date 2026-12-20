import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Eye,
  FileText,
  GraduationCap,
  Printer,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useJournalData } from '../../context/JournalDataContext';
import { CLASS_GROUP_OPTIONS } from '../../data/students';
import { formatDateDDMMYYYY, formatRupiah } from '../../utils/dateFormat';
import { safeReadStorageJson, safeWriteStorageJson } from '../../utils/safeStorage';

const PRINCIPAL_REPORTS_CLASS_KEY = 'jurnal_ceria_principal_reports_class_v1';
const YEAR_OPTIONS = [2025, 2026, 2027, 2028, 2029, 2030];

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

const MONTH_INDEX_BY_NAME: Record<string, number> = INDONESIAN_MONTHS.reduce(
  (acc, name, idx) => {
    acc[name.toLowerCase()] = idx;
    return acc;
  },
  {} as Record<string, number>
);

function parseDDMMYYYY(dateStr?: string): { day: number; month: number; year: number } | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.split('/').map(Number);
  if (parts.length !== 3) return null;
  const [day, month, year] = parts;
  if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) {
    return null;
  }
  return { day, month: month - 1, year };
}

function parsePeriodLabel(periodLabel?: string): { month: number; year: number } | null {
  if (!periodLabel || typeof periodLabel !== 'string') return null;
  const parts = periodLabel.trim().split(/\s+/);
  if (parts.length < 2) return null;
  const monthIdx = MONTH_INDEX_BY_NAME[parts[0].toLowerCase()];
  const year = Number(parts[1]);
  if (monthIdx === undefined || !Number.isFinite(year)) return null;
  return { month: monthIdx, year };
}

type PrintReportMode = 'executive' | 'attendance' | 'finance';

export const PrincipalReports: React.FC = () => {
  const {
    students,
    classOptions,
    feePayments,
    savingsTransactions,
    schoolProfile,
  } = useJournalData();

  const safeStudents = useMemo(
    () => (Array.isArray(students) ? students : []),
    [students]
  );
  const safeFeePayments = useMemo(
    () => (Array.isArray(feePayments) ? feePayments : []),
    [feePayments]
  );
  const safeSavingsTransactions = useMemo(
    () => (Array.isArray(savingsTransactions) ? savingsTransactions : []),
    [savingsTransactions]
  );

  const mergedClassList = useMemo(() => {
    const merged = new Set<string>(CLASS_GROUP_OPTIONS);
    if (Array.isArray(classOptions)) {
      for (const cls of classOptions) {
        if (typeof cls === 'string' && cls.trim()) {
          merged.add(cls.trim());
        }
      }
    }
    return Array.from(merged);
  }, [classOptions]);

  const filterOptions = useMemo(
    () => ['Semua Kelas', ...mergedClassList],
    [mergedClassList]
  );

  const [selectedClass, setSelectedClass] = useState<string>(() => {
    const stored = safeReadStorageJson(PRINCIPAL_REPORTS_CLASS_KEY);
    if (typeof stored === 'string' && filterOptions.includes(stored)) {
      return stored;
    }
    return 'Semua Kelas';
  });

  // -1 = Semua Bulan, 0..11 = Januari..Desember
  const [selectedMonth, setSelectedMonth] = useState<number>(11);
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [printMode, setPrintMode] = useState<PrintReportMode>('executive');

  const openTimerRef = useRef<number | null>(null);
  const cleanupTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('printing-attendance-report');
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('printing-attendance-report');
      if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
      if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
    };
  }, []);

  const triggerPrintMode = (mode: PrintReportMode) => {
    setPrintMode(mode);
    if (typeof window === 'undefined') return;
    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
    document.body.classList.add('printing-attendance-report');
    openTimerRef.current = window.setTimeout(() => {
      window.print();
      cleanupTimerRef.current = window.setTimeout(() => {
        document.body.classList.remove('printing-attendance-report');
      }, 600);
    }, 80);
  };

  const activeClassFilter = filterOptions.includes(selectedClass)
    ? selectedClass
    : 'Semua Kelas';

  const handleSelectClass = (nextClass: string) => {
    setSelectedClass(nextClass);
    safeWriteStorageJson(PRINCIPAL_REPORTS_CLASS_KEY, nextClass);
  };

  const selectedPeriodLabel =
    selectedMonth === -1
      ? `Tahun ${selectedYear}`
      : `${INDONESIAN_MONTHS[selectedMonth]} ${selectedYear}`;

  const todayDate = useMemo(() => formatDateDDMMYYYY(new Date()), []);

  const scopedStudents = useMemo(() => {
    if (activeClassFilter === 'Semua Kelas') return safeStudents;
    return safeStudents.filter(
      (s) => (s.className || CLASS_GROUP_OPTIONS[0]) === activeClassFilter
    );
  }, [safeStudents, activeClassFilter]);

  const scopedStudentIds = useMemo(
    () => new Set(scopedStudents.map((s) => s.id)),
    [scopedStudents]
  );

  const matchesSelectedPeriodByBill = useMemo(() => {
    return (dateStr?: string, periodLabel?: string, yearNum?: number): boolean => {
      const parsedLabel = parsePeriodLabel(periodLabel);
      if (parsedLabel) {
        if (parsedLabel.year !== selectedYear) return false;
        if (selectedMonth !== -1 && parsedLabel.month !== selectedMonth) return false;
        return true;
      }
      const parsedDate = parseDDMMYYYY(dateStr);
      if (parsedDate) {
        if (parsedDate.year !== selectedYear) return false;
        if (selectedMonth !== -1 && parsedDate.month !== selectedMonth) return false;
        return true;
      }
      if (typeof yearNum === 'number' && Number.isFinite(yearNum)) {
        if (yearNum !== selectedYear) return false;
        return selectedMonth === -1;
      }
      return false;
    };
  }, [selectedMonth, selectedYear]);

  // 2. Ringkasan Eksekutif Terpadu (Grid 2x2)
  const executiveMetrics = useMemo(() => {
    const totalStudents = scopedStudents.length;
    let presentCount = 0;
    let filledJournalCount = 0;

    for (const st of scopedStudents) {
      if (st.status === 'good' || st.status === 'note') {
        presentCount += 1;
      }
      if (st.status === 'good' || st.status === 'note' || st.status === 'absent') {
        filledJournalCount += 1;
      }
    }

    const avgAttendancePct =
      totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0;
    const journalCompliancePct =
      totalStudents > 0 ? Math.round((filledJournalCount / totalStudents) * 100) : 0;

    let totalBills = 0;
    let paidBills = 0;
    let totalSppMasuk = 0;

    for (const bill of safeFeePayments) {
      if (!scopedStudentIds.has(bill.studentId || '')) continue;
      const matches = matchesSelectedPeriodByBill(
        bill.paidDate || bill.dueDate,
        bill.periodLabel,
        bill.year
      );
      if (!matches) continue;

      totalBills += 1;
      if (bill.status === 'paid') {
        paidBills += 1;
        if (Number.isFinite(bill.amount)) {
          totalSppMasuk += bill.amount;
        }
      }
    }

    const sppCompliancePct =
      totalBills > 0 ? Math.round((paidBills / totalBills) * 100) : 0;

    let totalSetoran = 0;
    let totalPenarikan = 0;
    for (const tx of safeSavingsTransactions) {
      if (!scopedStudentIds.has(tx.studentId || '')) continue;
      if (!Number.isFinite(tx.amount)) continue;
      const parsed = parseDDMMYYYY(tx.date);
      if (!parsed || parsed.year !== selectedYear) continue;
      if (selectedMonth !== -1 && parsed.month !== selectedMonth) continue;

      if (tx.type === 'deposit') totalSetoran += tx.amount;
      else if (tx.type === 'withdrawal') totalPenarikan += tx.amount;
    }

    const netCash = totalSppMasuk + totalSetoran - totalPenarikan;

    return {
      totalStudents,
      presentCount,
      avgAttendancePct,
      filledJournalCount,
      journalCompliancePct,
      totalBills,
      paidBills,
      sppCompliancePct,
      totalSppMasuk,
      totalSetoran,
      totalPenarikan,
      netCash,
    };
  }, [
    scopedStudents,
    scopedStudentIds,
    safeFeePayments,
    safeSavingsTransactions,
    selectedMonth,
    selectedYear,
    matchesSelectedPeriodByBill,
  ]);

  // 3. Rekap Mutu per Kelompok Kelas
  const classQualityRecap = useMemo(() => {
    return mergedClassList.map((clsName) => {
      const clsStudents = safeStudents.filter(
        (s) => (s.className || CLASS_GROUP_OPTIONS[0]) === clsName
      );
      const clsIds = new Set(clsStudents.map((s) => s.id));
      const total = clsStudents.length;
      const present = clsStudents.filter(
        (s) => s.status === 'good' || s.status === 'note'
      ).length;
      const attendancePct = total > 0 ? Math.round((present / total) * 100) : 0;

      let totalBills = 0;
      let paidBills = 0;
      let sppMasuk = 0;

      for (const bill of safeFeePayments) {
        if (!clsIds.has(bill.studentId || '')) continue;
        const matches = matchesSelectedPeriodByBill(
          bill.paidDate || bill.dueDate,
          bill.periodLabel,
          bill.year
        );
        if (!matches) continue;
        totalBills += 1;
        if (bill.status === 'paid') {
          paidBills += 1;
          if (Number.isFinite(bill.amount)) sppMasuk += bill.amount;
        }
      }

      const sppPct = totalBills > 0 ? Math.round((paidBills / totalBills) * 100) : 0;

      let deposits = 0;
      let withdrawals = 0;
      for (const tx of safeSavingsTransactions) {
        if (!clsIds.has(tx.studentId || '')) continue;
        if (!Number.isFinite(tx.amount)) continue;
        const parsed = parseDDMMYYYY(tx.date);
        if (!parsed || parsed.year !== selectedYear) continue;
        if (selectedMonth !== -1 && parsed.month !== selectedMonth) continue;
        if (tx.type === 'deposit') deposits += tx.amount;
        else if (tx.type === 'withdrawal') withdrawals += tx.amount;
      }

      const netCash = sppMasuk + deposits - withdrawals;

      let qualityLabel = 'Sangat Baik';
      let qualityClass =
        'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300';

      if (total === 0) {
        qualityLabel = 'Belum Ada Siswa';
        qualityClass =
          'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400';
      } else if (attendancePct < 80 || (totalBills > 0 && sppPct < 60)) {
        qualityLabel = 'Perlu Pemantauan';
        qualityClass =
          'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300';
      }

      return {
        clsName,
        total,
        present,
        attendancePct,
        totalBills,
        paidBills,
        sppPct,
        sppMasuk,
        netCash,
        qualityLabel,
        qualityClass,
      };
    });
  }, [
    mergedClassList,
    safeStudents,
    safeFeePayments,
    safeSavingsTransactions,
    selectedMonth,
    selectedYear,
    matchesSelectedPeriodByBill,
  ]);

  const schoolName = schoolProfile?.schoolName || 'TK. HARAPAN BUNDA';
  const academicYear = schoolProfile?.academicYear || '2026/2027';

  const printDocTitle =
    printMode === 'attendance'
      ? 'REKAP KEHADIRAN BULANAN SISWA'
      : printMode === 'finance'
        ? 'REKAP KEUANGAN & PELUNASAN SPP'
        : 'LAPORAN MUTU & EKSEKUTIF SEKOLAH';

  return (
    <>
      <div className="print:hidden space-y-4 pb-24 not-italic">
        {/* 1. Header, Filter Periode & Tombol Cetak PDF (A4) */}
        <section
          aria-label="Filter dan Cetak Laporan Eksekutif"
          className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
        >
          <div className="space-y-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  Laporan Mutu &amp; Eksekutif
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
                  <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Read-Only</span>
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Analitik perkembangan sekolah dan ekspor dokumen resmi A4
              </p>
            </div>

            <button
              type="button"
              onClick={() => triggerPrintMode('executive')}
              className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:opacity-95 active:scale-[0.98] whitespace-nowrap transition-all"
            >
              <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Cetak Laporan PDF (A4)</span>
            </button>
          </div>

          {/* Bar Filter Kelas Ringkas */}
          <div
            role="group"
            aria-label="Filter Kelas Laporan"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none"
          >
            {filterOptions.map((cOpt) => {
              const isActive = activeClassFilter === cOpt;
              return (
                <button
                  key={cOpt}
                  type="button"
                  onClick={() => handleSelectClass(cOpt)}
                  aria-pressed={isActive}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white shadow-xs'
                      : 'border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {cOpt}
                </button>
              );
            })}
          </div>

          {/* Filter Bulan & Tahun (2025-2030) */}
          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <select
                aria-label="Pilih Bulan Laporan Kepala Sekolah"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200/90 bg-white px-3.5 pr-9 text-xs sm:text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value={-1}>Semua Bulan</option>
                {INDONESIAN_MONTHS.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m}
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
                aria-label="Pilih Tahun Laporan Kepala Sekolah"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200/90 bg-white px-3.5 pr-9 text-xs sm:text-sm font-semibold tabular-nums text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {YEAR_OPTIONS.map((yr) => (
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

        {/* 2. Ringkasan Eksekutif Terpadu (Grid 2x2) */}
        <section
          aria-label="Ringkasan Eksekutif Terpadu"
          className="grid grid-cols-2 gap-3"
        >
          {/* 1. Rata-rata Kehadiran (Emerald) */}
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                Rata-rata Kehadiran
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
              {executiveMetrics.avgAttendancePct}%
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-emerald-700/90 dark:text-emerald-300/85 truncate">
              {executiveMetrics.presentCount}/{executiveMetrics.totalStudents} siswa hadir
            </p>
          </div>

          {/* 2. Kepatuhan Jurnal (Sky) */}
          <div className="rounded-2xl border border-sky-200/80 bg-sky-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-sky-800/60 dark:bg-sky-950/45 dark:shadow-none">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-sky-800 dark:text-sky-200">
                Kepatuhan Jurnal
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-900/60 dark:text-sky-300">
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
              {executiveMetrics.journalCompliancePct}%
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-sky-700/90 dark:text-sky-300/85 truncate">
              {executiveMetrics.filledJournalCount}/{executiveMetrics.totalStudents} jurnal terisi
            </p>
          </div>

          {/* 3. Pelunasan SPP (Teal/Mint) */}
          <div className="rounded-2xl border border-teal-200/80 bg-teal-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-teal-800/60 dark:bg-teal-950/45 dark:shadow-none">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
                Pelunasan SPP
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-900/60 dark:text-teal-300">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
              {executiveMetrics.sppCompliancePct}%
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-teal-700/90 dark:text-teal-300/85 truncate">
              {executiveMetrics.paidBills}/{executiveMetrics.totalBills} tagihan lunas
            </p>
          </div>

          {/* 4. Total Kas Bersih (Amber) */}
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-amber-800/60 dark:bg-amber-950/45 dark:shadow-none">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                Total Kas Bersih
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-300">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-[15px] min-[380px]:text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
              {formatRupiah(executiveMetrics.netCash)}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-amber-700/90 dark:text-amber-300/85 truncate">
              SPP + Tabungan Netto
            </p>
          </div>
        </section>

        {/* 3. Rekap Mutu per Kelompok Kelas (Compact Cards) */}
        <section
          aria-label="Rekap Mutu per Kelompok Kelas"
          className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Rekap Mutu per Kelompok Kelas
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Perbandingan kehadiran dan kepatuhan administrasi ({selectedPeriodLabel})
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="space-y-2.5">
            {classQualityRecap.map((cls) => {
              const isSelected = activeClassFilter === cls.clsName;
              return (
                <button
                  key={cls.clsName}
                  type="button"
                  onClick={() =>
                    handleSelectClass(isSelected ? 'Semua Kelas' : cls.clsName)
                  }
                  className={`w-full rounded-2xl border p-3 text-left transition-all ${
                    isSelected
                      ? 'border-teal-300 bg-teal-50/60 dark:border-teal-700 dark:bg-teal-950/40'
                      : 'border-slate-100 bg-white/90 hover:border-teal-200 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-teal-700/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                        {cls.clsName}
                      </span>
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                        {cls.total} Siswa
                      </span>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${cls.qualityClass}`}
                    >
                      {cls.qualityLabel}
                    </span>
                  </div>

                  {/* 2 Progress Bar Bertumpuk Tipis: Kehadiran (%) & Pelunasan SPP (%) */}
                  <div className="mt-2.5 space-y-2">
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          Kehadiran
                        </span>
                        <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                          {cls.attendancePct}% ({cls.present}/{cls.total})
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
                          style={{ width: `${cls.attendancePct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          Pelunasan SPP
                        </span>
                        <span className="font-bold tabular-nums text-sky-700 dark:text-sky-300">
                          {cls.sppPct}% ({cls.paidBills}/{cls.totalBills})
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-teal-500 transition-all duration-300"
                          style={{ width: `${cls.sppPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Pusat Unduh / Cetak Dokumen Resmi (A4) */}
        <section
          aria-label="Pusat Cetak Dokumen Resmi A4"
          className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Pusat Cetak Dokumen Resmi (A4)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Siapkan dokumen PDF atau cetak langsung sesuai kebutuhan rapat &amp; arsip
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => triggerPrintMode('attendance')}
              className="flex w-full min-h-[44px] items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-left text-xs sm:text-sm font-semibold text-emerald-800 hover:bg-emerald-100/70 active:scale-[0.99] transition-all dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-950/70"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Cetak Rekap Kehadiran Bulanan (A4)</span>
              </span>
              <Printer className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => triggerPrintMode('finance')}
              className="flex w-full min-h-[44px] items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-4 py-2.5 text-left text-xs sm:text-sm font-semibold text-sky-800 hover:bg-sky-100/70 active:scale-[0.99] transition-all dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-200 dark:hover:bg-sky-950/70"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Cetak Rekap Keuangan &amp; SPP (A4)</span>
              </span>
              <Printer className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => triggerPrintMode('executive')}
              className="flex w-full min-h-[44px] items-center justify-between gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/80 px-4 py-2.5 text-left text-xs sm:text-sm font-semibold text-teal-800 hover:bg-teal-100/70 active:scale-[0.99] transition-all dark:border-teal-800/60 dark:bg-teal-950/45 dark:text-teal-200 dark:hover:bg-teal-950/75"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Cetak Laporan Eksekutif Lengkap (A4)</span>
              </span>
              <Printer className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* 5. Format Tampilan Cetak A4 Resmi */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="hidden print:block p-6 bg-white text-slate-900 not-italic">
            <div className="max-w-3xl mx-auto space-y-5">
              {/* Kop Sekolah */}
              <div className="border-b-2 border-teal-700 pb-3 flex items-start justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-teal-800 uppercase">
                    {schoolName}
                  </h1>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">
                    {printDocTitle}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Cakupan: {activeClassFilter} &bull; Tahun Ajaran {academicYear}
                  </p>
                </div>
                <div className="text-right text-xs shrink-0">
                  <p className="font-bold text-slate-900">
                    Periode: {selectedPeriodLabel}
                  </p>
                  <p className="text-slate-600 tabular-nums mt-0.5">
                    Dicetak: {todayDate}
                  </p>
                </div>
              </div>

              {/* Ringkasan Eksekutif */}
              <div className="grid grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-slate-500">Rata-rata Kehadiran</p>
                  <p className="mt-1 text-base font-bold tabular-nums text-emerald-700">
                    {executiveMetrics.avgAttendancePct}%
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {executiveMetrics.presentCount}/{executiveMetrics.totalStudents} siswa hadir
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-slate-500">Kepatuhan Jurnal</p>
                  <p className="mt-1 text-base font-bold tabular-nums text-sky-700">
                    {executiveMetrics.journalCompliancePct}%
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {executiveMetrics.filledJournalCount}/{executiveMetrics.totalStudents} terisi
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-slate-500">Pelunasan SPP</p>
                  <p className="mt-1 text-base font-bold tabular-nums text-teal-700">
                    {executiveMetrics.sppCompliancePct}%
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {executiveMetrics.paidBills}/{executiveMetrics.totalBills} tagihan lunas
                  </p>
                </div>
                <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3">
                  <p className="text-teal-700 font-semibold">Total Kas Bersih</p>
                  <p className="mt-1 text-base font-bold tabular-nums text-teal-800 whitespace-nowrap">
                    {formatRupiah(executiveMetrics.netCash)}
                  </p>
                  <p className="text-[10px] text-teal-700">SPP + Tabungan Netto</p>
                </div>
              </div>

              {/* Tabel Rekap per Kelas */}
              <div className="space-y-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Rekap Mutu per Kelompok Kelas
                </h2>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-300 bg-slate-50 text-left">
                      <th className="py-2 px-2">Kelompok Kelas</th>
                      <th className="py-2 px-2 text-center">Siswa</th>
                      {printMode !== 'finance' && (
                        <th className="py-2 px-2 text-center">Kehadiran</th>
                      )}
                      {printMode !== 'attendance' && (
                        <>
                          <th className="py-2 px-2 text-center">Pelunasan SPP</th>
                          <th className="py-2 px-2 text-right">Kas Bersih</th>
                        </>
                      )}
                      <th className="py-2 px-2 text-center">Status Mutu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classQualityRecap.map((cls) => (
                      <tr key={cls.clsName} className="border-b border-slate-200">
                        <td className="py-2 px-2 font-semibold">{cls.clsName}</td>
                        <td className="py-2 px-2 text-center tabular-nums">
                          {cls.total}
                        </td>
                        {printMode !== 'finance' && (
                          <td className="py-2 px-2 text-center tabular-nums">
                            {cls.attendancePct}% ({cls.present}/{cls.total})
                          </td>
                        )}
                        {printMode !== 'attendance' && (
                          <>
                            <td className="py-2 px-2 text-center tabular-nums">
                              {cls.sppPct}% ({cls.paidBills}/{cls.totalBills})
                            </td>
                            <td className="py-2 px-2 text-right font-bold tabular-nums whitespace-nowrap">
                              {formatRupiah(cls.netCash)}
                            </td>
                          </>
                        )}
                        <td className="py-2 px-2 text-center font-semibold">
                          {cls.qualityLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Detail Tambahan sesuai Jenis Laporan */}
              {printMode !== 'finance' && (
                <div className="space-y-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    Daftar Status Kehadiran Siswa ({activeClassFilter})
                  </h2>
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b-2 border-slate-300 bg-slate-50 text-left">
                        <th className="py-1.5 px-2">Nama Siswa</th>
                        <th className="py-1.5 px-2">Kelas</th>
                        <th className="py-1.5 px-2">Status</th>
                        <th className="py-1.5 px-2">Catatan Perkembangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scopedStudents.map((st) => {
                        const statusText =
                          st.status === 'good' || st.status === 'note'
                            ? 'Hadir'
                            : st.absentReason === 'izin'
                              ? 'Izin'
                              : st.absentReason === 'sakit'
                                ? 'Sakit'
                                : 'Tidak Hadir';
                        const noteText =
                          st.customNote?.trim() ||
                          (Array.isArray(st.tags) && st.tags.length > 0
                            ? st.tags.join(', ')
                            : 'Baik & ceria');
                        return (
                          <tr key={st.id} className="border-b border-slate-200">
                            <td className="py-1.5 px-2 font-semibold">{st.fullName}</td>
                            <td className="py-1.5 px-2">
                              {st.className || CLASS_GROUP_OPTIONS[0]}
                            </td>
                            <td className="py-1.5 px-2">{statusText}</td>
                            <td className="py-1.5 px-2 text-slate-600">{noteText}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {printMode !== 'attendance' && (
                <div className="rounded-xl border border-slate-200 p-3 text-xs space-y-1">
                  <p className="font-bold text-slate-900">
                    Rincian Arus Kas Periode {selectedPeriodLabel}
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-1 tabular-nums">
                    <p>
                      SPP Masuk:{' '}
                      <span className="font-bold text-sky-700">
                        {formatRupiah(executiveMetrics.totalSppMasuk)}
                      </span>
                    </p>
                    <p>
                      Setoran Tabungan:{' '}
                      <span className="font-bold text-emerald-700">
                        {formatRupiah(executiveMetrics.totalSetoran)}
                      </span>
                    </p>
                    <p>
                      Penarikan:{' '}
                      <span className="font-bold text-amber-700">
                        {formatRupiah(executiveMetrics.totalPenarikan)}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              {/* Kolom Tanda Tangan Kepala Sekolah */}
              <div className="flex justify-end pt-6 text-center text-xs text-slate-700">
                <div className="w-56">
                  <p>{todayDate}</p>
                  <p className="font-semibold mt-0.5">Mengetahui, Kepala Sekolah</p>
                  <div className="h-14" />
                  <p className="font-bold text-slate-900 underline">
                    Kepala {schoolName}
                  </p>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
