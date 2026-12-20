import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  Download,
  HardDrive,
  RefreshCw,
  RotateCcw,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { useJournalData } from '../../context/JournalDataContext';

const ACADEMIC_YEAR_OPTIONS = [
  '2025/2026',
  '2026/2027',
  '2027/2028',
  '2028/2029',
  '2029/2030',
];

function measureStorageSizeKB(): { formatted: string; keyCount: number } {
  if (typeof window === 'undefined') {
    return { formatted: '0 KB', keyCount: 0 };
  }
  try {
    const storage = window.localStorage;
    if (!storage) return { formatted: '0 KB', keyCount: 0 };
    let totalBytes = 0;
    const keyCount = storage.length;
    for (let i = 0; i < keyCount; i += 1) {
      const key = storage.key(i);
      if (!key) continue;
      const value = storage.getItem(key) ?? '';
      totalBytes += (key.length + value.length) * 2;
    }
    const kb = totalBytes / 1024;
    const formatted =
      kb < 1
        ? `${totalBytes} B`
        : kb >= 1024
          ? `${(kb / 1024).toFixed(2)} MB`
          : `${kb.toFixed(1)} KB`;
    return { formatted, keyCount };
  } catch {
    return { formatted: '0 KB', keyCount: 0 };
  }
}

