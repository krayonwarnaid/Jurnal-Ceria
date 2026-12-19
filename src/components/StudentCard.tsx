import React from 'react';
import { Check, ChevronRight, Mic } from 'lucide-react';
import { getAbsentReasonMeta } from '../data/students';
import { StudentRecord } from '../types/journal';
import { StudentAvatar } from './StudentAvatar';

interface StudentCardProps {
  student: StudentRecord;
  layout?: 'list' | 'grid';
  onSelect: (student: StudentRecord) => void;
  onAvatarClick?: (student: StudentRecord) => void;
}

export const StudentCard: React.FC<StudentCardProps> = ({
  student,
  layout = 'list',
  onSelect,
  onAvatarClick,
}) => {
  const { fullName, status, tags, customNote, audioUrl } = student;

  const isGood = status === 'good';
  const isNote = status === 'note';
  const isAbsent = status === 'absent';

  const cardSurfaceClass = isGood
    ? 'bg-white/85 border border-white/90 hover:bg-white shadow-[0_2px_10px_rgba(15,23,42,0.03)] dark:bg-slate-900/85 dark:border-slate-800/90 dark:hover:bg-slate-800/90'
    : isNote
    ? 'bg-gradient-to-r from-amber-50 to-orange-50/70 border border-amber-200/90 hover:bg-amber-50/80 shadow-sm shadow-amber-100/60 dark:from-amber-950/45 dark:to-orange-950/30 dark:border-amber-700/50 dark:hover:bg-amber-950/60 dark:shadow-none'
    : 'bg-gradient-to-r from-rose-50 to-pink-50/70 border border-rose-200/90 hover:bg-rose-50/80 shadow-sm shadow-rose-100/60 dark:from-rose-950/45 dark:to-pink-950/30 dark:border-rose-700/50 dark:hover:bg-rose-950/60 dark:shadow-none';

  const hasText = customNote.trim().length > 0;
  const hasAudio = Boolean(audioUrl);
  const absentMeta = getAbsentReasonMeta(student.absentReason);

  const getSubStatusText = () => {
    if (isGood) return 'Hadir · Kondisi baik & ceria';
    if (isAbsent) return absentMeta.subtext;
    if (tags.length > 0) return tags.join(' · ');
    if (hasText) return customNote.trim();
    if (hasAudio) return 'Pesan suara guru';
    return 'Ada catatan khusus';
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(student);
    }
  };

  const handleAvatarButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (onAvatarClick) {
      onAvatarClick(student);
    }
  };

  if (layout === 'grid') {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(student)}
        onKeyDown={handleCardKeyDown}
        className={`group flex h-full w-full cursor-pointer flex-col items-center justify-between gap-2 rounded-2xl border p-3.5 text-center backdrop-blur-md transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 not-italic ${cardSurfaceClass}`}
        aria-label={`Buka catatan untuk ${fullName}, status saat ini ${
          isGood ? 'Baik' : isNote ? 'Ada Catatan Khusus' : 'Tidak Hadir'
        }`}
      >
        {/* Top Centered Clickable Avatar */}
        <div className="relative">
          <button
            type="button"
            data-tour="guru-student-avatar"
            onClick={handleAvatarButtonClick}
            title={`Lihat biodata ${fullName}`}
            aria-label={`Lihat biodata ${fullName}`}
            className="block rounded-full cursor-pointer ring-2 ring-transparent hover:ring-teal-400 focus-visible:outline-none focus-visible:ring-teal-400 transition"
          >
            <StudentAvatar
              student={student}
              sizeClass="h-14 w-14"
              className={
                isAbsent
                  ? 'border-rose-200/80 bg-rose-50/80 dark:border-rose-700/60 dark:bg-rose-950/60'
                  : ''
              }
            />
          </button>

          {isNote && hasAudio && (
            <span
              className="pointer-events-none absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-amber-200 text-amber-950 shadow-xs dark:border-slate-900 dark:bg-amber-800 dark:text-amber-100"
              title="Ada pesan suara"
            >
              <Mic className="h-2.5 w-2.5" aria-hidden="true" />
            </span>
          )}
        </div>

        {/* Name */}
        <p className="text-xs font-semibold text-center leading-snug text-slate-900 line-clamp-2 dark:text-slate-100">
          {fullName}
        </p>

        {/* Compact Status Badge */}
        <div className="pt-0.5">
          {isGood && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 whitespace-nowrap dark:border-emerald-700/60 dark:bg-emerald-950/70 dark:text-emerald-300">
              <Check className="h-3 w-3 shrink-0 stroke-[2.5]" aria-hidden="true" />
              <span>Baik</span>
            </span>
          )}

          {isNote && (
            <span className="inline-flex items-center rounded-full border border-amber-300/80 bg-amber-200/85 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950 whitespace-nowrap tabular-nums dark:border-amber-700/60 dark:bg-amber-900/70 dark:text-amber-200">
              {tags.length > 0 ? `${tags.length} Catatan` : 'Catatan'}
            </span>
          )}

          {isAbsent && (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${absentMeta.badgeClass}`}
            >
              {absentMeta.label}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(student)}
      onKeyDown={handleCardKeyDown}
      className={`group flex w-full cursor-pointer items-center gap-3 rounded-2xl border py-3 px-3.5 text-left backdrop-blur-md transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 not-italic ${cardSurfaceClass}`}
      aria-label={`Buka catatan untuk ${fullName}, status saat ini ${
        isGood ? 'Baik' : isNote ? 'Ada Catatan Khusus' : 'Tidak Hadir'
      }`}
    >
      {/* Left: Clickable Student Avatar */}
      <button
        type="button"
        data-tour="guru-student-avatar"
        onClick={handleAvatarButtonClick}
        title={`Lihat biodata ${fullName}`}
        aria-label={`Lihat biodata ${fullName}`}
        className="shrink-0 rounded-full cursor-pointer ring-2 ring-transparent hover:ring-teal-400 focus-visible:outline-none focus-visible:ring-teal-400 transition"
      >
        <StudentAvatar
          student={student}
          sizeClass="h-10 w-10"
          className={
            isAbsent
              ? 'border-rose-200/80 bg-rose-50/80 dark:border-rose-700/60 dark:bg-rose-950/60'
              : ''
          }
        />
      </button>

      {/* Center: Full Name + Short Status Subtext */}
      <div className="min-w-0 flex-1">
        <p className="text-sm sm:text-[15px] font-bold leading-snug text-slate-900 dark:text-slate-100">
          {fullName}
        </p>
        <p className="mt-0.5 truncate text-xs font-medium text-slate-500 dark:text-slate-400">
          {getSubStatusText()}
        </p>
      </div>

      {/* Right: Compact Aligned Status Badge + Disclosure Chevron */}
      <div className="flex items-center gap-2 shrink-0">
        {isNote && hasAudio && (
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-200/80 text-amber-950 dark:bg-amber-900/70 dark:text-amber-200"
            title="Ada pesan suara"
          >
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}

        {isGood && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 whitespace-nowrap dark:border-emerald-700/60 dark:bg-emerald-950/70 dark:text-emerald-300">
            <Check className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" aria-hidden="true" />
            <span>Baik</span>
          </span>
        )}

        {isNote && (
          <span className="inline-flex items-center rounded-full border border-amber-300/80 bg-amber-200/85 px-2.5 py-1 text-xs font-semibold text-amber-950 whitespace-nowrap tabular-nums dark:border-amber-700/60 dark:bg-amber-900/70 dark:text-amber-200">
            {tags.length > 0 ? `${tags.length} Catatan` : 'Catatan'}
          </span>
        )}

        {isAbsent && (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${absentMeta.badgeClass}`}
          >
            {absentMeta.label}
          </span>
        )}

        <ChevronRight
          className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 dark:text-slate-500"
          aria-hidden="true"
        />
      </div>
    </div>
  );
};
