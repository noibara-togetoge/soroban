import React from 'react';
import { getRankForXp, ITEM_BY_ID } from '../data/gardenItems';
import { LESSONS } from '../data/lessons';
import { TabId, UserSaveData } from '../types';
import { TutorialPlayer } from './TutorialPlayer';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Droplets,
  Flame,
  Flower2,
  Gift,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';

interface HomeViewProps {
  data: UserSaveData;
  canCheckInToday: boolean;
  onClaimCheckIn: () => void;
  onNavigate: (tab: TabId, lessonId?: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  data,
  canCheckInToday,
  onClaimCheckIn,
  onNavigate,
}) => {
  const rankInfo = getRankForXp(data.xp);
  const completedLessons = Object.values(data.lessonProgress).filter((p) => p.completed).length;
  const nextLesson = LESSONS.find((l) => !data.lessonProgress[l.id]?.completed) || LESSONS[0];
  const accuracy =
    data.totalProblemsSolved > 0
      ? Math.round((data.totalCorrect / data.totalProblemsSolved) * 100)
      : 0;

  const placedPlants = data.gardenSlots
    .filter((s) => s.itemId && ITEM_BY_ID[s.itemId]?.category === 'plant')
    .map((s) => ({
      slot: s,
      item: ITEM_BY_ID[s.itemId!],
    }));

  return (
    <div className="space-y-5">
      {/* Hero Banner: Game HUD + Daily Check-In */}
      <div className="game-panel-amber relative overflow-hidden rounded-3xl p-5 sm:p-6">
        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              手元の23桁巴そろばんで、楽しく上達！
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              おかえりなさい、<span style={{ color: rankInfo.current.badgeColor }}>{rankInfo.current.title}</span> の道場へ
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              3Dの巴そろばんで「どの指で・どの順番で弾くか」を確認したら、手元の実物そろばんでパチッと実践。貯めたポイントで枯れない箱庭を育てながら、最終目標のエアそろばんを目指しましょう！
            </p>

            {/* XP Bar */}
            <div className="max-w-md pt-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-200">段位経験値：{data.xp} XP</span>
                <span className="text-slate-400">
                  {rankInfo.next ? `次の段位「${rankInfo.next.title}」まで ${rankInfo.next.minXp - data.xp} XP` : '最高段位達成！'}
                </span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-black/45 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${Math.max(6, rankInfo.progressPct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Daily Guilt-Free Check-in Card */}
          <div className="shrink-0 rounded-2xl border border-white/10 bg-black/35 p-4 backdrop-blur-md lg:w-72">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                <Gift className="h-4 w-4" />
                ご破算チェックイン
              </span>
              <span className="font-mono-num text-[11px] font-bold text-slate-400">
                累計 {data.activeDaysCount} 日
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-300">
              休んでもペナルティなし！開いた日にご褒美をもらおう。
            </p>
            <button
              type="button"
              disabled={!canCheckInToday}
              onClick={onClaimCheckIn}
              className={`btn-game mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black ${
                canCheckInToday
                  ? 'btn-jade'
                  : 'border border-emerald-500/25 bg-emerald-500/10 text-emerald-300/80'
              }`}
            >
              {canCheckInToday ? (
                <>受け取る（+35 PT ＆ 💧+2）</>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" /> 本日分は受取済み
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Key Stats Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="game-panel rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>クリア済みステージ</span>
            <BookOpen className="h-4 w-4 text-amber-400" />
          </div>
          <div className="font-mono-num mt-1.5 text-2xl font-black text-white">
            {completedLessons}
            <span className="ml-1 text-sm font-bold text-slate-500">/ {LESSONS.length}</span>
          </div>
        </div>

        <div className="game-panel rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>累計解答数</span>
            <Trophy className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="font-mono-num mt-1.5 text-2xl font-black text-white">
            {data.totalProblemsSolved}
            <span className="ml-1 text-xs font-bold text-emerald-300">
              {data.totalProblemsSolved > 0 ? `(${accuracy}%)` : '問'}
            </span>
          </div>
        </div>

        <div className="game-panel rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>最高コンボ</span>
            <Flame className="h-4 w-4 text-orange-400" />
          </div>
          <div className="font-mono-num mt-1.5 text-2xl font-black text-orange-300">
            {data.bestCombo}
            <span className="ml-1 text-xs font-bold text-slate-400">連続</span>
          </div>
        </div>

        <div className="game-panel rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>箱庭のしずく</span>
            <Droplets className="h-4 w-4 text-sky-400" />
          </div>
          <div className="font-mono-num mt-1.5 text-2xl font-black text-sky-300">
            💧 {data.waterDrops}
          </div>
        </div>
      </div>

      {/* Main Action Grid: Next Lesson + Quick Cards */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Recommended Next Lesson + Quick 3D Demo */}
        <div className="space-y-4 lg:col-span-7">
          <div className="game-panel rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 font-mono-num text-[11px] font-black text-amber-300">
                  NEXT STAGE • STAGE {nextLesson.order}
                </span>
                <h2 className="mt-1.5 text-lg font-black text-white">{nextLesson.title}</h2>
                <p className="text-xs text-slate-400">{nextLesson.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('lessons', nextLesson.id)}
                className="btn-game btn-amber inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black"
              >
                このレッスンを始める
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              <TutorialPlayer
                demo={nextLesson.demos[0]}
                viewportClassName="h-[220px] sm:h-[260px]"
              />
            </div>
          </div>
        </div>

        {/* Right: Quick Launchers + Cozy Garden Status */}
        <div className="space-y-4 lg:col-span-5">
          {/* Quick Mode Buttons */}
          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="game-panel group flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-amber-400/45"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300 transition group-hover:scale-105">
                  <Swords className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-sm font-black text-white group-hover:text-amber-200">
                    道場ドリル（実物そろばん）
                  </div>
                  <div className="text-xs text-slate-400">
                    弱点狙い撃ち・見取り算・読み上げ算で腕試し
                  </div>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('air')}
              className="game-panel group flex items-center justify-between rounded-2xl p-4 text-left transition hover:border-sky-400/45"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-300 transition group-hover:scale-105">
                  <Brain className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-sm font-black text-white group-hover:text-sky-200">
                    エアそろばん覚醒コース
                  </div>
                  <div className="text-xs text-slate-400">
                    フラッシュ珠読み・ゴースト暗算・フラッシュ暗算
                  </div>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-sky-300" />
            </button>
          </div>

          {/* Cozy Botanical Garden Mini Status */}
          <div className="game-panel-jade rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flower2 className="h-5 w-5 text-emerald-300" />
                <h3 className="text-sm font-black text-white">あなたの枯れない箱庭</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('garden')}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
              >
                箱庭へ行く <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {placedPlants.length > 0 ? (
                placedPlants.slice(0, 3).map(({ slot, item }) => (
                  <div
                    key={slot.slotIndex}
                    className="flex items-center justify-between rounded-xl border border-emerald-400/15 bg-black/25 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{item.icon}</span>
                      <div>
                        <div className="text-xs font-extrabold text-white">{item.name}</div>
                        <div className="text-[11px] text-emerald-200/80">
                          {item.stages ? item.stages[slot.stage] : '元気です'}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-num rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                      Lv.{slot.stage + 1}/4
                    </span>
                  </div>
                ))
              ) : (
                <div className="rounded-xl bg-black/25 p-3 text-xs text-slate-300">
                  箱庭に植物を飾って育ててみましょう！
                </div>
              )}
            </div>

            {data.waterDrops > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('garden')}
                className="btn-game btn-jade mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black"
              >
                <Droplets className="h-4 w-4" />
                しずくが {data.waterDrops} 個あります！水やりに行く
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
