import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, X } from 'lucide-react';
import {
  BENDAHARA_TOUR_GUIDES,
  GURU_TOUR_GUIDES,
  IBU_TOUR_GUIDES,
  TourGuide,
} from '../data/tourGuides';
import { ZenoAvatar } from './ZenoAvatar';

interface HelpCenterModalProps {
  isOpen: boolean;
  role: 'guru' | 'ibu' | 'bendahara';
  onClose: () => void;
  onSelectGuide: (guide: TourGuide) => void;
}

interface CardPresentation {
  label: string;
  sub: string;
  cardClass: string;
  iconColorClass: string;
  iconSrc?: string;
}

const GUIDE_CARD_STYLES: Record<string, CardPresentation> = {
  'guru-beranda': {
    label: 'Beranda',
    sub: 'Ringkasan kelas & siswa',
    cardClass:
      'bg-sky-50/90 border-sky-200/70 hover:border-sky-300 dark:bg-sky-500/10 dark:border-sky-500/20 dark:hover:border-sky-400/40',
    iconColorClass: 'text-sky-600 dark:text-sky-300',
    iconSrc: '/assets/aistudio/beranda_99302696.png',
  },
  'guru-kegiatan': {
    label: 'Kegiatan',
    sub: 'Jadwal & simulasi jam',
    cardClass:
      'bg-amber-50/90 border-amber-200/70 hover:border-amber-300 dark:bg-amber-500/10 dark:border-amber-500/20 dark:hover:border-amber-400/40',
    iconColorClass: 'text-amber-600 dark:text-amber-300',
    iconSrc: '/assets/aistudio/kegiatan_89ca8212.png',
  },
  'guru-rekap': {
    label: 'Rekap',
    sub: 'Grafik & cetak PDF',
    cardClass:
      'bg-emerald-50/90 border-emerald-200/70 hover:border-emerald-300 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:hover:border-emerald-400/40',
    iconColorClass: 'text-emerald-600 dark:text-emerald-300',
    iconSrc: '/assets/aistudio/rekap_a32466da.png',
  },
  'guru-rapor': {
    label: 'Rapor',
    sub: 'Catatan capaian anak',
    cardClass:
      'bg-indigo-50/90 border-indigo-200/70 hover:border-indigo-300 dark:bg-indigo-500/10 dark:border-indigo-500/20 dark:hover:border-indigo-400/40',
    iconColorClass: 'text-indigo-600 dark:text-indigo-300',
    iconSrc: '/assets/aistudio/rapor_424f369f.png',
  },
  'guru-kelas': {
    label: 'Kelas',
    sub: 'Profil kelas & tim guru',
    cardClass:
      'bg-teal-50/90 border-teal-200/70 hover:border-teal-300 dark:bg-teal-500/10 dark:border-teal-500/20 dark:hover:border-teal-400/40',
    iconColorClass: 'text-teal-600 dark:text-teal-300',
    iconSrc: '/assets/aistudio/kelas_d479289f.png',
  },
  'guru-pengumuman': {
    label: 'Pengumuman',
    sub: 'Info resmi wali murid',
    cardClass:
      'bg-rose-50/90 border-rose-200/70 hover:border-rose-300 dark:bg-rose-500/10 dark:border-rose-500/20 dark:hover:border-rose-400/40',
    iconColorClass: 'text-rose-600 dark:text-rose-300',
    iconSrc: '/assets/aistudio/pengumuman_3bbf4900.png',
  },
  'ibu-beranda': {
    label: 'Beranda',
    sub: 'Kabar harian, absensi & pengumuman',
    cardClass:
      'bg-sky-50/90 border-sky-200/70 hover:border-sky-300 dark:bg-sky-500/10 dark:border-sky-500/20 dark:hover:border-sky-400/40',
    iconColorClass: 'text-sky-600 dark:text-sky-300',
  },
  'ibu-kegiatan': {
    label: 'Kegiatan',
    sub: 'Jadwal live & 4 aspek perkembangan',
    cardClass:
      'bg-amber-50/90 border-amber-200/70 hover:border-amber-300 dark:bg-amber-500/10 dark:border-amber-500/20 dark:hover:border-amber-400/40',
    iconColorClass: 'text-amber-600 dark:text-amber-300',
  },
  'ibu-tabungan': {
    label: 'Tabungan',
    sub: 'Saldo, riwayat & cetak mutasi',
    cardClass:
      'bg-emerald-50/90 border-emerald-200/70 hover:border-emerald-300 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:hover:border-emerald-400/40',
    iconColorClass: 'text-emerald-600 dark:text-emerald-300',
  },
  'ibu-rapor': {
    label: 'Rapor',
    sub: 'Laporan capaian & perkembangan anak',
    cardClass:
      'bg-indigo-50/90 border-indigo-200/70 hover:border-indigo-300 dark:bg-indigo-500/10 dark:border-indigo-500/20 dark:hover:border-indigo-400/40',
    iconColorClass: 'text-indigo-600 dark:text-indigo-300',
  },
  'ibu-administrasi': {
    label: 'Administrasi',
    sub: 'Tagihan SPP & kuitansi pembayaran',
    cardClass:
      'bg-rose-50/90 border-rose-200/70 hover:border-rose-300 dark:bg-rose-500/10 dark:border-rose-500/20 dark:hover:border-rose-400/40',
    iconColorClass: 'text-rose-600 dark:text-rose-300',
  },
  'bendahara-beranda': {
    label: 'Beranda',
    sub: 'Ringkasan kas masuk & aksi cepat',
    cardClass:
      'bg-sky-50/90 border-sky-200/70 hover:border-sky-300 dark:bg-sky-500/10 dark:border-sky-500/20 dark:hover:border-sky-400/40',
    iconColorClass: 'text-sky-600 dark:text-sky-300',
  },
  'bendahara-spp': {
    label: 'Administrasi',
    sub: 'Tagihan SPP, verifikasi & kuitansi',
    cardClass:
      'bg-emerald-50/90 border-emerald-200/70 hover:border-emerald-300 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:hover:border-emerald-400/40',
    iconColorClass: 'text-emerald-600 dark:text-emerald-300',
  },
  'bendahara-tabungan': {
    label: 'Tabungan',
    sub: 'Setoran, penarikan & mutasi siswa',
    cardClass:
      'bg-teal-50/90 border-teal-200/70 hover:border-teal-300 dark:bg-teal-500/10 dark:border-teal-500/20 dark:hover:border-teal-400/40',
    iconColorClass: 'text-teal-600 dark:text-teal-300',
  },
  'bendahara-laporan': {
    label: 'Laporan',
    sub: 'Grafik arus kas & cetak PDF A4',
    cardClass:
      'bg-indigo-50/90 border-indigo-200/70 hover:border-indigo-300 dark:bg-indigo-500/10 dark:border-indigo-500/20 dark:hover:border-indigo-400/40',
    iconColorClass: 'text-indigo-600 dark:text-indigo-300',
  },
  'bendahara-riwayat': {
    label: 'Riwayat',
    sub: 'Arsip mutasi SPP & tabungan kronologis',
    cardClass:
      'bg-amber-50/90 border-amber-200/70 hover:border-amber-300 dark:bg-amber-500/10 dark:border-amber-500/20 dark:hover:border-amber-400/40',
    iconColorClass: 'text-amber-600 dark:text-amber-300',
  },
};

