import {
  AbsentReason,
  QuickTagGroup,
  ScheduleItem,
  SchoolProfileConfig,
  StudentRecord,
} from '../types/journal';

export const SCHOOL_NAME = 'TK. HARAPAN BUNDA';
export const CLASS_NAME = 'Kelompok B1';
export const ACADEMIC_YEAR = '2026/2027';

export const DEFAULT_SCHOOL_PROFILE: SchoolProfileConfig = {
  schoolName: SCHOOL_NAME,
  className: CLASS_NAME,
  academicYear: ACADEMIC_YEAR,
  teachers: [
    {
      id: 'teacher-1',
      name: 'Ibu Sari',
      role: 'Wali Kelas',
    },
  ],
  pinLockEnabled: false,
  teacherPin: '',
  adminContact: '',
};

export const ACTIVITY_ASPECT_OPTIONS: string[] = [
  'Agama & Budi Pekerti',
  'Motorik Halus',
  'Motorik Kasar',
  'Kognitif & Berhitung',
  'Bahasa & Cerita',
  'Sosial-Emosional',
  'Seni & Kreativitas',
];

export const INITIAL_SCHEDULE_ITEMS: ScheduleItem[] = [
  {
    id: 'sch-1',
    startTime: '07:30',
    endTime: '08:00',
    title: 'Penyambutan & Doa Pagi',
    aspect: 'Agama & Budi Pekerti',
  },
  {
    id: 'sch-2',
    startTime: '08:00',
    endTime: '08:45',
    title: 'Senam & Bermain Halaman',
    aspect: 'Motorik Kasar',
  },
  {
    id: 'sch-3',
    startTime: '08:45',
    endTime: '09:15',
    title: 'Cuci Tangan & Snack Bersama',
    aspect: 'Sosial-Emosional',
  },
  {
    id: 'sch-4',
    startTime: '09:15',
    endTime: '10:00',
    title: 'Mewarnai & Menggunting Bentuk',
    aspect: 'Motorik Halus',
  },
  {
    id: 'sch-5',
    startTime: '10:00',
    endTime: '10:30',
    title: 'Mendongeng & Tanya Jawab',
    aspect: 'Bahasa & Cerita',
  },
  {
    id: 'sch-6',
    startTime: '10:30',
    endTime: '11:00',
    title: 'Penutup & Persiapan Pulang',
    aspect: 'Agama & Budi Pekerti',
  },
];

export const QUICK_TAG_GROUPS: QuickTagGroup[] = [
  {
    category: 'Sosial-Komunikasi',
    tags: [
      'Aktif Berinteraksi',
      'Mau Berbagi',
      'Berani Bercerita',
      'Perlu Didampingi',
    ],
  },
  {
    category: 'Emosi',
    tags: ['Ceria', 'Sempat Menangis', 'Mudah Lelah', 'Aktif Bermain'],
  },
  {
    category: 'Motorik',
    tags: ['Pegang Pensil Mantap', 'Gunting/Tempel Rapi', 'Perlu Latihan Motorik'],
  },
  {
    category: 'Kognitif',
    tags: ['Fokus Sangat Baik', 'Cepat Tangkap', 'Butuh Bimbingan Ekstra'],
  },
];

export const ABSENT_REASON_OPTIONS: {
  value: AbsentReason;
  label: string;
  subtext: string;
  badgeClass: string;
  activeButtonClass: string;
}[] = [
  {
    value: 'sakit',
    label: 'Sakit',
    subtext: 'Tidak hadir (Sakit)',
    badgeClass:
      'border border-rose-300/80 bg-rose-200/85 text-rose-950 dark:border-rose-700/70 dark:bg-rose-950/70 dark:text-rose-200',
    activeButtonClass:
      'border-rose-400 bg-rose-100/95 text-rose-900 dark:border-rose-600 dark:bg-rose-950/80 dark:text-rose-200',
  },
  {
    value: 'izin',
    label: 'Izin',
    subtext: 'Tidak hadir (Izin)',
    badgeClass:
      'border border-sky-200/90 bg-sky-100/95 text-sky-800 dark:border-sky-700/70 dark:bg-sky-950/70 dark:text-sky-200',
    activeButtonClass:
      'border-sky-400 bg-sky-100/95 text-sky-900 dark:border-sky-600 dark:bg-sky-950/80 dark:text-sky-200',
  },
  {
    value: 'tanpa_keterangan',
    label: 'Tanpa Keterangan',
    subtext: 'Tidak hadir (Tanpa keterangan)',
    badgeClass:
      'border border-slate-300/80 bg-slate-200/85 text-slate-700 dark:border-slate-600/80 dark:bg-slate-800 dark:text-slate-300',
    activeButtonClass:
      'border-slate-400 bg-slate-200/90 text-slate-900 dark:border-slate-500 dark:bg-slate-700 dark:text-slate-100',
  },
];

export function getAbsentReasonMeta(reason?: AbsentReason) {
  return (
    ABSENT_REASON_OPTIONS.find((opt) => opt.value === reason) ??
    ABSENT_REASON_OPTIONS[0]
  );
}

