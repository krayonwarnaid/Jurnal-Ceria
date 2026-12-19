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
  FeePaymentRecord,
  ParentAccountConfig,
  SavingsTransaction,
  SchoolAnnouncement,
  SchoolProfileConfig,
  StudentRecord,
} from '../types/journal';
import {
  computeInitials,
  parseAnnouncementsFromStorage,
  parseFeePaymentsFromStorage,
  parseParentAccountFromStorage,
  parseSavingsTransactionsFromStorage,
  parseSchoolProfileFromStorage,
  parseStudentsFromStorage,
  safeWriteStorageJson,
} from '../utils/safeStorage';

export const STUDENTS_STORAGE_KEY = 'jurnal_ceria_students_v1';
export const PROFILE_STORAGE_KEY = 'jurnal_ceria_profile_v1';
export const PARENT_ACCOUNT_STORAGE_KEY = 'jurnal_ceria_parent_account_v1';
export const ANNOUNCEMENTS_STORAGE_KEY = 'jurnal_ceria_announcements_v1';
export const FEE_PAYMENTS_STORAGE_KEY = 'jurnal_ceria_treasurer_fees_v1';
export const SAVINGS_STORAGE_KEY = 'jurnal_ceria_treasurer_savings_v1';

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
  feePayments: FeePaymentRecord[];
  savingsTransactions: SavingsTransaction[];
  schoolProfile: SchoolProfileConfig;
  parentAccount: ParentAccountConfig;
  announcements: SchoolAnnouncement[];
  addStudent: (payload: StudentFormPayload) => StudentRecord;
  updateStudent: (studentId: string, payload: StudentFormPayload) => void;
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
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const classOptions = useMemo(() => {
    const merged = new Set<string>(CLASS_GROUP_OPTIONS);
    for (const s of students) {
      if (s.className && s.className.trim()) {
        merged.add(s.className.trim());
      }
    }
    return Array.from(merged);
  }, [students]);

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
      setAnnouncements((prev) => {
        const safePrev = Array.isArray(prev) ? prev : [];
        const next = isNew
          ? [item, ...safePrev]
          : safePrev.map((existing) => (existing.id === item.id ? item : existing));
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

  const value = useMemo<JournalDataContextValue>(
    () => ({
      students,
      classOptions,
      feePayments,
      savingsTransactions,
      schoolProfile,
      parentAccount,
      announcements,
      addStudent,
      updateStudent,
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
    }),
    [
      students,
      classOptions,
      feePayments,
      savingsTransactions,
      schoolProfile,
      parentAccount,
      announcements,
      addStudent,
      updateStudent,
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
