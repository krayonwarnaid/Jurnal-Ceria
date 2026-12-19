import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  HelpCircle,
  Info,
  LayoutGrid,
  List,
  Lock,
  Megaphone,
  MessageCircle,
  Moon,
  Search,
  Send,
  Sun,
  User,
  X,
} from 'lucide-react';
import { ActivityView } from './components/ActivityView';
import { AnnouncementManagerModal } from './components/AnnouncementManagerModal';
import { BottomNav } from './components/BottomNav';
import { ChildDoodleBackdrop } from './components/ChildDoodleBackdrop';
import { ConfirmSubmitModal } from './components/ConfirmSubmitModal';
import { HelpCenterModal } from './components/HelpCenterModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ParentAccountModal } from './components/ParentAccountModal';
import { ParentBottomNav } from './components/ParentBottomNav';
import { ParentDailyView } from './components/ParentDailyView';
import {
  ParentKegiatanView,
  ParentKeuanganView,
  ParentRaporView,
  ParentTabunganView,
} from './components/ParentPortalTabs';
import { ProfileView } from './components/ProfileView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RecapView } from './components/SecondaryTabs';
import { RoleSwitcherDropdown } from './components/RoleSwitcherDropdown';
import { SpotlightTour } from './components/SpotlightTour';
import { NarrativeReportView } from './components/NarrativeReportView';
import { StudentCard } from './components/StudentCard';
import { StudentDetailSheet } from './components/StudentDetailSheet';
import { StudentInfoModal } from './components/StudentInfoModal';
import { TreasurerBottomNav } from './components/TreasurerBottomNav';
import {
  TreasurerBerandaView,
  TreasurerLaporanView,
  TreasurerRiwayatView,
  TreasurerSppView,
  TreasurerTabunganView,
} from './components/TreasurerPortalTabs';
import { UndoToast } from './components/UndoToast';
import { TourGuide, TourStep } from './data/tourGuides';
import {
  INITIAL_SCHOOL_ANNOUNCEMENTS,
  TEACHER_WHATSAPP_NUMBER,
} from './data/parentPortalData';
import {
  INITIAL_CLASS_FEE_PAYMENTS,
  INITIAL_CLASS_SAVINGS_TRANSACTIONS,
} from './data/treasurerData';
import { INITIAL_SUBMITTED_REPORTS } from './data/reportHistory';
import {
  DEFAULT_SCHOOL_PROFILE,
  INITIAL_SCHEDULE_ITEMS,
  INITIAL_STUDENTS,
} from './data/students';
import {
  AppTab,
  FeePaymentRecord,
  HomeActivityConfig,
  ParentAccountConfig,
  ParentTab,
  SavingsTransaction,
  ScheduleItem,
  SchoolAnnouncement,
  SchoolProfileConfig,
  SharedMiniReport,
  SimulatedTimeOption,
  StudentRecord,
  SubmittedReport,
  TreasurerTab,
  UndoToastState,
} from './types/journal';
import {
  formatDateDDMMYYYY,
  formatTimeWibDisplay,
  getCurrentWibTimeString,
  parseTimeToMinutes,
} from './utils/dateFormat';
import {
  parseAnnouncementsFromStorage,
  parseFeePaymentsFromStorage,
  parseParentAccountFromStorage,
  parseSavingsTransactionsFromStorage,
  parseSchoolProfileFromStorage,
  safeWriteStorageJson,
} from './utils/safeStorage';

const PROFILE_STORAGE_KEY = 'jurnal_ceria_profile_v1';
const PARENT_ACCOUNT_STORAGE_KEY = 'jurnal_ceria_parent_account_v1';
const ANNOUNCEMENTS_STORAGE_KEY = 'jurnal_ceria_announcements_v1';
const FEE_PAYMENTS_STORAGE_KEY = 'jurnal_ceria_treasurer_fees_v1';
const SAVINGS_STORAGE_KEY = 'jurnal_ceria_treasurer_savings_v1';

