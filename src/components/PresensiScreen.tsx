import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  UserPlus,
} from 'lucide-react';
import type {
  AttendanceRecord,
  AttendanceStatus,
  JadwalRow,
  Student,
} from '../types/walihadir';
import { addDaysISO, formatTanggalLengkap, getTodayISO } from '../utils/dates';
import {
  getAlphaOnPreviousEffectiveDay,
  type AttendanceDraftItem,
} from '../utils/ews';
import { getDayBadgeInfo } from '../utils/schedule';

interface PresensiScreenProps {
  students: Student[];
  records: AttendanceRecord[];
  jadwal: JadwalRow[];
  selectedDate: string;
  onChangeDate: (iso: string) => void;
  onSavePresensi: (tanggal: string, entries: AttendanceDraftItem[]) => void;
  onOpenAddStudent: () => void;
  onLoadDummyStudents: () => void;
}

const STATUS_BUTTONS: Array<{
  code: AttendanceStatus;
  label: string;
  activeClass: string;
}> = [
  {
    code: 'H',
    label: 'Hadir',
    activeClass: 'bg-[#4A907E] text-white border-[#4A907E] font-bold',
  },
  {
    code: 'S',
    label: 'Sakit',
    activeClass: 'bg-[#D99B26] text-[#111D1C] border-[#D99B26] font-bold',
  },
  {
    code: 'I',
    label: 'Izin',
    activeClass: 'bg-[#5A6978] text-white border-[#5A6978] font-bold',
  },
  {
    code: 'A',
    label: 'Alpha',
    activeClass: 'bg-[#E05A47] text-white border-[#E05A47] font-bold',
  },
];

