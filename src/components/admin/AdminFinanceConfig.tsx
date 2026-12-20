import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  FileText,
  Pencil,
  ReceiptText,
  School,
  Wallet,
  X,
} from 'lucide-react';
import { useJournalData } from '../../context/JournalDataContext';
import { CLASS_GROUP_OPTIONS } from '../../data/students';
import { ClassFeeTariff } from '../../types/journal';
import { formatRupiah } from '../../utils/dateFormat';

export const AdminFinanceConfig: React.FC = () => {
  const {
    students,
    classOptions,
    managedClasses,
    feePayments,
    savingsTransactions,
    financeConfig,
    saveFinanceConfig,
    upsertClassFeeTariff,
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

  const activeClassNames = useMemo(() => {
    const merged = new Set<string>();
    if (Array.isArray(managedClasses)) {
      for (const cls of managedClasses) {
        if (cls.name?.trim()) merged.add(cls.name.trim());
      }
    }
    if (Array.isArray(classOptions)) {
      for (const cls of classOptions) {
        if (typeof cls === 'string' && cls.trim()) merged.add(cls.trim());
      }
    }
    for (const s of safeStudents) {
      if (s.className?.trim()) merged.add(s.className.trim());
    }
    if (merged.size === 0) return [...CLASS_GROUP_OPTIONS];
    return Array.from(merged);
  }, [managedClasses, classOptions, safeStudents]);

  // Daftar tarif per kelas aktif
  const classTariffRows = useMemo(() => {
    const studentCounts: Record<string, number> = {};
    for (const s of safeStudents) {
      const clsName = (s.className || CLASS_GROUP_OPTIONS[0]).trim();
      studentCounts[clsName] = (studentCounts[clsName] || 0) + 1;
    }

    const tariffMap = new Map<string, ClassFeeTariff>();
    const rawTariffs = Array.isArray(financeConfig?.classTariffs)
      ? financeConfig.classTariffs
      : [];
    for (const t of rawTariffs) {
      tariffMap.set(t.className.trim().toLowerCase(), t);
    }

    return activeClassNames.map((clsName) => {
      const existing = tariffMap.get(clsName.trim().toLowerCase());
      return {
        className: clsName,
        studentCount: studentCounts[clsName] || 0,
        isConfigured: Boolean(existing),
        monthlyAmount: existing?.monthlyAmount ?? 350000,
        dueDay: existing?.dueDay ?? 10,
        defaultNote: existing?.defaultNote ?? 'SPP Bulanan & Kegiatan',
      };
    });
  }, [activeClassNames, safeStudents, financeConfig?.classTariffs]);

  // Ringkasan Konfigurasi Keuangan (Grid 2x2)
  const summaryMetrics = useMemo(() => {
    const configuredRows = classTariffRows.filter((r) => r.isConfigured);
    const totalTariffSum = classTariffRows.reduce(
      (acc, r) => acc + (Number.isFinite(r.monthlyAmount) ? r.monthlyAmount : 0),
      0
    );
    const averageSpp =
      classTariffRows.length > 0
        ? Math.round(totalTariffSum / classTariffRows.length)
        : 0;

    const uniqueDueDays = Array.from(
      new Set(classTariffRows.map((r) => r.dueDay))
    ).sort((a, b) => a - b);
    const dueLabel =
      uniqueDueDays.length === 0
        ? 'Tgl. 10'
        : uniqueDueDays.length === 1
          ? `Tgl. ${uniqueDueDays[0]}`
          : `Tgl. ${uniqueDueDays[0]} / ${uniqueDueDays[uniqueDueDays.length - 1]}`;

    let sppPaid = 0;
    for (const bill of safeFeePayments) {
      if (bill.status === 'paid' && Number.isFinite(bill.amount)) {
        sppPaid += bill.amount;
      }
    }

    let deposits = 0;
    let withdrawals = 0;
    for (const tx of safeSavingsTransactions) {
      if (!Number.isFinite(tx.amount)) continue;
      if (tx.type === 'deposit') deposits += tx.amount;
      else if (tx.type === 'withdrawal') withdrawals += tx.amount;
    }

    const totalKasPusat = sppPaid + deposits - withdrawals;

    return {
      averageSpp,
      dueLabel,
      configuredCount: configuredRows.length,
      totalClasses: classTariffRows.length,
      totalKasPusat,
    };
  }, [classTariffRows, safeFeePayments, safeSavingsTransactions]);

  // Feedback toast lokal
  const [toastMsg, setToastMsg] = useState('');
  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3400);
  };

  // Modal Ubah Tarif
  const [editingTariff, setEditingTariff] = useState<{
    className: string;
    monthlyAmount: number;
    dueDay: number;
    defaultNote: string;
  } | null>(null);
  const [tariffAmountInput, setTariffAmountInput] = useState('');
  const [tariffDueDayInput, setTariffDueDayInput] = useState('');
  const [tariffNoteInput, setTariffNoteInput] = useState('');
  const [tariffError, setTariffError] = useState('');

  const openEditTariffModal = (row: (typeof classTariffRows)[number]) => {
    setEditingTariff({
      className: row.className,
      monthlyAmount: row.monthlyAmount,
      dueDay: row.dueDay,
      defaultNote: row.defaultNote,
    });
    setTariffAmountInput(String(row.monthlyAmount));
    setTariffDueDayInput(String(row.dueDay));
    setTariffNoteInput(row.defaultNote);
    setTariffError('');
  };

  const handleSubmitTariffModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTariff) return;

    const cleanAmountStr = tariffAmountInput.replace(/\D/g, '');
    const parsedAmount = Number(cleanAmountStr);
    if (!cleanAmountStr || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setTariffError('Masukkan nominal SPP bulanan yang valid (lebih dari 0).');
      return;
    }

    const parsedDue = Number(tariffDueDayInput.trim());
    if (
      !tariffDueDayInput.trim() ||
      !Number.isInteger(parsedDue) ||
      parsedDue < 1 ||
      parsedDue > 28
    ) {
      setTariffError('Tanggal jatuh tempo harus berupa angka antara 1 sampai 28.');
      return;
    }

    const cleanNote = tariffNoteInput.trim() || 'SPP Bulanan & Kegiatan';

    upsertClassFeeTariff({
      className: editingTariff.className,
      monthlyAmount: Math.round(parsedAmount),
      dueDay: parsedDue,
      defaultNote: cleanNote,
    });

    const savedClass = editingTariff.className;
    setEditingTariff(null);
    showToast(`Tarif SPP ${savedClass} berhasil diperbarui`);
  };

  // Form Pengaturan Rekening & Pembayaran
  const [bankName, setBankName] = useState(financeConfig.bankName || '');
  const [accountNumber, setAccountNumber] = useState(
    financeConfig.accountNumber || ''
  );
  const [accountHolder, setAccountHolder] = useState(
    financeConfig.accountHolder || ''
  );
  const [bankError, setBankError] = useState('');

  // Form Pengaturan Format Kuitansi Resmi
  const [receiptPrefix, setReceiptPrefix] = useState(
    financeConfig.receiptPrefix || ''
  );
  const [treasurerSignerName, setTreasurerSignerName] = useState(
    financeConfig.treasurerSignerName || ''
  );
  const [receiptFooterNote, setReceiptFooterNote] = useState(
    financeConfig.receiptFooterNote || ''
  );
  const [receiptError, setReceiptError] = useState('');

  useEffect(() => {
    setBankName(financeConfig.bankName || '');
    setAccountNumber(financeConfig.accountNumber || '');
    setAccountHolder(financeConfig.accountHolder || '');
    setReceiptPrefix(financeConfig.receiptPrefix || '');
    setTreasurerSignerName(financeConfig.treasurerSignerName || '');
    setReceiptFooterNote(financeConfig.receiptFooterNote || '');
  }, [financeConfig]);

  const handleSaveBankSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanBank = bankName.trim();
    const cleanNumber = accountNumber.trim();
    const cleanHolder = accountHolder.trim();

    if (!cleanBank) {
      setBankError('Nama bank atau metode pembayaran wajib diisi.');
      return;
    }
    if (!cleanNumber) {
      setBankError('Nomor rekening sekolah wajib diisi.');
      return;
    }
    if (!cleanHolder) {
      setBankError('Nama pemilik rekening (Atas Nama) wajib diisi.');
      return;
    }

    setBankError('');
    saveFinanceConfig({
      ...financeConfig,
      bankName: cleanBank,
      accountNumber: cleanNumber,
      accountHolder: cleanHolder,
    });
    showToast('Pengaturan rekening pembayaran berhasil disimpan');
  };

  const handleSaveReceiptFormat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPrefix = receiptPrefix.trim();
    const cleanSigner = treasurerSignerName.trim();
    const cleanFooter = receiptFooterNote.trim();

    if (!cleanPrefix) {
      setReceiptError('Awalan nomor kuitansi wajib diisi.');
      return;
    }
    if (!cleanSigner) {
      setReceiptError('Nama penandatangan (Bendahara) wajib diisi.');
      return;
    }

    setReceiptError('');
    saveFinanceConfig({
      ...financeConfig,
      receiptPrefix: cleanPrefix,
      treasurerSignerName: cleanSigner,
      receiptFooterNote: cleanFooter,
    });
    showToast('Format kuitansi resmi berhasil disimpan');
  };

  const sampleReceiptNumber = `${(receiptPrefix.trim() || 'KWT-JC-')}${new Date().getFullYear()}-001`;

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* 1. Header */}
      <section
        aria-label="Header Pengaturan Keuangan dan Tarif"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
              Pengaturan Keuangan &amp; Tarif
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Atur nominal SPP per kelas, jatuh tempo, dan identitas kuitansi resmi
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Wallet className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
        </div>

        {toastMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{toastMsg}</span>
          </div>
        )}
      </section>

      {/* Ringkasan Konfigurasi Keuangan (Grid 2x2) */}
      <section
        aria-label="Ringkasan Konfigurasi Keuangan"
        className="grid grid-cols-2 gap-3"
      >
        {/* 1. Rata-rata SPP (Sky) */}
        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-sky-800/60 dark:bg-sky-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-800 dark:text-sky-200">
              Rata-rata SPP
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-900/60 dark:text-sky-300">
              <CreditCard className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-base sm:text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {formatRupiah(summaryMetrics.averageSpp)}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-sky-700/90 dark:text-sky-300/85 truncate">
            Per bulan / siswa
          </p>
        </div>

        {/* 2. Jatuh Tempo (Amber) */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-amber-800/60 dark:bg-amber-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">
              Jatuh Tempo
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-300">
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-base sm:text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryMetrics.dueLabel}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-amber-700/90 dark:text-amber-300/85 truncate">
            Setiap bulan berjalan
          </p>
        </div>

        {/* 3. Kelas Diatur (Teal/Mint) */}
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-teal-800/60 dark:bg-teal-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Kelas Diatur
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-900/60 dark:text-teal-300">
              <School className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-base sm:text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryMetrics.configuredCount}/{summaryMetrics.totalClasses} Kelas
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-teal-700/90 dark:text-teal-300/85 truncate">
            Sudah memiliki tarif SPP
          </p>
        </div>

        {/* 4. Total Kas Pusat (Emerald) */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              Total Kas Pusat
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-base sm:text-lg font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {formatRupiah(summaryMetrics.totalKasPusat)}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-700/90 dark:text-emerald-300/85 truncate">
            SPP + Tabungan netto
          </p>
        </div>
      </section>

      {/* 2. Master Tarif SPP / Administrasi per Kelas */}
      <section
        aria-label="Master Tarif SPP per Kelas"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Master Tarif SPP per Kelas
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Acuan nominal tagihan dan jatuh tempo bulanan setiap kelompok belajar
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
            <School className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div className="space-y-2.5">
          {classTariffRows.map((row) => (
            <div
              key={row.className}
              className="rounded-2xl border border-slate-100 bg-white/95 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-800/70"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {row.className}
                    </h4>
                    <span className="rounded-full border border-teal-200/80 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 tabular-nums whitespace-nowrap dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
                      {row.studentCount} Siswa
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {row.defaultNote}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openEditTariffModal(row)}
                  className="inline-flex shrink-0 min-h-[34px] items-center gap-1 rounded-xl border border-sky-200 bg-sky-50/80 px-2.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60 whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Ubah Tarif</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50/85 px-3 py-2 text-xs dark:bg-slate-900/50">
                <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                  {formatRupiah(row.monthlyAmount)}{' '}
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    / bulan
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap tabular-nums">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Jatuh tempo tgl. {row.dueDay}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Pengaturan Rekening & Pembayaran Sekolah */}
      <section
        aria-label="Pengaturan Rekening dan Pembayaran Sekolah"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Rekening &amp; Pembayaran Sekolah
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Informasi tujuan transfer resmi untuk tagihan SPP wali murid
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <form onSubmit={handleSaveBankSettings} className="space-y-3">
          <div>
            <label
              htmlFor="admin-finance-bank"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Nama Bank / Metode
            </label>
            <input
              id="admin-finance-bank"
              type="text"
              value={bankName}
              onChange={(e) => {
                setBankName(e.target.value);
                setBankError('');
              }}
              placeholder="Misal: Bank BSI / BRI / Tunai"
              className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="admin-finance-account-number"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Nomor Rekening
              </label>
              <input
                id="admin-finance-account-number"
                type="text"
                inputMode="numeric"
                value={accountNumber}
                onChange={(e) => {
                  setAccountNumber(e.target.value);
                  setBankError('');
                }}
                placeholder="Masukkan nomor rekening"
                className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="admin-finance-account-holder"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Atas Nama
              </label>
              <input
                id="admin-finance-account-holder"
                type="text"
                value={accountHolder}
                onChange={(e) => {
                  setAccountHolder(e.target.value);
                  setBankError('');
                }}
                placeholder="Misal: TK Harapan Bunda"
                className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          {bankError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
              {bankError}
            </p>
          )}

          <button
            type="submit"
            className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 active:scale-[0.99]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Simpan Pengaturan Rekening</span>
          </button>
        </form>
      </section>

      {/* 4. Pengaturan Format Kuitansi Resmi */}
      <section
        aria-label="Pengaturan Format Kuitansi Resmi"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Format Kuitansi Resmi
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Digunakan untuk cetakan PDF/A4 di Portal Bendahara &amp; Wali Murid
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
            <ReceiptText className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <form onSubmit={handleSaveReceiptFormat} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="admin-receipt-prefix"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Awalan Nomor Kuitansi
              </label>
              <input
                id="admin-receipt-prefix"
                type="text"
                value={receiptPrefix}
                onChange={(e) => {
                  setReceiptPrefix(e.target.value);
                  setReceiptError('');
                }}
                placeholder="Misal: KWT-JC-"
                className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm font-semibold tabular-nums text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="admin-receipt-signer"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Nama Penandatangan (Bendahara)
              </label>
              <input
                id="admin-receipt-signer"
                type="text"
                value={treasurerSignerName}
                onChange={(e) => {
                  setTreasurerSignerName(e.target.value);
                  setReceiptError('');
                }}
                placeholder="Masukkan nama bendahara"
                className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-receipt-footer"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Catatan Bawah Kuitansi
            </label>
            <textarea
              id="admin-receipt-footer"
              rows={3}
              value={receiptFooterNote}
              onChange={(e) => {
                setReceiptFooterNote(e.target.value);
                setReceiptError('');
              }}
              placeholder="Misal: Terima kasih atas pembayaran tepat waktu."
              className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          {/* Pratinjau Singkat Format Nomor */}
          <div className="flex items-center gap-2.5 rounded-2xl border border-dashed border-teal-200/90 bg-teal-50/50 px-3.5 py-2.5 text-xs dark:border-teal-800/70 dark:bg-teal-950/35">
            <FileText
              className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <span className="text-slate-500 dark:text-slate-400">
                Contoh nomor kuitansi:{' '}
              </span>
              <strong className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {sampleReceiptNumber}
              </strong>
            </div>
          </div>

          {receiptError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
              {receiptError}
            </p>
          )}

          <button
            type="submit"
            className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 active:scale-[0.99]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Simpan Format Kuitansi</span>
          </button>
        </form>
      </section>

      {/* Modal Ubah Tarif */}
      {editingTariff &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-tariff-modal-title"
            onClick={() => setEditingTariff(null)}
          >
            <form
              onSubmit={handleSubmitTariffModal}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl space-y-4 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95 not-italic"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300">
                    <Wallet className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3
                      id="admin-tariff-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      Ubah Tarif SPP
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {editingTariff.className}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingTariff(null)}
                  aria-label="Tutup modal tarif"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="admin-tariff-amount"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nominal SPP Bulanan (Rp)
                </label>
                <input
                  id="admin-tariff-amount"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={tariffAmountInput}
                  onChange={(e) => {
                    setTariffAmountInput(e.target.value);
                    setTariffError('');
                  }}
                  placeholder="Masukkan Nominal"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm font-semibold tabular-nums text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-tariff-dueday"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Tanggal Jatuh Tempo (1&ndash;28)
                </label>
                <input
                  id="admin-tariff-dueday"
                  type="number"
                  min={1}
                  max={28}
                  inputMode="numeric"
                  value={tariffDueDayInput}
                  onChange={(e) => {
                    setTariffDueDayInput(e.target.value);
                    setTariffError('');
                  }}
                  placeholder="Misal: 10 atau 20"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm font-semibold tabular-nums text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-tariff-note"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Keterangan Default
                </label>
                <input
                  id="admin-tariff-note"
                  type="text"
                  value={tariffNoteInput}
                  onChange={(e) => {
                    setTariffNoteInput(e.target.value);
                    setTariffError('');
                  }}
                  placeholder="Misal: SPP Bulanan & Kegiatan"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {tariffError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
                  {tariffError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingTariff(null)}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.99]"
                >
                  Simpan Tarif
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
};
