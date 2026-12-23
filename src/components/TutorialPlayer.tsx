import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildArithmeticSteps,
  buildDivideDemoSteps,
  buildGohasanSteps,
  buildMultiplyDemoSteps,
  getActiveRodRange,
  numberToRods,
} from '../engine/sorobanSteps';
import { LessonDemo, SorobanStep } from '../types';
import { soundEngine } from '../utils/sound';
import { Soroban3D } from './Soroban3D';
import {
  ChevronLeft,
  ChevronRight,
  Hand,
  Pause,
  Play,
  Repeat,
  RotateCcw,
} from 'lucide-react';

interface TutorialPlayerProps {
  demo: LessonDemo;
  /** Optional custom height for the 3D viewport */
  viewportClassName?: string;
  /** Auto-start playback when demo changes */
  autoPlay?: boolean;
}

export const TutorialPlayer: React.FC<TutorialPlayerProps> = ({
  demo,
  viewportClassName = 'h-[240px] sm:h-[300px]',
  autoPlay = false,
}) => {
  const steps: SorobanStep[] = useMemo(() => {
    if (demo.mode === 'gohasan') return buildGohasanSteps();
    if (demo.mode === 'multiply' && demo.operands) {
      return buildMultiplyDemoSteps(demo.operands[0], demo.operands[1]);
    }
    if (demo.mode === 'divide' && demo.operands) {
      return buildDivideDemoSteps(demo.operands[0], demo.operands[1]);
    }
    return buildArithmeticSteps(demo.initialValue, demo.operations);
  }, [demo]);

  const initialRods = useMemo(() => {
    if (steps.length > 0) return steps[0].beforeRods;
    return numberToRods(demo.initialValue);
  }, [steps, demo.initialValue]);

  const focusRange = useMemo(() => getActiveRodRange(steps, initialRods), [steps, initialRods]);

  // stepIndex: -1 = initial state (before step 0), 0..steps.length-1 = step active
  const [stepIndex, setStepIndex] = useState<number>(steps.length > 0 ? 0 : -1);
  const [progress, setProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [speed, setSpeed] = useState<number>(1.0);
  const [loop, setLoop] = useState<boolean>(false);

  const rafRef = useRef<number>(0);
  const soundPlayedStepRef = useRef<string | null>(null);

  // Reset whenever demo changes
  useEffect(() => {
    setStepIndex(steps.length > 0 ? 0 : -1);
    setProgress(0);
    setIsPlaying(autoPlay);
    soundPlayedStepRef.current = null;
  }, [demo, steps.length, autoPlay]);

  // Animate step progress cleanly
  useEffect(() => {
    if (stepIndex < 0 || stepIndex >= steps.length) return;
    const currentStep = steps[stepIndex];

    let startTs: number | null = null;
    const moveDuration = 720 / speed; // smooth bead glide
    const holdDuration = 1250 / speed; // pause so learner can mirror on physical Tomoe soroban

    if (!isPlaying) {
      // Animate just the current step once when manually stepping
      let manualStart: number | null = null;
      const runManual = (ts: number) => {
        if (manualStart === null) {
          manualStart = ts;
          if (soundPlayedStepRef.current !== currentStep.id) {
            soundPlayedStepRef.current = currentStep.id;
            if (currentStep.finger === 'sweep') {
              soundEngine.playSweepClear();
            } else {
              soundEngine.playBeadClick(currentStep.finger === 'thumb' ? 0.5 : -0.4);
            }
          }
        }
        const dt = ts - manualStart;
        const p = Math.min(1, dt / (520 / speed));
        setProgress(p);
        if (p < 1) {
          rafRef.current = requestAnimationFrame(runManual);
        }
      };
      rafRef.current = requestAnimationFrame(runManual);
      return () => cancelAnimationFrame(rafRef.current);
    }

    // Auto-playing through all steps
    const tick = (ts: number) => {
      if (startTs === null) {
        startTs = ts;
        if (soundPlayedStepRef.current !== currentStep.id) {
          soundPlayedStepRef.current = currentStep.id;
          if (currentStep.finger === 'sweep') {
            soundEngine.playSweepClear();
          } else {
            soundEngine.playBeadClick(currentStep.finger === 'thumb' ? 0.5 : -0.4);
          }
        }
      }
      const elapsed = ts - startTs;
      const p = Math.min(1, elapsed / moveDuration);
      setProgress(p);

      if (elapsed < moveDuration + holdDuration) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        // Advance to next step
        if (stepIndex + 1 < steps.length) {
          soundPlayedStepRef.current = null;
          setStepIndex(stepIndex + 1);
          setProgress(0);
        } else if (loop) {
          soundPlayedStepRef.current = null;
          setStepIndex(0);
          setProgress(0);
        } else {
          setIsPlaying(false);
        }
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [stepIndex, isPlaying, speed, loop, steps]);

  const currentStep = stepIndex >= 0 && stepIndex < steps.length ? steps[stepIndex] : null;

  const handlePrev = () => {
    setIsPlaying(false);
    soundPlayedStepRef.current = null;
    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
      setProgress(0);
    } else {
      setStepIndex(-1);
      setProgress(1);
      soundEngine.playUiTap();
    }
  };

  const handleNext = () => {
    setIsPlaying(false);
    soundPlayedStepRef.current = null;
    if (stepIndex + 1 < steps.length) {
      setStepIndex(stepIndex + 1);
      setProgress(0);
    }
  };

  const handleTogglePlay = () => {
    if (!isPlaying) {
      if (stepIndex < 0 || (stepIndex === steps.length - 1 && progress >= 1)) {
        soundPlayedStepRef.current = null;
        setStepIndex(0);
        setProgress(0);
      }
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  };

  const handleRestart = () => {
    setIsPlaying(false);
    soundPlayedStepRef.current = null;
    setStepIndex(steps.length > 0 ? 0 : -1);
    setProgress(0);
    soundEngine.playSweepClear();
  };

  const expressionDisplay =
    demo.expressionLabel ||
    (demo.initialValue === 0
      ? demo.operations
          .map((op, i) => (i === 0 ? `${op}` : op >= 0 ? ` + ${op}` : ` - ${Math.abs(op)}`))
          .join('')
      : `${demo.initialValue}` +
        demo.operations.map((op) => (op >= 0 ? ` + ${op}` : ` - ${Math.abs(op)}`)).join(''));

  return (
    <div className="space-y-3">
      {/* Expression Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3.5 py-2">
        <div>
          <div className="text-[11px] font-bold tracking-wider text-amber-400/90 uppercase">
            3D お手本チュートリアル
          </div>
          <div className="font-mono-num text-lg font-extrabold text-amber-100 sm:text-xl">
            {expressionDisplay}
            {currentStep && (
              <span className="ml-3 text-sm font-bold text-emerald-300">
                → 盤面: {currentStep.afterValue}
              </span>
            )}
          </div>
        </div>
        <div className="text-right text-xs text-slate-300">
          ステップ{' '}
          <span className="font-mono-num font-bold text-amber-300">
            {Math.max(0, stepIndex + 1)}
          </span>{' '}
          / {steps.length}
        </div>
      </div>

      {/* 3D Tomoe Soroban Viewport */}
      <Soroban3D
        rods={initialRods}
        activeStep={currentStep}
        stepProgress={progress}
        focusRange={focusRange}
        showFingerGuides={true}
        className={viewportClassName}
      />

      {/* Playback Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#131926] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRestart}
            className="btn-game btn-slate rounded-lg p-2"
            title="最初に戻す"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handlePrev}
            disabled={stepIndex <= -1}
            className="btn-game btn-slate rounded-lg p-2 disabled:opacity-40"
            title="1手戻る"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleTogglePlay}
            className="btn-game btn-amber flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isPlaying ? '一時停止' : 'お手本再生'}
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={stepIndex >= steps.length - 1}
            className="btn-game btn-slate rounded-lg p-2 disabled:opacity-40"
            title="1手進む"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {[0.5, 1.0, 1.5].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSpeed(s);
                soundEngine.playUiTap();
              }}
              className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
                speed === s
                  ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                  : 'bg-white/5 text-slate-400 hover:text-slate-200'
              }`}
            >
              {s}x
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setLoop((l) => !l);
              soundEngine.playUiTap();
            }}
            className={`rounded-lg p-1.5 transition ${
              loop
                ? 'bg-emerald-500/25 text-emerald-300 ring-1 ring-emerald-400/50'
                : 'bg-white/5 text-slate-400 hover:text-slate-200'
            }`}
            title="ループ再生"
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Synchronized Finger & Order Step Script Card */}
      {currentStep ? (
        <div className="rounded-xl border border-amber-400/25 bg-gradient-to-r from-[#1c2334] to-[#161c2a] p-3.5">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-xs font-black text-slate-950">
              {currentStep.stepNumber}
            </span>
            <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono-num text-xs font-bold text-amber-200">
              {currentStep.termLabel}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold ${
                currentStep.finger === 'thumb'
                  ? 'bg-amber-500/20 text-amber-300'
                  : currentStep.finger === 'index'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
              {currentStep.fingerLabel}
            </span>
          </div>
          <div className="text-sm font-bold text-white sm:text-base">{currentStep.title}</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
            {currentStep.detail}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-[#151b28] p-3.5 text-xs text-slate-300">
          ご破算（0）の状態です。「お手本再生」または「1手進む」を押して、手元の巴そろばんで一緒に弾いてみましょう。
        </div>
      )}

      {/* Compact Step Timeline Pills */}
      {steps.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {steps.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                soundPlayedStepRef.current = null;
                setStepIndex(idx);
                setProgress(0);
              }}
              className={`rounded-lg border px-2.5 py-1 text-left text-[11px] font-bold transition ${
                idx === stepIndex
                  ? 'border-amber-400 bg-amber-500/25 text-amber-100 shadow-sm'
                  : idx < stepIndex
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300/90'
                  : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-slate-200'
              }`}
            >
              {'①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳'[idx] || `${idx + 1}.`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
