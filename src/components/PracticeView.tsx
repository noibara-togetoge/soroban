import React, { useEffect, useState } from 'react';
import { generateDrillSet, RULE_TAG_LABELS } from '../engine/problemGenerator';
import { DrillCategory, LessonQuizQuestion, RuleTag, UserSaveData } from '../types';
import { soundEngine, speakYomiage, stopYomiage } from '../utils/sound';
import { TactileNumpad } from './TactileNumpad';
import { TutorialPlayer } from './TutorialPlayer';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';

interface PracticeViewProps {
  data: UserSaveData;
  onUpdateSettings: (patch: { speechEnabled?: boolean; speechRate?: number }) => void;
  onCompleteDrill: (
    category: DrillCategory,
    score: number,
    total: number,
    avgMs: number,
    maxCombo: number,
    ruleResults: { tags: RuleTag[]; correct: boolean; ms: number }[]
  ) => { pointsEarned: number; xpEarned: number; dropsEarned: number };
}

const DRILL_CATEGORIES: {
  id: DrillCategory;
  title: string;
  desc: string;
  badge: string;
  color: string;
}[] = [
  {
    id: 'weakness',
    title: '今日の苦手克服ドリル',
    desc: '正答率の低い運珠パターンを自動で狙い撃ち出題！',
    badge: 'AI自動選定',
    color: 'border-rose-400/35 bg-gradient-to-br from-rose-950/35 to-[#151c2c]',
  },
  {
    id: 'basic',
    title: '基本の足し引き（1〜4）',
    desc: '親指・人差し指の正しいフォームを高速反復。',
    badge: '入門',
    color: 'border-sky-400/25 bg-[#151c2c]',
  },
  {
    id: 'comp5',
    title: '5の合成・分解特訓',
    desc: '4+3 や 6-3 など、五玉を使う計算だけを集中生成。',
    badge: '初級',
    color: 'border-emerald-400/25 bg-[#151c2c]',
  },
  {
    id: 'comp10',
    title: '10の繰り上がり・下がり',
    desc: '10の補数を反射的に弾くための徹底ドリル。',
    badge: '初級〜中級',
    color: 'border-amber-400/25 bg-[#151c2c]',
  },
  {
    id: 'combo',
    title: '5と10の複合（難所特訓）',
    desc: '6+7 や 13-7 など最大の壁を集中的に突破！',
    badge: '中級',
    color: 'border-orange-400/30 bg-[#151c2c]',
  },
  {
    id: 'mitori_1d',
    title: '見取り算（1桁・5口）',
    desc: 'テンポよく5口連続で弾き切る基本見取り算。',
    badge: '見取り算',
    color: 'border-white/10 bg-[#151c2c]',
  },
  {
    id: 'mitori_2d',
    title: '見取り算（2桁・5口）',
    desc: '左の位からテンポよく2桁を処理する実戦問題。',
    badge: '見取り算',
    color: 'border-white/10 bg-[#151c2c]',
  },
  {
    id: 'mitori_3d',
    title: '見取り算（3桁・5口）',
    desc: '検定3〜4級レベルの手応えある3桁計算！',
    badge: '上級',
    color: 'border-white/10 bg-[#151c2c]',
  },
  {
    id: 'mitori_4d',
    title: '見取り算（4桁・5口）',
    desc: '左の定位点（千の位）をフル活用する本格派。',
    badge: '上級',
    color: 'border-white/10 bg-[#151c2c]',
  },
  {
    id: 'multiply',
    title: '掛け算ドリル（片落とし）',
    desc: '2桁×1桁〜2桁×2桁の掛け算を自動生成。',
    badge: '上級',
    color: 'border-fuchsia-400/25 bg-[#151c2c]',
  },
  {
    id: 'divide',
    title: '割り算ドリル（確商）',
    desc: '割り切れる良問だけを自動生成して商立て特訓。',
    badge: '上級',
    color: 'border-violet-400/25 bg-[#151c2c]',
  },
];

