import {
  AbsentReason,
  AnnouncementAuthorRole,
  AnnouncementCategory,
  AnnouncementTargetAudience,
  AnnouncementTargetScope,
  ClassFeeTariff,
  ClassTeacher,
  FeePaymentRecord,
  ManagedClassGroup,
  ManagedUserAccount,
  ManagedUserRole,
  ParentAccountConfig,
  SavingsTransaction,
  SchoolAnnouncement,
  SchoolFinanceConfig,
  SchoolProfileConfig,
  StudentRecord,
  StudentStatus,
  TeacherRole,
} from '../types/journal';
import { DEFAULT_AVATAR_FEMALE, DEFAULT_AVATAR_MALE } from '../data/students';
import { normalizeAnnouncement } from './announcements';

const VALID_TEACHER_ROLES: TeacherRole[] = [
  'Wali Kelas',
  'Guru Pendamping',
  'Guru Pengajar',
];

const VALID_ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  'penting',
  'kegiatan',
  'libur',
  'administrasi',
  'info',
];

const VALID_ANNOUNCEMENT_TARGETS: AnnouncementTargetAudience[] = [
  'all',
  'parent',
  'teacher',
];

const VALID_ANNOUNCEMENT_SCOPES: AnnouncementTargetScope[] = [
  'all',
  'teachers',
  'parents',
  'class',
];

const VALID_ANNOUNCEMENT_AUTHOR_ROLES: AnnouncementAuthorRole[] = [
  'kepsek',
  'admin',
  'guru',
];

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function safeReadStorageJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function safeWriteStorageJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota / private-mode storage errors
  }
}

export function parseSchoolProfileFromStorage(
  key: string,
  fallback: SchoolProfileConfig
): SchoolProfileConfig {
  const parsed = safeReadStorageJson(key);
  if (!isPlainObject(parsed)) return fallback;

  const rawTeachers = Array.isArray(parsed.teachers) ? parsed.teachers : [];
  const validTeachers: ClassTeacher[] = rawTeachers
    .filter(isPlainObject)
    .map((item, index) => {
      const name = typeof item.name === 'string' ? item.name : '';
      const role = VALID_TEACHER_ROLES.includes(item.role as TeacherRole)
        ? (item.role as TeacherRole)
        : 'Guru Pengajar';
      const id =
        typeof item.id === 'string' && item.id.trim()
          ? item.id
          : `teacher-safe-${index}`;
      return { id, name, role };
    })
    .filter((t) => t.name.trim().length > 0);

  const semester: 'Ganjil' | 'Genap' =
    parsed.semester === 'Genap' ? 'Genap' : 'Ganjil';

  return {
    schoolName:
      typeof parsed.schoolName === 'string' && parsed.schoolName.trim()
        ? parsed.schoolName
        : fallback.schoolName,
    className:
      typeof parsed.className === 'string' && parsed.className.trim()
        ? parsed.className.trim().toLowerCase() === 'kelompok b1'
          ? 'Kel. Bintang Kejora'
          : parsed.className
        : fallback.className,
    academicYear:
      typeof parsed.academicYear === 'string' && parsed.academicYear.trim()
        ? parsed.academicYear
        : fallback.academicYear,
    semester,
    npsn: typeof parsed.npsn === 'string' ? parsed.npsn : fallback.npsn ?? '',
    address:
      typeof parsed.address === 'string'
        ? parsed.address
        : fallback.address ?? '',
    principalName:
      typeof parsed.principalName === 'string'
        ? parsed.principalName
        : fallback.principalName ?? '',
    teachers: validTeachers.length > 0 ? validTeachers : fallback.teachers,
    pinLockEnabled: Boolean(parsed.pinLockEnabled),
    teacherPin:
      typeof parsed.teacherPin === 'string' ? parsed.teacherPin : '',
    adminContact:
      typeof parsed.adminContact === 'string' ? parsed.adminContact : '',
  };
}

