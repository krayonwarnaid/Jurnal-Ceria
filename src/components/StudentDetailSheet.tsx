import React, { useEffect, useState } from 'react';
import { Check, MessageSquarePlus, X } from 'lucide-react';
import {
  ABSENT_REASON_OPTIONS,
  QUICK_TAG_GROUPS,
  getAbsentReasonMeta,
} from '../data/students';
import { AbsentReason, StudentRecord, StudentStatus } from '../types/journal';
import { generatePoliteParentNote } from '../utils/politeNoteGenerator';
import {
  parseCustomTagsFromStorage,
  safeWriteStorageJson,
} from '../utils/safeStorage';
import { StudentAvatar } from './StudentAvatar';
import { VoiceRecorder } from './VoiceRecorder';

interface StudentDetailSheetProps {
  student: StudentRecord | null;
  onClose: () => void;
  onApply: (
    studentId: string,
    updates: Pick<
      StudentRecord,
      | 'status'
      | 'absentReason'
      | 'tags'
      | 'customNote'
      | 'audioUrl'
      | 'audioDuration'
      | 'isSimulatedAudio'
    >
  ) => void;
}

export const StudentDetailSheet: React.FC<StudentDetailSheetProps> = ({
  student,
  onClose,
  onApply,
}) => {
  const [status, setStatus] = useState<StudentStatus>('good');
  const [absentReason, setAbsentReason] = useState<AbsentReason>('sakit');
  const [tags, setTags] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);
  const [isSimulatedAudio, setIsSimulatedAudio] = useState(false);
  const [showCustomInput, setShowCustomInput] = useState(false);

  const [customTagAdditions, setCustomTagAdditions] = useState<Record<string, string[]>>(() =>
    parseCustomTagsFromStorage('jurnal_ceria_custom_tags_v1', [
      'Sosial-Komunikasi',
      'Emosi',
      'Motorik',
      'Kognitif',
    ])
  );

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Sosial-Komunikasi');
  const [newTagInput, setNewTagInput] = useState('');

  const handleSaveNewTagGlobal = () => {
    const trimmed = newTagInput.trim();
    if (!trimmed) return;
    const cat = selectedCategory;
    const existingList = Array.isArray(customTagAdditions[cat])
      ? customTagAdditions[cat]
      : [];
    const nextAdditions = {
      ...customTagAdditions,
      [cat]: [...existingList, trimmed],
    };
    setCustomTagAdditions(nextAdditions);
    safeWriteStorageJson('jurnal_ceria_custom_tags_v1', nextAdditions);

    toggleTag(trimmed);
    setNewTagInput('');
    setShowAddModal(false);
  };

  useEffect(() => {
    if (student) {
      setStatus(student.status);
      setAbsentReason(student.absentReason ?? 'sakit');
      setTags(student.tags);
      setCustomNote(student.customNote);
      setAudioUrl(student.audioUrl);
      setAudioDuration(student.audioDuration);
      setIsSimulatedAudio(Boolean(student.isSimulatedAudio));
      setShowCustomInput(student.customNote.trim().length > 0);
    }
  }, [student]);

  useEffect(() => {
    if (!student) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [student, onClose]);

  if (!student) return null;

  const toggleTag = (tag: string) => {
    setTags((prev) => {
      const exists = prev.includes(tag);
      const next = exists ? prev.filter((item) => item !== tag) : [...prev, tag];
      if (!exists && status === 'good') {
        setStatus('note');
      }
      return next;
    });
  };

  const handleStatusChange = (nextStatus: StudentStatus) => {
    setStatus(nextStatus);
  };

  const handleSaveAudio = (url: string | null, duration: number, simulated: boolean) => {
    setAudioUrl(url);
    setAudioDuration(duration);
    setIsSimulatedAudio(simulated);
    if (url && status === 'good') {
      setStatus('note');
    }
  };

  const handleCustomNoteChange = (value: string) => {
    setCustomNote(value);
    if (value.trim().length > 0 && status === 'good') {
      setStatus('note');
    }
  };

  const handleApply = () => {
    if (status === 'good') {
      onApply(student.id, {
        status: 'good',
        absentReason: undefined,
        tags: [],
        customNote: '',
        audioUrl: null,
        audioDuration: 0,
        isSimulatedAudio: false,
      });
      return;
    }

    if (status === 'absent') {
      onApply(student.id, {
        status: 'absent',
        absentReason,
        tags: [],
        customNote: '',
        audioUrl: null,
        audioDuration: 0,
        isSimulatedAudio: false,
      });
      return;
    }

    onApply(student.id, {
      status: 'note',
      absentReason: undefined,
      tags,
      customNote: customNote.trim(),
      audioUrl,
      audioDuration,
      isSimulatedAudio,
    });
  };

  const politePreview = generatePoliteParentNote(
    student.name,
    status,
    tags,
    customNote,
    Boolean(audioUrl),
    status === 'absent' ? absentReason : undefined
  );
  const selectedAbsentMeta = getAbsentReasonMeta(absentReason);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm dark:bg-slate-950/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-student-name"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative z-[110] animate-sheet-up flex max-h-[85dvh] w-full max-w-2xl flex-col rounded-t-3xl border border-white/75 bg-white/92 backdrop-blur-xl shadow-2xl dark:border-slate-700/80 dark:bg-slate-900/95">
        {/* Drag handle & Header */}
        <div className="shrink-0 px-5 pt-3 pb-3.5 border-b border-slate-200/60 dark:border-slate-800">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300/90 dark:bg-slate-700" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <StudentAvatar student={student} sizeClass="h-12 w-12" />
              <div className="min-w-0">
                <h2
                  id="sheet-student-name"
                  className="truncate text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  {student.name}
                </h2>
                <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                  {student.fullName} · Wali: {student.parentName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-slate-100/80 text-slate-700 transition-colors hover:bg-slate-200/80 active:scale-[0.96] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              aria-label="Tutup panel"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 pb-8">
          {/* 1. Pilihan Status Utama */}
          <section aria-label="Pilihan Status Utama">
            <h3 className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
              1. Status Kehadiran &amp; Kondisi
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleStatusChange('good')}
                className={`min-h-[48px] rounded-2xl border px-2 py-2.5 text-center text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] ${
                  status === 'good'
                    ? 'border-emerald-400 bg-emerald-100/90 text-emerald-900 dark:border-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-200'
                    : 'border-slate-200/80 bg-white/75 text-slate-700 hover:bg-white dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Hadir - Baik
              </button>

              <button
                type="button"
                onClick={() => handleStatusChange('note')}
                className={`min-h-[48px] rounded-2xl border px-2 py-2.5 text-center text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] ${
                  status === 'note'
                    ? 'border-amber-400 bg-amber-100/90 text-amber-950 dark:border-amber-600 dark:bg-amber-950/80 dark:text-amber-200'
                    : 'border-slate-200/80 bg-white/75 text-slate-700 hover:bg-white dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Ada Catatan
              </button>

              <button
                type="button"
                onClick={() => handleStatusChange('absent')}
                className={`min-h-[48px] rounded-2xl border px-2 py-2.5 text-center text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] ${
                  status === 'absent'
                    ? 'border-rose-400 bg-rose-100/90 text-rose-900 dark:border-rose-600 dark:bg-rose-950/80 dark:text-rose-200'
                    : 'border-slate-200/80 bg-white/75 text-slate-700 hover:bg-white dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Tidak Hadir
              </button>
            </div>
          </section>

          {status === 'absent' ? (
            <div className="space-y-4">
              {/* 2. Sub-Status Ketidakhadiran */}
              <section aria-label="Keterangan Ketidakhadiran">
                <h3 className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  2. Keterangan Ketidakhadiran
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {ABSENT_REASON_OPTIONS.map((opt) => {
                    const isSelected = absentReason === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setAbsentReason(opt.value)}
                        aria-pressed={isSelected}
                        className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border px-3 py-2 text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] ${
                          opt.value === 'tanpa_keterangan' ? 'col-span-2' : ''
                        } ${
                          isSelected
                            ? opt.activeButtonClass
                            : 'border-slate-200/80 bg-white/80 text-slate-700 hover:bg-white dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
                        )}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-rose-200/70 bg-rose-50/75 p-4 dark:border-rose-800/60 dark:bg-rose-950/40">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                    Pemberitahuan untuk {student.parentName}
                  </p>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${selectedAbsentMeta.badgeClass}`}
                  >
                    {selectedAbsentMeta.label}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {politePreview}
                </p>
              </section>
            </div>
          ) : (
            <>
              {/* 2. Tombol Pil Cepat / Quick Tags */}
              <section aria-label="Pilihan Catatan Cepat" className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    2. Pilih Catatan Cepat (Bisa lebih dari 1)
                  </h3>
                  {tags.length > 0 && (
                    <span className="text-xs font-semibold text-sky-700 tabular-nums dark:text-teal-300">
                      {tags.length} dipilih
                    </span>
                  )}
                </div>

                {QUICK_TAG_GROUPS.map((group) => {
                  const customTagsForGroup = customTagAdditions[group.category] || [];
                  const allGroupTags = [...group.tags, ...customTagsForGroup];

                  return (
                    <div key={group.category} className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {group.category}
                      </p>
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar whitespace-nowrap -mx-5 px-5 pb-1">
                        {allGroupTags.map((tag) => {
                          const isSelected = tags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleTag(tag)}
                              aria-pressed={isSelected}
                              className={`shrink-0 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs sm:text-sm transition-all active:scale-[0.98] ${
                                isSelected
                                  ? 'border-sky-400 bg-sky-100/90 font-semibold text-sky-900 dark:border-teal-500 dark:bg-teal-950/80 dark:text-teal-200'
                                  : 'border-slate-200/80 bg-white/80 font-medium text-slate-700 hover:bg-white dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                              }`}
                            >
                              {isSelected && (
                                <Check className="h-4 w-4 shrink-0 text-sky-700 stroke-[2.5] dark:text-teal-300" aria-hidden="true" />
                              )}
                              <span>{tag}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>

              {/* 3. Rekam Suara 15 Detik */}
              <section aria-label="Rekam Suara">
                <VoiceRecorder
                  audioUrl={audioUrl}
                  audioDuration={audioDuration}
                  isSimulated={isSimulatedAudio}
                  onSaveAudio={handleSaveAudio}
                />
              </section>

              {/* 4. Pratinjau Kalimat Sopan Otomatis & Catatan Opsional */}
              <section aria-label="Pratinjau Pesan Orang Tua" className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  4. Pratinjau Pesan untuk Orang Tua
                </h3>

                <div className="rounded-2xl border border-slate-200/70 bg-slate-50/85 p-3.5 dark:border-slate-700/70 dark:bg-slate-800/70">
                  <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    {politePreview}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowCustomInput((prev) => !prev)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800 dark:text-teal-300 dark:hover:text-teal-200"
                    aria-expanded={showCustomInput}
                  >
                    <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {showCustomInput
                        ? 'Sembunyikan ketikan tambahan'
                        : '+ Tambah ketikan singkat'}
                    </span>
                  </button>

                  {showCustomInput && (
                    <textarea
                      rows={2}
                      value={customNote}
                      onChange={(e) => handleCustomNoteChange(e.target.value)}
                      placeholder="Contoh: Bekal hari ini habis semua dan lahap."
                      className="mt-1.5 w-full rounded-2xl border border-slate-200/90 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:ring-teal-500/20"
                    />
                  )}
                </div>
              </section>
            </>
          )}
        </div>

        {/* Mini Modal Popup untuk Tambah Baru */}
        {showAddModal && (
          <div className="absolute inset-x-0 bottom-0 z-30 rounded-t-3xl border border-sky-200 bg-white/98 p-5 backdrop-blur-xl shadow-[0_-10px_30px_rgba(15,23,42,0.18)] animate-sheet-up dark:border-slate-700 dark:bg-slate-900/98">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Tambah Catatan Cepat Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                aria-label="Tutup modal tambah baru"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 dark:text-slate-400">
                  Pilih Kategori
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {QUICK_TAG_GROUPS.map((g) => {
                    const isSelectedCat = selectedCategory === g.category;
                    return (
                      <button
                        key={g.category}
                        type="button"
                        onClick={() => setSelectedCategory(g.category)}
                        className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                          isSelectedCat
                            ? 'border-sky-400 bg-sky-100 text-sky-900 font-bold dark:border-teal-500 dark:bg-teal-950/80 dark:text-teal-200'
                            : 'border-slate-200/85 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {g.category}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 dark:text-slate-400">
                  Label Catatan Cepat
                </label>
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  placeholder="Ketik label catatan baru..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveNewTagGlobal();
                    }
                  }}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveNewTagGlobal}
                  className="rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-700 active:scale-[0.98] dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Fixed Bottom Action & Add Button Footer */}
        <div className="shrink-0 border-t border-slate-200/60 bg-white/85 px-5 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-2.5 w-full">
            <button
              type="button"
              onClick={() => {
                setShowAddModal(true);
                setNewTagInput('');
              }}
              className="shrink-0 inline-flex items-center justify-center border border-dashed border-sky-400 bg-sky-50/80 text-sky-700 rounded-2xl px-3.5 py-3 text-xs font-semibold whitespace-nowrap transition-all active:scale-[0.98] hover:bg-sky-100/70 dark:border-teal-600/80 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
            >
              + Tambah Baru
            </button>

            <button
              type="button"
              onClick={handleApply}
              className="flex-1 min-h-[48px] items-center justify-center rounded-2xl border border-teal-600/50 bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] px-4 py-3 text-sm sm:text-base font-semibold text-white shadow-sm shadow-purple-200/55 transition-all hover:opacity-95 active:translate-y-[1px] dark:border-teal-500/40 dark:shadow-none"
            >
              Terapkan untuk {student.name}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
