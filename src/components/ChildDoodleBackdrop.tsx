import React from 'react';

export const ChildDoodleBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="print:hidden pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* 1. Pojok Kiri Atas (di bawah header): Awan tipis + bintang kecil 5 sudut + titik kilau */}
      <svg
        viewBox="0 0 120 90"
        fill="none"
        className="absolute top-[60px] left-1 sm:left-6 h-20 w-28 opacity-30 dark:opacity-20"
      >
        {/* Awan bergaris tipis */}
        <path
          d="M22 48 C13 48 10 38 17 33 C18 24 30 21 37 28 C44 22 57 26 57 35 C64 37 64 48 54 48 Z"
          stroke="#0EA5E9"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Bintang 5 sudut coretan tangan */}
        <path
          d="M84 18 L87.5 26 L96 26.5 L89.5 32 L91.5 40.5 L84 35.8 L76.5 40.5 L78.5 32 L72 26.5 L80.5 26 Z"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Titik kilau twinkles */}
        <circle cx="67" cy="18" r="2" fill="#14B8A6" />
        <circle cx="104" cy="40" r="1.8" fill="#FB7185" />
        <path
          d="M34 65 Q46 59 58 65"
          stroke="#14B8A6"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>

      {/* 2. Pojok Kanan Atas (di bawah header): Matahari kecil tersenyum + bintang & kilau */}
      <svg
        viewBox="0 0 120 100"
        fill="none"
        className="absolute top-[58px] right-1 sm:right-6 h-24 w-28 opacity-[0.32] dark:opacity-20"
      >
        {/* Matahari kecil tersenyum */}
        <circle
          cx="78"
          cy="38"
          r="15"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Mata & senyuman */}
        <circle cx="73" cy="35" r="1.7" fill="#F59E0B" />
        <circle cx="83" cy="35" r="1.7" fill="#F59E0B" />
        <path
          d="M72.5 41 Q78 46 83.5 41"
          stroke="#F59E0B"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Sinar matahari hand-drawn */}
        <path
          d="M78 14 V18 M78 58 V62 M54 38 H58 M98 38 H102 M61 21 L64 24 M92 52 L95 55 M95 21 L92 24 M64 52 L61 55"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Bintang & kilau kecil */}
        <path
          d="M34 52 L36.5 57.5 L42.5 58 L38 62 L39.5 68 L34 64.8 L28.5 68 L30 62 L25.5 58 L31.5 57.5 Z"
          stroke="#0EA5E9"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="24" r="2" fill="#FB7185" />
        <circle cx="56" cy="70" r="1.8" fill="#14B8A6" />
      </svg>

      {/* 3. Margin Kiri Tengah: Pesawat kertas meluncur dengan lintasan putus-putus & spiral */}
      <svg
        viewBox="0 0 110 120"
        fill="none"
        className="absolute top-[33%] left-0.5 sm:left-5 h-28 w-24 opacity-30 dark:opacity-20"
      >
        {/* Pesawat kertas */}
        <path
          d="M66 26 L22 44 L40 52 L66 26 Z M66 26 L47 64 L40 52"
          stroke="#0EA5E9"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Garis lintasan melingkar lembut */}
        <path
          d="M32 62 C20 74 28 90 42 86 C52 83 51 71 42 72 C34 73 35 88 24 98"
          stroke="#14B8A6"
          strokeWidth="1.9"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        {/* Titik kilau */}
        <circle cx="74" cy="48" r="1.9" fill="#F59E0B" />
        <circle cx="18" cy="26" r="1.8" fill="#FB7185" />
      </svg>

      {/* 4. Margin Kanan Tengah: Kupu-kupu kecil + hati kecil */}
      <svg
        viewBox="0 0 100 110"
        fill="none"
        className="absolute top-[39%] right-0.5 sm:right-6 h-24 w-24 opacity-30 dark:opacity-20"
      >
        {/* Kupu-kupu kecil */}
        <path
          d="M52 44 C44 26 24 30 30 46 C22 54 34 68 48 56"
          stroke="#FB7185"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M54 44 C64 26 82 32 76 47 C83 55 70 68 57 56"
          stroke="#FB7185"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M53 38 V62 M50 34 Q46 28 43 29 M56 34 Q60 28 63 29"
          stroke="#F59E0B"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Hati kecil */}
        <path
          d="M28 82 C23 76 15 79 18 86 C20 91 28 96 28 96 C28 96 36 91 38 86 C41 79 33 76 28 82 Z"
          stroke="#FB7185"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="72" cy="84" r="1.9" fill="#0EA5E9" />
      </svg>

      {/* 5. Margin Kiri Bawah-Tengah: Pensil/Krayon kecil + coretan spiral */}
      <svg
        viewBox="0 0 100 100"
        fill="none"
        className="hidden sm:block absolute top-[62%] left-4 md:left-8 h-24 w-24 opacity-30 dark:opacity-20"
      >
        {/* Pensil / Krayon kecil */}
        <g transform="rotate(-24 44 44)">
          <rect
            x="28"
            y="24"
            width="14"
            height="42"
            rx="3"
            stroke="#FB7185"
            strokeWidth="2"
          />
          <path
            d="M28 58 L35 72 L42 58"
            stroke="#FB7185"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M28 32 H42" stroke="#F59E0B" strokeWidth="1.9" />
        </g>
        {/* Coretan spiral lembut */}
        <path
          d="M66 64 C66 59 73 59 73 64 C73 71 61 71 61 63 C61 53 79 53 79 65"
          stroke="#14B8A6"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>

      {/* 6. Margin Kanan Bawah-Tengah: Bunga sederhana berdaun satu + bintang */}
      <svg
        viewBox="0 0 100 110"
        fill="none"
        className="hidden sm:block absolute top-[64%] right-4 md:right-8 h-24 w-24 opacity-30 dark:opacity-20"
      >
        {/* Kepala bunga */}
        <circle cx="52" cy="34" r="6" stroke="#F59E0B" strokeWidth="2" />
        <path
          d="M52 20 C56 14 64 20 58 27 M65 30 C72 30 72 40 62 39 M58 43 C62 50 52 54 50 45 M43 42 C36 46 34 36 42 35 M42 26 C38 19 48 15 50 24"
          stroke="#FB7185"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Tangkai & satu daun */}
        <path
          d="M52 46 Q50 66 54 84"
          stroke="#14B8A6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M52 67 C63 60 72 64 67 73 C62 77 54 74 52 67 Z"
          stroke="#14B8A6"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="26" cy="56" r="1.9" fill="#0EA5E9" />
      </svg>

      {/* 7. Area Paling Bawah Kiri (di atas Bottom Navigation Bar): Gelombang lembut + bintang 5 sudut */}
      <svg
        viewBox="0 0 140 70"
        fill="none"
        className="absolute bottom-[72px] left-2 sm:left-8 h-16 w-32 opacity-[0.32] dark:opacity-20"
      >
        {/* Garis gelombang lembut */}
        <path
          d="M10 46 Q24 34 38 46 T66 46 T94 46"
          stroke="#0EA5E9"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Bintang kecil 5 sudut */}
        <path
          d="M110 18 L112.5 24 L119 24.5 L114 28.8 L115.5 35 L110 31.6 L104.5 35 L106 28.8 L101 24.5 L107.5 24 Z"
          stroke="#F59E0B"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="22" r="1.9" fill="#14B8A6" />
        <circle cx="82" cy="26" r="1.7" fill="#FB7185" />
      </svg>

      {/* 8. Area Paling Bawah Kanan (di atas Bottom Navigation Bar): Bunga mini / hati + kilau */}
      <svg
        viewBox="0 0 130 70"
        fill="none"
        className="absolute bottom-[72px] right-2 sm:right-8 h-16 w-32 opacity-[0.32] dark:opacity-20"
      >
        {/* Hati kecil */}
        <path
          d="M96 30 C91 24 83 27 86 34 C88 39 96 44 96 44 C96 44 104 39 106 34 C109 27 101 24 96 30 Z"
          stroke="#FB7185"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Bintang mini */}
        <path
          d="M46 22 L48 27 L53.5 27.5 L49.5 31 L50.5 36.5 L46 33.5 L41.5 36.5 L42.5 31 L38.5 27.5 L44 27 Z"
          stroke="#F59E0B"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Garis lengkung lembut */}
        <path
          d="M24 52 Q46 42 68 52"
          stroke="#14B8A6"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="116" cy="22" r="1.8" fill="#0EA5E9" />
        <circle cx="72" cy="20" r="1.7" fill="#14B8A6" />
      </svg>
    </div>
  );
};
