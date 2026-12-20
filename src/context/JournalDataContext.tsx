import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { INITIAL_SCHOOL_ANNOUNCEMENTS } from '../data/parentPortalData';
import {
  CLASS_GROUP_OPTIONS,
  DEFAULT_AVATAR_FEMALE,
  DEFAULT_AVATAR_MALE,
  DEFAULT_SCHOOL_PROFILE,
  INITIAL_STUDENTS,
} from '../data/students';
import {
  INITIAL_CLASS_FEE_PAYMENTS,
  INITIAL_CLASS_SAVINGS_TRANSACTIONS,
} from '../data/treasurerData';
import {
  ClassFeeTariff,
  FeePaymentRecord,
  ManagedClassGroup,
  ManagedUserAccount,
  ParentAccountConfig,
  SavingsTransaction,
  SchoolAnnouncement,
  SchoolFinanceConfig,
  SchoolProfileConfig,
  StudentRecord,
} from '../types/journal';
import {
  computeInitials,
  parseAnnouncementsFromStorage,
  parseFeePaymentsFromStorage,
  parseManagedClassesFromStorage,
  parseManagedUsersFromStorage,
  parseParentAccountFromStorage,
  parseSavingsTransactionsFromStorage,
  parseSchoolFinanceConfigFromStorage,
  parseSchoolProfileFromStorage,
  parseStudentsFromStorage,
  safeWriteStorageJson,
} from '../utils/safeStorage';
import {
  normalizeAnnouncement,
  resolveActiveTeacherClass,
} from '../utils/announcements';

export const STUDENTS_STORAGE_KEY = 'jurnal_ceria_students_v1';
export const PROFILE_STORAGE_KEY = 'jurnal_ceria_profile_v1';
export const PARENT_ACCOUNT_STORAGE_KEY = 'jurnal_ceria_parent_account_v1';
export const ANNOUNCEMENTS_STORAGE_KEY = 'jurnal_ceria_announcements_v1';
export const FEE_PAYMENTS_STORAGE_KEY = 'jurnal_ceria_treasurer_fees_v1';
export const SAVINGS_STORAGE_KEY = 'jurnal_ceria_treasurer_savings_v1';
export const MANAGED_USERS_STORAGE_KEY = 'jurnal_ceria_admin_users_v1';
export const MANAGED_CLASSES_STORAGE_KEY = 'jurnal_ceria_admin_classes_v1';
export const FINANCE_CONFIG_STORAGE_KEY = 'jurnal_ceria_admin_finance_config_v1';

const AVATAR_TONE_POOL = [
  'bg-sky-100 text-sky-800',
  'bg-orange-100 text-orange-800',
  'bg-emerald-100 text-emerald-800',
  'bg-violet-100 text-violet-800',
  'bg-amber-100 text-amber-900',
  'bg-rose-100 text-rose-800',
];

export interface StudentFormPayload {
  fullName: string;
  nickname?: string;
  gender: 'L' | 'P';
  className: string;
  parentName: string;
  parentPhone?: string;
}

export type StudentDailyUpdate = Pick<
  StudentRecord,
  | 'status'
  | 'absentReason'
  | 'tags'
  | 'customNote'
  | 'audioUrl'
  | 'audioDuration'
  | 'isSimulatedAudio'
>;

interface JournalDataContextValue {
  students: StudentRecord[];
  classOptions: string[];
  activeTeacherClass: string;
  feePayments: FeePaymentRecord[];
  savingsTransactions: SavingsTransaction[];
  schoolProfile: SchoolProfileConfig;
  parentAccount: ParentAccountConfig;
  announcements: SchoolAnnouncement[];
  managedUsers: ManagedUserAccount[];
  managedClasses: ManagedClassGroup[];
  financeConfig: SchoolFinanceConfig;
  addStudent: (payload: StudentFormPayload) => StudentRecord;
  updateStudent: (studentId: string, payload: StudentFormPayload) => void;
  moveStudentClass: (studentId: string, targetClassName: string) => void;
  deleteStudent: (studentId: string) => boolean;
  updateStudentDailyStatus: (studentId: string, updates: StudentDailyUpdate) => void;
  restoreStudentSnapshot: (snapshot: StudentRecord) => void;
  markFeePaid: (
    paymentId: string,
    method: string,
    paidDate: string
  ) => { targetRecord?: FeePaymentRecord; receiptNumber: string };
  createBulkBills: (payload: {
    title: string;
    periodLabel: string;
    year: number;
    amount: number;
    dueDate: string;
    targetClass?: string;
  }) => { createdCount: number; scopeLabel: string };
  createIndividualBill: (payload: {
    studentId: string;
    title: string;
    periodLabel: string;
    year: number;
    amount: number;
    dueDate: string;
    note?: string;
  }) => { student?: StudentRecord };
  addSavingsTransaction: (payload: {
    studentId: string;
    type: 'deposit' | 'withdrawal';
    amount: number;
    date: string;
    note: string;
  }) => { student?: StudentRecord };
  saveSchoolProfile: (updated: SchoolProfileConfig) => void;
  saveParentAccount: (updated: ParentAccountConfig) => void;
  saveAnnouncement: (item: SchoolAnnouncement, isNew: boolean) => void;
  deleteAnnouncement: (id: string) => void;
  saveManagedUser: (user: ManagedUserAccount, isNew: boolean) => void;
  toggleManagedUserStatus: (userId: string) => void;
  deleteManagedUser: (userId: string) => void;
  saveManagedClass: (
    payload: { id?: string; name: string; teacherName: string },
    isNew: boolean
  ) => { ok: boolean; error?: string };
  deleteManagedClass: (classId: string) => { ok: boolean; error?: string };
  saveFinanceConfig: (updated: SchoolFinanceConfig) => void;
  upsertClassFeeTariff: (tariff: ClassFeeTariff) => void;
  exportBackupSnapshot: () => Record<string, unknown>;
  importBackupSnapshot: (raw: unknown) => {
    ok: boolean;
    error?: string;
    summary?: string;
  };
  resetAllSimulationData: () => void;
}