export default function App() {
  const [viewMode, setViewMode] = useState<'guru' | 'ibu' | 'bendahara'>('guru');
  const [activeTab, setActiveTab] = useState<AppTab>('beranda');
  const [parentTab, setParentTab] = useState<ParentTab>('beranda');
  const [treasurerTab, setTreasurerTab] = useState<TreasurerTab>('beranda');
  const [sppShortcutFilter, setSppShortcutFilter] = useState<
    'all' | 'pending' | 'paid'
  >('all');
  const [students, setStudents] = useState<StudentRecord[]>(INITIAL_STUDENTS);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [selectedStudentInfo, setSelectedStudentInfo] = useState<StudentRecord | null>(null);
  const [studentViewMode, setStudentViewMode] = useState<'list' | 'grid'>('list');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSubmittedToday, setIsSubmittedToday] = useState(false);
  const [undoToast, setUndoToast] = useState<UndoToastState | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [itemsPerPage, setItemsPerPage] = useState<5 | 10 | 15>(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [submittedReports, setSubmittedReports] = useState<SubmittedReport[]>(
    INITIAL_SUBMITTED_REPORTS
  );
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>(
    INITIAL_SCHEDULE_ITEMS
  );
  const [simulatedTime, setSimulatedTime] = useState<SimulatedTimeOption>(null);
  const [realWibTime, setRealWibTime] = useState<string>(() =>
    getCurrentWibTimeString()
  );
  const [publishedHomeActivity, setPublishedHomeActivity] =
    useState<HomeActivityConfig>({
      includeHomeActivity: false,
      homeActivityTitle: '',
      homeActivityDesc: '',
    });
  const [sharedMiniReports, setSharedMiniReports] = useState<
    Record<string, SharedMiniReport>
  >({});

  const [schoolProfile, setSchoolProfile] = useState<SchoolProfileConfig>(() =>
    parseSchoolProfileFromStorage(PROFILE_STORAGE_KEY, DEFAULT_SCHOOL_PROFILE)
  );

  const [parentAccount, setParentAccount] = useState<ParentAccountConfig>(() => {
    const fallbackParentName = INITIAL_STUDENTS[1]?.parentName || 'Ayah Hendra';
    const fallback: ParentAccountConfig = {
      parentName: fallbackParentName,
      whatsappNumber: '+6281234567890',
      pinLockEnabled: false,
      parentPin: '',
    };
    return parseParentAccountFromStorage(PARENT_ACCOUNT_STORAGE_KEY, fallback);
  });

  const [isParentAccountModalOpen, setIsParentAccountModalOpen] = useState(false);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [activeTourGuide, setActiveTourGuide] = useState<TourGuide | null>(null);
  const [activeTourStepId, setActiveTourStepId] = useState<string | null>(null);
  const [rekapSubTab, setRekapSubTab] = useState<'rekap' | 'riwayat'>('rekap');
  const [rekapChartGranularity, setRekapChartGranularity] = useState<'daily' | 'weekly'>('daily');
  const [rekapTourResetCount, setRekapTourResetCount] = useState(0);
  const [raporTourResetCount, setRaporTourResetCount] = useState(0);
  const [kelasTourResetCount, setKelasTourResetCount] = useState(0);
  const [announcementTourResetCount, setAnnouncementTourResetCount] = useState(0);
  const [administrasiTourResetCount, setAdministrasiTourResetCount] = useState(0);
  const [announcements, setAnnouncements] = useState<SchoolAnnouncement[]>(() =>
    parseAnnouncementsFromStorage(ANNOUNCEMENTS_STORAGE_KEY, INITIAL_SCHOOL_ANNOUNCEMENTS)
  );
  const [feePayments, setFeePayments] = useState<FeePaymentRecord[]>(() =>
    parseFeePaymentsFromStorage(FEE_PAYMENTS_STORAGE_KEY, INITIAL_CLASS_FEE_PAYMENTS)
  );
  const [savingsTransactions, setSavingsTransactions] = useState<
    SavingsTransaction[]
  >(() =>
    parseSavingsTransactionsFromStorage(
      SAVINGS_STORAGE_KEY,
      INITIAL_CLASS_SAVINGS_TRANSACTIONS
    )
  );
  const [pinModalTarget, setPinModalTarget] = useState<'guru' | 'ibu' | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [showPinInput, setShowPinInput] = useState(false);

  const [selectedBendaharaClass, setSelectedBendaharaClass] = useState<string>('Semua Kelas');

  const filteredStudentsForTreasurer = useMemo(() => {
    if (selectedBendaharaClass === 'Semua Kelas') return students;
    return students.filter((s) => s.className === selectedBendaharaClass);
  }, [students, selectedBendaharaClass]);

  const filteredStudentIdsForTreasurer = useMemo(
    () => new Set(filteredStudentsForTreasurer.map((s) => s.id)),
    [filteredStudentsForTreasurer]
  );

  const filteredFeePaymentsForTreasurer = useMemo(() => {
    if (selectedBendaharaClass === 'Semua Kelas') return feePayments;
    return feePayments.filter((p) => filteredStudentIdsForTreasurer.has(p.studentId || ''));
  }, [feePayments, selectedBendaharaClass, filteredStudentIdsForTreasurer]);

  const filteredSavingsTransactionsForTreasurer = useMemo(() => {
    if (selectedBendaharaClass === 'Semua Kelas') return savingsTransactions;
    return savingsTransactions.filter((tx) => filteredStudentIdsForTreasurer.has(tx.studentId || ''));
  }, [savingsTransactions, selectedBendaharaClass, filteredStudentIdsForTreasurer]);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('jurnal_ceria_theme_v1') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    window.__JURNAL_CERIA_MOUNTED__ = true;
    if (typeof window.__JURNAL_CERIA_BOOT_TIMER__ === 'number') {
      window.clearTimeout(window.__JURNAL_CERIA_BOOT_TIMER__);
      window.__JURNAL_CERIA_BOOT_TIMER__ = undefined;
    }
    try {
      sessionStorage.removeItem('jurnal_ceria_boot_retry_at');
    } catch {
      // Ignore sessionStorage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    try {
      localStorage.setItem('jurnal_ceria_theme_v1', isDarkMode ? 'dark' : 'light');
    } catch {}
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDarkMode ? '#0f172a' : '#0d9488');
    }
  }, [isDarkMode]);

  const homeroomTeacherName = useMemo(() => {
    const safeTeachers = Array.isArray(schoolProfile.teachers)
      ? schoolProfile.teachers
      : [];
    const waliNames = safeTeachers
      .filter((t) => t && t.role === 'Wali Kelas' && typeof t.name === 'string' && t.name.trim())
      .map((t) => t.name.trim());
    if (waliNames.length > 0) return waliNames.join(', ');
    return safeTeachers[0]?.name?.trim() || 'Ibu Sari';
  }, [schoolProfile.teachers]);

  const toastTimerRef = useRef<number | null>(null);

  const todayDate = useMemo(() => formatDateDDMMYYYY(new Date()), []);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const counts = useMemo(() => {
    let good = 0;
    let note = 0;
    let absent = 0;
    for (const s of students) {
      if (s.status === 'good') good += 1;
      else if (s.status === 'note') note += 1;
      else absent += 1;
    }
    return { good, note, absent };
  }, [students]);

  const bimaStudent = useMemo(
    () => students.find((s) => s.id === 's2') ?? students[1] ?? students[0],
    [students]
  );

  const bimaFeePayments = useMemo(
    () =>
      feePayments.filter(
        (item) => (item.studentId ?? 's2') === bimaStudent.id
      ),
    [feePayments, bimaStudent.id]
  );

  const bimaSavingsTransactions = useMemo(
    () =>
      savingsTransactions.filter(
        (item) => (item.studentId ?? 's2') === bimaStudent.id
      ),
    [savingsTransactions, bimaStudent.id]
  );

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(query) ||
        s.name.toLowerCase().includes(query)
    );
  }, [students, searchQuery]);

  const totalFiltered = filteredStudents.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalFiltered);

  const paginatedStudents = useMemo(
    () => filteredStudents.slice(startIndex, endIndex),
    [filteredStudents, startIndex, endIndex]
  );

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleItemsPerPageChange = (value: 5 | 10 | 15) => {
    setItemsPerPage(value);
    setCurrentPage(1);
  };

  const clearToastTimer = () => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearToastTimer();
  }, []);

  // Real-time WIB clock ticker (every 30 seconds)
  useEffect(() => {
    const syncClock = () => setRealWibTime(getCurrentWibTimeString());
    syncClock();
    const timer = window.setInterval(syncClock, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeTimeString = simulatedTime ?? realWibTime;
  const activeMinutes = parseTimeToMinutes(activeTimeString);

  const activeScheduleItem = useMemo(() => {
    return (
      scheduleItems.find((item) => {
        const startMin = parseTimeToMinutes(item.startTime);
        const endMin = parseTimeToMinutes(item.endTime);
        return activeMinutes >= startMin && activeMinutes < endMin;
      }) ?? null
    );
  }, [scheduleItems, activeMinutes]);

  const nextScheduleItem = useMemo(() => {
    return (
      scheduleItems.find(
        (item) => parseTimeToMinutes(item.startTime) > activeMinutes
      ) ?? null
    );
  }, [scheduleItems, activeMinutes]);

  const todayAspects = useMemo(
    () => Array.from(new Set(scheduleItems.map((item) => item.aspect))),
    [scheduleItems]
  );

  const todayActivitySummary = useMemo(() => {
    if (activeScheduleItem) return activeScheduleItem.title;
    return scheduleItems.map((item) => item.title).slice(0, 2).join(' & ');
  }, [activeScheduleItem, scheduleItems]);

  const parentWhatsappUrl = useMemo(() => {
    const openingText = `Halo Bu Guru ${schoolProfile.className}, saya orang tua dari ${bimaStudent.fullName} ingin berdiskusi singkat mengenai perkembangan ananda tanggal ${todayDate}. Terima kasih.`;
    return `https://wa.me/${TEACHER_WHATSAPP_NUMBER}?text=${encodeURIComponent(
      openingText
    )}`;
  }, [schoolProfile.className, bimaStudent.fullName, todayDate]);

  const showUndoToast = (message: string, onUndo: () => void) => {
    clearToastTimer();
    const toastId = String(Date.now());
    setUndoToast({
      id: toastId,
      message,
      onUndo: () => {
        onUndo();
        clearToastTimer();
        setUndoToast(null);
      },
    });
    toastTimerRef.current = window.setTimeout(() => {
      setUndoToast(null);
      toastTimerRef.current = null;
    }, 5000);
  };

  const showNoticeToast = (message: string) => {
    clearToastTimer();
    const toastId = String(Date.now());
    setUndoToast({
      id: toastId,
      message,
    });
    toastTimerRef.current = window.setTimeout(() => {
      setUndoToast(null);
      toastTimerRef.current = null;
    }, 3500);
  };

  const handleApplyStudentUpdate = (
    studentId: string,
    updates: Pick<
      StudentRecord,
      | 'status'
      | 'absentReason'
      | 'tags'
      | 'customNote'
      | 'audioUrl'
      | 'audioDuration'
      | 'isSimulatedAudio'
    >
  ) => {
    const previousStudent = students.find((s) => s.id === studentId);
    if (!previousStudent) return;

    setStudents((prev) =>
      prev.map((student) =>
        student.id === studentId ? { ...student, ...updates } : student
      )
    );
    setSelectedStudentId(null);

    showUndoToast(`Tersimpan untuk ${previousStudent.name}`, () => {
      setStudents((prev) =>
        prev.map((student) =>
          student.id === studentId ? previousStudent : student
        )
      );
    });
  };

  const handleSaveScheduleItem = (item: ScheduleItem, isNew: boolean) => {
    const nextList = (
      isNew
        ? [...scheduleItems, item]
        : scheduleItems.map((existing) =>
            existing.id === item.id ? item : existing
          )
    ).sort(
      (a, b) =>
        parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
    );

    setScheduleItems(nextList);

    if (isSubmittedToday) {
      const nextAspects = Array.from(new Set(nextList.map((s) => s.aspect)));
      const nextActive =
        nextList.find((s) => {
          const startMin = parseTimeToMinutes(s.startTime);
          const endMin = parseTimeToMinutes(s.endTime);
          return activeMinutes >= startMin && activeMinutes < endMin;
        }) ?? nextList[0];

      setSubmittedReports((prev) =>
        prev.map((rep) =>
          rep.date === todayDate
            ? {
                ...rep,
                aspects: nextAspects,
                activityTitle: nextActive ? nextActive.title : '',
              }
            : rep
        )
      );
    }

    showNoticeToast(
      isNew ? '✓ Jadwal baru ditambahkan' : '✓ Jadwal kegiatan diperbarui'
    );
  };

  const handleDeleteScheduleItem = (id: string) => {
    const nextList = scheduleItems.filter((item) => item.id !== id);
    setScheduleItems(nextList);
    showNoticeToast('✓ Jadwal kegiatan dihapus');
  };

  const handleShareMiniReport = (miniReport: SharedMiniReport) => {
    const targetStudent = students.find((s) => s.id === miniReport.studentId);
    setSharedMiniReports((prev) => ({
      ...prev,
      [miniReport.studentId]: miniReport,
    }));
    showNoticeToast(
      `✓ Rapor mini ${targetStudent?.name ?? 'anak'} dibagikan ke Wali Murid`
    );
  };

  const handleSaveProfile = (updated: SchoolProfileConfig) => {
    setSchoolProfile(updated);
    safeWriteStorageJson(PROFILE_STORAGE_KEY, updated);
    showNoticeToast('✓ Pengaturan profil berhasil disimpan');
  };

  const handleSaveParentAccount = (updated: ParentAccountConfig) => {
    setParentAccount(updated);
    safeWriteStorageJson(PARENT_ACCOUNT_STORAGE_KEY, updated);
    setIsParentAccountModalOpen(false);
    showNoticeToast('✓ Pengaturan akun wali berhasil disimpan');
  };

  const handleSaveAnnouncement = (
    item: SchoolAnnouncement,
    isNew: boolean
  ) => {
    setAnnouncements((prev) => {
      const safePrev = Array.isArray(prev) ? prev : [];
      const next = isNew
        ? [item, ...safePrev]
        : safePrev.map((existing) => (existing.id === item.id ? item : existing));
      safeWriteStorageJson(ANNOUNCEMENTS_STORAGE_KEY, next);
      return next;
    });
    showNoticeToast(
      isNew
        ? '✓ Pengumuman berhasil dipublikasikan ke wali murid'
        : '✓ Perubahan pengumuman berhasil disimpan'
    );
  };

  const handleDeleteAnnouncement = (id: string) => {
    setAnnouncements((prev) => {
      const safePrev = Array.isArray(prev) ? prev : [];
      const next = safePrev.filter((item) => item.id !== id);
      safeWriteStorageJson(ANNOUNCEMENTS_STORAGE_KEY, next);
      return next;
    });
    showNoticeToast('✓ Pengumuman berhasil dihapus');
  };

  const handleMarkFeePaid = (paymentId: string, method: string) => {
    const targetRecord = feePayments.find((item) => item.id === paymentId);
    const receiptSuffix = String(Date.now()).slice(-4);
    const nextList = feePayments.map((item) =>
      item.id === paymentId
        ? {
            ...item,
            status: 'paid' as const,
            paidDate: todayDate,
            paymentMethod: method,
            receiptNumber:
              item.receiptNumber ||
              `KW-JC-${new Date().getFullYear()}-${receiptSuffix}`,
          }
        : item
    );
    setFeePayments(nextList);
    safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, nextList);
    showNoticeToast(
      `✓ SPP ${targetRecord?.studentName ?? 'siswa'} ditandai lunas`
    );
  };

  const handleCreateBulkBills = (payload: {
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

    if (newBills.length === 0) {
      const scopeLabel =
        payload.targetClass && payload.targetClass !== 'Semua Kelas'
          ? `siswa di ${payload.targetClass}`
          : 'siswa';
      showNoticeToast(`Semua ${scopeLabel} sudah memiliki tagihan ${payload.periodLabel}`);
      return;
    }

    const nextList = [...newBills, ...feePayments];
    setFeePayments(nextList);
    safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, nextList);
    showNoticeToast(
      `✓ ${newBills.length} tagihan ${payload.periodLabel} berhasil diterbitkan`
    );
  };

  const handleCreateIndividualBill = (payload: {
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
      className: student?.className ?? 'Kel. Bintang Kejora',
      title: finalTitle,
      periodLabel: payload.periodLabel,
      year: payload.year,
      amount: payload.amount,
      status: 'pending',
      dueDate: payload.dueDate,
      note: payload.note?.trim(),
    };

    const nextList = [newBill, ...feePayments];
    setFeePayments(nextList);
    safeWriteStorageJson(FEE_PAYMENTS_STORAGE_KEY, nextList);
    showNoticeToast(
      `✓ Tagihan untuk ${student?.name ?? 'siswa'} berhasil diterbitkan`
    );
  };

  const handleAddSavingsTransaction = (payload: {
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
      className: targetStudent?.className ?? 'Kel. Bintang Kejora',
      type: payload.type,
      amount: payload.amount,
      date: payload.date || todayDate,
      note: payload.note,
    };
    const nextList = [created, ...savingsTransactions];
    setSavingsTransactions(nextList);
    safeWriteStorageJson(SAVINGS_STORAGE_KEY, nextList);
    showNoticeToast(
      `✓ ${payload.type === 'deposit' ? 'Setoran' : 'Penarikan'} tabungan ${
        targetStudent?.name ?? 'siswa'
      } dicatat`
    );
  };

  const handleNavigateTourTab = useCallback(
    (tab: AppTab | ParentTab | TreasurerTab) => {
      if (viewMode === 'guru') {
        setActiveTab(tab as AppTab);
      } else if (viewMode === 'bendahara') {
        setTreasurerTab(tab as TreasurerTab);
      } else {
        setParentTab(tab as ParentTab);
      }
    },
    [viewMode]
  );

  const handleTourStepChange = useCallback((step: TourStep, guide: TourGuide) => {
    setActiveTourStepId(step.id);
    if (guide.id === 'guru-rekap') {
      setRekapSubTab('rekap');
      if (step.id === 'guru-rekap-daily') {
        setRekapChartGranularity('daily');
      } else if (step.id === 'guru-rekap-weekly-pdf') {
        setRekapChartGranularity('weekly');
      }
    } else if (guide.id === 'guru-pengumuman') {
      if (step.id === 'guru-pengumuman-header-btn') {
        setIsAnnouncementModalOpen(false);
      } else {
        setIsAnnouncementModalOpen(true);
      }
    }
  }, []);

  const handleRequestSwitchToGuru = () => {
    if (viewMode === 'guru') return;
    setIsHelpOpen(false);
    setActiveTourGuide(null);
    setActiveTourStepId(null);
    if (schoolProfile.pinLockEnabled && schoolProfile.teacherPin.length === 6) {
      setPinInput('');
      setPinError('');
      setShowPinInput(false);
      setPinModalTarget('guru');
      return;
    }
    setViewMode('guru');
  };

  const handleRequestSwitchToIbu = () => {
    if (viewMode === 'ibu') return;
    setIsHelpOpen(false);
    setActiveTourGuide(null);
    setActiveTourStepId(null);
    if (parentAccount.pinLockEnabled && parentAccount.parentPin.length === 6) {
      setPinInput('');
      setPinError('');
      setShowPinInput(false);
      setPinModalTarget('ibu');
      return;
    }
    setViewMode('ibu');
  };

  const handleRequestSwitchToBendahara = () => {
    if (viewMode === 'bendahara') return;
    setIsHelpOpen(false);
    setActiveTourGuide(null);
    setActiveTourStepId(null);
    setSppShortcutFilter('all');
    setViewMode('bendahara');
  };

  const handleSubmitPinUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedPin =
      pinModalTarget === 'ibu'
        ? parentAccount.parentPin
        : schoolProfile.teacherPin;

    if (pinInput === expectedPin && pinModalTarget) {
      const target = pinModalTarget;
      setPinModalTarget(null);
      setPinInput('');
      setPinError('');
      setViewMode(target);
    } else {
      setPinError('PIN tidak sesuai. Silakan coba lagi.');
    }
  };

  const handleConfirmSubmit = (homeActivity: HomeActivityConfig) => {
    const prevSubmitted = isSubmittedToday;
    const prevReports = submittedReports;
    const prevHomeActivity = publishedHomeActivity;

    const todaySnapshot: SubmittedReport = {
      id: `rep-${todayDate}`,
      date: todayDate,
      timestampMs: Date.now(),
      goodCount: counts.good,
      noteCount: counts.note,
      absentCount: counts.absent,
      aspects: [...todayAspects],
      activityTitle: todayActivitySummary,
      includeHomeActivity: homeActivity.includeHomeActivity,
      homeActivityTitle: homeActivity.homeActivityTitle,
      homeActivityDesc: homeActivity.homeActivityDesc,
      students: students.map((s) => ({ ...s, tags: [...s.tags] })),
    };

    setSubmittedReports((prev) => [
      todaySnapshot,
      ...prev.filter((rep) => rep.date !== todayDate),
    ]);
    setPublishedHomeActivity(homeActivity);
    setIsSubmittedToday(true);
    setIsConfirmOpen(false);

    showUndoToast('Laporan kelas hari ini terkirim', () => {
      setIsSubmittedToday(prevSubmitted);
      setSubmittedReports(prevReports);
      setPublishedHomeActivity(prevHomeActivity);
    });
  };

  const getPrimaryActionLabel = () => {
    if (isSubmittedToday) {
      return '✓ Terkirim • Perbarui Laporan';
    }
    if (counts.note === 0 && counts.absent === 0) {
      return 'Kirim Massal Laporan';
    }
    if (counts.note > 0) {
      return `Kirim Laporan (${counts.note} Catatan)`;
    }
    return `Kirim Laporan (${counts.absent} Tidak Hadir)`;
  };

  return (
    <div className="relative min-h-dvh w-full overflow-x-clip bg-gradient-to-br from-sky-50/80 via-white to-emerald-50/70 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-teal-950/40 dark:text-slate-100 transition-colors duration-200">
      <ChildDoodleBackdrop />
      <OfflineIndicator />

      {/* Sticky Top Header */}
      <header className="print:hidden sticky top-0 z-50 w-full border-b border-teal-100/80 bg-gradient-to-r from-sky-50/95 via-teal-50/90 to-emerald-50/95 backdrop-blur-md not-italic dark:border-slate-800/90 dark:from-slate-900/95 dark:via-slate-900/95 dark:to-teal-950/90 transition-colors duration-200">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-1.5 px-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <img
              src="/assets/aistudio/journal_17daf5e4.png"
              alt="Logo Jurnal Ceria"
              className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 object-contain"
            />
            <div className="shrink-0">
              <h1 className="whitespace-nowrap text-sm sm:text-base md:text-lg font-bold tracking-tight text-slate-900 leading-none dark:text-slate-100">
                JURNAL CERIA
              </h1>
              <p className="whitespace-nowrap text-[10px] sm:text-xs font-semibold text-sky-700 tabular-nums leading-tight mt-0.5 dark:text-teal-300">
                {viewMode === 'bendahara'
                  ? 'Portal Bendahara'
                  : schoolProfile.schoolName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton />

            {viewMode === 'guru' && (
              <button
                type="button"
                data-tour="guru-announcement-btn"
                onClick={() => setIsAnnouncementModalOpen(true)}
                aria-label="Kelola Pengumuman Kelas"
                title="Kelola Pengumuman Kelas"
                className="flex h-8 w-8 sm:h-[36px] sm:w-[36px] shrink-0 items-center justify-center rounded-full border border-teal-200/90 bg-gradient-to-br from-sky-50 via-teal-50 to-emerald-50 text-teal-700 shadow-sm transition-all hover:from-sky-100 hover:via-teal-100 hover:to-emerald-100 active:scale-[0.95] dark:border-teal-500/35 dark:from-teal-500/20 dark:via-sky-500/15 dark:to-emerald-500/20 dark:text-teal-300 dark:hover:from-teal-500/30 dark:hover:to-emerald-500/30"
              >
                <Megaphone className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsHelpOpen(true)}
              aria-label="Bantuan"
              title="Pusat Bantuan & Tutorial"
              className="flex h-8 w-8 sm:h-[36px] sm:w-[36px] shrink-0 items-center justify-center rounded-full border border-sky-200/90 bg-white/95 text-sky-700 shadow-sm transition-all hover:bg-sky-50 hover:text-teal-700 active:scale-[0.95] dark:border-sky-500/35 dark:bg-slate-800/90 dark:text-sky-300 dark:hover:bg-slate-800 dark:hover:text-teal-300"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setIsDarkMode((prev) => !prev)}
              aria-pressed={isDarkMode}
              aria-label={isDarkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={isDarkMode ? 'Mode Terang' : 'Mode Gelap'}
              className="flex h-8 w-8 sm:h-[36px] sm:w-[36px] shrink-0 items-center justify-center rounded-xl border border-teal-100/80 bg-white/90 text-slate-700 transition-colors hover:bg-white active:scale-[0.96] dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-amber-300 dark:hover:bg-slate-800"
            >
              {isDarkMode ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <RoleSwitcherDropdown
              activeRole={viewMode}
              onSelectGuru={handleRequestSwitchToGuru}
              onSelectIbu={handleRequestSwitchToIbu}
              onSelectBendahara={handleRequestSwitchToBendahara}
              onSelectComingSoon={(roleLabel) =>
                showNoticeToast(`Simulasi peran ${roleLabel} segera hadir`)
              }
            />

            {viewMode === 'ibu' && (
              <button
                type="button"
                onClick={() => setIsParentAccountModalOpen(true)}
                aria-label="Pengaturan Akun Wali Murid"
                title="Profil Wali Murid"
                className="flex h-8 w-8 sm:h-[36px] sm:w-[36px] shrink-0 items-center justify-center rounded-full border border-teal-200/80 bg-white/95 text-teal-700 shadow-sm transition-all hover:bg-teal-50 active:scale-[0.95] dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-teal-300 dark:hover:bg-slate-800"
              >
                <User className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 mx-auto max-w-5xl px-4 pt-4 pb-24 sm:px-6">
        {viewMode === 'ibu' ? (
          <div key={parentTab} className="animate-tab-enter">
            {parentTab === 'beranda' && (
              <ParentDailyView
                student={bimaStudent}
                todayDate={todayDate}
                activeScheduleItem={activeScheduleItem}
                nextScheduleItem={nextScheduleItem}
                activeTimeString={activeTimeString}
                scheduleItems={scheduleItems}
                reports={submittedReports}
                announcements={announcements}
                homeActivity={publishedHomeActivity}
                miniReport={sharedMiniReports[bimaStudent.id] ?? null}
                className={schoolProfile.className}
                schoolName={schoolProfile.schoolName}
              />
            )}

            {parentTab === 'kegiatan' && (
              <ParentKegiatanView
                student={bimaStudent}
                scheduleItems={scheduleItems}
                activeScheduleItem={activeScheduleItem}
                activeTimeString={activeTimeString}
                className={schoolProfile.className}
              />
            )}

            {parentTab === 'tabungan' && (
              <ParentTabunganView
                student={bimaStudent}
                className={schoolProfile.className}
                transactions={bimaSavingsTransactions}
                todayDate={todayDate}
                schoolName={schoolProfile.schoolName}
                teacherName={homeroomTeacherName}
                onNotice={showNoticeToast}
              />
            )}

            {parentTab === 'rapor' && (
              <ParentRaporView
                student={bimaStudent}
                reports={submittedReports}
                todayDate={todayDate}
                liveAspects={todayAspects}
                sharedMiniReports={sharedMiniReports}
                className={schoolProfile.className}
                schoolName={schoolProfile.schoolName}
                teacherName={homeroomTeacherName}
                onNotice={showNoticeToast}
              />
            )}

            {parentTab === 'keuangan' && (
              <ParentKeuanganView
                student={bimaStudent}
                className={schoolProfile.className}
                schoolName={schoolProfile.schoolName}
                payments={bimaFeePayments}
                tourResetKey={administrasiTourResetCount}
                activeTourStepId={
                  activeTourGuide?.id === 'ibu-administrasi' ? activeTourStepId : null
                }
                onNotice={showNoticeToast}
              />
            )}
          </div>
        ) : viewMode === 'bendahara' ? (
          <div className="space-y-3">
            {/* Global Class Switcher Pill Bar for Bendahara */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none not-italic">
              {[
                'Semua Kelas',
                'Kel. Bintang Kejora',
                'Kel. Pelangi Ceria',
                'Kel. Matahari Pagi',
              ].map((cOpt) => {
                const active = selectedBendaharaClass === cOpt;
                return (
                  <button
                    key={cOpt}
                    type="button"
                    onClick={() => setSelectedBendaharaClass(cOpt)}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 text-white shadow-xs'
                        : 'border border-slate-200/80 bg-white/90 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cOpt}
                  </button>
                );
              })}
            </div>

            <div key={treasurerTab} className="animate-tab-enter">
              {treasurerTab === 'beranda' && (
                <TreasurerBerandaView
                  students={filteredStudentsForTreasurer}
                  allStudents={students}
                  feePayments={filteredFeePaymentsForTreasurer}
                  savingsTransactions={filteredSavingsTransactionsForTreasurer}
                  allSavingsTransactions={savingsTransactions}
                  className={selectedBendaharaClass === 'Semua Kelas' ? 'Seluruh Kelas' : selectedBendaharaClass}
                  selectedClass={selectedBendaharaClass}
                  todayDate={todayDate}
                  onNavigateTab={(nextTab) => {
                    setSppShortcutFilter('all');
                    setTreasurerTab(nextTab);
                  }}
                  onVerifySppShortcut={() => {
                    setSppShortcutFilter('pending');
                    setTreasurerTab('spp');
                  }}
                  onAddSavingsTransaction={handleAddSavingsTransaction}
                />
              )}

              {treasurerTab === 'spp' && (
                <TreasurerSppView
                  students={filteredStudentsForTreasurer}
                  allStudents={students}
                  feePayments={filteredFeePaymentsForTreasurer}
                  schoolName={schoolProfile.schoolName}
                  className={selectedBendaharaClass === 'Semua Kelas' ? 'Seluruh Kelas' : selectedBendaharaClass}
                  selectedClass={selectedBendaharaClass}
                  todayDate={todayDate}
                  initialStatusFilter={sppShortcutFilter}
                  onMarkPaid={handleMarkFeePaid}
                  onCreateBulkBills={handleCreateBulkBills}
                  onCreateIndividualBill={handleCreateIndividualBill}
                  onNotice={showNoticeToast}
                />
              )}

              {treasurerTab === 'tabungan' && (
                <TreasurerTabunganView
                  students={filteredStudentsForTreasurer}
                  allStudents={students}
                  savingsTransactions={filteredSavingsTransactionsForTreasurer}
                  allSavingsTransactions={savingsTransactions}
                  schoolName={schoolProfile.schoolName}
                  className={selectedBendaharaClass === 'Semua Kelas' ? 'Seluruh Kelas' : selectedBendaharaClass}
                  selectedClass={selectedBendaharaClass}
                  todayDate={todayDate}
                  onAddTransaction={handleAddSavingsTransaction}
                />
              )}

              {treasurerTab === 'riwayat' && (
                <TreasurerRiwayatView
                  students={filteredStudentsForTreasurer}
                  feePayments={filteredFeePaymentsForTreasurer}
                  savingsTransactions={filteredSavingsTransactionsForTreasurer}
                  schoolName={schoolProfile.schoolName}
                  className={selectedBendaharaClass === 'Semua Kelas' ? 'Seluruh Kelas' : selectedBendaharaClass}
                  todayDate={todayDate}
                  onNotice={showNoticeToast}
                />
              )}

              {treasurerTab === 'laporan' && (
                <TreasurerLaporanView
                  students={filteredStudentsForTreasurer}
                  feePayments={filteredFeePaymentsForTreasurer}
                  savingsTransactions={filteredSavingsTransactionsForTreasurer}
                  schoolName={schoolProfile.schoolName}
                  className={selectedBendaharaClass === 'Semua Kelas' ? 'Seluruh Kelas' : selectedBendaharaClass}
                  academicYear={schoolProfile.academicYear}
                  todayDate={todayDate}
                />
              )}
            </div>
          </div>
        ) : (
          <div key={activeTab} className="animate-tab-enter">
            {activeTab === 'beranda' && (
              <div className="space-y-4">
                {/* Soft Info Banner + Primary Action + Summary Numbers */}
                <section
                  data-tour="guru-hero-card"
                  aria-label="Ringkasan Kelas Hari Ini"
                  className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-600 via-teal-500 to-emerald-500 dark:from-sky-900 dark:via-teal-800 dark:to-emerald-800 p-4 text-white shadow-md shadow-teal-500/20 dark:shadow-none not-italic"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-xl"
                  />
                  {/* Subtle Corner Dots Accent */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 64 40"
                    className="pointer-events-none absolute top-2 right-2.5 h-8 w-14 opacity-30 select-none"
                    fill="none"
                  >
                    <circle cx="48" cy="10" r="3" fill="#FFFFFF" fillOpacity="0.8" />
                    <circle cx="58" cy="20" r="2.2" fill="#FFFFFF" fillOpacity="0.65" />
                    <circle cx="38" cy="8" r="1.8" fill="#FFFFFF" fillOpacity="0.7" />
                  </svg>

                  <div className="relative z-10">
                    <div className="flex items-start gap-2.5 pr-10">
                      <Info
                        className="mt-0.5 h-4 w-4 shrink-0 text-white/95"
                        aria-hidden="true"
                      />
                      <p className="text-xs sm:text-sm leading-relaxed text-white/95">
                        Semua anak otomatis berstatus{' '}
                        <strong className="font-semibold text-white">Baik &amp; Ceria</strong>.
                        Ketuk nama anak hanya jika ada catatan khusus hari ini.
                      </p>
                    </div>

                    <button
                      type="button"
                      data-tour="guru-send-mass-btn"
                      onClick={() => setIsConfirmOpen(true)}
                      className={`mt-3 mb-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold shadow-sm not-italic transition active:scale-[0.99] ${
                        isSubmittedToday
                          ? 'bg-white/90 text-emerald-800 hover:bg-white'
                          : 'bg-white text-teal-700 hover:bg-teal-50'
                      }`}
                    >
                      {!isSubmittedToday && (
                        <Send className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                      )}
                      <span className="whitespace-nowrap">{getPrimaryActionLabel()}</span>
                    </button>

                    <div className="border-t border-white/20 pt-2.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-white/90 tabular-nums">
                        <span className="font-bold text-white">{counts.good} Baik</span>
                        <span aria-hidden="true" className="text-white/50">
                          •
                        </span>
                        <span className={counts.note > 0 ? 'font-bold text-amber-200' : 'text-white/90 font-medium'}>
                          {counts.note} Catatan Khusus
                        </span>
                        <span aria-hidden="true" className="text-white/50">
                          •
                        </span>
                        <span className={counts.absent > 0 ? 'font-bold text-rose-200' : 'text-white/90 font-medium'}>
                          {counts.absent} Tidak Hadir
                        </span>
                      </div>

                      {activeScheduleItem ? (
                        <button
                          type="button"
                          onClick={() => setActiveTab('kegiatan')}
                          aria-label={`Lihat kegiatan berlangsung: ${activeScheduleItem.title}`}
                          className="group mt-2.5 flex w-full cursor-pointer items-center gap-2.5 rounded-full border border-white/25 bg-white/20 px-3 py-1.5 text-left text-white backdrop-blur-sm not-italic transition-colors hover:bg-white/25 active:scale-[0.99]"
                        >
                          <span className="relative flex h-2 w-2 shrink-0 items-center justify-center">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-200 opacity-85" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                          </span>
                          <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
                            <div className="animate-marquee flex w-max items-center whitespace-nowrap text-xs font-medium not-italic text-white/95 group-hover:[animation-play-state:paused] hover:[animation-play-state:paused]">
                              <span className="pr-10 tabular-nums">
                                Sedang berlangsung ({formatTimeWibDisplay(activeScheduleItem.startTime)}&ndash;{formatTimeWibDisplay(activeScheduleItem.endTime)}):{' '}
                                <strong className="font-bold text-white">
                                  {activeScheduleItem.title}
                                </strong>
                              </span>
                              <span aria-hidden="true" className="pr-10 tabular-nums">
                                Sedang berlangsung ({formatTimeWibDisplay(activeScheduleItem.startTime)}&ndash;{formatTimeWibDisplay(activeScheduleItem.endTime)}):{' '}
                                <strong className="font-bold text-white">
                                  {activeScheduleItem.title}
                                </strong>
                              </span>
                            </div>
                          </div>
                        </button>
                      ) : todayAspects.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setActiveTab('kegiatan')}
                          className="mt-2.5 inline-flex w-full cursor-pointer items-center rounded-full border border-white/25 bg-white/20 px-3 py-1.5 text-left text-[11px] font-medium not-italic text-white/95 backdrop-blur-sm transition-colors hover:bg-white/25"
                        >
                          <span className="truncate">
                            Kegiatan hari ini:{' '}
                            <span className="font-semibold text-white">
                              {todayAspects.slice(0, 3).join(', ')}
                            </span>
                          </span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </section>

                {/* Info Kelas & Daftar Guru */}
                <div className="relative mt-3 mb-2 px-1 space-y-1 not-italic">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 110 28"
                    fill="none"
                    className="pointer-events-none absolute -top-1 right-0 z-0 h-7 w-28 select-none opacity-30 dark:opacity-20"
                  >
                    <path
                      d="M16 14 Q28 7 40 14 T64 14"
                      stroke="#0EA5E9"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M84 5 L86 10 L91.5 10.5 L87.5 14 L88.5 19.5 L84 16.5 L79.5 19.5 L80.5 14 L76.5 10.5 L82 10 Z"
                      stroke="#F59E0B"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="70" cy="8" r="1.6" fill="#14B8A6" />
                    <circle cx="101" cy="18" r="1.6" fill="#FB7185" />
                  </svg>
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {schoolProfile.className}
                    </div>

                    <div
                      role="group"
                      data-tour="guru-student-view-toggle"
                      aria-label="Ubah tampilan daftar siswa"
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-xl border border-teal-200/80 bg-white/85 p-0.5 dark:border-slate-700/80 dark:bg-slate-800/85"
                    >
                      <button
                        type="button"
                        onClick={() => setStudentViewMode('list')}
                        aria-pressed={studentViewMode === 'list'}
                        aria-label="Tampilan Baris"
                        title="Tampilan Baris"
                        className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all ${
                          studentViewMode === 'list'
                            ? 'bg-gradient-to-r from-sky-500 via-teal-500 to-emerald-500 text-white shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                        }`}
                      >
                        <List className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudentViewMode('grid')}
                        aria-pressed={studentViewMode === 'grid'}
                        aria-label="Tampilan Grid 2x2"
                        title="Tampilan Grid 2x2"
                        className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all ${
                          studentViewMode === 'grid'
                            ? 'bg-gradient-to-r from-sky-500 via-teal-500 to-emerald-500 text-white shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                        }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {schoolProfile.teachers.filter((t) => t.name.trim()).length > 0 && (
                    <div className="relative z-10 flex items-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar text-xs pb-0.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                      {schoolProfile.teachers
                        .filter((t) => t.name.trim())
                        .map((teacher, idx) => (
                          <Fragment key={teacher.id}>
                            {idx > 0 && (
                              <span
                                aria-hidden="true"
                                className="shrink-0 text-slate-400 dark:text-slate-500"
                              >
                                |
                              </span>
                            )}
                            <span className="shrink-0 font-medium text-teal-700/90 dark:text-teal-300/90">
                              {teacher.role}: {teacher.name.trim()}
                            </span>
                          </Fragment>
                        ))}
                    </div>
                  )}
                </div>

                {/* Search Bar */}
                <section data-tour="guru-student-search" aria-label="Pencarian Siswa">
                  <div className="relative flex items-center">
                    <Search
                      className="pointer-events-none absolute left-3.5 z-10 h-5 w-5 text-slate-400 dark:text-slate-500"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      placeholder="Cari nama siswa..."
                      aria-label="Cari nama siswa"
                      className="min-h-[44px] w-full rounded-2xl border border-amber-200/60 bg-white/85 pl-11 pr-11 text-sm font-medium text-slate-900 placeholder:text-slate-400 backdrop-blur-md shadow-[0_2px_10px_rgba(15,23,42,0.03)] focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200 dark:border-slate-700/80 dark:bg-slate-900/85 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:bg-slate-900 dark:focus:ring-teal-500/20"
                    />
                    {searchQuery.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleSearchChange('')}
                        aria-label="Hapus pencarian"
                        className="absolute right-1.5 z-10 flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </section>

                {/* Student Single-Column Compact List */}
                <section aria-label={`Daftar Siswa ${schoolProfile.className}`} className="space-y-3">
                  {totalFiltered === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/75 bg-white/75 px-5 py-8 text-center backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900/80">
                      <Search className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                      <p className="mt-2.5 text-sm font-bold text-slate-800 dark:text-slate-100">
                        Nama siswa tidak ditemukan
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Coba periksa ejaan atau hapus kata kunci pencarian.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSearchChange('')}
                        className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-slate-800 active:scale-[0.98] dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                      >
                        Hapus Pencarian
                      </button>
                    </div>
                  ) : (
                    <>
                      <div
                        data-tour="guru-student-list"
                        className={
                          studentViewMode === 'grid'
                            ? 'grid grid-cols-2 gap-2.5'
                            : 'flex flex-col gap-2.5'
                        }
                      >
                        {paginatedStudents.map((student) => (
                          <StudentCard
                            key={student.id}
                            student={student}
                            layout={studentViewMode}
                            onSelect={(item) => setSelectedStudentId(item.id)}
                            onAvatarClick={(item) => setSelectedStudentInfo(item)}
                          />
                        ))}
                      </div>

                      {/* Pagination Controls with Per-Page Selector */}
                      <nav
                        aria-label="Navigasi Halaman Siswa"
                        className="bg-transparent border-0 shadow-none p-2 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 pb-2.5 dark:border-slate-800">
                          <span className="text-xs sm:text-sm font-semibold text-slate-600 whitespace-nowrap dark:text-slate-300">
                            Tampil:
                          </span>
                          <div
                            role="group"
                            aria-label="Jumlah siswa per halaman"
                            className="flex items-center gap-1"
                          >
                            {([5, 10, 15] as const).map((size) => {
                              const isSelected = itemsPerPage === size;
                              return (
                                <button
                                  key={size}
                                  type="button"
                                  onClick={() => handleItemsPerPageChange(size)}
                                  aria-pressed={isSelected}
                                  className={`min-h-[38px] min-w-[40px] rounded-xl px-2.5 text-xs sm:text-sm font-bold tabular-nums transition-colors ${
                                    isSelected
                                      ? 'bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950'
                                      : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                                  }`}
                                >
                                  {size}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={safeCurrentPage <= 1}
                            className={`flex min-h-[44px] items-center justify-center rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                              safeCurrentPage <= 1
                                ? 'border-slate-200/60 bg-white/50 text-slate-400 opacity-50 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                                : 'border-slate-200/90 bg-white/90 text-slate-800 hover:bg-white active:scale-[0.98] dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            &larr; Sebelumnya
                          </button>

                          <span className="text-xs sm:text-sm font-bold text-slate-800 tabular-nums whitespace-nowrap dark:text-slate-200">
                            Hal {safeCurrentPage} / {totalPages}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              setCurrentPage((p) => Math.min(totalPages, p + 1))
                            }
                            disabled={safeCurrentPage >= totalPages}
                            className={`flex min-h-[44px] items-center justify-center rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                              safeCurrentPage >= totalPages
                                ? 'border-slate-200/60 bg-white/50 text-slate-400 opacity-50 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                                : 'border-slate-200/90 bg-white/90 text-slate-800 hover:bg-white active:scale-[0.98] dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            Berikutnya &rarr;
                          </button>
                        </div>
                      </nav>
                    </>
                  )}
                </section>
              </div>
            )}

            {activeTab === 'kegiatan' && (
              <ActivityView
                scheduleItems={scheduleItems}
                activeTimeString={activeTimeString}
                simulatedTime={simulatedTime}
                onChangeSimulatedTime={setSimulatedTime}
                onSaveScheduleItem={handleSaveScheduleItem}
                onDeleteScheduleItem={handleDeleteScheduleItem}
              />
            )}

            {activeTab === 'rekap' && (
              <RecapView
                reports={submittedReports}
                todayDate={todayDate}
                schoolName={schoolProfile.schoolName}
                className={schoolProfile.className}
                academicYear={schoolProfile.academicYear}
                teacherName={homeroomTeacherName}
                subTab={rekapSubTab}
                onSubTabChange={setRekapSubTab}
                chartGranularity={rekapChartGranularity}
                onChartGranularityChange={setRekapChartGranularity}
                tourResetCount={rekapTourResetCount}
              />
            )}

            {activeTab === 'rapor' && (
              <NarrativeReportView
                students={students}
                reports={submittedReports}
                todayDate={todayDate}
                liveAspects={todayAspects}
                sharedMiniReports={sharedMiniReports}
                className={schoolProfile.className}
                schoolName={schoolProfile.schoolName}
                teacherName={homeroomTeacherName}
                onCopySuccess={() =>
                  showNoticeToast('✓ Teks rapor berhasil disalin')
                }
                onShareMiniReport={handleShareMiniReport}
                tourResetCount={raporTourResetCount}
              />
            )}

            {activeTab === 'profil' && (
              <ProfileView
                profile={schoolProfile}
                onSaveProfile={handleSaveProfile}
                isTourActive={activeTourGuide?.id === 'guru-kelas'}
                tourResetCount={kelasTourResetCount}
              />
            )}
          </div>
        )}
      </main>

      {/* Teacher Mode Bottom Navigation, Sheet, Modal & Toast */}
      {viewMode === 'guru' && (
        <>

          <BottomNav
            activeTab={activeTab}
            onChangeTab={(nextTab) => {
              if (nextTab !== activeTab && window.scrollY > 40) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
              setActiveTab(nextTab);
            }}
          />

          <StudentDetailSheet
            student={selectedStudent}
            onClose={() => setSelectedStudentId(null)}
            onApply={handleApplyStudentUpdate}
          />

          <StudentInfoModal
            student={selectedStudentInfo}
            className={schoolProfile.className}
            parentAccountWa={
              selectedStudentInfo?.id === bimaStudent?.id
                ? parentAccount.whatsappNumber
                : undefined
            }
            onClose={() => setSelectedStudentInfo(null)}
          />

          <ConfirmSubmitModal
            isOpen={isConfirmOpen}
            goodCount={counts.good}
            noteCount={counts.note}
            absentCount={counts.absent}
            aspects={todayAspects}
            activityTitle={todayActivitySummary}
            initialHomeActivity={publishedHomeActivity}
            hasSubmittedToday={isSubmittedToday}
            onCancel={() => setIsConfirmOpen(false)}
            onConfirm={handleConfirmSubmit}
          />

          <AnnouncementManagerModal
            isOpen={isAnnouncementModalOpen}
            className={schoolProfile.className}
            teacherName={homeroomTeacherName}
            todayDate={todayDate}
            announcements={announcements}
            isTourActive={activeTourGuide?.id === 'guru-pengumuman'}
            activeTourStepId={
              activeTourGuide?.id === 'guru-pengumuman' ? activeTourStepId : null
            }
            tourResetCount={announcementTourResetCount}
            onClose={() => setIsAnnouncementModalOpen(false)}
            onSave={handleSaveAnnouncement}
            onDelete={handleDeleteAnnouncement}
          />
        </>
      )}

      {/* Parent Portal Bottom Navigation, FAB WhatsApp, & Account Settings Modal */}
      {viewMode === 'ibu' && (
        <>
          {/* Floating Action Button WhatsApp (Pojok Kanan Bawah, di atas Bottom Navigation Bar) */}
          <a
            href={parentWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Hubungi Guru (Via WhatsApp)"
            aria-label="Hubungi Guru (Via WhatsApp)"
            className="print:hidden fixed bottom-20 right-4 sm:right-6 md:right-8 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 via-teal-500 to-emerald-500 text-white shadow-lg shadow-teal-500/30 hover:shadow-teal-500/50 hover:scale-105 active:scale-95 transition-all duration-200 group not-italic"
          >
            {/* Animasi denyut halus / subtle glow di belakang */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-full bg-teal-400/25 animate-pulse"
            />
            <MessageCircle
              className="relative z-10 h-6 w-6 shrink-0 transition-transform group-hover:rotate-6"
              aria-hidden="true"
            />
          </a>

          <ParentBottomNav
            activeTab={parentTab}
            onChangeTab={(nextTab) => {
              if (nextTab !== parentTab && window.scrollY > 40) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
              setParentTab(nextTab);
            }}
          />

          <ParentAccountModal
            isOpen={isParentAccountModalOpen}
            student={bimaStudent}
            className={schoolProfile.className}
            account={parentAccount}
            onClose={() => setIsParentAccountModalOpen(false)}
            onSave={handleSaveParentAccount}
          />
        </>
      )}

      {/* Treasurer Portal Bottom Navigation */}
      {viewMode === 'bendahara' && (
        <TreasurerBottomNav
          activeTab={treasurerTab}
          onChangeTab={(nextTab) => {
            if (nextTab !== treasurerTab && window.scrollY > 40) {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            setSppShortcutFilter('all');
            setTreasurerTab(nextTab);
          }}
        />
      )}

      <UndoToast toast={undoToast} />

      {/* Modal Kunci PIN saat membuka Mode Guru atau Portal Wali */}
      {pinModalTarget && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm dark:bg-slate-950/80 not-italic"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-lock-title"
        >
          <form
            onSubmit={handleSubmitPinUnlock}
            className="relative z-[110] w-full max-w-sm rounded-3xl border border-white/80 bg-white/95 p-5 backdrop-blur-xl shadow-2xl space-y-4 dark:border-slate-700/80 dark:bg-slate-900/95 dark:shadow-none"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300">
                  <Lock className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <h3 id="pin-lock-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {pinModalTarget === 'ibu'
                      ? 'Kunci PIN Portal Wali'
                      : 'Kunci PIN Mode Guru'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {pinModalTarget === 'ibu'
                      ? 'Masukkan 6 digit PIN wali murid'
                      : 'Masukkan 6 digit PIN guru'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPinModalTarget(null)}
                aria-label="Tutup"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            <div>
              <div className="relative flex items-center">
                <input
                  type={showPinInput ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setPinError('');
                  }}
                  placeholder="6 digit PIN"
                  aria-label="PIN 6 Digit"
                  className="min-h-[46px] w-full rounded-2xl border border-slate-200/90 bg-white pl-4 pr-12 text-center text-base font-bold tracking-[0.3em] tabular-nums text-slate-900 placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-400 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPinInput((prev) => !prev)}
                  aria-label={showPinInput ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  className="absolute right-1.5 flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700"
                >
                  {showPinInput ? (
                    <EyeOff className="h-4.5 w-4.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4.5 w-4.5" aria-hidden="true" />
                  )}
                </button>
              </div>
              {pinError && (
                <p className="mt-1.5 text-center text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {pinError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPinModalTarget(null)}
                className="min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={pinInput.length !== 6}
                className="min-h-[44px] rounded-2xl bg-gradient-to-r from-sky-600 via-teal-500 to-emerald-500 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-45"
              >
                {pinModalTarget === 'ibu' ? 'Buka Portal Wali' : 'Buka Mode Guru'}
              </button>
            </div>
          </form>
        </div>
      )}
      <HelpCenterModal
        isOpen={isHelpOpen}
        role={viewMode}
        onClose={() => setIsHelpOpen(false)}
        onSelectGuide={(guide) => {
          setIsHelpOpen(false);
          if (guide.steps.length > 0) {
            if (guide.id === 'guru-rekap') {
              setRekapSubTab('rekap');
              setRekapChartGranularity('daily');
              setRekapTourResetCount((prev) => prev + 1);
            } else if (guide.id === 'guru-rapor') {
              setRaporTourResetCount((prev) => prev + 1);
            } else if (guide.id === 'guru-kelas') {
              setKelasTourResetCount((prev) => prev + 1);
            } else if (guide.id === 'guru-pengumuman') {
              setIsAnnouncementModalOpen(false);
              setAnnouncementTourResetCount((prev) => prev + 1);
            } else if (guide.id === 'ibu-administrasi') {
              setAdministrasiTourResetCount((prev) => prev + 1);
            }
            setActiveTourStepId(guide.steps[0]?.id ?? null);
            setActiveTourGuide(guide);
            return;
          }
          handleNavigateTourTab(guide.targetTab);
          if (guide.openAnnouncementModal && viewMode === 'guru') {
            setIsAnnouncementModalOpen(true);
          } else {
            showNoticeToast(`${guide.title} segera hadir`);
          }
        }}
      />

      <SpotlightTour
        guide={activeTourGuide}
        onNavigateTab={handleNavigateTourTab}
        onStepChange={handleTourStepChange}
        onClose={() => {
          setActiveTourGuide(null);
          setActiveTourStepId(null);
        }}
      />
    </div>
  );
}
