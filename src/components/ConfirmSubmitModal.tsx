import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, Lightbulb, Send } from 'lucide-react';
import { HomeActivityConfig } from '../types/journal';
import { HOME_ACTIVITY_TEMPLATES } from '../utils/homeActivityIdeas';

interface ConfirmSubmitModalProps {
  isOpen: boolean;
  goodCount: number;
  noteCount: number;
  absentCount: number;
  aspects?: string[];
  activityTitle?: string;
  initialHomeActivity: HomeActivityConfig;
  hasSubmittedToday: boolean;
  onCancel: () => void;
  onConfirm: (homeActivity: HomeActivityConfig) => void;
}

export const ConfirmSubmitModal: React.FC<ConfirmSubmitModalProps> = ({
  isOpen,
  goodCount,
  noteCount,
  absentCount,
  aspects = [],
  activityTitle = '',
  initialHomeActivity,
  hasSubmittedToday,
  onCancel,
  onConfirm,
}) => {
  const [includeHomeActivity, setIncludeHomeActivity] = useState(true);
  const [selectedTemplateAspect, setSelectedTemplateAspect] = useState(
    HOME_ACTIVITY_TEMPLATES[1].aspect
  );
  const [homeActivityTitle, setHomeActivityTitle] = useState('');
  const [homeActivityDesc, setHomeActivityDesc] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    const matchingTemplate =
      HOME_ACTIVITY_TEMPLATES.find((tpl) => aspects.includes(tpl.aspect)) ??
      HOME_ACTIVITY_TEMPLATES[1];

    if (hasSubmittedToday) {
      setIncludeHomeActivity(initialHomeActivity.includeHomeActivity);
      setHomeActivityTitle(
        initialHomeActivity.homeActivityTitle || matchingTemplate.title
      );
      setHomeActivityDesc(
        initialHomeActivity.homeActivityDesc || matchingTemplate.description
      );
      const matchedByTitle = HOME_ACTIVITY_TEMPLATES.find(
        (tpl) => tpl.title === initialHomeActivity.homeActivityTitle
      );
      setSelectedTemplateAspect(
        matchedByTitle ? matchedByTitle.aspect : matchingTemplate.aspect
      );
    } else {
      setIncludeHomeActivity(true);
      setSelectedTemplateAspect(matchingTemplate.aspect);
      setHomeActivityTitle(matchingTemplate.title);
      setHomeActivityDesc(matchingTemplate.description);
    }
  }, [isOpen, hasSubmittedToday, initialHomeActivity, aspects]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const trimmedActivityTitle = activityTitle.trim();

  const handleTemplateChange = (aspectName: string) => {
    setSelectedTemplateAspect(aspectName);
    const found = HOME_ACTIVITY_TEMPLATES.find(
      (tpl) => tpl.aspect === aspectName
    );
    if (found) {
      setHomeActivityTitle(found.title);
      setHomeActivityDesc(found.description);
    }
  };

  const handleSubmit = () => {
    onConfirm({
      includeHomeActivity,
      homeActivityTitle: includeHomeActivity ? homeActivityTitle.trim() : '',
      homeActivityDesc: includeHomeActivity ? homeActivityDesc.trim() : '',
    });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm dark:bg-slate-950/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="relative z-[110] flex max-h-[90dvh] w-full max-w-md flex-col rounded-3xl border border-white/75 bg-white/92 backdrop-blur-xl shadow-2xl dark:border-slate-700/80 dark:bg-slate-900/95">
        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-950/80 dark:text-sky-300">
              <Send className="h-5 w-5" aria-hidden="true" />
            </div>

            <h3
              id="confirm-modal-title"
              className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              Yakin kirim laporan kelas hari ini?
            </h3>

            <p className="mt-1.5 text-sm text-slate-600 tabular-nums dark:text-slate-300">
              {goodCount} Baik · {noteCount} Catatan Khusus · {absentCount} Tidak Hadir
            </p>

            {(aspects.length > 0 || trimmedActivityTitle) && (
              <div className="mt-3 rounded-2xl border border-sky-200/70 bg-sky-50/70 px-3.5 py-2.5 text-center dark:border-sky-800/60 dark:bg-sky-950/40">
                {trimmedActivityTitle && (
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {trimmedActivityTitle}
                  </p>
                )}
                {aspects.length > 0 && (
                  <p className="mt-0.5 text-[11px] font-semibold text-sky-800 dark:text-sky-300">
                    {aspects.join(' · ')}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Bagian Persetujuan Ide Aktivitas Rumah */}
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/55 p-3.5 space-y-3 dark:border-emerald-800/60 dark:bg-emerald-950/35">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-300">
              <Lightbulb className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Sertakan Ide Aktivitas Rumah</span>
            </div>

            <button
              type="button"
              role="checkbox"
              aria-checked={includeHomeActivity}
              onClick={() => setIncludeHomeActivity((prev) => !prev)}
              className="flex min-h-[44px] w-full items-start gap-2.5 rounded-xl border border-white/80 bg-white/80 px-3 py-2.5 text-left transition-colors hover:bg-white dark:border-slate-700/70 dark:bg-slate-800/80 dark:hover:bg-slate-800"
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                  includeHomeActivity
                    ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500'
                    : 'border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-900'
                }`}
              >
                <Check className="h-3.5 w-3.5 stroke-[2.8]" aria-hidden="true" />
              </span>
              <span className="text-xs sm:text-sm font-semibold leading-snug text-slate-800 dark:text-slate-200">
                Sertakan Ide Aktivitas Rumah untuk orang tua hari ini
              </span>
            </button>

            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Bisa diubah, ditulis sendiri, atau dimatikan jika tidak perlu.
            </p>

            {includeHomeActivity && (
              <div className="space-y-2.5 pt-1">
                {/* Dropdown Pilih Template Cepat */}
                <div>
                  <label
                    htmlFor="home-activity-template"
                    className="block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                  >
                    Pilih Template Cepat
                  </label>
                  <div className="relative mt-1 flex items-center">
                    <select
                      id="home-activity-template"
                      value={selectedTemplateAspect}
                      onChange={(e) => handleTemplateChange(e.target.value)}
                      className="min-h-[42px] w-full cursor-pointer appearance-none rounded-xl border border-slate-200/90 bg-white/95 pl-3 pr-9 text-xs sm:text-sm font-semibold text-slate-900 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-teal-400"
                    >
                      {HOME_ACTIVITY_TEMPLATES.map((tpl) => (
                        <option key={tpl.aspect} value={tpl.aspect}>
                          {tpl.aspect}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 z-10 h-4 w-4 text-slate-500 dark:text-slate-400"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* Kolom Judul */}
                <div>
                  <label
                    htmlFor="home-activity-title"
                    className="block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                  >
                    Judul Ide Aktivitas
                  </label>
                  <input
                    id="home-activity-title"
                    type="text"
                    value={homeActivityTitle}
                    onChange={(e) => setHomeActivityTitle(e.target.value)}
                    placeholder="Tulis judul kegiatan 10 menit di rumah..."
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200/90 bg-white/95 px-3 text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
                  />
                </div>

                {/* Textarea Deskripsi */}
                <div>
                  <label
                    htmlFor="home-activity-desc"
                    className="block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                  >
                    Deskripsi Aktivitas untuk Orang Tua
                  </label>
                  <textarea
                    id="home-activity-desc"
                    rows={3}
                    value={homeActivityDesc}
                    onChange={(e) => setHomeActivityDesc(e.target.value)}
                    placeholder="Tulis saran singkat tanpa layar HP untuk orang tua..."
                    className="mt-1 w-full rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2 text-xs sm:text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Fixed Modal Footer Actions */}
        <div className="shrink-0 border-t border-slate-200/60 bg-white/80 px-5 py-3.5 rounded-b-3xl dark:border-slate-800 dark:bg-slate-900/95">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="flex min-h-[48px] items-center justify-center rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="flex min-h-[48px] items-center justify-center rounded-2xl border border-sky-600 border-b-4 border-b-sky-800 bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-sky-700 active:translate-y-[1px] active:border-b-2 dark:border-teal-500 dark:border-b-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              Ya, Kirim Laporan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
