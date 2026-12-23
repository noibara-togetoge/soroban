import React, { useState } from 'react';
import { getRankForXp } from './data/gardenItems';
import { useAppStore } from './store/useAppStore';
import { TabId } from './types';
import { soundEngine } from './utils/sound';
import { HomeView } from './components/HomeView';
import { LessonsView } from './components/LessonsView';
import { PracticeView } from './components/PracticeView';
import { AirSorobanView } from './components/AirSorobanView';
import { GardenView } from './components/GardenView';
import { DataModal } from './components/DataModal';
import {
  BookOpen,
  Brain,
  Download,
  Flower2,
  Home,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: '書斎', icon: Home },
  { id: 'lessons', label: 'レッスン', icon: BookOpen },
  { id: 'practice', label: 'ドリル', icon: Swords },
  { id: 'air', label: 'エアそろばん', icon: Brain },
  { id: 'garden', label: '箱庭', icon: Flower2 },
];

export default function App() {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedLessonJump, setSelectedLessonJump] = useState<string | null>(null);
  const [dataModalOpen, setDataModalOpen] = useState<boolean>(false);

  const rankInfo = getRankForXp(store.data.xp);

  const handleNavigate = (tab: TabId, lessonId?: string) => {
    soundEngine.playUiTap();
    if (tab === 'lessons') {
      setSelectedLessonJump(lessonId || null);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="dojo-bg min-h-screen pb-24 md:pb-10">
      {/* Top Game HUD Header */}
      <header className="sticky top-0 z-40 border-b border-amber-500/15 bg-[#0d121d]/88 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-2.5 sm:px-5">
          {/* Brand Emblem */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-500 to-orange-700 font-black text-slate-950 shadow-[0_0_16px_rgba(245,158,11,0.35)]">
              巴
            </div>
            <div>
              <div className="text-sm font-black tracking-wide text-white sm:text-base">
                巴道場 <span className="hidden text-xs font-bold text-amber-300 sm:inline">TOMOE DOJO</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
                <span style={{ color: rankInfo.current.badgeColor }}>{rankInfo.current.title}</span>
                <span>•</span>
                <span className="font-mono-num">{store.data.xp} XP</span>
              </div>
            </div>
          </button>

          {/* Desktop Center Navigation */}
          <nav className="hidden items-center gap-1 rounded-2xl border border-white/10 bg-black/35 p-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    active
                      ? 'bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right HUD Currencies & Data Export */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => handleNavigate('garden')}
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 font-mono-num text-xs font-black text-amber-200 transition hover:bg-amber-500/20"
              title="箱庭ポイント"
            >
              <span>🪙</span>
              <span>{store.data.points}</span>
              <span className="hidden text-[10px] text-amber-300/80 sm:inline">PT</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('garden')}
              className="hidden items-center gap-1 rounded-xl border border-sky-400/30 bg-sky-500/10 px-2.5 py-1.5 font-mono-num text-xs font-black text-sky-200 transition hover:bg-sky-500/20 sm:flex"
              title="水やりしずく"
            >
              <span>💧</span>
              <span>{store.data.waterDrops}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                store.updateSettings({ soundEnabled: !store.data.settings.soundEnabled });
              }}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:border-amber-400/40 hover:text-amber-200"
              title={store.data.settings.soundEnabled ? '効果音ON' : '効果音OFF'}
              aria-label="効果音切替"
            >
              {store.data.settings.soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setDataModalOpen(true);
              }}
              className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs font-bold text-slate-200 hover:border-sky-400/40 hover:text-sky-200"
              title="JSONデータ入出力・設定"
            >
              <Download className="h-4 w-4" />
              <span className="hidden lg:inline">JSON</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-6xl px-3 py-5 sm:px-5 sm:py-6">
        {activeTab === 'home' && (
          <HomeView
            data={store.data}
            canCheckInToday={store.canCheckInToday}
            onClaimCheckIn={store.claimDailyCheckIn}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'lessons' && (
          <LessonsView
            key={selectedLessonJump || 'roadmap'}
            data={store.data}
            initialLessonId={selectedLessonJump}
            onCompleteLesson={store.recordLessonResult}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeView
            data={store.data}
            onUpdateSettings={store.updateSettings}
            onCompleteDrill={store.recordDrillSession}
          />
        )}

        {activeTab === 'air' && (
          <AirSorobanView onAwardAirPoints={store.awardAirPoints} />
        )}

        {activeTab === 'garden' && (
          <GardenView
            data={store.data}
            onBuyItem={store.buyItem}
            onPlaceItem={store.placeItemInSlot}
            onWaterSlot={store.waterSlot}
            onSelectTheme={store.setActiveTheme}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed right-0 bottom-0 left-0 z-40 border-t border-white/10 bg-[#0d121d]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-extrabold transition ${
                  active
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-slate-400 active:bg-white/5'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-amber-300' : 'text-slate-400'}`} />
                <span className="mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Floating Reward / Status Toast */}
      {store.toast && (
        <div className="pointer-events-none fixed top-16 right-4 left-4 z-50 flex justify-center sm:left-auto">
          <div
            className={`animate-pop-in rounded-2xl border px-4 py-2.5 text-xs font-extrabold shadow-2xl backdrop-blur-md sm:text-sm ${
              store.toast.tone === 'jade'
                ? 'border-emerald-400/50 bg-emerald-950/90 text-emerald-100'
                : store.toast.tone === 'sky'
                ? 'border-sky-400/50 bg-sky-950/90 text-sky-100'
                : 'border-amber-400/50 bg-amber-950/90 text-amber-100'
            }`}
          >
            {store.toast.text}
          </div>
        </div>
      )}

      {/* Data / JSON / Settings Modal */}
      <DataModal
        open={dataModalOpen}
        onClose={() => setDataModalOpen(false)}
        data={store.data}
        onExportJson={store.exportJson}
        onImportJson={store.importJson}
        onUpdateSettings={store.updateSettings}
        onResetAll={store.resetAllData}
      />
    </div>
  );
}
