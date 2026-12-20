import React, { useEffect, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Lock,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { ParentAccountConfig, StudentRecord } from '../types/journal';

interface ParentAccountModalProps {
  isOpen: boolean;
  student: StudentRecord;
  className: string;
  account: ParentAccountConfig;
  onClose: () => void;
  onSave: (updated: ParentAccountConfig) => void;
}

export const ParentAccountModal: React.FC<ParentAccountModalProps> = ({
  isOpen,
  student,
  className,
  account,
  onClose,
  onSave,
}) => {
  const [parentName, setParentName] = useState(account.parentName);
  const [whatsappNumber, setWhatsappNumber] = useState(account.whatsappNumber);
  const [pinLockEnabled, setPinLockEnabled] = useState(account.pinLockEnabled);
  const [parentPin, setParentPin] = useState(account.parentPin);
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setParentName(account.parentName || student.parentName);
    setWhatsappNumber(account.whatsappNumber);
    setPinLockEnabled(account.pinLockEnabled);
    setParentPin(account.parentPin);
    setShowPin(false);
    setErrorMsg(null);
  }, [isOpen, account, student.parentName]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = parentName.trim();
    const trimmedWa = whatsappNumber.trim();
    const cleanPin = parentPin.replace(/\D/g, '').slice(0, 6);

    if (!trimmedName) {
      setErrorMsg('Nama wali murid tidak boleh kosong.');
      return;
    }

    if (trimmedWa) {
      const digitsOnly = trimmedWa.replace(/\D/g, '');
      if (digitsOnly.length < 9 || digitsOnly.length > 15) {
        setErrorMsg('Nomor WhatsApp wali harus berisi 9–15 digit yang valid.');
        return;
      }
    }

    if (pinLockEnabled && cleanPin.length !== 6) {
      setErrorMsg('Masukkan 6 digit PIN untuk mengaktifkan Kunci PIN Portal Wali.');
      return;
    }

    onSave({
      parentName: trimmedName,
      whatsappNumber: trimmedWa,
      pinLockEnabled,
      parentPin: cleanPin,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm dark:bg-slate-950/80 not-italic"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-account-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="relative z-[110] w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-3xl border border-white/80 bg-white/95 p-5 backdrop-blur-xl shadow-2xl space-y-4 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95 dark:shadow-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500/15 via-purple-400/15 to-rose-500/15 text-indigo-600 dark:text-purple-300">
              <User className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="parent-account-title"
                className="truncate text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Pengaturan Akun Wali Murid
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Portal Ibu / Wali Murid
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan akun wali"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* 1. Informasi Siswa & Wali */}
        <div className="rounded-2xl border border-purple-100/90 bg-gradient-to-br from-sky-50/70 via-purple-50/50 to-rose-50/65 p-3.5 space-y-3 dark:border-slate-700/80 dark:from-slate-800/80 dark:via-purple-950/45 dark:to-rose-950/35">
          <p className="text-xs font-bold text-teal-800 dark:text-teal-300">
            Informasi Siswa &amp; Wali
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-white/90 bg-white/85 px-3 py-2 dark:border-slate-700/70 dark:bg-slate-800/75">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Nama Siswa
              </p>
              <p className="mt-0.5 truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                {student.fullName}
              </p>
            </div>
            <div className="rounded-xl border border-white/90 bg-white/85 px-3 py-2 dark:border-slate-700/70 dark:bg-slate-800/75">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Kelas
              </p>
              <p className="mt-0.5 truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                {className}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="parent-name-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Nama Wali Murid
            </label>
            <input
              id="parent-name-input"
              type="text"
              value={parentName}
              onChange={(e) => {
                setParentName(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Contoh: Ayah Hendra / Bunda Sari"
              className="min-h-[42px] w-full rounded-xl border border-slate-200/90 bg-white px-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* 2. Nomor Telepon / WhatsApp Wali */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 space-y-2 dark:border-slate-700/80 dark:bg-slate-800/50">
          <label
            htmlFor="parent-wa-input"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            <Phone className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <span>Nomor Telepon / WhatsApp Wali</span>
          </label>
          <input
            id="parent-wa-input"
            type="tel"
            inputMode="tel"
            value={whatsappNumber}
            onChange={(e) => {
              setWhatsappNumber(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="Contoh: +6281234567890 atau 0812..."
            className="min-h-[42px] w-full rounded-xl border border-slate-200/90 bg-white px-3.5 text-sm font-medium tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Digunakan untuk notifikasi laporan harian anak serta pengingat tagihan SPP dan tabungan.
          </p>
        </div>

        {/* 3. Konfigurasi Akses Masuk (PIN Portal Wali) */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 space-y-3 dark:border-slate-700/80 dark:bg-slate-800/50">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300">
                <Lock className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Kunci PIN Portal Wali
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Lindungi akses masuk ke Mode Ibu
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={pinLockEnabled}
              aria-label="Kunci PIN Portal Wali"
              onClick={() => {
                setPinLockEnabled((prev) => !prev);
                setErrorMsg(null);
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                pinLockEnabled
                  ? 'bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E]'
                  : 'bg-slate-200 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                  pinLockEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div>
            <label
              htmlFor="parent-pin-input"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <span>PIN Portal Wali (6 Digit)</span>
            </label>
            <div className="relative flex items-center">
              <input
                id="parent-pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                value={parentPin}
                onChange={(e) => {
                  setParentPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setErrorMsg(null);
                }}
                placeholder="Masukkan 6 digit angka"
                className="min-h-[42px] w-full rounded-xl border border-slate-200/90 bg-white pl-3.5 pr-11 text-sm font-bold tracking-[0.25em] tabular-nums text-slate-900 placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? 'Sembunyikan PIN' : 'Lihat PIN'}
                className="absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700"
              >
                {showPin ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-rose-200/80 bg-rose-50/90 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
            {errorMsg}
          </p>
        )}

        {/* Action Button */}
        <button
          type="submit"
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-purple-500/20 transition-all hover:opacity-95 active:scale-[0.99]"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>Simpan Perubahan</span>
        </button>
      </form>
    </div>
  );
};
