import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Copy,
  Edit3,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AttendanceRecord,
  Student,
  StudentEwsResult,
  TeacherProfile,
} from '../types/walihadir';
import { BULAN_INDONESIA, formatTanggalLengkap } from '../utils/dates';
import { getStudentAbsencesForMonth } from '../utils/ews';
import {
  buildWhatsAppDraftMessage,
  buildWhatsAppDraftUrl,
  formatWhatsAppDisplay,
  isValidWhatsAppNumber,
  sanitizeWhatsAppNumber,
} from '../utils/wa';

export type StudentFilter = 'semua' | 'ews';

interface SiswaScreenProps {
  profile: TeacherProfile;
  students: Student[];
  records: AttendanceRecord[];
  ewsMap: Map<string, StudentEwsResult>;
  currentYear: number;
  currentMonthIndex0: number;
  filter: StudentFilter;
  onChangeFilter: (f: StudentFilter) => void;
  openAddOnMount?: boolean;
  onConsumeOpenAdd?: () => void;
  onAddStudent: (data: {
    no_absen: number;
    nama_lengkap: string;
    kontak_ortu: string;
  }) => void;
  onUpdateStudent: (
    idSiswa: string,
    data: { no_absen: number; nama_lengkap: string; kontak_ortu: string }
  ) => void;
  onDeleteStudent: (idSiswa: string) => void;
  onLoadDummyStudents: () => void;
}

const STATUS_BADGE_MAP: Record<
  'S' | 'I' | 'A',
  { label: string; className: string }
> = {
  S: { label: 'Sakit', className: 'bg-[#D99B26]/15 text-[#8F600B]' },
  I: { label: 'Izin', className: 'bg-[#5A6978]/15 text-[#3E4B59]' },
  A: { label: 'Alpha', className: 'bg-[#E05A47] text-white' },
};

