export type StudentStatus = 'good' | 'note' | 'absent';

export type AbsentReason = 'sakit' | 'izin' | 'tanpa_keterangan';

export type QuickTagCategory = 'Sosial-Komunikasi' | 'Emosi' | 'Motorik' | 'Kognitif';

export interface QuickTagGroup {
  category: QuickTagCategory;
  tags: string[];
}

export interface StudentRecord {
  id: string;
  name: string;
  nickname?: string;
  fullName: string;
  gender: 'L' | 'P';
  avatar?: string;
  photoUrl?: string;
  initials: string;
  avatarTone: string;
  parentName: string;
  parentPhone?: string;
  className?: string;
  status: StudentStatus;
  absentReason?: AbsentReason;
  tags: string[];
  customNote: string;
  audioUrl: string | null;
  audioDuration: number;
  isSimulatedAudio?: boolean;
}

export type AppTab =
  | 'beranda'
  | 'kegiatan'
  | 'rekap'
  | 'rapor'
  | 'pengumuman'
  | 'profil';

export type TeacherRole = 'Wali Kelas' | 'Guru Pendamping' | 'Guru Pengajar';

export interface ClassTeacher {
  id: string;
  name: string;
  role: TeacherRole;
}

export interface SchoolProfileConfig {
  schoolName: string;
  className: string;
  academicYear: string;
  semester?: 'Ganjil' | 'Genap';
  npsn?: string;
  address?: string;
  principalName?: string;
  teachers: ClassTeacher[];
  pinLockEnabled: boolean;
  teacherPin: string;
  adminContact: string;
}

export interface UndoToastState {
  id: string;
  message: string;
  onUndo?: () => void;
}

export interface HomeActivityConfig {
  includeHomeActivity: boolean;
  homeActivityTitle: string;
  homeActivityDesc: string;
}

export interface SubmittedReport {
  id: string;
  date: string; // DD/MM/YYYY
  timestampMs: number;
  goodCount: number;
  noteCount: number;
  absentCount: number;
  aspects: string[];
  activityTitle: string;
  includeHomeActivity?: boolean;
  homeActivityTitle?: string;
  homeActivityDesc?: string;
  students: StudentRecord[];
}

export interface ScheduleItem {
  id: string;
  startTime: string; // HH:MM (24h WIB)
  endTime: string; // HH:MM (24h WIB)
  title: string;
  aspect: string;
}

export type SimulatedTimeOption = '08:15' | '09:30' | '10:15' | null;

export interface SharedMiniReport {
  studentId: string;
  periodLabel: string;
  narrativeText: string;
  sharedAt: string; // DD/MM/YYYY
}

export type ParentTab = 'beranda' | 'kegiatan' | 'tabungan' | 'rapor' | 'keuangan';

export type TreasurerTab = 'beranda' | 'spp' | 'tabungan' | 'riwayat' | 'laporan';

export type PrincipalTab = 'beranda' | 'akademik' | 'keuangan' | 'laporan' | 'pengumuman';

export type AdminTab = 'beranda' | 'pengguna' | 'kelas' | 'keuangan' | 'pengaturan';

export interface ParentAccountConfig {
  parentName: string;
  whatsappNumber: string;
  pinLockEnabled: boolean;
  parentPin: string;
}

export interface SavingsTransaction {
  id: string;
  studentId?: string;
  studentName?: string;
  className?: string;
  date: string; // DD/MM/YYYY
  type: 'deposit' | 'withdrawal';
  amount: number;
  note: string;
}

export interface FeePaymentRecord {
  id: string;
  studentId?: string;
  studentName?: string;
  className?: string;
  periodLabel: string; // e.g., "Desember 2026"
  year: number;
  title: string;
  amount: number;
  status: 'paid' | 'pending';
  paidDate?: string;
  dueDate: string;
  receiptNumber?: string;
  paymentMethod?: string;
  note?: string;
}

export type AnnouncementCategory =
  | 'penting'
  | 'kegiatan'
  | 'libur'
  | 'administrasi'
  | 'info';

export type AnnouncementTargetAudience = 'all' | 'parent' | 'teacher';

export type AnnouncementTargetScope = 'all' | 'teachers' | 'parents' | 'class';

export type AnnouncementAuthorRole = 'kepsek' | 'admin' | 'guru';

export interface SchoolAnnouncement {
  id: string;
  title: string;
  summary: string;
  content: string;
  date: string; // DD/MM/YYYY
  eventDate?: string;
  category: AnnouncementCategory;
  targetAudience?: AnnouncementTargetAudience;
  targetScope?: AnnouncementTargetScope;
  targetClass?: string;
  authorRole?: AnnouncementAuthorRole;
  sender: string;
  isPinned?: boolean;
}

export type ManagedUserRole =
  | 'Guru'
  | 'Bendahara'
  | 'Kepala Sekolah'
  | 'Wali Murid';

export interface ManagedUserAccount {
  id: string;
  fullName: string;
  role: ManagedUserRole;
  whatsappNumber: string;
  className?: string;
  relationNote?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface ManagedClassGroup {
  id: string;
  name: string;
  teacherName: string;
}

export interface ClassFeeTariff {
  className: string;
  monthlyAmount: number;
  dueDay: number;
  defaultNote: string;
}

export interface SchoolFinanceConfig {
  classTariffs: ClassFeeTariff[];
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  receiptPrefix: string;
  treasurerSignerName: string;
  receiptFooterNote: string;
}
