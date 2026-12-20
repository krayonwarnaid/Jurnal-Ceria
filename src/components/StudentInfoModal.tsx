import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { MessageCircle, QrCode, X } from 'lucide-react';
import { StudentRecord } from '../types/journal';
import { StudentAvatar } from './StudentAvatar';

interface StudentInfoModalProps {
  student: StudentRecord | null;
  className: string;
  parentAccountWa?: string;
  onClose: () => void;
}

const DEFAULT_PARENT_PHONES: Record<string, string> = {
  s1: '+6281290112201',
  s2: '+6281234567890',
  s3: '+6281377889903',
  s4: '+6281566778804',
  s5: '+6281722334405',
  s6: '+6281833445506',
  s7: '+6281944556607',
  s8: '+6282155667708',
  s9: '+6282266778809',
  s10: '+6282377889910',
  s11: '+6285288990011',
  s12: '+6285399001112',
};

function getDisplayPhone(student: StudentRecord, overrideWa?: string): string {
  const raw = (overrideWa?.trim() || student.parentPhone?.trim() || DEFAULT_PARENT_PHONES[student.id] || '+6281200001234');
  const digits = raw.replace(/\D/g, '');
  const normalized = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
      ? digits
      : `62${digits}`;

  const localPart = normalized.slice(2);
  if (localPart.length >= 9) {
    return `+62 ${localPart.slice(0, 3)}-${localPart.slice(3, 7)}-${localPart.slice(7)}`;
  }
  return `+${normalized}`;
}

function getWhatsappLink(phoneDisplay: string, student: StudentRecord, className: string): string {
  const digits = phoneDisplay.replace(/\D/g, '');
  const message = `Halo ${student.parentName}, saya Guru ${className} ingin menyampaikan informasi terkait ananda ${student.fullName}. Terima kasih.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

// Deterministic 21x21 QR-style matrix with standard 3 finder patterns
function buildQrMatrix(seedText: string): boolean[][] {
  const size = 21;
  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = row + r;
        const cc = col + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr][cc] = true;
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const isInside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        matrix[rr][cc] = isInside && (isBorder || isCenter);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (reserved[r][c]) continue;
      hash ^= (r * 31 + c * 17 + 7);
      hash = Math.imul(hash, 16777619);
      matrix[r][c] = (Math.abs(hash) % 10) < 5;
    }
  }

  return matrix;
}

export const StudentInfoModal: React.FC<StudentInfoModalProps> = ({
  student,
  className,
  parentAccountWa,
  onClose,
}) => {
  useEffect(() => {
    if (!student) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [student, onClose]);

  const qrMatrix = useMemo(() => {
    if (!student) return [];
    return buildQrMatrix(`JURNAL-CERIA|${student.id}|${student.fullName}|${className}`);
  }, [student, className]);

  if (!student) return null;

  const phoneDisplay = getDisplayPhone(student, parentAccountWa);
  const waUrl = getWhatsappLink(phoneDisplay, student, className);
  const genderLabel = student.gender === 'L' ? 'Laki-laki' : 'Perempuan';
  const qrStudentId = `JC-${student.id.toUpperCase()}`;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 dark:bg-slate-950/75 not-italic"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-info-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-card-enter relative z-[110] w-full max-w-sm max-h-[calc(100dvh-48px)] overflow-y-auto rounded-3xl border border-white/80 bg-white/95 p-5 backdrop-blur-xl shadow-2xl dark:border-slate-700/80 dark:bg-slate-900/95 not-italic">
        {/* Tombol Tutup (X) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup informasi data siswa"
          className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100/90 text-slate-600 transition-colors hover:bg-slate-200/90 active:scale-[0.95] dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        {/* Header: Foto Profil Besar + Nama Lengkap + Badge Kelompok */}
        <div className="flex flex-col items-center text-center pt-1 pb-4">
          <div className="rounded-full ring-4 ring-teal-100 bg-white dark:ring-teal-500/30 dark:bg-slate-800 shadow-sm">
            <StudentAvatar student={student} sizeClass="h-20 w-20" />
          </div>
          <h3
            id="student-info-modal-title"
            className="mt-3 text-base sm:text-lg font-bold leading-snug text-slate-900 dark:text-slate-100 px-2"
          >
            {student.fullName}
          </h3>
          <span className="mt-1.5 inline-flex items-center rounded-full border border-teal-200/80 bg-teal-50 px-3 py-0.5 text-xs font-semibold text-teal-700 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300">
            {className}
          </span>
        </div>

        {/* Daftar Informasi Rapi */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 space-y-2.5 dark:border-slate-700/80 dark:bg-slate-800/60">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              Jenis Kelamin
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100">
              {genderLabel}
            </span>
          </div>

          <div className="border-t border-slate-200/70 pt-2.5 flex items-center justify-between gap-2 text-xs dark:border-slate-700/70">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              Nama Wali Siswa
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 text-right">
              {student.parentName}
            </span>
          </div>

          <div className="border-t border-slate-200/70 pt-2.5 flex items-center justify-between gap-2 dark:border-slate-700/70">
            <div className="min-w-0">
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                No. WA Wali Siswa
              </span>
              <span className="block text-xs font-bold text-slate-900 tabular-nums dark:text-slate-100 mt-0.5">
                {phoneDisplay}
              </span>
            </div>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-sm transition-all hover:bg-emerald-600 active:scale-95 whitespace-nowrap"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Hubungi WA</span>
            </a>
          </div>
        </div>

        {/* Area QR Wali Siswa */}
        <div className="mt-3.5 rounded-2xl border border-purple-200/75 bg-gradient-to-b from-sky-50/70 via-purple-50/50 to-rose-50/65 p-4 text-center dark:border-purple-500/30 dark:from-slate-800/80 dark:via-purple-950/45 dark:to-rose-950/35">
          <div className="inline-flex items-center justify-center rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-sm">
            <svg
              viewBox="0 0 21 21"
              className="h-28 w-28"
              role="img"
              aria-label={`QR Code akses wali untuk ${student.fullName}`}
            >
              <rect width="21" height="21" fill="#ffffff" />
              {qrMatrix.map((row, rIdx) =>
                row.map((filled, cIdx) =>
                  filled ? (
                    <rect
                      key={`${rIdx}-${cIdx}`}
                      x={cIdx}
                      y={rIdx}
                      width="1"
                      height="1"
                      fill="#0f172a"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>
          <p className="mt-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 w-full">
            <QrCode className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
            <span>QR Akses Wali / Penjemputan</span>
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
            ID Siswa: {qrStudentId} • {className}
          </p>
        </div>

        {/* Tombol Tutup */}
        <button
          type="button"
          onClick={onClose}
          className="mt-4 min-h-[44px] w-full rounded-2xl bg-slate-900 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-800 active:scale-[0.98] dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
        >
          Tutup
        </button>
      </div>
    </div>,
    document.body
  );
};
