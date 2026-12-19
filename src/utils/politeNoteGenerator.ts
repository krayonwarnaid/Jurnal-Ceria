import { AbsentReason, StudentStatus } from '../types/journal';

const TAG_PHRASE_DICTIONARY: Record<string, string> = {
  // Sosial-Komunikasi
  'Aktif Berinteraksi': 'aktif berinteraksi dengan teman maupun guru',
  'Mau Berbagi': 'tampak ringan tangan dan mau berbagi bersama teman',
  'Berani Bercerita': 'mulai berani bercerita dan menyampaikan pendapatnya dengan percaya diri',
  'Perlu Didampingi': 'sedang kami dampingi secara hangat agar semakin nyaman bersosialisasi',
  // Emosi
  'Ceria': 'tampak ceria dan bersemangat mengikuti kegiatan',
  'Sempat Menangis': 'sempat menangis sebentar, namun berhasil ditenangkan dan kembali nyaman',
  'Mudah Lelah': 'terlihat agak mudah lelah hari ini sehingga kami beri waktu istirahat lebih',
  'Aktif Bermain': 'aktif bermain dan bersosialisasi dengan teman-teman',
  // Motorik
  'Pegang Pensil Mantap': 'sudah mantap dalam memegang pensil saat berkegiatan',
  'Gunting/Tempel Rapi': 'mampu menggunting dan menempel dengan sangat rapi',
  'Perlu Latihan Motorik': 'masih terus kami dampingi untuk melatih kelenturan motorik halusnya',
  // Kognitif
  'Fokus Sangat Baik': 'menunjukkan fokus yang sangat baik saat menyimak penjelasan',
  'Cepat Tangkap': 'cepat memahami arahan dan materi permainan edukatif',
  'Butuh Bimbingan Ekstra': 'memerlukan bimbingan ekstra secara perlahan agar semakin percaya diri',
};

function joinIndonesianClauses(clauses: string[]): string {
  if (clauses.length === 0) return '';
  if (clauses.length === 1) return clauses[0];
  if (clauses.length === 2) return `${clauses[0]}, serta ${clauses[1]}`;
  const head = clauses.slice(0, -1).join(', ');
  const tail = clauses[clauses.length - 1];
  return `${head}, dan ${tail}`;
}

export function generatePoliteParentNote(
  studentName: string,
  status: StudentStatus,
  tags: string[],
  customNote: string,
  hasAudio: boolean,
  absentReason?: AbsentReason
): string {
  if (status === 'absent') {
    if (absentReason === 'izin') {
      return `Ananda ${studentName} tercatat tidak hadir hari ini dengan keterangan izin. Semoga kegiatan keluarga berjalan lancar dan Ananda dapat segera bergabung kembali.`;
    }
    if (absentReason === 'tanpa_keterangan') {
      return `Ananda ${studentName} tercatat tidak hadir hari ini tanpa keterangan. Mohon kesediaan Ayah/Bunda untuk mengabarkan kondisi Ananda kepada Ibu/Bapak Guru.`;
    }
    return `Ananda ${studentName} tercatat tidak hadir hari ini karena sakit. Semoga lekas sehat dan dapat kembali bermain bersama teman-teman.`;
  }

  if (status === 'good' && tags.length === 0 && !customNote.trim() && !hasAudio) {
    return `Hari ini Ananda ${studentName} mengikuti seluruh kegiatan kelas dengan baik, ceria, dan penuh semangat.`;
  }

  const mappedClauses = tags
    .map((tag) => TAG_PHRASE_DICTIONARY[tag])
    .filter((phrase): phrase is string => Boolean(phrase));

  let mainSentence = '';
  if (mappedClauses.length > 0) {
    const firstPart = mappedClauses.slice(0, 2);
    const restPart = mappedClauses.slice(2);
    mainSentence = `Hari ini Ananda ${studentName} ${joinIndonesianClauses(firstPart)}.`;
    if (restPart.length > 0) {
      mainSentence += ` Selain itu, Ananda juga ${joinIndonesianClauses(restPart)}.`;
    }
  } else {
    mainSentence = `Berikut catatan perkembangan Ananda ${studentName} pada kegiatan kelas hari ini.`;
  }

  const trimmedCustom = customNote.trim();
  if (trimmedCustom) {
    const normalized = trimmedCustom.endsWith('.') || trimmedCustom.endsWith('!')
      ? trimmedCustom
      : `${trimmedCustom}.`;
    mainSentence += ` Catatan guru: ${normalized}`;
  } else if (hasAudio && mappedClauses.length === 0) {
    mainSentence += ` Silakan dengarkan pesan suara singkat dari Ibu/Bapak Guru.`;
  }

  return mainSentence;
}
