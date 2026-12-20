import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Phone,
  Plus,
  Power,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useJournalData } from '../../context/JournalDataContext';
import { CLASS_GROUP_OPTIONS } from '../../data/students';
import { ManagedUserAccount, ManagedUserRole } from '../../types/journal';
import { computeInitials, safeReadStorageJson, safeWriteStorageJson } from '../../utils/safeStorage';

const ADMIN_USERS_ROLE_FILTER_KEY = 'jurnal_ceria_admin_users_role_filter_v1';
const USERS_PER_PAGE = 5;

type RoleFilterOption = 'Semua' | ManagedUserRole;

const ROLE_FILTER_TABS: RoleFilterOption[] = [
  'Semua',
  'Guru',
  'Bendahara',
  'Kepala Sekolah',
  'Wali Murid',
];

const ROLE_OPTIONS: ManagedUserRole[] = [
  'Guru',
  'Bendahara',
  'Kepala Sekolah',
  'Wali Murid',
];

const ROLE_META: Record<
  ManagedUserRole,
  {
    avatarClass: string;
    badgeClass: string;
  }
> = {
  Guru: {
    avatarClass:
      'bg-sky-100 text-sky-700 border-sky-200/80 dark:bg-sky-900/60 dark:text-sky-300 dark:border-sky-800/60',
    badgeClass:
      'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300',
  },
  Bendahara: {
    avatarClass:
      'bg-teal-100 text-teal-700 border-teal-200/80 dark:bg-teal-900/60 dark:text-teal-300 dark:border-teal-800/60',
    badgeClass:
      'border-teal-200/80 bg-teal-50 text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300',
  },
  'Kepala Sekolah': {
    avatarClass:
      'bg-amber-100 text-amber-700 border-amber-200/80 dark:bg-amber-900/60 dark:text-amber-300 dark:border-amber-800/60',
    badgeClass:
      'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300',
  },
  'Wali Murid': {
    avatarClass:
      'bg-emerald-100 text-emerald-700 border-emerald-200/80 dark:bg-emerald-900/60 dark:text-emerald-300 dark:border-emerald-800/60',
    badgeClass:
      'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
};

function buildRelationNote(
  role: ManagedUserRole,
  className: string,
  previousNote?: string
): string {
  if (role === 'Guru') {
    return `Pengampu ${className}`;
  }
  if (role === 'Wali Murid') {
    if (previousNote && previousNote.startsWith('Wali dari ')) {
      const childPart = previousNote.split('•')[0]?.trim();
      if (childPart) {
        return `${childPart} • ${className}`;
      }
    }
    return `Wali Murid • ${className}`;
  }
  if (role === 'Bendahara') {
    return 'Bendahara & Administrasi SPP';
  }
  return 'Pimpinan Lembaga PAUD';
}

export const AdminUsers: React.FC = () => {
  const {
    managedUsers,
    classOptions,
    saveManagedUser,
    toggleManagedUserStatus,
    deleteManagedUser,
  } = useJournalData();

  const safeUsers = useMemo(
    () => (Array.isArray(managedUsers) ? managedUsers : []),
    [managedUsers]
  );

  const mergedClassOptions = useMemo(() => {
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

  const [roleFilter, setRoleFilter] = useState<RoleFilterOption>(() => {
    const stored = safeReadStorageJson(ADMIN_USERS_ROLE_FILTER_KEY);
    if (
      typeof stored === 'string' &&
      ROLE_FILTER_TABS.includes(stored as RoleFilterOption)
    ) {
      return stored as RoleFilterOption;
    }
    return 'Semua';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Modal Tambah / Edit Pengguna
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUserAccount | null>(null);
  const [formFullName, setFormFullName] = useState('');
  const [formRole, setFormRole] = useState<'' | ManagedUserRole>('');
  const [formWhatsapp, setFormWhatsapp] = useState('');
  const [formClassName, setFormClassName] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formError, setFormError] = useState('');

  const showTempFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  const handleSelectRoleFilter = (nextRole: RoleFilterOption) => {
    setRoleFilter(nextRole);
    setCurrentPage(1);
    safeWriteStorageJson(ADMIN_USERS_ROLE_FILTER_KEY, nextRole);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  // Ringkasan Akun (Grid 2x2)
  const summaryStats = useMemo(() => {
    let staffCount = 0;
    let parentCount = 0;
    let activeCount = 0;

    for (const user of safeUsers) {
      if (user.role === 'Wali Murid') {
        parentCount += 1;
      } else {
        staffCount += 1;
      }
      if (user.isActive) {
        activeCount += 1;
      }
    }

    return {
      staffCount,
      parentCount,
      activeCount,
      totalCount: safeUsers.length,
    };
  }, [safeUsers]);

  // Filter & Pencarian
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return safeUsers.filter((user) => {
      if (roleFilter !== 'Semua' && user.role !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (user.fullName || '').toLowerCase().includes(q) ||
        (user.whatsappNumber || '').toLowerCase().includes(q) ||
        (user.role || '').toLowerCase().includes(q) ||
        (user.className || '').toLowerCase().includes(q) ||
        (user.relationNote || '').toLowerCase().includes(q)
      );
    });
  }, [safeUsers, roleFilter, searchQuery]);

  const totalFiltered = filteredUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / USERS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * USERS_PER_PAGE;
  const endIndex = Math.min(startIndex + USERS_PER_PAGE, totalFiltered);

  const paginatedUsers = useMemo(
    () => filteredUsers.slice(startIndex, endIndex),
    [filteredUsers, startIndex, endIndex]
  );

  const requiresClassSelection =
    formRole === 'Guru' || formRole === 'Wali Murid';

  const openCreateModal = () => {
    setEditingUser(null);
    setFormFullName('');
    setFormRole('');
    setFormWhatsapp('');
    setFormClassName('');
    setFormIsActive(true);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (user: ManagedUserAccount) => {
    setEditingUser(user);
    setFormFullName(user.fullName || '');
    setFormRole(user.role || '');
    setFormWhatsapp(user.whatsappNumber || '');
    setFormClassName(user.className || '');
    setFormIsActive(Boolean(user.isActive));
    setFormError('');
    setIsModalOpen(true);
  };

  const handleToggleStatus = (user: ManagedUserAccount) => {
    toggleManagedUserStatus(user.id);
    showTempFeedback(
      user.isActive
        ? `Akun ${user.fullName} dinonaktifkan`
        : `Akun ${user.fullName} diaktifkan`
    );
  };

  const handleConfirmDelete = (user: ManagedUserAccount) => {
    deleteManagedUser(user.id);
    setConfirmDeleteId(null);
    showTempFeedback(`Akun ${user.fullName} berhasil dihapus`);
  };

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formFullName.trim();
    const cleanWhatsapp = formWhatsapp.trim();

    if (!cleanName) {
      setFormError('Nama lengkap wajib diisi.');
      return;
    }
    if (!formRole) {
      setFormError('Silakan pilih peran akun terlebih dahulu.');
      return;
    }
    if (!cleanWhatsapp) {
      setFormError('Nomor WhatsApp wajib diisi.');
      return;
    }
    if (requiresClassSelection && !formClassName) {
      setFormError('Silakan pilih kelompok kelas terkait.');
      return;
    }

    const isNew = editingUser === null;
    const resolvedClass = requiresClassSelection ? formClassName : undefined;
    const resolvedNote = buildRelationNote(
      formRole,
      formClassName,
      editingUser?.relationNote
    );

    const payload: ManagedUserAccount = {
      id: editingUser?.id ?? `usr-${Date.now()}`,
      fullName: cleanName,
      role: formRole,
      whatsappNumber: cleanWhatsapp,
      className: resolvedClass,
      relationNote: resolvedNote,
      isActive: formIsActive,
      createdAt: editingUser?.createdAt ?? new Date().toISOString(),
    };

    saveManagedUser(payload, isNew);
    setIsModalOpen(false);
    setCurrentPage(1);
    showTempFeedback(
      isNew
        ? `Akun "${cleanName}" berhasil ditambahkan`
        : `Data akun "${cleanName}" diperbarui`
    );
  };

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* 1. Header & Tombol Tambah Akun */}
      <section
        aria-label="Header Manajemen Pengguna"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
              Manajemen Pengguna &amp; Peran
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Kelola akses akun Guru, Bendahara, Kepala Sekolah, dan Wali Murid
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
            <Users className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 active:scale-[0.99]"
        >
          <Plus className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <span>Tambah Pengguna</span>
        </button>

        {feedbackMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedbackMsg}</span>
          </div>
        )}
      </section>

      {/* 2. Ringkasan Akun (Grid 2x2) */}
      <section
        aria-label="Ringkasan Akun Pengguna"
        className="grid grid-cols-2 gap-3"
      >
        {/* Guru & Staf (Sky) */}
        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-sky-800/60 dark:bg-sky-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-800 dark:text-sky-200">
              Guru &amp; Staf
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-900/60 dark:text-sky-300">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryStats.staffCount} Akun
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-sky-700/90 dark:text-sky-300/85 truncate">
            Guru, Bendahara &amp; Kepsek
          </p>
        </div>

        {/* Wali Murid (Emerald) */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              Wali Murid
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryStats.parentCount} Akun
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-700/90 dark:text-emerald-300/85 truncate">
            Orang tua / wali terdaftar
          </p>
        </div>

        {/* Akun Aktif (Teal/Mint) */}
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-teal-800/60 dark:bg-teal-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
              Akun Aktif
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-900/60 dark:text-teal-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryStats.activeCount} Aktif
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-teal-700/90 dark:text-teal-300/85 truncate">
            Dapat mengakses portal
          </p>
        </div>

        {/* Total Akun (Amber) */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-amber-800/60 dark:bg-amber-950/45 dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-200">
              Total Akun
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-300">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
            {summaryStats.totalCount} Akun
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-amber-700/90 dark:text-amber-300/85 truncate">
            Seluruh peran terdaftar
          </p>
        </div>
      </section>

      {/* 3. Filter Peran & Pencarian */}
      <section
        aria-label="Filter Peran dan Pencarian Pengguna"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div
          role="tablist"
          aria-label="Filter Peran Akun"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
        >
          {ROLE_FILTER_TABS.map((tab) => {
            const isActive = roleFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectRoleFilter(tab)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white shadow-xs'
                    : 'border border-slate-200/80 bg-white/90 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari nama, nomor WA, atau peran..."
            aria-label="Cari pengguna"
            className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white pl-10 pr-4 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      </section>

      {/* 4. Daftar Akun Pengguna + Paginasi Bersih */}
      <section
        aria-label="Daftar Akun Pengguna"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            Daftar Akun Pengguna
          </h3>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {totalFiltered} akun
          </span>
        </div>

        {paginatedUsers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-800/40">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Tidak ada akun yang cocok
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ubah filter peran, kata kunci pencarian, atau tambahkan pengguna baru.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2.5">
              {paginatedUsers.map((user) => {
                const roleMeta = ROLE_META[user.role] ?? ROLE_META.Guru;
                const initials = computeInitials(user.fullName);
                const isConfirmingDelete = confirmDeleteId === user.id;

                return (
                  <article
                    key={user.id}
                    className="rounded-2xl border border-slate-100 bg-white/95 p-3.5 space-y-2.5 transition-colors dark:border-slate-800 dark:bg-slate-800/70"
                  >
                    {/* Baris Atas: Avatar, Nama, Peran, Status */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${roleMeta.avatarClass}`}
                        >
                          {initials}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug break-words">
                            {user.fullName}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${roleMeta.badgeClass}`}
                            >
                              {user.role}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                                user.isActive
                                  ? 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {user.isActive ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Baris Tengah: Info Kontak & Keterangan Kelas/Anak */}
                    <div className="space-y-1 rounded-xl bg-slate-50/85 px-3 py-2 text-xs text-slate-600 dark:bg-slate-900/50 dark:text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Phone
                          className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400"
                          aria-hidden="true"
                        />
                        <span className="font-semibold tabular-nums">
                          {user.whatsappNumber || '-'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {user.relationNote ||
                          (user.className
                            ? `Kelompok ${user.className}`
                            : 'Akses Sistem Jurnal Ceria')}
                      </p>
                    </div>

                    {/* Baris Bawah: Aksi Ringkas */}
                    <div className="flex flex-wrap items-center justify-end gap-1.5 pt-0.5">
                      {isConfirmingDelete ? (
                        <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-2.5 py-1.5 dark:border-rose-800/60 dark:bg-rose-950/50">
                          <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                            Hapus akun ini?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[32px] rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(user)}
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
                            onClick={() => openEditModal(user)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-sky-200 bg-sky-50/80 px-2.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60 whitespace-nowrap"
                          >
                            <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleStatus(user)}
                            className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                              user.isActive
                                ? 'border-amber-200 bg-amber-50/80 text-amber-700 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60'
                                : 'border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{user.isActive ? 'Nonaktifkan' : 'Aktifkan'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(user.id)}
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
              aria-label="Navigasi Halaman Akun Pengguna"
              className="flex flex-col gap-2.5 pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/50 not-italic"
            >
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center whitespace-nowrap tabular-nums">
                Menampilkan {startIndex + 1}&ndash;{endIndex} dari {totalFiltered} akun &bull; Hal. {safeCurrentPage}/{totalPages}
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

      {/* 5. Modal Tambah / Edit Pengguna */}
      {isModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-user-modal-title"
            onClick={() => setIsModalOpen(false)}
          >
            <form
              onSubmit={handleSubmitModal}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl space-y-4 animate-sheet-up dark:border-slate-700/80 dark:bg-slate-900/95 not-italic"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300">
                    <UserPlus className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3
                      id="admin-user-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      {editingUser ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Lengkapi data akun untuk akses portal Jurnal Ceria
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Tutup modal pengguna"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Nama Lengkap */}
              <div>
                <label
                  htmlFor="admin-user-fullname"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nama Lengkap
                </label>
                <input
                  id="admin-user-fullname"
                  type="text"
                  value={formFullName}
                  onChange={(e) => {
                    setFormFullName(e.target.value);
                    setFormError('');
                  }}
                  placeholder="Masukkan nama lengkap"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {/* Peran Akun */}
              <div>
                <label
                  htmlFor="admin-user-role"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Peran Akun
                </label>
                <div className="relative">
                  <select
                    id="admin-user-role"
                    value={formRole}
                    onChange={(e) => {
                      const nextRole = e.target.value as '' | ManagedUserRole;
                      setFormRole(nextRole);
                      if (nextRole !== 'Guru' && nextRole !== 'Wali Murid') {
                        setFormClassName('');
                      }
                      setFormError('');
                    }}
                    className={`min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 ${
                      formRole === ''
                        ? 'text-slate-400 dark:text-slate-500'
                        : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <option value="">Pilih Peran</option>
                    {ROLE_OPTIONS.map((roleOpt) => (
                      <option
                        key={roleOpt}
                        value={roleOpt}
                        className="text-slate-800 dark:text-slate-100"
                      >
                        {roleOpt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* No. WhatsApp */}
              <div>
                <label
                  htmlFor="admin-user-whatsapp"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  No. WhatsApp
                </label>
                <input
                  id="admin-user-whatsapp"
                  type="tel"
                  inputMode="tel"
                  value={formWhatsapp}
                  onChange={(e) => {
                    setFormWhatsapp(e.target.value);
                    setFormError('');
                  }}
                  placeholder="0812xxxxxxxx"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {/* Kelas Terkait (tampil jika peran adalah Guru atau Wali Murid) */}
              {requiresClassSelection && (
                <div>
                  <label
                    htmlFor="admin-user-class"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Kelas Terkait
                  </label>
                  <div className="relative">
                    <select
                      id="admin-user-class"
                      value={formClassName}
                      onChange={(e) => {
                        setFormClassName(e.target.value);
                        setFormError('');
                      }}
                      className={`min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 ${
                        formClassName === ''
                          ? 'text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <option value="">Pilih Kelompok Kelas</option>
                      {mergedClassOptions.map((clsOpt) => (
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
              )}

              {/* Toggle Status Akun Aktif */}
              <button
                type="button"
                role="switch"
                aria-checked={formIsActive}
                onClick={() => setFormIsActive((prev) => !prev)}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                  formIsActive
                    ? 'border-emerald-300 bg-emerald-50/90 dark:border-emerald-700/70 dark:bg-emerald-950/45'
                    : 'border-slate-200 bg-slate-50/80 dark:border-slate-700 dark:bg-slate-800/60'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Status Akun Aktif
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {formIsActive
                      ? 'Pengguna diizinkan masuk dan menggunakan aplikasi'
                      : 'Akses pengguna ditangguhkan sementara'}
                  </p>
                </div>
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    formIsActive
                      ? 'bg-emerald-500 dark:bg-emerald-400'
                      : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      formIsActive ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </span>
              </button>

              {formError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.99]"
                >
                  Simpan Pengguna
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
};
