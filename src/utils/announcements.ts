import {
  AnnouncementAuthorRole,
  AnnouncementTargetAudience,
  AnnouncementTargetScope,
  SchoolAnnouncement,
} from '../types/journal';

export function mapScopeToAudience(
  scope: AnnouncementTargetScope
): AnnouncementTargetAudience {
  if (scope === 'teachers') return 'teacher';
  if (scope === 'parents' || scope === 'class') return 'parent';
  return 'all';
}

export function inferAuthorRole(
  item: Partial<SchoolAnnouncement>,
  resolvedScope: AnnouncementTargetScope
): AnnouncementAuthorRole {
  if (
    item.authorRole === 'kepsek' ||
    item.authorRole === 'admin' ||
    item.authorRole === 'guru'
  ) {
    return item.authorRole;
  }

  const senderLower = (item.sender || '').toLowerCase();
  if (senderLower.includes('kepala sekolah') || senderLower.includes('kepsek')) {
    return 'kepsek';
  }
  if (senderLower.includes('admin') || senderLower.includes('tata usaha')) {
    return 'admin';
  }
  if (resolvedScope === 'class') {
    return 'guru';
  }
  return 'kepsek';
}

export function normalizeAnnouncement(
  item: SchoolAnnouncement
): SchoolAnnouncement {
  const rawClass = typeof item.targetClass === 'string' ? item.targetClass.trim() : '';

  let targetScope: AnnouncementTargetScope;
  if (
    item.targetScope === 'all' ||
    item.targetScope === 'teachers' ||
    item.targetScope === 'parents' ||
    item.targetScope === 'class'
  ) {
    targetScope = item.targetScope;
  } else if (rawClass) {
    targetScope = 'class';
  } else if (item.targetAudience === 'teacher') {
    targetScope = 'teachers';
  } else if (item.targetAudience === 'parent') {
    targetScope = 'parents';
  } else {
    targetScope = 'all';
  }

  if (targetScope === 'class' && !rawClass) {
    targetScope = 'parents';
  }

  const targetClass = targetScope === 'class' ? rawClass : '';
  const targetAudience = mapScopeToAudience(targetScope);
  const authorRole = inferAuthorRole(item, targetScope);

  return {
    ...item,
    targetScope,
    targetClass,
    targetAudience,
    authorRole,
  };
}

export function resolveActiveTeacherClass(
  profileClassName: string | undefined,
  classOptions: string[]
): string {
  const options = Array.isArray(classOptions) ? classOptions.filter(Boolean) : [];
  const trimmed = typeof profileClassName === 'string' ? profileClassName.trim() : '';
  if (trimmed) {
    const exactMatch = options.find(
      (cls) => cls.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (exactMatch) return exactMatch;
  }
  return options[0] || 'Kel. Bintang Kejora';
}

export function filterAnnouncementsForTeacher(
  announcements: SchoolAnnouncement[],
  activeTeacherClass: string
): SchoolAnnouncement[] {
  const safeList = Array.isArray(announcements) ? announcements : [];
  const targetClassKey = activeTeacherClass.trim().toLowerCase();

  return safeList.filter((raw) => {
    const item = normalizeAnnouncement(raw);
    if (item.targetScope === 'all' || item.targetScope === 'teachers') {
      return true;
    }
    if (item.targetScope === 'class') {
      return (item.targetClass || '').trim().toLowerCase() === targetClassKey;
    }
    return false;
  });
}

export function canTeacherModifyAnnouncement(
  raw: SchoolAnnouncement,
  activeTeacherClass: string
): boolean {
  const item = normalizeAnnouncement(raw);
  if (item.authorRole === 'kepsek' || item.authorRole === 'admin') {
    return false;
  }
  const senderLower = (item.sender || '').toLowerCase();
  if (
    senderLower.includes('kepala sekolah') ||
    senderLower.includes('kepsek') ||
    senderLower.includes('admin') ||
    senderLower.includes('tata usaha')
  ) {
    return false;
  }
  if (item.targetScope !== 'class') return false;
  return (
    (item.targetClass || '').trim().toLowerCase() ===
    activeTeacherClass.trim().toLowerCase()
  );
}

export function filterAnnouncementsForParent(
  announcements: SchoolAnnouncement[],
  activeStudentClass: string | undefined
): SchoolAnnouncement[] {
  const safeList = Array.isArray(announcements) ? announcements : [];
  const studentClassKey = (activeStudentClass || '').trim().toLowerCase();

  return safeList.filter((raw) => {
    const item = normalizeAnnouncement(raw);
    if (item.targetScope === 'all' || item.targetScope === 'parents') {
      return true;
    }
    if (item.targetScope === 'class') {
      if (!studentClassKey) return false;
      return (item.targetClass || '').trim().toLowerCase() === studentClassKey;
    }
    return false;
  });
}

export function getAnnouncementTargetBadgeLabel(
  raw: SchoolAnnouncement,
  compact = false
): string {
  const item = normalizeAnnouncement(raw);
  if (item.targetScope === 'teachers') return 'Guru';
  if (item.targetScope === 'parents') return 'Wali Murid';
  if (item.targetScope === 'class') return item.targetClass || 'Khusus Kelas';
  return compact ? 'Semua' : 'Semua (Guru & Wali)';
}
