import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Crown,
  GraduationCap,
  Heart,
  ShieldCheck,
  Wallet,
} from 'lucide-react';

export type ActivePortalRole = 'guru' | 'ibu' | 'bendahara' | 'kepsek' | 'admin';

interface RoleOption {
  id: 'ibu' | 'guru' | 'bendahara' | 'kepsek' | 'admin';
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  available: boolean;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: 'ibu',
    label: 'Ibu / Wali Murid',
    description: 'Portal pantau harian anak',
    icon: Heart,
    available: true,
  },
  {
    id: 'guru',
    label: 'Guru Kelas',
    description: 'Input jurnal & presensi kelas',
    icon: GraduationCap,
    available: true,
  },
  {
    id: 'bendahara',
    label: 'Bendahara',
    description: 'SPP & tabungan sekolah',
    icon: Wallet,
    available: true,
  },
  {
    id: 'kepsek',
    label: 'Kepala Sekolah',
    description: 'Supervisi & ringkasan sekolah',
    icon: Crown,
    available: true,
  },
  {
    id: 'admin',
    label: 'Admin Utama',
    description: 'Pusat kendali & data induk',
    icon: ShieldCheck,
    available: true,
  },
];

interface RoleSwitcherDropdownProps {
  activeRole: ActivePortalRole;
  onSelectGuru: () => void;
  onSelectIbu: () => void;
  onSelectBendahara: () => void;
  onSelectKepsek: () => void;
  onSelectAdmin: () => void;
  onSelectComingSoon: (roleLabel: string) => void;
}

export const RoleSwitcherDropdown: React.FC<RoleSwitcherDropdownProps> = ({
  activeRole,
  onSelectGuru,
  onSelectIbu,
  onSelectBendahara,
  onSelectKepsek,
  onSelectAdmin,
  onSelectComingSoon,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectOption = (option: RoleOption) => {
    setIsOpen(false);
    if (option.id === 'ibu') {
      onSelectIbu();
      return;
    }
    if (option.id === 'guru') {
      onSelectGuru();
      return;
    }
    if (option.id === 'bendahara') {
      onSelectBendahara();
      return;
    }
    if (option.id === 'kepsek') {
      onSelectKepsek();
      return;
    }
    if (option.id === 'admin') {
      onSelectAdmin();
      return;
    }
    onSelectComingSoon(option.label);
  };

  return (
    <div ref={containerRef} className="relative shrink-0 not-italic">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title="Ganti Simulasi Peran"
        aria-label="Ganti Simulasi Peran"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className={`flex h-8 w-8 sm:h-[36px] sm:w-[36px] shrink-0 items-center justify-center rounded-full border bg-gradient-to-br from-sky-50 via-purple-50 to-rose-50 text-indigo-600 shadow-sm transition-all hover:from-sky-100 hover:via-purple-100 hover:to-rose-100 active:scale-[0.95] dark:from-purple-500/20 dark:via-sky-500/15 dark:to-rose-500/20 dark:text-purple-200 dark:hover:from-purple-500/30 dark:hover:to-rose-500/30 ${
          isOpen
            ? 'border-purple-400 ring-2 ring-purple-400/35 dark:border-purple-400/70 dark:ring-purple-400/30'
            : 'border-purple-200/80 dark:border-purple-500/35'
        }`}
      >
        <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Simulasi Peran (RBAC)"
          className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xl p-1.5 z-[60] not-italic"
        >
          <div className="px-2.5 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 mb-1">
            Simulasi Peran (RBAC)
          </div>

          <div className="flex flex-col gap-0.5">
            {ROLE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isActive = option.available && option.id === activeRole;

              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  onClick={() => handleSelectOption(option)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                    isActive
                      ? 'bg-purple-50 dark:bg-purple-500/15 text-indigo-700 dark:text-purple-200 font-semibold'
                      : option.available
                        ? 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/80'
                        : 'text-slate-500 hover:bg-slate-50/80 dark:text-slate-400 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                      isActive
                        ? 'bg-gradient-to-br from-sky-100 via-purple-100 to-rose-100 text-indigo-700 dark:bg-purple-500/25 dark:from-purple-500/25 dark:via-purple-500/20 dark:to-rose-500/25 dark:text-purple-200'
                        : option.available
                          ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          : 'bg-slate-100/70 text-slate-400 dark:bg-slate-800/60 dark:text-slate-500'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden={true} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs leading-tight">
                      {option.label}
                    </span>
                    <span
                      className={`block truncate text-[10px] leading-tight mt-0.5 font-normal ${
                        isActive
                          ? 'text-indigo-500/85 dark:text-purple-300/75'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {option.description}
                    </span>
                  </span>

                  {isActive ? (
                    <Check
                      className="h-4 w-4 shrink-0 text-indigo-600 dark:text-purple-300"
                      aria-hidden="true"
                    />
                  ) : !option.available ? (
                    <span className="shrink-0 rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                      Segera
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
