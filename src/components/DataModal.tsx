import React, { useRef, useState } from 'react';
import { AppSettings, UserSaveData } from '../types';
import { Download, RotateCcw, Upload, Volume2, X } from 'lucide-react';

interface DataModalProps {
  open: boolean;
  onClose: () => void;
  data: UserSaveData;
  onExportJson: () => void;
  onImportJson: (raw: string) => { ok: boolean; error?: string };
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetAll: () => void;
}

export const DataModal: React.FC<DataModalProps> = ({
  open,
  onClose,
  data,
  onExportJson,
  onImportJson,
  onUpdateSettings,
  onResetAll,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result || ''));
      if (!res.ok) {
        setImportError(res.error || '読み込みエラー');
      } else {
        setImportError(null);
        onClose();
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="game-panel animate-pop-in max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="text-base font-black text-white sm:text-lg">設定 ＆ データ管理（JSON出力）</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Audio & Reading Speed */}
        <div className="mt-4 space-y-3">
          <div className="text-xs font-extrabold text-amber-300">サウンド・読み上げ設定</div>
          <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#121826] px-3.5 py-2.5 text-xs font-bold text-slate-200">
            <span className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-amber-400" />
              そろばんの珠音・効果音
            </span>
            <input
              type="checkbox"
              checked={data.settings.soundEnabled}
              onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
              className="h-4 w-4 accent-amber-500"
            />
          </label>

          <div className="rounded-xl border border-white/10 bg-[#121826] px-3.5 py-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
              <span>読み上げ算の速度</span>
              <span className="font-mono-num text-amber-300">{data.settings.speechRate.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.6}
              step={0.1}
              value={data.settings.speechRate}
              onChange={(e) => onUpdateSettings({ speechRate: Number(e.target.value) })}
              className="mt-2 w-full accent-amber-500"
            />
          </div>
        </div>

        {/* JSON Export & Import */}
        <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
          <div className="text-xs font-extrabold text-sky-300">セーブデータ JSON エクスポート / インポート</div>
          <p className="text-xs leading-relaxed text-slate-400">
            学習履歴・段位XP・苦手分析・箱庭の植物や配置など全データをいつでもJSONファイルで保存でき、PCとスマホ間の引っ越しにも使えます。
          </p>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={onExportJson}
              className="btn-game btn-amber flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-black"
            >
              <Download className="h-4 w-4" />
              JSONをダウンロード
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-game btn-slate flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold"
            >
              <Upload className="h-4 w-4" />
              JSONから復元
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {importError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {importError}
            </div>
          )}
        </div>

        {/* Reset */}
        <div className="mt-5 border-t border-white/10 pt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              全データを初期化（ご破算）
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-950/35 p-3">
              <span className="text-xs font-bold text-rose-200">本当に初期化しますか？</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-white/10 px-3 py-1 text-xs font-bold text-slate-200"
                >
                  キャンセル
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-black text-white"
                >
                  初期化する
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
