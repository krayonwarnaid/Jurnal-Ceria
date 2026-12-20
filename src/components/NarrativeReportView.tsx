import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Printer,
  RotateCcw,
  Send,
} from 'lucide-react';
import { CLASS_NAME } from '../data/students';
import {
  SharedMiniReport,
  StudentRecord,
  SubmittedReport,
} from '../types/journal';
import { generateMonthlyNarrativeDraft } from '../utils/narrativeReportGenerator';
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

interface NarrativeReportViewProps {
  students: StudentRecord[];
  reports: SubmittedReport[];
  todayDate: string;
  liveAspects: string[];
  sharedMiniReports: Record<string, SharedMiniReport>;
  className?: string;
  schoolName?: string;
  teacherName?: string;
  onCopySuccess: () => void;
  onShareMiniReport: (miniReport: SharedMiniReport) => void;
  tourResetCount?: number;
}

export const NarrativeReportView: React.FC<NarrativeReportViewProps> = ({
  students,
  reports,
  todayDate,
  liveAspects,
  sharedMiniReports,
  className = CLASS_NAME,
  schoolName = 'TK. HARAPAN BUNDA',
  teacherName = 'Ibu Guru Kelas',
  onCopySuccess,
  onShareMiniReport,
  tourResetCount = 0,
}) => {
  const initialMonth = Math.max(
    0,
    Math.min(11, parseInt(todayDate.slice(3, 5), 10) - 1)
  );
  const initialYear =
    parseInt(todayDate.slice(6, 10), 10) || new Date().getFullYear();

  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const defaultStudentId = useMemo(
    () => students.find((s) => s.id === 's2')?.id ?? students[0]?.id ?? '',
    [students]
  );
  const [selectedStudentId, setSelectedStudentId] =
    useState<string>(defaultStudentId);
  const [narrativeText, setNarrativeText] = useState<string>('');
  const [savedText, setSavedText] = useState<string>('');
  const [justCopied, setJustCopied] = useState(false);
  const [isDraftOpen, setIsDraftOpen] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const periodLabel = `${INDONESIAN_MONTHS[selectedMonth]} ${selectedYear}`;

  const yearOptions = useMemo(() => {
    return Array.from(
      new Set([2025, 2026, 2027, 2028, 2029, 2030, initialYear])
    ).sort((a, b) => a - b);
  }, [initialYear]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? students[0],
    [students, selectedStudentId]
  );

  const sourceSummary = useMemo(() => {
    if (!selectedStudent) {
      return {
        presentDays: 0,
        noteCount: 0,
        absentDays: 0,
        topAspectsText: 'Motorik Halus & Kasar',
        draftText: '',
      };
    }
    return generateMonthlyNarrativeDraft({
      student: selectedStudent,
      periodLabel,
      monthIndex: selectedMonth,
      year: selectedYear,
      reports,
      todayDate,
      liveStudents: students,
      liveAspects,
      className,
    });
  }, [
    selectedStudent,
    periodLabel,
    selectedMonth,
    selectedYear,
    reports,
    todayDate,
    students,
    liveAspects,
    className,
  ]);

  const existingSharedForPeriod = useMemo(() => {
    if (!selectedStudent) return null;
    const saved = sharedMiniReports[selectedStudent.id];
    if (saved && saved.periodLabel === periodLabel) return saved;
    return null;
  }, [selectedStudent, sharedMiniReports, periodLabel]);

  // Sync narrative text when student or period changes
  useEffect(() => {
    const initialText = existingSharedForPeriod
      ? existingSharedForPeriod.narrativeText
      : sourceSummary.draftText;
    setNarrativeText(initialText);
    setSavedText(initialText);
    setJustCopied(false);
  }, [
    selectedStudentId,
    selectedMonth,
    selectedYear,
    existingSharedForPeriod,
    sourceSummary.draftText,
  ]);

  // Keep draft collapsed when switching student, month, year, or starting tutorial
  useEffect(() => {
    setIsDraftOpen(false);
  }, [selectedStudentId, selectedMonth, selectedYear, tourResetCount]);

  const isSavedState = useMemo(() => {
    const trimmedCurrent = narrativeText.trim();
    const trimmedSaved = savedText.trim();
    if (!trimmedSaved || !trimmedCurrent) return false;
    return trimmedCurrent === trimmedSaved;
  }, [narrativeText, savedText]);

  const handleRegenerate = () => {
    const freshDraft = sourceSummary.draftText;
    setNarrativeText(freshDraft);
    setSavedText(freshDraft);
    setIsDraftOpen(true);
  };

  const handleCopyText = async () => {
    const textToCopy = narrativeText.trim();
    if (!textToCopy) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const temp = document.createElement('textarea');
        temp.value = textToCopy;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setJustCopied(true);
      onCopySuccess();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setJustCopied(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      onCopySuccess();
    }
  };

  const handleSaveAndShare = () => {
    const trimmed = narrativeText.trim();
    if (!trimmed) return;
    setSavedText(trimmed);
    onShareMiniReport({
      studentId: selectedStudent.id,
      periodLabel,
      narrativeText: trimmed,
      sharedAt: todayDate,
    });
  };

  const handlePrintPdf = () => {
    if (!isSavedState) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Mohon izinkan pop-up pada peramban Anda untuk mencetak PDF.');
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="UTF-8" />
          <title>Rapor Perkembangan Bulanan - ${selectedStudent.fullName}</title>
          <style>
            @page { size: A4; margin: 20mm; }
            body {
              font-family: 'Plus Jakarta Sans', Arial, sans-serif;
              color: #0f172a;
              line-height: 1.6;
              margin: 0;
              padding: 0;
              background: #ffffff;
            }
            .container {
              max-width: 190mm;
              margin: 0 auto;
              padding: 10mm;
            }
            .header {
              text-align: center;
              border-bottom: 2px solid #0f172a;
              padding-bottom: 15px;
              margin-bottom: 25px;
            }
            .school-name {
              font-size: 18px;
              font-weight: bold;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .report-title {
              font-size: 14px;
              font-weight: 600;
              color: #334155;
              margin-top: 4px;
            }
            .student-info {
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              padding: 15px;
              margin-bottom: 25px;
            }
            .info-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 10px;
              font-size: 13px;
            }
            .info-item span {
              font-weight: 600;
              color: #475569;
            }
            .narrative-box {
              font-size: 14px;
              white-space: pre-line;
              text-align: justify;
              margin-bottom: 40px;
              padding: 5px 0;
            }
            .signature-section {
              display: flex;
              justify-content: space-between;
              margin-top: 50px;
              page-break-inside: avoid;
            }
            .signature-box {
              text-align: center;
              width: 200px;
            }
            .signature-space {
              height: 60px;
            }
            .signature-name {
              font-weight: bold;
              border-bottom: 1px solid #0f172a;
              padding-bottom: 2px;
            }
            .signature-role {
              font-size: 12px;
              color: #475569;
              margin-top: 4px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="school-name">${schoolName} • Laporan Perkembangan Bulanan</div>
              <div class="report-title">Kurikulum Merdeka PAUD/TK • Periode ${periodLabel}</div>
            </div>

            <div class="student-info">
              <div class="info-grid">
                <div class="info-item"><span>Nama Lengkap:</span> ${selectedStudent.fullName}</div>
                <div class="info-item"><span>Kelas:</span> ${className}</div>
                <div class="info-item"><span>Total Kehadiran:</span> ${sourceSummary.presentDays} Hari Hadir (${sourceSummary.absentDays} Izin/Sakit)</div>
                <div class="info-item"><span>Tanggal Cetak:</span> ${todayDate}</div>
              </div>
            </div>

            <div class="narrative-box">
              ${narrativeText}
            </div>

            <div class="signature-section">
              <div class="signature-box">
                <div>Orang Tua / Wali Murid</div>
                <div class="signature-space"></div>
                <div class="signature-name">${selectedStudent.parentName}</div>
                <div class="signature-role">Wali Murid</div>
              </div>

              <div class="signature-box">
                <div>Mengetahui,</div>
                <div class="signature-space"></div>
                <div class="signature-name">${teacherName}</div>
                <div class="signature-role">Guru ${className}</div>
              </div>
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div className="space-y-4 pb-28">
      {/* 1. Header Halaman */}
      <section className="rounded-3xl border border-white/80 bg-gradient-to-br from-sky-500/10 via-purple-400/10 to-rose-500/10 p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] space-y-3 dark:border-slate-800/80 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-100/80 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900 leading-tight dark:text-slate-100">
              Rapor Narasi Bulanan
            </h2>
            <p className="text-xs font-semibold text-sky-700 dark:text-teal-300">
              Kurikulum Merdeka · {className}
            </p>
          </div>
        </div>

        {/* 2. Pemilih Siswa & Bulan/Tahun */}
        <div data-tour="guru-rapor-selector" className="space-y-2.5 pt-1 rounded-2xl">
          <div>
            <label
              htmlFor="fullpage-student-select"
              className="block text-[11px] font-bold not-italic text-slate-600 mb-1 dark:text-slate-400"
            >
              Pilih Nama Siswa
            </label>
            <div className="flex items-center gap-2.5">
              {selectedStudent && (
                <StudentAvatar student={selectedStudent} sizeClass="h-11 w-11" />
              )}
              <div className="relative flex flex-1 items-center">
                <select
                  id="fullpage-student-select"
                  value={selectedStudent.id}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="min-h-[44px] w-full cursor-pointer appearance-none rounded-2xl border border-slate-200/90 bg-white pl-3.5 pr-10 text-sm font-bold text-slate-800 transition-colors focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:focus:border-teal-400 dark:focus:ring-teal-500/20"
                >
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.fullName}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 z-10 h-4 w-4 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full">
            <div>
              <label
                htmlFor="fullpage-month-select"
                className="block text-[11px] font-bold not-italic text-slate-600 mb-1 dark:text-slate-400"
              >
                Bulan
              </label>
              <div className="relative flex items-center">
                <select
                  id="fullpage-month-select"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="w-full cursor-pointer appearance-none px-3.5 py-2.5 pr-9 rounded-2xl border border-slate-200/90 bg-white text-sm font-medium text-slate-800 transition-colors focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:focus:border-teal-400 dark:focus:ring-teal-500/20"
                >
                  {INDONESIAN_MONTHS.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 z-10 h-4 w-4 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="fullpage-year-select"
                className="block text-[11px] font-bold not-italic text-slate-600 mb-1 dark:text-slate-400"
              >
                Tahun
              </label>
              <div className="relative flex items-center">
                <select
                  id="fullpage-year-select"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full cursor-pointer appearance-none px-3.5 py-2.5 pr-9 rounded-2xl border border-slate-200/90 bg-white text-sm font-medium text-slate-800 tabular-nums transition-colors focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:focus:border-teal-400 dark:focus:ring-teal-500/20"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 z-10 h-4 w-4 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Ringkasan Data Sumber (3 Chips) */}
        <div data-tour="guru-rapor-summary" className="pt-1 rounded-2xl">
          <p className="text-[11px] font-semibold text-slate-500 mb-2 dark:text-slate-400">
            Ringkasan Data Sumber ({periodLabel})
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center rounded-xl border border-emerald-200/85 bg-emerald-50/90 px-3 py-1.5 text-xs font-bold text-emerald-900 tabular-nums dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200">
              Hadir: {sourceSummary.presentDays} Hari
            </span>
            <span className="inline-flex items-center rounded-xl border border-amber-200/90 bg-amber-50/90 px-3 py-1.5 text-xs font-bold text-amber-950 tabular-nums dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200">
              Catatan Khusus: {sourceSummary.noteCount}
            </span>
            <span className="inline-flex items-center rounded-xl border border-sky-200/85 bg-sky-50/90 px-3 py-1.5 text-xs font-bold text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-200">
              Aspek Utama: {sourceSummary.topAspectsText}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Kartu Editor Narasi (Plain Text) */}
      <section
        data-tour="guru-rapor-narrative"
        className="rounded-3xl border border-white/80 bg-gradient-to-br from-sky-500/10 via-purple-400/10 to-rose-500/10 p-5 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] space-y-3 dark:border-slate-800/80 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Narasi Rapor Perkembangan Anak
          </h3>

          <div className="flex items-center gap-2">
            {isSavedState ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/70 dark:text-emerald-300">
                <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                <span>Tersimpan</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-100/85 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/70 dark:text-amber-200">
                <span>Belum Disimpan (Draf)</span>
              </span>
            )}

            <button
              type="button"
              onClick={handleRegenerate}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-slate-200/80 bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-white dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Susun Ulang</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsDraftOpen((prev) => !prev)}
          aria-expanded={isDraftOpen}
          className="w-full py-2.5 rounded-xl bg-white border border-purple-200 text-indigo-700 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-purple-50/70 transition dark:bg-slate-800/90 dark:border-purple-700/60 dark:text-purple-200 dark:hover:bg-slate-800"
        >
          {isDraftOpen ? (
            <>
              <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Sembunyikan Draft</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Tampilkan Draft</span>
            </>
          )}
        </button>

        {isDraftOpen && (
          <div className="space-y-3 pt-1">
            <p className="text-xs not-italic text-slate-600 dark:text-slate-400">
              Draf ini dirangkum otomatis dari catatan harian. Silakan sunting sesuai kebutuhan sebelum disimpan atau dicetak.
            </p>

            <textarea
              rows={14}
              value={narrativeText}
              onChange={(e) => setNarrativeText(e.target.value)}
              className="min-h-[260px] w-full resize-y rounded-2xl border border-slate-200/90 bg-white/90 p-4 text-sm sm:text-[15px] leading-relaxed text-slate-800 focus:border-teal-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:focus:border-teal-400 dark:focus:bg-slate-900 dark:focus:ring-teal-500/20"
            />
          </div>
        )}
      </section>

      {/* 4. Baris Tombol Aksi */}
      <section data-tour="guru-rapor-actions" className="space-y-2.5 not-italic rounded-2xl">
        <button
          type="button"
          onClick={handleSaveAndShare}
          disabled={!narrativeText.trim()}
          className={
            isSavedState
              ? 'w-full py-3 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-sm font-semibold flex items-center justify-center gap-2 not-italic disabled:opacity-50 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700/60'
              : 'w-full py-3 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white text-sm font-semibold shadow-sm shadow-purple-200/45 hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 not-italic disabled:opacity-50 dark:shadow-none'
          }
        >
          {isSavedState ? (
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          ) : (
            <Send className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          )}
          <span className="whitespace-nowrap">
            {isSavedState
              ? 'Tersimpan & Dibagikan ke Wali Murid'
              : 'Simpan & Bagikan ke Wali Murid'}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopyText}
            disabled={!narrativeText.trim()}
            className="w-full py-2.5 px-3 rounded-2xl bg-white border border-slate-200/80 text-slate-700 text-sm font-medium hover:bg-slate-50 active:scale-[0.99] transition flex items-center justify-center gap-2 not-italic disabled:opacity-50 whitespace-nowrap dark:bg-slate-800/90 dark:border-slate-700/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {justCopied ? (
              <Check className="h-4 w-4 shrink-0 text-emerald-600 stroke-[2.5] dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4 shrink-0 text-slate-600 dark:text-slate-300" aria-hidden="true" />
            )}
            <span>{justCopied ? 'Teks Disalin' : 'Salin Teks'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            disabled={!isSavedState}
            title={
              !isSavedState
                ? 'Simpan dulu untuk mencetak PDF'
                : 'Cetak PDF Rapor'
            }
            className={
              isSavedState
                ? 'w-full py-2.5 px-3 rounded-2xl bg-slate-800 text-white text-sm font-medium hover:bg-slate-900 active:scale-[0.99] transition flex items-center justify-center gap-2 not-italic whitespace-nowrap dark:bg-teal-600 dark:hover:bg-teal-500'
                : 'w-full py-2.5 px-3 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-400 text-sm font-medium flex items-center justify-center gap-2 not-italic cursor-not-allowed whitespace-nowrap dark:bg-slate-800/40 dark:border-slate-800 dark:text-slate-500'
            }
          >
            <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isSavedState ? 'Cetak PDF' : 'Simpan Dulu untuk PDF'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
