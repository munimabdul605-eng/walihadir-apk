export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';

export type YaTidak = 'Ya' | 'Tidak';

export interface TeacherProfile {
  namaSekolah: string;
  namaWaliKelas: string;
  nip: string;
  namaKelas: string;
  updatedAt: string;
}

export interface Student {
  id_siswa: string;
  no_absen: number;
  nama_lengkap: string;
  kontak_ortu: string; // Always normalized to 628...
  createdAt: string;
}

export interface AttendanceRecord {
  id_presensi: string; // Deterministic key `${id_siswa}__${tanggal}`
  id_siswa: string;
  tanggal: string; // YYYY-MM-DD (local date)
  status: AttendanceStatus;
  catatan: string;
  updatedAt: string;
}

export interface JadwalRow {
  id_jadwal: number;
  hari: string;
  kode_hari: number; // 1=Senin ... 7=Minggu
  jam_ke: number;
  waktu_mulai: string;
  waktu_selesai: string;
  jenis_kegiatan: string;
  nama_kegiatan: string;
  pengampu: string;
  wajib_presensi: YaTidak;
  hari_efektif: YaTidak;
  catatan: string;
}

export interface StudentEwsResult {
  id_siswa: string;
  isFlagged: boolean;
  reasons: string[];
  consecutiveAlpha: number;
  monthlyAlpha: number;
  monthlySakit: number;
  monthlyIzin: number;
  monthlyHadir: number;
  alphaDatesInMonth: string[];
  latestConsecutiveDates: string[];
}

export interface BackupPayload {
  app: 'WaliHadir';
  version: number;
  exportedAt: string;
  profil: TeacherProfile | null;
  siswa: Student[];
  presensi: AttendanceRecord[];
  jadwal: JadwalRow[];
}

export type MainTab = 'beranda' | 'presensi' | 'siswa' | 'laporan';
