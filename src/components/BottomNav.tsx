import React from 'react';
import { BookOpen, ClipboardList, FileText, Home, Megaphone } from 'lucide-react';
import { AppTab } from '../types/journal';

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
}) => {
  const tabs: {
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'kegiatan', label: 'Kegiatan', icon: BookOpen },
    { id: 'rekap', label: 'Rekap', icon: ClipboardList },
    { id: 'rapor', label: 'Rapor', icon: FileText },
    { id: 'pengumuman', label: 'Pengumuman', icon: Megaphone },
  ];

  const activeIndex = tabs.findIndex((tab) => tab.id === activeTab);

  return (
    <nav
      aria-label="Navigasi Utama"
      className="print:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/20 bg-gradient-to-r from-[#5B9BD5] via-[#9B8AD6] to-[#F27D9E] dark:border-purple-900/50 dark:from-slate-800 dark:via-purple-950/85 dark:to-rose-950/75 pb-[env(safe-area-inset-bottom)] shadow-lg not-italic transition-colors"
    >
      <div className="mx-auto max-w-5xl px-1.5 sm:px-4">
        <div className="relative grid h-16 grid-cols-5 items-center gap-0.5 sm:gap-1">
          {/* Indikator garis aktif meluncur halus */}
          {activeIndex >= 0 && (
            <div
              aria-hidden="true"
              style={{
                width: '20%',
                transform: `translateX(${activeIndex * 100}%)`,
              }}
              className="pointer-events-none absolute top-0 left-0 flex justify-center transition-transform duration-250 ease-out"
            >
              <span className="h-[3px] w-8 rounded-b-full bg-white shadow-[0_1px_6px_rgba(255,255,255,0.65)]" />
            </div>
          )}

          {tabs.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                data-tour={id === 'pengumuman' ? 'guru-announcement-btn' : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex min-h-[48px] flex-col items-center justify-center gap-1 px-0.5 py-1.5 transition-all duration-200 ease-out active:scale-95 ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-white/55 font-normal hover:text-white/80'
                }`}
              >
                <Icon
                  className={`h-5 w-5 transition-transform duration-200 ease-out ${
                    isActive
                      ? 'scale-110 -translate-y-0.5 stroke-[2.5]'
                      : 'scale-100 stroke-[1.9] group-hover:scale-105'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[10px] leading-tight whitespace-nowrap transition-all duration-200 ease-out ${
                    isActive ? 'opacity-100 scale-[1.03]' : 'opacity-85 scale-100'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
