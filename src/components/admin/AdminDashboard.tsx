import React, { useMemo } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  HardDrive,
  Megaphone,
  School,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useJournalData } from '../../context/JournalDataContext';
import { CLASS_GROUP_OPTIONS } from '../../data/students';
import { AdminTab } from '../../types/journal';

interface AdminDashboardProps {
  onNavigateTab: (tab: AdminTab) => void;
}

interface StorageStats {
  totalBytes: number;
  appKeysCount: number;
  totalKeysCount: number;
  isAvailable: boolean;
}

function measureLocalStorageUsage(): StorageStats {
  if (typeof window === 'undefined') {
    return {
      totalBytes: 0,
      appKeysCount: 0,
      totalKeysCount: 0,
      isAvailable: false,
    };
  }

  try {
    const storage = window.localStorage;
    if (!storage) {
      return {
        totalBytes: 0,
        appKeysCount: 0,
        totalKeysCount: 0,
        isAvailable: false,
      };
    }

    let totalBytes = 0;
    let appKeysCount = 0;
    const totalKeysCount = storage.length;

    for (let i = 0; i < totalKeysCount; i += 1) {
      const key = storage.key(i);
      if (!key) continue;
      const value = storage.getItem(key) ?? '';
      totalBytes += (key.length + value.length) * 2;
      if (key.startsWith('jurnal_ceria') || key.startsWith('jurnal-ceria')) {
        appKeysCount += 1;
      }
    }

    return {
      totalBytes,
      appKeysCount,
      totalKeysCount,
      isAvailable: true,
    };
  } catch {
    return {
      totalBytes: 0,
      appKeysCount: 0,
      totalKeysCount: 0,
      isAvailable: false,
    };
  }
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onNavigateTab,
}) => {
  const {
    students,
    classOptions,
    announcements,
    feePayments,
    savingsTransactions,
    schoolProfile,
    managedUsers,
  } = useJournalData();

  const safeStudents = useMemo(
    () => (Array.isArray(students) ? students : []),
    [students]
  );

  const safeAnnouncements = useMemo(
    () => (Array.isArray(announcements) ? announcements : []),
    [announcements]
  );

  const safeFeePayments = useMemo(
    () => (Array.isArray(feePayments) ? feePayments : []),
    [feePayments]
  );

  const safeSavingsTransactions = useMemo(
    () => (Array.isArray(savingsTransactions) ? savingsTransactions : []),
    [savingsTransactions]
  );

  const safeManagedUsers = useMemo(
    () => (Array.isArray(managedUsers) ? managedUsers : []),
    [managedUsers]
  );

  const mergedClasses = useMemo(() => {
    const merged = new Set<string>();
    if (Array.isArray(classOptions)) {
      for (const cls of classOptions) {
        if (typeof cls === 'string' && cls.trim()) {
          merged.add(cls.trim());
        }
      }
    }
    for (const student of safeStudents) {
      if (typeof student.className === 'string' && student.className.trim()) {
        merged.add(student.className.trim());
      }
    }
    if (merged.size === 0) {
      return [...CLASS_GROUP_OPTIONS];
    }
    return Array.from(merged);
  }, [classOptions, safeStudents]);

  const metrics = useMemo(() => {
    const totalStudents = safeStudents.length;
    let boysCount = 0;
    let girlsCount = 0;

    for (const student of safeStudents) {
      if (student.gender === 'P') girlsCount += 1;
      else boysCount += 1;
    }

    const totalAccounts = safeManagedUsers.length;
    const activeAccountsCount = safeManagedUsers.filter((u) => u.isActive).length;
    const totalClasses = mergedClasses.length;
    const activeAnnouncements = safeAnnouncements.length;
    const pinnedAnnouncements = safeAnnouncements.filter((a) =>
      Boolean(a.isPinned)
    ).length;

    return {
      totalStudents,
      boysCount,
      girlsCount,
      totalClasses,
      totalAccounts,
      activeAccountsCount,
      activeAnnouncements,
      pinnedAnnouncements,
    };
  }, [
    safeStudents,
    safeManagedUsers,
    mergedClasses.length,
    safeAnnouncements,
  ]);

  const storageStats = useMemo(() => {
    const stats = measureLocalStorageUsage();
    const kb = stats.totalBytes / 1024;
    const formattedSize =
      kb < 1
        ? `${stats.totalBytes} B`
        : kb >= 1024
          ? `${(kb / 1024).toFixed(2)} MB`
          : `${kb.toFixed(1)} KB`;
    return {
      ...stats,
      formattedSize,
    };
  }, [
    safeStudents.length,
    safeAnnouncements.length,
    safeFeePayments.length,
    safeSavingsTransactions.length,
    safeManagedUsers.length,
  ]);

  const schoolName = schoolProfile?.schoolName || 'PAUD Ceria';
  const academicYear = schoolProfile?.academicYear || '2026/2027';

  const quickShortcuts: {
    id: AdminTab;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
    cardTone: string;
    iconTone: string;
    arrowTone: string;
  }[] = [
    {
      id: 'pengguna',
      title: 'Kelola Pengguna',
      subtitle: 'Akun guru, staf & wali',
      icon: Users,
      cardTone:
        'border-sky-200/80 bg-sky-50/75 hover:border-sky-300 hover:bg-sky-50 dark:border-sky-800/60 dark:bg-sky-950/35 dark:hover:border-sky-700',
      iconTone:
        'bg-sky-100 text-sky-600 dark:bg-sky-900/60 dark:text-sky-300',
      arrowTone: 'text-sky-500 dark:text-sky-400',
    },
    {
      id: 'kelas',
      title: 'Kelola Kelas & Siswa',
      subtitle: 'Rombel & data induk',
      icon: School,
      cardTone:
        'border-teal-200/80 bg-teal-50/75 hover:border-teal-300 hover:bg-teal-50 dark:border-teal-800/60 dark:bg-teal-950/35 dark:hover:border-teal-700',
      iconTone:
        'bg-teal-100 text-teal-600 dark:bg-teal-900/60 dark:text-teal-300',
      arrowTone: 'text-teal-500 dark:text-teal-400',
    },
    {
      id: 'keuangan',
      title: 'Tarif & Kuitansi',
      subtitle: 'Master biaya & format',
      icon: Wallet,
      cardTone:
        'border-emerald-200/80 bg-emerald-50/75 hover:border-emerald-300 hover:bg-emerald-50 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:hover:border-emerald-700',
      iconTone:
        'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300',
      arrowTone: 'text-emerald-500 dark:text-emerald-400',
    },
    {
      id: 'pengaturan',
      title: 'Pengaturan & Backup',
      subtitle: 'Profil sekolah & cadangan',
      icon: Settings,
      cardTone:
        'border-amber-200/80 bg-amber-50/75 hover:border-amber-300 hover:bg-amber-50 dark:border-amber-800/60 dark:bg-amber-950/35 dark:hover:border-amber-700',
      iconTone:
        'bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-300',
      arrowTone: 'text-amber-500 dark:text-amber-400',
    },
  ];

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* Header Ringkas Admin Utama */}
      <section aria-label="Pusat Kendali Admin Utama">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] p-4 sm:p-5 text-white shadow-md shadow-purple-500/20 dark:from-slate-800 dark:via-purple-950/75 dark:to-rose-950/65 dark:shadow-none">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/15 blur-2xl"
          />
          <div className="relative z-10 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Superadmin &bull; Pusat Kendali</span>
              </span>
              <span className="text-[11px] font-medium text-white/85 tabular-nums">
                TA {academicYear}
              </span>
            </div>

            <div>
              <h2 className="text-base sm:text-lg font-bold leading-snug text-white">
                Selamat Datang, Admin Utama
              </h2>
              <p className="mt-0.5 text-xs text-white/90">
                Kelola data induk, akun peran, dan sinkronisasi pusat {schoolName} dalam satu panel.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Grid 2x2 Kartu Ringkasan Sistem */}
      <section
        aria-label="Ringkasan Data Sistem"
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
            {metrics.totalStudents} Siswa
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-sky-700/90 dark:text-sky-300/85 truncate">
            {metrics.boysCount} L &bull; {metrics.girlsCount} P terdaftar
          </p>
        </div>

        {/* 2. Total Kelas (Teal/Mint) */}
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-teal-800/60 dark:bg-teal-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Total Kelas
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-900/60 dark:text-teal-300">
              <School className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {metrics.totalClasses} Kelas
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-teal-700/90 dark:text-teal-300/85 truncate">
            Kelompok belajar aktif
          </p>
        </div>

        {/* 3. Total Akun (Emerald) */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              Total Akun
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {metrics.totalAccounts} Akun
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-700/90 dark:text-emerald-300/85 truncate">
            {metrics.activeAccountsCount} aktif &bull; Guru, Staf, Wali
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
            {metrics.activeAnnouncements} Info
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-amber-700/90 dark:text-amber-300/85 truncate">
            {metrics.pinnedAnnouncements > 0
              ? `${metrics.pinnedAnnouncements} info disematkan`
              : 'Papan info terpublikasi'}
          </p>
        </div>
      </section>

      {/* Pintasan Manajemen Cepat (Grid 2x2) */}
      <section
        aria-label="Pintasan Manajemen Cepat"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            Pintasan Manajemen Cepat
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Akses langsung modul administrasi utama aplikasi
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {quickShortcuts.map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <button
                key={shortcut.id}
                type="button"
                onClick={() => onNavigateTab(shortcut.id)}
                className={`group flex min-h-[84px] flex-col justify-between rounded-2xl border p-3.5 text-left transition-all active:scale-[0.98] ${shortcut.cardTone}`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${shortcut.iconTone}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden={true} />
                  </span>
                  <ArrowRight
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${shortcut.arrowTone}`}
                    aria-hidden={true}
                  />
                </div>
                <div className="mt-2.5 min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">
                    {shortcut.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {shortcut.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Status Sistem & Penyimpanan */}
      <section
        aria-label="Status Sistem dan Penyimpanan"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Status Sistem & Penyimpanan
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Kondisi sinkronisasi data pusat dan memori peramban
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 whitespace-nowrap dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Aktif &amp; Tersinkron</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/75 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-900/60 dark:text-teal-300">
              <Database className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Satu Sumber Data Pusat
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {safeFeePayments.length} tagihan &bull; {safeSavingsTransactions.length} mutasi tabungan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/75 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-900/60 dark:text-sky-300">
              <HardDrive className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Penyimpanan Lokal (localStorage)
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {storageStats.isAvailable
                  ? `Terpakai ~${storageStats.formattedSize} (${storageStats.totalKeysCount} kunci data)`
                  : 'Penyimpanan lokal tidak tersedia'}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
