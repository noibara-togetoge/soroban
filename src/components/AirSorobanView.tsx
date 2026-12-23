import React, { useEffect, useMemo, useState } from 'react';
import { generateMitoriQuestion } from '../engine/problemGenerator';
import { createEmptyRods, numberToRods, UNITS_ROD } from '../engine/sorobanSteps';
import { soundEngine } from '../utils/sound';
import { Soroban3D } from './Soroban3D';
import { TactileNumpad } from './TactileNumpad';
import { TutorialPlayer } from './TutorialPlayer';
import { Brain, CheckCircle2, Eye, Ghost, Play, Sparkles, XCircle, Zap } from 'lucide-react';

interface AirSorobanViewProps {
  onAwardAirPoints: (score: number, total: number, avgMs: number) => { pts: number; xp: number; drops: number };
}

type AirMode = 'bead_flash' | 'ghost' | 'flash_anzan';

export const AirSorobanView: React.FC<AirSorobanViewProps> = ({ onAwardAirPoints }) => {
  const [airMode, setAirMode] = useState<AirMode>('bead_flash');
  const [digits, setDigits] = useState<1 | 2>(1);
  const [ghostOpacity, setGhostOpacity] = useState<number>(0.45);
  const [flashMs, setFlashMs] = useState<number>(900);

  // Active session state
  const [running, setRunning] = useState<boolean>(false);
  const [round, setRound] = useState<number>(0);
  const totalRounds = 5;
  const [score, setScore] = useState<number>(0);
  const [input, setInput] = useState<string>('');
  const [startMs, setStartMs] = useState<number>(Date.now());
  const [totalMs, setTotalMs] = useState<number>(0);
  const [resultBanner, setResultBanner] = useState<{ correct: boolean; expected: number } | null>(null);
  const [sessionDone, setSessionDone] = useState<{ pts: number; drops: number } | null>(null);

  // Mode 1: Flash Bead Reading state
  const [flashBeadValue, setFlashBeadValue] = useState<number>(0);
  const [beadVisible, setBeadVisible] = useState<boolean>(false);

  // Mode 2 & 3: Mental arithmetic terms
  const [terms, setTerms] = useState<number[]>([]);
  const [flashStepIdx, setFlashStepIdx] = useState<number>(-1);
  const [showSolution3D, setShowSolution3D] = useState<boolean>(false);

  const displayRods = useMemo(() => {
    if (airMode === 'bead_flash') {
      return beadVisible ? numberToRods(flashBeadValue) : createEmptyRods();
    }
    if (airMode === 'ghost' && terms.length > 0) {
      // Show initial term as ghostly mental anchor while user mentally adds remaining terms
      return numberToRods(terms[0]);
    }
    return createEmptyRods();
  }, [airMode, beadVisible, flashBeadValue, terms]);

  const focusRange: [number, number] =
    digits === 1 ? [UNITS_ROD - 1, UNITS_ROD + 1] : [UNITS_ROD - 1, UNITS_ROD + 2];

  const setupRound = (mode: AirMode) => {
    setInput('');
    setResultBanner(null);
    setShowSolution3D(false);
    setStartMs(Date.now());

    if (mode === 'bead_flash') {
      const min = digits === 1 ? 1 : 10;
      const max = digits === 1 ? 9 : 99;
      const val = Math.floor(Math.random() * (max - min + 1)) + min;
      setFlashBeadValue(val);
      setBeadVisible(true);
      soundEngine.playBeadClick(0.3);
    } else if (mode === 'ghost') {
      const q = generateMitoriQuestion(digits, 3, true);
      setTerms(q.terms);
      soundEngine.playBeadClick(0.2);
    } else {
      const q = generateMitoriQuestion(digits, 4, false);
      setTerms(q.terms);
      setFlashStepIdx(0);
    }
  };

  // Auto-hide bead after flashMs in Bead Reading mode
  useEffect(() => {
    if (!running || airMode !== 'bead_flash' || !beadVisible) return;
    const t = setTimeout(() => {
      setBeadVisible(false);
    }, flashMs);
    return () => clearTimeout(t);
  }, [running, airMode, beadVisible, flashMs]);

  // Step through numbers in Flash Anzan mode
  useEffect(() => {
    if (!running || airMode !== 'flash_anzan' || flashStepIdx < 0) return;
    if (flashStepIdx >= terms.length) return;
    soundEngine.playBeadClick(0.4);
    const t = setTimeout(() => {
      setFlashStepIdx((i) => i + 1);
    }, flashMs);
    return () => clearTimeout(t);
  }, [running, airMode, flashStepIdx, terms.length, flashMs]);

  const startSession = () => {
    setRunning(true);
    setRound(0);
    setScore(0);
    setTotalMs(0);
    setSessionDone(null);
    setupRound(airMode);
  };

  const expectedAnswer = useMemo(() => {
    if (airMode === 'bead_flash') return flashBeadValue;
    return terms.reduce((a, b) => a + b, 0);
  }, [airMode, flashBeadValue, terms]);

  const handleSubmit = () => {
    if (!input) return;
    const userVal = Number(input);
    const correct = userVal === expectedAnswer;
    const elapsed = Math.max(400, Date.now() - startMs);
    setTotalMs((m) => m + elapsed);
    if (correct) {
      setScore((s) => s + 1);
      soundEngine.playCorrect(score + 1);
    } else {
      soundEngine.playWrong();
    }
    if (airMode === 'bead_flash') {
      setBeadVisible(true); // reveal beads on answer check!
    }
    setResultBanner({ correct, expected: expectedAnswer });
  };

  const handleNext = () => {
    if (round + 1 < totalRounds) {
      setRound((r) => r + 1);
      setupRound(airMode);
    } else {
      const avgMs = Math.round(totalMs / totalRounds);
      const reward = onAwardAirPoints(score, totalRounds, avgMs);
      setSessionDone({ pts: reward.pts, drops: reward.drops });
      setRunning(false);
      soundEngine.playFanfare();
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="game-panel rounded-2xl border border-sky-400/25 bg-gradient-to-r from-[#132036] to-[#131926] p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300">
            <Brain className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-sky-300">最終目標：頭の中に巴そろばんを召喚する</div>
            <h2 className="text-lg font-black text-white sm:text-xl">エアそろばん覚醒トレーニング</h2>
            <p className="mt-0.5 text-xs text-slate-300">
              珠を映像記憶する「フラッシュ珠読み」、3Dモデルを徐々に薄くする「ゴースト暗算」、定番の「フラッシュ暗算」の3段階で脳内そろばんを育てます。
            </p>
          </div>
        </div>
      </div>

      {/* Mode Selector Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            id: 'bead_flash' as const,
            title: '① フラッシュ珠読み',
            desc: '一瞬だけ現れる3Dの珠の形を写真のように記憶して数字で答える！',
            icon: Eye,
          },
          {
            id: 'ghost' as const,
            title: '② ゴーストそろばん',
            desc: '半透明〜透明の3D巴そろばんを見ながら、机の上でエア指弾き！',
            icon: Ghost,
          },
          {
            id: 'flash_anzan' as const,
            title: '③ フラッシュ暗算',
            desc: '次々点滅する数字を脳内そろばんで加算！答え合わせは3D再生。',
            icon: Zap,
          },
        ].map((m) => {
          const Icon = m.icon;
          const active = airMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setAirMode(m.id);
                setRunning(false);
                setSessionDone(null);
                soundEngine.playUiTap();
              }}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-sky-400 bg-sky-500/15 shadow-[0_0_20px_rgba(56,189,248,0.18)]'
                  : 'border-white/10 bg-[#151c2c] hover:border-sky-400/40'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
              <div className="mt-2 text-sm font-extrabold text-white">{m.title}</div>
              <p className="mt-1 text-xs text-slate-400">{m.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Settings + Start OR Active Training */}
      {!running ? (
        <div className="game-panel mx-auto max-w-2xl space-y-5 rounded-2xl p-5">
          {sessionDone && (
            <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-4 text-center animate-pop-in">
              <div className="text-sm font-black text-emerald-200">
                エアそろばん特訓完了！ {score} / {totalRounds} 問正解！
              </div>
              <div className="mt-1 font-mono-num text-xs font-bold text-amber-300">
                +{sessionDone.pts} PT ＆ 💧+{sessionDone.drops} 獲得！
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-slate-300">桁数レベル</label>
              <div className="mt-2 flex gap-2">
                {([1, 2] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDigits(d)}
                    className={`flex-1 rounded-xl py-2 text-xs font-extrabold transition ${
                      digits === d
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {d}桁（{d === 1 ? '入門' : '本格'}）
                  </button>
                ))}
              </div>
            </div>

            {airMode === 'ghost' ? (
              <div>
                <label className="text-xs font-bold text-slate-300">
                  ゴースト透明度：{Math.round(ghostOpacity * 100)}%
                  {ghostOpacity === 0 ? '（完全エア！）' : ''}
                </label>
                <div className="mt-2 flex gap-1.5">
                  {[
                    { label: '70%', val: 0.7 },
                    { label: '40%', val: 0.4 },
                    { label: '15%', val: 0.15 },
                    { label: '0% 枠のみ', val: 0 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setGhostOpacity(opt.val)}
                      className={`flex-1 rounded-xl py-2 text-[11px] font-extrabold transition ${
                        ghostOpacity === opt.val
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-white/5 text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <label className="text-xs font-bold text-slate-300">
                  表示スピード：{(flashMs / 1000).toFixed(1)}秒
                </label>
                <div className="mt-2 flex gap-1.5">
                  {[1400, 900, 600, 350].map((ms) => (
                    <button
                      key={ms}
                      type="button"
                      onClick={() => setFlashMs(ms)}
                      className={`flex-1 rounded-xl py-2 font-mono-num text-xs font-extrabold transition ${
                        flashMs === ms
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-white/5 text-slate-300'
                      }`}
                    >
                      {(ms / 1000).toFixed(1)}s
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={startSession}
            className="btn-game btn-amber flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-black"
          >
            <Play className="h-4 w-4 fill-current" />
            エアそろばん特訓を開始（5問）
          </button>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
            <button
              type="button"
              onClick={() => setRunning(false)}
              className="btn-game btn-slate rounded-xl px-3 py-1.5"
            >
              やめる
            </button>
            <span className="font-mono-num rounded-full bg-sky-500/20 px-3 py-1 text-sky-200">
              第 {round + 1} / {totalRounds} 問
            </span>
          </div>

          <div className="game-panel space-y-4 rounded-2xl p-4 sm:p-5">
            {/* Visual Stage */}
            {airMode === 'bead_flash' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>{beadVisible ? '珠の形を焼き付けろ！' : 'いま見えた数字はいくつ？'}</span>
                  {!beadVisible && !resultBanner && (
                    <button
                      type="button"
                      onClick={() => setBeadVisible(true)}
                      className="rounded-lg bg-white/10 px-2.5 py-1 text-amber-200 hover:bg-white/15"
                    >
                      もう一瞬見る
                    </button>
                  )}
                </div>
                <Soroban3D
                  rods={displayRods}
                  focusRange={focusRange}
                  hideBeads={!beadVisible}
                  showFingerGuides={false}
                  compact={true}
                  className="h-[220px] sm:h-[260px]"
                />
              </div>
            )}

            {airMode === 'ghost' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-sky-400/25 bg-[#0c1220] px-4 py-3 text-center">
                  <div className="text-[11px] font-bold text-sky-300">
                    ゴーストそろばんに最初の数「{terms[0]}」が薄く浮かんでいます。続きをエア指弾きで計算！
                  </div>
                  <div className="font-mono-num mt-1 text-2xl font-black text-white sm:text-3xl">
                    {terms.map((t, i) => (i === 0 ? `${t}` : t >= 0 ? ` + ${t}` : ` - ${Math.abs(t)}`)).join('')}
                  </div>
                </div>
                <Soroban3D
                  rods={displayRods}
                  focusRange={focusRange}
                  beadOpacity={ghostOpacity}
                  hideBeads={ghostOpacity <= 0.01}
                  showFingerGuides={false}
                  compact={true}
                  className="h-[200px] sm:h-[240px]"
                />
              </div>
            )}

            {airMode === 'flash_anzan' && (
              <div className="flex h-[180px] flex-col items-center justify-center rounded-2xl border border-sky-400/25 bg-[#090e18] text-center">
                {flashStepIdx >= 0 && flashStepIdx < terms.length ? (
                  <div
                    key={flashStepIdx}
                    className="font-mono-num animate-pop-in text-6xl font-black text-amber-300 sm:text-7xl"
                  >
                    {terms[flashStepIdx]}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Sparkles className="mx-auto h-7 w-7 text-sky-300" />
                    <div className="text-sm font-bold text-slate-200">
                      脳内の巴そろばんの答えを入力しよう！
                    </div>
                    {!resultBanner && (
                      <button
                        type="button"
                        onClick={() => setFlashStepIdx(0)}
                        className="rounded-lg bg-white/10 px-3 py-1 text-xs font-bold text-amber-200"
                      >
                        もう一度フラッシュ再生
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Answer Pad OR Result */}
            {!resultBanner ? (
              <TactileNumpad
                value={input}
                onChange={setInput}
                onSubmit={handleSubmit}
                disabled={airMode === 'flash_anzan' && flashStepIdx < terms.length}
                placeholder="脳内そろばんの答え"
              />
            ) : (
              <div className="space-y-3 animate-pop-in">
                <div
                  className={`flex items-center justify-between rounded-2xl border p-4 ${
                    resultBanner.correct
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                      : 'border-rose-400/40 bg-rose-500/15 text-rose-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {resultBanner.correct ? (
                      <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                    ) : (
                      <XCircle className="h-7 w-7 text-rose-400" />
                    )}
                    <div>
                      <div className="text-base font-black">
                        {resultBanner.correct ? '素晴らしい脳内イメージ！' : '惜しい！珠の動きを確認しよう'}
                      </div>
                      <div className="font-mono-num text-xs">
                        正解：{resultBanner.expected}
                      </div>
                    </div>
                  </div>
                  {airMode !== 'bead_flash' && !showSolution3D && (
                    <button
                      type="button"
                      onClick={() => setShowSolution3D(true)}
                      className="btn-game btn-slate rounded-xl px-3 py-1.5 text-xs font-bold"
                    >
                      3D手順を見る
                    </button>
                  )}
                </div>

                {showSolution3D && airMode !== 'bead_flash' && (
                  <TutorialPlayer
                    demo={{
                      title: '暗算の3D珠イメージ確認',
                      description: '脳内で動かす珠のイメージを3Dで確認しましょう。',
                      initialValue: 0,
                      operations: terms,
                    }}
                    viewportClassName="h-[200px] sm:h-[240px]"
                  />
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  className="btn-game btn-amber w-full rounded-xl py-3.5 text-sm font-black"
                >
                  {round + 1 < totalRounds ? '次の問題へ' : '結果を見る'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
