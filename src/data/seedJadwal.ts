import type { JadwalRow, YaTidak } from '../types/walihadir';

/**
 * Raw CSV seed copied verbatim from jadwal_induk_walihadir.csv
 * (also stored at /public/assets/aistudio/jadwal_induk_walihadir_be75db61.csv).
 */
export const SEED_JADWAL_CSV = `id_jadwal,hari,kode_hari,jam_ke,waktu_mulai,waktu_selesai,jenis_kegiatan,nama_kegiatan,pengampu,wajib_presensi,hari_efektif,catatan
1,Senin,1,0,07:00,07:45,Pembiasaan,Upacara Bendera,Wali Kelas,Ya,Ya,Presensi dilakukan setelah upacara
2,Senin,1,1,07:45,08:55,Mapel,Matematika,Wali Kelas,Tidak,Ya,2 JP
3,Senin,1,2,08:55,10:05,Mapel,Bahasa Indonesia,Wali Kelas,Tidak,Ya,2 JP
4,Senin,1,0,10:05,10:25,Istirahat,Istirahat 1,-,Tidak,Ya,
5,Senin,1,3,10:25,11:35,Mapel,IPAS,Wali Kelas,Tidak,Ya,2 JP
6,Senin,1,4,11:35,12:10,Mapel,Pendidikan Pancasila,Wali Kelas,Tidak,Ya,1 JP
7,Selasa,2,0,07:00,07:15,Pembiasaan,Literasi & Doa Pagi,Wali Kelas,Ya,Ya,Slot utama presensi harian
8,Selasa,2,1,07:15,08:25,Mapel,Matematika,Wali Kelas,Tidak,Ya,2 JP
9,Selasa,2,2,08:25,09:35,Mapel,PJOK,Guru Mapel,Tidak,Ya,Di lapangan sekolah
10,Selasa,2,0,09:35,09:55,Istirahat,Istirahat 1,-,Tidak,Ya,
11,Selasa,2,3,09:55,11:05,Mapel,Bahasa Indonesia,Wali Kelas,Tidak,Ya,2 JP
12,Selasa,2,4,11:05,12:15,Mapel,Seni Budaya / Prakarya,Wali Kelas,Tidak,Ya,2 JP
13,Rabu,3,0,07:00,07:15,Pembiasaan,Literasi & Doa Pagi,Wali Kelas,Ya,Ya,Slot utama presensi harian
14,Rabu,3,1,07:15,08:25,Mapel,IPAS,Wali Kelas,Tidak,Ya,2 JP
15,Rabu,3,2,08:25,09:35,Mapel,Pendidikan Agama Islam,Guru Mapel,Tidak,Ya,2 JP
16,Rabu,3,0,09:35,09:55,Istirahat,Istirahat 1,-,Tidak,Ya,
17,Rabu,3,3,09:55,11:05,Mapel,Bahasa Inggris,Guru Mapel,Tidak,Ya,2 JP
18,Rabu,3,4,11:05,12:15,Mapel,Pendidikan Pancasila,Wali Kelas,Tidak,Ya,2 JP
19,Kamis,4,0,07:00,07:15,Pembiasaan,Literasi & Doa Pagi,Wali Kelas,Ya,Ya,Slot utama presensi harian
20,Kamis,4,1,07:15,08:25,Mapel,Matematika,Wali Kelas,Tidak,Ya,2 JP
21,Kamis,4,2,08:25,09:35,Mapel,Bahasa Indonesia,Wali Kelas,Tidak,Ya,2 JP
22,Kamis,4,0,09:35,09:55,Istirahat,Istirahat 1,-,Tidak,Ya,
23,Kamis,4,3,09:55,11:05,Mapel,Muatan Lokal (Bahasa Sunda),Wali Kelas,Tidak,Ya,2 JP
24,Kamis,4,4,11:05,12:15,Projek,P5 (Projek Penguatan Profil Pelajar Pancasila),Wali Kelas,Tidak,Ya,2 JP
25,Jumat,5,0,07:00,07:30,Pembiasaan,Pembiasaan Jumat / Senam,Wali Kelas,Ya,Ya,Presensi pagi sebelum kegiatan
26,Jumat,5,1,07:30,08:40,Mapel,IPAS,Wali Kelas,Tidak,Ya,2 JP
27,Jumat,5,0,08:40,09:00,Istirahat,Istirahat 1,-,Tidak,Ya,
28,Jumat,5,2,09:00,10:10,Projek,P5 / Ekstrakurikuler Pramuka,Wali Kelas,Tidak,Ya,Pulang lebih awal
29,Sabtu,6,0,00:00,00:00,Libur,Libur Akhir Pekan,-,Tidak,Tidak,Ubah hari_efektif ke Ya jika sekolah 6 hari
30,Minggu,7,0,00:00,00:00,Libur,Libur Akhir Pekan,-,Tidak,Tidak,Hari libur rutin`;

function normalizeYaTidak(val: string): YaTidak {
  return val.trim().toLowerCase() === 'ya' ? 'Ya' : 'Tidak';
}

export function parseJadwalCSV(csvText: string): JadwalRow[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length <= 1) return [];

  const rows: JadwalRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',');
    if (parts.length < 11) continue;
    const [
      id_jadwal,
      hari,
      kode_hari,
      jam_ke,
      waktu_mulai,
      waktu_selesai,
      jenis_kegiatan,
      nama_kegiatan,
      pengampu,
      wajib_presensi,
      hari_efektif,
      ...catatanParts
    ] = parts;

    rows.push({
      id_jadwal: Number(id_jadwal),
      hari: hari.trim(),
      kode_hari: Number(kode_hari),
      jam_ke: Number(jam_ke),
      waktu_mulai: waktu_mulai.trim(),
      waktu_selesai: waktu_selesai.trim(),
      jenis_kegiatan: jenis_kegiatan.trim(),
      nama_kegiatan: nama_kegiatan.trim(),
      pengampu: pengampu.trim(),
      wajib_presensi: normalizeYaTidak(wajib_presensi),
      hari_efektif: normalizeYaTidak(hari_efektif),
      catatan: catatanParts.join(',').trim(),
    });
  }
  return rows;
}

export function getDefaultSeedJadwal(): JadwalRow[] {
  return parseJadwalCSV(SEED_JADWAL_CSV);
}
