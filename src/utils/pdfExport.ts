import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AttendanceRecord,
  Student,
  StudentEwsResult,
  TeacherProfile,
} from '../types/walihadir';
import { BULAN_INDONESIA, formatTanggalLengkap, formatTanggalPendek, getTodayISO } from './dates';
import { getStudentAbsencesForMonth, type MonthlyClassStats } from './ews';

export interface MonthlyPdfParams {
  profile: TeacherProfile;
  students: Student[];
  records: AttendanceRecord[];
  ewsMap: Map<string, StudentEwsResult>;
  stats: MonthlyClassStats;
  year: number;
  monthIndex0: number;
}

export function exportMonthlyReportPDF({
  profile,
  students,
  records,
  ewsMap,
  stats,
  year,
  monthIndex0,
}: MonthlyPdfParams): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const bulanNama = BULAN_INDONESIA[monthIndex0] ?? '';

  // Kop Sekolah (Dynamic)
  doc.setTextColor(17, 29, 28); // Obsidian Ink #111D1C
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(profile.namaSekolah.toUpperCase(), pageWidth / 2, 18, { align: 'center' });

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('REKAPITULASI PRESENSI BULANAN SISWA', pageWidth / 2, 24, { align: 'center' });

  doc.setDrawColor(17, 29, 28);
  doc.setLineWidth(0.6);
  doc.line(14, 28, pageWidth - 14, 28);
  doc.setDrawColor(224, 90, 71);
  doc.setLineWidth(0.3);
  doc.line(14, 29.4, pageWidth - 14, 29.4);

  // Info metadata block
  doc.setFontSize(9.5);
  doc.setTextColor(17, 29, 28);
  doc.text(`Kelas / Rombel`, 14, 36);
  doc.text(`: ${profile.namaKelas}`, 48, 36);
  doc.text(`Periode`, 14, 41);
  doc.text(`: ${bulanNama} ${year}`, 48, 41);

  doc.text(`Hari Efektif Terlaksana`, 115, 36);
  doc.text(`: ${stats.effectiveDaysRecorded} hari`, 158, 36);
  doc.text(`Rata-rata Kehadiran`, 115, 41);
  doc.text(`: ${stats.averageAttendancePercent}%`, 158, 41);

  // Table rows
  const bodyRows = students.map((student) => {
    const res = ewsMap.get(student.id_siswa);
    const h = res?.monthlyHadir ?? 0;
    const s = res?.monthlySakit ?? 0;
    const i = res?.monthlyIzin ?? 0;
    const a = res?.monthlyAlpha ?? 0;
    const total = h + s + i + a;
    const pct = total > 0 ? `${Math.round((h / total) * 100)}%` : '-';

    const absences = getStudentAbsencesForMonth(records, student.id_siswa, year, monthIndex0);
    const notesText = absences
      .slice(0, 6)
      .map((rec) => {
        const tgl = formatTanggalPendek(rec.tanggal).replace(` ${year}`, '');
        return `${tgl} (${rec.status}${rec.catatan ? `: ${rec.catatan}` : ''})`;
      })
      .join('; ');

    const statusFlag = res?.isFlagged ? '[Perlu Perhatian] ' : '';

    return [
      String(student.no_absen),
      student.nama_lengkap,
      String(h),
      String(s),
      String(i),
      String(a),
      pct,
      `${statusFlag}${notesText || '-'}`,
    ];
  });

  autoTable(doc, {
    startY: 47,
    head: [['No', 'Nama Siswa', 'H', 'S', 'I', 'A', '%', 'Catatan Ketidakhadiran']],
    body: bodyRows,
    foot: [
      [
        '',
        `Total (${students.length} Siswa)`,
        String(stats.totalHadir),
        String(stats.totalSakit),
        String(stats.totalIzin),
        String(stats.totalAlpha),
        `${stats.averageAttendancePercent}%`,
        stats.flaggedStudentsCount > 0
          ? `${stats.flaggedStudentsCount} siswa berstatus Perlu Perhatian (EWS)`
          : 'Tidak ada siswa berstatus Perlu Perhatian',
      ],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: [17, 29, 28],
      lineColor: [220, 226, 224],
      lineWidth: 0.2,
      cellPadding: 2.2,
    },
    headStyles: {
      fillColor: [17, 29, 28],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    footStyles: {
      fillColor: [245, 247, 246],
      textColor: [17, 29, 28],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 42 },
      2: { cellWidth: 10, halign: 'center' },
      3: { cellWidth: 10, halign: 'center' },
      4: { cellWidth: 10, halign: 'center' },
      5: { cellWidth: 10, halign: 'center' },
      6: { cellWidth: 14, halign: 'center' },
      7: { cellWidth: 'auto' },
    },
  });

  // Signature block
  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 120;
  const pageHeight = doc.internal.pageSize.getHeight();
  let sigY = finalY + 14;
  if (sigY + 34 > pageHeight) {
    doc.addPage();
    sigY = 24;
  }

  const sigX = pageWidth - 76;
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(52, 76, 75);
  doc.text(`Dicetak pada ${formatTanggalLengkap(getTodayISO())}`, sigX, sigY);
  doc.text(`Wali Kelas ${profile.namaKelas},`, sigX, sigY + 5);

  doc.setFont('helvetica', 'bold');
  doc.text(profile.namaWaliKelas, sigX, sigY + 25);
  if (profile.nip.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`NIP. ${profile.nip.trim()}`, sigX, sigY + 30);
  }

  const safeKelas = profile.namaKelas.replace(/[^a-zA-Z0-9]+/g, '_');
  const filename = `Rekap_Presensi_${safeKelas}_${bulanNama}_${year}.pdf`;
  doc.save(filename);
  return filename;
}
