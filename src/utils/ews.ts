import type {
  AttendanceRecord,
  AttendanceStatus,
  JadwalRow,
  Student,
  StudentEwsResult,
} from '../types/walihadir';
import { addDaysISO, getDaysInMonthISO } from './dates';
import { getPreviousEffectiveDate, isDateEffective } from './schedule';

export function makeAttendanceKey(idSiswa: string, tanggal: string): string {
  return `${idSiswa}__${tanggal}`;
}

export interface AttendanceDraftItem {
  id_siswa: string;
  status: AttendanceStatus;
  catatan: string;
}

/**
 * Performs idempotent upsert keyed by unique combination (id_siswa, tanggal)
 * so duplicate records can never occur.
 */
export function upsertAttendanceRecords(
  existing: AttendanceRecord[],
  tanggal: string,
  entries: AttendanceDraftItem[],
  timestamp = new Date().toISOString()
): AttendanceRecord[] {
  const map = new Map<string, AttendanceRecord>();
  for (const rec of existing) {
    const key = makeAttendanceKey(rec.id_siswa, rec.tanggal);
    map.set(key, rec);
  }

  for (const entry of entries) {
    const key = makeAttendanceKey(entry.id_siswa, tanggal);
    map.set(key, {
      id_presensi: key,
      id_siswa: entry.id_siswa,
      tanggal,
      status: entry.status,
      catatan: entry.status === 'H' ? '' : entry.catatan.trim(),
      updatedAt: timestamp,
    });
  }

  return Array.from(map.values()).sort(
    (a, b) => a.tanggal.localeCompare(b.tanggal) || a.id_siswa.localeCompare(b.id_siswa)
  );
}

export interface DailySummary {
  hasRecords: boolean;
  totalStudents: number;
  hadir: number;
  sakit: number;
  izin: number;
  alpha: number;
  recordedCount: number;
  attendanceRate: number;
}

export function getDailySummary(
  students: Student[],
  records: AttendanceRecord[],
  tanggal: string
): DailySummary {
  const studentIdSet = new Set(students.map((s) => s.id_siswa));
  const dayRecords = records.filter(
    (r) => r.tanggal === tanggal && studentIdSet.has(r.id_siswa)
  );

  let hadir = 0;
  let sakit = 0;
  let izin = 0;
  let alpha = 0;

  for (const rec of dayRecords) {
    if (rec.status === 'H') hadir++;
    else if (rec.status === 'S') sakit++;
    else if (rec.status === 'I') izin++;
    else if (rec.status === 'A') alpha++;
  }

  const recordedCount = dayRecords.length;
  const attendanceRate =
    recordedCount > 0 ? Math.round((hadir / recordedCount) * 100) : 0;

  return {
    hasRecords: recordedCount > 0,
    totalStudents: students.length,
    hadir,
    sakit,
    izin,
    alpha,
    recordedCount,
    attendanceRate,
  };
}

/**
 * Returns the set of student IDs who were recorded as Alpha ('A')
 * on the immediately preceding effective school day before `tanggal`.
 */
export function getAlphaOnPreviousEffectiveDay(
  records: AttendanceRecord[],
  jadwal: JadwalRow[],
  tanggal: string
): { previousEffectiveDate: string | null; studentIds: Set<string> } {
  const prevDate = getPreviousEffectiveDate(jadwal, tanggal);
  if (!prevDate) {
    return { previousEffectiveDate: null, studentIds: new Set() };
  }
  const studentIds = new Set<string>();
  for (const r of records) {
    if (r.tanggal === prevDate && r.status === 'A') {
      studentIds.add(r.id_siswa);
    }
  }
  return { previousEffectiveDate: prevDate, studentIds };
}

/**
 * Early Warning System (EWS) engine.
 * Flags a student as "Perlu Perhatian" if either:
 * 1. Alpha >= 2 consecutive effective days (strictly skipping days where hari_efektif === 'Tidak'
 *    in Tabel_Jadwal_Induk, so Friday Alpha + Monday Alpha in 5-day mode counts as 2 consecutive days).
 * 2. Alpha >= 3 times within the selected month.
 */
