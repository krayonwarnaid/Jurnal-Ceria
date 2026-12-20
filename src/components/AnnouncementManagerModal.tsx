import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Megaphone, Pencil, Trash2, Users, X } from 'lucide-react';
import { AnnouncementCategory, SchoolAnnouncement } from '../types/journal';
import {
  canTeacherModifyAnnouncement,
  filterAnnouncementsForTeacher,
  getAnnouncementTargetBadgeLabel,
} from '../utils/announcements';

interface AnnouncementManagerModalProps {
  isOpen: boolean;
  className: string;
  teacherName: string;
  todayDate: string;
  announcements: SchoolAnnouncement[];
  isTourActive?: boolean;
  activeTourStepId?: string | null;
  tourResetCount?: number;
  onClose: () => void;
  onSave: (announcement: SchoolAnnouncement, isNew: boolean) => void;
  onDelete: (id: string) => void;
}

const CATEGORY_OPTIONS: {
  value: AnnouncementCategory;
  label: string;
  activeClass: string;
  badgeClass: string;
}[] = [
  {
    value: 'penting',
    label: 'Penting',
    activeClass:
      'border-rose-500 bg-rose-500 text-white shadow-xs dark:border-rose-400 dark:bg-rose-500',
    badgeClass:
      'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/20 dark:text-rose-300',
  },
  {
    value: 'kegiatan',
    label: 'Kegiatan',
    activeClass:
      'border-sky-500 bg-sky-500 text-white shadow-xs dark:border-sky-400 dark:bg-sky-500',
    badgeClass:
      'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/20 dark:text-sky-300',
  },
  {
    value: 'libur',
    label: 'Libur',
    activeClass:
      'border-amber-500 bg-amber-500 text-white shadow-xs dark:border-amber-400 dark:bg-amber-500',
    badgeClass:
      'border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300',
  },
  {
    value: 'info',
    label: 'Umum',
    activeClass:
      'border-emerald-500 bg-emerald-500 text-white shadow-xs dark:border-emerald-400 dark:bg-emerald-500',
    badgeClass:
      'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
];

function getCategoryMeta(category: AnnouncementCategory) {
  return (
    CATEGORY_OPTIONS.find((opt) => opt.value === category) ?? CATEGORY_OPTIONS[3]
  );
}

function buildSummary(content: string): string {
  const clean = content.trim().replace(/\s+/g, ' ');
  if (clean.length <= 100) return clean;
  return `${clean.slice(0, 97).trimEnd()}...`;
}

export const AnnouncementManagerModal: React.FC<AnnouncementManagerModalProps> = ({
  isOpen,
  className,
  teacherName,
  todayDate,
  announcements,
  isTourActive = false,
  activeTourStepId = null,
  tourResetCount = 0,
  onClose,
  onSave,
  onDelete,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('penting');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState('');

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);
  const listSectionRef = useRef<HTMLDivElement | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('penting');
    setContent('');
    setFormError('');
  };

  useEffect(() => {
    if (tourResetCount > 0) {
      resetForm();
    }
  }, [tourResetCount]);

  useEffect(() => {
    if (!isOpen) {
      resetForm();
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (isTourActive) return;
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isTourActive, onClose]);

  useEffect(() => {
    if (!isOpen || !isTourActive || !activeTourStepId) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const timer = window.setTimeout(() => {
      if (activeTourStepId === 'guru-pengumuman-form') {
        container.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (activeTourStepId === 'guru-pengumuman-submit') {
        submitBtnRef.current?.scrollIntoView({
          block: 'center',
          behavior: 'smooth',
        });
      } else if (activeTourStepId === 'guru-pengumuman-list') {
        const listEl = listSectionRef.current;
        if (listEl) {
          const targetTop = Math.max(0, listEl.offsetTop - 12);
          container.scrollTo({ top: targetTop, behavior: 'smooth' });
        } else {
          container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
        }
      }
    }, 60);

    return () => window.clearTimeout(timer);
  }, [isOpen, isTourActive, activeTourStepId]);

  if (!isOpen) return null;

  const isEditing = editingId !== null;

  const visibleAnnouncements = filterAnnouncementsForTeacher(
    announcements,
    className
  );

  const handleStartEdit = (item: SchoolAnnouncement) => {
    if (!canTeacherModifyAnnouncement(item, className)) return;
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setContent(item.content || item.summary);
    setFormError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle) {
      setFormError('Judul pengumuman tidak boleh kosong.');
      return;
    }
    if (!trimmedContent) {
      setFormError('Isi pesan pengumuman tidak boleh kosong.');
      return;
    }

    const existing = editingId
      ? announcements.find((a) => a.id === editingId)
      : undefined;

    if (existing && !canTeacherModifyAnnouncement(existing, className)) {
      setFormError('Anda tidak memiliki izin mengubah pengumuman ini.');
      return;
    }

    const payload: SchoolAnnouncement = {
      id: existing ? existing.id : `ann-${Date.now()}`,
      title: trimmedTitle,
      summary: buildSummary(trimmedContent),
      content: trimmedContent,
      date: existing ? existing.date : todayDate,
      eventDate: existing?.eventDate,
      category,
      targetScope: 'class',
      targetClass: className,
      targetAudience: 'parent',
      authorRole: 'guru',
      sender: existing ? existing.sender : teacherName || `Wali Kelas ${className}`,
      isPinned: category === 'penting' ? true : existing?.isPinned,
    };

    onSave(payload, !existing);
    resetForm();
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex justify-center dark:bg-slate-950/75 not-italic transition-all duration-200 ${
        isTourActive
          ? 'items-start px-4 pt-3 pb-[200px]'
          : 'items-center p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="announcement-manager-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isTourActive) onClose();
      }}
    >
      <div
        className={`animate-card-enter relative z-[110] flex w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/80 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95 not-italic transition-all duration-200 ${
          isTourActive
            ? 'max-h-[calc(100dvh-216px)]'
            : 'max-h-[calc(100dvh-56px)]'
        }`}
      >
        {/* Header Modal */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-slate-200/80 px-5 pt-5 pb-3.5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] text-white shadow-sm">
              <Megaphone className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3
                id="announcement-manager-title"
                className="truncate text-base font-bold leading-tight text-slate-900 dark:text-slate-100"
              >
                Pengumuman Kelas
              </h3>
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                {className} &bull; Untuk Wali Murid
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengumuman kelas"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100/90 text-slate-600 transition-colors hover:bg-slate-200/90 active:scale-95 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* Konten Scrollable */}
        <div
          ref={scrollContainerRef}
          className="relative flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-5"
        >
          {/* Form Tambah / Edit Pengumuman */}
          <form
            data-tour="guru-announcement-form"
            onSubmit={handleSubmit}
            className="rounded-2xl border border-purple-200/70 bg-gradient-to-br from-sky-50/70 via-purple-50/50 to-rose-50/65 p-3.5 space-y-3 dark:border-slate-700/80 dark:from-slate-800/80 dark:via-purple-950/45 dark:to-rose-950/35"
          >
            <p className="text-xs font-bold text-teal-800 dark:text-teal-300">
              {isEditing ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}
            </p>

            <div className="flex items-center gap-2 rounded-xl border border-teal-200/80 bg-teal-50/80 px-3 py-2 text-[11px] font-semibold text-teal-800 dark:border-teal-800/60 dark:bg-teal-950/50 dark:text-teal-200">
              <Users className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-300" aria-hidden="true" />
              <span>Terkirim khusus ke: Wali Murid {className}</span>
            </div>

            <div>
              <label
                htmlFor="ann-title-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Judul Pengumuman
              </label>
              <input
                id="ann-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Misal: Jadwal Senam Bersama Orang Tua"
                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Kategori
              </span>
              <div
                role="group"
                aria-label="Pilih kategori pengumuman"
                className="mt-1.5 grid grid-cols-4 gap-1.5"
              >
                {CATEGORY_OPTIONS.map((opt) => {
                  const isActive = category === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCategory(opt.value)}
                      aria-pressed={isActive}
                      className={`min-h-[36px] rounded-xl border px-1 py-2 text-center text-[11px] font-semibold transition-all whitespace-nowrap ${
                        isActive
                          ? opt.activeClass
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="ann-content-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Isi Pesan
              </label>
              <textarea
                id="ann-content-input"
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tuliskan informasi lengkap untuk wali murid..."
                className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            {formError && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}

            {isEditing ? (
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={resetForm}
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  ref={submitBtnRef}
                  data-tour="guru-announcement-submit"
                  type="submit"
                  className="min-h-[40px] w-full rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-3 py-2 text-xs font-bold text-white shadow-sm transition-all hover:opacity-95 active:scale-[0.98]"
                >
                  Simpan Perubahan
                </button>
              </div>
            ) : (
              <button
                ref={submitBtnRef}
                data-tour="guru-announcement-submit"
                type="submit"
                className="min-h-[42px] w-full rounded-xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-all hover:opacity-95 active:scale-[0.98]"
              >
                Publikasikan Pengumuman
              </button>
            )}
          </form>

          {/* Daftar Pengumuman Aktif */}
          <div
            ref={listSectionRef}
            data-tour="guru-announcement-list"
            className="space-y-2.5 pb-1 rounded-2xl"
          >
            <div className="flex items-center justify-between px-0.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Pengumuman Aktif
              </h4>
              <span className="text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                {visibleAnnouncements.length} Item
              </span>
            </div>

            {visibleAnnouncements.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center dark:border-slate-700 dark:bg-slate-800/40">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Belum ada pengumuman untuk {className}.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {visibleAnnouncements.map((item) => {
                  const meta = getCategoryMeta(item.category);
                  const isBeingEdited = editingId === item.id;
                  const canModify = canTeacherModifyAnnouncement(item, className);
                  const targetLabel = getAnnouncementTargetBadgeLabel(item, true);

                  return (
                    <article
                      key={item.id}
                      className={`rounded-2xl border p-3 transition-all ${
                        isBeingEdited
                          ? 'border-teal-400 bg-teal-50/60 ring-2 ring-teal-400/35 dark:border-teal-500 dark:bg-teal-950/35'
                          : 'border-slate-200/85 bg-white dark:border-slate-700/80 dark:bg-slate-800/75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center rounded-full border border-teal-200/80 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:border-teal-800/60 dark:bg-teal-950/60 dark:text-teal-300">
                              {targetLabel}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            <span className="text-[11px] font-medium text-slate-400 tabular-nums dark:text-slate-400">
                              {item.date}
                            </span>
                          </div>
                          <h5 className="mt-1.5 text-xs sm:text-sm font-bold leading-snug text-slate-900 dark:text-slate-100">
                            {item.title}
                          </h5>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-2 dark:text-slate-300">
                            {item.content || item.summary}
                          </p>
                        </div>

                        {canModify ? (
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(item)}
                              title={`Edit ${item.title}`}
                              aria-label={`Edit ${item.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 active:scale-95 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:bg-teal-950/60 dark:hover:text-teal-300"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingId === item.id) resetForm();
                                onDelete(item.id);
                              }}
                              title={`Hapus ${item.title}`}
                              aria-label={`Hapus ${item.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200/80 bg-rose-50/80 text-rose-600 transition-colors hover:bg-rose-100 active:scale-95 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <span
                            title="Pengumuman dari Kepala Sekolah / Admin"
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400"
                          >
                            <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
