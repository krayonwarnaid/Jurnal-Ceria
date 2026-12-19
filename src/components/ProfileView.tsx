import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { StudentFormPayload } from '../context/JournalDataContext';
import { CLASS_GROUP_OPTIONS } from '../data/students';
import {
  ClassTeacher,
  SchoolProfileConfig,
  StudentRecord,
  TeacherRole,
} from '../types/journal';
import { StudentAvatar } from './StudentAvatar';

interface ProfileViewProps {
  profile: SchoolProfileConfig;
  students: StudentRecord[];
  classOptions?: string[];
  onSaveProfile: (updated: SchoolProfileConfig) => void;
  onAddStudent: (payload: StudentFormPayload) => void;
  onUpdateStudent: (studentId: string, payload: StudentFormPayload) => void;
  onDeleteStudent: (studentId: string) => void;
  isTourActive?: boolean;
  tourResetCount?: number;
}

const TEACHER_ROLE_OPTIONS: TeacherRole[] = [
  'Wali Kelas',
  'Guru Pendamping',
  'Guru Pengajar',
];

type AccordionSectionKey = 'school' | 'students' | 'teachers' | 'security';

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  students,
  classOptions = CLASS_GROUP_OPTIONS,
  onSaveProfile,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  isTourActive = false,
  tourResetCount = 0,
}) => {
  const [className, setClassName] = useState(profile.className);
  const [academicYear, setAcademicYear] = useState(profile.academicYear);
  const [teachers, setTeachers] = useState<ClassTeacher[]>(profile.teachers);
  const [pinLockEnabled, setPinLockEnabled] = useState(profile.pinLockEnabled);
  const [teacherPin, setTeacherPin] = useState(profile.teacherPin);
  const [adminContact, setAdminContact] = useState(profile.adminContact);

  const [openSections, setOpenSections] = useState<
    Record<AccordionSectionKey, boolean>
  >({
    school: true,
    students: true,
    teachers: false,
    security: false,
  });

  const [isAddingTeacher, setIsAddingTeacher] = useState(false);
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherRole, setNewTeacherRole] =
    useState<TeacherRole>('Guru Pendamping');
  const [showPin, setShowPin] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Student Management State
  const [studentClassFilter, setStudentClassFilter] = useState<string>('Semua');
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [studentFullName, setStudentFullName] = useState('');
  const [studentNickname, setStudentNickname] = useState('');
  const [studentGender, setStudentGender] = useState<'L' | 'P'>('L');
  const [studentClassName, setStudentClassName] = useState(
    classOptions[0] || 'Kel. Bintang Kejora'
  );
  const [studentParentName, setStudentParentName] = useState('');
  const [studentParentPhone, setStudentParentPhone] = useState('');
  const [studentFormError, setStudentFormError] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    setClassName(profile.className);
    setAcademicYear(profile.academicYear);
    setTeachers(profile.teachers);
    setPinLockEnabled(profile.pinLockEnabled);
    setTeacherPin(profile.teacherPin);
    setAdminContact(profile.adminContact);
  }, [profile]);

  useEffect(() => {
    if (isTourActive) {
      setOpenSections({
        school: true,
        students: false,
        teachers: true,
        security: true,
      });
      setIsAddingTeacher(false);
    }
  }, [isTourActive, tourResetCount]);

  const toggleSection = (key: AccordionSectionKey) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const homeroomSummary = useMemo(() => {
    const homerooms = teachers
      .filter((t) => t.role === 'Wali Kelas' && t.name.trim())
      .map((t) => t.name.trim());
    if (homerooms.length > 0) return homerooms.join(', ');
    return teachers[0]?.name.trim() || 'Belum ditentukan';
  }, [teachers]);

  const handleTeacherNameChange = (id: string, value: string) => {
    setTeachers((prev) =>
      prev.map((teacher) =>
        teacher.id === id ? { ...teacher, name: value } : teacher
      )
    );
    setValidationError(null);
  };

  const handleTeacherRoleChange = (id: string, role: TeacherRole) => {
    setTeachers((prev) =>
      prev.map((teacher) =>
        teacher.id === id ? { ...teacher, role } : teacher
      )
    );
  };

  const handleRemoveTeacher = (id: string) => {
    if (teachers.length <= 1) return;
    setTeachers((prev) => prev.filter((teacher) => teacher.id !== id));
  };

  const handleAddTeacher = () => {
    const trimmedName = newTeacherName.trim();
    if (!trimmedName) return;

    const newItem: ClassTeacher = {
      id: `teacher-${Date.now()}`,
      name: trimmedName,
      role: newTeacherRole,
    };
    setTeachers((prev) => [...prev, newItem]);
    setNewTeacherName('');
    setNewTeacherRole('Guru Pendamping');
    setIsAddingTeacher(false);
    setValidationError(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanClassName = className.trim() || 'Kelompok B1';
    const cleanAcademicYear = academicYear.trim() || '2026/2027';

    const cleanTeachers = teachers
      .map((t) => ({
        ...t,
        name: t.name.trim(),
      }))
      .filter((t) => t.name.length > 0);

    if (cleanTeachers.length === 0) {
      setOpenSections((prev) => ({ ...prev, teachers: true }));
      setValidationError('Minimal harus ada 1 nama guru yang diisi.');
      return;
    }

    if (pinLockEnabled && teacherPin.length !== 6) {
      setOpenSections((prev) => ({ ...prev, security: true }));
      setValidationError('PIN Mode Guru harus terdiri dari 6 digit angka.');
      return;
    }

    setValidationError(null);
    onSaveProfile({
      schoolName: profile.schoolName || 'TK. HARAPAN BUNDA',
      className: cleanClassName,
      academicYear: cleanAcademicYear,
      teachers: cleanTeachers,
      pinLockEnabled,
      teacherPin: pinLockEnabled ? teacherPin : '',
      adminContact: adminContact.trim(),
    });
  };

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (studentClassFilter !== 'Semua' && s.className !== studentClassFilter) {
        return false;
      }
      if (q) {
        const matchFull = s.fullName.toLowerCase().includes(q);
        const matchNick = (s.nickname || s.name).toLowerCase().includes(q);
        const matchParent = s.parentName.toLowerCase().includes(q);
        if (!matchFull && !matchNick && !matchParent) return false;
      }
      return true;
    });
  }, [students, studentClassFilter, studentSearch]);

  const openAddStudentModal = () => {
    setEditingStudent(null);
    setStudentFullName('');
    setStudentNickname('');
    setStudentGender('L');
    setStudentClassName(
      studentClassFilter !== 'Semua'
        ? studentClassFilter
        : classOptions[0] || 'Kel. Bintang Kejora'
    );
    setStudentParentName('');
    setStudentParentPhone('');
    setStudentFormError('');
    setIsStudentModalOpen(true);
  };

  const openEditStudentModal = (student: StudentRecord) => {
    setEditingStudent(student);
    setStudentFullName(student.fullName);
    setStudentNickname(student.nickname || student.name);
    setStudentGender(student.gender);
    setStudentClassName(student.className || classOptions[0] || 'Kel. Bintang Kejora');
    setStudentParentName(student.parentName);
    setStudentParentPhone(student.parentPhone || '');
    setStudentFormError('');
    setIsStudentModalOpen(true);
  };

  const handleSubmitStudentModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFull = studentFullName.trim();
    const cleanParent = studentParentName.trim();
    if (!cleanFull) {
      setStudentFormError('Nama lengkap siswa wajib diisi.');
      return;
    }
    if (!cleanParent) {
      setStudentFormError('Nama orang tua / wali wajib diisi.');
      return;
    }

    const payload: StudentFormPayload = {
      fullName: cleanFull,
      nickname: studentNickname.trim() || cleanFull.split(/\s+/)[0],
      gender: studentGender,
      className: studentClassName,
      parentName: cleanParent,
      parentPhone: studentParentPhone.trim() || undefined,
    };

    if (editingStudent) {
      onUpdateStudent(editingStudent.id, payload);
    } else {
      onAddStudent(payload);
    }

    setIsStudentModalOpen(false);
    setEditingStudent(null);
    setStudentFormError('');
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 pb-24 not-italic">
      {/* Header Ringkas Halaman Profil */}
      <section className="rounded-3xl border border-white/80 bg-gradient-to-br from-sky-500/10 via-teal-400/10 to-emerald-500/10 p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800/80 dark:from-sky-950/50 dark:via-slate-900/90 dark:to-emerald-950/40 dark:shadow-none">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-100/85 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300">
            <UserCog className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900 leading-tight dark:text-slate-100">
              Profil Kelas &amp; Guru
            </h2>
            <p className="truncate text-xs font-medium text-sky-700 dark:text-teal-300">
              {profile.schoolName || 'TK. HARAPAN BUNDA'} • {className.trim() || 'Kelompok B1'}
            </p>
          </div>
        </div>
      </section>

      {/* Kartu 1: Profil Kelas */}
      <section
        data-tour="guru-kelas-school"
        className="overflow-hidden rounded-3xl border border-white/80 bg-white/80 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800/80 dark:bg-slate-900/85 dark:shadow-none"
      >
        <button
          type="button"
          onClick={() => toggleSection('school')}
          aria-expanded={openSections.school}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-teal-50/40 dark:hover:bg-slate-800/50"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300">
              <Building2 className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Profil Kelas
              </h3>
              <p className="truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {className.trim() || 'Kelompok B1'} · {academicYear.trim() || '2026/2027'}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4.5 w-4.5 shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-500 ${
              openSections.school ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openSections.school && (
          <div className="border-t border-slate-100 px-4 pb-4 pt-3.5 dark:border-slate-800/80">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="profile-class-name"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Nama Kelas / Kelompok
                </label>
                <input
                  id="profile-class-name"
                  type="text"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="Kelompok B1"
                  className="min-h-[44px] w-full rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:ring-teal-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-academic-year"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Tahun Ajaran
                </label>
                <input
                  id="profile-academic-year"
                  type="text"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="2026/2027"
                  className="min-h-[44px] w-full rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:ring-teal-500/20"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Kartu Baru: Kelola Daftar Siswa (Tersinkron ke Portal Bendahara & Wali) */}
      <section
        data-tour="guru-kelas-students"
        className="overflow-hidden rounded-3xl border border-white/80 bg-white/80 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800/80 dark:bg-slate-900/85 dark:shadow-none"
      >
        <button
          type="button"
          onClick={() => toggleSection('students')}
          aria-expanded={openSections.students}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-teal-50/40 dark:hover:bg-slate-800/50"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300">
              <GraduationCap className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Kelola Daftar Siswa
              </h3>
              <p className="truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {students.length} Siswa Aktif · Tersinkron ke Bendahara &amp; Wali
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4.5 w-4.5 shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-500 ${
              openSections.students ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openSections.students && (
          <div className="space-y-3 border-t border-slate-100 px-4 pb-4 pt-3.5 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Cari siswa atau wali..."
                  aria-label="Cari siswa di manajemen kelas"
                  className="min-h-[40px] w-full rounded-xl border border-slate-200/90 bg-white pl-9 pr-3 text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <button
                type="button"
                onClick={openAddStudentModal}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:opacity-95 active:scale-[0.98] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Tambah Siswa</span>
              </button>
            </div>

            {/* Filter Kelas */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
              {['Semua', ...classOptions].map((cls) => {
                const active = studentClassFilter === cls;
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setStudentClassFilter(cls)}
                    className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                        : 'border border-slate-200/80 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {cls}
                  </button>
                );
              })}
            </div>

            {/* Daftar Siswa */}
            <div className="max-h-80 overflow-y-auto space-y-2 pr-0.5">
              {filteredStudents.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 py-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Belum ada siswa di kelompok kelas ini.
                </p>
              ) : (
                filteredStudents.map((student) => {
                  const canDelete = students.length > 1;
                  const isConfirmingDelete = deleteConfirmId === student.id;
                  return (
                    <div
                      key={student.id}
                      className="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/75 bg-slate-50/75 px-3 py-2.5 dark:border-slate-700/80 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <StudentAvatar student={student} sizeClass="h-10 w-10" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                              {student.fullName}
                            </p>
                            <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                              {student.nickname || student.name}
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {student.className || 'Kel. Bintang Kejora'} &bull; Wali: {student.parentName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteStudent(student.id);
                                setDeleteConfirmId(null);
                              }}
                              className="rounded-lg bg-rose-600 px-2 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(null)}
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditStudentModal(student)}
                              aria-label={`Edit data ${student.fullName}`}
                              title="Edit siswa"
                              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-teal-300"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={!canDelete}
                              onClick={() => setDeleteConfirmId(student.id)}
                              aria-label={`Hapus ${student.fullName}`}
                              title={canDelete ? 'Hapus siswa' : 'Minimal 1 siswa aktif'}
                              className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                                canDelete
                                  ? 'border-slate-200/80 bg-white text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-rose-800 dark:hover:text-rose-400'
                                  : 'border-slate-200/50 bg-slate-100 text-slate-300 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-600'
                              }`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </section>

      {/* Kartu 2: Wali Kelas & Guru Pengajar */}
      <section
        data-tour="guru-kelas-teachers"
        className="overflow-hidden rounded-3xl border border-white/80 bg-white/80 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800/80 dark:bg-slate-900/85 dark:shadow-none"
      >
        <button
          type="button"
          onClick={() => toggleSection('teachers')}
          aria-expanded={openSections.teachers}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-teal-50/40 dark:hover:bg-slate-800/50"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300">
              <Users className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Wali Kelas &amp; Guru Pengajar
              </h3>
              <p className="truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {teachers.length} Guru · Wali: {homeroomSummary}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4.5 w-4.5 shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-500 ${
              openSections.teachers ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openSections.teachers && (
          <div className="space-y-3 border-t border-slate-100 px-4 pb-4 pt-3.5 dark:border-slate-800/80">
            <div className="space-y-2.5">
              {teachers.map((teacher, index) => {
                const canDelete = teachers.length > 1;
                return (
                  <div
                    key={teacher.id}
                    className="flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-700/80 dark:bg-slate-800/60"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={teacher.name}
                        onChange={(e) =>
                          handleTeacherNameChange(teacher.id, e.target.value)
                        }
                        aria-label={`Nama Guru ${index + 1}`}
                        placeholder="Nama lengkap guru"
                        className="min-h-[40px] flex-1 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:ring-teal-500/20"
                      />

                      <button
                        type="button"
                        onClick={() => handleRemoveTeacher(teacher.id)}
                        disabled={!canDelete}
                        title={
                          canDelete
                            ? 'Hapus guru'
                            : 'Minimal harus menyisakan 1 guru'
                        }
                        aria-label={`Hapus ${teacher.name || 'guru'}`}
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                          canDelete
                            ? 'border-slate-200/80 bg-white text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-400'
                            : 'border-slate-200/50 bg-slate-100/70 text-slate-300 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900/30 dark:text-slate-600'
                        }`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="relative flex items-center">
                      <select
                        value={teacher.role}
                        onChange={(e) =>
                          handleTeacherRoleChange(
                            teacher.id,
                            e.target.value as TeacherRole
                          )
                        }
                        aria-label={`Peran ${teacher.name || `Guru ${index + 1}`}`}
                        className="min-h-[38px] w-full cursor-pointer appearance-none rounded-xl border border-slate-200/80 bg-white pl-3 pr-9 text-xs font-semibold text-teal-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-900/90 dark:text-teal-300 dark:focus:border-teal-400 dark:focus:ring-teal-500/20"
                      >
                        {TEACHER_ROLE_OPTIONS.map((roleOpt) => (
                          <option key={roleOpt} value={roleOpt}>
                            {roleOpt}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-slate-400 dark:text-slate-500"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {teachers.length <= 1 && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Minimal harus menyisakan 1 guru aktif di kelas.
              </p>
            )}

            {isAddingTeacher ? (
              <div className="space-y-2.5 rounded-2xl border border-teal-200/90 bg-teal-50/50 p-3 dark:border-teal-800/60 dark:bg-teal-950/30">
                <p className="text-xs font-bold text-teal-900 dark:text-teal-200">
                  Tambah Guru Baru
                </p>
                <input
                  type="text"
                  value={newTeacherName}
                  onChange={(e) => setNewTeacherName(e.target.value)}
                  placeholder="Contoh: Ibu Rina"
                  aria-label="Nama guru baru"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
                <div className="relative flex items-center">
                  <select
                    value={newTeacherRole}
                    onChange={(e) =>
                      setNewTeacherRole(e.target.value as TeacherRole)
                    }
                    aria-label="Peran guru baru"
                    className="min-h-[40px] w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-9 text-xs font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {TEACHER_ROLE_OPTIONS.map((roleOpt) => (
                      <option key={roleOpt} value={roleOpt}>
                        {roleOpt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-slate-400 dark:text-slate-500"
                    aria-hidden="true"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingTeacher(false);
                      setNewTeacherName('');
                    }}
                    className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleAddTeacher}
                    disabled={!newTeacherName.trim()}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700 disabled:opacity-45 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tambahkan</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingTeacher(true)}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-white py-2.5 text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-50/70 dark:border-teal-700/70 dark:bg-slate-800/90 dark:text-teal-300 dark:hover:bg-slate-800"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tambah Guru</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Kartu 3: Konfigurasi Akses Login */}
      <section
        data-tour="guru-kelas-security"
        className="overflow-hidden rounded-3xl border border-white/80 bg-white/80 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800/80 dark:bg-slate-900/85 dark:shadow-none"
      >
        <button
          type="button"
          onClick={() => toggleSection('security')}
          aria-expanded={openSections.security}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-teal-50/40 dark:hover:bg-slate-800/50"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300">
              <Lock className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Konfigurasi Akses Login
              </h3>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {pinLockEnabled ? 'Kunci PIN Mode Guru Aktif' : 'Kunci PIN Nonaktif'}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4.5 w-4.5 shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-500 ${
              openSections.security ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openSections.security && (
          <div className="space-y-3.5 border-t border-slate-100 px-4 pb-4 pt-3.5 dark:border-slate-800/80">
            {/* Toggle Kunci PIN Mode Guru */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3 dark:border-slate-700/80 dark:bg-slate-800/60">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Kunci PIN Mode Guru
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Minta PIN 6 digit saat membuka Mode Guru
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
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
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
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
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
                Digunakan sebagai kontak resmi wali kelas dan persiapan sinkronisasi akun login.
              </p>
            </div>
          </div>
        )}
      </section>

      {validationError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300"
        >
          {validationError}
        </div>
      )}

      {/* 4. Tombol Aksi & Penyimpanan */}
      <button
        type="submit"
        data-tour="guru-kelas-save"
        className="w-full bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 text-white rounded-2xl py-3 font-semibold text-sm shadow-sm shadow-teal-200/50 hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 not-italic dark:shadow-none"
      >
        <Check className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
        <span>Simpan Pengaturan Profil</span>
      </button>

      {/* Portal Modal Tambah / Edit Siswa (Terpisah dari Form Profil agar tidak nested form) */}
      {isStudentModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-crud-modal-title"
            onClick={() => setIsStudentModalOpen(false)}
          >
            <form
              onSubmit={handleSubmitStudentModal}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[92dvh] flex flex-col rounded-3xl border border-white/80 bg-white/95 shadow-2xl backdrop-blur-xl animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 p-5 pb-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <StudentAvatar
                    student={{
                      fullName: studentFullName || 'Siswa Baru',
                      gender: studentGender,
                    }}
                    sizeClass="h-10 w-10"
                  />
                  <div className="min-w-0">
                    <h3
                      id="student-crud-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100 truncate"
                    >
                      {editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Langsung tersinkron ke Guru, Bendahara &amp; Wali
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsStudentModalOpen(false)}
                  aria-label="Tutup form siswa"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 pt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="crud-student-fullname"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Nama Lengkap Siswa
                  </label>
                  <input
                    id="crud-student-fullname"
                    type="text"
                    required
                    value={studentFullName}
                    onChange={(e) => {
                      setStudentFullName(e.target.value);
                      setStudentFormError('');
                    }}
                    placeholder="Contoh: Nadia Azzahra Putri"
                    className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="crud-student-nickname"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Nama Panggilan
                    </label>
                    <input
                      id="crud-student-nickname"
                      type="text"
                      value={studentNickname}
                      onChange={(e) => setStudentNickname(e.target.value)}
                      placeholder="Contoh: Nadia"
                      className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Jenis Kelamin
                    </span>
                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => setStudentGender('L')}
                        className={`min-h-[34px] rounded-xl text-xs font-bold transition-all ${
                          studentGender === 'L'
                            ? 'bg-white text-sky-700 shadow-xs dark:bg-slate-900 dark:text-sky-300'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Laki-laki
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudentGender('P')}
                        className={`min-h-[34px] rounded-xl text-xs font-bold transition-all ${
                          studentGender === 'P'
                            ? 'bg-white text-rose-700 shadow-xs dark:bg-slate-900 dark:text-rose-300'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Perempuan
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="crud-student-class"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Kelompok Kelas
                  </label>
                  <div className="relative">
                    <select
                      id="crud-student-class"
                      value={studentClassName}
                      onChange={(e) => setStudentClassName(e.target.value)}
                      className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="crud-student-parent"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Nama Orang Tua / Wali
                    </label>
                    <input
                      id="crud-student-parent"
                      type="text"
                      required
                      value={studentParentName}
                      onChange={(e) => {
                        setStudentParentName(e.target.value);
                        setStudentFormError('');
                      }}
                      placeholder="Contoh: Bunda Dina"
                      className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="crud-student-phone"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      No. WhatsApp (Opsional)
                    </label>
                    <input
                      id="crud-student-phone"
                      type="tel"
                      value={studentParentPhone}
                      onChange={(e) => setStudentParentPhone(e.target.value)}
                      placeholder="081234567890"
                      className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>

                {studentFormError && (
                  <p
                    role="alert"
                    className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 dark:bg-rose-950/60 dark:text-rose-300"
                  >
                    {studentFormError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 p-5 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsStudentModalOpen(false)}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-2xl bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 px-4 py-2 text-sm font-bold text-white shadow-sm hover:opacity-95"
                >
                  {editingStudent ? 'Simpan Perubahan' : 'Tambahkan Siswa'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </form>
  );
};