export function parseParentAccountFromStorage(
  key: string,
  fallback: ParentAccountConfig
): ParentAccountConfig {
  const parsed = safeReadStorageJson(key);
  if (!isPlainObject(parsed)) return fallback;

  return {
    parentName:
      typeof parsed.parentName === 'string' && parsed.parentName.trim()
        ? parsed.parentName
        : fallback.parentName,
    whatsappNumber:
      typeof parsed.whatsappNumber === 'string'
        ? parsed.whatsappNumber
        : fallback.whatsappNumber,
    pinLockEnabled: Boolean(parsed.pinLockEnabled),
    parentPin:
      typeof parsed.parentPin === 'string' ? parsed.parentPin : '',
  };
}

export function parseAnnouncementsFromStorage(
  key: string,
  fallback: SchoolAnnouncement[]
): SchoolAnnouncement[] {
  const parsed = safeReadStorageJson(key);
  if (!Array.isArray(parsed)) return fallback;

  const validItems: SchoolAnnouncement[] = [];
  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i];
    if (!isPlainObject(item)) continue;
    const title = typeof item.title === 'string' ? item.title : '';
    const date = typeof item.date === 'string' ? item.date : '';
    if (!title.trim() || !date.trim()) continue;

    const category = VALID_ANNOUNCEMENT_CATEGORIES.includes(
      item.category as AnnouncementCategory
    )
      ? (item.category as AnnouncementCategory)
      : 'info';

    const content =
      typeof item.content === 'string'
        ? item.content
        : typeof item.summary === 'string'
          ? item.summary
          : '';
    const summary =
      typeof item.summary === 'string' && item.summary.trim()
        ? item.summary
        : content.slice(0, 100);

    const targetAudience: AnnouncementTargetAudience | undefined =
      VALID_ANNOUNCEMENT_TARGETS.includes(
        item.targetAudience as AnnouncementTargetAudience
      )
        ? (item.targetAudience as AnnouncementTargetAudience)
        : undefined;

    const targetScope: AnnouncementTargetScope | undefined =
      VALID_ANNOUNCEMENT_SCOPES.includes(
        item.targetScope as AnnouncementTargetScope
      )
        ? (item.targetScope as AnnouncementTargetScope)
        : undefined;

    const targetClass =
      typeof item.targetClass === 'string' ? item.targetClass.trim() : undefined;

    const authorRole: AnnouncementAuthorRole | undefined =
      VALID_ANNOUNCEMENT_AUTHOR_ROLES.includes(
        item.authorRole as AnnouncementAuthorRole
      )
        ? (item.authorRole as AnnouncementAuthorRole)
        : undefined;

    validItems.push(
      normalizeAnnouncement({
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `ann-safe-${i}`,
        title,
        summary,
        content,
        date,
        eventDate:
          typeof item.eventDate === 'string' ? item.eventDate : undefined,
        category,
        targetAudience,
        targetScope,
        targetClass,
        authorRole,
        sender:
          typeof item.sender === 'string' && item.sender.trim()
            ? item.sender
            : 'Wali Kelas',
        isPinned: Boolean(item.isPinned),
      })
    );
  }

  return validItems;
}

export function parseCustomTagsFromStorage(
  key: string,
  defaultCategories: string[]
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const cat of defaultCategories) {
    result[cat] = [];
  }

  const parsed = safeReadStorageJson(key);
  if (!isPlainObject(parsed)) return result;

  for (const [cat, rawTags] of Object.entries(parsed)) {
    if (Array.isArray(rawTags)) {
      result[cat] = rawTags.filter(
        (tag): tag is string => typeof tag === 'string' && tag.trim().length > 0
      );
    }
  }

  return result;
}

