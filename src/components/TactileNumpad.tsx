import React, { useEffect } from 'react';
import { soundEngine } from '../utils/sound';
import { Check, Delete } from 'lucide-react';

interface TactileNumpadProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  submitLabel?: string;
  placeholder?: string;
}

/**
 * Dual PC + Smartphone answer input:
 * - On PC: listens directly to keyboard 0-9, Backspace, Escape, Enter (no focus fighting!)
 * - On Mobile & Touch: large, crisp game-style tactile numpad so the OS keyboard never obscures the soroban!
 */
export const TactileNumpad: React.FC<TactileNumpadProps> = ({
  value,
  onChange,
  onSubmit,
  disabled = false,
  submitLabel = '回答する',
  placeholder = '巴そろばんの答えを入力',
}) => {
  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      // Avoid hijacking if user is typing in an input/textarea elsewhere
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        if (value.length < 9) {
          soundEngine.playUiTap();
          onChange(value === '0' ? e.key : value + e.key);
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        soundEngine.playUiTap();
        onChange(value.slice(0, -1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        soundEngine.playUiTap();
        onChange('');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (value.length > 0) {
          onSubmit();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [value, onChange, onSubmit, disabled]);

  const appendDigit = (d: string) => {
    if (disabled || value.length >= 9) return;
    soundEngine.playUiTap();
    onChange(value === '0' ? d : value + d);
  };

  const handleBackspace = () => {
    if (disabled) return;
    soundEngine.playUiTap();
    onChange(value.slice(0, -1));
  };

  const handleClear = () => {
    if (disabled) return;
    soundEngine.playUiTap();
    onChange('');
  };

  return (
    <div className="space-y-2.5">
      {/* Answer Display Box */}
      <div className="flex items-center justify-between rounded-xl border border-amber-400/35 bg-[#0c1019] px-4 py-3 shadow-inner">
        <span className="text-xs font-bold text-slate-400">答え</span>
        <div
          className={`font-mono-num text-right text-2xl font-black tracking-wider sm:text-3xl ${
            value ? 'text-amber-200' : 'text-slate-600'
          }`}
        >
          {value || <span className="text-sm font-medium">{placeholder}</span>}
        </div>
      </div>

      {/* Tactile Numpad Grid */}
      <div className="grid grid-cols-3 gap-2">
        {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => appendDigit(d)}
            className="btn-game btn-slate font-mono-num rounded-xl py-3 text-xl font-extrabold disabled:opacity-40 sm:py-3.5"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={handleClear}
          className="btn-game btn-slate rounded-xl py-3 text-xs font-extrabold text-slate-300 disabled:opacity-40 sm:py-3.5"
        >
          クリア
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => appendDigit('0')}
          className="btn-game btn-slate font-mono-num rounded-xl py-3 text-xl font-extrabold disabled:opacity-40 sm:py-3.5"
        >
          0
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={handleBackspace}
          className="btn-game btn-slate flex items-center justify-center rounded-xl py-3 text-slate-200 disabled:opacity-40 sm:py-3.5"
          aria-label="1文字消す"
        >
          <Delete className="h-5 w-5" />
        </button>
      </div>

      <button
        type="button"
        disabled={disabled || value.length === 0}
        onClick={onSubmit}
        className="btn-game btn-amber flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-black disabled:opacity-40 sm:text-base"
      >
        <Check className="h-5 w-5 stroke-[3]" />
        {submitLabel}
        <span className="hidden text-xs font-bold opacity-75 sm:inline">（Enter）</span>
      </button>
    </div>
  );
};
