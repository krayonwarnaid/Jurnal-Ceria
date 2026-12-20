import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  FileText,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import {
  CLASS_NAME,
  getAbsentReasonMeta,
} from '../data/students';
import { INITIAL_SCHOOL_ANNOUNCEMENTS } from '../data/parentPortalData';
import {
  HomeActivityConfig,
  ScheduleItem,
  SchoolAnnouncement,
  SharedMiniReport,
  StudentRecord,
  SubmittedReport,
} from '../types/journal';
import { formatDurationSeconds } from '../utils/dateFormat';
import { SchoolAnnouncementBoard } from './SchoolAnnouncementBoard';
import { StudentAttendanceChart } from './StudentAttendanceChart';
import { StudentAvatar } from './StudentAvatar';


interface ParentDailyViewProps {
  student: StudentRecord;
  todayDate: string;
  activeScheduleItem: ScheduleItem | null;
  nextScheduleItem: ScheduleItem | null;
  activeTimeString: string;
  scheduleItems: ScheduleItem[];
  reports?: SubmittedReport[];
  announcements?: SchoolAnnouncement[];
  homeActivity: HomeActivityConfig;
  miniReport?: SharedMiniReport | null;
  className?: string;
  schoolName?: string;
}

export const ParentDailyView: React.FC<ParentDailyViewProps> = ({
  student,
  todayDate,
  scheduleItems,
  reports = [],
  announcements = INITIAL_SCHOOL_ANNOUNCEMENTS,
  homeActivity,
  miniReport = null,
  className = CLASS_NAME,
  schoolName,
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const simTimerRef = useRef<number | null>(null);

  const stopAudioPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (simTimerRef.current !== null) {
      window.clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    setIsPlayingAudio(false);
    setAudioProgress(0);
  };

  useEffect(() => {
    return () => stopAudioPlayback();
  }, [student.audioUrl]);

  const toggleAudio = () => {
    if (!student.audioUrl) return;
    if (isPlayingAudio) {
      stopAudioPlayback();
      return;
    }

    const duration = Math.max(1, student.audioDuration || 8);

    if (student.isSimulatedAudio || student.audioUrl.startsWith('simulated://')) {
      setIsPlayingAudio(true);
      setAudioProgress(0);
      const totalMs = duration * 1000;
      const startedAt = Date.now();
      simTimerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const pct = Math.min(100, (elapsed / totalMs) * 100);
        setAudioProgress(pct);
        if (elapsed >= totalMs) {
          stopAudioPlayback();
        }
      }, 80);
      return;
    }

    if (!audioRef.current || audioRef.current.src !== student.audioUrl) {
      audioRef.current = new Audio(student.audioUrl);
    }
    const audio = audioRef.current;
    audio.onended = () => stopAudioPlayback();
    audio.ontimeupdate = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setAudioProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
      }
    };
    void audio.play().then(() => setIsPlayingAudio(true)).catch(() => stopAudioPlayback());
  };

  const absentMeta = getAbsentReasonMeta(student.absentReason);



  const uniqueDailyAspects = Array.from(
    new Set(scheduleItems.map((item) => item.aspect))
  );

  return (
    <div className="space-y-4 pb-24 not-italic">
      {/* 1. Kartu Sambutan & Status Utama Anak */}
      <section
        aria-label="Status Utama Anak Hari Ini"
        data-tour="ibu-hero-card"
        className="animate-card-enter relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] p-5 text-white shadow-md shadow-purple-500/20 dark:from-slate-800 dark:via-purple-950/75 dark:to-rose-950/65 dark:shadow-none"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-xl"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 64 40"
          className="pointer-events-none absolute top-3 right-3 h-9 w-14 opacity-30 select-none"
          fill="none"
        >
          <circle cx="48" cy="10" r="3" fill="#FFFFFF" fillOpacity="0.8" />
          <circle cx="57" cy="22" r="2.2" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="38" cy="8" r="1.8" fill="#FFFFFF" fillOpacity="0.7" />
        </svg>

        <div className="relative z-10">
          <p className="text-xs font-medium text-white/90">
            Kartu Harian Anak · {todayDate}
          </p>

          <div className="mt-3 flex items-center gap-3.5">
            <div className="shrink-0 rounded-full ring-2 ring-white/80 bg-white">
              <StudentAvatar
                student={student}
                sizeClass="h-14 w-14"
                className="border-0 bg-transparent dark:bg-transparent"
              />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl font-bold text-white">
                {student.fullName}
              </h2>
              <p className="text-sm font-medium text-white/85">
                {className}
              </p>
            </div>
          </div>

          <div className="mt-4">
            {student.status === 'good' && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/20 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white backdrop-blur-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                <span>Hadir • Baik &amp; Ceria</span>
              </div>
            )}

            {student.status === 'note' && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-200/60 bg-amber-400/25 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white backdrop-blur-sm">
                <FileText className="h-4 w-4 shrink-0 text-amber-100" aria-hidden="true" />
                <span>Hadir • Ada Catatan Khusus</span>
              </div>
            )}

            {student.status === 'absent' && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-rose-200/60 bg-rose-500/30 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white backdrop-blur-sm">
                <span>Tidak Hadir · {absentMeta.label}</span>
              </div>
            )}
          </div>

          {/* Aspek Pembelajaran di Sekolah Hari Ini */}
          {uniqueDailyAspects.length > 0 && (
            <div className="mt-4 border-t border-white/20 pt-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white/95">
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-white/95" aria-hidden="true" />
                <span>Aspek Belajar Kelas Hari Ini</span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {uniqueDailyAspects.map((aspect, index) => {
                  const isLastOdd =
                    uniqueDailyAspects.length % 2 === 1 &&
                    index === uniqueDailyAspects.length - 1;
                  return (
                    <span
                      key={aspect}
                      className={`flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3 py-2 text-xs font-medium text-white backdrop-blur-sm ${
                        isLastOdd ? 'col-span-2 justify-center' : ''
                      }`}
                    >
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-white"
                        aria-hidden="true"
                      />
                      <span className="truncate">{aspect}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Grafik Kehadiran Siswa (Per Minggu / Per Bulan) */}
      <StudentAttendanceChart
        student={student}
        reports={reports}
        todayDate={todayDate}
      />

      {/* 2B. Papan Pengumuman Penting Sekolah */}
      <SchoolAnnouncementBoard
        announcements={announcements}
        schoolName={schoolName}
        activeStudentClass={student.className || className}
      />

      {/* 3. Kartu Pesan Suara dari Guru (Jika Ada) */}
      {student.audioUrl && (
        <section
          aria-label="Catatan Suara dari Bu Guru"
          className="rounded-3xl border border-sky-200/80 bg-white/80 p-5 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] dark:border-sky-800/60 dark:bg-slate-900/85 dark:shadow-none"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <Volume2 className="h-4.5 w-4.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <h3>Catatan Suara dari Bu Guru</h3>
          </div>

          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/80 p-3 dark:border-sky-800/60 dark:bg-sky-950/60">
            <button
              type="button"
              onClick={toggleAudio}
              aria-label={isPlayingAudio ? 'Jeda suara Bu Guru' : 'Putar suara Bu Guru'}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-sky-600 text-white transition-colors hover:bg-sky-700 active:scale-[0.97] dark:bg-sky-500 dark:hover:bg-sky-400"
            >
              {isPlayingAudio ? (
                <Pause className="h-4 w-4 fill-white" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4 fill-white ml-0.5" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100">
                <span>{isPlayingAudio ? 'Sedang memutar...' : 'Ketuk untuk mendengarkan'}</span>
                <span className="tabular-nums text-slate-600 dark:text-slate-300">
                  {formatDurationSeconds(student.audioDuration || 8)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sky-200 dark:bg-sky-900">
                <div
                  className="h-full rounded-full bg-sky-600 transition-all duration-100 dark:bg-sky-400"
                  style={{ width: `${isPlayingAudio ? audioProgress : 100}%` }}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. Kartu Ide Aktivitas 10 Menit di Rumah (Hanya tampil jika disetujui guru) */}
      {homeActivity.includeHomeActivity &&
        (homeActivity.homeActivityTitle.trim() ||
          homeActivity.homeActivityDesc.trim()) && (
          <section
            aria-label="Ide Aktivitas 10 Menit di Rumah"
            className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-sky-50/85 via-purple-50/65 to-rose-50/85 p-5 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] dark:border-emerald-800/60 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45 dark:shadow-none"
          >
            <span className="inline-flex mb-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100/80 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              Tanpa Layar HP
            </span>
            <h3 className="w-full text-base font-bold text-slate-900 dark:text-slate-100">
              Ide Aktivitas 10 Menit di Rumah
            </h3>

            {homeActivity.homeActivityTitle.trim() && (
              <p className="mt-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                {homeActivity.homeActivityTitle}
              </p>
            )}
            {homeActivity.homeActivityDesc.trim() && (
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {homeActivity.homeActivityDesc}
              </p>
            )}
          </section>
        )}

      {/* 4B. Kartu Rapor Mini Bulanan (Hanya tampil jika guru menekan Simpan & Bagikan ke Wali Murid) */}
      {miniReport && miniReport.narrativeText.trim() && (
        <section
          aria-label={`Rapor Mini ${miniReport.periodLabel}`}
          className="rounded-3xl border border-purple-200/75 bg-gradient-to-br from-sky-50/85 via-purple-50/60 to-rose-50/80 p-5 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.04)] space-y-3 dark:border-purple-800/50 dark:from-slate-800/80 dark:via-purple-950/55 dark:to-rose-950/45 dark:shadow-none"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-900/70 dark:text-teal-300">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Rapor Mini • {miniReport.periodLabel}
              </h3>
            </div>
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-300">
              Catatan Guru
            </span>
          </div>

          <div className="rounded-2xl border border-white/90 bg-white/80 p-4 dark:border-slate-700/70 dark:bg-slate-800/75">
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {miniReport.narrativeText}
            </p>
          </div>
        </section>
      )}
    </div>
  );
};
