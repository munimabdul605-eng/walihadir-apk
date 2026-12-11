import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getDefaultSeedJadwal, parseJadwalCSV } from '../data/seedJadwal';
import { createDummyStudents } from '../data/dummyStudents';
import {
  applySchoolDaysMode,
  getDayBadgeInfo,
  getPreviousEffectiveDate,
  isDateEffective,
  isSixDaySchoolMode,
} from './schedule';
import {
  buildWhatsAppDraftUrl,
  isValidWhatsAppNumber,
  sanitizeWhatsAppNumber,
} from './wa';
import {
  evaluateMonthlyEws,
  getAlphaOnPreviousEffectiveDay,
  getDailySummary,
  getMonthlyClassStats,
  upsertAttendanceRecords,
} from './ews';
import { validateBackupPayload } from './storage';
import type { AttendanceRecord, TeacherProfile } from '../types/walihadir';

test('seed CSV matches uploaded jadwal_induk_walihadir CSV with 30 rows', () => {
  const csvPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/jadwal_induk_walihadir_be75db61.csv'
  );
  const rawCsv = fs.readFileSync(csvPath, 'utf-8');
  const parsedFromFile = parseJadwalCSV(rawCsv);
  const seeded = getDefaultSeedJadwal();

  assert.equal(parsedFromFile.length, 30);
  assert.equal(seeded.length, 30);
  assert.deepEqual(seeded[0], parsedFromFile[0]);
  assert.equal(seeded[0].hari, 'Senin');
  assert.equal(seeded[0].nama_kegiatan, 'Upacara Bendera');
  assert.equal(seeded[0].wajib_presensi, 'Ya');
  assert.equal(seeded[28].hari, 'Sabtu');
  assert.equal(seeded[28].hari_efektif, 'Tidak');
  assert.equal(seeded[29].hari, 'Minggu');
  assert.equal(seeded[29].hari_efektif, 'Tidak');
});

test('WhatsApp sanitizer normalizes common Indonesian phone formats', () => {
  assert.equal(sanitizeWhatsAppNumber('0812-3456-7890'), '6281234567890');
  assert.equal(sanitizeWhatsAppNumber('+62 812 3456 7890'), '6281234567890');
  assert.equal(sanitizeWhatsAppNumber('(0812) 345.6789'), '628123456789');
  assert.equal(sanitizeWhatsAppNumber('81234567890'), '6281234567890');
  assert.equal(sanitizeWhatsAppNumber('6281234567890'), '6281234567890');
  assert.equal(isValidWhatsAppNumber('6281234567890'), true);
  assert.equal(isValidWhatsAppNumber('62812'), false);
});

test('5-day vs 6-day mode updates Sabtu hari_efektif and previous effective date', () => {
  const jadwal5 = getDefaultSeedJadwal();
  assert.equal(isSixDaySchoolMode(jadwal5), false);
  // 2026-12-07 is Monday; 2026-12-05 is Saturday; 2026-12-04 is Friday
  assert.equal(isDateEffective(jadwal5, '2026-12-05'), false);
  assert.equal(isDateEffective(jadwal5, '2026-12-06'), false);
  assert.equal(getPreviousEffectiveDate(jadwal5, '2026-12-07'), '2026-12-04');
  assert.equal(getDayBadgeInfo(jadwal5, '2026-12-07').summaryText, 'Hari Efektif · Upacara Bendera');

  const jadwal6 = applySchoolDaysMode(jadwal5, true);
  assert.equal(isSixDaySchoolMode(jadwal6), true);
  assert.equal(isDateEffective(jadwal6, '2026-12-05'), true);
  assert.equal(isDateEffective(jadwal6, '2026-12-06'), false);
  assert.equal(getPreviousEffectiveDate(jadwal6, '2026-12-07'), '2026-12-05');
});

test('upsertAttendanceRecords prevents duplicates on same (id_siswa, tanggal)', () => {
  const s1 = 'siswa_1';
  let records: AttendanceRecord[] = [];
  records = upsertAttendanceRecords(records, '2026-12-07', [
    { id_siswa: s1, status: 'A', catatan: 'Tanpa kabar' },
  ]);
  assert.equal(records.length, 1);
  assert.equal(records[0].status, 'A');

  // Re-saving same date updates in place rather than duplicating
  records = upsertAttendanceRecords(records, '2026-12-07', [
    { id_siswa: s1, status: 'S', catatan: 'Demam' },
  ]);
  assert.equal(records.length, 1);
  assert.equal(records[0].status, 'S');
  assert.equal(records[0].catatan, 'Demam');

  // Updating back to H clears catatan
  records = upsertAttendanceRecords(records, '2026-12-07', [
    { id_siswa: s1, status: 'H', catatan: 'Demam' },
  ]);
  assert.equal(records[0].catatan, '');
});

