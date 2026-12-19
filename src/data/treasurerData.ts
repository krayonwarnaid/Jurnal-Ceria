import { FeePaymentRecord, SavingsTransaction } from '../types/journal';
import {
  INITIAL_FEE_PAYMENTS,
  INITIAL_SAVINGS_TRANSACTIONS,
} from './parentPortalData';
import { INITIAL_STUDENTS } from './students';

const PAYMENT_METHODS = [
  'Transfer Bank BSI',
  'QRIS Sekolah',
  'Transfer Bank Mandiri',
  'Tunai di Tata Usaha',
];

const BIMA_ID = 's2';
const BIMA_STUDENT =
  INITIAL_STUDENTS.find((s) => s.id === BIMA_ID) ?? INITIAL_STUDENTS[1];

const OTHER_STUDENTS = INITIAL_STUDENTS.filter((s) => s.id !== BIMA_ID);

export const INITIAL_CLASS_FEE_PAYMENTS: FeePaymentRecord[] = [
  ...INITIAL_FEE_PAYMENTS.map((item) => ({
    ...item,
    studentId: BIMA_ID,
    studentName: BIMA_STUDENT?.fullName ?? 'Bima Pratama Wijaya',
    className: BIMA_STUDENT?.className ?? 'Kel. Bintang Kejora',
  })),
  ...OTHER_STUDENTS.flatMap((student, idx): FeePaymentRecord[] => {
    const isDecPaid = idx % 3 !== 0;
    const decMethod = PAYMENT_METHODS[idx % PAYMENT_METHODS.length];
    const decDay = String(4 + (idx % 12)).padStart(2, '0');
    const novDay = String(3 + (idx % 7)).padStart(2, '0');

    const decRecord: FeePaymentRecord = {
      id: `fee-${student.id}-2026-12`,
      studentId: student.id,
      studentName: student.fullName,
      className: student.className || 'Kel. Bintang Kejora',
      periodLabel: 'Desember 2026',
      year: 2026,
      title: 'SPP Bulanan & Kegiatan Akhir Tahun',
      amount: 350000,
      status: isDecPaid ? 'paid' : 'pending',
      dueDate: '20/12/2026',
      ...(isDecPaid
        ? {
            paidDate: `${decDay}/12/2026`,
            receiptNumber: `KWT-2026-12${decDay}-${student.initials}`,
            paymentMethod: decMethod,
          }
        : {}),
    };

    const novRecord: FeePaymentRecord = {
      id: `fee-${student.id}-2026-11`,
      studentId: student.id,
      studentName: student.fullName,
      className: student.className || 'Kel. Bintang Kejora',
      periodLabel: 'November 2026',
      year: 2026,
      title: 'SPP Bulanan Kelompok B',
      amount: 300000,
      status: 'paid',
      dueDate: '10/11/2026',
      paidDate: `${novDay}/11/2026`,
      receiptNumber: `KWT-2026-11${novDay}-${student.initials}`,
      paymentMethod: PAYMENT_METHODS[(idx + 1) % PAYMENT_METHODS.length],
    };

    return [decRecord, novRecord];
  }),
];

export const INITIAL_CLASS_SAVINGS_TRANSACTIONS: SavingsTransaction[] = [
  ...INITIAL_SAVINGS_TRANSACTIONS.map((tx) => ({
    ...tx,
    studentId: BIMA_ID,
    studentName: BIMA_STUDENT?.fullName ?? 'Bima Pratama Wijaya',
    className: BIMA_STUDENT?.className ?? 'Kel. Bintang Kejora',
  })),
  ...OTHER_STUDENTS.flatMap((student, idx): SavingsTransaction[] => {
    const baseDeposit = 40000 + (idx % 4) * 15000;
    const secondDeposit = 25000 + (idx % 3) * 10000;
    const decDay = String(10 + (idx % 8)).padStart(2, '0');
    const novDay = String(18 + (idx % 9)).padStart(2, '0');

    const txs: SavingsTransaction[] = [
      {
        id: `sav-${student.id}-1`,
        studentId: student.id,
        studentName: student.fullName,
        className: student.className || 'Kel. Bintang Kejora',
        date: `${decDay}/12/2026`,
        type: 'deposit',
        amount: baseDeposit,
        note: 'Setoran mingguan bersama bendahara',
      },
      {
        id: `sav-${student.id}-2`,
        studentId: student.id,
        studentName: student.fullName,
        className: student.className || 'Kel. Bintang Kejora',
        date: `${novDay}/11/2026`,
        type: 'deposit',
        amount: secondDeposit,
        note: 'Setoran rutin tabungan ceria',
      },
    ];

    if (idx % 3 === 0) {
      txs.push({
        id: `sav-${student.id}-3`,
        studentId: student.id,
        studentName: student.fullName,
        className: student.className || 'Kel. Bintang Kejora',
        date: '04/12/2026',
        type: 'withdrawal',
        amount: 20000,
        note: 'Penarikan pembelian perlengkapan seni',
      });
    }

    return txs;
  }),
];
