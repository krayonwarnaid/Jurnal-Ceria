import { CLASS_NAME } from '../data/students';
import { StudentRecord, SubmittedReport } from '../types/journal';

export interface NarrativeSourceSummary {
  presentDays: number;
  noteCount: number;
  absentDays: number;
  topAspectsText: string;
  draftText: string;
}

function formatAspectList(aspects: string[]): string {
  if (aspects.length === 0) return 'Motorik Halus & Sosial-Emosional';
  if (aspects.length === 1) return aspects[0];
  if (aspects.length === 2) {
    // Shorten "Motorik Halus" + "Motorik Kasar" nicely when paired
    if (aspects.includes('Motorik Halus') && aspects.includes('Motorik Kasar')) {
      return 'Motorik Halus & Kasar';
    }
    return `${aspects[0]} & ${aspects[1]}`;
  }
  return `${aspects[0]}, ${aspects[1]}`;
}

export function generateMonthlyNarrativeDraft(params: {
  student: StudentRecord;
  periodLabel: string;
  monthIndex: number;
  year: number;
  reports: SubmittedReport[];
  todayDate: string;
  liveStudents: StudentRecord[];
  liveAspects: string[];
  className?: string;
}): NarrativeSourceSummary {
  const {
    student,
    periodLabel,
    monthIndex,
    year,
    reports,
    todayDate,
    liveStudents,
    liveAspects,
    className = CLASS_NAME,
  } = params;

  const targetMonthYear = `${String(monthIndex + 1).padStart(2, '0')}/${year}`;
  const monthReports = reports.filter((r) => r.date.endsWith(targetMonthYear));

  // Include live today observation if today falls in the selected month and isn't submitted yet
  const isCurrentMonth = todayDate.endsWith(targetMonthYear);
  const hasTodaySubmitted = monthReports.some((r) => r.date === todayDate);

  let presentDays = 0;
  let noteCount = 0;
  let absentDays = 0;
  const collectedTags: string[] = [];
  const collectedNotes: string[] = [];
  const aspectFrequency = new Map<string, number>();
  const activityTitles: string[] = [];

  const processSnapshot = (
    studentSnapshot: StudentRecord | undefined,
    aspects: string[],
    activityTitle: string
  ) => {
    for (const aspect of aspects) {
      aspectFrequency.set(aspect, (aspectFrequency.get(aspect) ?? 0) + 1);
    }
    if (activityTitle.trim()) {
      activityTitles.push(activityTitle.trim());
    }
    if (!studentSnapshot) return;

    if (studentSnapshot.status === 'absent') {
      absentDays += 1;
      return;
    }

    presentDays += 1;
    if (studentSnapshot.status === 'note') {
      noteCount += 1;
    }
    for (const tag of studentSnapshot.tags) {
      if (!collectedTags.includes(tag)) {
        collectedTags.push(tag);
      }
    }
    const cleanNote = studentSnapshot.customNote.trim();
    if (cleanNote && !collectedNotes.includes(cleanNote)) {
      collectedNotes.push(cleanNote);
    }
  };

  for (const rep of monthReports) {
    const found = rep.students.find((s) => s.id === student.id);
    processSnapshot(found, rep.aspects, rep.activityTitle);
  }

  if (isCurrentMonth && !hasTodaySubmitted) {
    const liveStudent = liveStudents.find((s) => s.id === student.id);
    if (liveStudent && (liveStudent.status !== 'good' || monthReports.length === 0)) {
      processSnapshot(liveStudent, liveAspects, '');
    }
  }

  // Fallback aspects from live schedule if selected month has no submitted reports
  if (aspectFrequency.size === 0) {
    for (const aspect of liveAspects) {
      aspectFrequency.set(aspect, 1);
    }
  }

  const sortedAspects = Array.from(aspectFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([aspect]) => aspect);

  const topAspectsText = formatAspectList(sortedAspects.slice(0, 2));

  // Build Section 1: Kehadiran & Sikap Sosial-Emosional
  const hasCeria =
    collectedTags.includes('Ceria') || collectedTags.includes('Aktif Bermain');
  const sempatMenangis = collectedTags.includes('Sempat Menangis');
  const mudahLelah = collectedTags.includes('Mudah Lelah');

  let section1 = '';
  if (presentDays === 0 && absentDays === 0) {
    section1 = `Sepanjang bulan ${periodLabel} di ${className}, ananda ${student.name} menunjukkan perkembangan sikap yang baik dalam berinteraksi bersama teman dan guru. Suasana hati ananda umumnya tenang, ramah, serta mau mengikuti arahan kegiatan harian dengan antusias.`;
  } else {
    const attendancePhrase =
      absentDays === 0
        ? `Sepanjang bulan ${periodLabel} di ${className}, ananda ${student.name} hadir dengan baik (${presentDays} hari tercatat) dan mengikuti rutinitas kelas dengan tertib.`
        : `Sepanjang bulan ${periodLabel} di ${className}, ananda ${student.name} hadir sebanyak ${presentDays} hari (${absentDays} hari izin/istirahat di rumah).`;

    let emotionPhrase = '';
    if (sempatMenangis && hasCeria) {
      emotionPhrase = ` Ananda sempat memerlukan pelukan hangat dan penyesuaian singkat saat awal kegiatan, namun cepat kembali ceria serta aktif bermain bersama teman sebaya.`;
    } else if (sempatMenangis) {
      emotionPhrase = ` Pada beberapa momen awal masuk kelas, ananda masih membutuhkan pendampingan lembut untuk menenangkan diri sebelum bergabung bermain bersama teman.`;
    } else if (mudahLelah) {
      emotionPhrase = ` Ananda cukup kooperatif saat beraktivitas bersama teman, meskipun sesekali tampak mudah lelah sehingga perlu jeda istirahat singkat di tengah kegiatan.`;
    } else if (hasCeria) {
      emotionPhrase = ` Ananda tampak ceria, percaya diri menyapa teman, dan antusias saat beraktivitas maupun berbagi mainan di dalam kelas.`;
    } else {
      emotionPhrase = ` Sikap sosial-emosional ananda terjaga stabil, ramah terhadap teman, serta mampu bekerja sama dengan baik selama bermain dan belajar.`;
    }

    section1 = attendancePhrase + emotionPhrase;
  }

  // Build Section 2: Perkembangan Kegiatan Kelas & Catatan Khusus
  const needsMotorikSupport = collectedTags.includes('Perlu Latihan Motorik');
  const goodMotorik =
    collectedTags.includes('Pegang Pensil Mantap') ||
    collectedTags.includes('Gunting/Tempel Rapi');
  const goodCognitive =
    collectedTags.includes('Fokus Sangat Baik') ||
    collectedTags.includes('Cepat Tangkap');
  const needsExtraGuidance = collectedTags.includes('Butuh Bimbingan Ekstra');

  const activityHighlight =
    activityTitles.length > 0
      ? ` seperti ${activityTitles.slice(0, 2).join(' dan ').toLowerCase()}`
      : '';

  const skillParts: string[] = [];
  if (goodMotorik) {
    skillParts.push(
      'Ananda sudah terampil memegang alat tulis maupun menggunting dan menempel dengan rapi'
    );
  }
  if (needsMotorikSupport) {
    skillParts.push(
      'koordinasi jari dan kelenturan tangan ananda terus berkembang dan masih perlu dilatih secara bertahap agar semakin mantap'
    );
  }
  if (goodCognitive) {
    skillParts.push(
      'ananda mampu memusatkan perhatian dengan sangat baik dan cepat memahami instruksi sederhana'
    );
  }
  if (needsExtraGuidance) {
    skillParts.push(
      'ananda masih memerlukan arahan langkah demi langkah secara perlahan agar lebih percaya diri menyelesaikan tugas'
    );
  }

  const skillSentence =
    skillParts.length > 0
      ? `${skillParts.join(', serta ')}.`
      : `Ananda mengikuti seluruh tahapan kegiatan dengan penuh rasa ingin tahu dan mampu menyelesaikan aktivitas kelas sesuai tahap usianya.`;

  const anecdoteSentence =
    collectedNotes.length > 0
      ? ` Catatan guru: ${collectedNotes.join(' ')}`
      : '';

  const section2 = `Dalam pembelajaran Kurikulum Merdeka yang berfokus pada aspek ${topAspectsText}${activityHighlight}, ${skillSentence.charAt(0).toLowerCase()}${skillSentence.slice(1)}${anecdoteSentence}`;

  // Build Section 3: Saran Pendampingan di Rumah
  const homeTips: string[] = [];
  if (needsMotorikSupport) {
    homeTips.push(
      'mengajak ananda bermain meremas plastisin, menyobek atau melipat kertas, serta menjepit benda kecil selama 10 menit untuk menguatkan otot jari'
    );
  }
  if (needsExtraGuidance) {
    homeTips.push(
      'memberikan instruksi singkat satu per satu sambil memberi apresiasi atas setiap usaha kecil ananda di rumah'
    );
  }
  if (sempatMenangis) {
    homeTips.push(
      'membangun rutinitas pagi yang tenang dan bercerita hal menyenangkan sebelum berangkat sekolah agar ananda merasa semakin aman'
    );
  }
  if (mudahLelah) {
    homeTips.push(
      'memastikan waktu tidur malam dan asupan air putih ananda tercukupi sebelum beraktivitas di pagi hari'
    );
  }

  const section3 =
    homeTips.length > 0
      ? `Untuk mendukung tumbuh kembang ${student.name} secara optimal, Ayah/Bunda dapat ${homeTips.join(', serta ')}.`
      : `Untuk menjaga semangat belajar ${student.name}, Ayah/Bunda dapat mengajak ananda bercerita tentang kegiatan favoritnya sepulang sekolah serta bermain balok, mewarnai, atau membaca buku cerita bersama selama 10 menit tanpa layar gawai.`;

  const draftText = [
    `Kehadiran & Sikap Sosial-Emosional:\n${section1}`,
    `Perkembangan Kegiatan Kelas & Catatan Khusus:\n${section2}`,
    `Saran Pendampingan di Rumah:\n${section3}`,
  ].join('\n\n');

  return {
    presentDays,
    noteCount,
    absentDays,
    topAspectsText,
    draftText,
  };
}
