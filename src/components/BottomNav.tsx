import React from 'react';
import { BarChart3, CheckSquare, Home, Users } from 'lucide-react';
import type { MainTab } from '../types/walihadir';

interface BottomNavProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  ewsCount: number;
}

const NAV_ITEMS: Array<{ id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'presensi', label: 'Presensi', icon: CheckSquare },
  { id: 'siswa', label: 'Siswa', icon: Users },
  { id: 'laporan', label: 'Laporan', icon: BarChart3 },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  ewsCount,
}) => {
  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-white/90 backdrop-blur-md border-t border-[#111D1C]/10"
    >
      <div className="grid grid-cols-4 h-16">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#111D1C] ${
                isActive
                  ? 'text-[#111D1C] font-semibold'
                  : 'text-[#111D1C]/50 hover:text-[#111D1C]/80 font-semibold'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[3px] bg-[#E05A47] rounded-b-[3px]"
                />
              )}
              <span className="relative">
                <Icon className="w-5 h-5" />
                {id === 'siswa' && ewsCount > 0 && (
                  <span
                    aria-label={`${ewsCount} perlu perhatian`}
                    className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E05A47] text-white text-[10px] font-bold font-mono flex items-center justify-center tabular-nums"
                  >
                    {ewsCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] leading-none whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
