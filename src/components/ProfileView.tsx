import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import { SchoolProfileConfig } from '../types/journal';

interface ProfileViewProps {
  profile: SchoolProfileConfig;
  activeClass?: string;
  onSaveProfile: (updated: SchoolProfileConfig) => void;
  onBack?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  activeClass = 'Kel. Bintang Kejora',
  onSaveProfile,
  onBack,
}) => {
  const [pinLockEnabled, setPinLockEnabled] = useState(profile.pinLockEnabled);
  const [teacherPin, setTeacherPin] = useState(profile.teacherPin);
  const [adminContact, setAdminContact] = useState(profile.adminContact);
  const [showPin, setShowPin] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setPinLockEnabled(profile.pinLockEnabled);
    setTeacherPin(profile.teacherPin);
    setAdminContact(profile.adminContact);
  }, [profile.pinLockEnabled, profile.teacherPin, profile.adminContact]);

  const resolvedClassName = activeClass.trim() || 'Kel. Bintang Kejora';
  const resolvedSchoolName = profile.schoolName?.trim() || 'TK. HARAPAN BUNDA';

  const hasUnsavedChanges =
    pinLockEnabled !== profile.pinLockEnabled ||
    teacherPin !== profile.teacherPin ||
    adminContact !== profile.adminContact;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (pinLockEnabled && teacherPin.length !== 6) {
      setValidationError('PIN Mode Guru harus terdiri dari 6 digit angka.');
      return;
    }

    setValidationError(null);
    onSaveProfile({
      ...profile,
      schoolName: resolvedSchoolName,
      className: resolvedClassName,
      pinLockEnabled,
      teacherPin: pinLockEnabled ? teacherPin : '',
      adminContact: adminContact.trim(),
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 pb-24 not-italic">
      {/* Header Ringkas dengan Tombol Kembali */}
      <section className="rounded-3xl border border-white/80 bg-gradient-to-br from-sky-500/10 via-purple-400/10 to-rose-500/10 p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800/80 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45 dark:shadow-none">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/90 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs transition-colors hover:border-purple-200 hover:bg-white hover:text-indigo-700 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:border-purple-500 dark:hover:text-purple-200"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Kembali</span>
          </button>
        )}

        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight dark:text-slate-100">
              Konfigurasi Akses Login
            </h2>
            <p className="mt-0.5 truncate text-xs font-medium text-sky-700 dark:text-teal-300">
              {resolvedSchoolName} • {resolvedClassName}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Atur kunci PIN Mode Guru dan keamanan akses akun Anda
            </p>
          </div>
        </div>
      </section>

      {/* Kartu Pengaturan Konfigurasi Akses Login */}
      <section
        data-tour="guru-kelas-security"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] space-y-3.5 dark:border-slate-800/80 dark:bg-slate-900/85 dark:shadow-none"
      >
        {/* Toggle Kunci PIN Mode Guru */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 px-3.5 py-3 dark:border-slate-700/80 dark:bg-slate-800/60">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Kunci PIN Mode Guru
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Minta PIN 6 digit saat membuka Portal Guru
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={pinLockEnabled}
            aria-label="Kunci PIN Mode Guru"
            onClick={() => {
              setPinLockEnabled((prev) => !prev);
              setValidationError(null);
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors ${
              pinLockEnabled
                ? 'bg-teal-500 dark:bg-teal-500'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                pinLockEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {pinLockEnabled && (
          <div>
            <label
              htmlFor="profile-teacher-pin"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              PIN 6 Digit
            </label>
            <div className="relative flex items-center">
              <input
                id="profile-teacher-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                autoComplete="off"
                value={teacherPin}
                onChange={(e) => {
                  const digitsOnly = e.target.value
                    .replace(/\D/g, '')
                    .slice(0, 6);
                  setTeacherPin(digitsOnly);
                  setValidationError(null);
                }}
                placeholder="Masukkan 6 digit angka"
                className="min-h-[44px] w-full rounded-2xl border border-slate-200/90 bg-white pl-3.5 pr-12 text-sm font-semibold tracking-widest tabular-nums text-slate-900 placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:ring-teal-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                className="absolute right-1.5 flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
              >
                {showPin ? (
                  <EyeOff className="h-4.5 w-4.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-4.5 w-4.5" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              {teacherPin.length}/6 digit terisi
            </p>
          </div>
        )}

        <div>
          <label
            htmlFor="profile-admin-contact"
            className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            No. WhatsApp Wali Kelas (Opsional)
          </label>
          <input
            id="profile-admin-contact"
            type="tel"
            value={adminContact}
            onChange={(e) => setAdminContact(e.target.value)}
            placeholder="+62 812-3456-7890"
            className="min-h-[44px] w-full rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:ring-teal-500/20"
          />
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Digunakan sebagai kontak resmi wali kelas dan keamanan sinkronisasi akun login.
          </p>
        </div>

        <div className="rounded-2xl border border-sky-100 bg-sky-50/75 px-3.5 py-2.5 text-[11px] leading-relaxed text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200">
          Pengelolaan profil kelas, daftar siswa, dan daftar guru kini terpusat di{' '}
          <span className="font-bold">Portal Admin Utama</span>.
        </div>
      </section>

      {validationError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300"
        >
          {validationError}
        </div>
      )}

      {/* Tombol Simpan Full-Width */}
      <button
        type="submit"
        data-tour="guru-kelas-save"
        className="w-full justify-center bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white rounded-2xl py-3 px-4 font-semibold text-sm shadow-sm shadow-purple-200/45 hover:opacity-95 active:scale-[0.99] transition flex items-center gap-2 not-italic dark:shadow-none"
      >
        <Check className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
        <span>Simpan Pengaturan Akses</span>
        {hasUnsavedChanges && (
          <span
            className="h-2 w-2 rounded-full bg-amber-300 ring-2 ring-white/60"
            aria-label="Ada perubahan belum disimpan"
          />
        )}
      </button>
    </form>
  );
};
