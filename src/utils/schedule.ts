import type { JadwalRow } from '../types/walihadir';
import { addDaysISO, getKodeHariFromISO } from './dates';

export function getScheduleForKodeHari(jadwal: JadwalRow[], kodeHari: number): JadwalRow[] {
  return jadwal
    .filter((row) => row.kode_hari === kodeHari)
    .sort((a, b) => a.waktu_mulai.localeCompare(b.waktu_mulai) || a.id_jadwal - b.id_jadwal);
}

export function getScheduleForDate(jadwal: JadwalRow[], isoDate: string): JadwalRow[] {
  const kodeHari = getKodeHariFromISO(isoDate);
  return getScheduleForKodeHari(jadwal, kodeHari);
}

/**
 * A calendar date is effective if at least one row for its weekday in Tabel_Jadwal_Induk
 * has hari_efektif === 'Ya'.
 */
export function isDateEffective(jadwal: JadwalRow[], isoDate: string): boolean {
  const rows = getScheduleForDate(jadwal, isoDate);
  if (rows.length === 0) return false;
  return rows.some((row) => row.hari_efektif === 'Ya');
}

export interface DayBadgeInfo {
  isEffective: boolean;
  statusLabel: string;
  primaryActivity: string;
  summaryText: string;
  presensiSlot: JadwalRow | null;
}

export function getDayBadgeInfo(jadwal: JadwalRow[], isoDate: string): DayBadgeInfo {
  const rows = getScheduleForDate(jadwal, isoDate);
  const effective = rows.some((r) => r.hari_efektif === 'Ya');
  const presensiSlot = rows.find((r) => r.wajib_presensi === 'Ya') ?? rows[0] ?? null;

  if (!effective) {
    const activity = presensiSlot?.nama_kegiatan || 'Hari Libur';
    return {
      isEffective: false,
      statusLabel: 'Hari Libur',
      primaryActivity: activity,
      summaryText: `Hari Libur · ${activity}`,
      presensiSlot,
    };
  }

  const activity = presensiSlot?.nama_kegiatan || 'Kegiatan Belajar';
  return {
    isEffective: true,
    statusLabel: 'Hari Efektif',
    primaryActivity: activity,
    summaryText: `Hari Efektif · ${activity}`,
    presensiSlot,
  };
}

/**
 * Finds the immediately preceding effective school day before isoDate,
 * skipping any day with hari_efektif === 'Tidak' in Tabel_Jadwal_Induk.
 */
export function getPreviousEffectiveDate(
  jadwal: JadwalRow[],
  isoDate: string,
  maxLookbackDays = 14
): string | null {
  for (let step = 1; step <= maxLookbackDays; step++) {
    const candidate = addDaysISO(isoDate, -step);
    if (isDateEffective(jadwal, candidate)) {
      return candidate;
    }
  }
  return null;
}

export function isSixDaySchoolMode(jadwal: JadwalRow[]): boolean {
  return jadwal.some((row) => row.kode_hari === 6 && row.hari_efektif === 'Ya');
}

/**
 * Updates Tabel_Jadwal_Induk when switching between 5-day (Senin-Jumat)
 * and 6-day (Senin-Sabtu) school schedules.
 */
export function applySchoolDaysMode(jadwal: JadwalRow[], sixDayMode: boolean): JadwalRow[] {
  return jadwal.map((row) => {
    if (row.kode_hari === 6) {
      if (sixDayMode) {
        const isDefaultHoliday = row.jenis_kegiatan === 'Libur';
        return {
          ...row,
          hari_efektif: 'Ya',
          wajib_presensi: 'Ya',
          waktu_mulai: row.waktu_mulai === '00:00' ? '07:00' : row.waktu_mulai,
          waktu_selesai: row.waktu_selesai === '00:00' ? '11:00' : row.waktu_selesai,
          jenis_kegiatan: isDefaultHoliday ? 'Pembiasaan' : row.jenis_kegiatan,
          nama_kegiatan:
            row.nama_kegiatan === 'Libur Akhir Pekan'
              ? 'Kegiatan Sabtu / Pengembangan Diri'
              : row.nama_kegiatan,
          pengampu: row.pengampu === '-' ? 'Wali Kelas' : row.pengampu,
          catatan:
            row.catatan === 'Ubah hari_efektif ke Ya jika sekolah 6 hari'
              ? 'Aktif (mode 6 hari sekolah)'
              : row.catatan,
        };
      } else {
        return {
          ...row,
          hari_efektif: 'Tidak',
          wajib_presensi: 'Tidak',
          jenis_kegiatan:
            row.nama_kegiatan === 'Kegiatan Sabtu / Pengembangan Diri'
              ? 'Libur'
              : row.jenis_kegiatan,
          nama_kegiatan:
            row.nama_kegiatan === 'Kegiatan Sabtu / Pengembangan Diri'
              ? 'Libur Akhir Pekan'
              : row.nama_kegiatan,
        };
      }
    }
    if (row.kode_hari === 7) {
      return {
        ...row,
        hari_efektif: 'Tidak',
        wajib_presensi: 'Tidak',
      };
    }
    return row;
  });
}