const JournalDataContext = createContext<JournalDataContextValue | null>(null);

function getDefaultParentAccount(): ParentAccountConfig {
  const fallbackParentName = INITIAL_STUDENTS[1]?.parentName || 'Ayah Hendra';
  return {
    parentName: fallbackParentName,
    whatsappNumber: '+6281234567890',
    pinLockEnabled: false,
    parentPin: '',
  };
}

function getDefaultFinanceConfig(): SchoolFinanceConfig {
  return {
    classTariffs: CLASS_GROUP_OPTIONS.map((clsName) => ({
      className: clsName,
      monthlyAmount: 350000,
      dueDay: 10,
      defaultNote: 'SPP Bulanan & Kegiatan',
    })),
    bankName: 'Bank BSI',
    accountNumber: '7123456789',
    accountHolder: DEFAULT_SCHOOL_PROFILE.schoolName || 'TK. Harapan Bunda',
    receiptPrefix: 'KWT-JC-',
    treasurerSignerName: 'Ibu Ratna Kusuma',
    receiptFooterNote: 'Terima kasih atas pembayaran tepat waktu.',
  };
}

function getDefaultManagedClasses(): ManagedClassGroup[] {
  return [
    {
      id: 'cls-1',
      name: CLASS_GROUP_OPTIONS[0],
      teacherName: DEFAULT_SCHOOL_PROFILE.teachers[0]?.name || 'Ibu Sari',
    },
    {
      id: 'cls-2',
      name: CLASS_GROUP_OPTIONS[1],
      teacherName: 'Ibu Dewi Lestari',
    },
    {
      id: 'cls-3',
      name: CLASS_GROUP_OPTIONS[2],
      teacherName: 'Ibu Nurul Hidayah',
    },
  ];
}

function getDefaultManagedUsers(): ManagedUserAccount[] {
  const staffAccounts: ManagedUserAccount[] = [
    {
      id: 'usr-kepsek-1',
      fullName: 'Ibu Hj. Aminah, S.Pd',
      role: 'Kepala Sekolah',
      whatsappNumber: '081234560101',
      relationNote: 'Pimpinan Lembaga PAUD',
      isActive: true,
    },
    {
      id: 'usr-bendahara-1',
      fullName: 'Ibu Ratna Kusuma',
      role: 'Bendahara',
      whatsappNumber: '081234560102',
      relationNote: 'Bendahara & Administrasi SPP',
      isActive: true,
    },
    {
      id: 'usr-guru-1',
      fullName: DEFAULT_SCHOOL_PROFILE.teachers[0]?.name || 'Ibu Sari',
      role: 'Guru',
      whatsappNumber: '081234560103',
      className: CLASS_GROUP_OPTIONS[0],
      relationNote: `Pengampu ${CLASS_GROUP_OPTIONS[0]}`,
      isActive: true,
    },
    {
      id: 'usr-guru-2',
      fullName: 'Ibu Dewi Lestari',
      role: 'Guru',
      whatsappNumber: '081234560104',
      className: CLASS_GROUP_OPTIONS[1],
      relationNote: `Pengampu ${CLASS_GROUP_OPTIONS[1]}`,
      isActive: true,
    },
    {
      id: 'usr-guru-3',
      fullName: 'Ibu Nurul Hidayah',
      role: 'Guru',
      whatsappNumber: '081234560105',
      className: CLASS_GROUP_OPTIONS[2],
      relationNote: `Pengampu ${CLASS_GROUP_OPTIONS[2]}`,
      isActive: true,
    },
  ];

  const seenParents = new Set<string>();
  const parentAccounts: ManagedUserAccount[] = [];
  INITIAL_STUDENTS.forEach((student, index) => {
    const cleanParent = (student.parentName || '').trim();
    if (!cleanParent) return;
    const key = cleanParent.toLowerCase();
    if (seenParents.has(key)) return;
    seenParents.add(key);

    const clsName = student.className || CLASS_GROUP_OPTIONS[0];
    const phoneSuffix = String(index + 1).padStart(2, '0');
    parentAccounts.push({
      id: `usr-parent-${student.id}`,
      fullName: cleanParent,
      role: 'Wali Murid',
      whatsappNumber: student.parentPhone || `0813456700${phoneSuffix}`,
      className: clsName,
      relationNote: `Wali dari ${student.name} • ${clsName}`,
      isActive: true,
    });
  });

  return [...staffAccounts, ...parentAccounts];
}

