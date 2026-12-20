import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  GraduationCap,
  ReceiptText,
  Search,
  Wallet,
} from 'lucide-react';
import { useJournalData } from '../../context/JournalDataContext';
import { CLASS_GROUP_OPTIONS } from '../../data/students';
import { formatRupiah } from '../../utils/dateFormat';
import { safeReadStorageJson, safeWriteStorageJson } from '../../utils/safeStorage';
import { MoneyBagIcon } from '../MoneyBagIcon';

const PRINCIPAL_FINANCE_CLASS_KEY = 'jurnal_ceria_principal_finance_class_v1';
const TRANSACTIONS_PER_PAGE = 5;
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

function toTimestampMs(dateStr?: string): number {
  const parsed = parseDDMMYYYY(dateStr);
  if (!parsed) return 0;
  return new Date(parsed.year, parsed.month, parsed.day).getTime();
}

type FinanceTypeFilter = 'all' | 'spp' | 'tabungan';

interface UnifiedFinanceItem {
  id: string;
  category: 'spp' | 'tabungan';
  txSubtype: 'spp' | 'deposit' | 'withdrawal';
  studentName: string;
  className: string;
  description: string;
  date: string;
  timestampMs: number;
  amount: number;
  badgeLabel: string;
}

export const PrincipalFinance: React.FC = () => {
  const {
    students,
    classOptions,
    feePayments,
    savingsTransactions,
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
    const stored = safeReadStorageJson(PRINCIPAL_FINANCE_CLASS_KEY);
    if (typeof stored === 'string' && filterOptions.includes(stored)) {
      return stored;
    }
    return 'Semua Kelas';
  });

  // -1 = Semua Bulan, 0..11 = Januari..Desember
  const [selectedMonth, setSelectedMonth] = useState<number>(11);
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [typeFilter, setTypeFilter] = useState<FinanceTypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const activeClassFilter = filterOptions.includes(selectedClass)
    ? selectedClass
    : 'Semua Kelas';

  const handleSelectClass = (nextClass: string) => {
    setSelectedClass(nextClass);
    setCurrentPage(1);
    safeWriteStorageJson(PRINCIPAL_FINANCE_CLASS_KEY, nextClass);
  };

  const studentMap = useMemo(() => {
    const map: Record<string, (typeof safeStudents)[number]> = {};
    for (const s of safeStudents) {
      map[s.id] = s;
    }
    return map;
  }, [safeStudents]);

  const validStudentIds = useMemo(
    () => new Set(safeStudents.map((s) => s.id)),
    [safeStudents]
  );

  const scopedStudentIds = useMemo(() => {
    if (activeClassFilter === 'Semua Kelas') return validStudentIds;
    return new Set(
      safeStudents
        .filter((s) => (s.className || CLASS_GROUP_OPTIONS[0]) === activeClassFilter)
        .map((s) => s.id)
    );
  }, [safeStudents, activeClassFilter, validStudentIds]);

  const selectedPeriodLabel =
    selectedMonth === -1
      ? `Tahun ${selectedYear}`
      : `${INDONESIAN_MONTHS[selectedMonth]} ${selectedYear}`;

  const matchesSelectedPeriodByDateOrLabel = useMemo(() => {
    return (dateStr?: string, periodLabel?: string, yearNum?: number): boolean => {
      const parsedDate = parseDDMMYYYY(dateStr);
      if (parsedDate) {
        if (parsedDate.year !== selectedYear) return false;
        if (selectedMonth !== -1 && parsedDate.month !== selectedMonth) return false;
        return true;
      }
      const parsedLabel = parsePeriodLabel(periodLabel);
      if (parsedLabel) {
        if (parsedLabel.year !== selectedYear) return false;
        if (selectedMonth !== -1 && parsedLabel.month !== selectedMonth) return false;
        return true;
      }
      if (typeof yearNum === 'number' && Number.isFinite(yearNum)) {
        if (yearNum !== selectedYear) return false;
        return selectedMonth === -1;
      }
      return false;
    };
  }, [selectedMonth, selectedYear]);

  // 2. Ringkasan Keuangan (Grid 2x2) sesuai filter kelas & periode
  const financeMetrics = useMemo(() => {
    let totalSppMasuk = 0;
    let totalSetoranTabungan = 0;
    let totalPenarikan = 0;

    for (const bill of safeFeePayments) {
      if (!scopedStudentIds.has(bill.studentId || '')) continue;
      if (bill.status !== 'paid' || !Number.isFinite(bill.amount)) continue;
      const matches = matchesSelectedPeriodByDateOrLabel(
        bill.paidDate,
        bill.periodLabel,
        bill.year
      );
      if (!matches) continue;
      totalSppMasuk += bill.amount;
    }

    for (const tx of safeSavingsTransactions) {
      if (!scopedStudentIds.has(tx.studentId || '')) continue;
      if (!Number.isFinite(tx.amount)) continue;
      const parsed = parseDDMMYYYY(tx.date);
      if (!parsed || parsed.year !== selectedYear) continue;
      if (selectedMonth !== -1 && parsed.month !== selectedMonth) continue;

      if (tx.type === 'deposit') {
        totalSetoranTabungan += tx.amount;
      } else if (tx.type === 'withdrawal') {
        totalPenarikan += tx.amount;
      }
    }

    const totalKasBersih = totalSppMasuk + totalSetoranTabungan - totalPenarikan;

    return {
      totalSppMasuk,
      totalSetoranTabungan,
      totalPenarikan,
      totalKasBersih,
    };
  }, [
    safeFeePayments,
    safeSavingsTransactions,
    scopedStudentIds,
    selectedMonth,
    selectedYear,
    matchesSelectedPeriodByDateOrLabel,
  ]);

  // 3. Rekap Kepatuhan SPP per Kelas (Compact Cards)
  const sppComplianceByClass = useMemo(() => {
    return mergedClassList.map((clsName) => {
      const classStudentIds = new Set(
        safeStudents
          .filter((s) => (s.className || CLASS_GROUP_OPTIONS[0]) === clsName)
          .map((s) => s.id)
      );

      let paidCount = 0;
      let pendingCount = 0;
      let paidAmount = 0;

      for (const bill of safeFeePayments) {
        if (!classStudentIds.has(bill.studentId || '')) continue;
        const parsedLabel = parsePeriodLabel(bill.periodLabel);
        const billYear = parsedLabel?.year ?? bill.year;
        const billMonth = parsedLabel?.month ?? parseDDMMYYYY(bill.paidDate || bill.dueDate)?.month;

        if (billYear !== selectedYear) continue;
        if (selectedMonth !== -1 && billMonth !== selectedMonth) continue;

        if (bill.status === 'paid') {
          paidCount += 1;
          if (Number.isFinite(bill.amount)) paidAmount += bill.amount;
        } else {
          pendingCount += 1;
        }
      }

      const totalBills = paidCount + pendingCount;
      const compliancePct =
        totalBills > 0 ? Math.round((paidCount / totalBills) * 100) : 0;

      return {
        clsName,
        paidCount,
        pendingCount,
        totalBills,
        paidAmount,
        compliancePct,
      };
    });
  }, [mergedClassList, safeStudents, safeFeePayments, selectedMonth, selectedYear]);

  // 4. Riwayat Transaksi Terbaru (Read-Only, Search + Filter Jenis + Paginasi Bersih)
  const allScopedTransactions = useMemo<UnifiedFinanceItem[]>(() => {
    const items: UnifiedFinanceItem[] = [];

    for (const bill of safeFeePayments) {
      if (!scopedStudentIds.has(bill.studentId || '')) continue;
      if (bill.status !== 'paid' || !Number.isFinite(bill.amount)) continue;
      const matches = matchesSelectedPeriodByDateOrLabel(
        bill.paidDate,
        bill.periodLabel,
        bill.year
      );
      if (!matches) continue;

      const st = studentMap[bill.studentId || ''];
      const studentName = st?.fullName || bill.studentName || 'Siswa';
      const className = st?.className || bill.className || CLASS_GROUP_OPTIONS[0];
      const dateStr = bill.paidDate || bill.dueDate || '-';

      items.push({
        id: `spp-${bill.id}`,
        category: 'spp',
        txSubtype: 'spp',
        studentName,
        className,
        description: `${bill.title} • ${bill.paymentMethod || 'Lunas'}`,
        date: dateStr,
        timestampMs: toTimestampMs(dateStr),
        amount: bill.amount,
        badgeLabel: 'SPP Lunas',
      });
    }

    for (const tx of safeSavingsTransactions) {
      if (!scopedStudentIds.has(tx.studentId || '')) continue;
      if (!Number.isFinite(tx.amount)) continue;
      const parsed = parseDDMMYYYY(tx.date);
      if (!parsed || parsed.year !== selectedYear) continue;
      if (selectedMonth !== -1 && parsed.month !== selectedMonth) continue;

      const st = studentMap[tx.studentId || ''];
      const studentName = st?.fullName || tx.studentName || 'Siswa';
      const className = st?.className || tx.className || CLASS_GROUP_OPTIONS[0];
      const isWithdrawal = tx.type === 'withdrawal';

      items.push({
        id: `sav-${tx.id}`,
        category: 'tabungan',
        txSubtype: isWithdrawal ? 'withdrawal' : 'deposit',
        studentName,
        className,
        description: tx.note || (isWithdrawal ? 'Penarikan tabungan' : 'Setoran tabungan'),
        date: tx.date || '-',
        timestampMs: toTimestampMs(tx.date),
        amount: tx.amount,
        badgeLabel: isWithdrawal ? 'Penarikan' : 'Setoran',
      });
    }

    return items.sort((a, b) => b.timestampMs - a.timestampMs);
  }, [
    safeFeePayments,
    safeSavingsTransactions,
    scopedStudentIds,
    studentMap,
    selectedMonth,
    selectedYear,
    matchesSelectedPeriodByDateOrLabel,
  ]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allScopedTransactions.filter((item) => {
      if (typeFilter !== 'all' && item.category !== typeFilter) return false;
      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.className.toLowerCase().includes(q)
      );
    });
  }, [allScopedTransactions, typeFilter, searchQuery]);

  const totalFiltered = filteredTransactions.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / TRANSACTIONS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * TRANSACTIONS_PER_PAGE;
  const endIndex = Math.min(startIndex + TRANSACTIONS_PER_PAGE, totalFiltered);

  const paginatedTransactions = useMemo(
    () => filteredTransactions.slice(startIndex, endIndex),
    [filteredTransactions, startIndex, endIndex]
  );

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* 1. Header & Filter Kelas + Periode */}
      <section
        aria-label="Header Ringkasan Keuangan Sekolah"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Ringkasan Keuangan Sekolah
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
                <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Read-Only</span>
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Pantau arus kas SPP, tabungan siswa, dan kepatuhan administrasi ({selectedPeriodLabel})
            </p>
          </div>
        </div>

        {/* Bar Filter Kelas Ringkas */}
        <div
          role="group"
          aria-label="Filter Kelas Keuangan"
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

        {/* Filter Bulan & Tahun (2 Kolom Sejajar, Tahun 2025-2030) */}
        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <select
              aria-label="Pilih Bulan Keuangan"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(Number(e.target.value));
                setCurrentPage(1);
              }}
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
              aria-label="Pilih Tahun Keuangan"
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(Number(e.target.value));
                setCurrentPage(1);
              }}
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

      {/* 2. Ringkasan Keuangan (Grid 2x2) */}
      <section aria-label="Ringkasan Angka Keuangan" className="grid grid-cols-2 gap-3">
        {/* 1. Total SPP Masuk (Sky) */}
        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-sky-800/60 dark:bg-sky-950/45 dark:shadow-none">
          <p className="text-xs font-semibold text-sky-800 dark:text-sky-200 leading-snug">
            Total SPP Masuk
          </p>
          <p className="mt-1.5 text-[15px] min-[380px]:text-lg font-bold tracking-tight tabular-nums whitespace-nowrap text-sky-700 dark:text-sky-200">
            {formatRupiah(financeMetrics.totalSppMasuk)}
          </p>
        </div>

        {/* 2. Total Setoran Tabungan (Emerald) */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
          <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-200 leading-snug">
            Total Setoran Tabungan
          </p>
          <p className="mt-1.5 text-[15px] min-[380px]:text-lg font-bold tracking-tight tabular-nums whitespace-nowrap text-emerald-700 dark:text-emerald-200">
            {formatRupiah(financeMetrics.totalSetoranTabungan)}
          </p>
        </div>

        {/* 3. Total Penarikan (Amber) */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-amber-800/60 dark:bg-amber-950/45 dark:shadow-none">
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-200 leading-snug">
            Total Penarikan
          </p>
          <p className="mt-1.5 text-[15px] min-[380px]:text-lg font-bold tracking-tight tabular-nums whitespace-nowrap text-amber-700 dark:text-amber-200">
            {formatRupiah(financeMetrics.totalPenarikan)}
          </p>
        </div>

        {/* 4. Total Kas Bersih (Teal/Mint) */}
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-teal-800/60 dark:bg-teal-950/45 dark:shadow-none">
          <p className="text-xs font-semibold text-teal-800 dark:text-teal-200 leading-snug">
            Total Kas Bersih
          </p>
          <p className="mt-1.5 text-[15px] min-[380px]:text-lg font-bold tracking-tight tabular-nums whitespace-nowrap text-teal-700 dark:text-teal-200">
            {formatRupiah(financeMetrics.totalKasBersih)}
          </p>
        </div>
      </section>

      {/* 3. Rekap Kepatuhan SPP per Kelas (Compact Cards) */}
      <section
        aria-label="Rekap Kepatuhan SPP per Kelas"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Rekap Kepatuhan SPP per Kelas
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Persentase pelunasan dan pemasukan SPP ({selectedPeriodLabel})
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div className="space-y-2.5">
          {sppComplianceByClass.map((cls) => {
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
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {cls.clsName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {cls.paidCount} Lunas
                      </span>{' '}
                      &bull;{' '}
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        {cls.pendingCount} Belum Lunas
                      </span>
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-xs sm:text-sm font-bold tabular-nums text-sky-700 dark:text-sky-300 whitespace-nowrap">
                      {formatRupiah(cls.paidAmount)}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                      Total masuk
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center gap-2.5">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] transition-all duration-300"
                      style={{ width: `${cls.compliancePct}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-[11px] font-bold tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    {cls.compliancePct}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Riwayat Transaksi Terbaru (Search + Filter Jenis + Paginasi Bersih) */}
      <section
        aria-label="Riwayat Transaksi Terbaru"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Riwayat Transaksi Terbaru
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Catatan pemasukan SPP dan mutasi tabungan siswa (Read-Only)
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
            <ReceiptText className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        {/* Segmented Tab Mini */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100/90 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'spp', label: 'SPP / Administrasi' },
              { id: 'tabungan', label: 'Tabungan' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setTypeFilter(opt.id);
                setCurrentPage(1);
              }}
              className={`min-h-[36px] rounded-xl px-1.5 py-1 text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap ${
                typeFilter === opt.id
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Kotak Pencarian */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari nama siswa atau keterangan..."
            aria-label="Cari nama siswa atau keterangan"
            className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        {totalFiltered === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-7 text-center space-y-1.5 dark:border-slate-700 dark:bg-slate-800/40">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Belum ada transaksi pada filter ini
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ubah periode, kelas, atau kata kunci pencarian untuk melihat riwayat.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedTransactions.map((item) => {
                const isSpp = item.txSubtype === 'spp';
                const isWithdrawal = item.txSubtype === 'withdrawal';

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isSpp
                            ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300'
                            : isWithdrawal
                              ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {isSpp ? (
                          <Wallet className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <MoneyBagIcon className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                            {item.studentName}
                          </p>
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-600 dark:bg-sky-900/30 dark:text-sky-300">
                            {item.className}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {item.description}
                        </p>
                        <p className="mt-0.5 text-[10px] font-medium tabular-nums text-slate-400 dark:text-slate-500">
                          {item.date} &bull; {item.badgeLabel}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={`text-xs sm:text-sm font-bold tabular-nums whitespace-nowrap ${
                          isWithdrawal
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {isWithdrawal ? '-' : '+'}
                        {formatRupiah(item.amount)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Paginasi 2 Baris Bersih Tanpa Kotak Luar, Outline, atau Shadow */}
            <nav
              aria-label="Navigasi Halaman Riwayat Transaksi Keuangan"
              className="flex flex-col gap-2.5 pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/50 not-italic"
            >
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">
                Menampilkan {startIndex + 1}&ndash;{endIndex} dari {totalFiltered} transaksi &bull; Hal. {safeCurrentPage}/{totalPages}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safeCurrentPage <= 1}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold whitespace-nowrap border shadow-none transition-all ${
                    safeCurrentPage <= 1
                      ? 'border-slate-200/60 bg-slate-50/70 text-slate-400 opacity-50 cursor-not-allowed dark:border-slate-700/60 dark:bg-slate-900/40 dark:text-slate-500'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Sebelumnya</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safeCurrentPage >= totalPages}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold whitespace-nowrap border shadow-none transition-all ${
                    safeCurrentPage >= totalPages
                      ? 'border-slate-200/60 bg-slate-50/70 text-slate-400 opacity-50 cursor-not-allowed dark:border-slate-700/60 dark:bg-slate-900/40 dark:text-slate-500'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </nav>
          </>
        )}
      </section>
    </div>
  );
};
