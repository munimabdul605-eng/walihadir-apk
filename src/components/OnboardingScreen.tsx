import React, { useState } from 'react';
import { AppLogo } from './AppLogo';
import type { TeacherProfile } from '../types/walihadir';

interface OnboardingScreenProps {
  onComplete: (profile: TeacherProfile, loadDummyStudents: boolean) => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const [namaSekolah, setNamaSekolah] = useState('');
  const [namaWaliKelas, setNamaWaliKelas] = useState('');
  const [nip, setNip] = useState('');
  const [namaKelas, setNamaKelas] = useState('');
  const [loadDummy, setLoadDummy] = useState(false);
  const [errors, setErrors] = useState<{
    namaSekolah?: string;
    namaWaliKelas?: string;
    namaKelas?: string;
  }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    if (!namaSekolah.trim()) {
      nextErrors.namaSekolah = 'Nama sekolah wajib diisi.';
    }
    if (!namaWaliKelas.trim()) {
      nextErrors.namaWaliKelas = 'Nama wali kelas wajib diisi.';
    }
    if (!namaKelas.trim()) {
      nextErrors.namaKelas = 'Nama kelas atau rombel wajib diisi.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onComplete(
      {
        namaSekolah: namaSekolah.trim(),
        namaWaliKelas: namaWaliKelas.trim(),
        nip: nip.trim(),
        namaKelas: namaKelas.trim(),
        updatedAt: new Date().toISOString(),
      },
      loadDummy
    );
  };

  return (
    <div className="min-h-dvh bg-white flex flex-col">
      <div className="bg-[#111D1C] text-white px-6 pt-9 pb-8 rounded-b-[28px]">
        <div className="flex items-center gap-3.5">
          <AppLogo size={44} variant="accent" />
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#E05A47] font-bold">
              Setup Awal · 100% Offline
            </p>
            <h1 className="text-xl font-extrabold tracking-[-0.03em] text-white">WaliHadir</h1>
          </div>
        </div>
        <h2 className="mt-6 text-lg font-bold leading-snug text-white">
          Atur identitas kelas Anda
        </h2>
        <p className="mt-1.5 text-xs text-white/70 leading-relaxed">
          Data ini disimpan lokal di perangkat dan otomatis mengisi kop laporan PDF serta draf pesan WhatsApp.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex-1 px-6 py-6 flex flex-col gap-5">
        <div>
          <label
            htmlFor="setup-sekolah"
            className="block text-xs font-bold text-[#111D1C] mb-1.5"
          >
            Nama Sekolah <span className="text-[#E05A47]">*</span>
          </label>
          <input
            id="setup-sekolah"
            type="text"
            value={namaSekolah}
            onChange={(e) => {
              setNamaSekolah(e.target.value);
              if (errors.namaSekolah) setErrors((prev) => ({ ...prev, namaSekolah: undefined }));
            }}
            placeholder="SD Negeri ..."
            className="w-full h-12 px-4 rounded-[14px] border border-[#111D1C]/15 bg-white text-sm text-[#111D1C] placeholder:text-[#111D1C]/40 focus:outline-none focus:border-[#111D1C] focus:ring-2 focus:ring-[#E05A47]/20"
          />
          {errors.namaSekolah && (
            <p role="alert" className="mt-1.5 text-xs font-semibold text-[#9C2E1F]">
              {errors.namaSekolah}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="setup-kelas"
            className="block text-xs font-bold text-[#111D1C] mb-1.5"
          >
            Nama Kelas / Rombel <span className="text-[#E05A47]">*</span>
          </label>
          <input
            id="setup-kelas"
            type="text"
            value={namaKelas}
            onChange={(e) => {
              setNamaKelas(e.target.value);
              if (errors.namaKelas) setErrors((prev) => ({ ...prev, namaKelas: undefined }));
            }}
            placeholder="Misal: Kelas 5A"
            className="w-full h-12 px-4 rounded-[14px] border border-[#111D1C]/15 bg-white text-sm text-[#111D1C] placeholder:text-[#111D1C]/40 focus:outline-none focus:border-[#111D1C] focus:ring-2 focus:ring-[#E05A47]/20"
          />
          {errors.namaKelas && (
            <p role="alert" className="mt-1.5 text-xs font-semibold text-[#9C2E1F]">
              {errors.namaKelas}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="setup-guru"
            className="block text-xs font-bold text-[#111D1C] mb-1.5"
          >
            Nama Wali Kelas <span className="text-[#E05A47]">*</span>
          </label>
          <input
            id="setup-guru"
            type="text"
            value={namaWaliKelas}
            onChange={(e) => {
              setNamaWaliKelas(e.target.value);
              if (errors.namaWaliKelas)
                setErrors((prev) => ({ ...prev, namaWaliKelas: undefined }));
            }}
            placeholder="Misal: Siti Rahmawati, S.Pd."
            className="w-full h-12 px-4 rounded-[14px] border border-[#111D1C]/15 bg-white text-sm text-[#111D1C] placeholder:text-[#111D1C]/40 focus:outline-none focus:border-[#111D1C] focus:ring-2 focus:ring-[#E05A47]/20"
          />
          {errors.namaWaliKelas && (
            <p role="alert" className="mt-1.5 text-xs font-semibold text-[#9C2E1F]">
              {errors.namaWaliKelas}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="setup-nip"
            className="block text-xs font-bold text-[#111D1C] mb-1.5"
          >
            NIP <span className="text-xs font-normal text-[#111D1C]/50">(Opsional, untuk tanda tangan PDF)</span>
          </label>
          <input
            id="setup-nip"
            type="text"
            value={nip}
            onChange={(e) => setNip(e.target.value)}
            placeholder="19850101 201001 2 003"
            className="w-full h-12 px-4 rounded-[14px] border border-[#111D1C]/15 bg-white text-sm text-[#111D1C] placeholder:text-[#111D1C]/40 focus:outline-none focus:border-[#111D1C] focus:ring-2 focus:ring-[#E05A47]/20 font-mono tabular-nums"
          />
        </div>

        <label className="flex items-start gap-3 p-4 rounded-[16px] bg-[#F5F7F6] border border-[#111D1C]/10 cursor-pointer">
          <input
            type="checkbox"
            checked={loadDummy}
            onChange={(e) => setLoadDummy(e.target.checked)}
            className="mt-0.5 h-5 w-5 rounded border-[#111D1C]/30 accent-[#E05A47]"
          />
          <span className="text-xs text-[#111D1C]/75 leading-relaxed">
            <strong className="font-bold block text-sm text-[#111D1C] mb-0.5">
              Muat Contoh 10 Siswa Dummy
            </strong>
            Opsional — isi otomatis 10 siswa contoh agar presensi kilat dan laporan langsung siap dicoba.
          </span>
        </label>

        <div className="pt-2">
          <button
            type="submit"
            className="w-full h-[52px] rounded-[14px] bg-[#E05A47] text-white font-bold text-[0.95rem] hover:opacity-90 active:scale-[0.99] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E05A47]"
          >
            Simpan &amp; Mulai Gunakan WaliHadir
          </button>
        </div>
      </form>
    </div>
  );
};