export const JournalDataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [students, setStudents] = useState<StudentRecord[]>(() =>
    parseStudentsFromStorage(STUDENTS_STORAGE_KEY, INITIAL_STUDENTS)
  );

  const [feePayments, setFeePayments] = useState<FeePaymentRecord[]>(() =>
    parseFeePaymentsFromStorage(
      FEE_PAYMENTS_STORAGE_KEY,
      INITIAL_CLASS_FEE_PAYMENTS
    )
  );

  const [savingsTransactions, setSavingsTransactions] = useState<
    SavingsTransaction[]
  >(() =>
    parseSavingsTransactionsFromStorage(
      SAVINGS_STORAGE_KEY,
      INITIAL_CLASS_SAVINGS_TRANSACTIONS
    )
  );

  const [schoolProfile, setSchoolProfile] = useState<SchoolProfileConfig>(() =>
    parseSchoolProfileFromStorage(PROFILE_STORAGE_KEY, DEFAULT_SCHOOL_PROFILE)
  );

  const [parentAccount, setParentAccount] = useState<ParentAccountConfig>(() =>
    parseParentAccountFromStorage(
      PARENT_ACCOUNT_STORAGE_KEY,
      getDefaultParentAccount()
    )
  );

  const [announcements, setAnnouncements] = useState<SchoolAnnouncement[]>(() =>
    parseAnnouncementsFromStorage(
      ANNOUNCEMENTS_STORAGE_KEY,
      INITIAL_SCHOOL_ANNOUNCEMENTS
    )
  );

  const [managedUsers, setManagedUsers] = useState<ManagedUserAccount[]>(() =>
    parseManagedUsersFromStorage(
      MANAGED_USERS_STORAGE_KEY,
      getDefaultManagedUsers()
    )
  );

  const [managedClasses, setManagedClasses] = useState<ManagedClassGroup[]>(() =>
    parseManagedClassesFromStorage(
      MANAGED_CLASSES_STORAGE_KEY,
      getDefaultManagedClasses()
    )
  );

  const [financeConfig, setFinanceConfig] = useState<SchoolFinanceConfig>(() =>
    parseSchoolFinanceConfigFromStorage(
      FINANCE_CONFIG_STORAGE_KEY,
      getDefaultFinanceConfig()
    )
  );

  // Sync changes from other tabs/windows automatically
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (!event.key) return;
      if (event.key === STUDENTS_STORAGE_KEY) {
        setStudents(parseStudentsFromStorage(STUDENTS_STORAGE_KEY, INITIAL_STUDENTS));
      } else if (event.key === FEE_PAYMENTS_STORAGE_KEY) {
        setFeePayments(
          parseFeePaymentsFromStorage(
            FEE_PAYMENTS_STORAGE_KEY,
            INITIAL_CLASS_FEE_PAYMENTS
          )
        );
      } else if (event.key === SAVINGS_STORAGE_KEY) {
        setSavingsTransactions(
          parseSavingsTransactionsFromStorage(
            SAVINGS_STORAGE_KEY,
            INITIAL_CLASS_SAVINGS_TRANSACTIONS
          )
        );
      } else if (event.key === PROFILE_STORAGE_KEY) {
        setSchoolProfile(
          parseSchoolProfileFromStorage(PROFILE_STORAGE_KEY, DEFAULT_SCHOOL_PROFILE)
        );
      } else if (event.key === PARENT_ACCOUNT_STORAGE_KEY) {
        setParentAccount(
          parseParentAccountFromStorage(
            PARENT_ACCOUNT_STORAGE_KEY,
            getDefaultParentAccount()
          )
        );
      } else if (event.key === ANNOUNCEMENTS_STORAGE_KEY) {
        setAnnouncements(
          parseAnnouncementsFromStorage(
            ANNOUNCEMENTS_STORAGE_KEY,
            INITIAL_SCHOOL_ANNOUNCEMENTS
          )
        );
      } else if (event.key === MANAGED_USERS_STORAGE_KEY) {
        setManagedUsers(
          parseManagedUsersFromStorage(
            MANAGED_USERS_STORAGE_KEY,
            getDefaultManagedUsers()
          )
        );
      } else if (event.key === MANAGED_CLASSES_STORAGE_KEY) {
        setManagedClasses(
          parseManagedClassesFromStorage(
            MANAGED_CLASSES_STORAGE_KEY,
            getDefaultManagedClasses()
          )
        );
      } else if (event.key === FINANCE_CONFIG_STORAGE_KEY) {
        setFinanceConfig(
          parseSchoolFinanceConfigFromStorage(
            FINANCE_CONFIG_STORAGE_KEY,
            getDefaultFinanceConfig()
          )
        );
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const classOptions = useMemo(() => {
    const merged = new Set<string>(managedClasses.map((c) => c.name));
    for (const s of students) {
      if (s.className && s.className.trim()) {
        merged.add(s.className.trim());
      }
    }
    return Array.from(merged);
  }, [managedClasses, students]);

  const activeTeacherClass = useMemo(
    () => resolveActiveTeacherClass(schoolProfile.className, classOptions),
    [schoolProfile.className, classOptions]
  );

  const addStudent = useCallback((payload: StudentFormPayload): StudentRecord => {
    const cleanFullName = payload.fullName.trim();
    const cleanNickname =
      payload.nickname?.trim() || cleanFullName.split(/\s+/)[0] || cleanFullName;
    const cleanClass = payload.className.trim() || CLASS_GROUP_OPTIONS[0];
    const cleanParent = payload.parentName.trim() || 'Ayah/Bunda';
    const cleanPhone = payload.parentPhone?.trim() || undefined;
    const avatar =
      payload.gender === 'P' ? DEFAULT_AVATAR_FEMALE : DEFAULT_AVATAR_MALE;
    const toneIdx = Math.floor(Math.random() * AVATAR_TONE_POOL.length);

    const created: StudentRecord = {
      id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanNickname,
      nickname: cleanNickname,
      fullName: cleanFullName,
      gender: payload.gender,
      avatar,
      initials: computeInitials(cleanFullName),
      avatarTone: AVATAR_TONE_POOL[toneIdx],
      parentName: cleanParent,
      parentPhone: cleanPhone,
      className: cleanClass,
      status: 'good',
      tags: [],
      customNote: '',
      audioUrl: null,
      audioDuration: 0,
    };

    setStudents((prev) => {
      const next = [...prev, created];
      safeWriteStorageJson(STUDENTS_STORAGE_KEY, next);
      return next;
    });

    return created;
  }, []);

  const updateStudent = useCallback(
    (studentId: string, payload: StudentFormPayload) => {
      const cleanFullName = payload.fullName.trim();
      const cleanNickname =
        payload.nickname?.trim() || cleanFullName.split(/\s+/)[0] || cleanFullName;
      const cleanClass = payload.className.trim() || CLASS_GROUP_OPTIONS[0];
      const cleanParent = payload.parentName.trim() || 'Ayah/Bunda';
      const cleanPhone = payload.parentPhone?.trim() || undefined;
      const defaultAvatar =
        payload.gender === 'P' ? DEFAULT_AVATAR_FEMALE : DEFAULT_AVATAR_MALE;

      setStudents((prev) => {
        const next = prev.map((student) =>
          student.id === studentId
            ? {
                ...student,
                name: cleanNickname,
                nickname: cleanNickname,
                fullName: cleanFullName,
                gender: payload.gender,
                avatar: defaultAvatar,
                initials: computeInitials(cleanFullName),
                parentName: cleanParent,
                parentPhone: cleanPhone,
                className: cleanClass,
              }
            : student
        );
        safeWriteStorageJson(STUDENTS_STORAGE_KEY, next);
        return next;
      });

      // Keep studentName and className synchronized across all fee bills
      setFeePayments((prev) => {
        let changed = false;
        const next = prev.map((bill) => {
          if ((bill.studentId ?? 's2') !== studentId) return bill;
          changed = true;
          return {
            ...bill,
            studentName: cleanFullName,
            className: cleanClass,
          };
        });
        if (changed) safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, next);
        return changed ? next : prev;
      });

      // Keep studentName and className synchronized across all savings transactions
      setSavingsTransactions((prev) => {
        let changed = false;
        const next = prev.map((tx) => {
          if ((tx.studentId ?? 's2') !== studentId) return tx;
          changed = true;
          return {
            ...tx,
            studentName: cleanFullName,
            className: cleanClass,
          };
        });
        if (changed) safeWriteStorageJson(SAVINGS_STORAGE_KEY, next);
        return changed ? next : prev;
      });
    },
    []
  );

  const deleteStudent = useCallback(
    (studentId: string): boolean => {
      if (students.length <= 1) return false;

      setStudents((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((s) => s.id !== studentId);
        safeWriteStorageJson(STUDENTS_STORAGE_KEY, next);
        return next;
      });

      setFeePayments((prev) => {
        const next = prev.filter((p) => (p.studentId ?? 's2') !== studentId);
        if (next.length !== prev.length) {
          safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, next);
        }
        return next;
      });

      setSavingsTransactions((prev) => {
        const next = prev.filter((tx) => (tx.studentId ?? 's2') !== studentId);
        if (next.length !== prev.length) {
          safeWriteStorageJson(SAVINGS_STORAGE_KEY, next);
        }
        return next;
      });

      return true;
    },
    [students.length]
  );

  const updateStudentDailyStatus = useCallback(
    (studentId: string, updates: StudentDailyUpdate) => {
      setStudents((prev) => {
        const next = prev.map((student) =>
          student.id === studentId ? { ...student, ...updates } : student
        );
        safeWriteStorageJson(STUDENTS_STORAGE_KEY, next);
        return next;
      });
    },
    []
  );

  const restoreStudentSnapshot = useCallback((snapshot: StudentRecord) => {
    setStudents((prev) => {
      const next = prev.map((student) =>
        student.id === snapshot.id ? snapshot : student
      );
      safeWriteStorageJson(STUDENTS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const markFeePaid = useCallback(
    (paymentId: string, method: string, paidDate: string) => {
      const targetRecord = feePayments.find((item) => item.id === paymentId);
      const receiptSuffix = String(Date.now()).slice(-4);
      const receiptNumber =
        targetRecord?.receiptNumber ||
        `KW-JC-${new Date().getFullYear()}-${receiptSuffix}`;

      setFeePayments((prev) => {
        const next = prev.map((item) =>
          item.id === paymentId
            ? {
                ...item,
                status: 'paid' as const,
                paidDate,
                paymentMethod: method,
                receiptNumber: item.receiptNumber || receiptNumber,
              }
            : item
        );
        safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, next);
        return next;
      });

      return { targetRecord, receiptNumber };
    },
    [feePayments]
  );

  const createBulkBills = useCallback(
    (payload: {
      title: string;
      periodLabel: string;
      year: number;
      amount: number;
      dueDate: string;
      targetClass?: string;
    }) => {
      const targetStudents =
        !payload.targetClass || payload.targetClass === 'Semua Kelas'
          ? students
          : students.filter((s) => s.className === payload.targetClass);

      const newBills: FeePaymentRecord[] = [];
      for (const student of targetStudents) {
        const alreadyExists = feePayments.some(
          (p) =>
            (p.studentId ?? 's2') === student.id &&
            p.periodLabel.toLowerCase() === payload.periodLabel.toLowerCase()
        );
        if (alreadyExists) continue;
        newBills.push({
          id: `spp-${student.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          studentId: student.id,
          studentName: student.fullName,
          title: payload.title,
          periodLabel: payload.periodLabel,
          year: payload.year,
          amount: payload.amount,
          status: 'pending',
          dueDate: payload.dueDate,
          className: student.className,
        });
      }

      if (newBills.length > 0) {
        setFeePayments((prev) => {
          const next = [...newBills, ...prev];
          safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, next);
          return next;
        });
      }

      const scopeLabel =
        payload.targetClass && payload.targetClass !== 'Semua Kelas'
          ? `siswa di ${payload.targetClass}`
          : 'siswa';

      return { createdCount: newBills.length, scopeLabel };
    },
    [students, feePayments]
  );

  const createIndividualBill = useCallback(
    (payload: {
      studentId: string;
      title: string;
      periodLabel: string;
      year: number;
      amount: number;
      dueDate: string;
      note?: string;
    }) => {
      const student = students.find((s) => s.id === payload.studentId);
      const finalTitle = payload.note?.trim()
        ? `${payload.title.trim()} (${payload.note.trim()})`
        : payload.title.trim();

      const newBill: FeePaymentRecord = {
        id: `spp-${payload.studentId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        studentId: payload.studentId,
        studentName: student?.fullName ?? 'Siswa',
        className: student?.className ?? CLASS_GROUP_OPTIONS[0],
        title: finalTitle,
        periodLabel: payload.periodLabel,
        year: payload.year,
        amount: payload.amount,
        status: 'pending',
        dueDate: payload.dueDate,
        note: payload.note?.trim(),
      };

      setFeePayments((prev) => {
        const next = [newBill, ...prev];
        safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, next);
        return next;
      });

      return { student };
    },
    [students]
  );

  const addSavingsTransaction = useCallback(
    (payload: {
      studentId: string;
      type: 'deposit' | 'withdrawal';
      amount: number;
      date: string;
      note: string;
    }) => {
      const targetStudent = students.find((s) => s.id === payload.studentId);
      const created: SavingsTransaction = {
        id: `sav-${payload.studentId}-${Date.now()}`,
        studentId: payload.studentId,
        studentName: targetStudent?.fullName ?? 'Siswa',
        className: targetStudent?.className ?? CLASS_GROUP_OPTIONS[0],
        type: payload.type,
        amount: payload.amount,
        date: payload.date,
        note: payload.note,
      };

      setSavingsTransactions((prev) => {
        const next = [created, ...prev];
        safeWriteStorageJson(SAVINGS_STORAGE_KEY, next);
        return next;
      });

      return { student: targetStudent };
    },
    [students]
  );

  const saveSchoolProfile = useCallback((updated: SchoolProfileConfig) => {
    setSchoolProfile(updated);
    safeWriteStorageJson(PROFILE_STORAGE_KEY, updated);
  }, []);

  const saveParentAccount = useCallback((updated: ParentAccountConfig) => {
    setParentAccount(updated);
    safeWriteStorageJson(PARENT_ACCOUNT_STORAGE_KEY, updated);
  }, []);

  const saveAnnouncement = useCallback(
    (item: SchoolAnnouncement, isNew: boolean) => {
      const normalizedItem = normalizeAnnouncement(item);
      setAnnouncements((prev) => {
        const safePrev = Array.isArray(prev) ? prev : [];
        const next = isNew
          ? [normalizedItem, ...safePrev]
          : safePrev.map((existing) =>
              existing.id === normalizedItem.id ? normalizedItem : existing
            );
        safeWriteStorageJson(ANNOUNCEMENTS_STORAGE_KEY, next);
        return next;
      });
    },
    []
  );

  const deleteAnnouncement = useCallback((id: string) => {
    setAnnouncements((prev) => {
      const safePrev = Array.isArray(prev) ? prev : [];
      const next = safePrev.filter((item) => item.id !== id);
      safeWriteStorageJson(ANNOUNCEMENTS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const saveManagedUser = useCallback(
    (user: ManagedUserAccount, isNew: boolean) => {
      setManagedUsers((prev) => {
        const safePrev = Array.isArray(prev) ? prev : [];
        const next = isNew
          ? [user, ...safePrev]
          : safePrev.map((existing) =>
              existing.id === user.id ? user : existing
            );
        safeWriteStorageJson(MANAGED_USERS_STORAGE_KEY, next);
        return next;
      });
    },
    []
  );

  const toggleManagedUserStatus = useCallback((userId: string) => {
    setManagedUsers((prev) => {
      const safePrev = Array.isArray(prev) ? prev : [];
      const next = safePrev.map((item) =>
        item.id === userId ? { ...item, isActive: !item.isActive } : item
      );
      safeWriteStorageJson(MANAGED_USERS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const deleteManagedUser = useCallback((userId: string) => {
    setManagedUsers((prev) => {
      const safePrev = Array.isArray(prev) ? prev : [];
      const next = safePrev.filter((item) => item.id !== userId);
      safeWriteStorageJson(MANAGED_USERS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const moveStudentClass = useCallback(
    (studentId: string, targetClassName: string) => {
      const cleanClass = targetClassName.trim();
      if (!cleanClass) return;

      setStudents((prev) => {
        const next = prev.map((student) =>
          student.id === studentId
            ? { ...student, className: cleanClass }
            : student
        );
        safeWriteStorageJson(STUDENTS_STORAGE_KEY, next);
        return next;
      });

      setFeePayments((prev) => {
        let changed = false;
        const next = prev.map((bill) => {
          if ((bill.studentId ?? 's2') !== studentId) return bill;
          changed = true;
          return { ...bill, className: cleanClass };
        });
        if (changed) safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, next);
        return changed ? next : prev;
      });

      setSavingsTransactions((prev) => {
        let changed = false;
        const next = prev.map((tx) => {
          if ((tx.studentId ?? 's2') !== studentId) return tx;
          changed = true;
          return { ...tx, className: cleanClass };
        });
        if (changed) safeWriteStorageJson(SAVINGS_STORAGE_KEY, next);
        return changed ? next : prev;
      });
    },
    []
  );

  const saveManagedClass = useCallback(
    (
      payload: { id?: string; name: string; teacherName: string },
      isNew: boolean
    ): { ok: boolean; error?: string } => {
      const cleanName = payload.name.trim();
      const cleanTeacher = payload.teacherName.trim();
      if (!cleanName) {
        return { ok: false, error: 'Nama kelompok kelas wajib diisi.' };
      }

      const duplicate = managedClasses.some(
        (c) =>
          c.name.toLowerCase() === cleanName.toLowerCase() &&
          (isNew || c.id !== payload.id)
      );
      if (duplicate) {
        return { ok: false, error: `Kelas "${cleanName}" sudah terdaftar.` };
      }

      if (isNew) {
        const created: ManagedClassGroup = {
          id: `cls-${Date.now()}`,
          name: cleanName,
          teacherName: cleanTeacher,
        };
        setManagedClasses((prev) => {
          const next = [...prev, created];
          safeWriteStorageJson(MANAGED_CLASSES_STORAGE_KEY, next);
          return next;
        });
        return { ok: true };
      }

      const existing = managedClasses.find((c) => c.id === payload.id);
      const oldName = existing?.name;

      setManagedClasses((prev) => {
        const next = prev.map((c) =>
          c.id === payload.id
            ? { ...c, name: cleanName, teacherName: cleanTeacher }
            : c
        );
        safeWriteStorageJson(MANAGED_CLASSES_STORAGE_KEY, next);
        return next;
      });

      if (oldName && oldName !== cleanName) {
        setStudents((prev) => {
          let changed = false;
          const next = prev.map((s) => {
            if ((s.className || CLASS_GROUP_OPTIONS[0]) !== oldName) return s;
            changed = true;
            return { ...s, className: cleanName };
          });
          if (changed) safeWriteStorageJson(STUDENTS_STORAGE_KEY, next);
          return changed ? next : prev;
        });

        setFeePayments((prev) => {
          let changed = false;
          const next = prev.map((bill) => {
            if (bill.className !== oldName) return bill;
            changed = true;
            return { ...bill, className: cleanName };
          });
          if (changed) safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, next);
          return changed ? next : prev;
        });

        setSavingsTransactions((prev) => {
          let changed = false;
          const next = prev.map((tx) => {
            if (tx.className !== oldName) return tx;
            changed = true;
            return { ...tx, className: cleanName };
          });
          if (changed) safeWriteStorageJson(SAVINGS_STORAGE_KEY, next);
          return changed ? next : prev;
        });

        setManagedUsers((prev) => {
          let changed = false;
          const next = prev.map((user) => {
            if (user.className !== oldName) return user;
            changed = true;
            return {
              ...user,
              className: cleanName,
              relationNote: user.relationNote
                ? user.relationNote.split(oldName).join(cleanName)
                : user.relationNote,
            };
          });
          if (changed) safeWriteStorageJson(MANAGED_USERS_STORAGE_KEY, next);
          return changed ? next : prev;
        });

        setFinanceConfig((prev) => {
          let changed = false;
          const nextTariffs = prev.classTariffs.map((t) => {
            if (t.className !== oldName) return t;
            changed = true;
            return { ...t, className: cleanName };
          });
          if (!changed) return prev;
          const next = { ...prev, classTariffs: nextTariffs };
          safeWriteStorageJson(FINANCE_CONFIG_STORAGE_KEY, next);
          return next;
        });
      }

      return { ok: true };
    },
    [managedClasses]
  );

  const deleteManagedClass = useCallback(
    (classId: string): { ok: boolean; error?: string } => {
      const target = managedClasses.find((c) => c.id === classId);
      if (!target) {
        return { ok: false, error: 'Kelompok kelas tidak ditemukan.' };
      }

      const studentCountInClass = students.filter(
        (s) => (s.className || CLASS_GROUP_OPTIONS[0]) === target.name
      ).length;

      if (studentCountInClass > 0) {
        return {
          ok: false,
          error: `Kelas "${target.name}" masih memiliki ${studentCountInClass} siswa. Pindahkan atau hapus siswa terlebih dahulu.`,
        };
      }

      if (managedClasses.length <= 1) {
        return {
          ok: false,
          error: 'Minimal harus tersisa 1 kelompok kelas aktif.',
        };
      }

      setManagedClasses((prev) => {
        const next = prev.filter((c) => c.id !== classId);
        safeWriteStorageJson(MANAGED_CLASSES_STORAGE_KEY, next);
        return next;
      });
      return { ok: true };
    },
    [managedClasses, students]
  );

  const saveFinanceConfig = useCallback((updated: SchoolFinanceConfig) => {
    setFinanceConfig(updated);
    safeWriteStorageJson(FINANCE_CONFIG_STORAGE_KEY, updated);
  }, []);

  const upsertClassFeeTariff = useCallback((tariff: ClassFeeTariff) => {
    const cleanName = tariff.className.trim();
    if (!cleanName) return;
    setFinanceConfig((prev) => {
      const exists = prev.classTariffs.some(
        (item) => item.className.toLowerCase() === cleanName.toLowerCase()
      );
      const nextTariffs = exists
        ? prev.classTariffs.map((item) =>
            item.className.toLowerCase() === cleanName.toLowerCase()
              ? { ...tariff, className: cleanName }
              : item
          )
        : [...prev.classTariffs, { ...tariff, className: cleanName }];
      const next: SchoolFinanceConfig = {
        ...prev,
        classTariffs: nextTariffs,
      };
      safeWriteStorageJson(FINANCE_CONFIG_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const exportBackupSnapshot = useCallback((): Record<string, unknown> => {
    return {
      app: 'JURNAL_CERIA',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      data: {
        students,
        feePayments,
        savingsTransactions,
        schoolProfile,
        parentAccount,
        announcements,
        managedUsers,
        managedClasses,
        financeConfig,
      },
    };
  }, [
    students,
    feePayments,
    savingsTransactions,
    schoolProfile,
    parentAccount,
    announcements,
    managedUsers,
    managedClasses,
    financeConfig,
  ]);

  const importBackupSnapshot = useCallback(
    (
      raw: unknown
    ): { ok: boolean; error?: string; summary?: string } => {
      if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
        return {
          ok: false,
          error: 'Format berkas JSON tidak valid. Pastikan file berasal dari backup Jurnal Ceria.',
        };
      }

      const root = raw as Record<string, unknown>;
      const payload =
        typeof root.data === 'object' &&
        root.data !== null &&
        !Array.isArray(root.data)
          ? (root.data as Record<string, unknown>)
          : root;

      const recognizedKeys = [
        'students',
        'feePayments',
        'savingsTransactions',
        'schoolProfile',
        'parentAccount',
        'announcements',
        'managedUsers',
        'managedClasses',
        'financeConfig',
      ];
      const hasAnyRecognizedKey = recognizedKeys.some((k) => k in payload);

      if (!hasAnyRecognizedKey) {
        return {
          ok: false,
          error:
            'Struktur data backup tidak dikenali. Gunakan berkas .json hasil ekspor Jurnal Ceria.',
        };
      }

      const restoredSections: string[] = [];

      try {
        if (Array.isArray(payload.students) && payload.students.length > 0) {
          safeWriteStorageJson(STUDENTS_STORAGE_KEY, payload.students);
          const safeNext = parseStudentsFromStorage(
            STUDENTS_STORAGE_KEY,
            INITIAL_STUDENTS
          );
          setStudents(safeNext);
          safeWriteStorageJson(STUDENTS_STORAGE_KEY, safeNext);
          restoredSections.push(`${safeNext.length} siswa`);
        }

        if (Array.isArray(payload.feePayments)) {
          safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, payload.feePayments);
          const safeNext = parseFeePaymentsFromStorage(
            FEE_PAYMENTS_STORAGE_KEY,
            INITIAL_CLASS_FEE_PAYMENTS
          );
          setFeePayments(safeNext);
          safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, safeNext);
          restoredSections.push(`${safeNext.length} tagihan`);
        }

        if (Array.isArray(payload.savingsTransactions)) {
          safeWriteStorageJson(SAVINGS_STORAGE_KEY, payload.savingsTransactions);
          const safeNext = parseSavingsTransactionsFromStorage(
            SAVINGS_STORAGE_KEY,
            INITIAL_CLASS_SAVINGS_TRANSACTIONS
          );
          setSavingsTransactions(safeNext);
          safeWriteStorageJson(SAVINGS_STORAGE_KEY, safeNext);
          restoredSections.push(`${safeNext.length} mutasi`);
        }

        if (
          typeof payload.schoolProfile === 'object' &&
          payload.schoolProfile !== null &&
          !Array.isArray(payload.schoolProfile)
        ) {
          safeWriteStorageJson(PROFILE_STORAGE_KEY, payload.schoolProfile);
          const safeNext = parseSchoolProfileFromStorage(
            PROFILE_STORAGE_KEY,
            DEFAULT_SCHOOL_PROFILE
          );
          setSchoolProfile(safeNext);
          safeWriteStorageJson(PROFILE_STORAGE_KEY, safeNext);
          restoredSections.push('profil sekolah');
        }

        if (
          typeof payload.parentAccount === 'object' &&
          payload.parentAccount !== null &&
          !Array.isArray(payload.parentAccount)
        ) {
          safeWriteStorageJson(PARENT_ACCOUNT_STORAGE_KEY, payload.parentAccount);
          const safeNext = parseParentAccountFromStorage(
            PARENT_ACCOUNT_STORAGE_KEY,
            getDefaultParentAccount()
          );
          setParentAccount(safeNext);
          safeWriteStorageJson(PARENT_ACCOUNT_STORAGE_KEY, safeNext);
        }

        if (Array.isArray(payload.announcements)) {
          safeWriteStorageJson(ANNOUNCEMENTS_STORAGE_KEY, payload.announcements);
          const safeNext = parseAnnouncementsFromStorage(
            ANNOUNCEMENTS_STORAGE_KEY,
            INITIAL_SCHOOL_ANNOUNCEMENTS
          );
          setAnnouncements(safeNext);
          safeWriteStorageJson(ANNOUNCEMENTS_STORAGE_KEY, safeNext);
          restoredSections.push(`${safeNext.length} pengumuman`);
        }

        if (Array.isArray(payload.managedUsers)) {
          safeWriteStorageJson(MANAGED_USERS_STORAGE_KEY, payload.managedUsers);
          const safeNext = parseManagedUsersFromStorage(
            MANAGED_USERS_STORAGE_KEY,
            getDefaultManagedUsers()
          );
          setManagedUsers(safeNext);
          safeWriteStorageJson(MANAGED_USERS_STORAGE_KEY, safeNext);
          restoredSections.push(`${safeNext.length} akun`);
        }

        if (
          Array.isArray(payload.managedClasses) &&
          payload.managedClasses.length > 0
        ) {
          safeWriteStorageJson(
            MANAGED_CLASSES_STORAGE_KEY,
            payload.managedClasses
          );
          const safeNext = parseManagedClassesFromStorage(
            MANAGED_CLASSES_STORAGE_KEY,
            getDefaultManagedClasses()
          );
          setManagedClasses(safeNext);
          safeWriteStorageJson(MANAGED_CLASSES_STORAGE_KEY, safeNext);
          restoredSections.push(`${safeNext.length} kelas`);
        }

        if (
          typeof payload.financeConfig === 'object' &&
          payload.financeConfig !== null &&
          !Array.isArray(payload.financeConfig)
        ) {
          safeWriteStorageJson(FINANCE_CONFIG_STORAGE_KEY, payload.financeConfig);
          const safeNext = parseSchoolFinanceConfigFromStorage(
            FINANCE_CONFIG_STORAGE_KEY,
            getDefaultFinanceConfig()
          );
          setFinanceConfig(safeNext);
          safeWriteStorageJson(FINANCE_CONFIG_STORAGE_KEY, safeNext);
          restoredSections.push('konfigurasi keuangan');
        }

        return {
          ok: true,
          summary:
            restoredSections.length > 0
              ? `Berhasil memulihkan: ${restoredSections.join(', ')}.`
              : 'Data backup berhasil dipulihkan.',
        };
      } catch {
        return {
          ok: false,
          error: 'Terjadi kesalahan saat membaca dan memulihkan isi berkas backup.',
        };
      }
    },
    []
  );

  const resetAllSimulationData = useCallback(() => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (
          key &&
          (key.startsWith('jurnal_ceria') || key.startsWith('jurnal-ceria'))
        ) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage access errors in private mode
    }

    const defaultProfile = {
      ...DEFAULT_SCHOOL_PROFILE,
      semester: 'Ganjil' as const,
      npsn: '',
      address: '',
      principalName: '',
    };
    setStudents(INITIAL_STUDENTS);
    setFeePayments(INITIAL_CLASS_FEE_PAYMENTS);
    setSavingsTransactions(INITIAL_CLASS_SAVINGS_TRANSACTIONS);
    setSchoolProfile(defaultProfile);
    setParentAccount(getDefaultParentAccount());
    setAnnouncements(INITIAL_SCHOOL_ANNOUNCEMENTS);
    setManagedUsers(getDefaultManagedUsers());
    setManagedClasses(getDefaultManagedClasses());
    setFinanceConfig(getDefaultFinanceConfig());
  }, []);

  const value = useMemo<JournalDataContextValue>(
    () => ({
      students,
      classOptions,
      activeTeacherClass,
      feePayments,
      savingsTransactions,
      schoolProfile,
      parentAccount,
      announcements,
      managedUsers,
      managedClasses,
      financeConfig,
      addStudent,
      updateStudent,
      moveStudentClass,
      deleteStudent,
      updateStudentDailyStatus,
      restoreStudentSnapshot,
      markFeePaid,
      createBulkBills,
      createIndividualBill,
      addSavingsTransaction,
      saveSchoolProfile,
      saveParentAccount,
      saveAnnouncement,
      deleteAnnouncement,
      saveManagedUser,
      toggleManagedUserStatus,
      deleteManagedUser,
      saveManagedClass,
      deleteManagedClass,
      saveFinanceConfig,
      upsertClassFeeTariff,
      exportBackupSnapshot,
      importBackupSnapshot,
      resetAllSimulationData,
    }),
    [
      students,
      classOptions,
      activeTeacherClass,
      feePayments,
      savingsTransactions,
      schoolProfile,
      parentAccount,
      announcements,
      managedUsers,
      managedClasses,
      financeConfig,
      addStudent,
      updateStudent,
      moveStudentClass,
      deleteStudent,
      updateStudentDailyStatus,
      restoreStudentSnapshot,
      markFeePaid,
      createBulkBills,
      createIndividualBill,
      addSavingsTransaction,
      saveSchoolProfile,
      saveParentAccount,
      saveAnnouncement,
      deleteAnnouncement,
      saveManagedUser,
      toggleManagedUserStatus,
      deleteManagedUser,
      saveManagedClass,
      deleteManagedClass,
      saveFinanceConfig,
      upsertClassFeeTariff,
      exportBackupSnapshot,
      importBackupSnapshot,
      resetAllSimulationData,
    ]
  );

  return (
    <JournalDataContext.Provider value={value}>
      {children}
    </JournalDataContext.Provider>
  );
};

export function useJournalData(): JournalDataContextValue {
  const ctx = useContext(JournalDataContext);
  if (!ctx) {
    throw new Error('useJournalData must be used inside JournalDataProvider');
  }
  return ctx;
}
