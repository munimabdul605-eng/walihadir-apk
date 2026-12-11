import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { getDefaultSeedJadwal } from '../data/seedJadwal';
import type {
  AttendanceRecord,
  BackupPayload,
  JadwalRow,
  Student,
  TeacherProfile,
} from '../types/walihadir';
import { getTodayISO } from '../utils/dates';
import {
  applySchoolDaysMode,
  getScheduleForKodeHari,
  isSixDaySchoolMode,
} from '../utils/schedule';
import { createBackupPayload, validateBackupPayload } from '../utils/storage';

interface PengaturanScreenProps {
  profile: TeacherProfile;
  students: Student[];
  records: AttendanceRecord[];
  jadwal: JadwalRow[];
  onBack: () => void;
  onSaveProfile: (profile: TeacherProfile) => void;
  onUpdateJadwal: (jadwal: JadwalRow[]) => void;
  onRestoreBackup: (payload: BackupPayload) => void;
  onLoadDummyStudents: () => void;
  onResetAllData: () => void;
}

const HARI_TABS = [
  { kode: 1, label: 'Sen' },
  { kode: 2, label: 'Sel' },
  { kode: 3, label: 'Rab' },
  { kode: 4, label: 'Kam' },
  { kode: 5, label: 'Jum' },
  { kode: 6, label: 'Sab' },
  { kode: 7, label: 'Min' },
];

