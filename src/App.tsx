/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { BerandaScreen } from './components/BerandaScreen';
import { BottomNav } from './components/BottomNav';
import { LaporanScreen } from './components/LaporanScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { PengaturanScreen } from './components/PengaturanScreen';
import { PresensiScreen } from './components/PresensiScreen';
import { SiswaScreen, type StudentFilter } from './components/SiswaScreen';
import { SplashScreen } from './components/SplashScreen';
import { createDummyStudents } from './data/dummyStudents';
import { getDefaultSeedJadwal } from './data/seedJadwal';
import type {
  AttendanceRecord,
  BackupPayload,
  JadwalRow,
  MainTab,
  Student,
  TeacherProfile,
} from './types/walihadir';
import { getTodayISO, parseLocalDateISO } from './utils/dates';
import {
  evaluateMonthlyEws,
  upsertAttendanceRecords,
  type AttendanceDraftItem,
} from './utils/ews';
import {
  clearAllLocalData,
  loadAttendance,
  loadJadwal,
  loadProfile,
  loadStudents,
  saveAttendance,
  saveJadwal,
  saveProfile,
  saveStudents,
} from './utils/storage';

export default function App() {
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [showSplash, setShowSplash] = useState(!autostart);
  const [profile, setProfile] = useState<TeacherProfile | null>(() => loadProfile());
  const [students, setStudents] = useState<Student[]>(() => loadStudents());
  const [records, setRecords] = useState<AttendanceRecord[]>(() => loadAttendance());
  const [jadwal, setJadwal] = useState<JadwalRow[]>(() => loadJadwal());

  const todayISO = getTodayISO();
  const todayDateObj = useMemo(() => parseLocalDateISO(todayISO), [todayISO]);
  const currentYear = todayDateObj.getFullYear();
  const currentMonthIndex0 = todayDateObj.getMonth();

  const [activeTab, setActiveTab] = useState<MainTab>('beranda');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [presensiDate, setPresensiDate] = useState(todayISO);
  const [siswaFilter, setSiswaFilter] = useState<StudentFilter>('semua');
  const [openAddStudentOnSiswa, setOpenAddStudentOnSiswa] = useState(false);

  // Brief 1.2s splash screen on standard launch
  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => setShowSplash(false), 1200);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  // Real-time EWS evaluation for current month (shared across Beranda, Siswa, and BottomNav badge)
  const currentMonthEwsMap = useMemo(
    () =>
      evaluateMonthlyEws(
        students,
        records,
        jadwal,
        currentYear,
        currentMonthIndex0
      ),
    [students, records, jadwal, currentYear, currentMonthIndex0]
  );

  const currentEwsCount = useMemo(() => {
    let count = 0;
    for (const res of currentMonthEwsMap.values()) {
      if (res.isFlagged) count++;
    }
    return count;
  }, [currentMonthEwsMap]);

  const handleCompleteOnboarding = (
    newProfile: TeacherProfile,
    shouldLoadDummy: boolean
  ) => {
    saveProfile(newProfile);
    setProfile(newProfile);
    if (shouldLoadDummy && students.length === 0) {
      const dummy = createDummyStudents();
      saveStudents(dummy);
      setStudents(dummy);
    }
  };

  const handleSaveProfile = (updated: TeacherProfile) => {
    saveProfile(updated);
    setProfile(updated);
  };

  const handleUpdateJadwal = (updated: JadwalRow[]) => {
    saveJadwal(updated);
    setJadwal(updated);
  };

  const handleLoadDummyStudents = () => {
    if (students.length > 0) return;
    const dummy = createDummyStudents();
    saveStudents(dummy);
    setStudents(dummy);
  };

  const handleSavePresensi = (tanggal: string, entries: AttendanceDraftItem[]) => {
    const merged = upsertAttendanceRecords(records, tanggal, entries);
    saveAttendance(merged);
    setRecords(merged);
  };

  const handleAddStudent = (data: {
    no_absen: number;
    nama_lengkap: string;
    kontak_ortu: string;
  }) => {
    const newStudent: Student = {
      id_siswa: `siswa_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      no_absen: data.no_absen,
      nama_lengkap: data.nama_lengkap,
      kontak_ortu: data.kontak_ortu,
      createdAt: new Date().toISOString(),
    };
    const next = [...students, newStudent].sort(
      (a, b) => a.no_absen - b.no_absen || a.nama_lengkap.localeCompare(b.nama_lengkap)
    );
    saveStudents(next);
    setStudents(next);
  };

  const handleUpdateStudent = (
    idSiswa: string,
    data: { no_absen: number; nama_lengkap: string; kontak_ortu: string }
  ) => {
    const next = students
      .map((s) => (s.id_siswa === idSiswa ? { ...s, ...data } : s))
      .sort(
        (a, b) => a.no_absen - b.no_absen || a.nama_lengkap.localeCompare(b.nama_lengkap)
      );
    saveStudents(next);
    setStudents(next);
  };

  const handleDeleteStudent = (idSiswa: string) => {
    const nextStudents = students.filter((s) => s.id_siswa !== idSiswa);
    const nextRecords = records.filter((r) => r.id_siswa !== idSiswa);
    saveStudents(nextStudents);
    saveAttendance(nextRecords);
    setStudents(nextStudents);
    setRecords(nextRecords);
  };

  const handleRestoreBackup = (payload: BackupPayload) => {
    if (payload.profil) {
      saveProfile(payload.profil);
      setProfile(payload.profil);
    }
    saveStudents(payload.siswa);
    setStudents(payload.siswa);
    saveAttendance(payload.presensi);
    setRecords(payload.presensi);
    saveJadwal(payload.jadwal);
    setJadwal(payload.jadwal);
  };

  const handleResetAllData = () => {
    clearAllLocalData();
    const freshJadwal = getDefaultSeedJadwal();
    saveJadwal(freshJadwal);
    setProfile(null);
    setStudents([]);
    setRecords([]);
    setJadwal(freshJadwal);
    setSettingsOpen(false);
    setActiveTab('beranda');
  };

  return (
    <div className="min-h-dvh w-full flex justify-center bg-[#E8ECEB]">
      <div className="w-full max-w-[480px] min-h-dvh bg-white shadow-[0_20px_40px_rgba(17,29,28,0.08)] relative flex flex-col">
        {showSplash ? (
          <SplashScreen />
        ) : !profile ? (
          <OnboardingScreen onComplete={handleCompleteOnboarding} />
        ) : settingsOpen ? (
          <PengaturanScreen
            profile={profile}
            students={students}
            records={records}
            jadwal={jadwal}
            onBack={() => setSettingsOpen(false)}
            onSaveProfile={handleSaveProfile}
            onUpdateJadwal={handleUpdateJadwal}
            onRestoreBackup={handleRestoreBackup}
            onLoadDummyStudents={handleLoadDummyStudents}
            onResetAllData={handleResetAllData}
          />
        ) : (
          <>
            {activeTab === 'beranda' && (
              <BerandaScreen
                profile={profile}
                students={students}
                records={records}
                jadwal={jadwal}
                todayISO={todayISO}
                ewsMap={currentMonthEwsMap}
                onOpenSettings={() => setSettingsOpen(true)}
                onStartPresensi={(dateISO) => {
                  setPresensiDate(dateISO);
                  setActiveTab('presensi');
                }}
                onOpenEwsStudents={() => {
                  setSiswaFilter('ews');
                  setActiveTab('siswa');
                }}
                onOpenAddStudent={() => {
                  setSiswaFilter('semua');
                  setOpenAddStudentOnSiswa(true);
                  setActiveTab('siswa');
                }}
                onLoadDummyStudents={handleLoadDummyStudents}
              />
            )}

            {activeTab === 'presensi' && (
              <PresensiScreen
                students={students}
                records={records}
                jadwal={jadwal}
                selectedDate={presensiDate}
                onChangeDate={setPresensiDate}
                onSavePresensi={handleSavePresensi}
                onOpenAddStudent={() => {
                  setSiswaFilter('semua');
                  setOpenAddStudentOnSiswa(true);
                  setActiveTab('siswa');
                }}
                onLoadDummyStudents={handleLoadDummyStudents}
              />
            )}

            {activeTab === 'siswa' && (
              <SiswaScreen
                profile={profile}
                students={students}
                records={records}
                ewsMap={currentMonthEwsMap}
                currentYear={currentYear}
                currentMonthIndex0={currentMonthIndex0}
                filter={siswaFilter}
                onChangeFilter={setSiswaFilter}
                openAddOnMount={openAddStudentOnSiswa}
                onConsumeOpenAdd={() => setOpenAddStudentOnSiswa(false)}
                onAddStudent={handleAddStudent}
                onUpdateStudent={handleUpdateStudent}
                onDeleteStudent={handleDeleteStudent}
                onLoadDummyStudents={handleLoadDummyStudents}
              />
            )}

            {activeTab === 'laporan' && (
              <LaporanScreen
                profile={profile}
                students={students}
                records={records}
                jadwal={jadwal}
                initialYear={currentYear}
                initialMonthIndex0={currentMonthIndex0}
              />
            )}

            <BottomNav
              activeTab={activeTab}
              onChangeTab={(tab) => {
                if (tab === 'siswa' && activeTab !== 'siswa') {
                  setSiswaFilter('semua');
                }
                setActiveTab(tab);
              }}
              ewsCount={currentEwsCount}
            />
          </>
        )}
      </div>
    </div>
  );
}