test('EWS detects Friday + Monday Alpha as 2 consecutive effective days in 5-day mode', () => {
  const jadwal5 = getDefaultSeedJadwal();
  const students = createDummyStudents().slice(0, 3);
  const [s1, s2, s3] = students;

  let records: AttendanceRecord[] = [];
  // Friday 2026-12-04: s1 Alpha, s2 Alpha, s3 Hadir
  records = upsertAttendanceRecords(records, '2026-12-04', [
    { id_siswa: s1.id_siswa, status: 'A', catatan: '' },
    { id_siswa: s2.id_siswa, status: 'A', catatan: '' },
    { id_siswa: s3.id_siswa, status: 'H', catatan: '' },
  ]);
  // Monday 2026-12-07: s1 Alpha (2 consecutive!), s2 Hadir, s3 Sakit
  records = upsertAttendanceRecords(records, '2026-12-07', [
    { id_siswa: s1.id_siswa, status: 'A', catatan: 'Belum ada kabar' },
    { id_siswa: s2.id_siswa, status: 'H', catatan: '' },
    { id_siswa: s3.id_siswa, status: 'S', catatan: 'Flu' },
  ]);
  // Wednesday 2026-12-09 & Friday 2026-12-11: s2 gets 2 more non-consecutive Alphas (total 3 in Dec)
  records = upsertAttendanceRecords(records, '2026-12-09', [
    { id_siswa: s1.id_siswa, status: 'H', catatan: '' },
    { id_siswa: s2.id_siswa, status: 'A', catatan: '' },
    { id_siswa: s3.id_siswa, status: 'H', catatan: '' },
  ]);
  records = upsertAttendanceRecords(records, '2026-12-11', [
    { id_siswa: s1.id_siswa, status: 'H', catatan: '' },
    { id_siswa: s2.id_siswa, status: 'A', catatan: '' },
    { id_siswa: s3.id_siswa, status: 'H', catatan: '' },
  ]);

  // Previous effective day check for Monday 2026-12-07 should flag s1 and s2
  const prevAlpha = getAlphaOnPreviousEffectiveDay(records, jadwal5, '2026-12-07');
  assert.equal(prevAlpha.previousEffectiveDate, '2026-12-04');
  assert.equal(prevAlpha.studentIds.has(s1.id_siswa), true);
  assert.equal(prevAlpha.studentIds.has(s2.id_siswa), true);
  assert.equal(prevAlpha.studentIds.has(s3.id_siswa), false);

  // Monthly EWS evaluation for Dec 2026 (monthIndex0 = 11)
  const ews5 = evaluateMonthlyEws(students, records, jadwal5, 2026, 11);
  assert.equal(ews5.get(s1.id_siswa)?.isFlagged, true);
  assert.equal(ews5.get(s1.id_siswa)?.consecutiveAlpha, 2);

  assert.equal(ews5.get(s2.id_siswa)?.isFlagged, true);
  assert.equal(ews5.get(s2.id_siswa)?.monthlyAlpha, 3);
  assert.equal(ews5.get(s2.id_siswa)?.consecutiveAlpha, 1);

  assert.equal(ews5.get(s3.id_siswa)?.isFlagged, false);

  // In 6-day mode, Saturday 2026-12-05 is effective (unrecorded), so Friday+Monday is no longer consecutive
  const jadwal6 = applySchoolDaysMode(jadwal5, true);
  const ews6 = evaluateMonthlyEws(students, records, jadwal6, 2026, 11);
  assert.equal(ews6.get(s1.id_siswa)?.isFlagged, false);
  assert.equal(ews6.get(s1.id_siswa)?.consecutiveAlpha, 1);
  // s2 still flagged due to 3 Alphas in the month
  assert.equal(ews6.get(s2.id_siswa)?.isFlagged, true);

  // Daily & monthly stats accuracy
  const daily = getDailySummary(students, records, '2026-12-07');
  assert.equal(daily.hasRecords, true);
  assert.equal(daily.hadir, 1);
  assert.equal(daily.sakit, 1);
  assert.equal(daily.alpha, 1);

  const stats = getMonthlyClassStats(students, records, jadwal5, 2026, 11, ews5);
  assert.equal(stats.effectiveDaysRecorded, 4);
  assert.equal(stats.flaggedStudentsCount, 2);
});

test('WhatsApp draft URL encodes dynamic profile and EWS details', () => {
  const profile: TeacherProfile = {
    namaSekolah: 'SD Negeri Harapan Bangsa',
    namaWaliKelas: 'Ibu Sari Rahayu, S.Pd.',
    nip: '198604122010012004',
    namaKelas: 'Kelas 5A',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
  const student = createDummyStudents()[0];
  const url = buildWhatsAppDraftUrl({
    profile,
    student,
    monthIndex0: 11,
    year: 2026,
  });

  assert.ok(url.startsWith('https://wa.me/6281234567001?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(decoded.includes('SD Negeri Harapan Bangsa'));
  assert.ok(decoded.includes('Ibu Sari Rahayu, S.Pd.'));
  assert.ok(decoded.includes('Kelas 5A'));
  assert.ok(decoded.includes(student.nama_lengkap));
});

test('validateBackupPayload rejects malformed JSON and accepts valid payloads', () => {
  assert.equal(validateBackupPayload(null).valid, false);
  assert.equal(validateBackupPayload({ siswa: [] }).valid, false);

  const good = validateBackupPayload({
    app: 'WaliHadir',
    version: 1,
    exportedAt: '2026-12-10T00:00:00.000Z',
    profil: null,
    siswa: createDummyStudents().slice(0, 2),
    presensi: [],
    jadwal: getDefaultSeedJadwal(),
  });
  assert.equal(good.valid, true);
  assert.equal(good.payload?.siswa.length, 2);
});
