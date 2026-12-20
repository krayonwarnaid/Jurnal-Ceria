import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ChevronDown,
  Lock,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useJournalData } from '../context/JournalDataContext';
import {
  AnnouncementCategory,
  SchoolAnnouncement,
} from '../types/journal';
import {
  canTeacherModifyAnnouncement,
  filterAnnouncementsForTeacher,
  getAnnouncementTargetBadgeLabel,
  normalizeAnnouncement,
} from '../utils/announcements';
import { formatDateDDMMYYYY } from '../utils/dateFormat';

interface TeacherAnnouncementsProps {
  teacherName: string;
  onNotice?: (message: string) => void;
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

type TeacherScopeFilter = 'all' | 'class' | 'school';

export const TeacherAnnouncements: React.FC<TeacherAnnouncementsProps> = ({
  teacherName,
  onNotice,
}) => {
  const {
    announcements,
    activeTeacherClass,
    saveAnnouncement,
    deleteAnnouncement,
  } = useJournalData();

  const [scopeFilter, setScopeFilter] = useState<TeacherScopeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Modal Buat / Edit Pengumuman (Terkunci ke kelas aktif guru)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SchoolAnnouncement | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<AnnouncementCategory>('kegiatan');
  const [formContent, setFormContent] = useState('');
  const [formPinned, setFormPinned] = useState(false);
  const [formError, setFormError] = useState('');

  const todayDate = useMemo(() => formatDateDDMMYYYY(new Date()), []);

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    onNotice?.(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  // Filter utama sesuai aturan Portal Guru:
  // 1. Pengumuman khusus kelas yang diwakili guru (targetClass === activeTeacherClass)
  // 2. Pengumuman universal / khusus guru dari Kepala Sekolah / Admin
  const teacherVisibleAnnouncements = useMemo(() => {
    return filterAnnouncementsForTeacher(announcements, activeTeacherClass).map(
      normalizeAnnouncement
    );
  }, [announcements, activeTeacherClass]);

  const stats = useMemo(() => {
    let classCount = 0;
    let schoolCount = 0;
    let importantCount = 0;
    for (const item of teacherVisibleAnnouncements) {
      if (item.targetScope === 'class') classCount += 1;
      else schoolCount += 1;
      if (item.isPinned || item.category === 'penting') importantCount += 1;
    }
    return { classCount, schoolCount, importantCount };
  }, [teacherVisibleAnnouncements]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...teacherVisibleAnnouncements]
      .filter((item) => {
        if (scopeFilter === 'class' && item.targetScope !== 'class') return false;
        if (scopeFilter === 'school' && item.targetScope === 'class') return false;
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
  }, [teacherVisibleAnnouncements, scopeFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormTitle('');
    setFormCategory('kegiatan');
    setFormContent('');
    setFormPinned(false);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: SchoolAnnouncement) => {
    if (!canTeacherModifyAnnouncement(item, activeTeacherClass)) return;
    setEditingItem(item);
    setFormTitle(item.title || '');
    setFormCategory(item.category || 'kegiatan');
    setFormContent(item.content || item.summary || '');
    setFormPinned(Boolean(item.isPinned));
    setFormError('');
    setIsModalOpen(true);
  };

  const handleConfirmDelete = (item: SchoolAnnouncement) => {
    if (!canTeacherModifyAnnouncement(item, activeTeacherClass)) return;
    deleteAnnouncement(item.id);
    setConfirmDeleteId(null);
    showFeedback(`Pengumuman "${item.title}" dihapus`);
  };

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = formTitle.trim();
    const cleanContent = formContent.trim();

    if (!cleanTitle) {
      setFormError('Judul pengumuman wajib diisi.');
      return;
    }
    if (!cleanContent) {
      setFormError('Isi pengumuman tidak boleh kosong.');
      return;
    }

    const isNew = editingItem === null;
    if (
      !isNew &&
      editingItem &&
      !canTeacherModifyAnnouncement(editingItem, activeTeacherClass)
    ) {
      setFormError('Anda tidak memiliki izin mengubah pengumuman ini.');
      return;
    }

    const payload: SchoolAnnouncement = {
      id: editingItem?.id ?? `ann-${Date.now()}`,
      title: cleanTitle,
      summary: buildSummary(cleanContent),
      content: cleanContent,
      date: editingItem?.date || todayDate,
      eventDate: editingItem?.eventDate,
      category: formCategory,
      // Terkunci otomatis ke kelas aktif guru
      targetScope: 'class',
      targetClass: activeTeacherClass,
      targetAudience: 'parent',
      authorRole: 'guru',
      sender:
        editingItem?.sender ||
        (teacherName
          ? `${teacherName} • Wali ${activeTeacherClass}`
          : `Wali Kelas ${activeTeacherClass}`),
      isPinned: formPinned || formCategory === 'penting',
    };

    saveAnnouncement(payload, isNew);
    setIsModalOpen(false);
    showFeedback(
      isNew
        ? `Pengumuman dikirim ke Wali Murid ${activeTeacherClass}`
        : 'Perubahan pengumuman kelas disimpan'
    );
  };

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* 1. Header & Tombol Buat Pengumuman */}
      <section
        aria-label="Header Pengumuman Kelas"
        className="rounded-3xl border border-white/80 bg-gradient-to-br from-sky-500/10 via-purple-400/10 to-rose-500/10 p-4 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] space-y-3 dark:border-slate-800/80 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45 dark:shadow-none"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-100/85 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300">
            <Megaphone className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight dark:text-slate-100">
                Pengumuman Kelas
              </h2>
              <span className="rounded-full border border-purple-200/80 bg-white/85 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:border-purple-700/60 dark:bg-slate-800/90 dark:text-purple-200">
                {activeTeacherClass}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Informasi resmi sekolah dan pengumuman khusus wali murid kelas Anda
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-purple-200/45 transition hover:opacity-95 active:scale-[0.99] dark:shadow-none"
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

      {/* 2. Ringkasan 3 Kartu Pastel */}
      <section aria-label="Ringkasan Pengumuman" className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-teal-200/80 bg-teal-50/90 p-3 text-center shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-teal-800/60 dark:bg-teal-950/45 dark:shadow-none">
          <p className="text-[11px] font-semibold text-teal-800 dark:text-teal-200">
            Kelas Saya
          </p>
          <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-teal-700 dark:text-teal-300">
            {stats.classCount}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-sky-50/90 p-3 text-center shadow-[0_4px_16px_rgba(15,23,42,0.03)] dark:border-sky-800/60 dark:bg-sky-950/45 dark:shadow-none">
          <p className="text-[11px] font-semibold text-sky-800 dark:text-sky-200">
            Dari Sekolah
          </p>
          <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-sky-700 dark:text-sky-300">
            {stats.schoolCount}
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
      </section>

      {/* 3. Filter & Daftar Pengumuman */}
      <section
        aria-label="Daftar Pengumuman Guru"
        className="rounded-3xl border border-white/80 bg-white/85 p-4 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-slate-700/75 dark:bg-slate-900/85 dark:shadow-none"
      >
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100/90 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'class', label: 'Kelas Saya' },
              { id: 'school', label: 'Info Sekolah' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setScopeFilter(opt.id)}
              className={`min-h-[36px] rounded-xl px-2 py-1 text-xs font-semibold transition-all whitespace-nowrap ${
                scopeFilter === opt.id
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-purple-200'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul atau isi pengumuman..."
            aria-label="Cari pengumuman"
            className="min-h-[42px] w-full rounded-2xl border border-slate-200/90 bg-white pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        {filteredList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center space-y-1.5 dark:border-slate-700 dark:bg-slate-800/40">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Belum ada pengumuman yang ditampilkan
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ketuk tombol Buat Pengumuman untuk mengirim info khusus ke wali murid {activeTeacherClass}.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredList.map((item) => {
              const catMeta = CATEGORY_META[item.category] ?? CATEGORY_META.info;
              const canModify = canTeacherModifyAnnouncement(item, activeTeacherClass);
              const isConfirmingDelete = confirmDeleteId === item.id;
              const targetLabel = getAnnouncementTargetBadgeLabel(item, true);

              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-3.5 transition-all space-y-2.5 ${
                    item.isPinned
                      ? 'border-amber-200/90 bg-amber-50/40 dark:border-amber-800/60 dark:bg-amber-950/20'
                      : 'border-slate-100 bg-white/95 dark:border-slate-800 dark:bg-slate-800/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        item.targetScope === 'class'
                          ? 'border-teal-200/80 bg-teal-50 text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300'
                          : 'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300'
                      }`}
                    >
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
                        <span>Penting</span>
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
                      {item.content || item.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-700/60">
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                      {item.date} &bull; {item.sender}
                    </span>

                    {canModify ? (
                      isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[32px] rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(item)}
                            className="min-h-[32px] rounded-xl bg-rose-600 px-2.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                          >
                            Ya, Hapus
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-sky-200 bg-sky-50/80 px-2.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 transition-colors dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
                          >
                            <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/80 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition-colors dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60"
                          >
                            <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400">
                        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Info Sekolah</span>
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Buat / Edit Pengumuman (Terkunci ke Kelas Aktif Guru — Tanpa Dropdown Target) */}
      {isModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="teacher-announcement-modal-title"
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
                      id="teacher-announcement-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight"
                    >
                      {editingItem ? 'Edit Pengumuman Kelas' : 'Buat Pengumuman Kelas'}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Terkunci otomatis pada kelas yang Anda wakili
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

              {/* Badge Informasi Target Terkunci */}
              <div className="flex items-center gap-2 rounded-2xl border border-teal-200/85 bg-teal-50/85 px-3.5 py-2.5 text-xs font-semibold text-teal-800 dark:border-teal-800/70 dark:bg-teal-950/50 dark:text-teal-200">
                <Users className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" aria-hidden="true" />
                <span>Terkirim khusus ke: Wali Murid {activeTeacherClass}</span>
              </div>

              {/* Judul Pengumuman */}
              <div>
                <label
                  htmlFor="teacher-ann-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Judul Pengumuman
                </label>
                <input
                  id="teacher-ann-title"
                  type="text"
                  value={formTitle}
                  onChange={(e) => {
                    setFormTitle(e.target.value);
                    setFormError('');
                  }}
                  placeholder="Misal: Membawa Perlengkapan Prakarya"
                  className="min-h-[42px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {/* Kategori */}
              <div>
                <label
                  htmlFor="teacher-ann-category"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Kategori
                </label>
                <div className="relative">
                  <select
                    id="teacher-ann-category"
                    value={formCategory}
                    onChange={(e) =>
                      setFormCategory(e.target.value as AnnouncementCategory)
                    }
                    className="min-h-[42px] w-full appearance-none rounded-2xl border border-slate-200 bg-white px-3.5 pr-9 text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="kegiatan">Kegiatan</option>
                    <option value="penting">Penting</option>
                    <option value="libur">Libur</option>
                    <option value="administrasi">Administrasi</option>
                    <option value="info">Info Umum</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Isi Pengumuman */}
              <div>
                <label
                  htmlFor="teacher-ann-content"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Isi Pengumuman
                </label>
                <textarea
                  id="teacher-ann-content"
                  rows={4}
                  value={formContent}
                  onChange={(e) => {
                    setFormContent(e.target.value);
                    setFormError('');
                  }}
                  placeholder={`Tuliskan informasi untuk wali murid ${activeTeacherClass}...`}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              {/* Toggle Sematkan */}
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
                      Tampil di posisi atas papan info wali murid kelas ini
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
                <p
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300"
                >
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
