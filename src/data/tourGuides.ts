import {
  BarChart3,
  BookOpen,
  FileText,
  Home,
  Megaphone,
  PiggyBank,
  ReceiptText,
  Users,
  Wallet,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { AppTab, ParentTab, TreasurerTab } from '../types/journal';
import { MoneyBagIcon } from '../components/MoneyBagIcon';

export interface TourStep {
  id: string;
  selector: string;
  title: string;
  description: string;
  tab?: AppTab | ParentTab | TreasurerTab;
  padding?: number;
}

export interface TourGuide {
  id: string;
  role: 'guru' | 'ibu' | 'bendahara';
  title: string;
  shortDesc: string;
  icon: ComponentType<{ className?: string }>;
  targetTab: AppTab | ParentTab | TreasurerTab;
  comingSoon?: boolean;
  openAnnouncementModal?: boolean;
  steps: TourStep[];
}

export const GURU_TOUR_GUIDES: TourGuide[] = [
  {
    id: 'guru-beranda',
    role: 'guru',
    title: 'Panduan Beranda',
    shortDesc: 'Ringkasan kelas, kirim massal, catatan cepat & biodata siswa.',
    icon: Home,
    targetTab: 'beranda',
    steps: [
      {
        id: 'guru-beranda-hero',
        selector: '[data-tour="guru-hero-card"]',
        title: 'Ringkasan Kelas Hari Ini',
        description:
          'Di kartu utama ini, semua anak otomatis berstatus Baik & Ceria agar Ibu/Bapak Guru hemat waktu. Angka baik, catatan khusus, dan tidak hadir akan berubah otomatis.',
        tab: 'beranda',
      },
      {
        id: 'guru-beranda-send',
        selector: '[data-tour="guru-send-mass-btn"]',
        title: 'Kirim Massal Laporan',
        description:
          'Sudah selesai mengecek kondisi anak? Ketuk tombol ini untuk mengirim seluruh jurnal harian kelas sekaligus ke Portal Wali Murid.',
        tab: 'beranda',
      },
      {
        id: 'guru-beranda-toggle',
        selector: '[data-tour="guru-student-view-toggle"]',
        title: 'Ubah Tampilan Baris atau Grid 2x2',
        description:
          'Pakai tombol ikon ini untuk beralih antara tampilan daftar baris ke bawah atau kotak Grid 2x2 yang ringkas dan nyaman di layar HP.',
        tab: 'beranda',
        padding: 6,
      },
      {
        id: 'guru-siswa-search',
        selector: '[data-tour="guru-student-search"]',
        title: 'Cari Nama Anak Cepat',
        description:
          'Ketik nama panggilan atau nama lengkap anak di sini untuk langsung menemukan siswa tanpa perlu menggulung panjang.',
        tab: 'beranda',
      },
      {
        id: 'guru-siswa-card',
        selector: '[data-tour="guru-student-list"]',
        title: 'Ketuk Kartu untuk Catatan Cepat',
        description:
          'Ketuk baris atau kotak siswa hanya jika ada catatan khusus, izin, atau sakit. Kamu juga bisa menambahkan rekaman suara langsung di sana.',
        tab: 'beranda',
      },
      {
        id: 'guru-siswa-avatar',
        selector: '[data-tour="guru-student-avatar"]',
        title: 'Ketuk Foto untuk Biodata & QR Wali',
        description:
          'Ingin melihat nomor WhatsApp orang tua atau kode QR penjemputan? Cukup ketuk langsung pada foto profil anak.',
        tab: 'beranda',
        padding: 8,
      },
    ],
  },
  {
    id: 'guru-kegiatan',
    role: 'guru',
    title: 'Panduan Kegiatan',
    shortDesc: 'Tambah, edit, simulasi jam & geser jadwal sesi harian.',
    icon: BookOpen,
    targetTab: 'kegiatan',
    steps: [
      {
        id: 'guru-kegiatan-add',
        selector: '[data-tour="guru-activity-add-btn"]',
        title: 'Tambah Sesi Belajar',
        description:
          'Ketuk tombol + Tambah untuk membuat jadwal kegiatan baru lengkap dengan jam mulai, selesai, dan aspek perkembangan melalui menu dropdown.',
        tab: 'kegiatan',
        padding: 6,
      },
      {
        id: 'guru-kegiatan-sim',
        selector: '[data-tour="guru-activity-sim-time"]',
        title: 'Uji Coba Jadwal Otomatis',
        description:
          'Gunakan tombol jam ini untuk mensimulasikan tampilan sesi yang sedang Live, Selesai, atau Berikutnya. Pilih Jam Asli untuk kembali ke waktu sekarang.',
        tab: 'kegiatan',
        padding: 6,
      },
      {
        id: 'guru-kegiatan-card',
        selector: '[data-tour="guru-activity-active-card"]',
        title: 'Kartu Sesi & Edit Cepat',
        description:
          'Setiap kartu menampilkan jam, status, dan aspek belajar. Ketuk ikon pensil di sudut kanan atas kartu jika ingin mengubah isi atau jam kegiatan.',
        tab: 'kegiatan',
        padding: 0,
      },
      {
        id: 'guru-kegiatan-dots',
        selector: '[data-tour="guru-activity-dots"]',
        title: 'Navigasi Tanpa Lelah Scroll',
        description:
          'Cukup geser kartu ke kiri atau ke kanan—atau ketuk langsung titik progres ini—untuk berpindah antar sesi kegiatan dengan cepat.',
        tab: 'kegiatan',
        padding: 4,
      },
    ],
  },
  {
    id: 'guru-rekap',
    role: 'guru',
    title: 'Panduan Rekap',
    shortDesc: 'Grafik kehadiran, riwayat harian & cetak PDF mingguan.',
    icon: BarChart3,
    targetTab: 'rekap',
    steps: [
      {
        id: 'guru-rekap-tabs',
        selector: '[data-tour="guru-rekap-tabs"]',
        title: 'Pilih Rekap atau Riwayat',
        description:
          'Gunakan tab Rekap untuk melihat statistik dan grafik kehadiran, atau pindah ke tab Riwayat untuk membuka arsip laporan harian yang sudah terkirim.',
        tab: 'rekap',
        padding: 4,
      },
      {
        id: 'guru-rekap-period-summary',
        selector: '[data-tour="guru-rekap-period-summary"]',
        title: 'Filter Periode & Statistik',
        description:
          'Atur bulan, tahun, atau rentang waktu yang ingin dipantau. Tiga kartu ini otomatis merangkum jumlah anak Hadir/Baik, Catatan Khusus, dan Tidak Hadir.',
        tab: 'rekap',
        padding: 6,
      },
      {
        id: 'guru-rekap-daily',
        selector: '[data-tour="guru-rekap-chart-daily"]',
        title: 'Pantau Grafik Per Tanggal',
        description:
          'Ketuk salah satu batang tanggal untuk melihat rincian di kotak bawah, lalu tekan Lihat detail tanggal untuk membuka catatan lengkap hari tersebut.',
        tab: 'rekap',
        padding: 6,
      },
      {
        id: 'guru-rekap-weekly-pdf',
        selector: '[data-tour="guru-rekap-weekly-summary"]',
        title: 'Cetak Laporan Mingguan (PDF)',
        description:
          'Pindah ke mode Per Minggu lalu ketuk batang minggu yang diinginkan. Tekan tombol Cetak PDF untuk mencetak laporan rekap resmi ukuran A4.',
        tab: 'rekap',
        padding: 6,
      },
    ],
  },
  {
    id: 'guru-rapor',
    role: 'guru',
    title: 'Panduan Rapor',
    shortDesc: 'Kelola catatan capaian dan laporan rapor anak.',
    icon: FileText,
    targetTab: 'rapor',
    steps: [
      {
        id: 'guru-rapor-selector',
        selector: '[data-tour="guru-rapor-selector"]',
        title: 'Pilih Siswa & Periode Rapor',
        description:
          'Pilih semester yang sedang berjalan lalu ketuk nama siswa yang ingin Anda isi atau tinjau catatan rapor perkembangannya.',
        tab: 'rapor',
        padding: 6,
      },
      {
        id: 'guru-rapor-summary',
        selector: '[data-tour="guru-rapor-summary"]',
        title: 'Catat Capaian Anak',
        description:
          'Periksa rangkuman otomatis atau lengkapi deskripsi perkembangan anak berdasarkan catatan harian yang sudah terkumpul selama satu semester.',
        tab: 'rapor',
        padding: 6,
      },
      {
        id: 'guru-rapor-narrative',
        selector: '[data-tour="guru-rapor-narrative"]',
        title: 'Tambahkan Pesan Wali Kelas',
        description:
          'Tulis apresiasi dan saran hangat untuk orang tua agar mereka lebih mudah mendampingi tumbuh kembang ananda di rumah.',
        tab: 'rapor',
        padding: 4,
      },
      {
        id: 'guru-rapor-actions',
        selector: '[data-tour="guru-rapor-actions"]',
        title: 'Cetak & Bagikan Rapor',
        description:
          'Jika semua catatan sudah lengkap, gunakan tombol ini untuk meninjau tampilan resmi rapor, mencetak ke PDF, atau membagikannya ke Portal Ibu/Wali.',
        tab: 'rapor',
        padding: 6,
      },
    ],
  },
  {
    id: 'guru-kelas',
    role: 'guru',
    title: 'Panduan Kelas',
    shortDesc: 'Pengaturan profil kelas, tim pengajar & akses PIN guru.',
    icon: Users,
    targetTab: 'profil',
    steps: [
      {
        id: 'guru-kelas-school',
        selector: '[data-tour="guru-kelas-school"]',
        title: 'Atur Identitas Kelas',
        description:
          'Di sini Anda bisa memeriksa atau memperbarui nama kelompok belajar (seperti Kel. Bintang Kejora) beserta Tahun Ajaran yang sedang aktif.',
        tab: 'profil',
        padding: 4,
      },
      {
        id: 'guru-kelas-teachers',
        selector: '[data-tour="guru-kelas-teachers"]',
        title: 'Kelola Tim Pengajar',
        description:
          'Tambahkan nama guru, atur peran sebagai Guru Pengajar atau Guru Pendamping lewat dropdown, atau hapus guru jika ada pergantian.',
        tab: 'profil',
        padding: 4,
      },
      {
        id: 'guru-kelas-security',
        selector: '[data-tour="guru-kelas-security"]',
        title: 'Kunci PIN & No. WA Wali Kelas',
        description:
          'Aktifkan Kunci PIN 6 digit agar Mode Guru lebih aman dari ketukan tak sengaja. Isi juga No. Telp WhatsApp Wali Kelas sebagai kontak resmi kelas.',
        tab: 'profil',
        padding: 4,
      },
      {
        id: 'guru-kelas-save',
        selector: '[data-tour="guru-kelas-save"]',
        title: 'Simpan Semua Pengaturan',
        description:
          'Jangan lupa tekan tombol ini setiap selesai mengubah data kelas, daftar guru, atau nomor WhatsApp wali kelas agar semua perubahan tersimpan.',
        tab: 'profil',
        padding: 6,
      },
    ],
  },
  {
    id: 'guru-pengumuman',
    role: 'guru',
    title: 'Panduan Pengumuman',
    shortDesc: 'Buat, edit & hapus info resmi untuk wali murid.',
    icon: Megaphone,
    targetTab: 'beranda',
    steps: [
      {
        id: 'guru-pengumuman-header-btn',
        selector: '[data-tour="guru-announcement-btn"]',
        title: 'Buka Pengumuman Kelas',
        description:
          'Kapan saja ingin mengirim info ke orang tua, cukup ketuk ikon pengeras suara ini dari halaman mana pun.',
        tab: 'beranda',
        padding: 6,
      },
      {
        id: 'guru-pengumuman-form',
        selector: '[data-tour="guru-announcement-form"]',
        title: 'Tulis Info untuk Wali Murid',
        description:
          'Isi judul yang jelas, pilih kategori (Penting, Kegiatan, Libur, atau Umum), lalu tulis pesan lengkap untuk orang tua di kelas Anda.',
        tab: 'beranda',
        padding: 6,
      },
      {
        id: 'guru-pengumuman-submit',
        selector: '[data-tour="guru-announcement-submit"]',
        title: 'Terbitkan Langsung',
        description:
          'Ketuk tombol ini untuk menerbitkan pesan. Pengumuman akan langsung tampil di Papan Pengumuman pada Portal Ibu/Wali.',
        tab: 'beranda',
        padding: 6,
      },
      {
        id: 'guru-pengumuman-list',
        selector: '[data-tour="guru-announcement-list"]',
        title: 'Kelola Pengumuman Aktif',
        description:
          'Ingin merevisi atau menghapus pengumuman lama? Gunakan ikon pensil untuk mengubah isi pesan, atau ikon tempat sampah untuk menghapusnya.',
        tab: 'beranda',
        padding: 6,
      },
    ],
  },
];

export const IBU_TOUR_GUIDES: TourGuide[] = [
  {
    id: 'ibu-beranda',
    role: 'ibu',
    title: 'Panduan Beranda',
    shortDesc: 'Kabar harian, absensi & pengumuman',
    icon: Home,
    targetTab: 'beranda',
    steps: [
      {
        id: 'ibu-beranda-hero',
        selector: '[data-tour="ibu-hero-card"]',
        title: 'Kartu Status Harian Anak',
        description:
          'Di sini Ayah/Bunda bisa langsung melihat status kehadiran hari ini beserta aspek pembelajaran yang sedang dijalani ananda di kelas.',
        tab: 'beranda',
      },
      {
        id: 'ibu-beranda-chart',
        selector: '[data-tour="ibu-attendance-chart"]',
        title: 'Grafik Kehadiran Interaktif',
        description:
          'Pilih mode Per Bulan lalu ketuk salah satu batang minggu yang terisi untuk melihat rincian kehadiran harian dan catatan dari Bu Guru.',
        tab: 'beranda',
      },
      {
        id: 'ibu-beranda-announce',
        selector: '[data-tour="ibu-announcement-board"]',
        title: 'Papan Pengumuman Sekolah',
        description:
          'Semua pengumuman penting, jadwal kegiatan, dan info libur dari guru tersaji rapi di sini. Ketuk kartu pengumuman untuk membaca isi lengkapnya.',
        tab: 'beranda',
      },
    ],
  },
  {
    id: 'ibu-kegiatan',
    role: 'ibu',
    title: 'Panduan Kegiatan',
    shortDesc: 'Jadwal live & 4 aspek perkembangan',
    icon: BookOpen,
    targetTab: 'kegiatan',
    steps: [
      {
        id: 'ibu-kegiatan-live',
        selector: '[data-tour="ibu-kegiatan-live"]',
        title: 'Tumpukan Kartu Jadwal Live',
        description:
          'Geser kartu ke atas atau bawah untuk menelusuri seluruh sesi belajar hari ini. Sesi yang sedang berlangsung dilengkapi hitung mundur waktu.',
        tab: 'kegiatan',
      },
      {
        id: 'ibu-kegiatan-summary',
        selector: '[data-tour="ibu-kegiatan-summary"]',
        title: 'Ringkasan Perkembangan 2x2',
        description:
          'Baca narasi santun dari Bu Guru serta ringkasan 4 aspek utama ananda: Komunikasi, Emosi, Motorik, dan Kognitif dalam kotak 2x2 yang mudah dipindai.',
        tab: 'kegiatan',
      },
    ],
  },
  {
    id: 'ibu-tabungan',
    role: 'ibu',
    title: 'Panduan Tabungan',
    shortDesc: 'Saldo, riwayat & cetak mutasi',
    icon: PiggyBank,
    targetTab: 'tabungan',
    steps: [
      {
        id: 'ibu-tabungan-balance',
        selector: '[data-tour="ibu-tabungan-balance"]',
        title: 'Total Saldo Tabungan Ceria',
        description:
          'Kartu utama menampilkan total saldo aktif ananda saat ini lengkap dengan akumulasi setoran dan penarikan.',
        tab: 'tabungan',
      },
      {
        id: 'ibu-tabungan-recap',
        selector: '[data-tour="ibu-tabungan-recap"]',
        title: 'Rekapan Arus Kas Periode',
        description:
          'Pilih Minggu Ini, Bulan Ini, atau Tahun Ini untuk memantau ringkasan setoran, penarikan, serta pertumbuhan bersih tabungan ananda.',
        tab: 'tabungan',
      },
      {
        id: 'ibu-tabungan-history',
        selector: '[data-tour="ibu-tabungan-history"]',
        title: 'Riwayat & Cetak Bukti Mutasi',
        description:
          'Saring transaksi sesuai jenisnya, lalu ketuk salah satu baris mutasi untuk membuka rincian dan mencetak bukti resmi.',
        tab: 'tabungan',
      },
    ],
  },
  {
    id: 'ibu-rapor',
    role: 'ibu',
    title: 'Panduan Rapor',
    shortDesc: 'Laporan capaian & perkembangan anak',
    icon: FileText,
    targetTab: 'rapor',
    steps: [
      {
        id: 'ibu-rapor-filter',
        selector: '[data-tour="ibu-rapor-filter"]',
        title: 'Pilih Periode Rapor',
        description:
          'Pilih bulan dan tahun laporan di sini untuk meninjau arsip catatan narasi perkembangan ananda dari Bu Guru.',
        tab: 'rapor',
        padding: 6,
      },
      {
        id: 'ibu-rapor-card',
        selector: '[data-tour="ibu-rapor-card"]',
        title: 'Baca & Cetak Rapor Bulanan',
        description:
          'Ketuk Baca Rapor untuk membaca narasi perkembangan secara penuh atau tekan Cetak PDF untuk menyimpan arsip resmi ananda.',
        tab: 'rapor',
        padding: 6,
      },
      {
        id: 'ibu-rapor-archive',
        selector: '[data-tour="ibu-rapor-archive"]',
        title: 'Akses Cepat Periode Terbaru',
        description:
          'Gunakan daftar ini untuk berpindah cepat melihat arsip laporan perkembangan ananda pada bulan-bulan sebelumnya.',
        tab: 'rapor',
        padding: 6,
      },
    ],
  },
  {
    id: 'ibu-administrasi',
    role: 'ibu',
    title: 'Panduan Administrasi',
    shortDesc: 'Tagihan SPP & kuitansi pembayaran',
    icon: Wallet,
    targetTab: 'keuangan',
    steps: [
      {
        id: 'ibu-keuangan-filter',
        selector: '[data-tour="ibu-keuangan-header"]',
        title: 'Saring Riwayat Tagihan',
        description:
          'Gunakan filter Semua, Tagihan, atau Lunas untuk memantau status pembayaran SPP ananda dengan cepat.',
        tab: 'keuangan',
        padding: 6,
      },
      {
        id: 'ibu-keuangan-info-bayar',
        selector: '[data-tour="btn-info-bayar"]',
        title: 'Ketuk Tombol "Info Bayar"',
        description:
          'Ketuk tombol Info Bayar untuk membuka jendela rincian tagihan, tanggal jatuh tempo, dan petunjuk pembayaran SPP.',
        tab: 'keuangan',
        padding: 6,
      },
      {
        id: 'ibu-keuangan-kuitansi',
        selector: '[data-tour="btn-kuitansi-lunas"]',
        title: 'Ketuk Tombol "Kuitansi"',
        description:
          'Pada bulan yang sudah lunas, ketuk tombol Kuitansi untuk membuka dan mencetak bukti pelunasan SPP resmi.',
        tab: 'keuangan',
        padding: 6,
      },
    ],
  },
];

export const BENDAHARA_TOUR_GUIDES: TourGuide[] = [
  {
    id: 'bendahara-beranda',
    role: 'bendahara',
    title: 'Panduan Beranda',
    shortDesc: 'Ringkasan kas masuk & aksi cepat bendahara',
    icon: Home,
    targetTab: 'beranda',
    steps: [
      {
        id: 'bendahara-beranda-hero',
        selector: '[data-tour="bendahara-hero"]',
        title: 'Total Kas Masuk & Aksi Cepat',
        description:
          'Pantau gabungan pemasukan SPP lunas dan setoran tabungan bulan ini, lalu gunakan tombol + Catat Tabungan atau Verifikasi SPP langsung dari sini.',
        tab: 'beranda',
      },
      {
        id: 'bendahara-beranda-stats',
        selector: '[data-tour="bendahara-stats"]',
        title: 'Statistik 2x2 & Mutasi Terbaru',
        description:
          'Empat kartu ini merangkum jumlah SPP lunas, tagihan menunggu bayar, total saldo tabungan kelas, serta transaksi hari ini.',
        tab: 'beranda',
      },
    ],
  },
  {
    id: 'bendahara-spp',
    role: 'bendahara',
    title: 'Panduan Administrasi',
    shortDesc: 'Kelola tagihan massal, verifikasi lunas & kuitansi',
    icon: Wallet,
    targetTab: 'spp',
    steps: [
      {
        id: 'bendahara-spp-controls',
        selector: '[data-tour="bendahara-spp-controls"]',
        title: 'Filter, Cari & Buat Tagihan',
        description:
          'Saring status Semua, Belum Lunas, atau Lunas per bulan dan kelas, cari nama siswa, atau ketuk + Buat Tagihan untuk menerbitkan tagihan massal maupun perorangan.',
        tab: 'spp',
      },
      {
        id: 'bendahara-spp-list',
        selector: '[data-tour="bendahara-spp-list"]',
        title: 'Tandai Lunas, Pengingat WA & Kuitansi',
        description:
          'Ketuk Tandai Lunas untuk memverifikasi pembayaran satu kali ketuk, kirim pengingat WhatsApp, atau cetak kuitansi resmi yang langsung tersinkron ke Portal Wali.',
        tab: 'spp',
      },
    ],
  },
  {
    id: 'bendahara-tabungan',
    role: 'bendahara',
    title: 'Panduan Tabungan',
    shortDesc: 'Catat setoran, penarikan & cetak mutasi A4',
    icon: MoneyBagIcon,
    targetTab: 'tabungan',
    steps: [
      {
        id: 'bendahara-tabungan-summary',
        selector: '[data-tour="bendahara-tabungan-summary"]',
        title: 'Total Saldo Tabungan Kelas',
        description:
          'Kartu ini menampilkan akumulasi saldo tabungan seluruh murid beserta tombol + Input Mutasi untuk mencatat setoran atau penarikan baru.',
        tab: 'tabungan',
      },
      {
        id: 'bendahara-tabungan-list',
        selector: '[data-tour="bendahara-tabungan-list"]',
        title: 'Daftar Saldo & Buku Mutasi Anak',
        description:
          'Ketuk nama siswa untuk melihat riwayat transaksi lengkap, mencatat mutasi cepat, atau mencetak buku mutasi A4 resmi.',
        tab: 'tabungan',
      },
    ],
  },
  {
    id: 'bendahara-laporan',
    role: 'bendahara',
    title: 'Panduan Laporan',
    shortDesc: 'Grafik arus kas mingguan & cetak PDF A4',
    icon: BarChart3,
    targetTab: 'laporan',
    steps: [
      {
        id: 'bendahara-laporan-filter',
        selector: '[data-tour="bendahara-laporan-filter"]',
        title: 'Filter Periode & Ringkasan Kas',
        description:
          'Pilih bulan dan tahun laporan untuk memantau Total SPP Masuk, Total Setoran Tabungan, serta Total Penarikan dalam periode berjalan.',
        tab: 'laporan',
      },
      {
        id: 'bendahara-laporan-chart',
        selector: '[data-tour="bendahara-laporan-chart"]',
        title: 'Grafik Mingguan & Cetak PDF (A4)',
        description:
          'Ketuk batang minggu untuk melihat rincian pemasukan, lalu tekan Cetak Laporan PDF (A4) untuk mencetak laporan resmi sekolah.',
        tab: 'laporan',
      },
    ],
  },
  {
    id: 'bendahara-riwayat',
    role: 'bendahara',
    title: 'Panduan Riwayat',
    shortDesc: 'Arsip mutasi SPP & tabungan kronologis',
    icon: ReceiptText,
    targetTab: 'riwayat',
    steps: [
      {
        id: 'bendahara-riwayat-filter',
        selector: '[data-tour="bendahara-riwayat-filter"]',
        title: 'Saring Arsip Mutasi Kas',
        description:
          'Gunakan filter kategori (Semua, SPP, Tabungan), kolom pencarian nama siswa, atau filter bulan untuk menemukan transaksi dengan cepat.',
        tab: 'riwayat',
      },
      {
        id: 'bendahara-riwayat-list',
        selector: '[data-tour="bendahara-riwayat-list"]',
        title: 'Rincian & Kuitansi Pembayaran',
        description:
          'Ketuk salah satu baris mutasi untuk melihat jendela rincian lengkap atau membuka kuitansi resmi pelunasan SPP.',
        tab: 'riwayat',
      },
    ],
  },
];

export const TOUR_GUIDE_ICON_MAP = {
  FileText,
};
