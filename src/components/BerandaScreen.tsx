import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Settings,
  UserPlus,
} from 'lucide-react';
import type {
  AttendanceRecord,
  JadwalRow,
  Student,
  StudentEwsResult,
  TeacherProfile,
} from '../types/walihadir';
import { formatTanggalLengkap } from '../utils/dates';
import { getDailySummary } from '../utils/ews';
import { getDayBadgeInfo, getScheduleForDate } from '../utils/schedule';

interface BerandaScreenProps {
  profile: TeacherProfile;
  students: Student[];
  records: AttendanceRecord[];
  jadwal: JadwalRow[];
  todayISO: string;
  ewsMap: Map<string, StudentEwsResult>;
  onOpenSettings: () => void;
  onStartPresensi: (dateISO: string) => void;
  onOpenEwsStudents: () => void;
  onOpenAddStudent: () => void;
  onLoadDummyStudents: () => void;
}

export const BerandaScreen: React.FC<BerandaScreenProps> = ({
  profile,
  students,
  records,
  jadwal,
  todayISO,
  ewsMap,
  onOpenSettings,
  onStartPresensi,
  onOpenEwsStudents,
  onOpenAddStudent,
  onLoadDummyStudents,
}) => {
  const dayBadge = getDayBadgeInfo(jadwal, todayISO);
  const todaySchedule = getScheduleForDate(jadwal, todayISO);
  const summary = getDailySummary(students, records, todayISO);

  const flaggedStudents = students.filter((s) => ewsMap.get(s.id_siswa)?.isFlagged);

  return (
    <div className="flex-1 flex flex-col">
      {/* Variation 1 Rounded Obsidian Header */}
      <header className="bg-[#111D1C] text-white px-6 pt-7 pb-6 rounded-b-[28px]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] tracking-[0.1em] uppercase text-[#E05A47] font-bold truncate">
              {profile.namaSekolah}
            </p>
            <h1 className="mt-1 text-[1.85rem] font-extrabold tracking-[-0.03em] leading-tight text-white truncate">
              {profile.namaKelas}
            </h1>
            <p className="mt-1.5 text-xs text-white/70 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0 text-white/80" aria-hidden="true" />
              <span className="truncate">{formatTanggalLengkap(todayISO)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Pengaturan"
            className="w-11 h-11 rounded-[14px] bg-white/8 hover:bg-white/15 active:bg-white/20 flex items-center justify-center text-white transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E05A47]"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {/* Automatic Schedule Badge from Tabel_Jadwal_Induk */}
        <div className="mt-4">
          <div
            data-testid="schedule-day-badge"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold font-mono ${
              dayBadge.isEffective
                ? 'bg-[#E05A47]/20 text-[#FF8B7D]'
                : 'bg-white/10 text-white/80'
            }`}
          >
            <span>
              [{dayBadge.isEffective ? 'HARI EFEKTIF' : 'HARI LIBUR'}] {dayBadge.primaryActivity}
            </span>
          </div>
        </div>
      </header>

      <main className="px-6 pt-6 pb-[100px] flex-1 space-y-4">
        {/* Conditional EWS Banner (Only appears when flagged students exist) */}
        {flaggedStudents.length > 0 && (
          <button
            type="button"
            data-testid="ews-banner"
            onClick={onOpenEwsStudents}
            className="w-full text-left p-4 rounded-[20px] bg-[#E05A47]/12 border border-[#E05A47]/30 hover:bg-[#E05A47]/18 active:scale-[0.995] transition-all flex items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-[#E05A47]"
          >
            <div className="flex items-start gap-3 min-w-0">
              <span className="mt-0.5 w-9 h-9 rounded-xl bg-[#E05A47] text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#9C2E1F]">
                  {flaggedStudents.length} Siswa Perlu Perhatian
                </p>
                <p className="mt-0.5 text-xs text-[#111D1C]/75 leading-relaxed">
                  Terdeteksi rawan absen (EWS) bulan ini. Ketuk untuk tinjau &amp; hubungi orang tua.
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#9C2E1F] shrink-0" aria-hidden="true" />
          </button>
        )}

        {/* Daily Attendance Summary Card */}
        <section
          aria-labelledby="ringkasan-harian-heading"
          className="rounded-[20px] bg-white border border-[#111D1C]/10 p-5 shadow-[0_4px_20px_rgba(17,29,28,0.03)]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="ringkasan-harian-heading"
              className="text-[0.95rem] font-bold text-[#111D1C]"
            >
              Ringkasan Hari Ini
            </h2>
            <span className="font-mono text-[11px] text-[#111D1C]/50 uppercase tabular-nums">
              {students.length} siswa terdaftar
            </span>
          </div>

          {students.length === 0 ? (
            <div className="mt-4 pt-4 border-t border-[#111D1C]/10">
              <p className="text-[0.9rem] font-bold text-[#111D1C]">
                Daftar siswa masih kosong
              </p>
              <p className="mt-1 text-xs text-[#111D1C]/60 leading-relaxed">
                Tambahkan siswa secara manual atau muat 10 contoh siswa untuk langsung mencoba presensi kilat 1-ketuk.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={onOpenAddStudent}
                  className="w-full h-[52px] rounded-[14px] bg-[#E05A47] text-white font-bold text-[0.95rem] flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Tambah Siswa Manual</span>
                </button>
                <button
                  type="button"
                  onClick={onLoadDummyStudents}
                  className="w-full h-11 rounded-[14px] bg-[#F5F7F6] border border-[#111D1C]/10 text-[#111D1C] font-bold text-xs hover:bg-[#E8ECEB] transition-colors"
                >
                  Muat Contoh 10 Siswa Dummy
                </button>
              </div>
            </div>
          ) : !summary.hasRecords ? (
            <div className="mt-4 pt-4 border-t border-[#111D1C]/10">
              <div>
                <p
                  data-testid="belum-presensi-label"
                  className="text-[0.9rem] font-bold text-[#111D1C]"
                >
                  Belum Presensi Hari Ini
                </p>
                <p className="mt-0.5 text-xs text-[#111D1C]/60">
                  {dayBadge.isEffective
                    ? 'Seluruh siswa otomatis diset Hadir (H) agar rekam lebih cepat.'
                    : 'Hari ini tercatat libur, namun presensi tetap dapat direkam bila perlu.'}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                <StatBox label="Hadir" value={0} bg="bg-[#4A907E]/12" text="text-[#2A6052]" />
                <StatBox label="Sakit" value={0} bg="bg-[#D99B26]/12" text="text-[#8F600B]" />
                <StatBox label="Izin" value={0} bg="bg-[#5A6978]/12" text="text-[#3E4B59]" />
                <StatBox label="Alpha" value={0} bg="bg-[#E05A47]/12" text="text-[#9C2E1F]" />
              </div>

              <button
                type="button"
                onClick={() => onStartPresensi(todayISO)}
                className="mt-5 w-full h-[52px] rounded-[14px] bg-[#E05A47] text-white font-bold text-[0.95rem] flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all"
              >
                <span>Mulai Presensi Hari Ini</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="mt-4 pt-4 border-t border-[#111D1C]/10">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#2A6052]">
                  <CheckCircle2 className="w-4 h-4 text-[#4A907E]" aria-hidden="true" />
                  Presensi hari ini tersimpan
                </span>
                <span className="font-mono font-bold text-[#111D1C] tabular-nums">
                  {summary.attendanceRate}% HADIR
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center" data-testid="daily-summary-grid">
                <StatBox
                  label="Hadir"
                  value={summary.hadir}
                  bg="bg-[#4A907E]/15"
                  text="text-[#2A6052]"
                />
                <StatBox
                  label="Sakit"
                  value={summary.sakit}
                  bg="bg-[#D99B26]/15"
                  text="text-[#8F600B]"
                />
                <StatBox
                  label="Izin"
                  value={summary.izin}
                  bg="bg-[#5A6978]/15"
                  text="text-[#3E4B59]"
                />
                <StatBox
                  label="Alpha"
                  value={summary.alpha}
                  bg={summary.alpha > 0 ? 'bg-[#E05A47]' : 'bg-[#E05A47]/12'}
                  text={summary.alpha > 0 ? 'text-white' : 'text-[#9C2E1F]'}
                />
              </div>

              <button
                type="button"
                onClick={() => onStartPresensi(todayISO)}
                className="mt-5 w-full h-12 rounded-[14px] border border-[#111D1C]/15 bg-white text-[#111D1C] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#F5F7F6] transition-colors"
              >
                <span>Perbarui Presensi Hari Ini</span>
              </button>
            </div>
          )}
        </section>

        {/* Today's Schedule from Tabel_Jadwal_Induk */}
        <section
          aria-labelledby="jadwal-hari-ini-heading"
          className="rounded-[20px] bg-white border border-[#111D1C]/10 p-5 shadow-[0_4px_20px_rgba(17,29,28,0.03)]"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2
              id="jadwal-hari-ini-heading"
              className="text-[0.95rem] font-bold text-[#111D1C]"
            >
              Jadwal Hari Ini
            </h2>
            <span className="font-mono text-[11px] text-[#111D1C]/50 uppercase">
              {dayBadge.isEffective ? `${todaySchedule.length} sesi` : 'Libur'}
            </span>
          </div>

          {!dayBadge.isEffective ? (
            <p className="text-xs text-[#111D1C]/65 leading-relaxed">
              Tidak ada kegiatan belajar terjadwal hari ini ({dayBadge.primaryActivity}). Ubah mode 5/6 hari sekolah kapan saja di Pengaturan.
            </p>
          ) : (
            <ul className="divide-y divide-[#111D1C]/10">
              {todaySchedule.map((item) => {
                const isPresensi = item.wajib_presensi === 'Ya';
                return (
                  <li
                    key={item.id_jadwal}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[0.85rem] font-semibold leading-snug text-[#111D1C]">
                        {item.nama_kegiatan}
                      </p>
                      <p className="mt-0.5 text-[0.7rem] text-[#111D1C]/50">
                        {item.jenis_kegiatan}
                        {item.pengampu !== '-' ? ` · ${item.pengampu}` : ''}
                        {isPresensi ? ' · Wajib Presensi' : ''}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#111D1C]/70 tabular-nums whitespace-nowrap flex items-center gap-1 pt-0.5">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {item.waktu_mulai}–{item.waktu_selesai}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Quiet Monospace Teacher Footer Info */}
        <p className="font-mono text-center text-[11px] text-[#111D1C]/40 pt-2">
          Wali Kelas: {profile.namaWaliKelas}
          {profile.nip ? ` · NIP ${profile.nip}` : ''}
        </p>
      </main>
    </div>
  );
};

interface StatBoxProps {
  label: string;
  value: number;
  bg: string;
  text: string;
}

const StatBox: React.FC<StatBoxProps> = ({ label, value, bg, text }) => (
  <div className={`rounded-[14px] py-3 px-2 ${bg} ${text}`}>
    <div className="text-[1.25rem] font-extrabold font-mono tabular-nums leading-none">
      {value}
    </div>
    <div className="mt-1 text-[10px] font-bold uppercase leading-none">{label}</div>
  </div>
);
