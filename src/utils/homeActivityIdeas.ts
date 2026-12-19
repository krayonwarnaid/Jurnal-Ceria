import { AbsentReason, StudentStatus } from '../types/journal';

export interface HomeActivityIdea {
  title: string;
  description: string;
}

export interface HomeActivityTemplate {
  aspect: string;
  title: string;
  description: string;
}

export const HOME_ACTIVITY_TEMPLATES: HomeActivityTemplate[] = [
  {
    aspect: 'Agama & Budi Pekerti',
    title: 'Berdoa & Berbagi Cerita Kebaikan',
    description:
      'Sebelum tidur, luangkan 10 menit untuk membaca doa singkat bersama dan mengajak ananda menceritakan satu kebaikan yang dilakukan hari ini.',
  },
  {
    aspect: 'Motorik Halus',
    title: 'Merobek & Menempel Kertas Warna',
    description:
      'Ajak ananda merobek kertas warna bekas menjadi bentuk awan atau melipat serbet makan selama 10 menit untuk melatih kelenturan jari tangannya.',
  },
  {
    aspect: 'Motorik Kasar',
    title: 'Menara Gelas Plastik & Bola Kain',
    description:
      'Ajak ananda menyusun menara gelas plastik atau bermain lempar-tangkap bola kain lembut di ruang keluarga selama 10 menit tanpa layar gawai.',
  },
  {
    aspect: 'Kognitif & Berhitung',
    title: 'Menghitung Benda di Meja Makan',
    description:
      'Ajak ananda menghitung jumlah sendok, piring, atau potongan buah di meja makan sambil bercerita santai agar kemampuan berhitungnya terasah.',
  },
  {
    aspect: 'Bahasa & Cerita',
    title: 'Membaca 1 Buku Cerita Bergambar',
    description:
      'Luangkan 10 menit membacakan 1 buku cerita bergambar dan minta ananda menceritakan ulang tokoh kesukaannya tanpa layar HP.',
  },
  {
    aspect: 'Sosial-Emosional',
    title: 'Cerita Perasaan & Pelukan Hangat',
    description:
      'Ajak ananda bercerita tentang hal yang paling membuatnya senang hari ini dengan suara hangat, lalu beri pelukan sebelum waktu istirahat.',
  },
];

export function getHomeActivityIdea(
  studentName: string,
  status: StudentStatus,
  tags: string[],
  absentReason?: AbsentReason
): HomeActivityIdea {
  if (status === 'absent') {
    if (absentReason === 'izin' || absentReason === 'tanpa_keterangan') {
      return {
        title: 'Membaca Buku Bergambar Bersama',
        description: `Luangkan 10 menit berkualitas bersama ${studentName} di rumah dengan membacakan 1 buku cerita bergambar tanpa layar gawai agar rasa ingin tahunya tetap terjaga.`,
      };
    }
    return {
      title: 'Cerita Lembut Sebelum Istirahat',
      description: `Saat ${studentName} beristirahat di rumah, bacakan 1 buku cerita bergambar singkat dengan suara hangat tanpa layar gawai agar ia merasa ditemani.`,
    };
  }

  if (tags.includes('Perlu Latihan Motorik')) {
    return {
      title: 'Memindahkan Biji Kacang & Melipat Serbet',
      description: `Di sekolah ${studentName} berlatih motorik halus. Di rumah, ajak ${studentName} memindahkan biji kacang atau kancing besar ke dalam gelas, atau melipat serbet makan bersama.`,
    };
  }

  if (tags.includes('Sempat Menangis') || tags.includes('Mudah Lelah')) {
    return {
      title: 'Tebak Suara Sambil Santai',
      description: `Hari ini energi ${studentName} perlu pelukan hangat. Di rumah, luangkan 10 menit bermain tebak suara binatang sambil berbaring santai bersama Bunda.`,
    };
  }

  if (tags.includes('Butuh Bimbingan Ekstra')) {
    return {
      title: 'Hitung Benda di Meja Makan',
      description: `Di rumah, ajak ${studentName} menghitung jumlah sendok atau potongan buah di meja makan sambil bercerita santai agar rasa percaya dirinya semakin tumbuh.`,
    };
  }

  if (tags.includes('Pegang Pensil Mantap') || tags.includes('Gunting/Tempel Rapi')) {
    return {
      title: 'Kolase Kertas Warna Bekas',
      description: `Keterampilan tangan ${studentName} sedang bagus! Di rumah, ajak ${studentName} merobek kertas majalah atau bungkus warna menjadi bentuk awan atau rumah.`,
    };
  }

  if (tags.includes('Fokus Sangat Baik') || tags.includes('Cepat Tangkap')) {
    return {
      title: 'Berburu 5 Benda Warna Biru',
      description: `Fokus ${studentName} hari ini sangat baik! Di rumah, ajak ${studentName} bermain mencari 5 benda berwarna biru di ruang tamu bersama dalam suasana santai.`,
    };
  }

  return {
    title: 'Menara Gelas Plastik & Bola Kain',
    description: `Hari ini ${studentName} ceria di sekolah! Di rumah, ajak ${studentName} menyusun menara dari gelas plastik atau bermain lempar-tangkap bola kain lembut selama 10 menit.`,
  };
}