export function getAspectBadgeStyle(aspect: string): {
  pill: string;
  icon: string;
} {
  const lower = aspect.toLowerCase();
  if (lower.includes('motorik')) {
    return {
      pill: 'border border-sky-200/85 bg-sky-50/95 text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-200',
      icon: 'text-sky-500 dark:text-sky-400',
    };
  }
  if (lower.includes('sosial')) {
    return {
      pill: 'border border-orange-200/85 bg-orange-50/95 text-orange-900 dark:border-orange-800/70 dark:bg-orange-950/60 dark:text-orange-200',
      icon: 'text-orange-500 dark:text-orange-400',
    };
  }
  if (lower.includes('agama')) {
    return {
      pill: 'border border-emerald-200/85 bg-emerald-50/95 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200',
      icon: 'text-emerald-500 dark:text-emerald-400',
    };
  }
  if (lower.includes('bahasa')) {
    return {
      pill: 'border border-violet-200/85 bg-violet-50/95 text-violet-900 dark:border-violet-800/70 dark:bg-violet-950/60 dark:text-violet-200',
      icon: 'text-violet-500 dark:text-violet-400',
    };
  }
  if (lower.includes('kognitif')) {
    return {
      pill: 'border border-amber-200/85 bg-amber-50/95 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200',
      icon: 'text-amber-500 dark:text-amber-400',
    };
  }
  if (lower.includes('seni')) {
    return {
      pill: 'border border-rose-200/85 bg-rose-50/95 text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200',
      icon: 'text-rose-500 dark:text-rose-400',
    };
  }
  return {
    pill: 'border border-sky-200/85 bg-sky-50/95 text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-200',
    icon: 'text-sky-500 dark:text-sky-400',
  };
}

export const INITIAL_STUDENTS: StudentRecord[] = [
  {
    id: 's1',
    name: 'Aisyah',
    fullName: 'Aisyah Putri Ramadhani',
    gender: 'P',
    initials: 'AP',
    avatarTone: 'bg-sky-100 text-sky-800',
    parentName: 'Bunda Rina',
    className: 'Kel. Bintang Kejora',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's2',
    name: 'Bima',
    fullName: 'Bima Pratama Wijaya',
    gender: 'L',
    initials: 'BP',
    avatarTone: 'bg-orange-100 text-orange-800',
    parentName: 'Ayah Hendra',
    className: 'Kel. Bintang Kejora',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's3',
    name: 'Citra',
    fullName: 'Citra Lestari Kusuma',
    gender: 'P',
    initials: 'CL',
    avatarTone: 'bg-emerald-100 text-emerald-800',
    parentName: 'Bunda Sari',
    className: 'Kel. Bintang Kejora',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's4',
    name: 'Dafa',
    fullName: 'Dafa Arkananta Mahendra',
    gender: 'L',
    initials: 'DA',
    avatarTone: 'bg-violet-100 text-violet-800',
    parentName: 'Bunda Maya',
    className: 'Kel. Bintang Kejora',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's5',
    name: 'Elina',
    fullName: 'Elina Maharani Safitri',
    gender: 'P',
    initials: 'EM',
    avatarTone: 'bg-amber-100 text-amber-900',
    parentName: 'Bunda Nisa',
    className: 'Kel. Pelangi Ceria',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's6',
    name: 'Farel',
    fullName: 'Farel Nugroho Pratama',
    gender: 'L',
    initials: 'FN',
    avatarTone: 'bg-rose-100 text-rose-800',
    parentName: 'Ayah Budi',
    className: 'Kel. Pelangi Ceria',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's7',
    name: 'Gita',
    fullName: 'Gita Permata Anggraini',
    gender: 'P',
    initials: 'GP',
    avatarTone: 'bg-sky-100 text-sky-800',
    parentName: 'Bunda Dewi',
    className: 'Kel. Pelangi Ceria',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's8',
    name: 'Hanif',
    fullName: 'Hanif Ramadhan Hakim',
    gender: 'L',
    initials: 'HR',
    avatarTone: 'bg-orange-100 text-orange-800',
    parentName: 'Bunda Lina',
    className: 'Kel. Pelangi Ceria',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's9',
    name: 'Indah',
    fullName: 'Indah Kusuma Wardani',
    gender: 'P',
    initials: 'IK',
    avatarTone: 'bg-emerald-100 text-emerald-800',
    parentName: 'Bunda Yuni',
    className: 'Kel. Matahari Pagi',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's10',
    name: 'Joko',
    fullName: 'Joko Susilo Wibowo',
    gender: 'L',
    initials: 'JS',
    avatarTone: 'bg-violet-100 text-violet-800',
    parentName: 'Ayah Agus',
    className: 'Kel. Matahari Pagi',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's11',
    name: 'Kira',
    fullName: 'Kira Anindita Larasati',
    gender: 'P',
    initials: 'KA',
    avatarTone: 'bg-amber-100 text-amber-900',
    parentName: 'Bunda Tari',
    className: 'Kel. Matahari Pagi',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
  {
    id: 's12',
    name: 'Lutfi',
    fullName: 'Lutfi Hakim Firmansyah',
    gender: 'L',
    initials: 'LH',
    avatarTone: 'bg-rose-100 text-rose-800',
    parentName: 'Bunda Ratna',
    className: 'Kel. Matahari Pagi',
    status: 'good',
    tags: [],
    customNote: '',
    audioUrl: null,
    audioDuration: 0,
  },
];
