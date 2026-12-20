import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Megaphone,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useJournalData } from '../../context/JournalDataContext';
import { CLASS_GROUP_OPTIONS } from '../../data/students';
import { formatRupiah } from '../../utils/dateFormat';
import { safeReadStorageJson, safeWriteStorageJson } from '../../utils/safeStorage';

const PRINCIPAL_CLASS_FILTER_KEY = 'jurnal_ceria_principal_class_v1';

function parseDateToMs(dateStr?: string): number {
  if (!dateStr || typeof dateStr !== 'string') return 0;
  const parts = dateStr.split('/').map(Number);
  if (parts.length !== 3) return 0;
  const [day, month, year] = parts;
  if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) {
    return 0;
  }
  return new Date(year, month - 1, day).getTime();
}

interface RecentActivityItem {
  id: string;
  kind: 'announcement' | 'spp' | 'deposit' | 'withdrawal';
  title: string;
  subtitle: string;
  date: string;
  timestampMs: number;
  amount?: number;
}

export const PrincipalDashboard: React.FC = () => {
  const {
    students,
    classOptions,
    feePayments,
    savingsTransactions,
    announcements,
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
  const safeAnnouncements = useMemo(
    () => (Array.isArray(announcements) ? announcements : []),
    [announcements]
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
    const stored = safeReadStorageJson(PRINCIPAL_CLASS_FILTER_KEY);
    if (typeof stored === 'string' && filterOptions.includes(stored)) {
      return stored;
    }
    return 'Semua Kelas';
  });

  const activeClassFilter = filterOptions.includes(selectedClass)
    ? selectedClass
    : 'Semua Kelas';

  const handleSelectClass = (nextClass: string) => {
    setSelectedClass(nextClass);
    safeWriteStorageJson(PRINCIPAL_CLASS_FILTER_KEY, nextClass);
  };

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

  const summaryMetrics = useMemo(() => {
    const totalStudents = scopedStudents.length;
    let boysCount = 0;
    let girlsCount = 0;
    let presentCount = 0;

    for (const st of scopedStudents) {
      if (st.gender === 'P') girlsCount += 1;
      else boysCount += 1;
      if (st.status !== 'absent') presentCount += 1;
    }

    const attendancePercent =
      totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0;

    let sppPaidTotal = 0;
    for (const bill of safeFeePayments) {
      if (!scopedStudentIds.has(bill.studentId || '')) continue;
      if (bill.status === 'paid' && Number.isFinite(bill.amount)) {
        sppPaidTotal += bill.amount;
      }
    }

    let savingsDeposits = 0;
    let savingsWithdrawals = 0;
    for (const tx of safeSavingsTransactions) {
      if (!scopedStudentIds.has(tx.studentId || '')) continue;
      if (!Number.isFinite(tx.amount)) continue;
      if (tx.type === 'deposit') {
        savingsDeposits += tx.amount;
      } else if (tx.type === 'withdrawal') {
        savingsWithdrawals += tx.amount;
      }
    }

    const totalKasSekolah = sppPaidTotal + savingsDeposits - savingsWithdrawals;
    const activeAnnouncementsCount = safeAnnouncements.length;
    const pinnedAnnouncementsCount = safeAnnouncements.filter(
      (a) => Boolean(a.isPinned)
    ).length;

    return {
      totalStudents,
      boysCount,
      girlsCount,
      presentCount,
      attendancePercent,
      totalKasSekolah,
      sppPaidTotal,
      savingsNet: savingsDeposits - savingsWithdrawals,
      activeAnnouncementsCount,
      pinnedAnnouncementsCount,
    };
  }, [
    scopedStudents,
    scopedStudentIds,
    safeFeePayments,
    safeSavingsTransactions,
    safeAnnouncements,
  ]);

  const classSummaries = useMemo(() => {
    return mergedClassList.map((clsName) => {
      const classStudents = safeStudents.filter(
        (s) => (s.className || CLASS_GROUP_OPTIONS[0]) === clsName
      );
      const classIds = new Set(classStudents.map((s) => s.id));
      const total = classStudents.length;
      const present = classStudents.filter((s) => s.status !== 'absent').length;
      const notesCount = classStudents.filter((s) => s.status === 'note').length;
      const absentCount = classStudents.filter((s) => s.status === 'absent').length;
      const attendancePct = total > 0 ? Math.round((present / total) * 100) : 0;

      const classBills = safeFeePayments.filter((b) =>
        classIds.has(b.studentId || '')
      );
      const paidBills = classBills.filter((b) => b.status === 'paid').length;

      let statusLabel = 'Kondusif';
      let statusTone =
        'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60';

      if (total === 0) {
        statusLabel = 'Belum ada siswa';
        statusTone =
          'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
      } else if (absentCount > 0) {
        statusLabel = `${absentCount} Tidak Hadir`;
        statusTone =
          'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60';
      } else if (notesCount > 0) {
        statusLabel = `${notesCount} Catatan Khusus`;
        statusTone =
          'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60';
      }

      return {
        clsName,
        total,
        present,
        attendancePct,
        paidBills,
        totalBills: classBills.length,
        statusLabel,
        statusTone,
      };
    });
  }, [mergedClassList, safeStudents, safeFeePayments]);

  const recentActivities = useMemo<RecentActivityItem[]>(() => {
    const studentNameMap: Record<string, string> = {};
    for (const s of safeStudents) {
      studentNameMap[s.id] = s.fullName || s.name || 'Siswa';
    }

    const items: RecentActivityItem[] = [];

    for (const ann of safeAnnouncements) {
      items.push({
        id: `ann-${ann.id}`,
        kind: 'announcement',
        title: ann.title || 'Pengumuman Sekolah',
        subtitle: `${ann.sender || 'Sekolah'} • Pengumuman`,
        date: ann.date || '-',
        timestampMs: parseDateToMs(ann.date),
      });
    }

    for (const bill of safeFeePayments) {
      if (bill.status !== 'paid') continue;
      if (!scopedStudentIds.has(bill.studentId || '')) continue;
      const studentName =
        studentNameMap[bill.studentId || ''] || bill.studentName || 'Siswa';
      const dateStr = bill.paidDate || bill.dueDate || '-';
      items.push({
        id: `spp-${bill.id}`,
        kind: 'spp',
        title: `SPP Lunas: ${studentName}`,
        subtitle: `${bill.title} (${bill.periodLabel})`,
        date: dateStr,
        timestampMs: parseDateToMs(dateStr),
        amount: bill.amount,
      });
    }

    for (const tx of safeSavingsTransactions) {
      if (!scopedStudentIds.has(tx.studentId || '')) continue;
      const studentName =
        studentNameMap[tx.studentId || ''] || tx.studentName || 'Siswa';
      items.push({
        id: `sav-${tx.id}`,
        kind: tx.type === 'withdrawal' ? 'withdrawal' : 'deposit',
        title: `${tx.type === 'withdrawal' ? 'Penarikan' : 'Setoran'} Tabungan: ${studentName}`,
        subtitle: tx.note || 'Mutasi tabungan siswa',
        date: tx.date || '-',
        timestampMs: parseDateToMs(tx.date),
        amount: tx.amount,
      });
    }

    return items
      .sort((a, b) => b.timestampMs - a.timestampMs)
      .slice(0, 5);
  }, [
    safeStudents,
    safeAnnouncements,
    safeFeePayments,
    safeSavingsTransactions,
    scopedStudentIds,
  ]);

  const schoolName = schoolProfile?.schoolName || 'PAUD Ceria';
  const academicYear = schoolProfile?.academicYear || '2026/2027';

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* Header Ringkas + Filter Kelas Global */}
      <section
        aria-label="Ringkasan Eksekutif Kepala Sekolah"
        className="space-y-3"
      >
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] p-4 sm:p-5 text-white shadow-md shadow-purple-500/20 dark:from-slate-800 dark:via-purple-950/75 dark:to-rose-950/65 dark:shadow-none">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/15 blur-2xl"
          />
          <div className="relative z-10 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Mode Pengawasan (Read-Only)</span>
              </span>
              <span className="text-[11px] font-medium text-white/85 tabular-nums">
                TA {academicYear}
              </span>
            </div>

            <div>
              <h2 className="text-base sm:text-lg font-bold leading-snug text-white">
                Selamat Datang, Ibu/Bapak Kepala Sekolah
              </h2>
              <p className="mt-0.5 text-xs text-white/90">
                Pantau kehadiran, kas sekolah, dan aktivitas kelas {schoolName} secara real-time.
              </p>
            </div>
          </div>
        </div>

        {/* Filter Kelas Global Ringkas */}
        <div
          role="group"
          aria-label="Filter Kelas Kepala Sekolah"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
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
                    : 'border border-slate-200/80 bg-white/90 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {cOpt}
              </button>
            );
          })}
        </div>
      </section>

      {/* Grid 2x2 Kartu Ringkasan Utama */}
      <section
        aria-label="Metrik Utama Sekolah"
        className="grid grid-cols-2 gap-3"
      >
        {/* 1. Total Siswa (Sky) */}
        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-sky-800/60 dark:bg-sky-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-800 dark:text-sky-200">
              Total Siswa
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-900/60 dark:text-sky-300">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryMetrics.totalStudents} Siswa
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-sky-700/90 dark:text-sky-300/85 truncate">
            {summaryMetrics.boysCount} L &bull; {summaryMetrics.girlsCount} P
          </p>
        </div>

        {/* 2. Kehadiran Hari Ini (Emerald) */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              Kehadiran Hari Ini
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryMetrics.attendancePercent}%
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-700/90 dark:text-emerald-300/85 truncate">
            {summaryMetrics.presentCount}/{summaryMetrics.totalStudents} siswa hadir
          </p>
        </div>

        {/* 3. Total Kas Sekolah (Teal/Mint) */}
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-teal-800/60 dark:bg-teal-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Total Kas Sekolah
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-900/60 dark:text-teal-300">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-base sm:text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {formatRupiah(summaryMetrics.totalKasSekolah)}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-teal-700/90 dark:text-teal-300/85 truncate">
            SPP + Tabungan Netto
          </p>
        </div>

        {/* 4. Pengumuman Aktif (Amber) */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-amber-800/60 dark:bg-amber-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">
              Pengumuman Aktif
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-300">
              <Megaphone className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryMetrics.activeAnnouncementsCount} Info
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-amber-700/90 dark:text-amber-300/85 truncate">
            {summaryMetrics.pinnedAnnouncementsCount > 0
              ? `${summaryMetrics.pinnedAnnouncementsCount} info disematkan`
              : 'Pengumuman sekolah aktif'}
          </p>
        </div>
      </section>

      {/* Kartu Ringkasan per Kelas (Compact List) */}
      <section
        aria-label="Ringkasan per Kelompok Kelas"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Ringkasan per Kelas
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Jumlah siswa, kehadiran harian, dan status kelompok belajar
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div className="space-y-2">
          {classSummaries.map((cls) => {
            const isSelected = activeClassFilter === cls.clsName;
            return (
              <button
                key={cls.clsName}
                type="button"
                onClick={() =>
                  handleSelectClass(isSelected ? 'Semua Kelas' : cls.clsName)
                }
                className={`w-full flex items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all ${
                  isSelected
                    ? 'border-teal-300 bg-teal-50/60 dark:border-teal-700 dark:bg-teal-950/40'
                    : 'border-slate-100 bg-white/90 hover:border-teal-200 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-teal-700/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {cls.clsName}
                    </span>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                      {cls.total} Siswa
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Hadir {cls.present}/{cls.total} ({cls.attendancePct}%) &bull; {cls.paidBills}/{cls.totalBills} tagihan lunas
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap ${cls.statusTone}`}
                >
                  {cls.statusLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Kartu Aktivitas Terbaru */}
      <section
        aria-label="Aktivitas Terbaru Sekolah"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Aktivitas Terbaru
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Ringkasan pengumuman dan mutasi keuangan sekolah terkini
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        {recentActivities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-center dark:border-slate-700 dark:bg-slate-800/40">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Belum ada aktivitas terbaru untuk filter ini
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentActivities.map((item) => {
              const isAnnouncement = item.kind === 'announcement';
              const isWithdrawal = item.kind === 'withdrawal';
              const isSpp = item.kind === 'spp';

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isAnnouncement
                          ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300'
                          : isSpp
                            ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300'
                            : isWithdrawal
                              ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {isAnnouncement ? (
                        <Megaphone className="h-4 w-4" aria-hidden="true" />
                      ) : isSpp ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : isWithdrawal ? (
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {typeof item.amount === 'number' && (
                      <p
                        className={`text-xs sm:text-sm font-bold tabular-nums whitespace-nowrap ${
                          isWithdrawal
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {isWithdrawal ? '-' : '+'}
                        {formatRupiah(item.amount)}
                      </p>
                    )}
                    <p className="text-[10px] font-medium tabular-nums text-slate-400 dark:text-slate-500">
                      {item.date}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
