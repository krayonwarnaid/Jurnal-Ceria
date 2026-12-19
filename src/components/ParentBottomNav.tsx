import React from 'react';
import { BookOpen, FileText, Home, Wallet } from 'lucide-react';
import { ParentTab } from '../types/journal';

interface ParentBottomNavProps {
  activeTab: ParentTab;
  onChangeTab: (tab: ParentTab) => void;
}

const MoneyBagIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M9 3h6l-1.5 4h-3L9 3Z" />
    <path d="M8.5 7h7" />
    <path d="M10.5 7C7.5 8.5 5 11.7 5 15.5 5 18.8 7.5 21 12 21s7-2.2 7-5.5c0-3.8-2.5-7-5.5-8.5" />
    <circle cx="12" cy="14.5" r="2.2" />
  </svg>
);

export const ParentBottomNav: React.FC<ParentBottomNavProps> = ({
  activeTab,
  onChangeTab,
}) => {
  const tabs: {
    id: ParentTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'kegiatan', label: 'Kegiatan', icon: BookOpen },
    { id: 'tabungan', label: 'Tabungan', icon: MoneyBagIcon },
    { id: 'rapor', label: 'Rapor', icon: FileText },
    { id: 'keuangan', label: 'Administrasi', icon: Wallet },
  ];

  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeTab)
  );

  return (
    <nav
      aria-label="Navigasi Portal Wali Murid"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/20 bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 dark:border-slate-700/70 dark:from-slate-900 dark:via-teal-950 dark:to-emerald-950 pb-[env(safe-area-inset-bottom)] shadow-lg not-italic transition-colors"
    >
      <div className="mx-auto max-w-5xl px-1.5 sm:px-4">
        <div className="relative grid h-16 grid-cols-5 items-center gap-0.5 sm:gap-1">
          {/* Indikator garis putih halus meluncur saat berpindah tab */}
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

          {tabs.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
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
                      ? 'scale-110 -translate-y-0.5 stroke-[2.4]'
                      : 'scale-100 stroke-[2] group-hover:scale-105'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[10px] sm:text-[11px] leading-none whitespace-nowrap transition-all duration-200 ease-out ${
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
