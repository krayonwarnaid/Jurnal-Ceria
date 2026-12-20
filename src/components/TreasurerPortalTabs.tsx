import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FilePlus2,
  MessageCircle,
  Plus,
  Printer,
  Receipt,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { CLASS_GROUP_OPTIONS } from '../data/students';
import {
  FeePaymentRecord,
  SavingsTransaction,
  StudentRecord,
  TreasurerTab,
} from '../types/journal';
import { formatDateDDMMYYYY, formatRupiah } from '../utils/dateFormat';
import { MoneyBagIcon } from './MoneyBagIcon';
import { StudentAvatar } from './StudentAvatar';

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
  if (!dateStr) return null;
  const parts = dateStr.split('/').map(Number);
  if (parts.length !== 3) return null;
  const [day, month, year] = parts;
  if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) {
    return null;
  }
  return { day, month: month - 1, year };
}

function parsePeriodLabel(periodLabel: string): { month: number; year: number } | null {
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

function formatShortWhatsappPhone(phone?: string): string {
  const digits = (phone || '6281234567890').replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits || '6281234567890';
}

function buildPrintCleanupHook() {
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

  const triggerPrint = () => {
    if (typeof window === 'undefined') return;
    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
    document.body.classList.add('printing-attendance-report');
    openTimerRef.current = window.setTimeout(() => {
      window.print();
      cleanupTimerRef.current = window.setTimeout(() => {
        document.body.classList.remove('printing-attendance-report');
      }, 600);
    }, 60);
  };

  return triggerPrint;
}

/* ============================================================================
 * SHARED MODALS: KUITANSI RESMI & INPUT MUTASI TABUNGAN
 * ========================================================================== */

interface OfficialReceiptModalProps {
  receipt: FeePaymentRecord | null;
  studentName: string;
  schoolName: string;
  className: string;
  onClose: () => void;
}

const OfficialReceiptModal: React.FC<OfficialReceiptModalProps> = ({
  receipt,
  studentName,
  schoolName,
  className,
  onClose,
}) => {
  const triggerPrint = buildPrintCleanupHook();
  const [isPrintSheetActive, setIsPrintSheetActive] = useState(false);

  useEffect(() => {
    if (!receipt) setIsPrintSheetActive(false);
  }, [receipt]);

  if (!receipt || typeof document === 'undefined') return null;

  const handlePrint = () => {
    setIsPrintSheetActive(true);
    triggerPrint();
  };

  return (
    <>
      {createPortal(
        <div
          className="print:hidden fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm not-italic"
          role="dialog"
          aria-modal="true"
          aria-labelledby="treasurer-receipt-title"
          onClick={onClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[350px] rounded-3xl bg-white dark:bg-slate-900 p-4 shadow-2xl border border-slate-100 dark:border-slate-800 animate-sheet-up space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300">
                  <Receipt className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3
                    id="treasurer-receipt-title"
                    className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight"
                  >
                    Kuitansi Pembayaran
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
                    {schoolName} &bull; {className}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup kuitansi"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-teal-100/80 bg-teal-50/40 p-3 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400">No. Kuitansi</span>
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                  {receipt.receiptNumber || '-'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400">Nama Siswa</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[180px]">
                  {studentName}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400">Bulan / Tagihan</span>
                <span className="font-semibold text-right text-slate-900 dark:text-slate-100 truncate max-w-[180px]">
                  {receipt.title}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400">Tanggal Bayar</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {receipt.paidDate || '-'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400">Metode</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {receipt.paymentMethod || '-'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400">Status</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300">
                  <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Lunas</span>
                </span>
              </div>
              <div className="flex justify-between items-center gap-2 border-t border-teal-200/60 pt-2 dark:border-slate-700">
                <span className="font-bold text-slate-700 dark:text-slate-200">Total Dibayar</span>
                <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatRupiah(receipt.amount)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm hover:opacity-95 active:scale-[0.99] transition-all"
              >
                <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">Cetak PDF</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {isPrintSheetActive &&
        createPortal(
          <div className="hidden print:block p-6 bg-white text-slate-900 not-italic">
            <div className="max-w-xl mx-auto border-2 border-teal-700 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b-2 border-teal-100 pb-3">
                <div>
                  <h1 className="text-lg font-bold text-teal-800 uppercase">{schoolName}</h1>
                  <p className="text-xs text-slate-600">
                    Kuitansi Pembayaran Resmi &bull; {className}
                  </p>
                </div>
                <span className="rounded-full border border-teal-300 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                  {receipt.receiptNumber || 'KWT-RESMI'}
                </span>
              </div>

              <table className="w-full text-sm">
                <tbody>
                  <tr>
                    <td className="py-1.5 text-slate-500 w-36">Nama Siswa</td>
                    <td className="py-1.5 font-semibold">{studentName}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 text-slate-500">Periode</td>
                    <td className="py-1.5 font-semibold">{receipt.periodLabel}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 text-slate-500">Keterangan</td>
                    <td className="py-1.5 font-semibold">{receipt.title}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 text-slate-500">Tanggal Bayar</td>
                    <td className="py-1.5 font-semibold tabular-nums">{receipt.paidDate}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 text-slate-500">Metode</td>
                    <td className="py-1.5 font-semibold">{receipt.paymentMethod}</td>
                  </tr>
                </tbody>
              </table>

              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <span className="text-sm font-bold text-emerald-900">TOTAL DIBAYAR (LUNAS)</span>
                <span className="text-lg font-bold tabular-nums text-emerald-700">
                  {formatRupiah(receipt.amount)}
                </span>
              </div>

              <div className="flex justify-end pt-4 text-center text-xs text-slate-600">
                <div>
                  <p>Disahkan oleh Bendahara Sekolah,</p>
                  <div className="h-12" />
                  <p className="font-bold text-slate-900 underline">Bendahara {schoolName}</p>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

interface QuickSavingsMutationModalProps {
  isOpen: boolean;
  students: StudentRecord[];
  allStudents?: StudentRecord[];
  balancesByStudent: Record<string, number>;
  defaultStudentId?: string;
  selectedClass?: string;
  todayDate: string;
  onClose: () => void;
  onSubmit: (payload: {
    studentId: string;
    type: 'deposit' | 'withdrawal';
    amount: number;
    date: string;
    note: string;
  }) => void;
}

const QuickSavingsMutationModal: React.FC<QuickSavingsMutationModalProps> = ({
  isOpen,
  students,
  allStudents,
  balancesByStudent,
  defaultStudentId,
  selectedClass: _selectedClass,
  todayDate,
  onClose,
  onSubmit,
}) => {
  const fullStudentList = allStudents && allStudents.length > 0 ? allStudents : students;

  const classOptions = useMemo(() => {
    const merged = new Set<string>(CLASS_GROUP_OPTIONS);
    for (const s of fullStudentList) {
      if (s.className && s.className.trim()) {
        merged.add(s.className.trim());
      }
    }
    return Array.from(merged);
  }, [fullStudentList]);

  const [selectedClassState, setSelectedClassState] = useState<string>('');
  const [studentId, setStudentId] = useState<string>('');
  const [txType, setTxType] = useState<'deposit' | 'withdrawal'>('deposit');
  const [amountStr, setAmountStr] = useState('');
  const [dateStr, setDateStr] = useState(todayDate);
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (defaultStudentId) {
      const found = fullStudentList.find((s) => s.id === defaultStudentId);
      if (found) {
        setSelectedClassState(found.className || '');
        setStudentId(found.id);
      } else {
        setSelectedClassState('');
        setStudentId('');
      }
    } else {
      setSelectedClassState('');
      setStudentId('');
    }

    setTxType('deposit');
    setAmountStr('');
    setDateStr(todayDate);
    setNote('');
    setErrorMsg('');
  }, [isOpen, defaultStudentId, fullStudentList, todayDate]);

  const filteredStudents = useMemo(() => {
    if (!selectedClassState) return [];
    return fullStudentList.filter((s) => s.className === selectedClassState);
  }, [fullStudentList, selectedClassState]);

  const handleClassChange = (newCls: string) => {
    setSelectedClassState(newCls);
    setStudentId('');
    setErrorMsg('');
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const selectedBalance = studentId ? (balancesByStudent[studentId] ?? 0) : 0;
  const parsedAmount = Number(amountStr.replace(/\D/g, ''));

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassState) {
      setErrorMsg('Pilih kelas terlebih dahulu.');
      return;
    }
    if (!studentId) {
      setErrorMsg('Pilih nama siswa terlebih dahulu.');
      return;
    }
    if (!amountStr.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Masukkan nominal transaksi yang valid (lebih dari Rp 0).');
      return;
    }
    if (txType === 'withdrawal' && parsedAmount > selectedBalance) {
      setErrorMsg(
        `Saldo siswa saat ini (${formatRupiah(selectedBalance)}) tidak mencukupi untuk penarikan ini.`
      );
      return;
    }

    const cleanDate = dateStr.trim() || todayDate;
    const finalNote =
      note.trim() ||
      (txType === 'deposit'
        ? 'Setoran tabungan ceria'
        : 'Penarikan tabungan siswa');

    onSubmit({
      studentId,
      type: txType,
      amount: parsedAmount,
      date: cleanDate,
      note: finalNote,
    });
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-savings-modal-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleFormSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl space-y-4 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95 not-italic"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300">
              <MoneyBagIcon className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="quick-savings-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight"
              >
                Input Mutasi Tabungan
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Catat setoran atau penarikan tabungan siswa
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup input mutasi"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Pilih Jenis Transaksi */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100/90 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setTxType('deposit');
              setErrorMsg('');
            }}
            className={`min-h-[40px] rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              txType === 'deposit'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Setoran</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTxType('withdrawal');
              setErrorMsg('');
            }}
            className={`min-h-[40px] rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              txType === 'withdrawal'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Penarikan</span>
          </button>
        </div>

        {/* Pilih Kelas (Berjenjang) */}
        <div>
          <label
            htmlFor="savings-class-select"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
          >
            Pilih Kelas
          </label>
          <div className="relative">
            <select
              id="savings-class-select"
              value={selectedClassState}
              onChange={(e) => handleClassChange(e.target.value)}
              className={`min-h-[44px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 ${
                selectedClassState === ''
                  ? 'text-slate-400 dark:text-slate-500'
                  : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              <option value="">Pilih Kelas</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls} className="text-slate-800 dark:text-slate-100">
                  {cls}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Pilih Siswa (Tersaring Berdasarkan Kelas) */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="savings-student-select"
              className="text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nama Siswa
            </label>
            {studentId !== '' && (
              <span className="text-[11px] font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                Saldo: {formatRupiah(selectedBalance)}
              </span>
            )}
          </div>
          <div className="relative">
            <select
              id="savings-student-select"
              value={studentId}
              disabled={!selectedClassState}
              onChange={(e) => {
                setStudentId(e.target.value);
                setErrorMsg('');
              }}
              className={`min-h-[44px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-60 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:disabled:bg-slate-900/60 dark:disabled:text-slate-500 ${
                studentId === ''
                  ? 'text-slate-400 dark:text-slate-500'
                  : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              <option value="">Pilih Siswa</option>
              {filteredStudents.map((s) => (
                <option key={s.id} value={s.id} className="text-slate-800 dark:text-slate-100">
                  {s.fullName} ({s.name})
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Nominal + Tombol Cepat */}
        <div>
          <label
            htmlFor="savings-amount-input"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
          >
            Nominal (Rp)
          </label>
          <input
            id="savings-amount-input"
            type="text"
            inputMode="numeric"
            value={amountStr}
            onChange={(e) => {
              setAmountStr(e.target.value.replace(/\D/g, ''));
              setErrorMsg('');
            }}
            placeholder="Masukkan Nominal"
            className="min-h-[44px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm font-bold tabular-nums text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[10000, 20000, 50000].map((preset) => {
              const isSelected = amountStr !== '' && parsedAmount === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setAmountStr(String(preset));
                    setErrorMsg('');
                  }}
                  className={`min-h-[36px] rounded-xl border text-xs font-semibold tabular-nums transition-colors ${
                    isSelected
                      ? 'border-teal-400 bg-teal-50 text-teal-800 dark:border-teal-600 dark:bg-teal-950/70 dark:text-teal-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {formatRupiah(preset)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tanggal & Catatan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="savings-date-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Tanggal (DD/MM/YYYY)
            </label>
            <input
              id="savings-date-input"
              type="text"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              placeholder={todayDate}
              className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm font-medium tabular-nums text-slate-800 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label
              htmlFor="savings-note-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Catatan (Opsional)
            </label>
            <input
              id="savings-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Setoran mingguan"
              className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
            {errorMsg}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            Batal
          </button>
          <button
            type="submit"
            className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.99]"
          >
            Simpan Mutasi
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};

/* ============================================================================
 * 1. TAB BERANDA BENDAHARA
 * ========================================================================== */

interface TreasurerBerandaViewProps {
  students: StudentRecord[];
  allStudents?: StudentRecord[];
  feePayments: FeePaymentRecord[];
  savingsTransactions: SavingsTransaction[];
  allSavingsTransactions?: SavingsTransaction[];
  className: string;
  selectedClass?: string;
  todayDate: string;
  onNavigateTab: (tab: TreasurerTab) => void;
  onVerifySppShortcut: () => void;
  onAddSavingsTransaction: (payload: {
    studentId: string;
    type: 'deposit' | 'withdrawal';
    amount: number;
    date: string;
    note: string;
  }) => void;
}

export const TreasurerBerandaView: React.FC<TreasurerBerandaViewProps> = ({
  students,
  allStudents,
  feePayments,
  savingsTransactions,
  allSavingsTransactions,
  className,
  selectedClass,
  todayDate,
  onNavigateTab,
  onVerifySppShortcut,
  onAddSavingsTransaction,
}) => {
  const [isQuickSavingsOpen, setIsQuickSavingsOpen] = useState(false);

  const currentPeriodLabel = useMemo(() => {
    const hasDec2026 = feePayments.some((p) => p.periodLabel === 'Desember 2026');
    if (hasDec2026) return 'Desember 2026';
    const now = new Date();
    return `${INDONESIAN_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  }, [feePayments]);

  const currentPeriodParsed = useMemo(
    () => parsePeriodLabel(currentPeriodLabel) ?? { month: 11, year: 2026 },
    [currentPeriodLabel]
  );

  const balancesByStudent = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of students) map[s.id] = 0;
    for (const tx of savingsTransactions) {
      const sid = tx.studentId || 's2';
      map[sid] = (map[sid] ?? 0) + (tx.type === 'deposit' ? tx.amount : -tx.amount);
    }
    return map;
  }, [students, savingsTransactions]);

  const allBalancesByStudent = useMemo(() => {
    const map: Record<string, number> = {};
    const studentList = allStudents && allStudents.length > 0 ? allStudents : students;
    const txList =
      allSavingsTransactions && allSavingsTransactions.length > 0
        ? allSavingsTransactions
        : savingsTransactions;
    for (const s of studentList) map[s.id] = 0;
    for (const tx of txList) {
      const sid = tx.studentId || 's2';
      map[sid] = (map[sid] ?? 0) + (tx.type === 'deposit' ? tx.amount : -tx.amount);
    }
    return map;
  }, [allStudents, students, allSavingsTransactions, savingsTransactions]);

  const stats = useMemo(() => {
    let sppPaidPeriodAmount = 0;
    let sppPaidPeriodCount = 0;
    let sppPendingCount = 0;
    let sppPendingAmount = 0;

    for (const p of feePayments) {
      const isCurrentPeriod = p.periodLabel === currentPeriodLabel;
      if (p.status === 'paid' && isCurrentPeriod) {
        sppPaidPeriodAmount += p.amount;
        sppPaidPeriodCount += 1;
      } else if (p.status === 'pending') {
        sppPendingCount += 1;
        sppPendingAmount += p.amount;
      }
    }

    let savingsDepositMonth = 0;
    let totalSavingsBalance = 0;
    let todayMutationsCount = 0;

    for (const tx of savingsTransactions) {
      totalSavingsBalance += tx.type === 'deposit' ? tx.amount : -tx.amount;
      const parsed = parseDDMMYYYY(tx.date);
      if (
        tx.type === 'deposit' &&
        parsed &&
        parsed.month === currentPeriodParsed.month &&
        parsed.year === currentPeriodParsed.year
      ) {
        savingsDepositMonth += tx.amount;
      }
      if (tx.date === todayDate) {
        todayMutationsCount += 1;
      }
    }

    for (const p of feePayments) {
      if (p.status === 'paid' && p.paidDate === todayDate) {
        todayMutationsCount += 1;
      }
    }

    return {
      totalMonthlyIncome: sppPaidPeriodAmount + savingsDepositMonth,
      sppPaidPeriodAmount,
      sppPaidPeriodCount,
      sppPendingCount,
      sppPendingAmount,
      totalSavingsBalance,
      todayMutationsCount,
    };
  }, [feePayments, savingsTransactions, currentPeriodLabel, currentPeriodParsed, todayDate]);

  const recentMutations = useMemo(() => {
    const studentNameMap: Record<string, string> = {};
    for (const s of students) studentNameMap[s.id] = s.fullName;

    type MutationItem = {
      id: string;
      studentName: string;
      subtitle: string;
      date: string;
      timestampMs: number;
      amount: number;
      kind: 'spp' | 'deposit' | 'withdrawal';
    };

    const list: MutationItem[] = [];

    for (const p of feePayments) {
      if (p.status === 'paid') {
        const d = p.paidDate || p.dueDate;
        list.push({
          id: `m-spp-${p.id}`,
          studentName: studentNameMap[p.studentId || 's2'] || p.studentName || 'Siswa',
          subtitle: `${p.periodLabel} • ${p.paymentMethod || 'Lunas'}`,
          date: d,
          timestampMs: toTimestampMs(d),
          amount: p.amount,
          kind: 'spp',
        });
      }
    }

    for (const tx of savingsTransactions) {
      list.push({
        id: `m-sav-${tx.id}`,
        studentName: studentNameMap[tx.studentId || 's2'] || tx.studentName || 'Siswa',
        subtitle: tx.note,
        date: tx.date,
        timestampMs: toTimestampMs(tx.date),
        amount: tx.amount,
        kind: tx.type,
      });
    }

    return list.sort((a, b) => b.timestampMs - a.timestampMs).slice(0, 5);
  }, [students, feePayments, savingsTransactions]);

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* Hero Card Gradasi Sky–Teal–Mint */}
      <section
        data-tour="bendahara-hero"
        aria-label="Ringkasan Kas Bulan Ini"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] p-5 text-white shadow-lg shadow-purple-500/20 dark:from-slate-800 dark:via-purple-950/75 dark:to-rose-950/65 dark:shadow-none"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/15 blur-xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 -bottom-8 h-28 w-28 rounded-full bg-emerald-200/15 blur-xl"
        />

        <div className="relative z-10 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-white/85">
                Total Pemasukan Bulan Ini ({currentPeriodLabel})
              </p>
              <p className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-white">
                {formatRupiah(stats.totalMonthlyIncome)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-white/85">
                Gabungan SPP lunas &amp; setoran tabungan &bull; {className}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
              <Wallet className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setIsQuickSavingsOpen(true)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-white px-3 py-2 text-xs sm:text-sm font-bold text-teal-800 shadow-sm transition-transform hover:bg-white/95 active:scale-[0.98] whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Catat Tabungan</span>
            </button>

            <button
              type="button"
              onClick={onVerifySppShortcut}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-white/40 bg-white/20 px-3 py-2 text-xs sm:text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/30 active:scale-[0.98] whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Verifikasi SPP</span>
            </button>
          </div>
        </div>
      </section>

      {/* Grid Statistik 2x2 */}
      <section
        data-tour="bendahara-stats"
        aria-label="Statistik Keuangan Kelas"
        className="grid grid-cols-2 gap-2.5 sm:gap-3"
      >
        <button
          type="button"
          onClick={() => onNavigateTab('spp')}
          className="rounded-2xl border border-emerald-200/80 bg-emerald-50/85 p-3.5 text-left transition-all hover:shadow-md active:scale-[0.98] dark:border-emerald-800/60 dark:bg-emerald-950/45"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
              SPP Lunas
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-lg sm:text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            {stats.sppPaidPeriodCount} Siswa
          </p>
          <p className="mt-0.5 truncate text-[11px] font-semibold tabular-nums text-emerald-700/80 dark:text-emerald-400/90">
            {formatRupiah(stats.sppPaidPeriodAmount)}
          </p>
        </button>

        <button
          type="button"
          onClick={onVerifySppShortcut}
          className="rounded-2xl border border-amber-200/80 bg-amber-50/85 p-3.5 text-left transition-all hover:shadow-md active:scale-[0.98] dark:border-amber-800/60 dark:bg-amber-950/45"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
              Menunggu Bayar
            </span>
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-lg sm:text-xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
            {stats.sppPendingCount} Tagihan
          </p>
          <p className="mt-0.5 truncate text-[11px] font-semibold tabular-nums text-amber-700/80 dark:text-amber-400/90">
            {formatRupiah(stats.sppPendingAmount)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('tabungan')}
          className="rounded-2xl border border-sky-200/80 bg-sky-50/85 p-3.5 text-left transition-all hover:shadow-md active:scale-[0.98] dark:border-sky-800/60 dark:bg-sky-950/45"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold text-sky-800 dark:text-sky-300">
              Total Saldo Tabungan
            </span>
            <MoneyBagIcon className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
          </div>
          <p className="mt-1.5 text-base sm:text-lg font-bold tabular-nums text-sky-700 dark:text-sky-300 truncate">
            {formatRupiah(stats.totalSavingsBalance)}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-sky-700/80 dark:text-sky-400/90">
            Akumulasi {students.length} siswa
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('laporan')}
          className="rounded-2xl border border-teal-200/80 bg-teal-50/85 p-3.5 text-left transition-all hover:shadow-md active:scale-[0.98] dark:border-teal-800/60 dark:bg-teal-950/45"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300">
              Transaksi Hari Ini
            </span>
            <BarChart3 className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-lg sm:text-xl font-bold tabular-nums text-teal-700 dark:text-teal-300">
            {stats.todayMutationsCount} Mutasi
          </p>
          <p className="mt-0.5 truncate text-[11px] font-medium text-teal-700/80 dark:text-teal-400/90">
            Tanggal {todayDate}
          </p>
        </button>
      </section>

      {/* Daftar Transaksi Terbaru (5 Mutasi Terakhir) */}
      <section
        aria-label="Daftar Transaksi Terbaru"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Transaksi Terbaru
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              5 mutasi SPP &amp; tabungan terakhir tercatat
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('riwayat')}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/60"
          >
            <span>Lihat Semua</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2">
          {recentMutations.map((item) => {
            const isWithdrawal = item.kind === 'withdrawal';
            const isSpp = item.kind === 'spp';
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white/95 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isSpp
                        ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300'
                        : isWithdrawal
                          ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300'
                          : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300'
                    }`}
                  >
                    {isSpp ? (
                      <Wallet className="h-4 w-4" aria-hidden="true" />
                    ) : isWithdrawal ? (
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {item.studentName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {item.subtitle} &bull; {item.date}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className={`text-xs sm:text-sm font-bold tabular-nums ${
                      isWithdrawal
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {isWithdrawal ? '-' : '+'}
                    {formatRupiah(item.amount)}
                  </p>
                  <span
                    className={`inline-block mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isSpp
                        ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
                        : isWithdrawal
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                    }`}
                  >
                    {isSpp ? 'SPP Lunas' : isWithdrawal ? 'Penarikan' : 'Setoran'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <QuickSavingsMutationModal
        isOpen={isQuickSavingsOpen}
        students={students}
        allStudents={allStudents}
        balancesByStudent={allBalancesByStudent}
        selectedClass={selectedClass}
        todayDate={todayDate}
        onClose={() => setIsQuickSavingsOpen(false)}
        onSubmit={onAddSavingsTransaction}
      />
    </div>
  );
};

/* ============================================================================
 * 2. TAB SPP (KELOLA TAGIHAN & KUITANSI)
 * ========================================================================== */

interface TreasurerSppViewProps {
  students: StudentRecord[];
  allStudents?: StudentRecord[];
  feePayments: FeePaymentRecord[];
  allFeePayments?: FeePaymentRecord[];
  schoolName: string;
  className: string;
  selectedClass?: string;
  todayDate: string;
  initialStatusFilter?: 'all' | 'pending' | 'paid';
  onMarkPaid: (paymentId: string, method: string) => void;
  onCreateBulkBills: (payload: {
    title: string;
    periodLabel: string;
    year: number;
    amount: number;
    dueDate: string;
    targetClass?: string;
  }) => void;
  onCreateIndividualBill?: (payload: {
    studentId: string;
    title: string;
    periodLabel: string;
    year: number;
    amount: number;
    dueDate: string;
    note?: string;
  }) => void;
  onNotice: (message: string) => void;
}

export const TreasurerSppView: React.FC<TreasurerSppViewProps> = ({
  students,
  allStudents,
  feePayments,
  allFeePayments,
  schoolName,
  className,
  selectedClass,
  todayDate,
  initialStatusFilter = 'all',
  onMarkPaid,
  onCreateBulkBills,
  onCreateIndividualBill,
  onNotice,
}) => {
  const fullStudentList = allStudents && allStudents.length > 0 ? allStudents : students;
  const fullFeePayments =
    allFeePayments && allFeePayments.length > 0 ? allFeePayments : feePayments;

  const initialClassFilter =
    selectedClass &&
    selectedClass !== 'Semua Kelas' &&
    selectedClass !== 'Seluruh Kelas'
      ? selectedClass
      : 'Semua Kelas';

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid'>(
    initialStatusFilter
  );
  const [selectedPeriod, setSelectedPeriod] = useState<string>('Desember 2026');
  const [classFilter, setClassFilter] = useState<string>(initialClassFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Mode Tagihan: 'massal' | 'perorangan'
  const [billMode, setBillMode] = useState<'massal' | 'perorangan'>('massal');
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  // State Mode Massal
  const [bulkTargetClass, setBulkTargetClass] = useState<string>(() => {
    if (selectedClass && selectedClass !== 'Seluruh Kelas' && selectedClass !== 'Semua Kelas') return selectedClass;
    return 'Semua Kelas';
  });
  const [bulkTitle, setBulkTitle] = useState('SPP Bulanan Kelompok B');
  const [bulkMonthIdx, setBulkMonthIdx] = useState(0); // Januari
  const [bulkYear, setBulkYear] = useState(2027);
  const [bulkAmountStr, setBulkAmountStr] = useState('350000');
  const [bulkDueDate, setBulkDueDate] = useState('10/01/2027');

  // State Mode Perorangan
  const [individualClass, setIndividualClass] = useState<string>('');
  const [individualStudentId, setIndividualStudentId] = useState<string>('');
  const [individualTitle, setIndividualTitle] = useState('SPP Susulan');
  const [individualMonthIdx, setIndividualMonthIdx] = useState<string>('');
  const [individualYear, setIndividualYear] = useState<string>('');
  const [individualAmountStr, setIndividualAmountStr] = useState('350000');
  const [individualDueDate, setIndividualDueDate] = useState('10/01/2027');
  const [individualNote, setIndividualNote] = useState('');
  const [individualFormError, setIndividualFormError] = useState('');

  const [confirmBill, setConfirmBill] = useState<FeePaymentRecord | null>(null);
  const [confirmMethod, setConfirmMethod] = useState('Transfer Bank BSI');
  const [selectedReceipt, setSelectedReceipt] = useState<FeePaymentRecord | null>(null);
  const [whatsappTarget, setWhatsappTarget] = useState<FeePaymentRecord | null>(null);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
    setCurrentPage(1);
  }, [initialStatusFilter]);

  useEffect(() => {
    if (selectedClass) {
      if (selectedClass === 'Semua Kelas' || selectedClass === 'Seluruh Kelas') {
        setClassFilter('Semua Kelas');
      } else {
        setClassFilter(selectedClass);
      }
    }
    setCurrentPage(1);
  }, [selectedClass]);

  useEffect(() => {
    setCurrentPage(1);
  }, [classFilter, statusFilter, selectedPeriod, searchQuery]);

  const targetStudentsForBulk = useMemo(() => {
    if (bulkTargetClass === 'Semua Kelas') return fullStudentList;
    return fullStudentList.filter((s) => s.className === bulkTargetClass);
  }, [fullStudentList, bulkTargetClass]);

  const individualStudentsList = useMemo(() => {
    if (!individualClass) return [];
    return fullStudentList.filter((s) => s.className === individualClass);
  }, [fullStudentList, individualClass]);

  const studentMap = useMemo(() => {
    const map: Record<string, StudentRecord> = {};
    for (const s of fullStudentList) map[s.id] = s;
    return map;
  }, [fullStudentList]);

  const classOptions = useMemo(() => {
    const merged = new Set<string>(CLASS_GROUP_OPTIONS);
    for (const s of fullStudentList) {
      if (s.className && s.className.trim()) {
        merged.add(s.className.trim());
      }
    }
    return Array.from(merged);
  }, [fullStudentList]);

  const availablePeriods = useMemo(() => {
    const set = new Set<string>();
    for (const p of fullFeePayments) set.add(p.periodLabel);
    if (!set.has('Desember 2026')) set.add('Desember 2026');
    return Array.from(set).sort((a, b) => {
      const pa = parsePeriodLabel(a);
      const pb = parsePeriodLabel(b);
      if (!pa || !pb) return a.localeCompare(b, 'id');
      if (pb.year !== pa.year) return pb.year - pa.year;
      return pb.month - pa.month;
    });
  }, [fullFeePayments]);

  useEffect(() => {
    if (!availablePeriods.includes(selectedPeriod) && availablePeriods.length > 0) {
      setSelectedPeriod(availablePeriods[0]);
    }
  }, [availablePeriods, selectedPeriod]);

  const filteredBills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fullFeePayments
      .filter((p) => {
        if (p.periodLabel !== selectedPeriod) return false;
        const st = studentMap[p.studentId || 's2'];
        const billClass = p.className || st?.className || 'Kel. Bintang Kejora';
        if (classFilter !== 'Semua Kelas' && billClass !== classFilter) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (!q) return true;
        const name = (p.studentName || st?.fullName || '').toLowerCase();
        const shortName = (st?.name || '').toLowerCase();
        return name.includes(q) || shortName.includes(q);
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
        const nameA = a.studentName || studentMap[a.studentId || 's2']?.fullName || '';
        const nameB = b.studentName || studentMap[b.studentId || 's2']?.fullName || '';
        return nameA.localeCompare(nameB, 'id');
      });
  }, [fullFeePayments, selectedPeriod, classFilter, statusFilter, searchQuery, studentMap]);

  const ITEMS_PER_PAGE = 5;
  const totalFiltered = filteredBills.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalFiltered);
  const paginatedBills = useMemo(() => {
    return filteredBills.slice(startIndex, endIndex);
  }, [filteredBills, startIndex, endIndex]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (billMode === 'massal') {
      const amount = Number(bulkAmountStr.replace(/\D/g, ''));
      if (!bulkTitle.trim() || !Number.isFinite(amount) || amount <= 0) return;

      const periodLabel = `${INDONESIAN_MONTHS[bulkMonthIdx]} ${bulkYear}`;
      onCreateBulkBills({
        title: bulkTitle.trim(),
        periodLabel,
        year: bulkYear,
        amount,
        dueDate: bulkDueDate.trim() || `10/${String(bulkMonthIdx + 1).padStart(2, '0')}/${bulkYear}`,
        targetClass: bulkTargetClass,
      });
      setSelectedPeriod(periodLabel);
      setStatusFilter('all');
      setIsBulkModalOpen(false);
    } else {
      if (!individualClass) {
        const msg = 'Pilih kelompok kelas terlebih dahulu.';
        setIndividualFormError(msg);
        onNotice(msg);
        return;
      }
      if (!individualStudentId) {
        const msg = 'Pilih nama siswa penerima tagihan terlebih dahulu.';
        setIndividualFormError(msg);
        onNotice(msg);
        return;
      }
      if (!individualTitle.trim()) {
        const msg = 'Masukkan nama tagihan terlebih dahulu.';
        setIndividualFormError(msg);
        onNotice(msg);
        return;
      }
      if (individualMonthIdx === '') {
        const msg = 'Pilih bulan periode tagihan terlebih dahulu.';
        setIndividualFormError(msg);
        onNotice(msg);
        return;
      }
      if (individualYear === '') {
        const msg = 'Pilih tahun periode tagihan terlebih dahulu.';
        setIndividualFormError(msg);
        onNotice(msg);
        return;
      }
      const amount = Number(individualAmountStr.replace(/\D/g, ''));
      if (!Number.isFinite(amount) || amount <= 0) {
        const msg = 'Masukkan nominal tagihan yang valid.';
        setIndividualFormError(msg);
        onNotice(msg);
        return;
      }

      const monthNum = Number(individualMonthIdx);
      const yearNum = Number(individualYear);
      const periodLabel = `${INDONESIAN_MONTHS[monthNum]} ${yearNum}`;
      if (onCreateIndividualBill) {
        onCreateIndividualBill({
          studentId: individualStudentId,
          title: individualTitle.trim(),
          periodLabel,
          year: yearNum,
          amount,
          dueDate: individualDueDate.trim() || `10/${String(monthNum + 1).padStart(2, '0')}/${yearNum}`,
          note: individualNote.trim() || undefined,
        });
      }
      setIndividualFormError('');
      setSelectedPeriod(periodLabel);
      setStatusFilter('all');
      setIsBulkModalOpen(false);
    }
  };

  const whatsappMessage = useMemo(() => {
    if (!whatsappTarget) return '';
    const st = studentMap[whatsappTarget.studentId || 's2'];
    const parentLabel = st?.parentName || 'Ayah/Bunda';
    const childName = st?.fullName || whatsappTarget.studentName || 'Ananda';
    return `Assalamu'alaikum / Selamat pagi ${parentLabel}, izin menginformasikan tagihan ${whatsappTarget.title} (${whatsappTarget.periodLabel}) untuk ${childName} sebesar ${formatRupiah(whatsappTarget.amount)} dengan jatuh tempo ${whatsappTarget.dueDate}. Terima kasih atas kerja samanya. — Bendahara ${schoolName}`;
  }, [whatsappTarget, studentMap, schoolName]);

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* Header Kontrol Administrasi + Tombol Buat Tagihan */}
      <section
        data-tour="bendahara-spp-controls"
        aria-label="Filter & Tagihan Administrasi"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Kelola Administrasi &amp; Kuitansi
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Verifikasi pembayaran atau buat tagihan massal &amp; perorangan
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const defaultCls =
                selectedClass && selectedClass !== 'Seluruh Kelas' && selectedClass !== 'Semua Kelas'
                  ? selectedClass
                  : 'Semua Kelas';
              setBulkTargetClass(defaultCls);
              setIndividualClass('');
              setIndividualStudentId('');
              setIndividualMonthIdx('');
              setIndividualYear('');
              setIndividualFormError('');
              setIsBulkModalOpen(true);
            }}
            className="flex w-full min-h-[42px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:opacity-95 active:scale-[0.98] whitespace-nowrap"
          >
            <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>+ Buat Tagihan</span>
          </button>
        </div>

        {/* Filter Status */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100/90 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'pending', label: 'Belum Lunas' },
              { id: 'paid', label: 'Lunas' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setStatusFilter(opt.id);
                setCurrentPage(1);
              }}
              className={`min-h-[36px] rounded-xl px-2 py-1 text-xs font-semibold transition-all whitespace-nowrap ${
                statusFilter === opt.id
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Dropdown Bulan & Kelas (2 Kolom Sejajar) */}
        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <select
              aria-label="Pilih Periode Tagihan"
              value={selectedPeriod}
              onChange={(e) => {
                setSelectedPeriod(e.target.value);
                setCurrentPage(1);
              }}
              className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200/90 bg-white px-3 pr-8 text-xs sm:text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {availablePeriods.map((period) => (
                <option key={period} value={period}>
                  {period}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Filter Kelas Administrasi"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200/90 bg-white px-3 pr-8 text-xs sm:text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Semua Kelas">Semua Kelas</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Kolom Cari Siswa */}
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
            placeholder="Cari nama siswa..."
            aria-label="Cari nama siswa"
            className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </section>

      {/* Daftar Tagihan Siswa (1 Kolom Ramping) */}
      <section
        data-tour="bendahara-spp-list"
        aria-label="Daftar Tagihan Siswa"
        className="space-y-2.5"
      >
        {filteredBills.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white/80 px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-900/60">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Tidak ada tagihan yang sesuai filter
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ubah filter status atau buat tagihan baru untuk periode ini.
            </p>
          </div>
        ) : (
          <>
            {paginatedBills.map((bill) => {
              const isPaid = bill.status === 'paid';
              const student = studentMap[bill.studentId || 's2'];
              const studentDisplay = student?.fullName || bill.studentName || 'Siswa';
              const classLabel = student?.className || bill.className;
              const avatarStudent = student || {
                fullName: studentDisplay,
                gender: 'L' as const,
              };

              return (
                <div
                  key={bill.id}
                  className="rounded-2xl border border-white/80 bg-white/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none not-italic"
                >
                  {/* Baris 1 — Identitas & Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StudentAvatar
                        student={avatarStudent}
                        sizeClass="w-10 h-10"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                          {studentDisplay}
                        </h3>
                        {classLabel && (
                          <span className="mt-0.5 inline-block rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-600 dark:bg-sky-900/30 dark:text-sky-300">
                            {classLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap ${
                        isPaid
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/70'
                          : 'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800/70'
                      }`}
                    >
                      {isPaid && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                      <span>{isPaid ? 'Lunas' : 'Belum Lunas'}</span>
                    </span>
                  </div>

                  {/* Baris 2 — Rincian Tagihan & Nominal */}
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-slate-50/80 px-3 py-2 dark:bg-slate-700/40">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                        {bill.title}
                      </p>
                      <p className="mt-0.5 text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
                        {bill.periodLabel} • {isPaid ? `Bayar ${bill.paidDate}` : `Tempo ${bill.dueDate}`}
                      </p>
                    </div>
                    <p className="shrink-0 text-right text-sm font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                      {formatRupiah(bill.amount)}
                    </p>
                  </div>

                  {/* Baris 3 — Tombol Aksi */}
                  <div className="mt-3 flex items-center gap-2">
                    {isPaid ? (
                      <button
                        type="button"
                        onClick={() => setSelectedReceipt(bill)}
                        className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/90 px-3.5 text-xs sm:text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-100 dark:border-teal-800/70 dark:bg-teal-950/70 dark:text-teal-300 dark:hover:bg-teal-900/60 whitespace-nowrap"
                      >
                        <Receipt className="h-4 w-4" aria-hidden="true" />
                        <span>Lihat Kuitansi</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setWhatsappTarget(bill)}
                          aria-label={`Kirim pengingat WhatsApp ke wali ${studentDisplay}`}
                          title="Kirim pengingat WhatsApp"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmMethod('Transfer Bank BSI');
                            setConfirmBill(bill);
                          }}
                          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-3.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 active:scale-[0.98] whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Tandai Lunas</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Bar Paginasi 2 Baris Rapi */}
            <nav
              aria-label="Navigasi Halaman Tagihan SPP"
              className="flex flex-col gap-2.5 pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/50 not-italic"
            >
              {/* Baris 1: Info Halaman Rata Tengah */}
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">
                Menampilkan {startIndex + 1}&ndash;{endIndex} dari {totalFiltered} tagihan &bull; Hal. {safeCurrentPage}/{totalPages}
              </div>

              {/* Baris 2: Tombol Navigasi 2 Kolom Sejajar */}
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

      {/* Modal Buat Tagihan (Massal & Perorangan) */}
      {isBulkModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bill-modal-title"
            onClick={() => setIsBulkModalOpen(false)}
          >
            <form
              onSubmit={handleFormSubmit}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[92dvh] flex flex-col rounded-3xl border border-white/80 bg-white/95 shadow-2xl backdrop-blur-xl animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95"
            >
              {/* Header Modal */}
              <div className="p-5 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3
                      id="bill-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100 truncate"
                    >
                      {billMode === 'massal'
                        ? `Buat Tagihan Massal (${targetStudentsForBulk.length} Siswa)`
                        : 'Buat Tagihan Perorangan'}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {billMode === 'massal'
                        ? bulkTargetClass === 'Semua Kelas'
                          ? 'Menerbitkan tagihan SPP bulanan ke seluruh kelas'
                          : `Menerbitkan tagihan SPP bulanan ke seluruh siswa ${bulkTargetClass}`
                        : 'Menerbitkan tagihan khusus atau susulan untuk 1 siswa'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsBulkModalOpen(false)}
                    aria-label="Tutup buat tagihan"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Segmented Pill Tabs: Massal (Kelas) | Perorangan (1 Siswa) */}
                <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100/90 p-1 mt-3 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setBillMode('massal');
                      setIndividualFormError('');
                    }}
                    className={`min-h-[38px] rounded-xl px-2 py-1.5 text-xs font-bold transition-all whitespace-nowrap flex items-center justify-center ${
                      billMode === 'massal'
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Massal (Kelas)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBillMode('perorangan');
                      setIndividualFormError('');
                    }}
                    className={`min-h-[38px] rounded-xl px-2 py-1.5 text-xs font-bold transition-all whitespace-nowrap flex items-center justify-center ${
                      billMode === 'perorangan'
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Perorangan (1 Siswa)
                  </button>
                </div>
              </div>

              {/* Form Content (Scrollable if viewport is small) */}
              <div className="flex-1 overflow-y-auto p-5 pt-3.5 space-y-3.5">
                {billMode === 'massal' ? (
                  <>
                    {/* Dropdown Target Kelas */}
                    <div>
                      <label
                        htmlFor="bulk-bill-class"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Target Kelas
                      </label>
                      <div className="relative">
                        <select
                          id="bulk-bill-class"
                          value={bulkTargetClass}
                          onChange={(e) => setBulkTargetClass(e.target.value)}
                          className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          {['Semua Kelas', ...classOptions].map((cOpt) => (
                            <option key={cOpt} value={cOpt}>
                              {cOpt}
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
                        htmlFor="bulk-bill-title"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Nama Tagihan
                      </label>
                      <input
                        id="bulk-bill-title"
                        type="text"
                        required
                        value={bulkTitle}
                        onChange={(e) => setBulkTitle(e.target.value)}
                        placeholder="Misal: SPP Bulanan Kelompok B"
                        className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="bulk-bill-month"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Bulan
                        </label>
                        <div className="relative">
                          <select
                            id="bulk-bill-month"
                            value={bulkMonthIdx}
                            onChange={(e) => setBulkMonthIdx(Number(e.target.value))}
                            className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3 pr-8 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            {INDONESIAN_MONTHS.map((m, idx) => (
                              <option key={m} value={idx}>
                                {m}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="bulk-bill-year"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Tahun
                        </label>
                        <div className="relative">
                          <select
                            id="bulk-bill-year"
                            value={bulkYear}
                            onChange={(e) => setBulkYear(Number(e.target.value))}
                            className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3 pr-8 text-sm font-semibold tabular-nums text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            {[2026, 2027, 2028].map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="bulk-bill-amount"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Nominal Default (Rp)
                        </label>
                        <input
                          id="bulk-bill-amount"
                          type="text"
                          inputMode="numeric"
                          required
                          value={bulkAmountStr}
                          onChange={(e) => setBulkAmountStr(e.target.value.replace(/\D/g, ''))}
                          className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm font-bold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="bulk-bill-due"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Jatuh Tempo
                        </label>
                        <input
                          id="bulk-bill-due"
                          type="text"
                          value={bulkDueDate}
                          onChange={(e) => setBulkDueDate(e.target.value)}
                          placeholder="10/01/2027"
                          className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* 2 Dropdown Berurutan: Pilih Kelas & Pilih Siswa */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="indiv-class-select"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Pilih Kelas
                        </label>
                        <div className="relative">
                          <select
                            id="indiv-class-select"
                            value={individualClass}
                            onChange={(e) => {
                              setIndividualClass(e.target.value);
                              setIndividualStudentId('');
                              setIndividualFormError('');
                            }}
                            className={`min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 ${
                              individualClass === ''
                                ? 'text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            <option value="">Pilih Kelompok Kelas</option>
                            {classOptions.map((cls) => (
                              <option key={cls} value={cls}>
                                {cls}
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
                          htmlFor="indiv-student-select"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Pilih Siswa
                        </label>
                        <div className="relative">
                          <select
                            id="indiv-student-select"
                            value={individualStudentId}
                            disabled={!individualClass}
                            onChange={(e) => {
                              setIndividualStudentId(e.target.value);
                              setIndividualFormError('');
                            }}
                            className={`min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-60 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:disabled:bg-slate-900/60 dark:disabled:text-slate-500 ${
                              individualStudentId === ''
                                ? 'text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            <option value="">Pilih Nama Siswa</option>
                            {individualStudentsList.map((st) => (
                              <option key={st.id} value={st.id}>
                                {st.fullName} ({st.name})
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Nama Tagihan */}
                    <div>
                      <label
                        htmlFor="indiv-title"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Nama Tagihan
                      </label>
                      <input
                        id="indiv-title"
                        type="text"
                        required
                        value={individualTitle}
                        onChange={(e) => {
                          setIndividualTitle(e.target.value);
                          setIndividualFormError('');
                        }}
                        placeholder="Misal: Seragam Olahraga / SPP Susulan"
                        className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>

                    {/* Bulan & Tahun */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="indiv-month"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Bulan
                        </label>
                        <div className="relative">
                          <select
                            id="indiv-month"
                            value={individualMonthIdx}
                            onChange={(e) => {
                              setIndividualMonthIdx(e.target.value);
                              setIndividualFormError('');
                            }}
                            className={`min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3 pr-8 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 ${
                              individualMonthIdx === ''
                                ? 'text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            <option value="">Pilih Bulan</option>
                            {INDONESIAN_MONTHS.map((m, idx) => (
                              <option key={m} value={String(idx)}>
                                {m}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="indiv-year"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Tahun
                        </label>
                        <div className="relative">
                          <select
                            id="indiv-year"
                            value={individualYear}
                            onChange={(e) => {
                              setIndividualYear(e.target.value);
                              setIndividualFormError('');
                            }}
                            className={`min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3 pr-8 text-sm font-semibold tabular-nums focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 ${
                              individualYear === ''
                                ? 'text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            <option value="">Pilih Tahun</option>
                            {[2026, 2027, 2028].map((yr) => (
                              <option key={yr} value={String(yr)}>
                                {yr}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Nominal (Rp) & Jatuh Tempo */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="indiv-amount"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Nominal (Rp)
                        </label>
                        <input
                          id="indiv-amount"
                          type="text"
                          inputMode="numeric"
                          required
                          value={individualAmountStr}
                          onChange={(e) => setIndividualAmountStr(e.target.value.replace(/\D/g, ''))}
                          placeholder="250000"
                          className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm font-bold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="indiv-due"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Jatuh Tempo
                        </label>
                        <input
                          id="indiv-due"
                          type="text"
                          value={individualDueDate}
                          onChange={(e) => setIndividualDueDate(e.target.value)}
                          placeholder="10/01/2027"
                          className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    {/* Catatan Tambahan (Opsional) */}
                    <div>
                      <label
                        htmlFor="indiv-note"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Catatan Tambahan (Opsional)
                      </label>
                      <input
                        id="indiv-note"
                        type="text"
                        value={individualNote}
                        onChange={(e) => setIndividualNote(e.target.value)}
                        placeholder="Misal: Potongan bersaudara atau Ukuran M"
                        className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Action Buttons: Batal & Terbitkan */}
              <div className="p-5 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                {billMode === 'perorangan' && individualFormError && (
                  <p
                    role="alert"
                    className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 dark:bg-rose-950/60 dark:text-rose-300"
                  >
                    {individualFormError}
                  </p>
                )}
                <div className="grid grid-cols-[1fr_1.4fr] gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsBulkModalOpen(false)}
                    className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors whitespace-nowrap flex items-center justify-center"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-3 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.99] transition-all whitespace-nowrap flex items-center justify-center"
                  >
                    {billMode === 'massal'
                      ? `Terbitkan (${targetStudentsForBulk.length} Siswa)`
                      : 'Terbitkan Tagihan'}
                  </button>
                </div>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Modal Konfirmasi Tandai Lunas */}
      {confirmBill &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-paid-title"
            onClick={() => setConfirmBill(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl space-y-3.5 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95"
            >
              <div>
                <h3
                  id="confirm-paid-title"
                  className="text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  Konfirmasi Pelunasan SPP
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Tandai tagihan{' '}
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {confirmBill.studentName || studentMap[confirmBill.studentId || 's2']?.fullName}
                  </span>{' '}
                  sebagai lunas dan buat nomor kuitansi resmi otomatis.
                </p>
              </div>

              <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-3 text-xs space-y-1 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Periode</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {confirmBill.periodLabel}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Nominal</span>
                  <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {formatRupiah(confirmBill.amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Tanggal Lunas</span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {todayDate}
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-payment-method"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Metode Pembayaran
                </label>
                <select
                  id="confirm-payment-method"
                  value={confirmMethod}
                  onChange={(e) => setConfirmMethod(e.target.value)}
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="Transfer Bank BSI">Transfer Bank BSI</option>
                  <option value="QRIS Sekolah">QRIS Sekolah</option>
                  <option value="Transfer Bank Mandiri">Transfer Bank Mandiri</option>
                  <option value="Tunai di Tata Usaha">Tunai di Tata Usaha</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmBill(null)}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMarkPaid(confirmBill.id, confirmMethod);
                    setConfirmBill(null);
                  }}
                  className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2 text-sm font-bold text-white shadow-sm"
                >
                  Ya, Tandai Lunas
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal Pengingat WhatsApp Ramah */}
      {whatsappTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wa-reminder-title"
            onClick={() => setWhatsappTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl space-y-3.5 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3
                    id="wa-reminder-title"
                    className="text-sm font-bold text-slate-900 dark:text-slate-100"
                  >
                    Pengingat WhatsApp Wali
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setWhatsappTarget(null)}
                  aria-label="Tutup pengingat WhatsApp"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
                {whatsappMessage}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard?.writeText) {
                      void navigator.clipboard
                        .writeText(whatsappMessage)
                        .then(() => onNotice('✓ Pesan pengingat disalin'))
                        .catch(() => onNotice('Silakan salin pesan secara manual'));
                    }
                  }}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin Pesan</span>
                </button>

                <a
                  href={`https://wa.me/${formatShortWhatsappPhone(
                    studentMap[whatsappTarget.studentId || 's2']?.parentPhone
                  )}?text=${encodeURIComponent(whatsappMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setWhatsappTarget(null)}
                  className="min-h-[44px] rounded-2xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white flex items-center justify-center gap-1.5 hover:bg-emerald-700 shadow-sm"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kirim WA</span>
                </a>
              </div>
            </div>
          </div>,
          document.body
        )}

      <OfficialReceiptModal
        receipt={selectedReceipt}
        studentName={
          selectedReceipt?.studentName ||
          studentMap[selectedReceipt?.studentId || 's2']?.fullName ||
          'Siswa'
        }
        schoolName={schoolName}
        className={className}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
};

/* ============================================================================
 * 3. TAB TABUNGAN (SETORAN & PENARIKAN KOLEKTIF)
 * ========================================================================== */

interface TreasurerTabunganViewProps {
  students: StudentRecord[];
  allStudents?: StudentRecord[];
  savingsTransactions: SavingsTransaction[];
  allSavingsTransactions?: SavingsTransaction[];
  schoolName: string;
  className: string;
  selectedClass?: string;
  todayDate: string;
  onAddTransaction: (payload: {
    studentId: string;
    type: 'deposit' | 'withdrawal';
    amount: number;
    date: string;
    note: string;
  }) => void;
}

export const TreasurerTabunganView: React.FC<TreasurerTabunganViewProps> = ({
  students,
  allStudents,
  savingsTransactions,
  allSavingsTransactions,
  schoolName,
  className,
  selectedClass,
  todayDate,
  onAddTransaction,
}) => {
  const initialClassFilter =
    selectedClass &&
    selectedClass !== 'Semua Kelas' &&
    selectedClass !== 'Seluruh Kelas'
      ? selectedClass
      : 'Semua Kelas';

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>(initialClassFilter);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isInputOpen, setIsInputOpen] = useState(false);
  const [defaultStudentId, setDefaultStudentId] = useState<string | undefined>(undefined);
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [isLedgerPrintActive, setIsLedgerPrintActive] = useState(false);

  useEffect(() => {
    if (selectedClass) {
      if (selectedClass === 'Semua Kelas' || selectedClass === 'Seluruh Kelas') {
        setClassFilter('Semua Kelas');
      } else {
        setClassFilter(selectedClass);
      }
      setCurrentPage(1);
    }
  }, [selectedClass]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleClassFilterChange = (cls: string) => {
    setClassFilter(cls);
    setCurrentPage(1);
  };

  const handleResetFilter = () => {
    setSearchQuery('');
    setClassFilter('Semua Kelas');
    setCurrentPage(1);
  };

  const allBalancesByStudent = useMemo(() => {
    const map: Record<string, number> = {};
    const studentList = allStudents && allStudents.length > 0 ? allStudents : students;
    const txList =
      allSavingsTransactions && allSavingsTransactions.length > 0
        ? allSavingsTransactions
        : savingsTransactions;
    for (const s of studentList) map[s.id] = 0;
    for (const tx of txList) {
      const sid = tx.studentId || 's2';
      map[sid] = (map[sid] ?? 0) + (tx.type === 'deposit' ? tx.amount : -tx.amount);
    }
    return map;
  }, [allStudents, students, allSavingsTransactions, savingsTransactions]);

  const triggerPrint = buildPrintCleanupHook();

  useEffect(() => {
    if (!selectedStudent) setIsLedgerPrintActive(false);
  }, [selectedStudent]);

  const studentStats = useMemo(() => {
    const studentList = allStudents && allStudents.length > 0 ? allStudents : students;
    const txList =
      allSavingsTransactions && allSavingsTransactions.length > 0
        ? allSavingsTransactions
        : savingsTransactions;

    const map: Record<
      string,
      { balance: number; deposits: number; withdrawals: number; count: number }
    > = {};
    for (const s of studentList) {
      map[s.id] = { balance: 0, deposits: 0, withdrawals: 0, count: 0 };
    }

    for (const tx of txList) {
      const sid = tx.studentId || 's2';
      if (!map[sid]) {
        map[sid] = { balance: 0, deposits: 0, withdrawals: 0, count: 0 };
      }
      if (tx.type === 'deposit') {
        map[sid].deposits += tx.amount;
        map[sid].balance += tx.amount;
      } else {
        map[sid].withdrawals += tx.amount;
        map[sid].balance -= tx.amount;
      }
      map[sid].count += 1;
    }

    let classBalance = 0;
    let classDeposits = 0;
    let classWithdrawals = 0;

    for (const tx of savingsTransactions) {
      if (tx.type === 'deposit') {
        classDeposits += tx.amount;
        classBalance += tx.amount;
      } else {
        classWithdrawals += tx.amount;
        classBalance -= tx.amount;
      }
    }

    const balancesOnly: Record<string, number> = {};
    for (const [sid, data] of Object.entries(map)) {
      balancesOnly[sid] = data.balance;
    }

    return {
      byStudent: map,
      balancesOnly,
      classBalance,
      classDeposits,
      classWithdrawals,
    };
  }, [students, allStudents, savingsTransactions, allSavingsTransactions]);

  const fullStudentList = allStudents && allStudents.length > 0 ? allStudents : students;

  const classOptions = useMemo(() => {
    const merged = new Set<string>(CLASS_GROUP_OPTIONS);
    for (const s of fullStudentList) {
      if (s.className && s.className.trim()) {
        merged.add(s.className.trim());
      }
    }
    return Array.from(merged);
  }, [fullStudentList]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fullStudentList
      .filter((s) => {
        if (classFilter !== 'Semua Kelas' && s.className !== classFilter) {
          return false;
        }
        if (
          q &&
          !s.fullName.toLowerCase().includes(q) &&
          !s.name.toLowerCase().includes(q) &&
          !(s.parentName && s.parentName.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'id'));
  }, [fullStudentList, classFilter, searchQuery]);

  const STUDENTS_PER_PAGE = 5;
  const totalFiltered = filteredStudents.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / STUDENTS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * STUDENTS_PER_PAGE;
  const endIndex = Math.min(startIndex + STUDENTS_PER_PAGE, totalFiltered);
  const paginatedStudents = useMemo(() => {
    return filteredStudents.slice(startIndex, endIndex);
  }, [filteredStudents, startIndex, endIndex]);

  const selectedStudentTransactions = useMemo(() => {
    if (!selectedStudent) return [];
    const txList =
      allSavingsTransactions && allSavingsTransactions.length > 0
        ? allSavingsTransactions
        : savingsTransactions;
    return txList
      .filter((tx) => (tx.studentId || 's2') === selectedStudent.id)
      .sort((a, b) => toTimestampMs(b.date) - toTimestampMs(a.date));
  }, [selectedStudent, allSavingsTransactions, savingsTransactions]);

  const handlePrintStudentLedger = () => {
    setIsLedgerPrintActive(true);
    triggerPrint();
  };

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* Ringkasan Saldo Kelas + Tombol + Input Mutasi */}
      <section
        data-tour="bendahara-tabungan-summary"
        aria-label="Ringkasan Saldo Tabungan Kelas"
        className="rounded-3xl bg-gradient-to-br from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] p-4 sm:p-5 text-white shadow-md shadow-purple-500/20 dark:from-slate-800 dark:via-purple-950/75 dark:to-rose-950/65 dark:shadow-none space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <p className="text-xs font-medium text-white/85">
              Total Saldo Tabungan Kelas ({className})
            </p>
            <p className="mt-0.5 text-2xl font-bold tabular-nums text-white">
              {formatRupiah(studentStats.classBalance)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDefaultStudentId(undefined);
              setIsInputOpen(true);
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-teal-800 shadow-sm hover:bg-white/95 active:scale-[0.98] whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Input Mutasi</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur-sm">
            <p className="text-[11px] text-white/80">Total Setoran</p>
            <p className="text-sm font-bold tabular-nums text-white">
              +{formatRupiah(studentStats.classDeposits)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur-sm">
            <p className="text-[11px] text-white/80">Total Penarikan</p>
            <p className="text-sm font-bold tabular-nums text-white">
              -{formatRupiah(studentStats.classWithdrawals)}
            </p>
          </div>
        </div>
      </section>

      {/* Daftar Saldo Siswa */}
      <section
        data-tour="bendahara-tabungan-list"
        aria-label="Daftar Saldo Tabungan Siswa"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Saldo Tabungan Siswa
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Ketuk nama siswa untuk melihat riwayat &amp; cetak mutasi A4
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {/* Kolom Pencarian Siswa */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Cari nama siswa..."
              aria-label="Cari saldo siswa"
              className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Dropdown Filter Kelas */}
          <div className="relative">
            <select
              id="tabungan-class-filter"
              value={classFilter}
              onChange={(e) => handleClassFilterChange(e.target.value)}
              aria-label="Filter kelas tabungan"
              className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200/90 bg-white px-3.5 pr-9 text-xs sm:text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Semua Kelas">Semua Kelas ({fullStudentList.length} Siswa)</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>
        </div>

        {totalFiltered === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700/80 p-6 text-center space-y-2.5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
              <MoneyBagIcon className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Tidak Ada Siswa yang Ditemukan
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
              Tidak ada data saldo siswa yang cocok dengan filter kelas atau kata kunci &quot;{searchQuery}&quot;.
            </p>
            <button
              type="button"
              onClick={handleResetFilter}
              className="mt-1 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-50 dark:bg-teal-900/40 border border-teal-200/80 dark:border-teal-700/80 px-3.5 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/70 transition-colors"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filter</span>
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {paginatedStudents.map((student) => {
                const info = studentStats.byStudent[student.id] ?? {
                  balance: 0,
                  count: 0,
                };
                return (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => setSelectedStudent(student)}
                    className="w-full flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white/95 px-3.5 py-2.5 text-left transition-all hover:border-purple-200 hover:bg-purple-50/25 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-purple-700/60"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <StudentAvatar student={student} sizeClass="h-9 w-9" />
                      <div className="min-w-0">
                        <p className="truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                          {student.fullName}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {student.parentName} &bull; {student.className || 'Kel. Bintang Kejora'} &bull; {info.count} mutasi
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs sm:text-sm font-bold tabular-nums text-teal-700 dark:text-teal-300">
                        {formatRupiah(info.balance)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bar Paginasi 2 Baris Rapi */}
            <nav
              aria-label="Navigasi Halaman Saldo Siswa"
              className="flex flex-col gap-2 pt-3 mt-1 border-t border-slate-100 dark:border-slate-700/50 not-italic"
            >
              {/* Baris 1: Info Halaman Rata Tengah */}
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">
                Menampilkan {startIndex + 1}&ndash;{endIndex} dari {totalFiltered} siswa &bull; Hal. {safeCurrentPage}/{totalPages}
              </div>

              {/* Baris 2: Tombol Navigasi 2 Kolom Sejajar */}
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

      <QuickSavingsMutationModal
        isOpen={isInputOpen}
        students={students}
        allStudents={allStudents}
        balancesByStudent={allBalancesByStudent}
        defaultStudentId={defaultStudentId}
        selectedClass={selectedClass}
        todayDate={todayDate}
        onClose={() => setIsInputOpen(false)}
        onSubmit={onAddTransaction}
      />

      {/* Modal Riwayat Mutasi Siswa + Cetak Mutasi A4 */}
      {selectedStudent &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="print:hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-ledger-title"
            onClick={() => setSelectedStudent(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[86dvh] flex flex-col rounded-3xl border border-white/80 bg-white/95 shadow-2xl backdrop-blur-xl animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 p-4 dark:border-slate-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <StudentAvatar student={selectedStudent} sizeClass="h-9 w-9" />
                  <div className="min-w-0">
                    <h3
                      id="student-ledger-title"
                      className="truncate text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100"
                    >
                      Riwayat Mutasi &bull; {selectedStudent.fullName}
                    </h3>
                    <p className="text-xs font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                      Saldo Aktif:{' '}
                      {formatRupiah(studentStats.byStudent[selectedStudent.id]?.balance ?? 0)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  aria-label="Tutup riwayat mutasi"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {selectedStudentTransactions.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Belum ada transaksi tabungan untuk siswa ini.
                  </p>
                ) : (
                  selectedStudentTransactions.map((tx) => {
                    const isDeposit = tx.type === 'deposit';
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                            {tx.note}
                          </p>
                          <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                            {tx.date} &bull; {isDeposit ? 'Setoran' : 'Penarikan'}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-xs sm:text-sm font-bold tabular-nums ${
                            isDeposit
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {isDeposit ? '+' : '-'}
                          {formatRupiah(tx.amount)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 p-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    const sid = selectedStudent.id;
                    setSelectedStudent(null);
                    setDefaultStudentId(sid);
                    setIsInputOpen(true);
                  }}
                  className="min-h-[44px] rounded-2xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs sm:text-sm font-bold text-teal-800 hover:bg-teal-100 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-200"
                >
                  + Input Mutasi
                </button>
                <button
                  type="button"
                  onClick={handlePrintStudentLedger}
                  className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-3 py-2 text-xs sm:text-sm font-bold text-white flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Cetak Mutasi A4</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Printable A4 Sheet untuk Mutasi Siswa */}
      {selectedStudent &&
        isLedgerPrintActive &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="hidden print:block p-6 bg-white text-slate-900 not-italic">
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="border-b-2 border-teal-700 pb-3 flex items-start justify-between">
                <div>
                  <h1 className="text-xl font-bold text-teal-800 uppercase">{schoolName}</h1>
                  <p className="text-xs text-slate-600">
                    Buku Mutasi Tabungan Ceria &bull; {className}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-bold text-slate-900">{selectedStudent.fullName}</p>
                  <p className="text-slate-600">Wali: {selectedStudent.parentName}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-slate-500">Total Setoran</p>
                  <p className="mt-1 text-base font-bold tabular-nums text-emerald-700">
                    +{formatRupiah(studentStats.byStudent[selectedStudent.id]?.deposits ?? 0)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-slate-500">Total Penarikan</p>
                  <p className="mt-1 text-base font-bold tabular-nums text-amber-700">
                    -{formatRupiah(studentStats.byStudent[selectedStudent.id]?.withdrawals ?? 0)}
                  </p>
                </div>
                <div className="rounded-xl border border-teal-300 bg-teal-50 p-3">
                  <p className="text-teal-800 font-semibold">Saldo Akhir</p>
                  <p className="mt-1 text-base font-bold tabular-nums text-teal-900">
                    {formatRupiah(studentStats.byStudent[selectedStudent.id]?.balance ?? 0)}
                  </p>
                </div>
              </div>

              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-300 bg-slate-50 text-left">
                    <th className="py-2 px-2">Tanggal</th>
                    <th className="py-2 px-2">Jenis</th>
                    <th className="py-2 px-2">Keterangan</th>
                    <th className="py-2 px-2 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedStudentTransactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-slate-200">
                      <td className="py-2 px-2 tabular-nums">{tx.date}</td>
                      <td className="py-2 px-2 font-semibold">
                        {tx.type === 'deposit' ? 'Setoran' : 'Penarikan'}
                      </td>
                      <td className="py-2 px-2">{tx.note}</td>
                      <td className="py-2 px-2 text-right font-bold tabular-nums">
                        {tx.type === 'deposit' ? '+' : '-'}
                        {formatRupiah(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

/* ============================================================================
 * 4. TAB LAPORAN (REKAP KEUANGAN & CETAK A4)
 * ========================================================================== */

interface TreasurerLaporanViewProps {
  students: StudentRecord[];
  feePayments: FeePaymentRecord[];
  savingsTransactions: SavingsTransaction[];
  schoolName: string;
  className: string;
  academicYear: string;
  todayDate: string;
}

export const TreasurerLaporanView: React.FC<TreasurerLaporanViewProps> = ({
  students,
  feePayments,
  savingsTransactions,
  schoolName,
  className,
  academicYear,
  todayDate,
}) => {
  const [selectedMonth, setSelectedMonth] = useState(11); // Desember
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number | null>(null);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);

  const triggerPrint = buildPrintCleanupHook();
  const selectedPeriodLabel = `${INDONESIAN_MONTHS[selectedMonth]} ${selectedYear}`;

  const studentMap = useMemo(() => {
    const map: Record<string, StudentRecord> = {};
    for (const s of students) map[s.id] = s;
    return map;
  }, [students]);

  const reportData = useMemo(() => {
    let totalSppMasuk = 0;
    let totalSetoranTabungan = 0;
    let totalPenarikan = 0;

    const weeks = [
      { label: 'Mgg 1', range: 'Tgl 1–7', spp: 0, tabungan: 0 },
      { label: 'Mgg 2', range: 'Tgl 8–14', spp: 0, tabungan: 0 },
      { label: 'Mgg 3', range: 'Tgl 15–21', spp: 0, tabungan: 0 },
      { label: 'Mgg 4', range: 'Tgl 22–31', spp: 0, tabungan: 0 },
    ];

    type ReportRow = {
      id: string;
      date: string;
      studentName: string;
      category: string;
      description: string;
      amount: number;
      isOutgoing: boolean;
    };

    const rows: ReportRow[] = [];

    for (const p of feePayments) {
      if (p.status !== 'paid') continue;
      const parsedPaid = parseDDMMYYYY(p.paidDate);
      const matchesMonth = parsedPaid
        ? parsedPaid.month === selectedMonth && parsedPaid.year === selectedYear
        : p.periodLabel === selectedPeriodLabel;

      if (!matchesMonth) continue;

      totalSppMasuk += p.amount;
      const day = parsedPaid?.day ?? 10;
      const weekIdx = Math.min(3, Math.floor((day - 1) / 7));
      weeks[weekIdx].spp += p.amount;

      rows.push({
        id: `rep-spp-${p.id}`,
        date: p.paidDate || p.dueDate,
        studentName: studentMap[p.studentId || 's2']?.fullName || p.studentName || 'Siswa',
        category: 'SPP Masuk',
        description: `${p.title} (${p.paymentMethod || 'Lunas'})`,
        amount: p.amount,
        isOutgoing: false,
      });
    }

    for (const tx of savingsTransactions) {
      const parsed = parseDDMMYYYY(tx.date);
      if (!parsed || parsed.month !== selectedMonth || parsed.year !== selectedYear) {
        continue;
      }

      if (tx.type === 'deposit') {
        totalSetoranTabungan += tx.amount;
        const weekIdx = Math.min(3, Math.floor((parsed.day - 1) / 7));
        weeks[weekIdx].tabungan += tx.amount;
      } else {
        totalPenarikan += tx.amount;
      }

      rows.push({
        id: `rep-sav-${tx.id}`,
        date: tx.date,
        studentName: studentMap[tx.studentId || 's2']?.fullName || tx.studentName || 'Siswa',
        category: tx.type === 'deposit' ? 'Setoran Tabungan' : 'Penarikan Tabungan',
        description: tx.note,
        amount: tx.amount,
        isOutgoing: tx.type === 'withdrawal',
      });
    }

    rows.sort((a, b) => toTimestampMs(b.date) - toTimestampMs(a.date));

    const maxWeekValue = Math.max(
      100000,
      ...weeks.map((w) => Math.max(w.spp, w.tabungan))
    );

    return {
      totalSppMasuk,
      totalSetoranTabungan,
      totalPenarikan,
      netCashFlow: totalSppMasuk + totalSetoranTabungan - totalPenarikan,
      weeks,
      maxWeekValue,
      rows,
    };
  }, [
    feePayments,
    savingsTransactions,
    selectedMonth,
    selectedYear,
    selectedPeriodLabel,
    studentMap,
  ]);

  const activeSchoolTitle = schoolName.trim() || 'TK. HARAPAN BUNDA';

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* Filter Periode + Tombol Cetak Laporan A4 */}
      <section
        data-tour="bendahara-laporan-filter"
        aria-label="Filter Periode Laporan"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Laporan Keuangan Sekolah
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rekapitulasi SPP &amp; Tabungan periode {selectedPeriodLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsPrintPreviewOpen(true)}
            className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:opacity-95 active:scale-[0.98] whitespace-nowrap"
          >
            <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Cetak Laporan PDF (A4)</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="relative">
            <select
              aria-label="Pilih Bulan Laporan"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(Number(e.target.value));
                setSelectedWeekIndex(null);
              }}
              className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200/90 bg-white px-3.5 pr-9 text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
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
              aria-label="Pilih Tahun Laporan"
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(Number(e.target.value));
                setSelectedWeekIndex(null);
              }}
              className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200/90 bg-white px-3.5 pr-9 text-sm font-semibold tabular-nums text-slate-800 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {[2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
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

      {/* 4 Kartu Rekap (Grid 2x2) */}
      <section aria-label="Ringkasan Angka Keuangan" className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/80 p-3.5 dark:border-sky-800/60 dark:bg-sky-950/45">
          <p className="text-xs font-bold text-sky-800 dark:text-sky-300 leading-snug">
            Total SPP Masuk
          </p>
          <p className="mt-1 text-[15px] min-[380px]:text-lg font-bold tracking-tight tabular-nums whitespace-nowrap text-sky-700 dark:text-sky-200">
            {formatRupiah(reportData.totalSppMasuk)}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/80 p-3.5 dark:border-emerald-800/60 dark:bg-emerald-950/45">
          <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 leading-snug">
            Total Setoran Tabungan
          </p>
          <p className="mt-1 text-[15px] min-[380px]:text-lg font-bold tracking-tight tabular-nums whitespace-nowrap text-emerald-700 dark:text-emerald-200">
            {formatRupiah(reportData.totalSetoranTabungan)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-3.5 dark:border-amber-800/60 dark:bg-amber-950/45">
          <p className="text-xs font-bold text-amber-800 dark:text-amber-300 leading-snug">
            Total Penarikan
          </p>
          <p className="mt-1 text-[15px] min-[380px]:text-lg font-bold tracking-tight tabular-nums whitespace-nowrap text-amber-700 dark:text-amber-200">
            {formatRupiah(reportData.totalPenarikan)}
          </p>
        </div>

        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/80 p-3.5 dark:border-teal-800/60 dark:bg-teal-950/45">
          <p className="text-xs font-bold text-teal-800 dark:text-teal-300 leading-snug">
            Total Kas
          </p>
          <p className="mt-1 text-[15px] min-[380px]:text-lg font-bold tracking-tight tabular-nums whitespace-nowrap text-teal-700 dark:text-teal-200">
            {formatRupiah(reportData.netCashFlow)}
          </p>
        </div>
      </section>

      {/* Grafik Batang Sederhana: SPP vs Tabungan Mingguan */}
      <section
        data-tour="bendahara-laporan-chart"
        aria-label="Grafik Pemasukan Mingguan"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Pemasukan Mingguan ({selectedPeriodLabel})
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Perbandingan SPP Masuk vs Setoran Tabungan (ketuk minggu untuk rincian)
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
              <span>SPP</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              <span>Tabungan</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2.5 pt-2">
          {reportData.weeks.map((week, idx) => {
            const sppPct =
              week.spp > 0
                ? Math.max(10, Math.round((week.spp / reportData.maxWeekValue) * 100))
                : 4;
            const tabPct =
              week.tabungan > 0
                ? Math.max(10, Math.round((week.tabungan / reportData.maxWeekValue) * 100))
                : 4;
            const isSelected = selectedWeekIndex === idx;

            return (
              <button
                key={week.label}
                type="button"
                onClick={() => setSelectedWeekIndex(isSelected ? null : idx)}
                className={`rounded-2xl border p-2.5 transition-all flex flex-col items-center gap-2 ${
                  isSelected
                    ? 'border-teal-400 bg-teal-50/70 dark:border-teal-600 dark:bg-teal-950/50'
                    : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/50'
                }`}
              >
                <div className="flex h-28 w-full items-end justify-center gap-1.5">
                  <div
                    className="w-4 sm:w-5 rounded-t-lg bg-gradient-to-t from-sky-600 to-sky-400 transition-all duration-300"
                    style={{ height: `${sppPct}%` }}
                    title={`SPP: ${formatRupiah(week.spp)}`}
                  />
                  <div
                    className="w-4 sm:w-5 rounded-t-lg bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-300"
                    style={{ height: `${tabPct}%` }}
                    title={`Tabungan: ${formatRupiah(week.tabungan)}`}
                  />
                </div>
                <div className="text-center">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {week.label}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {week.range}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {selectedWeekIndex !== null && reportData.weeks[selectedWeekIndex] && (
          <div className="rounded-2xl border border-teal-100 bg-teal-50/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs dark:border-teal-800/60 dark:bg-teal-950/40">
            <span className="font-bold text-teal-800 dark:text-teal-200">
              {reportData.weeks[selectedWeekIndex].label} ({reportData.weeks[selectedWeekIndex].range})
            </span>
            <div className="flex items-center gap-3 tabular-nums font-semibold">
              <span className="text-sky-700 dark:text-sky-300">
                SPP: {formatRupiah(reportData.weeks[selectedWeekIndex].spp)}
              </span>
              <span className="text-emerald-700 dark:text-emerald-300">
                Tabungan: {formatRupiah(reportData.weeks[selectedWeekIndex].tabungan)}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Modal Pratinjau & Cetak Laporan PDF A4 */}
      {isPrintPreviewOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              className="print:hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 backdrop-blur-sm not-italic"
              role="dialog"
              aria-modal="true"
              aria-labelledby="a4-report-title"
              onClick={() => setIsPrintPreviewOpen(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-3xl border border-white/80 bg-white shadow-2xl overflow-hidden animate-sheet-up dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <div>
                    <h3
                      id="a4-report-title"
                      className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100"
                    >
                      Pratinjau Laporan Keuangan A4
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {activeSchoolTitle} &bull; {selectedPeriodLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPrintPreviewOpen(false)}
                    aria-label="Tutup pratinjau laporan"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Konten Pratinjau A4 */}
                <div className="flex-1 overflow-y-auto bg-slate-100/80 p-3 sm:p-5 dark:bg-slate-950/60">
                  <div className="mx-auto max-w-xl rounded-2xl bg-white p-5 sm:p-6 text-slate-900 shadow-sm space-y-4">
                    <div className="border-b-2 border-teal-700 pb-3 flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-base sm:text-lg font-bold text-teal-800 uppercase">
                          {activeSchoolTitle}
                        </h4>
                        <p className="text-xs text-slate-600">
                          Laporan Rekapitulasi Keuangan &bull; {className} &bull; TA {academicYear}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        <p className="font-bold text-slate-900">{selectedPeriodLabel}</p>
                        <p className="text-slate-500 tabular-nums">Cetak: {todayDate}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="rounded-xl border border-slate-200 p-2.5">
                        <p className="text-slate-500">SPP Masuk</p>
                        <p className="mt-0.5 font-bold tabular-nums text-sky-700 whitespace-nowrap">
                          {formatRupiah(reportData.totalSppMasuk)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 p-2.5">
                        <p className="text-slate-500">Setoran Tabungan</p>
                        <p className="mt-0.5 font-bold tabular-nums text-emerald-700 whitespace-nowrap">
                          {formatRupiah(reportData.totalSetoranTabungan)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 p-2.5">
                        <p className="text-slate-500">Penarikan</p>
                        <p className="mt-0.5 font-bold tabular-nums text-amber-700 whitespace-nowrap">
                          {formatRupiah(reportData.totalPenarikan)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-2.5">
                        <p className="text-teal-700 font-semibold">Total Kas</p>
                        <p className="mt-0.5 font-bold tabular-nums text-teal-800 whitespace-nowrap">
                          {formatRupiah(reportData.netCashFlow)}
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-[11px]">
                        <thead>
                          <tr className="border-b-2 border-slate-300 bg-slate-50 text-left">
                            <th className="py-2 px-1.5">Tanggal</th>
                            <th className="py-2 px-1.5">Nama Siswa</th>
                            <th className="py-2 px-1.5">Jenis</th>
                            <th className="py-2 px-1.5 text-right">Nominal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.rows.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="py-4 text-center text-slate-500">
                                Belum ada transaksi pada periode {selectedPeriodLabel}.
                              </td>
                            </tr>
                          ) : (
                            reportData.rows.map((row) => (
                              <tr key={row.id} className="border-b border-slate-200">
                                <td className="py-1.5 px-1.5 tabular-nums whitespace-nowrap">
                                  {row.date}
                                </td>
                                <td className="py-1.5 px-1.5 font-semibold">{row.studentName}</td>
                                <td className="py-1.5 px-1.5 text-slate-600">{row.category}</td>
                                <td
                                  className={`py-1.5 px-1.5 text-right font-bold tabular-nums whitespace-nowrap ${
                                    row.isOutgoing ? 'text-amber-700' : 'text-emerald-700'
                                  }`}
                                >
                                  {row.isOutgoing ? '-' : '+'}
                                  {formatRupiah(row.amount)}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid grid-cols-2 gap-6 pt-4 text-center text-xs text-slate-700">
                      <div>
                        <p>Mengetahui,</p>
                        <p className="font-semibold">Kepala Sekolah</p>
                        <div className="h-12" />
                        <p className="font-bold text-slate-900 underline">
                          Kepala {activeSchoolTitle}
                        </p>
                      </div>
                      <div>
                        <p>{todayDate}</p>
                        <p className="font-semibold">Bendahara Sekolah</p>
                        <div className="h-12" />
                        <p className="font-bold text-slate-900 underline">
                          Bendahara {activeSchoolTitle}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 p-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsPrintPreviewOpen(false)}
                    className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={triggerPrint}
                    className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2 text-sm font-bold text-white flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Cetak / Simpan PDF</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Versi Cetak A4 Bersih */}
            <div className="hidden print:block p-6 bg-white text-slate-900 not-italic">
              <div className="max-w-3xl mx-auto space-y-5">
                <div className="border-b-2 border-teal-700 pb-3 flex items-start justify-between">
                  <div>
                    <h1 className="text-xl font-bold text-teal-800 uppercase">
                      {activeSchoolTitle}
                    </h1>
                    <p className="text-xs text-slate-600">
                      Laporan Rekapitulasi Keuangan &bull; {className} &bull; Tahun Ajaran{' '}
                      {academicYear}
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-bold text-slate-900">Periode: {selectedPeriodLabel}</p>
                    <p className="text-slate-600 tabular-nums">Dicetak: {todayDate}</p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-200 p-3">
                    <p className="text-slate-500">Total SPP Masuk</p>
                    <p className="mt-1 text-base font-bold tabular-nums text-sky-700 whitespace-nowrap">
                      {formatRupiah(reportData.totalSppMasuk)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3">
                    <p className="text-slate-500">Total Setoran Tabungan</p>
                    <p className="mt-1 text-base font-bold tabular-nums text-emerald-700 whitespace-nowrap">
                      {formatRupiah(reportData.totalSetoranTabungan)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3">
                    <p className="text-slate-500">Total Penarikan</p>
                    <p className="mt-1 text-base font-bold tabular-nums text-amber-700 whitespace-nowrap">
                      {formatRupiah(reportData.totalPenarikan)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3">
                    <p className="text-teal-700 font-semibold">Total Kas</p>
                    <p className="mt-1 text-base font-bold tabular-nums text-teal-800 whitespace-nowrap">
                      {formatRupiah(reportData.netCashFlow)}
                    </p>
                  </div>
                </div>

                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-300 bg-slate-50 text-left">
                      <th className="py-2 px-2">Tanggal</th>
                      <th className="py-2 px-2">Nama Siswa</th>
                      <th className="py-2 px-2">Kategori</th>
                      <th className="py-2 px-2">Keterangan</th>
                      <th className="py-2 px-2 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.rows.map((row) => (
                      <tr key={row.id} className="border-b border-slate-200">
                        <td className="py-1.5 px-2 tabular-nums">{row.date}</td>
                        <td className="py-1.5 px-2 font-semibold">{row.studentName}</td>
                        <td className="py-1.5 px-2">{row.category}</td>
                        <td className="py-1.5 px-2">{row.description}</td>
                        <td className="py-1.5 px-2 text-right font-bold tabular-nums">
                          {row.isOutgoing ? '-' : '+'}
                          {formatRupiah(row.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="grid grid-cols-2 gap-10 pt-8 text-center text-xs text-slate-700">
                  <div>
                    <p>Mengetahui,</p>
                    <p className="font-semibold">Kepala Sekolah</p>
                    <div className="h-16" />
                    <p className="font-bold text-slate-900 underline">
                      Kepala {activeSchoolTitle}
                    </p>
                  </div>
                  <div>
                    <p>{todayDate}</p>
                    <p className="font-semibold">Bendahara Sekolah</p>
                    <div className="h-16" />
                    <p className="font-bold text-slate-900 underline">
                      Bendahara {activeSchoolTitle}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
};

/* ============================================================================
 * 5. TAB RIWAYAT TRANSAKSI (ARSIP KRONOLOGIS)
 * ========================================================================== */

function formatDateYyyyMmDdToDdMmYyyy(yyyyMmDd: string): string {
  if (!yyyyMmDd) return '';
  const parts = yyyyMmDd.split('-');
  if (parts.length !== 3) return '';
  const [y, m, d] = parts;
  return `${d}/${m}/${y}`;
}

interface TreasurerRiwayatViewProps {
  students: StudentRecord[];
  feePayments: FeePaymentRecord[];
  savingsTransactions: SavingsTransaction[];
  schoolName: string;
  className: string;
  todayDate: string;
  onNotice: (message: string) => void;
}

export const TreasurerRiwayatView: React.FC<TreasurerRiwayatViewProps> = ({
  students,
  feePayments,
  savingsTransactions,
  schoolName,
  className,
  todayDate,
  onNotice,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'spp' | 'savings'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>('all');
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const ITEMS_PER_PAGE = 5;

  const [selectedReceipt, setSelectedReceipt] = useState<FeePaymentRecord | null>(null);
  const [selectedMutationDetail, setSelectedMutationDetail] = useState<{
    id: string;
    studentName: string;
    title: string;
    subtitle: string;
    date: string;
    amount: number;
    kind: 'spp' | 'deposit' | 'withdrawal';
    feeRecord?: FeePaymentRecord;
  } | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [categoryFilter, searchQuery, selectedMonthFilter, selectedDateFilter]);

  const studentNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of students) map[s.id] = s.fullName;
    return map;
  }, [students]);

  const allMutations = useMemo(() => {
    type MutationRow = {
      id: string;
      studentName: string;
      title: string;
      subtitle: string;
      date: string;
      timestampMs: number;
      amount: number;
      kind: 'spp' | 'deposit' | 'withdrawal';
      feeRecord?: FeePaymentRecord;
      periodLabel?: string;
    };

    const list: MutationRow[] = [];

    for (const p of feePayments) {
      if (p.status === 'paid') {
        const d = p.paidDate || p.dueDate;
        list.push({
          id: `m-spp-${p.id}`,
          studentName: studentNameMap[p.studentId || 's2'] || p.studentName || 'Siswa',
          title: `SPP ${p.periodLabel}`,
          subtitle: `${p.title} • ${p.paymentMethod || 'Lunas'}`,
          date: d,
          timestampMs: toTimestampMs(d),
          amount: p.amount,
          kind: 'spp',
          feeRecord: p,
          periodLabel: p.periodLabel,
        });
      }
    }

    for (const tx of savingsTransactions) {
      const isDep = tx.type === 'deposit';
      const parsedDate = parseDDMMYYYY(tx.date);
      const derivedPeriod = parsedDate
        ? `${INDONESIAN_MONTHS[parsedDate.month]} ${parsedDate.year}`
        : undefined;
      list.push({
        id: `m-sav-${tx.id}`,
        studentName: studentNameMap[tx.studentId || 's2'] || tx.studentName || 'Siswa',
        title: isDep ? 'Setoran Tabungan' : 'Penarikan Tabungan',
        subtitle: tx.note || (isDep ? 'Setoran tunai siswa' : 'Penarikan saldo tunai'),
        date: tx.date,
        timestampMs: toTimestampMs(tx.date),
        amount: tx.amount,
        kind: tx.type,
        periodLabel: derivedPeriod,
      });
    }

    return list.sort((a, b) => b.timestampMs - a.timestampMs);
  }, [feePayments, savingsTransactions, studentNameMap]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>(['Desember 2026', 'November 2026']);
    for (const m of allMutations) {
      if (m.periodLabel) set.add(m.periodLabel);
    }
    return Array.from(set).sort((a, b) => {
      const pa = parsePeriodLabel(a);
      const pb = parsePeriodLabel(b);
      if (!pa || !pb) return a.localeCompare(b, 'id');
      if (pb.year !== pa.year) return pb.year - pa.year;
      return pb.month - pa.month;
    });
  }, [allMutations]);

  const filteredMutations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const formattedTargetDate = selectedDateFilter
      ? formatDateYyyyMmDdToDdMmYyyy(selectedDateFilter)
      : '';

    return allMutations.filter((item) => {
      if (categoryFilter === 'spp' && item.kind !== 'spp') return false;
      if (categoryFilter === 'savings' && item.kind === 'spp') return false;

      if (selectedMonthFilter !== 'all') {
        if (
          item.periodLabel &&
          item.periodLabel.toLowerCase() !== selectedMonthFilter.toLowerCase()
        ) {
          if (!item.date.includes(selectedMonthFilter)) return false;
        } else if (!item.periodLabel && !item.date.includes(selectedMonthFilter)) {
          return false;
        }
      }

      if (formattedTargetDate) {
        if (item.date !== formattedTargetDate) return false;
      }

      if (query) {
        const matchName = item.studentName.toLowerCase().includes(query);
        const matchTitle = item.title.toLowerCase().includes(query);
        const matchSub = item.subtitle.toLowerCase().includes(query);
        if (!matchName && !matchTitle && !matchSub) return false;
      }

      return true;
    });
  }, [allMutations, categoryFilter, searchQuery, selectedMonthFilter, selectedDateFilter]);

  const totalFiltered = filteredMutations.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalFiltered);
  const paginatedMutations = useMemo(
    () => filteredMutations.slice(startIndex, endIndex),
    [filteredMutations, startIndex, endIndex]
  );

  const handleResetFilters = () => {
    setCategoryFilter('all');
    setSearchQuery('');
    setSelectedMonthFilter('all');
    setSelectedDateFilter('');
  };

  return (
    <div data-tour="bendahara-riwayat-filter" className="space-y-4 pb-24 not-italic">
      {/* Header Ringkas */}
      <section className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Riwayat Transaksi
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan {totalFiltered} dari {allMutations.length} mutasi keuangan tercatat
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
            <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Arsip Kas</span>
          </span>
        </div>

        {/* Filter Kategori (Segmented Pill Tabs) & Search & Time Filters */}
        <div className="space-y-2.5 pt-1">
          <div
            role="group"
            aria-label="Filter kategori mutasi"
            className="flex items-center gap-1.5 rounded-2xl bg-slate-100/80 p-1 dark:bg-slate-800/80"
          >
            {[
              { id: 'all', label: 'Semua' },
              { id: 'spp', label: 'SPP' },
              { id: 'savings', label: 'Tabungan' },
            ].map((tab) => {
              const isActive = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id as any)}
                  aria-pressed={isActive}
                  className={`flex-1 min-h-[36px] rounded-xl px-3 text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-purple-200'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama siswa atau keterangan..."
              aria-label="Cari nama siswa atau keterangan"
              className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white pl-10 pr-10 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* 2 Kolom Sejajar untuk Filter Waktu (Bulan & Tanggal) */}
          <div className="grid grid-cols-2 gap-2">
            <select
              value={selectedMonthFilter}
              onChange={(e) => setSelectedMonthFilter(e.target.value)}
              aria-label="Filter Bulan"
              className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Semua Bulan</option>
              {availableMonths.map((mLabel) => (
                <option key={mLabel} value={mLabel}>
                  {mLabel}
                </option>
              ))}
            </select>

            <div className="relative flex items-center">
              <input
                type="date"
                value={selectedDateFilter}
                onChange={(e) => setSelectedDateFilter(e.target.value)}
                aria-label="Filter Tanggal Spesifik"
                className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
              {selectedDateFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedDateFilter('')}
                  aria-label="Reset tanggal"
                  title="Reset Tanggal"
                  className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Daftar Mutasi Kronologis dengan Paginasi 5 per halaman */}
      <section data-tour="bendahara-riwayat-list" aria-label="Daftar Mutasi" className="space-y-2">
        {totalFiltered === 0 ? (
          <div className="rounded-3xl border border-white/80 bg-white/85 p-8 text-center backdrop-blur-md shadow-sm dark:border-slate-700/80 dark:bg-slate-900/85 space-y-3">
            <Receipt className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Tidak ada mutasi yang cocok
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Coba sesuaikan kata kunci pencarian, bulan, atau tanggal filter Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 active:scale-[0.98] transition-all"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {paginatedMutations.map((item) => {
                const isSpp = item.kind === 'spp';
                const isWithdrawal = item.kind === 'withdrawal';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedMutationDetail(item)}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white/95 p-3.5 text-left transition-all hover:border-teal-300 hover:shadow-md active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-teal-600"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isSpp
                            ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300'
                            : isWithdrawal
                              ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300'
                              : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300'
                        }`}
                      >
                        {isSpp ? (
                          <Wallet className="h-4.5 w-4.5" aria-hidden="true" />
                        ) : isWithdrawal ? (
                          <ArrowDownLeft className="h-4.5 w-4.5" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="h-4.5 w-4.5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.studentName}
                        </p>
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.title} &bull; {item.subtitle}
                        </p>
                        <p className="text-[10px] text-slate-400 tabular-nums mt-0.5">
                          {item.date}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-xs sm:text-sm font-bold tabular-nums ${
                          isWithdrawal
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {isWithdrawal ? '-' : '+'}
                        {formatRupiah(item.amount)}
                      </span>
                      <span className="block text-[10px] font-medium text-slate-400">
                        Ketuk rincian
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bar Paginasi 2 Baris Rapi */}
            <nav
              aria-label="Navigasi Halaman Riwayat"
              className="flex flex-col gap-2.5 pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/50 not-italic"
            >
              {/* Baris 1: Info Halaman Rata Tengah */}
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">
                Menampilkan {startIndex + 1}&ndash;{endIndex} dari {totalFiltered} &bull; Hal. {safeCurrentPage}/{totalPages}
              </div>

              {/* Baris 2: Tombol Navigasi 2 Kolom Sejajar */}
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

      {/* Modal Detail Mutasi Kecil */}
      {selectedMutationDetail &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mutation-detail-title"
            onClick={() => setSelectedMutationDetail(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 p-5 shadow-2xl border border-slate-100 dark:border-slate-800 animate-sheet-up space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      selectedMutationDetail.kind === 'spp'
                        ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300'
                        : selectedMutationDetail.kind === 'withdrawal'
                          ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300'
                          : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300'
                    }`}
                  >
                    {selectedMutationDetail.kind === 'spp' ? (
                      <Wallet className="h-4.5 w-4.5" aria-hidden="true" />
                    ) : (
                      <MoneyBagIcon className="h-4.5 w-4.5" />
                    )}
                  </span>
                  <div>
                    <h3
                      id="mutation-detail-title"
                      className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100"
                    >
                      Rincian Mutasi
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {schoolName} &bull; {className}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMutationDetail(null)}
                  aria-label="Tutup"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="rounded-2xl border border-teal-100/80 bg-teal-50/40 p-3.5 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Nama Siswa</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedMutationDetail.studentName}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Jenis Transaksi</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedMutationDetail.title}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Keterangan</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 text-right max-w-[180px] truncate">
                    {selectedMutationDetail.subtitle}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Tanggal</span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {selectedMutationDetail.date}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 border-t border-teal-200/60 pt-2 dark:border-slate-700">
                  <span className="font-bold text-slate-700 dark:text-slate-200">Nominal</span>
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      selectedMutationDetail.kind === 'withdrawal'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {selectedMutationDetail.kind === 'withdrawal' ? '-' : '+'}
                    {formatRupiah(selectedMutationDetail.amount)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                {selectedMutationDetail.kind === 'spp' && selectedMutationDetail.feeRecord ? (
                  <button
                    type="button"
                    onClick={() => {
                      const rec = selectedMutationDetail.feeRecord!;
                      setSelectedMutationDetail(null);
                      setSelectedReceipt(rec);
                    }}
                    className="flex-1 min-h-[42px] rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95"
                  >
                    <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Lihat Kuitansi</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedMutationDetail(null)}
                    className="flex-1 min-h-[42px] rounded-xl bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center"
                  >
                    Tutup
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Official Receipt Modal if triggered */}
      {selectedReceipt && (
        <OfficialReceiptModal
          receipt={selectedReceipt}
          studentName={
            selectedReceipt.studentName ||
            studentNameMap[selectedReceipt.studentId || 's2'] ||
            'Siswa'
          }
          schoolName={schoolName}
          className={className}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
};