export function parseFeePaymentsFromStorage(
  key: string,
  fallback: FeePaymentRecord[]
): FeePaymentRecord[] {
  const parsed = safeReadStorageJson(key);
  if (!Array.isArray(parsed)) return fallback;

  const valid: FeePaymentRecord[] = [];
  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i];
    if (!isPlainObject(item)) continue;
    const periodLabel =
      typeof item.periodLabel === 'string' ? item.periodLabel.trim() : '';
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const dueDate = typeof item.dueDate === 'string' ? item.dueDate.trim() : '';
    const amount =
      typeof item.amount === 'number' && Number.isFinite(item.amount) && item.amount >= 0
        ? item.amount
        : NaN;
    const year =
      typeof item.year === 'number' && Number.isFinite(item.year) ? item.year : 2026;
    if (!periodLabel || !title || !dueDate || !Number.isFinite(amount)) continue;

    const status = item.status === 'paid' ? 'paid' : 'pending';
    valid.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id
          : `fee-safe-${i}`,
      studentId:
        typeof item.studentId === 'string' && item.studentId.trim()
          ? item.studentId
          : 's2',
      studentName:
        typeof item.studentName === 'string' && item.studentName.trim()
          ? item.studentName
          : undefined,
      className:
        typeof item.className === 'string' && item.className.trim()
          ? item.className.trim()
          : undefined,
      periodLabel,
      year,
      title,
      amount,
      status,
      dueDate,
      paidDate: typeof item.paidDate === 'string' ? item.paidDate : undefined,
      receiptNumber:
        typeof item.receiptNumber === 'string' ? item.receiptNumber : undefined,
      paymentMethod:
        typeof item.paymentMethod === 'string' ? item.paymentMethod : undefined,
      note: typeof item.note === 'string' && item.note.trim() ? item.note.trim() : undefined,
    });
  }

  if (parsed.length > 0 && valid.length === 0) return fallback;
  return valid;
}

export function parseSavingsTransactionsFromStorage(
  key: string,
  fallback: SavingsTransaction[]
): SavingsTransaction[] {
  const parsed = safeReadStorageJson(key);
  if (!Array.isArray(parsed)) return fallback;

  const valid: SavingsTransaction[] = [];
  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i];
    if (!isPlainObject(item)) continue;
    const date = typeof item.date === 'string' ? item.date.trim() : '';
    const amount =
      typeof item.amount === 'number' && Number.isFinite(item.amount) && item.amount > 0
        ? item.amount
        : NaN;
    if (!date || !Number.isFinite(amount)) continue;

    valid.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id
          : `sav-safe-${i}`,
      studentId:
        typeof item.studentId === 'string' && item.studentId.trim()
          ? item.studentId
          : 's2',
      studentName:
        typeof item.studentName === 'string' && item.studentName.trim()
          ? item.studentName
          : undefined,
      className:
        typeof item.className === 'string' && item.className.trim()
          ? item.className.trim()
          : undefined,
      date,
      type: item.type === 'withdrawal' ? 'withdrawal' : 'deposit',
      amount,
      note:
        typeof item.note === 'string' && item.note.trim()
          ? item.note.trim()
          : 'Transaksi tabungan',
    });
  }

  if (parsed.length > 0 && valid.length === 0) return fallback;
  return valid;
}

const VALID_STUDENT_STATUSES: StudentStatus[] = ['good', 'note', 'absent'];
const VALID_ABSENT_REASONS: AbsentReason[] = ['sakit', 'izin', 'tanpa_keterangan'];
const AVATAR_TONES = [
  'bg-sky-100 text-sky-800',
  'bg-orange-100 text-orange-800',
  'bg-emerald-100 text-emerald-800',
  'bg-violet-100 text-violet-800',
  'bg-amber-100 text-amber-900',
  'bg-rose-100 text-rose-800',
];

