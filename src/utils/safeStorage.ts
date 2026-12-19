import {
  AnnouncementCategory,
  ClassTeacher,
  ParentAccountConfig,
  SchoolAnnouncement,
  SchoolProfileConfig,
  TeacherRole,
} from '../types/journal';

const VALID_TEACHER_ROLES: TeacherRole[] = [
  'Wali Kelas',
  'Guru Pendamping',
  'Guru Pengajar',
];

const VALID_ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  'penting',
  'kegiatan',
  'libur',
  'info',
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

  return {
    schoolName:
      typeof parsed.schoolName === 'string' && parsed.schoolName.trim()
        ? parsed.schoolName
        : fallback.schoolName,
    className:
      typeof parsed.className === 'string' && parsed.className.trim()
        ? parsed.className
        : fallback.className,
    academicYear:
      typeof parsed.academicYear === 'string' && parsed.academicYear.trim()
        ? parsed.academicYear
        : fallback.academicYear,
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

    validItems.push({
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
      sender:
        typeof item.sender === 'string' && item.sender.trim()
          ? item.sender
          : 'Wali Kelas',
      isPinned: Boolean(item.isPinned),
    });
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

