import React, { useState } from 'react';

interface ZenoAvatarProps {
  sizeClass?: string;
  floating?: boolean;
  variant?: 'portrait' | 'badge';
  className?: string;
}

const ZENO_ASSET_PATH = '/assets/aistudio/zeno_robot_assistant_6350c325.png';

export const ZenoAvatar: React.FC<ZenoAvatarProps> = ({
  sizeClass = 'h-16 w-16',
  floating = false,
  variant = 'portrait',
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);

  const wrapperClass =
    variant === 'badge'
      ? `relative shrink-0 overflow-hidden rounded-full border-2 border-white bg-gradient-to-br from-sky-100 via-purple-50 to-rose-100 p-1 shadow-md shadow-purple-500/20 dark:border-purple-400/55 dark:from-slate-800 dark:via-purple-900/80 dark:to-rose-900/70`
      : `relative shrink-0 flex items-center justify-center drop-shadow-[0_6px_12px_rgba(13,148,136,0.28)]`;

  return (
    <div
      className={`${wrapperClass} ${sizeClass} ${
        floating ? 'animate-zeno-float' : ''
      } ${className}`}
    >
      {hasError ? (
        <svg
          viewBox="0 0 64 64"
          className="h-full w-full"
          role="img"
          aria-label="Zeno Asisten Panduan"
          fill="none"
        >
          <circle cx="32" cy="32" r="30" fill="#E0F2FE" />
          <line x1="32" y1="11" x2="32" y2="19" stroke="#0D9488" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="10" r="3.5" fill="#FDE047" />
          <rect x="16" y="19" width="32" height="24" rx="10" fill="#FFFFFF" stroke="#0F766E" strokeWidth="2.5" />
          <circle cx="26" cy="30" r="5" fill="#FFFFFF" stroke="#92400E" strokeWidth="2.4" />
          <circle cx="38" cy="30" r="5" fill="#FFFFFF" stroke="#92400E" strokeWidth="2.4" />
          <circle cx="26" cy="30" r="2" fill="#0F172A" />
          <circle cx="38" cy="30" r="2" fill="#0F172A" />
          <path d="M29 37c2 1.8 4 1.8 6 0" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
          <rect x="22" y="45" width="20" height="11" rx="5.5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="2.2" />
        </svg>
      ) : (
        <img
          src={ZENO_ASSET_PATH}
          alt="Robot Zeno"
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="h-full w-full object-contain object-center select-none"
        />
      )}
    </div>
  );
};