export const HelpCenterModal: React.FC<HelpCenterModalProps> = ({
  isOpen,
  role,
  onClose,
  onSelectGuide,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const guides =
    role === 'guru'
      ? GURU_TOUR_GUIDES
      : role === 'bendahara'
        ? BENDAHARA_TOUR_GUIDES
        : IBU_TOUR_GUIDES;
  const portalLabel =
    role === 'guru'
      ? 'Portal Guru'
      : role === 'bendahara'
        ? 'Portal Bendahara'
        : 'Portal Ibu';

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3.5 dark:bg-slate-950/75 not-italic"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-center-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-card-enter relative z-[110] w-full max-w-md overflow-hidden rounded-3xl border border-white/80 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95 not-italic">
        {/* 1. Header Ceria dengan Maskot Zeno */}
        <div className="relative overflow-hidden border-b border-purple-100/80 bg-gradient-to-br from-sky-50 via-purple-50 to-rose-50 px-4 py-3.5 dark:border-slate-700/80 dark:from-slate-800/90 dark:via-purple-950/55 dark:to-rose-950/45">
          {/* Hiasan lingkaran blur pastel sudut */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-6 -top-6 h-20 w-20 rounded-full bg-sky-200/45 blur-xl dark:bg-sky-500/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full bg-emerald-200/45 blur-xl dark:bg-teal-500/10"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pusat Bantuan"
            className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-xs transition-colors hover:bg-white hover:text-slate-800 active:scale-95 dark:bg-slate-800/90 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="relative z-10 flex items-center gap-3 pr-8">
            <ZenoAvatar
              sizeClass="w-16 h-16"
              variant="portrait"
              floating
              className="drop-shadow-md"
            />
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-700 shadow-2xs dark:bg-slate-800/90 dark:text-purple-200">
                <span>Pusat Bantuan</span>
                <span aria-hidden="true">&bull;</span>
                <span>{portalLabel}</span>
              </span>
              <h2
                id="help-center-title"
                className="mt-1 text-[15px] font-bold leading-snug text-slate-900 dark:text-white"
              >
                Panduan Halaman apa yang Mau Saya Bantu?
              </h2>
              <p className="mt-0.5 text-xs font-medium leading-snug text-slate-600 dark:text-slate-300">
                Pilih halaman, Zeno siap memandu!
              </p>
            </div>
          </div>
        </div>

        {/* 2. Daftar Baris 1 Kolom Pastel Tanpa Scrollbar */}
        <div className="flex flex-col gap-2 px-4 py-3.5">
          {guides.map((guide) => {
            const Icon = guide.icon;
            const style = GUIDE_CARD_STYLES[guide.id] ?? {
              label: guide.title,
              sub: guide.shortDesc,
              cardClass:
                'bg-teal-50/90 border-teal-200/70 hover:border-teal-300 dark:bg-teal-500/10 dark:border-teal-500/20 dark:hover:border-teal-400/40',
              iconColorClass: 'text-teal-600 dark:text-teal-300',
            };

            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => onSelectGuide(guide)}
                className={`group flex items-center gap-3.5 rounded-2xl px-3.5 py-2.5 border transition-all active:scale-[0.98] hover:shadow-md not-italic ${style.cardClass}`}
              >
                {style.iconSrc ? (
                  <img
                    src={style.iconSrc}
                    alt=""
                    aria-hidden="true"
                    loading="eager"
                    decoding="async"
                    className="w-9 h-9 object-contain shrink-0 drop-shadow-sm transition-transform duration-200 group-hover:scale-110"
                  />
                ) : (
                  <Icon
                    className={`w-7 h-7 shrink-0 transition-transform duration-200 group-hover:scale-110 ${style.iconColorClass}`}
                    aria-hidden="true"
                  />
                )}

                <div className="flex-1 min-w-0 text-left">
                  <p className="text-sm font-bold leading-tight text-slate-800 dark:text-slate-100 truncate">
                    {style.label}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {style.sub}
                  </p>
                </div>

                <ChevronRight
                  className={`w-4 h-4 shrink-0 opacity-60 transition-transform duration-200 group-hover:translate-x-0.5 ${style.iconColorClass}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* 3. Footer Mini */}
        <p className="px-4 pb-3 text-center text-[11px] font-medium text-slate-400 dark:text-slate-500 not-italic">
          Ketuk salah satu menu untuk memulai tur interaktif
        </p>
      </div>
    </div>,
    document.body
  );
};