export function computeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function parseStudentsFromStorage(
  key: string,
  fallback: StudentRecord[]
): StudentRecord[] {
  const parsed = safeReadStorageJson(key);
  if (!Array.isArray(parsed)) return fallback;

  const valid: StudentRecord[] = [];
  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i];
    if (!isPlainObject(item)) continue;

    const fullName =
      typeof item.fullName === 'string' && item.fullName.trim()
        ? item.fullName.trim()
        : typeof item.name === 'string' && item.name.trim()
          ? item.name.trim()
          : '';
    if (!fullName) continue;

    const rawNickname =
      typeof item.nickname === 'string' && item.nickname.trim()
        ? item.nickname.trim()
        : typeof item.name === 'string' && item.name.trim()
          ? item.name.trim()
          : fullName.split(/\s+/)[0];

    const gender: 'L' | 'P' = item.gender === 'P' ? 'P' : 'L';
    const defaultAvatar = gender === 'L' ? DEFAULT_AVATAR_MALE : DEFAULT_AVATAR_FEMALE;

    const avatar =
      typeof item.avatar === 'string' && item.avatar.trim()
        ? item.avatar.trim()
        : defaultAvatar;

    const status = VALID_STUDENT_STATUSES.includes(item.status as StudentStatus)
      ? (item.status as StudentStatus)
      : 'good';

    const absentReason = VALID_ABSENT_REASONS.includes(item.absentReason as AbsentReason)
      ? (item.absentReason as AbsentReason)
      : undefined;

    const tags = Array.isArray(item.tags)
      ? item.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      : [];

    valid.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `s-safe-${i + 1}`,
      name: rawNickname,
      nickname: rawNickname,
      fullName,
      gender,
      avatar,
      photoUrl: typeof item.photoUrl === 'string' && item.photoUrl.trim() ? item.photoUrl.trim() : undefined,
      initials:
        typeof item.initials === 'string' && item.initials.trim()
          ? item.initials.trim().slice(0, 2).toUpperCase()
          : computeInitials(fullName),
      avatarTone:
        typeof item.avatarTone === 'string' && item.avatarTone.trim()
          ? item.avatarTone.trim()
          : AVATAR_TONES[i % AVATAR_TONES.length],
      parentName:
        typeof item.parentName === 'string' && item.parentName.trim()
          ? item.parentName.trim()
          : 'Ayah/Bunda',
      parentPhone:
        typeof item.parentPhone === 'string' && item.parentPhone.trim()
          ? item.parentPhone.trim()
          : undefined,
      className:
        typeof item.className === 'string' && item.className.trim()
          ? item.className.trim()
          : 'Kel. Bintang Kejora',
      status,
      absentReason,
      tags,
      customNote: typeof item.customNote === 'string' ? item.customNote : '',
      audioUrl: typeof item.audioUrl === 'string' ? item.audioUrl : null,
      audioDuration:
        typeof item.audioDuration === 'number' && Number.isFinite(item.audioDuration)
          ? item.audioDuration
          : 0,
      isSimulatedAudio: Boolean(item.isSimulatedAudio),
    });
  }

  return valid.length > 0 ? valid : fallback;
}

const VALID_MANAGED_USER_ROLES: ManagedUserRole[] = [
  'Guru',
  'Bendahara',
  'Kepala Sekolah',
  'Wali Murid',
];

export function parseManagedUsersFromStorage(
  key: string,
  fallback: ManagedUserAccount[]
): ManagedUserAccount[] {
  const parsed = safeReadStorageJson(key);
  if (!Array.isArray(parsed)) return fallback;

  const valid: ManagedUserAccount[] = [];
  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i];
    if (!isPlainObject(item)) continue;
    const fullName =
      typeof item.fullName === 'string' ? item.fullName.trim() : '';
    if (!fullName) continue;

    const role = VALID_MANAGED_USER_ROLES.includes(item.role as ManagedUserRole)
      ? (item.role as ManagedUserRole)
      : 'Guru';

    const whatsappNumber =
      typeof item.whatsappNumber === 'string'
        ? item.whatsappNumber.trim()
        : '';

    valid.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `usr-safe-${i + 1}`,
      fullName,
      role,
      whatsappNumber,
      className:
        typeof item.className === 'string' && item.className.trim()
          ? item.className.trim()
          : undefined,
      relationNote:
        typeof item.relationNote === 'string' && item.relationNote.trim()
          ? item.relationNote.trim()
          : undefined,
      isActive: typeof item.isActive === 'boolean' ? item.isActive : true,
      createdAt:
        typeof item.createdAt === 'string' && item.createdAt.trim()
          ? item.createdAt.trim()
          : undefined,
    });
  }

  return valid;
}