interface AnsweredRecord {
  question: LessonQuizQuestion;
  userAnswer: number;
  correct: boolean;
  ms: number;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  data,
  onUpdateSettings,
  onCompleteDrill,
}) => {
  const [selectedCat, setSelectedCat] = useState<DrillCategory>('weakness');
  const [count, setCount] = useState<number>(8);
  const [phase, setPhase] = useState<'setup' | 'playing' | 'summary'>('setup');

  const [questions, setQuestions] = useState<LessonQuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState<number>(0);
  const [input, setInput] = useState<string>('');
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [qStartMs, setQStartMs] = useState<number>(Date.now());
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [lastFeedback, setLastFeedback] = useState<AnsweredRecord | null>(null);
  const [inspectQuestion, setInspectQuestion] = useState<LessonQuizQuestion | null>(null);
  const [earnedSummary, setEarnedSummary] = useState<{
    pointsEarned: number;
    xpEarned: number;
    dropsEarned: number;
  } | null>(null);

  const currentQuestion = questions[qIdx];

  // Auto-read aloud if 読み上げ算 speech is enabled
  useEffect(() => {
    if (phase === 'playing' && currentQuestion && !lastFeedback && data.settings.speechEnabled) {
      if (!currentQuestion.mode || currentQuestion.mode === 'arithmetic') {
        speakYomiage(currentQuestion.terms, data.settings.speechRate);
      }
    }
    return () => stopYomiage();
  }, [phase, qIdx, lastFeedback, currentQuestion, data.settings.speechEnabled, data.settings.speechRate]);

  const startDrill = (cat = selectedCat) => {
    soundEngine.playSweepClear();
    const qs = generateDrillSet(cat, count, data.ruleStats);
    setSelectedCat(cat);
    setQuestions(qs);
    setQIdx(0);
    setInput('');
    setCombo(0);
    setMaxCombo(0);
    setRecords([]);
    setLastFeedback(null);
    setInspectQuestion(null);
    setEarnedSummary(null);
    setQStartMs(Date.now());
    setPhase('playing');
  };

  const handleSubmit = () => {
    if (!currentQuestion || !input) return;
    stopYomiage();
    const userAnswer = Number(input);
    const ms = Math.max(400, Date.now() - qStartMs);
    const correct = userAnswer === currentQuestion.answer;

    const nextCombo = correct ? combo + 1 : 0;
    const nextMaxCombo = Math.max(maxCombo, nextCombo);
    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);

    if (correct) {
      soundEngine.playCorrect(nextCombo);
    } else {
      soundEngine.playWrong();
    }

    const rec: AnsweredRecord = { question: currentQuestion, userAnswer, correct, ms };
    setRecords((prev) => [...prev, rec]);
    setLastFeedback(rec);
    if (!correct) {
      setInspectQuestion(currentQuestion);
    }
  };

  const handleAdvance = () => {
    setInspectQuestion(null);
    if (qIdx + 1 < questions.length) {
      setQIdx(qIdx + 1);
      setInput('');
      setLastFeedback(null);
      setQStartMs(Date.now());
      soundEngine.playUiTap();
    } else {
      const score = records.filter((r) => r.correct).length;
      const avgMs = Math.round(records.reduce((s, r) => s + r.ms, 0) / Math.max(1, records.length));
      const reward = onCompleteDrill(
        selectedCat,
        score,
        questions.length,
        avgMs,
        maxCombo,
        records.map((r) => ({ tags: r.question.ruleTags, correct: r.correct, ms: r.ms }))
      );
      setEarnedSummary(reward);
      soundEngine.playFanfare();
      setPhase('summary');
    }
  };

  // Weakness summary badges
  const weaknessList = Object.entries(data.ruleStats)
    .filter(([, st]) => st && st.total >= 2)
    .map(([tag, st]) => ({
      tag: tag as RuleTag,
      acc: Math.round(((st?.correct || 0) / (st?.total || 1)) * 100),
      total: st?.total || 0,
    }))
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 4);

  if (phase === 'setup') {
    return (
      <div className="space-y-5">
        <div className="game-panel-amber flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div>
            <div className="text-xs font-bold text-amber-300">実物巴そろばん専用・自動問題生成</div>
            <h2 className="mt-0.5 text-lg font-black text-white sm:text-xl">
              道場ドリル（パターン特訓＆見取り算）
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              手元の巴そろばんで弾いて答えを入力！間違えた問題は3Dモデルで正確な運指をその場で確認できます。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onUpdateSettings({ speechEnabled: !data.settings.speechEnabled });
                soundEngine.playUiTap();
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                data.settings.speechEnabled
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-black/35 text-slate-300'
              }`}
            >
              {data.settings.speechEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              読み上げ算 {data.settings.speechEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Weakness Radar if user has stats */}
        {weaknessList.length > 0 && (
          <div className="game-panel rounded-2xl p-4">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold text-amber-200">
              <Sparkles className="h-4 w-4 text-amber-400" />
              あなたの運珠レーダー（正答率が低い順）
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {weaknessList.map((w) => (
                <div key={w.tag} className="rounded-xl border border-white/10 bg-black/25 px-3 py-2">
                  <div className="text-xs font-bold text-slate-200">{RULE_TAG_LABELS[w.tag]}</div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span
                      className={`font-mono-num font-black ${
                        w.acc < 70 ? 'text-rose-400' : w.acc < 90 ? 'text-amber-300' : 'text-emerald-300'
                      }`}
                    >
                      正答率 {w.acc}%
                    </span>
                    <span className="text-[11px] text-slate-400">{w.total}問</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Drill Category Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DRILL_CATEGORIES.map((c) => {
            const active = selectedCat === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCat(c.id);
                  soundEngine.playUiTap();
                }}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${c.color} ${
                  active
                    ? 'ring-2 ring-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.2)]'
                    : 'hover:border-amber-400/40'
                }`}
              >
                <div>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                    {c.badge}
                  </span>
                  <div className="mt-2 text-sm font-extrabold text-white sm:text-base">{c.title}</div>
                  <p className="mt-1 text-xs text-slate-400">{c.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Question Count + Start Bar */}
        <div className="game-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-300">問題数：</span>
            {[5, 8, 12, 15].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setCount(n);
                  soundEngine.playUiTap();
                }}
                className={`rounded-xl px-3 py-1.5 font-mono-num text-xs font-extrabold transition ${
                  count === n
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {n}問
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => startDrill(selectedCat)}
            className="btn-game btn-amber flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-black"
          >
            <Play className="h-4 w-4 fill-current" />
            実物そろばんでドリル開始！
          </button>
        </div>
      </div>
    );
  }

  // ==================================================
  // DRILL PLAYING VIEW
  // ==================================================
  if (phase === 'playing' && currentQuestion) {
    const isMitoriList =
      (!currentQuestion.mode || currentQuestion.mode === 'arithmetic') &&
      currentQuestion.terms.length >= 4;

    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              stopYomiage();
              setPhase('setup');
            }}
            className="btn-game btn-slate rounded-xl px-3 py-1.5 text-xs font-bold"
          >
            中止して戻る
          </button>
          <div className="flex items-center gap-2">
            {combo >= 2 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/20 px-3 py-1 font-mono-num text-xs font-black text-orange-300 ring-1 ring-orange-400/40">
                <Flame className="h-3.5 w-3.5 fill-orange-400" />
                {combo} COMBO!
              </span>
            )}
            <span className="font-mono-num rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-slate-200">
              {qIdx + 1} / {questions.length}
            </span>
          </div>
        </div>

        <div className="game-panel rounded-2xl p-4 sm:p-6">
          {/* Problem Display (either classic vertical 見取り算 slip or horizontal equation!) */}
          <div className="mb-5 rounded-2xl border border-amber-500/20 bg-[#0b101b] p-5 text-center">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
              <span>手元の巴そろばんで計算</span>
              {(!currentQuestion.mode || currentQuestion.mode === 'arithmetic') && (
                <button
                  type="button"
                  onClick={() => speakYomiage(currentQuestion.terms, data.settings.speechRate)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-amber-200 hover:bg-white/15"
                >
                  <Volume2 className="h-3.5 w-3.5" /> 読み上げる
                </button>
              )}
            </div>

            {isMitoriList ? (
              <div className="mx-auto mt-3 max-w-[200px] space-y-1 rounded-xl border border-white/10 bg-[#121826] px-5 py-3 text-right font-mono-num text-2xl font-black text-white sm:text-3xl">
                {currentQuestion.terms.map((t, i) => (
                  <div key={i} className={t < 0 ? 'text-sky-300' : 'text-amber-50'}>
                    {i === 0 ? t : t < 0 ? `- ${Math.abs(t)}` : `+ ${t}`}
                  </div>
                ))}
              </div>
            ) : (
              <div className="font-mono-num my-4 text-3xl font-black tracking-wide text-white sm:text-4xl">
                {currentQuestion.expression}
              </div>
            )}
          </div>

          {!lastFeedback ? (
            <TactileNumpad value={input} onChange={setInput} onSubmit={handleSubmit} />
          ) : (
            <div className="space-y-4 animate-pop-in">
              <div
                className={`flex items-center justify-between rounded-2xl border p-4 ${
                  lastFeedback.correct
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                    : 'border-rose-400/40 bg-rose-500/15 text-rose-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  {lastFeedback.correct ? (
                    <CheckCircle2 className="h-8 w-8 text-emerald-400" />
                  ) : (
                    <XCircle className="h-8 w-8 text-rose-400" />
                  )}
                  <div>
                    <div className="text-base font-black">
                      {lastFeedback.correct
                        ? `正解！（${(lastFeedback.ms / 1000).toFixed(1)}秒）`
                        : '不正解… 3Dお手本で運指をチェック！'}
                    </div>
                    <div className="font-mono-num text-xs opacity-90">
                      正解：{lastFeedback.question.answer}　／　入力：{lastFeedback.userAnswer}
                    </div>
                  </div>
                </div>

                {!inspectQuestion && (
                  <button
                    type="button"
                    onClick={() => setInspectQuestion(lastFeedback.question)}
                    className="btn-game btn-slate inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold"
                  >
                    <Eye className="h-3.5 w-3.5" /> 3Dお手本
                  </button>
                )}
              </div>

              {inspectQuestion && (
                <div className="rounded-2xl border border-amber-400/25 bg-[#101624] p-3">
                  <TutorialPlayer
                    demo={{
                      title: 'この問題の3D運指お手本',
                      description: '手元の巴そろばんと見比べながら1手ずつ確認しましょう。',
                      initialValue: 0,
                      operations: inspectQuestion.terms,
                      mode: inspectQuestion.mode || 'arithmetic',
                      operands: inspectQuestion.operands,
                      expressionLabel: `${inspectQuestion.expression} = ${inspectQuestion.answer}`,
                    }}
                    viewportClassName="h-[220px] sm:h-[260px]"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleAdvance}
                className="btn-game btn-amber flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-black"
              >
                {qIdx + 1 < questions.length ? '次の問題へ' : '結果発表へ'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================================================
  // DRILL SUMMARY VIEW
  // ==================================================
  const score = records.filter((r) => r.correct).length;
  const avgSec = (
    records.reduce((s, r) => s + r.ms, 0) /
    Math.max(1, records.length) /
    1000
  ).toFixed(1);

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-pop-in">
      <div className="game-panel-amber rounded-3xl p-6 text-center">
        <div className="text-xs font-bold text-amber-300">ドリル完了！お疲れさまでした</div>
        <h3 className="mt-1 font-mono-num text-3xl font-black text-white sm:text-4xl">
          {score} / {records.length} 問正解
        </h3>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl bg-black/35 p-3">
            <div className="text-[11px] text-slate-400">平均タイム</div>
            <div className="font-mono-num text-lg font-black text-sky-300">{avgSec}秒</div>
          </div>
          <div className="rounded-2xl bg-black/35 p-3">
            <div className="text-[11px] text-slate-400">最大コンボ</div>
            <div className="font-mono-num text-lg font-black text-orange-300">{maxCombo}</div>
          </div>
          <div className="rounded-2xl bg-black/35 p-3">
            <div className="text-[11px] text-slate-400">獲得ポイント</div>
            <div className="font-mono-num text-lg font-black text-amber-300">
              +{earnedSummary?.pointsEarned || 0} PT
            </div>
          </div>
          <div className="rounded-2xl bg-black/35 p-3">
            <div className="text-[11px] text-slate-400">水やりしずく</div>
            <div className="font-mono-num text-lg font-black text-emerald-300">
              💧+{earnedSummary?.dropsEarned || 0}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={() => startDrill(selectedCat)}
            className="btn-game btn-amber inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-black"
          >
            <RotateCcw className="h-4 w-4" /> もう1セット弾く
          </button>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="btn-game btn-slate rounded-xl px-5 py-3 text-sm font-bold"
          >
            別のドリルを選ぶ
          </button>
        </div>
      </div>

      {/* Review List with instant 3D playback */}
      <div className="game-panel rounded-2xl p-4 sm:p-5">
        <h4 className="mb-3 text-sm font-extrabold text-white">回答ふりかえり（3Dでお手本再生）</h4>
        <div className="space-y-2">
          {records.map((r, i) => (
            <div
              key={r.question.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#141a28] px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5">
                {r.correct ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-400" />
                )}
                <span className="font-mono-num text-xs font-bold text-slate-400">#{i + 1}</span>
                <span className="font-mono-num text-sm font-bold text-white">
                  {r.question.expression} = {r.question.answer}
                </span>
                {!r.correct && (
                  <span className="text-xs text-rose-300">（入力: {r.userAnswer}）</span>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  setInspectQuestion(inspectQuestion?.id === r.question.id ? null : r.question)
                }
                className="btn-game btn-slate inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold"
              >
                <Eye className="h-3.5 w-3.5" /> 3D手順
              </button>
            </div>
          ))}
        </div>

        {inspectQuestion && (
          <div className="mt-4 rounded-2xl border border-amber-400/30 bg-[#101624] p-3">
            <TutorialPlayer
              demo={{
                title: 'ふりかえり3Dお手本',
                description: '正しい運指・手順を確認できます。',
                initialValue: 0,
                operations: inspectQuestion.terms,
                mode: inspectQuestion.mode || 'arithmetic',
                operands: inspectQuestion.operands,
                expressionLabel: `${inspectQuestion.expression} = ${inspectQuestion.answer}`,
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
