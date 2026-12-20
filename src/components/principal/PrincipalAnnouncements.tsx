import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useJournalData } from '../../context/JournalDataContext';
import {
  AnnouncementCategory,
  AnnouncementTargetScope,
  SchoolAnnouncement,
} from '../../types/journal';
import {
  getAnnouncementTargetBadgeLabel,
  mapScopeToAudience,
  normalizeAnnouncement,
} from '../../utils/announcements';
import { formatDateDDMMYYYY } from '../../utils/dateFormat';
import { safeReadStorageJson, safeWriteStorageJson } from '../../utils/safeStorage';

const PRINCIPAL_ANN_TARGET_KEY = 'jurnal_ceria_principal_ann_target_v1';
const ANNOUNCEMENTS_PER_PAGE = 5;

function toFormTargetValue(item: SchoolAnnouncement): string {
  const norm = normalizeAnnouncement(item);
  if (norm.targetScope === 'class' && norm.targetClass) {
    return `class:${norm.targetClass}`;
  }
  return norm.targetScope || 'all';
}

function parseFormTargetValue(value: string): {
  targetScope: AnnouncementTargetScope;
  targetClass: string;
} {
  if (value.startsWith('class:')) {
    const cls = value.slice(6).trim();
    if (cls) {
      return { targetScope: 'class', targetClass: cls };
    }
  }
  if (value === 'teachers' || value === 'teacher') {
    return { targetScope: 'teachers', targetClass: '' };
  }
  if (value === 'parents' || value === 'parent') {
    return { targetScope: 'parents', targetClass: '' };
  }
  return { targetScope: 'all', targetClass: '' };
}

const CATEGORY_META: Record<
  AnnouncementCategory,
  { label: string; badgeClass: string }
> = {
  kegiatan: {
    label: 'Kegiatan',
    badgeClass:
      'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300',
  },
  libur: {
    label: 'Libur',
    badgeClass:
      'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300',
  },
  administrasi: {
    label: 'Administrasi',
    badgeClass:
      'border-teal-200/80 bg-teal-50 text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300',
  },
  penting: {
    label: 'Penting',
    badgeClass:
      'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300',
  },
  info: {
    label: 'Info',
    badgeClass:
      'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
};

function parseDateToMs(dateStr?: string): number {
  if (!dateStr || typeof dateStr !== 'string') return 0;
  const parts = dateStr.split('/').map(Number);
  if (parts.length !== 3) return 0;
  const [day, month, year] = parts;
  if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) {
    return 0;
  }
  return new Date(year, month - 1, day).getTime();
}

function buildSummary(content: string): string {
  const clean = content.trim().replace(/\s+/g, ' ');
  if (clean.length <= 110) return clean;
  return `${clean.slice(0, 107).trimEnd()}...`;
}

type TargetFilter = 'all' | 'parent' | 'teacher';

