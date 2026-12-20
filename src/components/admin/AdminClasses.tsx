import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Pencil,
  Phone,
  Plus,
  School,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useJournalData } from '../../context/JournalDataContext';
import {
  CLASS_GROUP_OPTIONS,
  DEFAULT_AVATAR_FEMALE,
  DEFAULT_AVATAR_MALE,
} from '../../data/students';
import { ManagedClassGroup, StudentRecord } from '../../types/journal';
import { computeInitials, safeReadStorageJson, safeWriteStorageJson } from '../../utils/safeStorage';

const ADMIN_CLASSES_FILTER_KEY = 'jurnal_ceria_admin_classes_filter_v1';
const STUDENTS_PER_PAGE = 5;

export const AdminClasses: React.FC = () => {
  const {
    students,
    classOptions,
    managedClasses,
    addStudent,
    updateStudent,
    moveStudentClass,
    deleteStudent,
    saveManagedClass,
    deleteManagedClass,
  } = useJournalData();

  const safeStudents = useMemo(
    () => (Array.isArray(students) ? students : []),
    [students]
  );

  const safeManagedClasses = useMemo(
    () => (Array.isArray(managedClasses) ? managedClasses : []),
    [managedClasses]
  );

  const activeClassNames = useMemo(() => {
    const merged = new Set<string>(
      Array.isArray(classOptions) ? classOptions : []
    );
    for (const cls of safeManagedClasses) {
      if (cls.name?.trim()) merged.add(cls.name.trim());
    }
    for (const s of safeStudents) {
      if (s.className?.trim()) merged.add(s.className.trim());
    }
    if (merged.size === 0) {
      return [...CLASS_GROUP_OPTIONS];
    }
    return Array.from(merged);
  }, [classOptions, safeManagedClasses, safeStudents]);

  const classFilterOptions = useMemo(
    () => ['Semua Kelas', ...activeClassNames],
    [activeClassNames]
  );

  const [selectedClassFilter, setSelectedClassFilter] = useState<string>(() => {
    const stored = safeReadStorageJson(ADMIN_CLASSES_FILTER_KEY);
    if (typeof stored === 'string' && stored.trim()) {
      return stored.trim();
    }
    return 'Semua Kelas';
  });

  const activeClassFilter = classFilterOptions.includes(selectedClassFilter)
    ? selectedClassFilter
    : 'Semua Kelas';

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'warning';
    message: string;
  } | null>(null);

  const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(
    null
  );
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<
    string | null
  >(null);
  const [failedAvatarIds, setFailedAvatarIds] = useState<Record<string, boolean>>(
    {}
  );

  // Modal Tambah / Edit Kelas
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ManagedClassGroup | null>(
    null
  );
  const [classNameInput, setClassNameInput] = useState('');
  const [classTeacherInput, setClassTeacherInput] = useState('');
  const [classModalError, setClassModalError] = useState('');

  // Modal Tambah / Edit Siswa
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(
    null
  );
  const [studentFullName, setStudentFullName] = useState('');
  const [studentNickname, setStudentNickname] = useState('');
  const [studentClassName, setStudentClassName] = useState('');
  const [studentGender, setStudentGender] = useState<'' | 'L' | 'P'>('');
  const [studentParentName, setStudentParentName] = useState('');
  const [studentParentPhone, setStudentParentPhone] = useState('');
  const [studentModalError, setStudentModalError] = useState('');

  // Modal Pindah Kelas
  const [movingStudent, setMovingStudent] = useState<StudentRecord | null>(
    null
  );
  const [moveTargetClass, setMoveTargetClass] = useState('');
  const [moveModalError, setMoveModalError] = useState('');

  const showBanner = (type: 'success' | 'warning', message: string) => {
    setFeedbackBanner({ type, message });
    window.setTimeout(() => {
      setFeedbackBanner((prev) =>
        prev?.message === message ? null : prev
      );
    }, 3600);
  };

  const handleSelectClassFilter = (nextClass: string) => {
    setSelectedClassFilter(nextClass);
    setCurrentPage(1);
    safeWriteStorageJson(ADMIN_CLASSES_FILTER_KEY, nextClass);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  // Ringkasan Kelas & Siswa (Grid 2x2)
  const summaryStats = useMemo(() => {
    let boysCount = 0;
    let girlsCount = 0;
    for (const s of safeStudents) {
      if (s.gender === 'P') girlsCount += 1;
      else boysCount += 1;
    }

    return {
      totalClasses: activeClassNames.length,
      totalStudents: safeStudents.length,
      boysCount,
      girlsCount,
    };
  }, [activeClassNames.length, safeStudents]);

  // Daftar Kelompok Kelas dengan jumlah siswa
  const classCards = useMemo(() => {
    const countsByClass: Record<string, number> = {};
    for (const s of safeStudents) {
      const cls = (s.className || CLASS_GROUP_OPTIONS[0]).trim();
      countsByClass[cls] = (countsByClass[cls] || 0) + 1;
    }

    const mapped = safeManagedClasses.map((cls) => ({
      ...cls,
      studentCount: countsByClass[cls.name] || 0,
      isVirtual: false,
    }));

    const existingNames = new Set(mapped.map((m) => m.name));
    for (const clsName of activeClassNames) {
      if (!existingNames.has(clsName)) {
        mapped.push({
          id: `cls-virtual-${clsName}`,
          name: clsName,
          teacherName: '',
          studentCount: countsByClass[clsName] || 0,
          isVirtual: true,
        });
      }
    }

    return mapped;
  }, [safeManagedClasses, safeStudents, activeClassNames]);

  // Filter & Pencarian Daftar Induk Siswa
  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return safeStudents.filter((student) => {
      const studentCls = student.className || CLASS_GROUP_OPTIONS[0];
      if (
        activeClassFilter !== 'Semua Kelas' &&
        studentCls !== activeClassFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (student.fullName || '').toLowerCase().includes(q) ||
        (student.name || '').toLowerCase().includes(q) ||
        (student.nickname || '').toLowerCase().includes(q) ||
        (student.parentName || '').toLowerCase().includes(q) ||
        studentCls.toLowerCase().includes(q)
      );
    });
  }, [safeStudents, activeClassFilter, searchQuery]);

  const totalFiltered = filteredStudents.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / STUDENTS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * STUDENTS_PER_PAGE;
  const endIndex = Math.min(startIndex + STUDENTS_PER_PAGE, totalFiltered);

  const paginatedStudents = useMemo(
    () => filteredStudents.slice(startIndex, endIndex),
    [filteredStudents, startIndex, endIndex]
  );

  // Handlers Modal Kelas
  const openCreateClassModal = () => {
    setEditingClass(null);
    setClassNameInput('');
    setClassTeacherInput('');
    setClassModalError('');
    setIsClassModalOpen(true);
  };

  const openEditClassModal = (cls: ManagedClassGroup) => {
    setEditingClass(cls);
    setClassNameInput(cls.name || '');
    setClassTeacherInput(cls.teacherName || '');
    setClassModalError('');
    setIsClassModalOpen(true);
  };

  const handleSubmitClassModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = classNameInput.trim();
    const cleanTeacher = classTeacherInput.trim();

    if (!cleanName) {
      setClassModalError('Nama kelompok kelas wajib diisi.');
      return;
    }
    if (!cleanTeacher) {
      setClassModalError('Nama guru pengampu wajib diisi.');
      return;
    }

    const isNew =
      editingClass === null || editingClass.id.startsWith('cls-virtual-');
    const result = saveManagedClass(
      {
        id: isNew ? undefined : editingClass?.id,
        name: cleanName,
        teacherName: cleanTeacher,
      },
      isNew
    );

    if (!result.ok) {
      setClassModalError(result.error || 'Gagal menyimpan kelompok kelas.');
      return;
    }

    setIsClassModalOpen(false);
    showBanner(
      'success',
      isNew
        ? `Kelas "${cleanName}" berhasil ditambahkan`
        : `Data kelas "${cleanName}" berhasil diperbarui`
    );
  };

  const handleRequestDeleteClass = (cls: {
    id: string;
    name: string;
    studentCount: number;
  }) => {
    if (cls.studentCount > 0) {
      showBanner(
        'warning',
        `Kelas "${cls.name}" tidak dapat dihapus karena masih memiliki ${cls.studentCount} siswa. Pindahkan atau hapus siswa terlebih dahulu.`
      );
      return;
    }
    setConfirmDeleteClassId(cls.id);
  };

  const handleConfirmDeleteClass = (classId: string, className: string) => {
    const result = deleteManagedClass(classId);
    setConfirmDeleteClassId(null);
    if (!result.ok) {
      showBanner(
        'warning',
        result.error || 'Kelas tidak dapat dihapus saat ini.'
      );
      return;
    }
    if (activeClassFilter === className) {
      handleSelectClassFilter('Semua Kelas');
    }
    showBanner('success', `Kelas "${className}" berhasil dihapus`);
  };

  // Handlers Modal Siswa
  const openCreateStudentModal = () => {
    setEditingStudent(null);
    setStudentFullName('');
    setStudentNickname('');
    setStudentClassName('');
    setStudentGender('');
    setStudentParentName('');
    setStudentParentPhone('');
    setStudentModalError('');
    setIsStudentModalOpen(true);
  };

  const openEditStudentModal = (student: StudentRecord) => {
    setEditingStudent(student);
    setStudentFullName(student.fullName || student.name || '');
    setStudentNickname(student.nickname || student.name || '');
    setStudentClassName(student.className || '');
    setStudentGender(student.gender || '');
    setStudentParentName(student.parentName || '');
    setStudentParentPhone(student.parentPhone || '');
    setStudentModalError('');
    setIsStudentModalOpen(true);
  };

  const handleSubmitStudentModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFull = studentFullName.trim();
    const cleanNick = studentNickname.trim();
    const cleanParent = studentParentName.trim();
    const cleanPhone = studentParentPhone.trim();

    if (!cleanFull) {
      setStudentModalError('Nama lengkap siswa wajib diisi.');
      return;
    }
    if (!cleanNick) {
      setStudentModalError('Nama panggilan siswa wajib diisi.');
      return;
    }
    if (!studentClassName) {
      setStudentModalError('Silakan pilih kelompok kelas terlebih dahulu.');
      return;
    }
    if (!studentGender) {
      setStudentModalError('Silakan pilih jenis kelamin siswa.');
      return;
    }
    if (!cleanParent) {
      setStudentModalError('Nama orang tua atau wali wajib diisi.');
      return;
    }

    const payload = {
      fullName: cleanFull,
      nickname: cleanNick,
      className: studentClassName,
      gender: studentGender,
      parentName: cleanParent,
      parentPhone: cleanPhone || undefined,
    };

    if (editingStudent) {
      updateStudent(editingStudent.id, payload);
      setIsStudentModalOpen(false);
      showBanner('success', `Data siswa "${cleanFull}" berhasil diperbarui`);
    } else {
      addStudent(payload);
      setIsStudentModalOpen(false);
      setCurrentPage(1);
      showBanner('success', `Siswa "${cleanFull}" berhasil ditambahkan`);
    }
  };

  const handleConfirmDeleteStudent = (student: StudentRecord) => {
    const ok = deleteStudent(student.id);
    setConfirmDeleteStudentId(null);
    if (!ok) {
      showBanner(
        'warning',
        'Minimal harus tersisa 1 data siswa aktif di sistem.'
      );
      return;
    }
    showBanner(
      'success',
      `Data siswa "${student.fullName || student.name}" berhasil dihapus`
    );
  };

  // Handlers Modal Pindah Kelas
  const openMoveClassModal = (student: StudentRecord) => {
    setMovingStudent(student);
    setMoveTargetClass('');
    setMoveModalError('');
  };

  const handleSubmitMoveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!movingStudent) return;
    if (!moveTargetClass) {
      setMoveModalError('Silakan pilih kelas tujuan terlebih dahulu.');
      return;
    }
    const currentClass = movingStudent.className || CLASS_GROUP_OPTIONS[0];
    if (moveTargetClass === currentClass) {
      setMoveModalError('Pilih kelas tujuan yang berbeda dari kelas saat ini.');
      return;
    }

    moveStudentClass(movingStudent.id, moveTargetClass);
    const movedName = movingStudent.fullName || movingStudent.name;
    setMovingStudent(null);
    setMoveTargetClass('');
    showBanner(
      'success',
      `${movedName} dipindahkan ke ${moveTargetClass}`
    );
  };

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* 1. Header & Tombol Aksi Utama */}
      <section
        aria-label="Header Manajemen Kelas dan Siswa"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
              Manajemen Kelas &amp; Siswa
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Kelola rombel belajar, data induk siswa, dan pindah kelas
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
            <School className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={openCreateClassModal}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-teal-300 bg-teal-50/90 px-3 py-2 text-xs sm:text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-100/80 active:scale-[0.98] dark:border-teal-700/70 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60 whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tambah Kelas</span>
          </button>

          <button
            type="button"
            onClick={openCreateStudentModal}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-3 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 active:scale-[0.98] whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tambah Siswa</span>
          </button>
        </div>

        {feedbackBanner && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold ${
              feedbackBanner.type === 'warning'
                ? 'border-amber-200/90 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300'
                : 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}
          >
            {feedbackBanner.type === 'warning' ? (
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
            <span>{feedbackBanner.message}</span>
          </div>
        )}
      </section>

      {/* 2. Ringkasan Kelas & Siswa (Grid 2x2) */}
      <section
        aria-label="Ringkasan Kelas dan Siswa"
        className="grid grid-cols-2 gap-3"
      >
        {/* Total Kelas (Teal/Mint) */}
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
            {summaryStats.totalClasses} Kelas
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-teal-700/90 dark:text-teal-300/85 truncate">
            Kelompok belajar aktif
          </p>
        </div>

        {/* Total Siswa (Sky) */}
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
            {summaryStats.totalStudents} Siswa
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-sky-700/90 dark:text-sky-300/85 truncate">
            Seluruh data induk
          </p>
        </div>

        {/* Laki-laki (Emerald) */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              Laki-laki
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryStats.boysCount} Siswa
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-700/90 dark:text-emerald-300/85 truncate">
            Peserta didik putra
          </p>
        </div>

        {/* Perempuan (Amber) */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-amber-800/60 dark:bg-amber-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">
              Perempuan
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-300">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryStats.girlsCount} Siswa
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-amber-700/90 dark:text-amber-300/85 truncate">
            Peserta didik putri
          </p>
        </div>
      </section>

      {/* 3. Daftar Kelompok Kelas (Compact Cards) */}
      <section
        aria-label="Daftar Kelompok Kelas"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Daftar Kelompok Kelas
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Rombel aktif beserta wali kelas pengampu
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {classCards.length} kelas
          </span>
        </div>

        <div className="space-y-2">
          {classCards.map((cls) => {
            const isConfirmingDelete = confirmDeleteClassId === cls.id;
            return (
              <div
                key={cls.id}
                className="rounded-2xl border border-slate-100 bg-white/95 p-3 space-y-2 dark:border-slate-800 dark:bg-slate-800/70"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                        {cls.name}
                      </h4>
                      <span className="rounded-full border border-teal-200/80 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 tabular-nums whitespace-nowrap dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
                        {cls.studentCount} Siswa
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {cls.teacherName
                        ? `Pengampu: ${cls.teacherName}`
                        : 'Guru pengampu belum diatur'}
                    </p>
                  </div>

                  {!isConfirmingDelete && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditClassModal(cls)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-sky-200 bg-sky-50/80 px-2.5 text-[11px] font-semibold text-sky-700 transition-colors hover:bg-sky-100 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60 whitespace-nowrap"
                      >
                        <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      {!cls.isVirtual && (
                        <button
                          type="button"
                          onClick={() => handleRequestDeleteClass(cls)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/80 px-2.5 text-[11px] font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60 whitespace-nowrap"
                        >
                          <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isConfirmingDelete && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-2.5 py-1.5 dark:border-rose-800/60 dark:bg-rose-950/50">
                    <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      Hapus kelas ini?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteClassId(null)}
                        className="min-h-[30px] rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleConfirmDeleteClass(cls.id, cls.name)
                        }
                        className="min-h-[30px] rounded-lg bg-rose-600 px-2.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                      >
                        Ya, Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Daftar Induk Siswa (Filter Kelas + Search + Paginasi Bersih) */}
      <section
        aria-label="Daftar Induk Siswa"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              Daftar Induk Siswa
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tersinkron ke seluruh portal sekolah
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {totalFiltered} siswa
          </span>
        </div>

        {/* Filter Kelas */}
        <div
          role="group"
          aria-label="Filter Kelompok Kelas"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
        >
          {classFilterOptions.map((cOpt) => {
            const isActive = activeClassFilter === cOpt;
            return (
              <button
                key={cOpt}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectClassFilter(cOpt)}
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

        {/* Search Box */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari nama siswa atau wali..."
            aria-label="Cari nama siswa atau wali"
            className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white pl-10 pr-4 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        {paginatedStudents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-800/40">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Tidak ada siswa yang sesuai
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ubah filter kelas, kata kunci pencarian, atau tambahkan siswa baru.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2.5">
              {paginatedStudents.map((student) => {
                const studentCls = student.className || CLASS_GROUP_OPTIONS[0];
                const defaultAvatar =
                  student.gender === 'P'
                    ? DEFAULT_AVATAR_FEMALE
                    : DEFAULT_AVATAR_MALE;
                const avatarSrc = student.avatar || defaultAvatar;
                const avatarFailed = Boolean(failedAvatarIds[student.id]);
                const initials =
                  student.initials ||
                  computeInitials(student.fullName || student.name);
                const isConfirmingDelete = confirmDeleteStudentId === student.id;

                return (
                  <article
                    key={student.id}
                    className="rounded-2xl border border-slate-100 bg-white/95 p-3.5 space-y-2.5 transition-colors dark:border-slate-800 dark:bg-slate-800/70"
                  >
                    {/* Baris 1: Avatar, Nama Lengkap, Badge Kelas */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {avatarFailed ? (
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              student.avatarTone || 'bg-sky-100 text-sky-800'
                            }`}
                          >
                            {initials}
                          </span>
                        ) : (
                          <img
                            src={avatarSrc}
                            alt={`Avatar ${student.fullName || student.name}`}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedAvatarIds((prev) => ({
                                ...prev,
                                [student.id]: true,
                              }))
                            }
                            className="h-10 w-10 shrink-0 rounded-full border border-slate-200/80 bg-slate-50 object-cover dark:border-slate-700 dark:bg-slate-800"
                          />
                        )}

                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug break-words">
                            {student.fullName || student.name}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center rounded-full border border-sky-200/80 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 whitespace-nowrap dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300">
                              {studentCls}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                                student.gender === 'P'
                                  ? 'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300'
                                  : 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                              }`}
                            >
                              {student.gender === 'P' ? 'P' : 'L'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Baris 2: Panggilan, Wali, No WA */}
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-slate-50/85 px-3 py-2 text-[11px] text-slate-600 dark:bg-slate-900/50 dark:text-slate-300">
                      <span className="font-medium">
                        Panggilan:{' '}
                        <strong className="font-semibold text-slate-800 dark:text-slate-100">
                          {student.nickname || student.name}
                        </strong>{' '}
                        &bull; Wali:{' '}
                        <strong className="font-semibold text-slate-800 dark:text-slate-100">
                          {student.parentName || 'Ayah/Bunda'}
                        </strong>
                      </span>
                      {student.parentPhone && (
                        <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-300 tabular-nums">
                          <Phone className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{student.parentPhone}</span>
                        </span>
                      )}
                    </div>

                    {/* Baris 3: Tombol Aksi */}
                    <div className="flex flex-wrap items-center justify-end gap-1.5 pt-0.5">
                      {isConfirmingDelete ? (
                        <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-2.5 py-1.5 dark:border-rose-800/60 dark:bg-rose-950/50">
                          <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                            Hapus data siswa ini?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteStudentId(null)}
                              className="min-h-[32px] rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmDeleteStudent(student)}
                              className="min-h-[32px] rounded-lg bg-rose-600 px-2.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                            >
                              Ya, Hapus
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openMoveClassModal(student)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-teal-200 bg-teal-50/80 px-2.5 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-100 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60 whitespace-nowrap"
                          >
                            <ArrowRightLeft
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Pindah Kelas</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditStudentModal(student)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-sky-200 bg-sky-50/80 px-2.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60 whitespace-nowrap"
                          >
                            <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteStudentId(student.id)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/80 px-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60 whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Paginasi 2 Baris Bersih Tanpa Kotak Luar, Outline, atau Shadow */}
            <nav
              aria-label="Navigasi Halaman Daftar Siswa"
              className="flex flex-col gap-2.5 pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/50 not-italic"
            >
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center whitespace-nowrap tabular-nums">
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

      {/* 5A. Modal Tambah / Edit Kelas */}
      {isClassModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-class-modal-title"
            onClick={() => setIsClassModalOpen(false)}
          >
            <form
              onSubmit={handleSubmitClassModal}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl space-y-4 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95 not-italic"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300">
                    <School className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3
                      id="admin-class-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      {editingClass ? 'Edit Kelompok Kelas' : 'Tambah Kelompok Kelas'}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tersinkron otomatis ke seluruh portal sekolah
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsClassModalOpen(false)}
                  aria-label="Tutup modal kelas"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="admin-class-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nama Kelompok Kelas
                </label>
                <input
                  id="admin-class-name"
                  type="text"
                  value={classNameInput}
                  onChange={(e) => {
                    setClassNameInput(e.target.value);
                    setClassModalError('');
                  }}
                  placeholder="Misal: Kel. Cendrawasih"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-class-teacher"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nama Guru Pengampu
                </label>
                <input
                  id="admin-class-teacher"
                  type="text"
                  value={classTeacherInput}
                  onChange={(e) => {
                    setClassTeacherInput(e.target.value);
                    setClassModalError('');
                  }}
                  placeholder="Misal: Bu Rina"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {classModalError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
                  {classModalError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsClassModalOpen(false)}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.99]"
                >
                  Simpan Kelas
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* 5B. Modal Tambah / Edit Siswa */}
      {isStudentModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-student-modal-title"
            onClick={() => setIsStudentModalOpen(false)}
          >
            <form
              onSubmit={handleSubmitStudentModal}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl space-y-3.5 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95 not-italic"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300">
                    <Users className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3
                      id="admin-student-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      {editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Lengkapi data induk siswa dengan akurat
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsStudentModalOpen(false)}
                  aria-label="Tutup modal siswa"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="admin-student-fullname"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nama Lengkap Siswa
                </label>
                <input
                  id="admin-student-fullname"
                  type="text"
                  value={studentFullName}
                  onChange={(e) => {
                    setStudentFullName(e.target.value);
                    setStudentModalError('');
                  }}
                  placeholder="Masukkan nama lengkap"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-student-nickname"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nama Panggilan
                </label>
                <input
                  id="admin-student-nickname"
                  type="text"
                  value={studentNickname}
                  onChange={(e) => {
                    setStudentNickname(e.target.value);
                    setStudentModalError('');
                  }}
                  placeholder="Masukkan nama panggilan"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="admin-student-class"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Kelompok Kelas
                  </label>
                  <div className="relative">
                    <select
                      id="admin-student-class"
                      value={studentClassName}
                      onChange={(e) => {
                        setStudentClassName(e.target.value);
                        setStudentModalError('');
                      }}
                      className={`min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 ${
                        studentClassName === ''
                          ? 'text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <option value="">Pilih Kelompok Kelas</option>
                      {activeClassNames.map((clsOpt) => (
                        <option
                          key={clsOpt}
                          value={clsOpt}
                          className="text-slate-800 dark:text-slate-100"
                        >
                          {clsOpt}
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
                    htmlFor="admin-student-gender"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Jenis Kelamin
                  </label>
                  <div className="relative">
                    <select
                      id="admin-student-gender"
                      value={studentGender}
                      onChange={(e) => {
                        setStudentGender(e.target.value as '' | 'L' | 'P');
                        setStudentModalError('');
                      }}
                      className={`min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 ${
                        studentGender === ''
                          ? 'text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <option value="">Pilih Jenis Kelamin</option>
                      <option value="L" className="text-slate-800 dark:text-slate-100">
                        Laki-laki
                      </option>
                      <option value="P" className="text-slate-800 dark:text-slate-100">
                        Perempuan
                      </option>
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-student-parent"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nama Orang Tua / Wali
                </label>
                <input
                  id="admin-student-parent"
                  type="text"
                  value={studentParentName}
                  onChange={(e) => {
                    setStudentParentName(e.target.value);
                    setStudentModalError('');
                  }}
                  placeholder="Misal: Bunda Rina"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-student-phone"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  No. WhatsApp Wali
                </label>
                <input
                  id="admin-student-phone"
                  type="tel"
                  inputMode="tel"
                  value={studentParentPhone}
                  onChange={(e) => {
                    setStudentParentPhone(e.target.value);
                    setStudentModalError('');
                  }}
                  placeholder="0812xxxxxxxx"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {studentModalError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
                  {studentModalError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsStudentModalOpen(false)}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.99]"
                >
                  Simpan Siswa
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* 5C. Modal Pindah Kelas */}
      {movingStudent &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-move-class-title"
            onClick={() => setMovingStudent(null)}
          >
            <form
              onSubmit={handleSubmitMoveClass}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl space-y-4 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95 not-italic"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300">
                    <ArrowRightLeft className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3
                      id="admin-move-class-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      Pindah Kelas Siswa
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {movingStudent.fullName || movingStudent.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMovingStudent(null)}
                  aria-label="Tutup modal pindah kelas"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400">
                  Kelas Saat Ini:{' '}
                </span>
                <strong className="font-bold text-slate-900 dark:text-slate-100">
                  {movingStudent.className || CLASS_GROUP_OPTIONS[0]}
                </strong>
              </div>

              <div>
                <label
                  htmlFor="admin-move-target-class"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Kelompok Kelas Tujuan
                </label>
                <div className="relative">
                  <select
                    id="admin-move-target-class"
                    value={moveTargetClass}
                    onChange={(e) => {
                      setMoveTargetClass(e.target.value);
                      setMoveModalError('');
                    }}
                    className={`min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 ${
                      moveTargetClass === ''
                        ? 'text-slate-400 dark:text-slate-500'
                        : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <option value="">Pilih Kelas Tujuan</option>
                    {activeClassNames.map((clsOpt) => {
                      const isCurrent =
                        clsOpt ===
                        (movingStudent.className || CLASS_GROUP_OPTIONS[0]);
                      return (
                        <option
                          key={clsOpt}
                          value={clsOpt}
                          disabled={isCurrent}
                          className="text-slate-800 dark:text-slate-100"
                        >
                          {isCurrent ? `${clsOpt} (Kelas saat ini)` : clsOpt}
                        </option>
                      );
                    })}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {moveModalError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
                  {moveModalError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setMovingStudent(null)}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.99]"
                >
                  Simpan Pindah
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
};
