import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Info,
  Megaphone,
  Pin,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { AnnouncementCategory, SchoolAnnouncement } from '../types/journal';
import {
  filterAnnouncementsForParent,
  normalizeAnnouncement,
} from '../utils/announcements';

const READ_STORAGE_KEY = 'jurnal_ceria_read_announcements_v1';

interface SchoolAnnouncementBoardProps {
  announcements: SchoolAnnouncement[];
  schoolName?: string;
  activeStudentClass?: string;
}

const CATEGORY_META: Record<
  AnnouncementCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    iconWrap: string;
    badge: string;
  }
> = {
  penting: {
    label: 'Penting',
    icon: AlertCircle,
    iconWrap:
      'bg-rose-50 text-rose-600 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    badge:
      'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30',
  },
  kegiatan: {
    label: 'Kegiatan',
    icon: Calendar,
    iconWrap:
      'bg-sky-50 text-sky-600 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    badge:
      'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30',
  },
  libur: {
    label: 'Libur',
    icon: Sun,
    iconWrap:
      'bg-amber-50 text-amber-600 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    badge:
      'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30',
  },
  administrasi: {
    label: 'Administrasi',
    icon: Wallet,
    iconWrap:
      'bg-teal-50 text-teal-600 border-teal-200/80 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
    badge:
      'bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-500/20 dark:text-teal-300 dark:border-teal-500/30',
  },
  info: {
    label: 'Info',
    icon: Info,
    iconWrap:
      'bg-emerald-50 text-emerald-600 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30',
  },
};

export const SchoolAnnouncementBoard: React.FC<SchoolAnnouncementBoardProps> = ({
  announcements,
  schoolName,
  activeStudentClass,
}) => {
  const [filter, setFilter] = useState<'all' | AnnouncementCategory>('all');
  const [selected, setSelected] = useState<SchoolAnnouncement | null>(null);
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(READ_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(readIds));
    } catch {}
  }, [readIds]);

  const markAsRead = (id: string) => {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleOpenDetail = (item: SchoolAnnouncement) => {
    setSelected(item);
    markAsRead(item.id);
  };

  const visibleForParents = useMemo(
    () =>
      filterAnnouncementsForParent(announcements, activeStudentClass).map(
        normalizeAnnouncement
      ),
    [announcements, activeStudentClass]
  );

  const sortedAnnouncements = useMemo(() => {
    return [...visibleForParents].sort((a, b) => {
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
        return a.isPinned ? -1 : 1;
      }
      return 0;
    });
  }, [visibleForParents]);

  const filtered = useMemo(() => {
    if (filter === 'all') return sortedAnnouncements;
    return sortedAnnouncements.filter((item) => item.category === filter);
  }, [sortedAnnouncements, filter]);

  const unreadCount = useMemo(
    () => visibleForParents.filter((a) => !readIds.includes(a.id)).length,
    [visibleForParents, readIds]
  );

  if (visibleForParents.length === 0) return null;

  return (
    <>
      <section
        aria-label="Papan Pengumuman Sekolah"
        data-tour="ibu-announcement-board"
        className="mt-4 rounded-3xl bg-white/95 dark:bg-slate-900/90 border border-teal-100/70 dark:border-slate-800 p-4 shadow-sm backdrop-blur-md space-y-3 not-italic"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300">
              <Megaphone className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                Papan Pengumuman
              </h3>
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                {schoolName ? `Info resmi • ${schoolName}` : 'Info resmi sekolah untuk wali murid'}
              </p>
            </div>
          </div>

          {unreadCount > 0 ? (
            <span className="shrink-0 rounded-full border border-rose-200/80 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/20 dark:text-rose-300">
              {unreadCount} Baru
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              <span>Terbaca</span>
            </span>
          )}
        </div>

        {/* Filter Kategori Ringkas */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'penting', label: 'Penting' },
              { id: 'kegiatan', label: 'Kegiatan' },
              { id: 'libur', label: 'Libur' },
              { id: 'info', label: 'Info' },
            ] as const
          ).map((opt) => {
            const isActive = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                aria-pressed={isActive}
                className={`min-h-[30px] shrink-0 rounded-xl px-2.5 py-1 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-xs dark:bg-teal-500 dark:text-slate-950'
                    : 'bg-slate-100/90 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700/80'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Daftar Pengumuman */}
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
              Belum ada pengumuman pada kategori ini.
            </div>
          ) : (
            filtered.map((item) => {
              const meta = CATEGORY_META[item.category] ?? CATEGORY_META.info;
              const Icon = meta.icon;
              const isRead = readIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenDetail(item)}
                  className={`group w-full rounded-2xl border p-3 text-left transition-all active:scale-[0.99] cursor-pointer ${
                    item.isPinned
                      ? 'border-purple-200/75 bg-gradient-to-br from-sky-50/75 via-purple-50/50 to-rose-50/65 hover:border-purple-300 dark:border-purple-700/50 dark:from-slate-800/80 dark:via-purple-950/45 dark:to-rose-950/35'
                      : 'border-slate-100 bg-slate-50/60 hover:border-teal-200/80 hover:bg-teal-50/20 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-teal-700/60'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${meta.iconWrap}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badge}`}
                        >
                          {item.isPinned && <Pin className="h-2.5 w-2.5" aria-hidden="true" />}
                          <span>{meta.label}</span>
                        </span>
                        {item.targetScope === 'class' && item.targetClass && (
                          <span className="rounded-full border border-teal-200/80 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:border-teal-700/60 dark:bg-teal-950/60 dark:text-teal-300">
                            {item.targetClass}
                          </span>
                        )}
                        <span className="text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                          {item.eventDate || item.date}
                        </span>
                        {!isRead && (
                          <span
                            className="h-2 w-2 rounded-full bg-rose-500 shrink-0"
                            aria-label="Belum dibaca"
                          />
                        )}
                      </div>

                      <p className="mt-1 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                        {item.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>

                    <ChevronRight
                      className="mt-1 h-4 w-4 shrink-0 text-slate-400 group-hover:text-teal-600 dark:text-slate-500 dark:group-hover:text-teal-400 transition-colors"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Modal Detail Pengumuman */}
      {selected &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm not-italic"
            role="dialog"
            aria-modal="true"
            aria-labelledby="announcement-modal-title"
            onClick={() => setSelected(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[380px] rounded-3xl border border-slate-100 bg-white p-5 shadow-2xl animate-sheet-up space-y-3.5 dark:border-slate-800 dark:bg-slate-900"
            >
              {(() => {
                const meta = CATEGORY_META[selected.category] ?? CATEGORY_META.info;
                const Icon = meta.icon;
                return (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border ${meta.iconWrap}`}
                        >
                          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badge}`}
                          >
                            {selected.isPinned && <Pin className="h-2.5 w-2.5" aria-hidden="true" />}
                            <span>{meta.label}</span>
                          </span>
                          <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                            Diterbitkan {selected.date} &bull; {selected.sender}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelected(null)}
                        aria-label="Tutup pengumuman"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div>
                      <h3
                        id="announcement-modal-title"
                        className="text-base font-bold text-slate-900 leading-snug dark:text-slate-100"
                      >
                        {selected.title}
                      </h3>
                      {selected.eventDate && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Jadwal: {selected.eventDate}</span>
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {selected.content}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.99] transition-all"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Mengerti &amp; Tutup</span>
                    </button>
                  </>
                );
              })()}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
