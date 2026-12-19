import { SubmittedReport } from '../types/journal';
import { formatDateDDMMYYYY } from '../utils/dateFormat';
import { INITIAL_STUDENTS } from './students';

function makeRelativeDay(daysAgo: number): { date: string; timestampMs: number } {
  const d = new Date();
  d.setHours(10, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return {
    date: formatDateDDMMYYYY(d),
    timestampMs: d.getTime(),
  };
}

function makePastMonthDay(monthsAgo: number, dayOfMonth: number): { date: string; timestampMs: number } {
  const d = new Date();
  d.setHours(10, 0, 0, 0);
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(dayOfMonth);
  return {
    date: formatDateDDMMYYYY(d),
    timestampMs: d.getTime(),
  };
}

const dayMinus1 = makeRelativeDay(1);
const dayMinus2 = makeRelativeDay(2);
const dayMinus7 = makeRelativeDay(7);
const prevMonthDay24 = makePastMonthDay(1, 24);
const prevMonthDay18 = makePastMonthDay(1, 18);

export const INITIAL_SUBMITTED_REPORTS: SubmittedReport[] = [
  {
    id: 'rep-minus-1',
    date: dayMinus1.date,
    timestampMs: dayMinus1.timestampMs,
    goodCount: 10,
    noteCount: 1,
    absentCount: 1,
    aspects: ['Motorik Halus', 'Seni & Kreativitas'],
    activityTitle: 'Menebalkan Garis & Kolase Daun',
    students: INITIAL_STUDENTS.map((s) => {
      if (s.id === 's2') {
        return {
          ...s,
          status: 'note',
          tags: ['Ceria', 'Perlu Latihan Motorik'],
          customNote: 'Semangat mengikuti kegiatan menebalkan garis.',
        };
      }
      if (s.id === 's6') {
        return {
          ...s,
          status: 'absent',
          absentReason: 'sakit',
        };
      }
      return { ...s };
    }),
  },
  {
    id: 'rep-minus-2',
    date: dayMinus2.date,
    timestampMs: dayMinus2.timestampMs,
    goodCount: 11,
    noteCount: 1,
    absentCount: 0,
    aspects: ['Sosial-Emosional', 'Kognitif & Berhitung'],
    activityTitle: 'Bermain Balok & Berhitung Benda',
    students: INITIAL_STUDENTS.map((s) => {
      if (s.id === 's4') {
        return {
          ...s,
          status: 'note',
          tags: ['Sempat Menangis', 'Aktif Bermain'],
          customNote: 'Sempat menangis di gerbang, lalu kembali ceria saat bermain balok.',
          audioUrl: 'simulated://history-dafa',
          audioDuration: 9,
          isSimulatedAudio: true,
        };
      }
      return { ...s };
    }),
  },
  {
    id: 'rep-minus-7',
    date: dayMinus7.date,
    timestampMs: dayMinus7.timestampMs,
    goodCount: 11,
    noteCount: 1,
    absentCount: 0,
    aspects: ['Agama & Budi Pekerti', 'Bahasa & Cerita'],
    activityTitle: 'Membaca Doa & Bercerita Binatang',
    students: INITIAL_STUDENTS.map((s) => {
      if (s.id === 's1') {
        return {
          ...s,
          status: 'note',
          tags: ['Fokus Sangat Baik', 'Pegang Pensil Mantap'],
          customNote: '',
        };
      }
      return { ...s };
    }),
  },
  {
    id: 'rep-prev-month-24',
    date: prevMonthDay24.date,
    timestampMs: prevMonthDay24.timestampMs,
    goodCount: 11,
    noteCount: 1,
    absentCount: 0,
    aspects: ['Motorik Halus', 'Seni & Kreativitas'],
    activityTitle: 'Menggunting & Menempel Kolase',
    students: INITIAL_STUDENTS.map((s) => {
      if (s.id === 's3') {
        return {
          ...s,
          status: 'note',
          tags: ['Ceria', 'Gunting/Tempel Rapi'],
          customNote: 'Hasil karya kolase Citra sangat rapi dan kreatif.',
        };
      }
      return { ...s };
    }),
  },
  {
    id: 'rep-prev-month-18',
    date: prevMonthDay18.date,
    timestampMs: prevMonthDay18.timestampMs,
    goodCount: 10,
    noteCount: 1,
    absentCount: 1,
    aspects: ['Motorik Kasar', 'Motorik Halus'],
    activityTitle: 'Senam Pagi & Meremas Plastisin',
    students: INITIAL_STUDENTS.map((s) => {
      if (s.id === 's2') {
        return {
          ...s,
          status: 'note',
          tags: ['Perlu Latihan Motorik'],
          customNote: 'Terus berlatih meremas plastisin untuk melatih otot jari.',
        };
      }
      if (s.id === 's11') {
        return {
          ...s,
          status: 'absent',
          absentReason: 'izin',
        };
      }
      return { ...s };
    }),
  },
];
