import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Eye,
  GraduationCap,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useJournalData } from '../../context/JournalDataContext';
import { CLASS_GROUP_OPTIONS, getAbsentReasonMeta } from '../../data/students';
import { StudentRecord } from '../../types/journal';
import { safeReadStorageJson, safeWriteStorageJson } from '../../utils/safeStorage';
import { StudentAvatar } from '../StudentAvatar';

const PRINCIPAL_ACADEMIC_CLASS_KEY = 'jurnal_ceria_principal_academic_class_v1';
const STUDENTS_PER_PAGE = 5;

function getAttendanceBadge(student: StudentRecord): {
  label: string;
  badgeClass: string;
} {
  if (student.status === 'good' || student.status === 'note') {
    return {
      label: 'Hadir',
      badgeClass:
        'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300',
    };
  }
  if (student.status === 'absent') {
    if (student.absentReason === 'izin') {
      return {
        label: 'Izin',
        badgeClass:
          'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/70 dark:text-sky-300',
      };
    }
    if (student.absentReason === 'sakit') {
      return {
        label: 'Sakit',
        badgeClass:
          'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/70 dark:text-amber-300',
      };
    }
    return {
      label: 'Belum Absen',
      badgeClass:
        'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/70 dark:text-rose-300',
    };
  }
  return {
    label: 'Belum Absen',
    badgeClass:
      'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  };
}

function getStudentNoteSnippet(student: StudentRecord): string {
  const customNote = typeof student.customNote === 'string' ? student.customNote.trim() : '';
  const tags = Array.isArray(student.tags) ? student.tags.filter(Boolean) : [];

  if (customNote) return customNote;
  if (tags.length > 0) return tags.join(' • ');
  if (student.status === 'absent') {
    return getAbsentReasonMeta(student.absentReason).subtext;
  }
  if (student.status === 'note') {
    return 'Tercatat observasi khusus oleh guru kelas.';
  }
  if (student.status === 'good') {
    return 'Mengikuti kegiatan harian dengan baik & ceria.';
  }
  return 'Menunggu pencatatan jurnal hari ini.';
}

export const PrincipalAcademic: React.FC = () => {
  const { students, classOptions } = useJournalData();

  const safeStudents = useMemo(
    () => (Array.isArray(students) ? students : []),
    [students]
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
    const stored = safeReadStorageJson(PRINCIPAL_ACADEMIC_CLASS_KEY);
    if (typeof stored === 'string' && filterOptions.includes(stored)) {
      return stored;
    }
    return 'Semua Kelas';
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [detailStudent, setDetailStudent] = useState<StudentRecord | null>(null);

  const activeClassFilter = filterOptions.includes(selectedClass)
    ? selectedClass
    : 'Semua Kelas';

  const handleSelectClass = (nextClass: string) => {
    setSelectedClass(nextClass);
    setCurrentPage(1);
    safeWriteStorageJson(PRINCIPAL_ACADEMIC_CLASS_KEY, nextClass);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const scopedStudents = useMemo(() => {
    if (activeClassFilter === 'Semua Kelas') return safeStudents;
    return safeStudents.filter(
      (s) => (s.className || CLASS_GROUP_OPTIONS[0]) === activeClassFilter
    );
  }, [safeStudents, activeClassFilter]);

  const metrics = useMemo(() => {
    const totalStudents = scopedStudents.length;
    let presentCount = 0;
    let izinCount = 0;
    let sakitCount = 0;
    let otherAbsentCount = 0;
    let filledJournalCount = 0;
    let customNoteCount = 0;

    for (const st of scopedStudents) {
      if (st.status === 'good' || st.status === 'note') {
        presentCount += 1;
      } else if (st.status === 'absent') {
        if (st.absentReason === 'izin') izinCount += 1;
        else if (st.absentReason === 'sakit') sakitCount += 1;
        else otherAbsentCount += 1;
      }

      if (st.status === 'good' || st.status === 'note' || st.status === 'absent') {
        filledJournalCount += 1;
      }

      const hasNote = typeof st.customNote === 'string' && st.customNote.trim().length > 0;
      const hasTags = Array.isArray(st.tags) && st.tags.length > 0;
      if (st.status === 'note' || hasNote || hasTags) {
        customNoteCount += 1;
      }
    }

    const attendancePct =
      totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0;
    const izinSakitTotal = izinCount + sakitCount;

    return {
      totalStudents,
      presentCount,
      attendancePct,
      izinSakitTotal,
      izinCount,
      sakitCount,
      otherAbsentCount,
      filledJournalCount,
      customNoteCount,
    };
  }, [scopedStudents]);

  const classPerformanceList = useMemo(() => {
    return mergedClassList.map((clsName) => {
      const list = safeStudents.filter(
        (s) => (s.className || CLASS_GROUP_OPTIONS[0]) === clsName
      );
      const total = list.length;
      const present = list.filter(
        (s) => s.status === 'good' || s.status === 'note'
      ).length;
      const filled = list.filter(
        (s) => s.status === 'good' || s.status === 'note' || s.status === 'absent'
      ).length;
      const attendancePct = total > 0 ? Math.round((present / total) * 100) : 0;
      const isComplete = total > 0 && filled === total;

      return {
        clsName,
        total,
        present,
        filled,
        attendancePct,
        isComplete,
      };
    });
  }, [mergedClassList, safeStudents]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedStudents
      .filter((st) => {
        if (!q) return true;
        const fullName = (st.fullName || '').toLowerCase();
        const nick = (st.name || '').toLowerCase();
        const cls = (st.className || '').toLowerCase();
        return fullName.includes(q) || nick.includes(q) || cls.includes(q);
      })
      .sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '', 'id'));
  }, [scopedStudents, searchQuery]);

  const totalFiltered = filteredStudents.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / STUDENTS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * STUDENTS_PER_PAGE;
  const endIndex = Math.min(startIndex + STUDENTS_PER_PAGE, totalFiltered);

  const paginatedStudents = useMemo(
    () => filteredStudents.slice(startIndex, endIndex),
    [filteredStudents, startIndex, endIndex]
  );

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* 1. Header & Filter Kelas */}
      <section
        aria-label="Header Supervisi Akademik"
        className="space-y-3"
      >
        <div className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  Supervisi Akademik &amp; Kehadiran
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-teal-200/80 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
                  <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Read-Only</span>
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Pantau rekap presensi harian, kelengkapan jurnal kelas, dan catatan siswa
              </p>
            </div>
          </div>

          {/* Bar Filter Kelas Ringkas */}
          <div
            role="group"
            aria-label="Filter Kelas Akademik"
            className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none"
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
        </div>
      </section>

      {/* 2. Ringkasan Kehadiran & Jurnal (Grid 2x2) */}
      <section
        aria-label="Ringkasan Kehadiran dan Jurnal"
        className="grid grid-cols-2 gap-3"
      >
        {/* Hadir Hari Ini (Emerald) */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              Hadir Hari Ini
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {metrics.presentCount} Siswa
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-700/90 dark:text-emerald-300/85 truncate">
            {metrics.attendancePct}% kehadiran hari ini
          </p>
        </div>

        {/* Izin / Sakit (Amber) */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-amber-800/60 dark:bg-amber-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">
              Izin / Sakit
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-300">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {metrics.izinSakitTotal} Siswa
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-amber-700/90 dark:text-amber-300/85 truncate">
            {metrics.izinCount} Izin &bull; {metrics.sakitCount} Sakit
          </p>
        </div>

        {/* Jurnal Terisi (Sky) */}
        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-sky-800/60 dark:bg-sky-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-800 dark:text-sky-200">
              Jurnal Terisi
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-900/60 dark:text-sky-300">
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {metrics.filledJournalCount} Siswa
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-sky-700/90 dark:text-sky-300/85 truncate">
            {metrics.customNoteCount} catatan khusus
          </p>
        </div>

        {/* Total Siswa (Teal/Mint) */}
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-teal-800/60 dark:bg-teal-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Total Siswa
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-900/60 dark:text-teal-300">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {metrics.totalStudents} Siswa
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-teal-700/90 dark:text-teal-300/85 truncate">
            {activeClassFilter === 'Semua Kelas' ? 'Seluruh kelompok kelas' : activeClassFilter}
          </p>
        </div>
      </section>

      {/* 3. Rekap Performa per Kelas (Compact Cards) */}
      <section
        aria-label="Rekap Performa per Kelas"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Rekap Performa per Kelas
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Persentase kehadiran dan kelengkapan jurnal hari ini
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div className="space-y-2.5">
          {classPerformanceList.map((cls) => {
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
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {cls.clsName}
                    </span>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                      {cls.total} Siswa
                    </span>
                  </div>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                      cls.isComplete
                        ? 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {cls.isComplete && (
                      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    )}
                    <span>{cls.isComplete ? 'Jurnal Lengkap' : 'Menunggu Input'}</span>
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-2.5">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] transition-all duration-300"
                      style={{ width: `${cls.attendancePct}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-[11px] font-bold tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    {cls.attendancePct}% ({cls.present}/{cls.total})
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Daftar Siswa & Status Harian (Search + Paginasi Bersih) */}
      <section
        aria-label="Daftar Siswa dan Status Harian"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Daftar Siswa &amp; Status Harian
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Ketuk kartu siswa untuk melihat rincian perkembangan
            </p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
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
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari nama siswa..."
            aria-label="Cari nama siswa"
            className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        {totalFiltered === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-7 text-center space-y-2 dark:border-slate-700 dark:bg-slate-800/40">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Tidak ada siswa yang ditemukan
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ubah filter kelas atau kata kunci pencarian untuk melihat daftar siswa.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {paginatedStudents.map((student) => {
                const attendance = getAttendanceBadge(student);
                const snippet = getStudentNoteSnippet(student);
                const classLabel = student.className || CLASS_GROUP_OPTIONS[0];

                return (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => setDetailStudent(student)}
                    className="w-full rounded-2xl border border-slate-100 bg-white/95 p-3 text-left transition-all hover:border-purple-200 hover:bg-purple-50/20 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/65 dark:hover:border-purple-700/60"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <StudentAvatar student={student} sizeClass="h-10 w-10" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                            {student.fullName}
                          </p>
                          <span className="mt-0.5 inline-block rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-600 dark:bg-sky-900/30 dark:text-sky-300">
                            {classLabel}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${attendance.badgeClass}`}
                      >
                        {attendance.label}
                      </span>
                    </div>

                    <p className="mt-2 rounded-xl bg-slate-50/90 px-2.5 py-1.5 text-xs text-slate-600 line-clamp-2 dark:bg-slate-900/55 dark:text-slate-300">
                      {snippet}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Paginasi 2 Baris Bersih Tanpa Kotak Luar, Outline, atau Shadow */}
            <nav
              aria-label="Navigasi Halaman Daftar Siswa Akademik"
              className="flex flex-col gap-2.5 pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/50 not-italic"
            >
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">
                Menampilkan {startIndex + 1}&ndash;{endIndex} dari {totalFiltered} siswa &bull; Hal. {safeCurrentPage}/{totalPages}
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

      {/* 5. Modal / Bottom-Sheet Rincian Perkembangan Siswa (Read-Only) */}
      {detailStudent &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/55 p-0 sm:p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="principal-student-detail-title"
            onClick={() => setDetailStudent(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl space-y-4 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95 not-italic"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <StudentAvatar student={detailStudent} sizeClass="h-12 w-12" />
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-full border border-teal-200/80 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
                      <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Rincian Perkembangan (Read-Only)</span>
                    </span>
                    <h3
                      id="principal-student-detail-title"
                      className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100 leading-snug"
                    >
                      {detailStudent.fullName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {detailStudent.className || CLASS_GROUP_OPTIONS[0]} &bull; Wali: {detailStudent.parentName || '-'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDetailStudent(null)}
                  aria-label="Tutup rincian siswa"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Status Kehadiran Hari Ini */}
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 space-y-2.5 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Status Kehadiran Hari Ini
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      getAttendanceBadge(detailStudent).badgeClass
                    }`}
                  >
                    {getAttendanceBadge(detailStudent).label}
                  </span>
                </div>

                {Array.isArray(detailStudent.tags) && detailStudent.tags.length > 0 && (
                  <div className="pt-1">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Penanda Perkembangan
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {detailStudent.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-sky-200/80 bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border-t border-slate-200/70 pt-2.5 dark:border-slate-700/70">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Catatan Terakhir Guru
                  </p>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {getStudentNoteSnippet(detailStudent)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDetailStudent(null)}
                className="min-h-[44px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
