import React, { useMemo, useState } from 'react';
import { CHAPTERS, LESSONS } from '../data/lessons';
import { LessonDef, LessonQuizQuestion, RuleTag, UserSaveData } from '../types';
import { soundEngine } from '../utils/sound';
import { TactileNumpad } from './TactileNumpad';
import { TutorialPlayer } from './TutorialPlayer';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  Hand,
  Sparkles,
  Star,
  Target,
  XCircle,
} from 'lucide-react';

interface LessonsViewProps {
  data: UserSaveData;
  initialLessonId?: string | null;
  onCompleteLesson: (
    lessonId: string,
    accuracy: number,
    avgMs: number,
    basePoints: number,
    baseXp: number,
    ruleResults: { tags: RuleTag[]; correct: boolean; ms: number }[]
  ) => { earnedPoints: number; earnedDrops: number; isFirstClear: boolean };
}

export const LessonsView: React.FC<LessonsViewProps> = ({
  data,
  initialLessonId = null,
  onCompleteLesson,
}) => {
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(initialLessonId);
  const [mode, setMode] = useState<'learn' | 'quiz' | 'result'>('learn');
  const [demoIdx, setDemoIdx] = useState<number>(0);

  // Quiz state (Real physical Tomoe soroban!)
  const [questions, setQuestions] = useState<LessonQuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState<number>(0);
  const [answerInput, setAnswerInput] = useState<string>('');
  const [qStartMs, setQStartMs] = useState<number>(Date.now());
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    expected: number;
    userAnswer: number;
    showDemo: boolean;
  } | null>(null);
  const [results, setResults] = useState<{ tags: RuleTag[]; correct: boolean; ms: number }[]>([]);
  const [summaryReward, setSummaryReward] = useState<{
    accuracy: number;
    avgMs: number;
    earnedPoints: number;
    earnedDrops: number;
    isFirstClear: boolean;
  } | null>(null);

  const selectedLesson: LessonDef | null = useMemo(
    () => LESSONS.find((l) => l.id === selectedLessonId) || null,
    [selectedLessonId]
  );

  const openLesson = (lesson: LessonDef) => {
    soundEngine.playUiTap();
    setSelectedLessonId(lesson.id);
    setMode('learn');
    setDemoIdx(0);
    setFeedback(null);
    setSummaryReward(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startQuiz = () => {
    if (!selectedLesson) return;
    soundEngine.playSweepClear();
    const qs = selectedLesson.quizGenerator();
    setQuestions(qs);
    setQIdx(0);
    setAnswerInput('');
    setResults([]);
    setFeedback(null);
    setQStartMs(Date.now());
    setMode('quiz');
  };

  const handleSubmitQuizAnswer = () => {
    const q = questions[qIdx];
    if (!q || !answerInput) return;
    const num = Number(answerInput);
    const ms = Math.max(400, Date.now() - qStartMs);
    const isCorrect = num === q.answer;
    if (isCorrect) {
      soundEngine.playCorrect(results.filter((r) => r.correct).length + 1);
    } else {
      soundEngine.playWrong();
    }
    setResults((prev) => [...prev, { tags: q.ruleTags, correct: isCorrect, ms }]);
    setFeedback({
      correct: isCorrect,
      expected: q.answer,
      userAnswer: num,
      showDemo: !isCorrect,
    });
  };

  const handleNextQuestion = () => {
    if (!selectedLesson) return;
    if (qIdx + 1 < questions.length) {
      setQIdx(qIdx + 1);
      setAnswerInput('');
      setFeedback(null);
      setQStartMs(Date.now());
      soundEngine.playUiTap();
    } else {
      const correctCount = results.filter((r) => r.correct).length;
      const accuracy = Math.round((correctCount / questions.length) * 100);
      const avgMs = Math.round(results.reduce((sum, r) => sum + r.ms, 0) / Math.max(1, results.length));
      const reward = onCompleteLesson(
        selectedLesson.id,
        accuracy,
        avgMs,
        selectedLesson.pointsReward,
        selectedLesson.xpReward,
        results
      );
      setSummaryReward({ accuracy, avgMs, ...reward });
      if (accuracy >= 60) {
        soundEngine.playFanfare();
      }
      setMode('result');
    }
  };

  const completedCount = Object.values(data.lessonProgress).filter((p) => p.completed).length;

  // ==================================================
  // LESSON ROADMAP VIEW (32 lessons across 8 chapters)
  // ==================================================
  if (!selectedLesson) {
    return (
      <div className="space-y-5">
        <div className="game-panel-amber flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div>
            <div className="text-xs font-bold tracking-wider text-amber-300">
              入門〜上級・エアそろばん全32ステージ
            </div>
            <h2 className="mt-0.5 text-lg font-black text-white sm:text-xl">
              巴そろばん レッスンロードマップ
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              すべてのステージが解放済み。基本から順にコツコツ進めるのも、気になる技を先に覗くのも自由です！
            </p>
          </div>
          <div className="rounded-xl border border-amber-400/30 bg-black/35 px-4 py-2 text-center">
            <div className="text-[11px] font-bold text-slate-400">クリア進捗</div>
            <div className="font-mono-num text-xl font-black text-amber-300">
              {completedCount} <span className="text-sm text-slate-400">/ {LESSONS.length}</span>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          {CHAPTERS.map((ch) => {
            const chDone = ch.lessons.filter((l) => data.lessonProgress[l.id]?.completed).length;
            return (
              <section key={ch.chapter} className="game-panel rounded-2xl p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <h3 className="text-sm font-extrabold text-amber-200 sm:text-base">{ch.title}</h3>
                  <span className="rounded-full bg-white/5 px-2.5 py-0.5 font-mono-num text-xs font-bold text-slate-300">
                    {chDone} / {ch.lessons.length} クリア
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {ch.lessons.map((lesson) => {
                    const prog = data.lessonProgress[lesson.id];
                    const done = prog?.completed;
                    const stars = prog?.stars || 0;

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => openLesson(lesson)}
                        className={`group flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                          done
                            ? 'border-emerald-500/35 bg-gradient-to-b from-emerald-950/35 to-[#141b29] hover:border-emerald-400/60'
                            : 'border-white/10 bg-[#151c2c] hover:border-amber-400/45 hover:bg-[#1a2336]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-mono-num rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-extrabold text-amber-300">
                              STAGE {lesson.order}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                lesson.difficulty === '入門'
                                  ? 'bg-sky-500/20 text-sky-300'
                                  : lesson.difficulty === '初級'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : lesson.difficulty === '中級'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : lesson.difficulty === '上級'
                                  ? 'bg-orange-500/20 text-orange-300'
                                  : 'bg-fuchsia-500/20 text-fuchsia-300'
                              }`}
                            >
                              {lesson.difficulty}
                            </span>
                          </div>
                          <div className="mt-2 text-sm font-extrabold text-white group-hover:text-amber-200">
                            {lesson.title}
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-400">{lesson.subtitle}</p>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3].map((st) => (
                              <Star
                                key={st}
                                className={`h-3.5 w-3.5 ${
                                  st <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                          {done ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" /> クリア済
                            </span>
                          ) : (
                            <span className="font-mono-num text-[11px] font-extrabold text-amber-300">
                              +{lesson.pointsReward} PT
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================================================
  // ACTIVE LESSON DETAIL (3D TUTORIAL + REAL SOROBAN QUIZ)
  // ==================================================
  const nextLesson = LESSONS.find((l) => l.order === selectedLesson.order + 1) || null;
  const activeDemo = selectedLesson.demos[demoIdx] || selectedLesson.demos[0];

  return (
    <div className="space-y-4 animate-pop-in">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiTap();
            setSelectedLessonId(null);
          }}
          className="btn-game btn-slate inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          レッスン一覧へ
        </button>

        <div className="flex items-center gap-1.5 rounded-xl bg-black/35 p-1">
          <button
            type="button"
            onClick={() => setMode('learn')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              mode === 'learn' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" /> 3D運指解説
          </button>
          <button
            type="button"
            onClick={startQuiz}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              mode !== 'learn' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Target className="h-3.5 w-3.5" /> 実物テスト
          </button>
        </div>
      </div>

      {/* Lesson Title Header */}
      <div className="game-panel-amber rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-300">
          <span>STAGE {selectedLesson.order}</span>
          <span>•</span>
          <span>{selectedLesson.chapterTitle}</span>
        </div>
        <h2 className="mt-1 text-lg font-black text-white sm:text-2xl">{selectedLesson.title}</h2>
        <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">{selectedLesson.subtitle}</p>
      </div>

      {/* MODE: LEARN (3D Tomoe Tutorial + Points) */}
      {mode === 'learn' && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {/* Demo Switcher Tabs */}
            {selectedLesson.demos.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {selectedLesson.demos.map((d, i) => (
                  <button
                    key={d.title}
                    type="button"
                    onClick={() => {
                      setDemoIdx(i);
                      soundEngine.playUiTap();
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      i === demoIdx
                        ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                        : 'border-white/10 bg-[#151b28] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    お手本 {i + 1}: {d.title}
                  </button>
                ))}
              </div>
            )}

            <div className="game-panel rounded-2xl p-3.5 sm:p-4">
              <p className="mb-3 text-xs text-slate-300 sm:text-sm">{activeDemo.description}</p>
              <TutorialPlayer demo={activeDemo} />
            </div>
          </div>

          <div className="space-y-4 lg:col-span-4">
            <div className="game-panel rounded-2xl p-4">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-amber-200">
                <Sparkles className="h-4 w-4 text-amber-400" />
                このレッスンのポイント
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                {selectedLesson.summaryPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 font-mono-num text-[11px] font-black text-amber-300">
                      {i + 1}
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="game-panel-jade rounded-2xl p-4">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-200">
                <Hand className="h-4 w-4 text-emerald-400" />
                師範の運指アドバイス
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-emerald-50/90 sm:text-sm">
                {selectedLesson.fingerTip}
              </p>
            </div>

            <div className="game-panel rounded-2xl p-4 text-center">
              <div className="text-xs font-bold text-slate-300">
                手元の巴そろばんで試してみよう！
              </div>
              <div className="mt-1 text-[11px] text-amber-300">
                初回クリア報酬：+{selectedLesson.pointsReward} PT ＆ 💧+2
              </div>
              <button
                type="button"
                onClick={startQuiz}
                className="btn-game btn-jade mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-black"
              >
                実物そろばんテストへ挑戦
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE: REAL SOROBAN MINI-QUIZ */}
      {mode === 'quiz' && questions[qIdx] && (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="game-panel rounded-2xl p-4 sm:p-6">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-300">
                手元の巴そろばんで計算して入力！
              </span>
              <span className="font-mono-num">
                問題 {qIdx + 1} / {questions.length}
              </span>
            </div>

            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                style={{ width: `${((qIdx + (feedback ? 1 : 0)) / questions.length) * 100}%` }}
              />
            </div>

            {/* Big Readable Expression */}
            <div className="my-6 rounded-2xl border border-white/10 bg-[#0d121d] px-4 py-6 text-center">
              <div className="text-xs font-bold text-slate-400">ご破算にして、次の計算を弾こう</div>
              <div className="font-mono-num mt-2 text-3xl font-black tracking-wide text-white sm:text-4xl">
                {questions[qIdx].expression}
              </div>
            </div>

            {!feedback ? (
              <TactileNumpad
                value={answerInput}
                onChange={setAnswerInput}
                onSubmit={handleSubmitQuizAnswer}
              />
            ) : (
              <div className="space-y-4 animate-pop-in">
                <div
                  className={`flex items-center justify-between rounded-2xl border p-4 ${
                    feedback.correct
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                      : 'border-rose-400/40 bg-rose-500/15 text-rose-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {feedback.correct ? (
                      <CheckCircle2 className="h-8 w-8 text-emerald-400" />
                    ) : (
                      <XCircle className="h-8 w-8 text-rose-400" />
                    )}
                    <div>
                      <div className="text-base font-black">
                        {feedback.correct ? 'お見事！正解です！' : '惜しい！手順を3Dで確認しよう'}
                      </div>
                      <div className="font-mono-num text-xs opacity-90">
                        正解：{feedback.expected}　／　あなたの回答：{feedback.userAnswer}
                      </div>
                    </div>
                  </div>

                  {!feedback.showDemo && (
                    <button
                      type="button"
                      onClick={() => setFeedback({ ...feedback, showDemo: true })}
                      className="btn-game btn-slate inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold"
                    >
                      <Eye className="h-3.5 w-3.5" /> 3Dお手本
                    </button>
                  )}
                </div>

                {feedback.showDemo && (
                  <div className="rounded-2xl border border-amber-400/25 bg-[#111726] p-3">
                    <TutorialPlayer
                      demo={{
                        title: '正解の運指お手本',
                        description: 'この問題の正しい珠の動かし方を確認できます。',
                        initialValue: 0,
                        operations: questions[qIdx].terms,
                        mode: questions[qIdx].mode || 'arithmetic',
                        operands: questions[qIdx].operands,
                        expressionLabel: `${questions[qIdx].expression} = ${questions[qIdx].answer}`,
                      }}
                      viewportClassName="h-[220px] sm:h-[260px]"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="btn-game btn-amber flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-black"
                >
                  {qIdx + 1 < questions.length ? '次の問題へ' : '結果を見る'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE: RESULT */}
      {mode === 'result' && summaryReward && (
        <div className="mx-auto max-w-lg animate-pop-in">
          <div className="game-panel-amber rounded-3xl p-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
              <Award className="h-9 w-9" />
            </div>
            <h3 className="mt-3 text-2xl font-black text-white">
              {summaryReward.accuracy >= 60 ? 'ステージクリア！' : 'ナイスチャレンジ！'}
            </h3>
            <p className="mt-1 text-xs text-slate-300">
              {summaryReward.isFirstClear
                ? '初クリアボーナス獲得！箱庭の植物に水をあげに行こう！'
                : '反復練習で指の記憶がさらに研ぎ澄まされました！'}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-black/35 p-3">
                <div className="text-[11px] text-slate-400">正答率</div>
                <div className="font-mono-num mt-1 text-xl font-black text-emerald-300">
                  {summaryReward.accuracy}%
                </div>
              </div>
              <div className="rounded-2xl bg-black/35 p-3">
                <div className="text-[11px] text-slate-400">獲得PT</div>
                <div className="font-mono-num mt-1 text-xl font-black text-amber-300">
                  +{summaryReward.earnedPoints}
                </div>
              </div>
              <div className="rounded-2xl bg-black/35 p-3">
                <div className="text-[11px] text-slate-400">しずく</div>
                <div className="font-mono-num mt-1 text-xl font-black text-sky-300">
                  💧+{summaryReward.earnedDrops}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={startQuiz}
                className="btn-game btn-slate flex-1 rounded-xl py-3 text-sm font-bold"
              >
                もう一回挑戦
              </button>
              {nextLesson ? (
                <button
                  type="button"
                  onClick={() => openLesson(nextLesson)}
                  className="btn-game btn-amber flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-black"
                >
                  次のステージへ
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedLessonId(null)}
                  className="btn-game btn-jade flex-1 rounded-xl py-3 text-sm font-black"
                >
                  ロードマップへ戻る
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
