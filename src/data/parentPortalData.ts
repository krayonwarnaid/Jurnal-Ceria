import {
  FeePaymentRecord,
  SavingsTransaction,
  SchoolAnnouncement,
} from '../types/journal';

export const INITIAL_SAVINGS_TRANSACTIONS: SavingsTransaction[] = [
  {
    id: 'sav-1',
    date: '16/12/2026',
    type: 'deposit',
    amount: 50000,
    note: 'Setoran mingguan bersama wali kelas',
  },
  {
    id: 'sav-2',
    date: '09/12/2026',
    type: 'deposit',
    amount: 35000,
    note: 'Setoran rutin hari Rabu',
  },
  {
    id: 'sav-3',
    date: '02/12/2026',
    type: 'withdrawal',
    amount: 25000,
    note: 'Pembelian perlengkapan prakarya kelas',
  },
  {
    id: 'sav-4',
    date: '25/11/2026',
    type: 'deposit',
    amount: 50000,
    note: 'Setoran tabungan bulanan',
  },
  {
    id: 'sav-5',
    date: '18/11/2026',
    type: 'deposit',
    amount: 40000,
    note: 'Setoran awal tabungan ceria',
  },
];

export const INITIAL_FEE_PAYMENTS: FeePaymentRecord[] = [
  {
    id: 'fee-2026-12',
    periodLabel: 'Desember 2026',
    year: 2026,
    title: 'SPP Bulanan & Kegiatan Akhir Tahun',
    amount: 350000,
    status: 'pending',
    dueDate: '20/12/2026',
  },
  {
    id: 'fee-2026-11',
    periodLabel: 'November 2026',
    year: 2026,
    title: 'SPP Bulanan Kelompok B',
    amount: 300000,
    status: 'paid',
    paidDate: '05/11/2026',
    dueDate: '10/11/2026',
    receiptNumber: 'KWT-2026-1105-B1',
    paymentMethod: 'Transfer Bank BSI',
  },
  {
    id: 'fee-2026-10',
    periodLabel: 'Oktober 2026',
    year: 2026,
    title: 'SPP Bulanan & Outing Class Kebun',
    amount: 375000,
    status: 'paid',
    paidDate: '04/10/2026',
    dueDate: '10/10/2026',
    receiptNumber: 'KWT-2026-1004-B1',
    paymentMethod: 'QRIS Sekolah',
  },
  {
    id: 'fee-2026-09',
    periodLabel: 'September 2026',
    year: 2026,
    title: 'SPP Bulanan Kelompok B',
    amount: 300000,
    status: 'paid',
    paidDate: '06/09/2026',
    dueDate: '10/09/2026',
    receiptNumber: 'KWT-2026-0906-B1',
    paymentMethod: 'Transfer Bank Mandiri',
  },
  {
    id: 'fee-2026-08',
    periodLabel: 'Agustus 2026',
    year: 2026,
    title: 'SPP Bulanan & Lomba Kemerdekaan',
    amount: 325000,
    status: 'paid',
    paidDate: '05/08/2026',
    dueDate: '10/08/2026',
    receiptNumber: 'KWT-2026-0805-B1',
    paymentMethod: 'Tunai di Tata Usaha',
  },
];

export const TEACHER_WHATSAPP_NUMBER = '6281234567890';

export const INITIAL_SCHOOL_ANNOUNCEMENTS: SchoolAnnouncement[] = [
  {
    id: 'ann-rapor-ganjil',
    title: 'Pembagian Rapor Semester Ganjil',
    summary: 'Pengambilan rapor oleh Ayah/Bunda di ruang kelas masing-masing pukul 08.30 – 11.00 WIB.',
    content:
      'Dengan hormat, kami mengundang Ayah/Bunda untuk hadir pada kegiatan pembagian rapor semester ganjil Tahun Ajaran 2026/2027. Mohon hadir sesuai sesi kelas agar guru dapat menyampaikan perkembangan ananda secara nyaman dan pribadi.',
    date: '18/12/2026',
    eventDate: '22 Des 2026',
    category: 'penting',
    sender: 'Kepala Sekolah',
    isPinned: true,
  },
  {
    id: 'ann-pentas-seni',
    title: 'Pentas Seni & Pameran Karya Anak',
    summary: 'Ananda mengenakan seragam olahraga ceria dan diharapkan hadir pukul 07.30 WIB.',
    content:
      'Dalam rangka menutup semester ganjil, sekolah mengadakan Pentas Seni kecil dan pameran hasil karya prakarya anak-anak di halaman sekolah. Ayah/Bunda dipersilakan membawa kamera atau ponsel untuk mengabadikan momen penampilan ananda.',
    date: '16/12/2026',
    eventDate: '21 Des 2026',
    category: 'kegiatan',
    sender: 'Wali Kelas',
  },
  {
    id: 'ann-libur-semester',
    title: 'Jadwal Libur Akhir Tahun & Awal Semester',
    summary: 'Libur sekolah berlangsung 24 Des 2026 – 04 Jan 2027, masuk kembali Selasa 05 Jan 2027.',
    content:
      'Kegiatan belajar mengajar libur mulai Kamis, 24 Desember 2026 hingga Senin, 4 Januari 2027. Sekolah akan kembali aktif pada Selasa, 5 Januari 2027 dengan jadwal seperti biasa. Selamat berlibur bersama keluarga tercinta.',
    date: '14/12/2026',
    eventDate: '24 Des – 04 Jan',
    category: 'libur',
    sender: 'Tata Usaha Sekolah',
  },
  {
    id: 'ann-bekal-sehat',
    title: 'Pengingat Bekal Sehat & Botol Minum',
    summary: 'Mohon beri label nama pada kotak makan, sendok, serta botol minum ananda setiap hari.',
    content:
      'Untuk mendukung pembiasaan hidup sehat dan mengurangi risiko tertukar di kelas, mohon Ayah/Bunda menuliskan nama lengkap ananda pada kotak bekal dan botol minum, serta membawa bekal bergizi seimbang tanpa kemasan berlebihan.',
    date: '10/12/2026',
    category: 'info',
    sender: 'Tim Guru PAUD/TK',
  },
];

