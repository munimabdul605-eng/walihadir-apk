import type { Student, StudentEwsResult, TeacherProfile } from '../types/walihadir';
import { BULAN_INDONESIA, formatTanggalPendek } from './dates';

/**
 * Normalizes any Indonesian phone input (e.g. "0812-3456-7890", "+62 812 3456 7890",
 * "(0812) 34567890", "81234567890") into clean WhatsApp format "6281234567890".
 */
export function sanitizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) {
    return digits;
  }
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function isValidWhatsAppNumber(sanitized: string): boolean {
  // Indonesian mobile numbers normalized to 628... typically 10 to 15 digits total
  return /^62[1-9]\d{8,13}$/.test(sanitized);
}

export function formatWhatsAppDisplay(sanitized: string): string {
  const clean = sanitizeWhatsAppNumber(sanitized);
  if (!clean) return '-';
  if (clean.startsWith('62')) {
    const rest = clean.slice(2);
    const groups = rest.match(/.{1,4}/g) ?? [rest];
    return `+62 ${groups.join('-')}`;
  }
  return clean;
}

export interface WhatsAppDraftContext {
  profile: TeacherProfile;
  student: Student;
  ews?: StudentEwsResult;
  monthIndex0: number;
  year: number;
}

export function buildWhatsAppDraftMessage({
  profile,
  student,
  ews,
  monthIndex0,
  year,
}: WhatsAppDraftContext): string {
  const bulanNama = BULAN_INDONESIA[monthIndex0] ?? '';
  const periode = `${bulanNama} ${year}`;

  let detailKetidakhadiran = '';
  if (ews && ews.alphaDatesInMonth.length > 0) {
    const tanggalList = ews.alphaDatesInMonth.map(formatTanggalPendek).join(', ');
    if (ews.consecutiveAlpha >= 2) {
      detailKetidakhadiran = `ananda tercatat tidak hadir tanpa keterangan (Alpha) sebanyak ${ews.monthlyAlpha} kali pada bulan ${periode}, termasuk ${ews.consecutiveAlpha} hari efektif berturut-turut (${tanggalList}).`;
    } else {
      detailKetidakhadiran = `ananda tercatat tidak hadir tanpa keterangan (Alpha) sebanyak ${ews.monthlyAlpha} kali pada bulan ${periode} (tanggal: ${tanggalList}).`;
    }
  } else {
    detailKetidakhadiran = `kami ingin mengonfirmasi kabar kehadiran ananda di ${profile.namaKelas} pada bulan ${periode}.`;
  }

  return [
    `Assalamu'alaikum / Selamat pagi Bapak/Ibu Orang Tua/Wali dari ananda *${student.nama_lengkap}*,`,
    '',
    `Perkenalkan, saya ${profile.namaWaliKelas}, Wali Kelas ${profile.namaKelas} di ${profile.namaSekolah}. Melalui pesan ini kami menginformasikan bahwa ${detailKetidakhadiran}`,
    '',
    'Mohon kiranya Bapak/Ibu berkenan menyampaikan kabar atau keterangan mengenai kondisi ananda agar kami dapat menindaklanjuti dengan baik di sekolah.',
    '',
    'Terima kasih atas perhatian dan kerja samanya.',
    '',
    'Hormat kami,',
    `${profile.namaWaliKelas}`,
    `Wali Kelas ${profile.namaKelas} · ${profile.namaSekolah}`,
  ].join('\n');
}

export function buildWhatsAppDraftUrl(ctx: WhatsAppDraftContext): string {
  const phone = sanitizeWhatsAppNumber(ctx.student.kontak_ortu);
  const text = buildWhatsAppDraftMessage(ctx);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
