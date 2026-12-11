export const HARI_INDONESIA = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

export const BULAN_INDONESIA = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export function formatLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return formatLocalDateISO(new Date());
}

export function parseLocalDateISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/**
 * Returns kode_hari matching Tabel_Jadwal_Induk: 1=Senin ... 6=Sabtu, 7=Minggu
 */
export function getKodeHariFromISO(iso: string): number {
  const day = parseLocalDateISO(iso).getDay(); // 0=Sun, 1=Mon, ... 6=Sat
  return day === 0 ? 7 : day;
}

export function addDaysISO(iso: string, deltaDays: number): string {
  const d = parseLocalDateISO(iso);
  d.setDate(d.getDate() + deltaDays);
  return formatLocalDateISO(d);
}

export function formatTanggalLengkap(iso: string): string {
  const d = parseLocalDateISO(iso);
  const hari = HARI_INDONESIA[d.getDay()];
  const tgl = d.getDate();
  const bulan = BULAN_INDONESIA[d.getMonth()];
  const tahun = d.getFullYear();
  return `${hari}, ${tgl} ${bulan} ${tahun}`;
}

export function formatTanggalPendek(iso: string): string {
  const d = parseLocalDateISO(iso);
  const tgl = d.getDate();
  const bulan = BULAN_INDONESIA[d.getMonth()].slice(0, 3);
  return `${tgl} ${bulan} ${d.getFullYear()}`;
}

export function getDaysInMonthISO(year: number, monthIndex0: number): string[] {
  const totalDays = new Date(year, monthIndex0 + 1, 0).getDate();
  const result: string[] = [];
  for (let day = 1; day <= totalDays; day++) {
    const m = String(monthIndex0 + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    result.push(`${year}-${m}-${d}`);
  }
  return result;
}