export const PresensiScreen: React.FC<PresensiScreenProps> = ({
  students,
  records,
  jadwal,
  selectedDate,
  onChangeDate,
  onSavePresensi,
  onOpenAddStudent,
  onLoadDummyStudents,
}) => {
  const [draft, setDraft] = useState<
    Record<string, { status: AttendanceStatus; catatan: string }>
  >({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const existingMapForDate = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of records) {
      if (r.tanggal === selectedDate) {
        map.set(r.id_siswa, r);
      }
    }
    return map;
  }, [records, selectedDate]);

  const hasSavedForDate = existingMapForDate.size > 0;

  // Rebuild draft whenever date or student list changes: Default Hadir (H) when unrecorded
  useEffect(() => {
    const next: Record<string, { status: AttendanceStatus; catatan: string }> = {};
    for (const s of students) {
      const existing = existingMapForDate.get(s.id_siswa);
      next[s.id_siswa] = {
        status: existing ? existing.status : 'H',
        catatan: existing ? existing.catatan : '',
      };
    }
    setDraft(next);
  }, [selectedDate, students, existingMapForDate]);

  // Clear saved confirmation banner only when switching dates
  useEffect(() => {
    setSavedNotice(null);
  }, [selectedDate]);

  const dayBadge = useMemo(
    () => getDayBadgeInfo(jadwal, selectedDate),
    [jadwal, selectedDate]
  );

  const prevAlpha = useMemo(
    () => getAlphaOnPreviousEffectiveDay(records, jadwal, selectedDate),
    [records, jadwal, selectedDate]
  );

  const liveCounts = useMemo(() => {
    let H = 0;
    let S = 0;
    let I = 0;
    let A = 0;
    for (const s of students) {
      const st = draft[s.id_siswa]?.status ?? 'H';
      if (st === 'H') H++;
      else if (st === 'S') S++;
      else if (st === 'I') I++;
      else if (st === 'A') A++;
    }
    return { H, S, I, A };
  }, [students, draft]);

  const setStudentStatus = (idSiswa: string, status: AttendanceStatus) => {
    setSavedNotice(null);
    setDraft((prev) => ({
      ...prev,
      [idSiswa]: {
        status,
        catatan: status === 'H' ? '' : prev[idSiswa]?.catatan ?? '',
      },
    }));
  };

  const setStudentNote = (idSiswa: string, catatan: string) => {
    setSavedNotice(null);
    setDraft((prev) => ({
      ...prev,
      [idSiswa]: {
        status: prev[idSiswa]?.status ?? 'H',
        catatan,
      },
    }));
  };

  const handleSave = () => {
    const entries: AttendanceDraftItem[] = students.map((s) => ({
      id_siswa: s.id_siswa,
      status: draft[s.id_siswa]?.status ?? 'H',
      catatan: draft[s.id_siswa]?.catatan ?? '',
    }));
    onSavePresensi(selectedDate, entries);
    setSavedNotice(
      `Presensi ${formatTanggalLengkap(selectedDate)} tersimpan (H:${liveCounts.H} · S:${liveCounts.S} · I:${liveCounts.I} · A:${liveCounts.A}).`
    );
  };

  const todayISO = getTodayISO();

  return (
    <div className="pb-40 flex-1">
      {/* Variation 1 Rounded Obsidian Header */}
      <header className="bg-[#111D1C] text-white px-6 pt-6 pb-6 rounded-b-[28px]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#E05A47] font-bold">
              Presensi 1-Ketuk
            </p>
            <h1 className="text-xl font-extrabold tracking-[-0.02em] text-white mt-0.5">
              Presensi Kilat
            </h1>
            <p className="text-xs text-white/65 mt-0.5">
              Default Hadir · Ketuk S / I / A jika tidak hadir
            </p>
          </div>
          {selectedDate !== todayISO && (
            <button
              type="button"
              onClick={() => onChangeDate(todayISO)}
              className="px-3.5 h-10 rounded-[12px] bg-[#E05A47] text-white text-xs font-bold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Hari Ini
            </button>
          )}
        </div>

        {/* Date Picker Strip */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeDate(addDaysISO(selectedDate, -1))}
            aria-label="Tanggal sebelumnya"
            className="min-w-[44px] min-h-[44px] rounded-[14px] bg-white/8 hover:bg-white/15 text-white flex items-center justify-center transition-colors shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <label className="flex-1 relative">
            <span className="sr-only">Pilih tanggal presensi</span>
            <input
              type="date"
              aria-label="Tanggal presensi"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) onChangeDate(e.target.value);
              }}
              className="w-full h-11 px-3.5 rounded-[14px] bg-white text-[#111D1C] text-sm font-bold font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E05A47]"
            />
          </label>

          <button
            type="button"
            onClick={() => onChangeDate(addDaysISO(selectedDate, 1))}
            aria-label="Tanggal berikutnya"
            className="min-w-[44px] min-h-[44px] rounded-[14px] bg-white/8 hover:bg-white/15 text-white flex items-center justify-center transition-colors shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 text-xs">
          <span className="text-white/85 font-medium truncate">
            {formatTanggalLengkap(selectedDate)}
          </span>
          <span
            data-testid="presensi-day-status"
            className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold whitespace-nowrap shrink-0 ${
              dayBadge.isEffective
                ? 'bg-[#E05A47]/20 text-[#FF8B7D]'
                : 'bg-white/12 text-white/80'
            }`}
          >
            {dayBadge.isEffective ? '[HARI EFEKTIF]' : '[HARI LIBUR]'}
          </span>
        </div>
      </header>

      <main className="px-6 pt-5">
        {!dayBadge.isEffective && (
          <div className="mb-4 p-3.5 rounded-[16px] bg-[#F5F7F6] border border-[#111D1C]/10 text-xs text-[#111D1C]/80 leading-relaxed">
            Tanggal ini ditandai <strong>Hari Libur</strong> pada Jadwal Induk ({dayBadge.primaryActivity}). Anda tetap dapat menyimpan presensi jika ada kegiatan khusus.
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            data-testid="presensi-saved-notice"
            className="mb-4 p-3.5 rounded-[16px] bg-[#4A907E]/12 border border-[#4A907E]/30 text-xs font-semibold text-[#2A6052] flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </div>
        )}

        {students.length === 0 ? (
          <div className="mt-2 p-6 rounded-[20px] bg-white border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] text-center">
            <p className="text-sm font-bold text-[#111D1C]">
              Belum ada siswa untuk dipresensi
            </p>
            <p className="mt-1 text-xs text-[#111D1C]/60">
              Tambahkan siswa terlebih dahulu atau muat 10 siswa contoh.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onOpenAddStudent}
                className="w-full h-[50px] rounded-[14px] bg-[#E05A47] text-white text-sm font-bold flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Tambah Siswa</span>
              </button>
              <button
                type="button"
                onClick={onLoadDummyStudents}
                className="w-full h-11 rounded-[14px] bg-[#F5F7F6] border border-[#111D1C]/10 text-[#111D1C] text-xs font-bold"
              >
                Muat Contoh 10 Siswa Dummy
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-[20px] bg-white border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] px-4 pt-3 pb-1">
            {/* Status header summary strip */}
            <div className="flex items-center justify-between text-[11px] text-[#111D1C]/55 pb-3 border-b border-[#111D1C]/10">
              <span className="font-medium">
                {hasSavedForDate ? 'Mode Revisi (Tersimpan)' : 'Belum tersimpan · Default Hadir'}
              </span>
              <span className="font-mono font-bold text-[#111D1C] tabular-nums">
                H:{liveCounts.H} S:{liveCounts.S} I:{liveCounts.I} A:{liveCounts.A}
              </span>
            </div>

            {/* 1-Tap Student Rows */}
            <ul className="divide-y divide-[#111D1C]/10" data-testid="presensi-student-list">
              {students.map((student) => {
                const entry = draft[student.id_siswa] ?? { status: 'H' as AttendanceStatus, catatan: '' };
                const wasAlphaPrev = prevAlpha.studentIds.has(student.id_siswa);
                const showNoteInput = entry.status !== 'H';

                return (
                  <li key={student.id_siswa} className="py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#111D1C]/45 tabular-nums w-6 shrink-0">
                            {String(student.no_absen).padStart(2, '0')}
                          </span>
                          <span className="text-sm font-bold text-[#111D1C] truncate">
                            {student.nama_lengkap}
                          </span>
                        </div>
                        {wasAlphaPrev && (
                          <p
                            data-testid={`prev-alpha-${student.id_siswa}`}
                            className="mt-1 pl-8 text-[11px] font-bold text-[#9C2E1F] flex items-center gap-1"
                          >
                            <AlertCircle className="w-3.5 h-3.5 text-[#E05A47] shrink-0" aria-hidden="true" />
                            <span>Alpha hari efektif lalu</span>
                          </p>
                        )}
                      </div>

                      {/* 4 Tactile 1-Tap Chips (H / S / I / A) */}
                      <div
                        className="flex items-center gap-1 shrink-0"
                        role="group"
                        aria-label={`Status kehadiran ${student.nama_lengkap}`}
                      >
                        {STATUS_BUTTONS.map(({ code, label, activeClass }) => {
                          const isSelected = entry.status === code;
                          return (
                            <button
                              key={code}
                              type="button"
                              aria-label={`${label} untuk ${student.nama_lengkap}`}
                              aria-pressed={isSelected}
                              onClick={() => setStudentStatus(student.id_siswa, code)}
                              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-[12px] border font-mono text-xs transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#111D1C] ${
                                isSelected
                                  ? activeClass
                                  : 'bg-[#F5F7F6] border-[#111D1C]/12 text-[#111D1C]/65 hover:bg-[#E8ECEB] font-semibold'
                              }`}
                            >
                              {code}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Auto-expanding Inline Note for S / I / A */}
                    {showNoteInput && (
                      <div className="mt-2.5 pl-8">
                        <label className="sr-only" htmlFor={`note-${student.id_siswa}`}>
                          Catatan ketidakhadiran {student.nama_lengkap}
                        </label>
                        <input
                          id={`note-${student.id_siswa}`}
                          type="text"
                          value={entry.catatan}
                          onChange={(e) => setStudentNote(student.id_siswa, e.target.value)}
                          placeholder={
                            entry.status === 'S'
                              ? 'Catatan sakit (misal: demam, ada surat dokter)...'
                              : entry.status === 'I'
                                ? 'Catatan izin (misal: acara keluarga)...'
                                : 'Catatan alpha (misal: belum ada konfirmasi ortu)...'
                          }
                          className="w-full h-10 px-3 rounded-[10px] bg-[#F5F7F6] border border-[#111D1C]/12 text-xs text-[#111D1C] placeholder:text-[#111D1C]/40 focus:outline-none focus:border-[#111D1C] focus:bg-white"
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </main>

      {/* Sticky Save CTA positioned cleanly above BottomNav */}
      {students.length > 0 && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-30 px-6 py-2.5 bg-white/95 backdrop-blur-md border-t border-[#111D1C]/10">
          <button
            type="button"
            onClick={handleSave}
            className="w-full h-12 rounded-[14px] bg-[#E05A47] text-white font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>
              {hasSavedForDate ? 'Perbarui Presensi' : 'Simpan Presensi'} (H:{liveCounts.H} · S:{liveCounts.S} · I:{liveCounts.I} · A:{liveCounts.A})
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
