import { getDefaultSeedJadwal } from '../data/seedJadwal';
import type {
  AttendanceRecord,
  BackupPayload,
  JadwalRow,
  Student,
  TeacherProfile,
} from '../types/walihadir';
import { sanitizeWhatsAppNumber } from './wa';

export const STORAGE_KEYS = {
  PROFIL: 'walihadir_profil',
  SISWA: 'walihadir_siswa',
  PRESENSI: 'walihadir_presensi',
  JADWAL: 'Tabel_Jadwal_Induk',
} as const;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadProfile(): TeacherProfile | null {
  const data = safeParse<TeacherProfile | null>(
    localStorage.getItem(STORAGE_KEYS.PROFIL),
    null
  );
  if (!data || !data.namaSekolah || !data.namaWaliKelas || !data.namaKelas) {
    return null;
  }
  return data;
}

export function saveProfile(profile: TeacherProfile): void {
  localStorage.setItem(STORAGE_KEYS.PROFIL, JSON.stringify(profile));
}

export function loadStudents(): Student[] {
  const list = safeParse<Student[]>(localStorage.getItem(STORAGE_KEYS.SISWA), []);
  if (!Array.isArray(list)) return [];
  return list
    .map((s) => ({
      ...s,
      no_absen: Number(s.no_absen) || 1,
      kontak_ortu: sanitizeWhatsAppNumber(s.kontak_ortu || ''),
    }))
    .sort((a, b) => a.no_absen - b.no_absen || a.nama_lengkap.localeCompare(b.nama_lengkap));
}

export function saveStudents(students: Student[]): void {
  const sorted = [...students].sort(
    (a, b) => a.no_absen - b.no_absen || a.nama_lengkap.localeCompare(b.nama_lengkap)
  );
  localStorage.setItem(STORAGE_KEYS.SISWA, JSON.stringify(sorted));
}

export function loadAttendance(): AttendanceRecord[] {
  const list = safeParse<AttendanceRecord[]>(
    localStorage.getItem(STORAGE_KEYS.PRESENSI),
    []
  );
  return Array.isArray(list) ? list : [];
}

export function saveAttendance(records: AttendanceRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.PRESENSI, JSON.stringify(records));
}

export function loadJadwal(): JadwalRow[] {
  const existing = safeParse<JadwalRow[] | null>(
    localStorage.getItem(STORAGE_KEYS.JADWAL),
    null
  );
  if (Array.isArray(existing) && existing.length > 0) {
    return existing;
  }
  const seeded = getDefaultSeedJadwal();
  localStorage.setItem(STORAGE_KEYS.JADWAL, JSON.stringify(seeded));
  return seeded;
}

export function saveJadwal(jadwal: JadwalRow[]): void {
  localStorage.setItem(STORAGE_KEYS.JADWAL, JSON.stringify(jadwal));
}

export function createBackupPayload(data: {
  profil: TeacherProfile | null;
  siswa: Student[];
  presensi: AttendanceRecord[];
  jadwal: JadwalRow[];
}): BackupPayload {
  return {
    app: 'WaliHadir',
    version: 1,
    exportedAt: new Date().toISOString(),
    profil: data.profil,
    siswa: data.siswa,
    presensi: data.presensi,
    jadwal: data.jadwal,
  };
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  payload?: BackupPayload;
  error?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Format file JSON tidak dikenali.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.siswa) || !Array.isArray(obj.presensi) || !Array.isArray(obj.jadwal)) {
    return {
      valid: false,
      error: 'File backup tidak lengkap (harus memuat data siswa, presensi, dan jadwal).',
    };
  }
  const profil = (obj.profil ?? null) as TeacherProfile | null;
  const siswa: Student[] = (obj.siswa as Student[]).map((s, idx) => ({
    id_siswa: String(s.id_siswa || `siswa_imp_${idx + 1}`),
    no_absen: Number(s.no_absen) || idx + 1,
    nama_lengkap: String(s.nama_lengkap || '').trim(),
    kontak_ortu: sanitizeWhatsAppNumber(String(s.kontak_ortu || '')),
    createdAt: String(s.createdAt || new Date().toISOString()),
  })).filter((s) => s.nama_lengkap.length > 0);

  const presensi: AttendanceRecord[] = (obj.presensi as AttendanceRecord[])
    .filter(
      (r) =>
        r &&
        typeof r.id_siswa === 'string' &&
        typeof r.tanggal === 'string' &&
        ['H', 'S', 'I', 'A'].includes(r.status)
    )
    .map((r) => ({
      id_presensi: `${r.id_siswa}__${r.tanggal}`,
      id_siswa: r.id_siswa,
      tanggal: r.tanggal,
      status: r.status,
      catatan: typeof r.catatan === 'string' ? r.catatan : '',
      updatedAt: r.updatedAt || new Date().toISOString(),
    }));

  const jadwal: JadwalRow[] =
    (obj.jadwal as JadwalRow[]).length > 0
      ? (obj.jadwal as JadwalRow[])
      : getDefaultSeedJadwal();

  return {
    valid: true,
    payload: {
      app: 'WaliHadir',
      version: Number(obj.version) || 1,
      exportedAt: String(obj.exportedAt || new Date().toISOString()),
      profil,
      siswa,
      presensi,
      jadwal,
    },
  };
}

export function clearAllLocalData(): void {
  localStorage.removeItem(STORAGE_KEYS.PROFIL);
  localStorage.removeItem(STORAGE_KEYS.SISWA);
  localStorage.removeItem(STORAGE_KEYS.PRESENSI);
  localStorage.removeItem(STORAGE_KEYS.JADWAL);
}
