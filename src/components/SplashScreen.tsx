import React from 'react';
import { AppLogo } from './AppLogo';

export const SplashScreen: React.FC = () => {
  return (
    <div
      data-testid="splash-screen"
      className="min-h-dvh flex flex-col items-center justify-center bg-[#111D1C] text-white px-8 text-center select-none"
    >
      <div className="mb-5">
        <AppLogo size={72} variant="accent" />
      </div>
      <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-white">WaliHadir</h1>
      <p className="mt-2 text-sm text-white/75 font-medium">
        Asisten Presensi &amp; Deteksi Dini Siswa
      </p>
      <p className="mt-8 font-mono text-[11px] tracking-[0.08em] uppercase text-[#FF8B7D]">
        Mode 100% Offline · Lokal di Perangkat
      </p>
    </div>
  );
};
