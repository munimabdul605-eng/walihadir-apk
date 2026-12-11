import type { Student } from '../types/walihadir';

export function createDummyStudents(): Student[] {
  const now = new Date().toISOString();
  const raw: Array<{ no: number; nama: string; wa: string }> = [
    { no: 1, nama: 'Aditya Pratama', wa: '6281234567001' },
    { no: 2, nama: 'Aulia Rahmawati', wa: '6281234567002' },
    { no: 3, nama: 'Bagas Kurniawan', wa: '6281234567003' },
    { no: 4, nama: 'Citra Dewi Lestari', wa: '6281234567004' },
    { no: 5, nama: 'Dimas Saputra', wa: '6281234567005' },
    { no: 6, nama: 'Farah Nabila Putri', wa: '6281234567006' },
    { no: 7, nama: 'Gilang Ramadhan', wa: '6281234567007' },
    { no: 8, nama: 'Hana Kartika Sari', wa: '6281234567008' },
    { no: 9, nama: 'Ilham Maulana', wa: '6281234567009' },
    { no: 10, nama: 'Kirana Azzahra', wa: '6281234567010' },
  ];

  return raw.map((item) => ({
    id_siswa: `siswa_dummy_${String(item.no).padStart(2, '0')}`,
    no_absen: item.no,
    nama_lengkap: item.nama,
    kontak_ortu: item.wa,
    createdAt: now,
  }));
}