export const PrincipalAnnouncements: React.FC = () => {
  const {
    announcements,
    classOptions,
    saveAnnouncement,
    deleteAnnouncement,
  } = useJournalData();

  const safeAnnouncements = useMemo(
    () =>
      (Array.isArray(announcements) ? announcements : []).map(
        normalizeAnnouncement
      ),
    [announcements]
  );

  const [targetFilter, setTargetFilter] = useState<TargetFilter>(() => {
    const stored = safeReadStorageJson(PRINCIPAL_ANN_TARGET_KEY);
    if (stored === 'all' || stored === 'parent' || stored === 'teacher') {
      return stored;
    }
    return 'all';
  });
  const [categoryFilter, setCategoryFilter] = useState<'all' | AnnouncementCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Modal Buat / Edit Pengumuman
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SchoolAnnouncement | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formTargetValue, setFormTargetValue] = useState<string>('all');
  const [formCategory, setFormCategory] = useState<'' | AnnouncementCategory>('');
  const [formContent, setFormContent] = useState('');
  const [formPinned, setFormPinned] = useState(false);
  const [formError, setFormError] = useState('');

  const todayDate = useMemo(() => formatDateDDMMYYYY(new Date()), []);

  const showTempFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  const handleChangeTargetFilter = (nextTarget: TargetFilter) => {
    setTargetFilter(nextTarget);
    setCurrentPage(1);
    safeWriteStorageJson(PRINCIPAL_ANN_TARGET_KEY, nextTarget);
  };

  // 2. Ringkasan Pengumuman (3 Kolom Kompak)
  const stats = useMemo(() => {
    const total = safeAnnouncements.length;
    const importantCount = safeAnnouncements.filter(
      (a) => Boolean(a.isPinned) || a.category === 'penting'
    ).length;
    return {
      activeCount: total,
      importantCount,
      totalCount: total,
    };
  }, [safeAnnouncements]);

  // 3 & 4. Filter & Sorting Pengumuman
  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...safeAnnouncements]
      .filter((item) => {
        if (
          targetFilter === 'parent' &&
          item.targetScope !== 'parents' &&
          item.targetScope !== 'class'
        ) {
          return false;
        }
        if (targetFilter === 'teacher' && item.targetScope !== 'teachers') {
          return false;
        }
        if (categoryFilter !== 'all' && item.category !== categoryFilter) {
          return false;
        }
        if (!q) return true;
        return (
          (item.title || '').toLowerCase().includes(q) ||
          (item.summary || '').toLowerCase().includes(q) ||
          (item.content || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
          return a.isPinned ? -1 : 1;
        }
        return parseDateToMs(b.date) - parseDateToMs(a.date);
      });
  }, [safeAnnouncements, targetFilter, categoryFilter, searchQuery]);

  const totalFiltered = filteredAnnouncements.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / ANNOUNCEMENTS_PER_PAGE));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * ANNOUNCEMENTS_PER_PAGE;
  const endIndex = Math.min(startIndex + ANNOUNCEMENTS_PER_PAGE, totalFiltered);

  const paginatedAnnouncements = useMemo(
    () => filteredAnnouncements.slice(startIndex, endIndex),
    [filteredAnnouncements, startIndex, endIndex]
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setFormTitle('');
    setFormTargetValue('all');
    setFormCategory('');
    setFormContent('');
    setFormPinned(false);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: SchoolAnnouncement) => {
    setEditingItem(item);
    setFormTitle(item.title || '');
    setFormTargetValue(toFormTargetValue(item));
    setFormCategory(item.category || '');
    setFormContent(item.content || item.summary || '');
    setFormPinned(Boolean(item.isPinned));
    setFormError('');
    setIsModalOpen(true);
  };

  const handleTogglePin = (item: SchoolAnnouncement) => {
    const nextPinned = !Boolean(item.isPinned);
    saveAnnouncement({ ...item, isPinned: nextPinned }, false);
    showTempFeedback(
      nextPinned
        ? `Pengumuman "${item.title}" disematkan`
        : `Sematan "${item.title}" dilepas`
    );
  };

  const handleConfirmDelete = (item: SchoolAnnouncement) => {
    deleteAnnouncement(item.id);
    setConfirmDeleteId(null);
    showTempFeedback(`Pengumuman "${item.title}" dihapus`);
  };

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = formTitle.trim();
    const cleanContent = formContent.trim();

    if (!cleanTitle) {
      setFormError('Judul pengumuman wajib diisi.');
      return;
    }
    if (!formCategory) {
      setFormError('Pilih kategori pengumuman terlebih dahulu.');
      return;
    }
    if (!cleanContent) {
      setFormError('Isi pengumuman tidak boleh kosong.');
      return;
    }

    const isNew = editingItem === null;
    const { targetScope, targetClass } = parseFormTargetValue(formTargetValue);
    const payload: SchoolAnnouncement = {
      id: editingItem?.id ?? `ann-${Date.now()}`,
      title: cleanTitle,
      summary: buildSummary(cleanContent),
      content: cleanContent,
      date: editingItem?.date || todayDate,
      eventDate: editingItem?.eventDate,
      category: formCategory,
      targetAudience: mapScopeToAudience(targetScope),
      targetScope,
      targetClass,
      authorRole: editingItem?.authorRole || 'kepsek',
      sender: editingItem?.sender || 'Kepala Sekolah',
      isPinned: formPinned,
    };

    saveAnnouncement(payload, isNew);
    setIsModalOpen(false);
    setCurrentPage(1);
    showTempFeedback(
      isNew
        ? 'Pengumuman baru dipublikasikan & tersinkron'
        : 'Perubahan pengumuman disimpan'
    );
  };

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* 1. Header & Tombol Buat Pengumuman */}
      <section
        aria-label="Header Papan Pengumuman Sekolah"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            Papan Pengumuman Sekolah
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Pantau dan kelola informasi resmi untuk guru serta wali murid
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex w-full min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:opacity-95 active:scale-[0.98] whitespace-nowrap transition-all"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Buat Pengumuman</span>
        </button>

        {feedbackMsg && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedbackMsg}</span>
          </div>
        )}
      </section>

      {/* 2. Ringkasan Pengumuman (3 Kolom Kompak) */}
      <section aria-label="Ringkasan Jumlah Pengumuman" className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3 text-center shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:shadow-none">
          <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
            Aktif
          </p>
          <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            {stats.activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 p-3 text-center shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-amber-800/60 dark:bg-amber-950/45 dark:shadow-none">
          <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-200">
            Penting
          </p>
          <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
            {stats.importantCount}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/90 p-3 text-center shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-sky-800/60 dark:bg-sky-950/45 dark:shadow-none">
          <p className="text-[11px] font-semibold text-sky-800 dark:text-sky-200">
            Total
          </p>
          <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-sky-700 dark:text-sky-300">
            {stats.totalCount}
          </p>
        </div>
      </section>

      {/* 3. Filter Target & Kategori + Pencarian + 4. Daftar Pengumuman */}
      <section
        aria-label="Filter dan Daftar Pengumuman Sekolah"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        {/* Segmented Tab Mini Target Penerima */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100/90 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'parent', label: 'Wali Murid' },
              { id: 'teacher', label: 'Guru' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleChangeTargetFilter(opt.id)}
              className={`min-h-[36px] rounded-xl px-2 py-1 text-xs font-semibold transition-all whitespace-nowrap ${
                targetFilter === opt.id
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Dropdown Kategori & Kotak Pencarian */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="relative">
            <select
              aria-label="Filter Kategori Pengumuman"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value as 'all' | AnnouncementCategory);
                setCurrentPage(1);
              }}
              className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200/90 bg-white px-3.5 pr-9 text-xs sm:text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="all">Semua Kategori</option>
              <option value="kegiatan">Kegiatan</option>
              <option value="libur">Libur</option>
              <option value="administrasi">Administrasi</option>
              <option value="penting">Penting</option>
              <option value="info">Info Umum</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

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
              placeholder="Cari judul pengumuman..."
              aria-label="Cari judul pengumuman"
              className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Daftar Kartu Pengumuman */}
        {totalFiltered === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-7 text-center space-y-1.5 dark:border-slate-700 dark:bg-slate-800/40">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Belum ada pengumuman yang sesuai filter
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ubah filter target/kategori atau ketuk tombol Buat Pengumuman di atas.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2.5">
              {paginatedAnnouncements.map((item) => {
                const catMeta = CATEGORY_META[item.category] ?? CATEGORY_META.info;
                const targetLabel = getAnnouncementTargetBadgeLabel(item, true);
                const isConfirmingDelete = confirmDeleteId === item.id;

                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl border p-3.5 transition-all space-y-2.5 ${
                      item.isPinned
                        ? 'border-amber-200/90 bg-amber-50/40 dark:border-amber-800/60 dark:bg-amber-950/20'
                        : 'border-slate-100 bg-white/95 dark:border-slate-800 dark:bg-slate-800/60'
                    }`}
                  >
                    {/* Badges Baris Atas */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full border border-sky-200/80 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300">
                        {targetLabel}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${catMeta.badgeClass}`}
                      >
                        {catMeta.label}
                      </span>
                      {item.isPinned && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-100/90 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:border-amber-700/70 dark:bg-amber-950/70 dark:text-amber-300">
                          <Pin className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                          <span>Disematkan</span>
                        </span>
                      )}
                    </div>

                    {/* Judul & Ringkasan Isi */}
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">
                        {item.summary || item.content}
                      </p>
                    </div>

                    {/* Metadata Tanggal & Pembuat */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="tabular-nums">
                        {item.date} &bull; {item.sender || 'Kepala Sekolah'}
                      </span>
                    </div>

                    {/* Tombol Aksi Ringkas: Sematkan, Edit, Hapus */}
                    <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-700/60">
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5 w-full justify-between">
                          <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                            Hapus pengumuman ini?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[34px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(item)}
                              className="min-h-[34px] rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              Ya, Hapus
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleTogglePin(item)}
                            className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                              item.isPinned
                                ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                          >
                            {item.isPinned ? (
                              <PinOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            ) : (
                              <Pin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>{item.isPinned ? 'Lepas Semat' : 'Sematkan'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-sky-200 bg-sky-50/80 px-2.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 transition-colors dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
                          >
                            <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/80 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60"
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
              aria-label="Navigasi Halaman Pengumuman"
              className="flex flex-col gap-2.5 pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/50 not-italic"
            >
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center whitespace-nowrap">
                Menampilkan {startIndex + 1}&ndash;{endIndex} dari {totalFiltered} pengumuman &bull; Hal. {safeCurrentPage}/{totalPages}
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

      {/* 5. Modal Buat / Edit Pengumuman */}
      {isModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="principal-announcement-modal-title"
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
                    <Megaphone className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3
                      id="principal-announcement-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      {editingItem ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Otomatis tersinkron ke Portal Guru &amp; Wali Murid
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Tutup modal pengumuman"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Judul Pengumuman */}
              <div>
                <label
                  htmlFor="principal-ann-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Judul Pengumuman
                </label>
                <input
                  id="principal-ann-title"
                  type="text"
                  value={formTitle}
                  onChange={(e) => {
                    setFormTitle(e.target.value);
                    setFormError('');
                  }}
                  placeholder="Misal: Libur Akhir Semester"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {/* Target Penerima & Kategori */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="principal-ann-target"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Target Penerima
                  </label>
                  <div className="relative">
                    <select
                      id="principal-ann-target"
                      value={formTargetValue}
                      onChange={(e) => {
                        setFormTargetValue(e.target.value);
                        setFormError('');
                      }}
                      className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="all">Semua (Guru &amp; Wali)</option>
                      <option value="teachers">Guru</option>
                      <option value="parents">Wali Murid</option>
                      <optgroup label="Khusus Kelompok Kelas">
                        {classOptions.map((cls) => (
                          <option key={cls} value={`class:${cls}`}>
                            {cls}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="principal-ann-category"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Kategori
                  </label>
                  <div className="relative">
                    <select
                      id="principal-ann-category"
                      value={formCategory}
                      onChange={(e) => {
                        setFormCategory(e.target.value as '' | AnnouncementCategory);
                        setFormError('');
                      }}
                      className={`min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 ${
                        formCategory === ''
                          ? 'text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <option value="">Pilih Kategori</option>
                      <option value="kegiatan" className="text-slate-800 dark:text-slate-100">
                        Kegiatan
                      </option>
                      <option value="libur" className="text-slate-800 dark:text-slate-100">
                        Libur
                      </option>
                      <option value="administrasi" className="text-slate-800 dark:text-slate-100">
                        Administrasi
                      </option>
                      <option value="penting" className="text-slate-800 dark:text-slate-100">
                        Penting
                      </option>
                      <option value="info" className="text-slate-800 dark:text-slate-100">
                        Info Umum
                      </option>
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>

              {/* Isi Pengumuman */}
              <div>
                <label
                  htmlFor="principal-ann-content"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Isi Pengumuman
                </label>
                <textarea
                  id="principal-ann-content"
                  rows={4}
                  value={formContent}
                  onChange={(e) => {
                    setFormContent(e.target.value);
                    setFormError('');
                  }}
                  placeholder="Tulis rincian informasi pengumuman untuk guru atau wali murid..."
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {/* Toggle Sematkan sebagai Penting */}
              <button
                type="button"
                role="switch"
                aria-checked={formPinned}
                onClick={() => setFormPinned((prev) => !prev)}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                  formPinned
                    ? 'border-amber-300 bg-amber-50/90 dark:border-amber-700/70 dark:bg-amber-950/45'
                    : 'border-slate-200 bg-slate-50/80 dark:border-slate-700 dark:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Pin
                    className={`h-4 w-4 shrink-0 ${
                      formPinned
                        ? 'text-amber-600 dark:text-amber-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Sematkan sebagai Penting
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Tampilkan pengumuman di posisi paling atas papan info
                    </p>
                  </div>
                </div>
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    formPinned
                      ? 'bg-amber-500 dark:bg-amber-400'
                      : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      formPinned ? 'translate-x-4' : 'translate-x-0.5'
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
                  {editingItem ? 'Simpan Perubahan' : 'Publikasikan'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
};
