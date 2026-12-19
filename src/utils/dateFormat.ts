export function formatDateDDMMYYYY(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.min(15, Math.floor(totalSeconds)));
  return `00:${String(clamped).padStart(2, '0')}`;
}

export function getCurrentWibTimeString(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    // Normalize edge case where Intl returns "24:xx" at midnight
    if (formatted.startsWith('24:')) {
      return `00:${formatted.slice(3)}`;
    }
    return formatted;
  } catch {
    const utcMs = date.getTime() + date.getTimezoneOffset() * 60_000;
    const wib = new Date(utcMs + 7 * 60 * 60_000);
    return `${String(wib.getHours()).padStart(2, '0')}:${String(
      wib.getMinutes()
    ).padStart(2, '0')}`;
  }
}

export function parseTimeToMinutes(timeStr: string): number {
  const cleaned = timeStr.replace('.', ':').trim();
  const [hStr, mStr] = cleaned.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function formatTimeWibDisplay(timeStr: string): string {
  return timeStr.replace(':', '.');
}

export function formatRupiah(amount: number): string {
  const formatted = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp ${formatted}`;
}