export const AdminSettings: React.FC = () => {
  const {
    students,
    feePayments,
    savingsTransactions,
    announcements,
    managedUsers,
    managedClasses,
    schoolProfile,
    financeConfig,
    saveSchoolProfile,
    exportBackupSnapshot,
    importBackupSnapshot,
    resetAllSimulationData,
  } = useJournalData();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Feedback banner
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showBanner = (type: 'success' | 'error', message: string) => {
    setBanner({ type, message });
    window.setTimeout(() => {
      setBanner((prev) => (prev?.message === message ? null : prev));
    }, 4200);
  };

  // Identitas & Profil Sekolah
  const [schoolName, setSchoolName] = useState(
    schoolProfile.schoolName || 'TK. HARAPAN BUNDA'
  );
  const [npsn, setNpsn] = useState(schoolProfile.npsn || '');
  const [address, setAddress] = useState(schoolProfile.address || '');
  const [principalName, setPrincipalName] = useState(
    schoolProfile.principalName || ''
  );
  const [adminContact, setAdminContact] = useState(
    schoolProfile.adminContact || ''
  );
  const [profileError, setProfileError] = useState('');

  // Tahun Ajaran & Semester Aktif
  const [academicYear, setAcademicYear] = useState(
    ACADEMIC_YEAR_OPTIONS.includes(schoolProfile.academicYear)
      ? schoolProfile.academicYear
      : '2026/2027'
  );
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>(
    schoolProfile.semester === 'Genap' ? 'Genap' : 'Ganjil'
  );

  // Modal konfirmasi Reset Data Simulasi
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  // Version counter untuk memperbarui kalkulasi ukuran localStorage setelah backup/restore/reset
  const [storageRefreshTick, setStorageRefreshTick] = useState(0);

  useEffect(() => {
    setSchoolName(schoolProfile.schoolName || 'TK. HARAPAN BUNDA');
    setNpsn(schoolProfile.npsn || '');
    setAddress(schoolProfile.address || '');
    setPrincipalName(schoolProfile.principalName || '');
    setAdminContact(schoolProfile.adminContact || '');
    setAcademicYear(
      ACADEMIC_YEAR_OPTIONS.includes(schoolProfile.academicYear)
        ? schoolProfile.academicYear
        : '2026/2027'
    );
    setSemester(schoolProfile.semester === 'Genap' ? 'Genap' : 'Ganjil');
  }, [schoolProfile]);

  const storageInfo = useMemo(() => {
    return measureStorageSizeKB();
  }, [
    students.length,
    feePayments.length,
    savingsTransactions.length,
    announcements.length,
    managedUsers.length,
    managedClasses.length,
    schoolProfile,
    financeConfig,
    storageRefreshTick,
  ]);

  const handleSaveSchoolProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = schoolName.trim();
    if (!cleanName) {
      setProfileError('Nama sekolah wajib diisi.');
      return;
    }

    setProfileError('');
    saveSchoolProfile({
      ...schoolProfile,
      schoolName: cleanName,
      npsn: npsn.trim(),
      address: address.trim(),
      principalName: principalName.trim(),
      adminContact: adminContact.trim(),
    });
    setStorageRefreshTick((n) => n + 1);
    showBanner('success', 'Profil & identitas sekolah berhasil disimpan.');
  };

  const handleApplyActivePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    saveSchoolProfile({
      ...schoolProfile,
      academicYear,
      semester,
    });
    setStorageRefreshTick((n) => n + 1);
    showBanner(
      'success',
      `Periode aktif diperbarui: TA ${academicYear} (Semester ${semester}).`
    );
  };

  const handleDownloadBackup = () => {
    try {
      const snapshot = exportBackupSnapshot();
      const jsonString = JSON.stringify(snapshot, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const fileName = `backup-jurnal-ceria-${yyyy}-${mm}-${dd}.json`;

      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      showBanner('success', `Berkas backup "${fileName}" berhasil diunduh.`);
    } catch {
      showBanner('error', 'Gagal membuat berkas backup JSON.');
    }
  };

  const handleTriggerImport = () => {
    fileInputRef.current?.click();
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        if (!text.trim()) {
          showBanner('error', 'Berkas JSON kosong dan tidak dapat dipulihkan.');
          return;
        }
        const parsed = JSON.parse(text) as unknown;
        const result = importBackupSnapshot(parsed);
        if (!result.ok) {
          showBanner(
            'error',
            result.error || 'Format berkas backup tidak valid.'
          );
          return;
        }
        setStorageRefreshTick((n) => n + 1);
        showBanner(
          'success',
          result.summary || 'Data backup berhasil dipulihkan ke aplikasi.'
        );
      } catch {
        showBanner(
          'error',
          'Gagal membaca berkas JSON. Pastikan struktur berkas valid dan tidak rusak.'
        );
      }
    };
    reader.onerror = () => {
      showBanner('error', 'Tidak dapat membaca berkas yang dipilih.');
    };
    reader.readAsText(file);
  };

  const handleConfirmReset = () => {
    resetAllSimulationData();
    setIsResetModalOpen(false);
    setStorageRefreshTick((n) => n + 1);
    showBanner(
      'success',
      'Seluruh data simulasi telah dikembalikan ke setelan awal.'
    );
  };

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* 1. Header */}
      <section
        aria-label="Header Pengaturan Sistem dan Sekolah"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
              Pengaturan Sistem &amp; Sekolah
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Kelola identitas sekolah, tahun ajaran, backup JSON, dan pemeliharaan data
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
            <Settings className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
        </div>

        {banner && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold ${
              banner.type === 'error'
                ? 'border-rose-200/90 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300'
                : 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}
          >
            {banner.type === 'error' ? (
              <AlertTriangle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <span>{banner.message}</span>
          </div>
        )}
      </section>

      {/* Info Sistem Ringkas (Grid 2x2) */}
      <section
        aria-label="Ringkasan Info Sistem"
        className="grid grid-cols-2 gap-3"
      >
        {/* 1. Tahun Ajaran (Sky) */}
        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-sky-800/60 dark:bg-sky-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-800 dark:text-sky-200">
              Tahun Ajaran
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-900/60 dark:text-sky-300">
              <Calendar className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-base sm:text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {schoolProfile.academicYear || '2026/2027'}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-sky-700/90 dark:text-sky-300/85 truncate">
            Periode aktif berjalan
          </p>
        </div>

        {/* 2. Semester Aktif (Teal/Mint) */}
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-teal-800/60 dark:bg-teal-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Semester Aktif
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-900/60 dark:text-teal-300">
              <CalendarRange className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-base sm:text-lg font-bold text-slate-900 dark:text-white whitespace-nowrap">
            {schoolProfile.semester || 'Ganjil'}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-teal-700/90 dark:text-teal-300/85 truncate">
            Berlaku di semua portal
          </p>
        </div>

        {/* 3. Ukuran Data (Emerald) */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              Ukuran Data
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300">
              <HardDrive className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-base sm:text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {storageInfo.formatted}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-700/90 dark:text-emerald-300/85 truncate tabular-nums">
            {storageInfo.keyCount} kunci localStorage
          </p>
        </div>

        {/* 4. Status Sinkron (Amber) */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-amber-800/60 dark:bg-amber-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">
              Status Sinkron
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-300">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-base sm:text-lg font-bold text-slate-900 dark:text-white whitespace-nowrap">
            Tersinkron
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-amber-700/90 dark:text-amber-300/85 truncate">
            Single Source of Truth
          </p>
        </div>
      </section>

      {/* 2. Identitas & Profil Sekolah */}
      <section
        aria-label="Identitas dan Profil Sekolah"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Identitas &amp; Profil Sekolah
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Digunakan pada header aplikasi dan kop resmi cetakan PDF/A4
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <form onSubmit={handleSaveSchoolProfile} className="space-y-3">
          <div>
            <label
              htmlFor="admin-settings-school-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Nama Sekolah
            </label>
            <input
              id="admin-settings-school-name"
              type="text"
              value={schoolName}
              onChange={(e) => {
                setSchoolName(e.target.value);
                setProfileError('');
              }}
              placeholder="Masukkan nama sekolah"
              className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="admin-settings-npsn"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                NPSN / Kode Sekolah
              </label>
              <input
                id="admin-settings-npsn"
                type="text"
                value={npsn}
                onChange={(e) => setNpsn(e.target.value)}
                placeholder="Masukkan NPSN"
                className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="admin-settings-phone"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                No. Telepon / WhatsApp Sekolah
              </label>
              <input
                id="admin-settings-phone"
                type="tel"
                inputMode="tel"
                value={adminContact}
                onChange={(e) => setAdminContact(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-settings-principal"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Nama Kepala Sekolah
            </label>
            <input
              id="admin-settings-principal"
              type="text"
              value={principalName}
              onChange={(e) => setPrincipalName(e.target.value)}
              placeholder="Masukkan nama kepala sekolah"
              className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div>
            <label
              htmlFor="admin-settings-address"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Alamat Lengkap
            </label>
            <textarea
              id="admin-settings-address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Masukkan alamat lengkap sekolah"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          {profileError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
              {profileError}
            </p>
          )}

          <button
            type="submit"
            className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 active:scale-[0.99]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Simpan Profil Sekolah</span>
          </button>
        </form>
      </section>

      {/* 3. Tahun Ajaran & Semester Aktif */}
      <section
        aria-label="Tahun Ajaran dan Semester Aktif"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Tahun Ajaran &amp; Semester Aktif
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Acuan periode akademik di seluruh laporan &amp; dasbor
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
            <CalendarRange className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <form onSubmit={handleApplyActivePeriod} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="admin-settings-year"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Tahun Ajaran
              </label>
              <div className="relative">
                <select
                  id="admin-settings-year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold tabular-nums text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {ACADEMIC_YEAR_OPTIONS.map((yr) => (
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

            <div>
              <label
                htmlFor="admin-settings-semester"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Semester
              </label>
              <div className="relative">
                <select
                  id="admin-settings-semester"
                  value={semester}
                  onChange={(e) =>
                    setSemester(e.target.value as 'Ganjil' | 'Genap')
                  }
                  className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-teal-300 bg-teal-50/90 px-4 py-2.5 text-xs sm:text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-100/80 active:scale-[0.99] dark:border-teal-700/70 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
          >
            <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Terapkan Periode Aktif</span>
          </button>
        </form>
      </section>

      {/* 4. Backup & Restore Data (JSON) */}
      <section
        aria-label="Backup dan Restore Data JSON"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Backup &amp; Restore Data (JSON)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Simpan cadangan berkala atau pulihkan seluruh data aplikasi dari berkas .json
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
            <HardDrive className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportFileChange}
          className="hidden"
          aria-hidden="true"
        />

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 active:scale-[0.99]"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Unduh Backup Data (.json)</span>
          </button>

          <button
            type="button"
            onClick={handleTriggerImport}
            className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-sky-50/85 px-4 py-2.5 text-xs sm:text-sm font-semibold text-sky-700 transition-colors hover:bg-sky-100 active:scale-[0.99] dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
          >
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Pulihkan / Import Backup (.json)</span>
          </button>
        </div>
      </section>

      {/* 5. Zona Pemeliharaan / Reset Data Simulasi */}
      <section
        aria-label="Zona Pemeliharaan Reset Data Simulasi"
        className="rounded-3xl border border-rose-200/90 bg-rose-50/75 p-4 space-y-3 dark:border-rose-900/70 dark:bg-rose-950/35"
      >
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-900/60 dark:text-rose-300">
            <AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-rose-800 dark:text-rose-200">
              Zona Pemeliharaan / Reset Data
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-rose-700/90 dark:text-rose-300/90">
              Tindakan ini akan menghapus data yang tersimpan di peramban dan mengembalikan seluruh siswa, kelas, pengguna, keuangan, serta pengumuman ke setelan awal simulasi.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsResetModalOpen(true)}
          className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-rose-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100/70 active:scale-[0.99] dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-300 dark:hover:bg-rose-900/60"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Reset Data Simulasi</span>
        </button>
      </section>

      {/* Modal Konfirmasi Reset Data Simulasi */}
      {isResetModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-reset-modal-title"
            onClick={() => setIsResetModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl space-y-4 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95 not-italic"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/80 dark:text-rose-300">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3
                      id="admin-reset-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      Reset Data Simulasi?
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tindakan tidak dapat dibatalkan
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  aria-label="Tutup modal konfirmasi reset"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Seluruh perubahan lokal akan dihapus dan digantikan kembali dengan data simulasi awal Jurnal Ceria. Pastikan Anda sudah mengunduh backup JSON jika masih diperlukan.
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[44px] rounded-2xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 active:scale-[0.99]"
                >
                  Ya, Reset Data
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
