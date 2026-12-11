import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileDown,
  MessageCircle,
} from 'lucide-react';
import type {
  AttendanceRecord,
  JadwalRow,
  Student,
  TeacherProfile,
} from '../types/walihadir';
import { BULAN_INDONESIA, formatTanggalPendek } from '../utils/dates';
import { evaluateMonthlyEws, getMonthlyClassStats } from '../utils/ews';
import { exportMonthlyReportPDF } from '../utils/pdfExport';
import {
  buildWhatsAppDraftMessage,
  buildWhatsAppDraftUrl,
} from '../utils/wa';

interface LaporanScreenProps {
  profile: TeacherProfile;
  students: Student[];
  records: AttendanceRecord[];
  jadwal: JadwalRow[];
  initialYear: number;
  initialMonthIndex0: number;
}

export const LaporanScreen: React.FC<LaporanScreenProps> = ({
  profile,
  students,
  records,
  jadwal,
  initialYear,
  initialMonthIndex0,
}) => {
  const [selectedMonth, setSelectedMonth] = useState(initialMonthIndex0);
  const [selectedYear, setSelectedYear] = useState(initialYear);
  const [pdfMessage, setPdfMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const availableYears = useMemo(() => {
    const years = new Set<number>([initialYear - 1, initialYear, initialYear + 1]);
    for (const r of records) {
      const y = Number(r.tanggal.slice(0, 4));
      if (y > 2000) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [records, initialYear]);

  const ewsMap = useMemo(
    () => evaluateMonthlyEws(students, records, jadwal, selectedYear, selectedMonth),
    [students, records, jadwal, selectedYear, selectedMonth]
  );

  const stats = useMemo(
    () =>
      getMonthlyClassStats(
        students,
        records,
        jadwal,
        selectedYear,
        selectedMonth,
        ewsMap
      ),
    [students, records, jadwal, selectedYear, selectedMonth, ewsMap]
  );

  const flaggedStudents = useMemo(
    () =>
      students
        .filter((s) => ewsMap.get(s.id_siswa)?.isFlagged)
        .map((s) => ({ student: s, ews: ewsMap.get(s.id_siswa)! })),
    [students, ewsMap]
  );

  const chartData = useMemo(() => {
    const items = [
      { key: 'H', label: 'Hadir', value: stats.totalHadir, color: '#4A907E' },
      { key: 'S', label: 'Sakit', value: stats.totalSakit, color: '#D99B26' },
      { key: 'I', label: 'Izin', value: stats.totalIzin, color: '#5A6978' },
      { key: 'A', label: 'Alpha', value: stats.totalAlpha, color: '#E05A47' },
    ];
    const maxVal = Math.max(1, ...items.map((i) => i.value));
    return items.map((item) => ({
      ...item,
      heightPct: Math.round((item.value / maxVal) * 100),
    }));
  }, [stats]);

  const handleExportPdf = () => {
    const filename = exportMonthlyReportPDF({
      profile,
      students,
      records,
      ewsMap,
      stats,
      year: selectedYear,
      monthIndex0: selectedMonth,
    });
    setPdfMessage(`PDF berhasil diunduh: ${filename}`);
    setTimeout(() => setPdfMessage(null), 4000);
  };

  const handleCopyMessage = async (student: Student) => {
    const msg = buildWhatsAppDraftMessage({
      profile,
      student,
      ews: ewsMap.get(student.id_siswa),
      monthIndex0: selectedMonth,
      year: selectedYear,
    });
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedId(student.id_siswa);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="pb-[100px] flex-1">
      {/* Variation 1 Rounded Obsidian Header */}
      <header className="bg-[#111D1C] text-white px-6 pt-6 pb-6 rounded-b-[28px]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#E05A47] font-bold truncate">
              {profile.namaKelas} · {profile.namaSekolah}
            </p>
            <h1 className="text-xl font-extrabold tracking-[-0.02em] text-white mt-0.5">
              Laporan Bulanan
            </h1>
          </div>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={students.length === 0}
            className="h-11 px-4 rounded-[14px] bg-[#E05A47] text-white text-xs font-bold flex items-center gap-1.5 hover:opacity-90 disabled:opacity-45 transition-opacity whitespace-nowrap shrink-0"
          >
            <FileDown className="w-4 h-4" aria-hidden="true" />
            <span>Ekspor PDF</span>
          </button>
        </div>

        {/* Period Filter (Month & Year) */}
        <div className="mt-4 grid grid-cols-5 gap-2">
          <label className="col-span-3">
            <span className="sr-only">Pilih Bulan</span>
            <select
              aria-label="Bulan laporan"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-[14px] bg-white text-[#111D1C] text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#E05A47]"
            >
              {BULAN_INDONESIA.map((bulan, idx) => (
                <option key={bulan} value={idx}>
                  {bulan}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-2">
            <span className="sr-only">Pilih Tahun</span>
            <select
              aria-label="Tahun laporan"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-[14px] bg-white text-[#111D1C] text-sm font-bold font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E05A47]"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <main className="px-6 pt-5 space-y-4">
        {pdfMessage && (
          <div
            role="status"
            data-testid="pdf-export-notice"
            className="p-3.5 rounded-[16px] bg-[#4A907E]/12 border border-[#4A907E]/30 text-xs font-semibold text-[#2A6052] flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{pdfMessage}</span>
          </div>
        )}

        {/* KPI Row */}
        <section aria-label="Ringkasan statistik bulanan" className="grid grid-cols-2 gap-3">
          <div className="rounded-[20px] bg-white border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] p-4">
            <p className="font-mono text-[10px] font-bold uppercase text-[#111D1C]/50">
              Rata-rata Hadir
            </p>
            <p
              data-testid="monthly-avg-attendance"
              className="mt-1.5 text-2xl font-extrabold font-mono text-[#111D1C] tabular-nums"
            >
              {stats.totalRecords > 0 ? `${stats.averageAttendancePercent}%` : '—'}
            </p>
            <p className="mt-1 text-[11px] text-[#111D1C]/55 tabular-nums">
              {stats.totalHadir} dari {stats.totalRecords} catatan
            </p>
          </div>
          <div className="rounded-[20px] bg-[#F5F7F6] border border-[#111D1C]/10 p-4">
            <p className="font-mono text-[10px] font-bold uppercase text-[#111D1C]/55">
              Hari Efektif
            </p>
            <p
              data-testid="monthly-effective-days"
              className="mt-1.5 text-2xl font-extrabold font-mono text-[#111D1C] tabular-nums"
            >
              {stats.effectiveDaysRecorded}
              <span className="text-xs font-sans font-bold ml-1 text-[#111D1C]/65">hari</span>
            </p>
            <p className="mt-1 text-[11px] text-[#111D1C]/55">
              {BULAN_INDONESIA[selectedMonth]} {selectedYear}
            </p>
          </div>
        </section>

        {/* Clean SVG Bar Chart for H / S / I / A */}
        <section
          aria-labelledby="grafik-kehadiran-heading"
          className="rounded-[20px] bg-white border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="grafik-kehadiran-heading"
              className="text-[0.95rem] font-bold text-[#111D1C]"
            >
              Distribusi Kehadiran
            </h2>
            <span className="font-mono text-[11px] text-[#111D1C]/50 uppercase">
              Total H/S/I/A
            </span>
          </div>

          {stats.totalRecords === 0 ? (
            <p className="mt-4 py-6 text-center text-xs text-[#111D1C]/55">
              Belum ada catatan presensi pada bulan {BULAN_INDONESIA[selectedMonth]} {selectedYear}.
            </p>
          ) : (
            <div className="mt-5">
              <svg
                viewBox="0 0 320 156"
                className="w-full h-40 overflow-visible"
                role="img"
                aria-label={`Grafik batang kehadiran bulan ${BULAN_INDONESIA[selectedMonth]} ${selectedYear}: Hadir ${stats.totalHadir}, Sakit ${stats.totalSakit}, Izin ${stats.totalIzin}, Alpha ${stats.totalAlpha}`}
              >
                <line
                  x1="12"
                  y1="124"
                  x2="308"
                  y2="124"
                  stroke="#111D1C"
                  strokeOpacity="0.12"
                  strokeWidth="1"
                />
                {chartData.map((bar, idx) => {
                  const slotWidth = 74;
                  const barWidth = 42;
                  const x = 14 + idx * slotWidth + (slotWidth - barWidth) / 2;
                  const maxBarH = 92;
                  const barH =
                    bar.value > 0 ? Math.max(8, Math.round((bar.heightPct / 100) * maxBarH)) : 3;
                  const y = 124 - barH;

                  return (
                    <g key={bar.key}>
                      <text
                        x={x + barWidth / 2}
                        y={y - 7}
                        textAnchor="middle"
                        fill="#111D1C"
                        fontSize="12"
                        fontWeight="700"
                        fontFamily="Space Mono, monospace"
                      >
                        {bar.value}
                      </text>
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={barH}
                        rx="8"
                        fill={bar.color}
                      />
                      <text
                        x={x + barWidth / 2}
                        y="144"
                        textAnchor="middle"
                        fill="#111D1C"
                        fontSize="11"
                        fontWeight="700"
                      >
                        {bar.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>

        {/* EWS Detection Section & 1-Click WhatsApp Delegation */}
        <section
          aria-labelledby="ews-section-heading"
          className="rounded-[20px] bg-white border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2
                id="ews-section-heading"
                className="text-[0.95rem] font-bold text-[#111D1C]"
              >
                Deteksi Dini (EWS)
              </h2>
              <p className="mt-0.5 text-xs text-[#111D1C]/60">
                Menandai Alpha ≥ 2 hari efektif berturut-turut atau ≥ 3 kali sebulan.
              </p>
            </div>
            <span
              data-testid="laporan-ews-count"
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold tabular-nums shrink-0 ${
                flaggedStudents.length > 0
                  ? 'bg-[#E05A47] text-white'
                  : 'bg-[#4A907E]/15 text-[#2A6052]'
              }`}
            >
              {flaggedStudents.length} siswa
            </span>
          </div>

          {flaggedStudents.length === 0 ? (
            <div className="mt-4 p-4 rounded-[14px] bg-[#4A907E]/10 text-xs text-[#2A6052] font-medium leading-relaxed">
              Tidak ada siswa yang memenuhi ambang peringatan EWS pada {BULAN_INDONESIA[selectedMonth]} {selectedYear}.
            </div>
          ) : (
            <ul className="mt-4 space-y-3" data-testid="laporan-ews-list">
              {flaggedStudents.map(({ student, ews }) => {
                const waUrl = buildWhatsAppDraftUrl({
                  profile,
                  student,
                  ews,
                  monthIndex0: selectedMonth,
                  year: selectedYear,
                });

                return (
                  <li
                    key={student.id_siswa}
                    className="p-4 rounded-[16px] bg-[#E05A47]/10 border border-[#E05A47]/25"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111D1C]">
                        <span className="font-mono text-xs text-[#9C2E1F] mr-1.5">
                          {String(student.no_absen).padStart(2, '0')}
                        </span>
                        {student.nama_lengkap}
                      </p>
                      <div className="mt-1 space-y-0.5">
                        {ews.reasons.map((r) => (
                          <p
                            key={r}
                            className="text-xs font-bold text-[#9C2E1F] flex items-center gap-1"
                          >
                            <AlertTriangle className="w-3.5 h-3.5 text-[#E05A47] shrink-0" aria-hidden="true" />
                            <span>{r}</span>
                          </p>
                        ))}
                      </div>
                      {ews.alphaDatesInMonth.length > 0 && (
                        <p className="mt-1.5 font-mono text-[11px] text-[#111D1C]/65">
                          Alpha: {ews.alphaDatesInMonth.map(formatTanggalPendek).join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 h-11 rounded-[12px] bg-[#111D1C] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Kirim Draf WA Orang Tua</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(student)}
                        aria-label={`Salin draf WA untuk ${student.nama_lengkap}`}
                        className="h-11 px-3.5 rounded-[12px] bg-white border border-[#111D1C]/15 text-[#111D1C] text-xs font-bold flex items-center gap-1 hover:bg-[#F5F7F6]"
                      >
                        {copiedId === student.id_siswa ? (
                          <Check className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Copy className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Compact Student Monthly Table */}
        {students.length > 0 && (
          <section
            aria-labelledby="rekap-tabel-heading"
            className="rounded-[20px] bg-white border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#111D1C]/10 flex items-center justify-between">
              <h2 id="rekap-tabel-heading" className="text-sm font-bold text-[#111D1C]">
                Rekap Per Siswa
              </h2>
              <span className="font-mono text-[11px] text-[#111D1C]/50 uppercase tabular-nums">
                {students.length} siswa
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F7F6] font-mono text-[11px] font-bold text-[#111D1C]/65">
                    <th className="py-2.5 pl-4 pr-2">Nama</th>
                    <th className="py-2.5 px-2 text-center">H</th>
                    <th className="py-2.5 px-2 text-center">S</th>
                    <th className="py-2.5 px-2 text-center">I</th>
                    <th className="py-2.5 pl-2 pr-4 text-center">A</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#111D1C]/8 text-xs">
                  {students.map((s) => {
                    const res = ewsMap.get(s.id_siswa);
                    return (
                      <tr
                        key={s.id_siswa}
                        className={res?.isFlagged ? 'bg-[#E05A47]/8' : ''}
                      >
                        <td className="py-2.5 pl-4 pr-2 font-semibold text-[#111D1C]">
                          <span className="font-mono text-[11px] text-[#111D1C]/45 tabular-nums mr-1.5">
                            {String(s.no_absen).padStart(2, '0')}
                          </span>
                          {s.nama_lengkap}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono tabular-nums font-bold text-[#2A6052]">
                          {res?.monthlyHadir ?? 0}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#8F600B]">
                          {res?.monthlySakit ?? 0}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#3E4B59]">
                          {res?.monthlyIzin ?? 0}
                        </td>
                        <td
                          className={`py-2.5 pl-2 pr-4 text-center font-mono tabular-nums font-bold ${
                            (res?.monthlyAlpha ?? 0) > 0
                              ? 'text-[#9C2E1F]'
                              : 'text-[#111D1C]/45'
                          }`}
                        >
                          {res?.monthlyAlpha ?? 0}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