export const SiswaScreen: React.FC<SiswaScreenProps> = ({
  profile,
  students,
  records,
  ewsMap,
  currentYear,
  currentMonthIndex0,
  filter,
  onChangeFilter,
  openAddOnMount,
  onConsumeOpenAdd,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onLoadDummyStudents,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [formModalOpen, setFormModalOpen] = useState(Boolean(openAddOnMount));
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const nextAbsenNumber = useMemo(() => {
    if (students.length === 0) return 1;
    return Math.max(...students.map((s) => s.no_absen)) + 1;
  }, [students]);

  const [noAbsen, setNoAbsen] = useState(String(nextAbsenNumber));
  const [namaLengkap, setNamaLengkap] = useState('');
  const [kontakInput, setKontakInput] = useState('');
  const [formErrors, setFormErrors] = useState<{
    noAbsen?: string;
    namaLengkap?: string;
    kontak?: string;
  }>({});

  React.useEffect(() => {
    if (openAddOnMount) {
      setEditingStudent(null);
      setNoAbsen(String(nextAbsenNumber));
      setNamaLengkap('');
      setKontakInput('');
      setFormErrors({});
      setFormModalOpen(true);
      onConsumeOpenAdd?.();
    }
  }, [openAddOnMount, nextAbsenNumber, onConsumeOpenAdd]);

  const openAddModal = () => {
    setEditingStudent(null);
    setNoAbsen(String(nextAbsenNumber));
    setNamaLengkap('');
    setKontakInput('');
    setFormErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setNoAbsen(String(student.no_absen));
    setNamaLengkap(student.nama_lengkap);
    setKontakInput(student.kontak_ortu);
    setFormErrors({});
    setFormModalOpen(true);
  };

  const sanitizedPreview = sanitizeWhatsAppNumber(kontakInput);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof formErrors = {};
    const parsedNo = Number(noAbsen);
    if (!Number.isInteger(parsedNo) || parsedNo < 1) {
      errs.noAbsen = 'Nomor absen harus berupa angka positif.';
    }
    if (!namaLengkap.trim()) {
      errs.namaLengkap = 'Nama lengkap siswa wajib diisi.';
    }
    if (!sanitizedPreview || !isValidWhatsAppNumber(sanitizedPreview)) {
      errs.kontak = 'Masukkan nomor WA aktif (contoh: 0812-3456-7890).';
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    if (editingStudent) {
      onUpdateStudent(editingStudent.id_siswa, {
        no_absen: parsedNo,
        nama_lengkap: namaLengkap.trim(),
        kontak_ortu: sanitizedPreview,
      });
    } else {
      onAddStudent({
        no_absen: parsedNo,
        nama_lengkap: namaLengkap.trim(),
        kontak_ortu: sanitizedPreview,
      });
    }
    setFormModalOpen(false);
  };

  const ewsCount = useMemo(
    () => students.filter((s) => ewsMap.get(s.id_siswa)?.isFlagged).length,
    [students, ewsMap]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (filter === 'ews' && !ewsMap.get(s.id_siswa)?.isFlagged) {
        return false;
      }
      if (!q) return true;
      return (
        s.nama_lengkap.toLowerCase().includes(q) ||
        String(s.no_absen).includes(q) ||
        s.kontak_ortu.includes(q)
      );
    });
  }, [students, filter, searchQuery, ewsMap]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id_siswa === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const handleCopyWaDraft = async (student: Student) => {
    const msg = buildWhatsAppDraftMessage({
      profile,
      student,
      ews: ewsMap.get(student.id_siswa),
      monthIndex0: currentMonthIndex0,
      year: currentYear,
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
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#E05A47] font-bold">
              {profile.namaKelas} · {students.length} Siswa
            </p>
            <h1 className="text-xl font-extrabold tracking-[-0.02em] text-white mt-0.5">
              Daftar Siswa
            </h1>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="h-11 px-4 rounded-[14px] bg-[#E05A47] text-white text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Siswa</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="mt-4 relative">
          <Search
            className="w-4 h-4 text-[#111D1C]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Cari siswa"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama atau nomor absen..."
            className="w-full h-11 pl-10 pr-4 rounded-[14px] bg-white text-sm text-[#111D1C] placeholder:text-[#111D1C]/40 focus:outline-none focus:ring-2 focus:ring-[#E05A47]"
          />
        </div>
      </header>

      <main className="px-6 pt-5">
        {/* Segmented Filter Control (Semua | Perlu Perhatian) */}
        <div
          role="tablist"
          aria-label="Filter daftar siswa"
          className="grid grid-cols-2 gap-1 p-1 rounded-[14px] bg-[#F5F7F6] border border-[#111D1C]/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'semua'}
            onClick={() => onChangeFilter('semua')}
            className={`h-10 rounded-[10px] text-xs font-bold transition-all whitespace-nowrap ${
              filter === 'semua'
                ? 'bg-[#111D1C] text-white shadow-xs'
                : 'text-[#111D1C]/60 hover:text-[#111D1C]'
            }`}
          >
            Semua ({students.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'ews'}
            onClick={() => onChangeFilter('ews')}
            className={`h-10 rounded-[10px] text-xs font-bold transition-all whitespace-nowrap ${
              filter === 'ews'
                ? 'bg-[#E05A47] text-white shadow-xs'
                : 'text-[#111D1C]/60 hover:text-[#111D1C]'
            }`}
          >
            Perlu Perhatian ({ewsCount})
          </button>
        </div>

        {/* Student List or Empty State */}
        {students.length === 0 ? (
          <div className="mt-4 p-6 rounded-[20px] bg-white border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] text-center">
            <p className="text-sm font-bold text-[#111D1C]">Belum ada data siswa</p>
            <p className="mt-1 text-xs text-[#111D1C]/60 leading-relaxed">
              Mulai tambahkan siswa satu per satu atau muat 10 siswa contoh untuk langsung mencoba fitur aplikasi.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={openAddModal}
                className="w-full h-[50px] rounded-[14px] bg-[#E05A47] text-white text-sm font-bold"
              >
                Tambah Siswa Manual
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
        ) : filteredStudents.length === 0 ? (
          <div className="mt-4 p-6 rounded-[20px] bg-white border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] text-center">
            <p className="text-sm font-bold text-[#111D1C]">
              {filter === 'ews'
                ? 'Tidak ada siswa berstatus Perlu Perhatian'
                : 'Siswa tidak ditemukan'}
            </p>
            <p className="mt-1 text-xs text-[#111D1C]/60">
              {filter === 'ews'
                ? `Seluruh kehadiran bulan ${BULAN_INDONESIA[currentMonthIndex0]} berada dalam batas aman.`
                : 'Coba kata kunci pencarian lain.'}
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-[20px] bg-white border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] px-4 py-1">
            <ul
              className="divide-y divide-[#111D1C]/10"
              data-testid="siswa-list"
            >
              {filteredStudents.map((student) => {
                const ews = ewsMap.get(student.id_siswa);
                const isFlagged = Boolean(ews?.isFlagged);

                return (
                  <li key={student.id_siswa}>
                    <button
                      type="button"
                      onClick={() => setSelectedStudentId(student.id_siswa)}
                      className="w-full py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#F5F7F6] transition-colors rounded-xl px-1"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-[11px] font-bold text-[#111D1C]/45 tabular-nums w-6 shrink-0">
                            {String(student.no_absen).padStart(2, '0')}
                          </span>
                          <span className="text-sm font-bold text-[#111D1C] truncate">
                            {student.nama_lengkap}
                          </span>
                        </div>
                        <div className="mt-1 pl-8 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-[#111D1C]/55 tabular-nums">
                          <span>{formatWhatsAppDisplay(student.kontak_ortu)}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            H:{ews?.monthlyHadir ?? 0} S:{ews?.monthlySakit ?? 0} I:{ews?.monthlyIzin ?? 0} A:{ews?.monthlyAlpha ?? 0}
                          </span>
                        </div>
                        {isFlagged && ews && (
                          <p className="mt-1 pl-8 text-[11px] font-bold text-[#9C2E1F] flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-[#E05A47] shrink-0" aria-hidden="true" />
                            <span>Perlu Perhatian · {ews.reasons[0]}</span>
                          </p>
                        )}
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#111D1C]/35 shrink-0" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </main>

      {/* Student Detail Modal / Sheet */}
      {selectedStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-siswa-title"
          className="fixed inset-0 z-50 bg-[#111D1C]/55 backdrop-blur-xs flex items-end sm:items-center justify-center"
        >
          <div className="w-full max-w-[480px] max-h-[90dvh] bg-white rounded-t-[28px] sm:rounded-[24px] flex flex-col overflow-hidden">
            <div className="px-6 pt-5 pb-4 border-b border-[#111D1C]/10 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-bold text-[#E05A47] uppercase tabular-nums">
                  Absen {String(selectedStudent.no_absen).padStart(2, '0')} · {profile.namaKelas}
                </p>
                <h2
                  id="detail-siswa-title"
                  className="mt-0.5 text-lg font-extrabold tracking-[-0.02em] text-[#111D1C] truncate"
                >
                  {selectedStudent.nama_lengkap}
                </h2>
                <p className="mt-0.5 font-mono text-[11px] text-[#111D1C]/60 tabular-nums">
                  WA: {formatWhatsAppDisplay(selectedStudent.kontak_ortu)} ({selectedStudent.kontak_ortu})
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup detail siswa"
                onClick={() => setSelectedStudentId(null)}
                className="min-w-[44px] min-h-[44px] rounded-[14px] hover:bg-[#F5F7F6] flex items-center justify-center text-[#111D1C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {(() => {
                const ews = ewsMap.get(selectedStudent.id_siswa);
                const absences = getStudentAbsencesForMonth(
                  records,
                  selectedStudent.id_siswa,
                  currentYear,
                  currentMonthIndex0
                );
                const waUrl = buildWhatsAppDraftUrl({
                  profile,
                  student: selectedStudent,
                  ews,
                  monthIndex0: currentMonthIndex0,
                  year: currentYear,
                });

                return (
                  <>
                    {ews?.isFlagged && (
                      <div className="p-4 rounded-[16px] bg-[#E05A47]/12 border border-[#E05A47]/30">
                        <p className="text-xs font-bold text-[#9C2E1F]">
                          Status EWS: Perlu Perhatian
                        </p>
                        <ul className="mt-1 space-y-0.5 text-xs text-[#111D1C]/80">
                          {ews.reasons.map((reason) => (
                            <li key={reason}>· {reason}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Current month H/S/I/A summary */}
                    <div>
                      <h3 className="font-mono text-[11px] font-bold uppercase text-[#111D1C]/50 mb-2.5">
                        Ringkasan {BULAN_INDONESIA[currentMonthIndex0]} {currentYear}
                      </h3>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="rounded-[14px] py-3 bg-[#4A907E]/12 text-[#2A6052]">
                          <div className="text-lg font-extrabold font-mono tabular-nums">
                            {ews?.monthlyHadir ?? 0}
                          </div>
                          <div className="text-[10px] font-bold uppercase mt-0.5">Hadir</div>
                        </div>
                        <div className="rounded-[14px] py-3 bg-[#D99B26]/12 text-[#8F600B]">
                          <div className="text-lg font-extrabold font-mono tabular-nums">
                            {ews?.monthlySakit ?? 0}
                          </div>
                          <div className="text-[10px] font-bold uppercase mt-0.5">Sakit</div>
                        </div>
                        <div className="rounded-[14px] py-3 bg-[#5A6978]/12 text-[#3E4B59]">
                          <div className="text-lg font-extrabold font-mono tabular-nums">
                            {ews?.monthlyIzin ?? 0}
                          </div>
                          <div className="text-[10px] font-bold uppercase mt-0.5">Izin</div>
                        </div>
                        <div className="rounded-[14px] py-3 bg-[#E05A47]/12 text-[#9C2E1F]">
                          <div className="text-lg font-extrabold font-mono tabular-nums">
                            {ews?.monthlyAlpha ?? 0}
                          </div>
                          <div className="text-[10px] font-bold uppercase mt-0.5">Alpha</div>
                        </div>
                      </div>
                    </div>

                    {/* Absence History */}
                    <div>
                      <h3 className="font-mono text-[11px] font-bold uppercase text-[#111D1C]/50 mb-2">
                        Riwayat Ketidakhadiran Bulan Ini
                      </h3>
                      {absences.length === 0 ? (
                        <p className="text-xs text-[#111D1C]/60 py-3 border-y border-[#111D1C]/10">
                          Tidak ada catatan ketidakhadiran (S/I/A) pada bulan ini.
                        </p>
                      ) : (
                        <ul className="divide-y divide-[#111D1C]/10 border-y border-[#111D1C]/10">
                          {absences.map((rec) => {
                            const meta =
                              STATUS_BADGE_MAP[rec.status as 'S' | 'I' | 'A'];
                            return (
                              <li
                                key={rec.id_presensi}
                                className="py-2.5 flex items-start justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#111D1C]">
                                    {formatTanggalLengkap(rec.tanggal)}
                                  </p>
                                  <p className="mt-0.5 text-xs text-[#111D1C]/65">
                                    {rec.catatan || 'Tanpa catatan tambahan'}
                                  </p>
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold uppercase shrink-0 ${meta.className}`}
                                >
                                  {meta.label}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    {/* Quick WhatsApp Draft Actions */}
                    <div className="flex items-center gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 h-[50px] rounded-[14px] bg-[#E05A47] text-white text-sm font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Kirim Draf WA</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyWaDraft(selectedStudent)}
                        aria-label="Salin draf pesan WhatsApp"
                        className="h-[50px] px-4 rounded-[14px] border border-[#111D1C]/15 text-[#111D1C] text-xs font-bold flex items-center gap-1.5 hover:bg-[#F5F7F6]"
                      >
                        {copiedId === selectedStudent.id_siswa ? (
                          <>
                            <Check className="w-4 h-4" aria-hidden="true" />
                            <span>Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" aria-hidden="true" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Edit & Delete Student Controls */}
                    <div className="pt-2 border-t border-[#111D1C]/10 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const target = selectedStudent;
                          setSelectedStudentId(null);
                          openEditModal(target);
                        }}
                        className="flex-1 h-11 rounded-[12px] border border-[#111D1C]/15 text-[#111D1C] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#F5F7F6]"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit Data Siswa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const target = selectedStudent;
                          setSelectedStudentId(null);
                          setDeleteTarget(target);
                        }}
                        className="h-11 px-4 rounded-[12px] bg-[#E05A47]/12 text-[#9C2E1F] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#E05A47]/20"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Student Modal */}
      {formModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="form-siswa-title"
          className="fixed inset-0 z-50 bg-[#111D1C]/55 backdrop-blur-xs flex items-end sm:items-center justify-center"
        >
          <div className="w-full max-w-[480px] bg-white rounded-t-[28px] sm:rounded-[24px] p-6">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#111D1C]/10">
              <h2 id="form-siswa-title" className="text-base font-extrabold text-[#111D1C]">
                {editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h2>
              <button
                type="button"
                aria-label="Tutup form siswa"
                onClick={() => setFormModalOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-[14px] hover:bg-[#F5F7F6] flex items-center justify-center text-[#111D1C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} noValidate className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="input-no-absen"
                  className="block text-xs font-bold text-[#111D1C] mb-1.5"
                >
                  Nomor Absen <span className="text-[#E05A47]">*</span>
                </label>
                <input
                  id="input-no-absen"
                  type="number"
                  min={1}
                  value={noAbsen}
                  onChange={(e) => {
                    setNoAbsen(e.target.value);
                    if (formErrors.noAbsen) setFormErrors((p) => ({ ...p, noAbsen: undefined }));
                  }}
                  className="w-full h-11 px-3.5 rounded-[14px] border border-[#111D1C]/15 text-sm font-mono text-[#111D1C] tabular-nums focus:outline-none focus:border-[#111D1C]"
                />
                {formErrors.noAbsen && (
                  <p role="alert" className="mt-1 text-xs font-semibold text-[#9C2E1F]">
                    {formErrors.noAbsen}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="input-nama-siswa"
                  className="block text-xs font-bold text-[#111D1C] mb-1.5"
                >
                  Nama Lengkap Siswa <span className="text-[#E05A47]">*</span>
                </label>
                <input
                  id="input-nama-siswa"
                  type="text"
                  value={namaLengkap}
                  onChange={(e) => {
                    setNamaLengkap(e.target.value);
                    if (formErrors.namaLengkap)
                      setFormErrors((p) => ({ ...p, namaLengkap: undefined }));
                  }}
                  placeholder="Nama lengkap sesuai absen"
                  className="w-full h-11 px-3.5 rounded-[14px] border border-[#111D1C]/15 text-sm text-[#111D1C] focus:outline-none focus:border-[#111D1C]"
                />
                {formErrors.namaLengkap && (
                  <p role="alert" className="mt-1 text-xs font-semibold text-[#9C2E1F]">
                    {formErrors.namaLengkap}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="input-wa-ortu"
                  className="block text-xs font-bold text-[#111D1C] mb-1.5"
                >
                  Nomor WhatsApp Orang Tua <span className="text-[#E05A47]">*</span>
                </label>
                <input
                  id="input-wa-ortu"
                  type="tel"
                  value={kontakInput}
                  onChange={(e) => {
                    setKontakInput(e.target.value);
                    if (formErrors.kontak) setFormErrors((p) => ({ ...p, kontak: undefined }));
                  }}
                  placeholder="0812-3456-7890 atau +62 812..."
                  className="w-full h-11 px-3.5 rounded-[14px] border border-[#111D1C]/15 text-sm font-mono text-[#111D1C] tabular-nums focus:outline-none focus:border-[#111D1C]"
                />
                {kontakInput.trim() && (
                  <p
                    data-testid="wa-sanitizer-preview"
                    className="mt-1.5 font-mono text-[11px] text-[#111D1C]/65 tabular-nums"
                  >
                    Tersimpan otomatis:{' '}
                    <strong className="text-[#111D1C]">{sanitizedPreview || '-'}</strong>
                  </p>
                )}
                {formErrors.kontak && (
                  <p role="alert" className="mt-1 text-xs font-semibold text-[#9C2E1F]">
                    {formErrors.kontak}
                  </p>
                )}
              </div>

              <div className="pt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="flex-1 h-12 rounded-[14px] border border-[#111D1C]/15 text-[#111D1C] text-sm font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 h-12 rounded-[14px] bg-[#E05A47] text-white text-sm font-bold hover:opacity-90"
                >
                  {editingStudent ? 'Simpan Perubahan' : 'Simpan Siswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hapus-siswa-title"
          className="fixed inset-0 z-50 bg-[#111D1C]/55 backdrop-blur-xs flex items-center justify-center p-5"
        >
          <div className="w-full max-w-[400px] bg-white rounded-[24px] p-6">
            <h2 id="hapus-siswa-title" className="text-base font-extrabold text-[#111D1C]">
              Hapus Data Siswa?
            </h2>
            <p className="mt-2 text-xs text-[#111D1C]/70 leading-relaxed">
              Anda yakin ingin menghapus <strong>{deleteTarget.nama_lengkap}</strong> (No. Absen {deleteTarget.no_absen}) beserta riwayat presensinya dari perangkat ini?
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 h-11 rounded-[14px] border border-[#111D1C]/15 text-[#111D1C] text-sm font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteStudent(deleteTarget.id_siswa);
                  setDeleteTarget(null);
                }}
                className="flex-1 h-11 rounded-[14px] bg-[#E05A47] text-white text-sm font-bold hover:opacity-90"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