export const PengaturanScreen: React.FC<PengaturanScreenProps> = ({
  profile,
  students,
  records,
  jadwal,
  onBack,
  onSaveProfile,
  onUpdateJadwal,
  onRestoreBackup,
  onLoadDummyStudents,
  onResetAllData,
}) => {
  const [namaSekolah, setNamaSekolah] = useState(profile.namaSekolah);
  const [namaKelas, setNamaKelas] = useState(profile.namaKelas);
  const [namaWaliKelas, setNamaWaliKelas] = useState(profile.namaWaliKelas);
  const [nip, setNip] = useState(profile.nip);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [selectedKodeHari, setSelectedKodeHari] = useState(1);
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [editKegiatan, setEditKegiatan] = useState('');
  const [editWaktuMulai, setEditWaktuMulai] = useState('');
  const [editWaktuSelesai, setEditWaktuSelesai] = useState('');

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sixDayMode = isSixDaySchoolMode(jadwal);
  const dayRows = getScheduleForKodeHari(jadwal, selectedKodeHari);
  const isSelectedDayEffective = dayRows.some((r) => r.hari_efektif === 'Ya');

  const notify = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 3500);
  };

  const handleSaveProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaSekolah.trim() || !namaKelas.trim() || !namaWaliKelas.trim()) {
      setProfileError('Nama sekolah, nama kelas, dan nama wali kelas wajib diisi.');
      return;
    }
    setProfileError(null);
    onSaveProfile({
      namaSekolah: namaSekolah.trim(),
      namaKelas: namaKelas.trim(),
      namaWaliKelas: namaWaliKelas.trim(),
      nip: nip.trim(),
      updatedAt: new Date().toISOString(),
    });
    notify('Profil kelas berhasil diperbarui dan disinkronkan.');
  };

  const handleToggleSchoolDays = (useSixDays: boolean) => {
    const updated = applySchoolDaysMode(jadwal, useSixDays);
    onUpdateJadwal(updated);
    notify(
      useSixDays
        ? 'Mode 6 Hari Sekolah (Senin–Sabtu) aktif. Sabtu ditandai Hari Efektif.'
        : 'Mode 5 Hari Sekolah (Senin–Jumat) aktif. Sabtu ditandai Hari Libur.'
    );
  };

  const handleToggleSelectedDayEffective = () => {
    const nextVal = isSelectedDayEffective ? 'Tidak' : 'Ya';
    const updated = jadwal.map((row) =>
      row.kode_hari === selectedKodeHari
        ? { ...row, hari_efektif: nextVal as 'Ya' | 'Tidak' }
        : row
    );
    onUpdateJadwal(updated);
    notify(`Status hari efektif diperbarui ke "${nextVal}".`);
  };

  const startEditRow = (row: JadwalRow) => {
    setEditingRowId(row.id_jadwal);
    setEditKegiatan(row.nama_kegiatan);
    setEditWaktuMulai(row.waktu_mulai);
    setEditWaktuSelesai(row.waktu_selesai);
  };

  const saveEditRow = (idJadwal: number) => {
    if (!editKegiatan.trim()) return;
    const updated = jadwal.map((row) =>
      row.id_jadwal === idJadwal
        ? {
            ...row,
            nama_kegiatan: editKegiatan.trim(),
            waktu_mulai: editWaktuMulai.trim() || row.waktu_mulai,
            waktu_selesai: editWaktuSelesai.trim() || row.waktu_selesai,
          }
        : row
    );
    onUpdateJadwal(updated);
    setEditingRowId(null);
    notify('Jadwal kegiatan diperbarui.');
  };

  const handleExportBackup = () => {
    const payload = createBackupPayload({
      profil: profile,
      siswa: students,
      presensi: records,
      jadwal,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `walihadir-backup-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('File backup (.json) berhasil diunduh.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = validateBackupPayload(parsed);
        if (!res.valid || !res.payload) {
          setProfileError(res.error || 'File backup tidak valid.');
          return;
        }
        setProfileError(null);
        onRestoreBackup(res.payload);
        if (res.payload.profil) {
          setNamaSekolah(res.payload.profil.namaSekolah);
          setNamaKelas(res.payload.profil.namaKelas);
          setNamaWaliKelas(res.payload.profil.namaWaliKelas);
          setNip(res.payload.profil.nip);
        }
        notify(
          `Backup dipulihkan: ${res.payload.siswa.length} siswa & ${res.payload.presensi.length} catatan presensi.`
        );
      } catch {
        setProfileError('Gagal membaca file JSON. Pastikan memilih file backup WaliHadir.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-dvh bg-white pb-12">
      <header className="sticky top-0 z-30 bg-[#111D1C] text-white px-5 h-16 flex items-center gap-3 rounded-b-[22px]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali ke Beranda"
          className="min-w-[44px] min-h-[44px] -ml-1 rounded-[14px] hover:bg-white/10 flex items-center justify-center text-white"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-extrabold tracking-[-0.01em] text-white truncate">
          Pengaturan &amp; Jadwal Induk
        </h1>
      </header>

      <main className="px-6 pt-5 space-y-5">
        {statusBanner && (
          <div
            role="status"
            data-testid="settings-status-banner"
            className="p-3.5 rounded-[16px] bg-[#4A907E]/12 border border-[#4A907E]/30 text-xs font-semibold text-[#2A6052] flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{statusBanner}</span>
          </div>
        )}

        {profileError && (
          <div
            role="alert"
            className="p-3.5 rounded-[16px] bg-[#E05A47]/12 border border-[#E05A47]/30 text-xs font-semibold text-[#9C2E1F]"
          >
            {profileError}
          </div>
        )}

        {/* Section 1: Dynamic Profile */}
        <section
          aria-labelledby="profil-dinamis-heading"
          className="rounded-[20px] border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] p-5"
        >
          <h2 id="profil-dinamis-heading" className="text-[0.95rem] font-bold text-[#111D1C]">
            Profil Kelas &amp; Wali Kelas
          </h2>
          <p className="mt-0.5 text-xs text-[#111D1C]/60">
            Otomatis tersinkronisasi ke Beranda, Kop PDF, dan Draf WhatsApp.
          </p>

          <form onSubmit={handleSaveProfileSubmit} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="edit-sekolah" className="block text-xs font-bold text-[#111D1C] mb-1">
                Nama Sekolah
              </label>
              <input
                id="edit-sekolah"
                type="text"
                value={namaSekolah}
                onChange={(e) => setNamaSekolah(e.target.value)}
                className="w-full h-11 px-3.5 rounded-[14px] border border-[#111D1C]/15 text-sm text-[#111D1C] focus:outline-none focus:border-[#111D1C]"
              />
            </div>

            <div>
              <label htmlFor="edit-kelas" className="block text-xs font-bold text-[#111D1C] mb-1">
                Nama Kelas / Rombel
              </label>
              <input
                id="edit-kelas"
                type="text"
                value={namaKelas}
                onChange={(e) => setNamaKelas(e.target.value)}
                className="w-full h-11 px-3.5 rounded-[14px] border border-[#111D1C]/15 text-sm text-[#111D1C] focus:outline-none focus:border-[#111D1C]"
              />
            </div>

            <div>
              <label htmlFor="edit-guru" className="block text-xs font-bold text-[#111D1C] mb-1">
                Nama Wali Kelas
              </label>
              <input
                id="edit-guru"
                type="text"
                value={namaWaliKelas}
                onChange={(e) => setNamaWaliKelas(e.target.value)}
                className="w-full h-11 px-3.5 rounded-[14px] border border-[#111D1C]/15 text-sm text-[#111D1C] focus:outline-none focus:border-[#111D1C]"
              />
            </div>

            <div>
              <label htmlFor="edit-nip" className="block text-xs font-bold text-[#111D1C] mb-1">
                NIP (Opsional)
              </label>
              <input
                id="edit-nip"
                type="text"
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="Kosongkan jika tidak perlu"
                className="w-full h-11 px-3.5 rounded-[14px] border border-[#111D1C]/15 text-sm font-mono text-[#111D1C] tabular-nums focus:outline-none focus:border-[#111D1C]"
              />
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-[14px] bg-[#E05A47] text-white text-sm font-bold hover:opacity-90 transition-opacity"
            >
              Simpan Profil
            </button>
          </form>
        </section>

        {/* Section 2: School Days Mode & Tabel_Jadwal_Induk */}
        <section
          aria-labelledby="jadwal-induk-heading"
          className="rounded-[20px] border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 id="jadwal-induk-heading" className="text-[0.95rem] font-bold text-[#111D1C]">
                Jadwal &amp; Hari Efektif
              </h2>
              <p className="mt-0.5 text-xs text-[#111D1C]/60">
                Mengatur perhitungan hari efektif EWS &amp; label otomatis Beranda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onUpdateJadwal(getDefaultSeedJadwal());
                notify('Jadwal Induk dikembalikan ke bawaan CSV.');
              }}
              aria-label="Reset jadwal ke default CSV"
              className="min-h-[36px] px-2.5 rounded-lg font-mono text-[11px] font-bold text-[#111D1C]/60 hover:bg-[#F5F7F6] flex items-center gap-1 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Default</span>
            </button>
          </div>

          {/* 5 Hari vs 6 Hari Toggle */}
          <div className="mt-4 grid grid-cols-2 gap-1.5 p-1 rounded-[14px] bg-[#F5F7F6] border border-[#111D1C]/10">
            <button
              type="button"
              aria-pressed={!sixDayMode}
              onClick={() => handleToggleSchoolDays(false)}
              className={`h-11 rounded-[10px] text-xs font-bold transition-colors duration-100 ${
                !sixDayMode
                  ? 'bg-[#111D1C] text-white shadow-xs'
                  : 'text-[#111D1C]/65 hover:text-[#111D1C]'
              }`}
            >
              5 Hari (Sen–Jum)
            </button>
            <button
              type="button"
              aria-pressed={sixDayMode}
              onClick={() => handleToggleSchoolDays(true)}
              className={`h-11 rounded-[10px] text-xs font-bold transition-colors duration-100 ${
                sixDayMode
                  ? 'bg-[#111D1C] text-white shadow-xs'
                  : 'text-[#111D1C]/65 hover:text-[#111D1C]'
              }`}
            >
              6 Hari (Sen–Sab)
            </button>
          </div>

          {/* Weekday Tabs */}
          <div className="mt-4 grid grid-cols-7 gap-1">
            {HARI_TABS.map((d) => {
              const active = selectedKodeHari === d.kode;
              const isEff = getScheduleForKodeHari(jadwal, d.kode).some(
                (r) => r.hari_efektif === 'Ya'
              );
              return (
                <button
                  key={d.kode}
                  type="button"
                  onClick={() => {
                    setSelectedKodeHari(d.kode);
                    setEditingRowId(null);
                  }}
                  className={`h-10 rounded-[10px] font-mono text-[11px] font-bold transition-colors duration-100 ${
                    active
                      ? 'bg-[#E05A47] text-white'
                      : isEff
                        ? 'bg-[#4A907E]/15 text-[#2A6052]'
                        : 'bg-[#F5F7F6] text-[#111D1C]/45'
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between py-2.5 border-b border-[#111D1C]/10">
            <span className="text-xs font-bold text-[#111D1C]">
              Status {dayRows[0]?.hari ?? ''}:{' '}
              <span className={isSelectedDayEffective ? 'text-[#2A6052]' : 'text-[#9C2E1F]'}>
                {isSelectedDayEffective ? 'Hari Efektif' : 'Hari Libur'}
              </span>
            </span>
            <button
              type="button"
              onClick={handleToggleSelectedDayEffective}
              className="px-3 h-8 rounded-lg bg-[#F5F7F6] border border-[#111D1C]/12 text-[#111D1C] text-[11px] font-bold hover:bg-[#E8ECEB]"
            >
              Ubah ke {isSelectedDayEffective ? 'Libur' : 'Efektif'}
            </button>
          </div>

          {/* Schedule Rows for Selected Day */}
          <ul className="mt-2 divide-y divide-[#111D1C]/10">
            {dayRows.map((row) => {
              const isEditing = editingRowId === row.id_jadwal;
              return (
                <li key={row.id_jadwal} className="py-2.5">
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        aria-label="Nama kegiatan"
                        value={editKegiatan}
                        onChange={(e) => setEditKegiatan(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-[#111D1C]/20 text-xs text-[#111D1C]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          aria-label="Waktu mulai"
                          value={editWaktuMulai}
                          onChange={(e) => setEditWaktuMulai(e.target.value)}
                          placeholder="07:00"
                          className="h-9 px-3 rounded-lg border border-[#111D1C]/20 font-mono text-xs tabular-nums"
                        />
                        <input
                          type="text"
                          aria-label="Waktu selesai"
                          value={editWaktuSelesai}
                          onChange={(e) => setEditWaktuSelesai(e.target.value)}
                          placeholder="07:45"
                          className="h-9 px-3 rounded-lg border border-[#111D1C]/20 font-mono text-xs tabular-nums"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveEditRow(row.id_jadwal)}
                          className="flex-1 h-9 rounded-lg bg-[#E05A47] text-white text-xs font-bold"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingRowId(null)}
                          className="h-9 px-3 rounded-lg border border-[#111D1C]/15 text-xs font-bold text-[#111D1C]"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111D1C] truncate">
                          {row.nama_kegiatan}
                        </p>
                        <p className="font-mono text-[10px] text-[#111D1C]/55 tabular-nums">
                          {row.waktu_mulai}–{row.waktu_selesai} · {row.jenis_kegiatan}
                          {row.wajib_presensi === 'Ya' ? ' · Wajib Presensi' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => startEditRow(row)}
                        className="px-2.5 h-8 rounded-lg border border-[#111D1C]/15 text-[11px] font-bold text-[#111D1C] hover:bg-[#F5F7F6] shrink-0"
                      >
                        Ubah
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* Section 3: Backup & Restore Lokal */}
        <section
          aria-labelledby="backup-lokal-heading"
          className="rounded-[20px] border border-[#111D1C]/10 shadow-[0_4px_20px_rgba(17,29,28,0.03)] p-5"
        >
          <h2 id="backup-lokal-heading" className="text-[0.95rem] font-bold text-[#111D1C]">
            Backup &amp; Restore Lokal
          </h2>
          <p className="mt-0.5 text-xs text-[#111D1C]/60 leading-relaxed">
            Seluruh data tersimpan offline di browser perangkat ini. Unduh cadangan berkala agar aman saat berganti perangkat.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="h-11 rounded-[12px] bg-[#111D1C] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-90"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Ekspor Backup (.json)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-11 rounded-[12px] bg-[#F5F7F6] border border-[#111D1C]/12 text-[#111D1C] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#E8ECEB]"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Impor Backup (.json)</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="sr-only"
              aria-label="Pilih file backup JSON"
            />
          </div>

          {students.length === 0 && (
            <button
              type="button"
              onClick={() => {
                onLoadDummyStudents();
                notify('10 siswa contoh berhasil dimuat.');
              }}
              className="mt-3 w-full h-11 rounded-[12px] border border-[#111D1C]/15 text-[#111D1C] text-xs font-bold hover:bg-[#F5F7F6]"
            >
              Muat Contoh 10 Siswa Dummy
            </button>
          )}

          <div className="mt-4 pt-4 border-t border-[#111D1C]/10">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="w-full h-11 rounded-[12px] bg-[#E05A47]/12 text-[#9C2E1F] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#E05A47]/20 transition-colors"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Hapus Semua Data Lokal</span>
            </button>
          </div>
        </section>
      </main>

      {/* Reset All Data Confirmation Modal */}
      {confirmResetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-all-title"
          className="fixed inset-0 z-50 bg-[#111D1C]/55 backdrop-blur-xs flex items-center justify-center p-5"
        >
          <div className="w-full max-w-[400px] bg-white rounded-[24px] p-6">
            <h2 id="reset-all-title" className="text-base font-extrabold text-[#111D1C]">
              Reset Semua Data?
            </h2>
            <p className="mt-2 text-xs text-[#111D1C]/70 leading-relaxed">
              Profil, daftar siswa, riwayat presensi, dan pengaturan jadwal akan dihapus dari perangkat ini. Pastikan Anda sudah mengekspor backup (.json) terlebih dahulu.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="flex-1 h-11 rounded-[14px] border border-[#111D1C]/15 text-[#111D1C] text-sm font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  onResetAllData();
                }}
                className="flex-1 h-11 rounded-[14px] bg-[#E05A47] text-white text-sm font-bold hover:opacity-90"
              >
                Ya, Reset Semua
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