export function parseManagedClassesFromStorage(
  key: string,
  fallback: ManagedClassGroup[]
): ManagedClassGroup[] {
  const parsed = safeReadStorageJson(key);
  if (!Array.isArray(parsed)) return fallback;

  const valid: ManagedClassGroup[] = [];
  const seenNames = new Set<string>();

  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i];
    if (!isPlainObject(item)) continue;
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (!name) continue;
    const lowerName = name.toLowerCase();
    if (seenNames.has(lowerName)) continue;
    seenNames.add(lowerName);

    valid.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `cls-safe-${i + 1}`,
      name,
      teacherName:
        typeof item.teacherName === 'string' ? item.teacherName.trim() : '',
    });
  }

  return valid.length > 0 ? valid : fallback;
}

export function parseSchoolFinanceConfigFromStorage(
  key: string,
  fallback: SchoolFinanceConfig
): SchoolFinanceConfig {
  const parsed = safeReadStorageJson(key);
  if (!isPlainObject(parsed)) return fallback;

  const rawTariffs = Array.isArray(parsed.classTariffs)
    ? parsed.classTariffs
    : [];
  const validTariffs: ClassFeeTariff[] = [];
  const seenClasses = new Set<string>();

  for (const item of rawTariffs) {
    if (!isPlainObject(item)) continue;
    const className =
      typeof item.className === 'string' ? item.className.trim() : '';
    if (!className) continue;
    const lower = className.toLowerCase();
    if (seenClasses.has(lower)) continue;
    seenClasses.add(lower);

    const monthlyAmount =
      typeof item.monthlyAmount === 'number' &&
      Number.isFinite(item.monthlyAmount) &&
      item.monthlyAmount >= 0
        ? Math.round(item.monthlyAmount)
        : 350000;

    const rawDue =
      typeof item.dueDay === 'number' && Number.isFinite(item.dueDay)
        ? Math.round(item.dueDay)
        : 10;
    const dueDay = Math.min(28, Math.max(1, rawDue));

    const defaultNote =
      typeof item.defaultNote === 'string' && item.defaultNote.trim()
        ? item.defaultNote.trim()
        : 'SPP Bulanan & Kegiatan';

    validTariffs.push({
      className,
      monthlyAmount,
      dueDay,
      defaultNote,
    });
  }

  return {
    classTariffs: validTariffs.length > 0 ? validTariffs : fallback.classTariffs,
    bankName:
      typeof parsed.bankName === 'string' ? parsed.bankName : fallback.bankName,
    accountNumber:
      typeof parsed.accountNumber === 'string'
        ? parsed.accountNumber
        : fallback.accountNumber,
    accountHolder:
      typeof parsed.accountHolder === 'string'
        ? parsed.accountHolder
        : fallback.accountHolder,
    receiptPrefix:
      typeof parsed.receiptPrefix === 'string'
        ? parsed.receiptPrefix
        : fallback.receiptPrefix,
    treasurerSignerName:
      typeof parsed.treasurerSignerName === 'string'
        ? parsed.treasurerSignerName
        : fallback.treasurerSignerName,
    receiptFooterNote:
      typeof parsed.receiptFooterNote === 'string'
        ? parsed.receiptFooterNote
        : fallback.receiptFooterNote,
  };
}