export function evaluateMonthlyEws(
  students: Student[],
  records: AttendanceRecord[],
  jadwal: JadwalRow[],
  year: number,
  monthIndex0: number
): Map<string, StudentEwsResult> {
  const monthDays = getDaysInMonthISO(year, monthIndex0);
  const monthPrefix = `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-`;

  // Extend 7 calendar days prior to month start so a streak crossing a month boundary
  // (e.g. Friday last month + Monday first day of selected month) is detected cleanly.
  const firstDay = monthDays[0];
  const preDays: string[] = [];
  for (let i = 7; i >= 1; i--) {
    preDays.push(addDaysISO(firstDay, -i));
  }
  const windowEffectiveDays = [...preDays, ...monthDays].filter((iso) =>
    isDateEffective(jadwal, iso)
  );

  // Build lookup: id_siswa -> Map<tanggal, AttendanceRecord>
  const byStudent = new Map<string, Map<string, AttendanceRecord>>();
  for (const r of records) {
    let map = byStudent.get(r.id_siswa);
    if (!map) {
      map = new Map<string, AttendanceRecord>();
      byStudent.set(r.id_siswa, map);
    }
    map.set(r.tanggal, r);
  }

  const results = new Map<string, StudentEwsResult>();

  for (const student of students) {
    const studentMap = byStudent.get(student.id_siswa) ?? new Map<string, AttendanceRecord>();

    let monthlyHadir = 0;
    let monthlySakit = 0;
    let monthlyIzin = 0;
    let monthlyAlpha = 0;
    const alphaDatesInMonth: string[] = [];

    for (const day of monthDays) {
      const rec = studentMap.get(day);
      if (!rec) continue;
      if (rec.status === 'H') monthlyHadir++;
      else if (rec.status === 'S') monthlySakit++;
      else if (rec.status === 'I') monthlyIzin++;
      else if (rec.status === 'A') {
        monthlyAlpha++;
        alphaDatesInMonth.push(day);
      }
    }

    // Track consecutive effective-day Alpha streaks that end within the selected month
    let currentStreak = 0;
    let currentStreakDates: string[] = [];
    let maxStreakInMonth = 0;
    let bestStreakDates: string[] = [];

    for (const effDay of windowEffectiveDays) {
      const rec = studentMap.get(effDay);
      if (rec && rec.status === 'A') {
        currentStreak++;
        currentStreakDates.push(effDay);
        // Count the streak for this month only if at least the latest day in the streak belongs to this month
        if (effDay.startsWith(monthPrefix) && currentStreak >= maxStreakInMonth) {
          maxStreakInMonth = currentStreak;
          bestStreakDates = [...currentStreakDates];
        }
      } else {
        currentStreak = 0;
        currentStreakDates = [];
      }
    }

    const reasons: string[] = [];
    if (maxStreakInMonth >= 2) {
      reasons.push(`Alpha ${maxStreakInMonth} hari efektif berturut-turut`);
    }
    if (monthlyAlpha >= 3) {
      reasons.push(`Alpha ${monthlyAlpha} kali pada bulan ini`);
    }

    results.set(student.id_siswa, {
      id_siswa: student.id_siswa,
      isFlagged: reasons.length > 0,
      reasons,
      consecutiveAlpha: maxStreakInMonth,
      monthlyAlpha,
      monthlySakit,
      monthlyIzin,
      monthlyHadir,
      alphaDatesInMonth,
      latestConsecutiveDates: bestStreakDates,
    });
  }

  return results;
}

export interface MonthlyClassStats {
  totalHadir: number;
  totalSakit: number;
  totalIzin: number;
  totalAlpha: number;
  totalRecords: number;
  averageAttendancePercent: number;
  effectiveDaysRecorded: number;
  flaggedStudentsCount: number;
}

export function getMonthlyClassStats(
  students: Student[],
  records: AttendanceRecord[],
  jadwal: JadwalRow[],
  year: number,
  monthIndex0: number,
  ewsMap: Map<string, StudentEwsResult>
): MonthlyClassStats {
  const monthPrefix = `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-`;
  const studentIdSet = new Set(students.map((s) => s.id_siswa));

  let totalHadir = 0;
  let totalSakit = 0;
  let totalIzin = 0;
  let totalAlpha = 0;
  const recordedEffectiveDates = new Set<string>();

  for (const r of records) {
    if (!r.tanggal.startsWith(monthPrefix) || !studentIdSet.has(r.id_siswa)) {
      continue;
    }
    if (r.status === 'H') totalHadir++;
    else if (r.status === 'S') totalSakit++;
    else if (r.status === 'I') totalIzin++;
    else if (r.status === 'A') totalAlpha++;

    if (isDateEffective(jadwal, r.tanggal)) {
      recordedEffectiveDates.add(r.tanggal);
    }
  }

  const totalRecords = totalHadir + totalSakit + totalIzin + totalAlpha;
  const averageAttendancePercent =
    totalRecords > 0 ? Math.round((totalHadir / totalRecords) * 1000) / 10 : 0;

  let flaggedStudentsCount = 0;
  for (const res of ewsMap.values()) {
    if (res.isFlagged) flaggedStudentsCount++;
  }

  return {
    totalHadir,
    totalSakit,
    totalIzin,
    totalAlpha,
    totalRecords,
    averageAttendancePercent,
    effectiveDaysRecorded: recordedEffectiveDates.size,
    flaggedStudentsCount,
  };
}

export function getStudentAbsencesForMonth(
  records: AttendanceRecord[],
  idSiswa: string,
  year: number,
  monthIndex0: number
): AttendanceRecord[] {
  const monthPrefix = `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-`;
  return records
    .filter(
      (r) =>
        r.id_siswa === idSiswa &&
        r.tanggal.startsWith(monthPrefix) &&
        r.status !== 'H'
    )
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}
