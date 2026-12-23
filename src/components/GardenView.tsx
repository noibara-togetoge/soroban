import React, { useState } from 'react';
import { GARDEN_ITEMS, ITEM_BY_ID } from '../data/gardenItems';
import { GardenSlotState, StudyThemeId, UserSaveData } from '../types';
import { Terrarium3D } from './Terrarium3D';
import { Check, Droplets, Flower2, Lamp, Palette, ShieldCheck, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';

interface GardenViewProps {
  data: UserSaveData;
  onBuyItem: (itemId: string) => boolean;
  onPlaceItem: (slotIndex: number, itemId: string | null) => void;
  onWaterSlot: (slotIndex: number, usePointsFallback?: boolean) => { grew: boolean; stage: number };
  onSelectTheme: (themeId: StudyThemeId) => void;
}

export const GardenView: React.FC<GardenViewProps> = ({
  data,
  onBuyItem,
  onPlaceItem,
  onWaterSlot,
  onSelectTheme,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [shopTab, setShopTab] = useState<'plant' | 'decor' | 'theme'>('plant');
  const [waterBurstNonce, setWaterBurstNonce] = useState<number>(0);

  const currentSlot: GardenSlotState = data.gardenSlots[selectedSlot];
  const currentItem = currentSlot?.itemId ? ITEM_BY_ID[currentSlot.itemId] : null;

  const ownedPlaceables = data.ownedItems
    .map((id) => ITEM_BY_ID[id])
    .filter((it) => it && (it.category === 'plant' || it.category === 'decor'));

  const shopItems = GARDEN_ITEMS.filter((it) => it.category === shopTab);

  const handleWater = (usePoints: boolean) => {
    onWaterSlot(selectedSlot, usePoints);
    setWaterBurstNonce((n) => n + 1);
  };

  return (
    <div className="space-y-5">
      {/* Cozy Guilt-Free Philosophy Banner */}
      <div className="game-panel-jade flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-white sm:text-lg">
              マイペース箱庭「巴ボタニカル書斎」
            </h2>
            <p className="text-xs text-emerald-100/80 sm:text-sm">
              何日お休みしても植物は絶対に枯れません。そろばんを弾いた分だけ、少しずつ豊かに育ちます。
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-1.5 text-center">
            <div className="text-[10px] font-bold text-amber-300">珠ポイント</div>
            <div className="font-mono-num text-base font-black text-amber-200">{data.points} PT</div>
          </div>
          <div className="rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-1.5 text-center">
            <div className="text-[10px] font-bold text-sky-300">水やりしずく</div>
            <div className="font-mono-num text-base font-black text-sky-200">💧 {data.waterDrops}</div>
          </div>
        </div>
      </div>

      {/* 3D Interactive Garden + Selected Slot Inspector */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Terrarium3D
            slots={data.gardenSlots}
            selectedSlot={selectedSlot}
            onSelectSlot={setSelectedSlot}
            activeTheme={data.activeTheme}
            waterBurstNonce={waterBurstNonce}
          />
          {/* Quick Slot Selector Pills (great for mobile tapping!) */}
          <div className="mt-2.5 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {data.gardenSlots.map((slot) => {
              const it = slot.itemId ? ITEM_BY_ID[slot.itemId] : null;
              const active = slot.slotIndex === selectedSlot;
              return (
                <button
                  key={slot.slotIndex}
                  type="button"
                  onClick={() => setSelectedSlot(slot.slotIndex)}
                  className={`flex flex-col items-center justify-center rounded-xl border py-2 text-xs transition ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/20 text-white shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                      : 'border-white/10 bg-[#151b29] text-slate-400 hover:border-white/25'
                  }`}
                >
                  <span className="text-base">{it ? it.icon : '＋'}</span>
                  <span className="mt-0.5 text-[10px] font-bold">台座{slot.slotIndex + 1}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Slot Control Panel */}
        <div className="game-panel flex flex-col justify-between rounded-2xl p-4 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
                選択中：台座 {selectedSlot + 1}
              </span>
              {currentItem && (
                <button
                  type="button"
                  onClick={() => onPlaceItem(selectedSlot, null)}
                  className="flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  しまう
                </button>
              )}
            </div>

            {currentItem ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-3xl">
                    {currentItem.icon}
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-white">{currentItem.name}</div>
                    <div className="text-xs text-slate-400">{currentItem.description}</div>
                  </div>
                </div>

                {currentItem.category === 'plant' && currentItem.stages && (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/30 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-300">
                        成長段階 {currentSlot.stage + 1} / 4：{currentItem.stages[currentSlot.stage]}
                      </span>
                      {currentSlot.stage >= 3 ? (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                          <Sparkles className="h-3.5 w-3.5" /> 満開！
                        </span>
                      ) : (
                        <span className="font-mono-num text-slate-300">
                          次まで 💧 {currentSlot.waterProgress} / {currentItem.waterPerStage || 3}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-300"
                        style={{
                          width:
                            currentSlot.stage >= 3
                              ? '100%'
                              : `${Math.round((currentSlot.waterProgress / (currentItem.waterPerStage || 3)) * 100)}%`,
                        }}
                      />
                    </div>

                    {currentSlot.stage < 3 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={data.waterDrops < 1}
                          onClick={() => handleWater(false)}
                          className="btn-game btn-jade flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold disabled:opacity-40"
                        >
                          <Droplets className="h-4 w-4" />
                          しずくで水やり (残{data.waterDrops})
                        </button>
                        {data.waterDrops < 1 && (
                          <button
                            type="button"
                            disabled={data.points < 25}
                            onClick={() => handleWater(true)}
                            className="btn-game btn-amber flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold disabled:opacity-40"
                          >
                            25 PT で水やり
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-black/20 p-4 text-center text-xs text-slate-400">
                この台座は空いています。下の手持ちアイテムから飾るか、ショップで新しい植物・インテリアを購入してみましょう！
              </div>
            )}
          </div>

          {/* Owned Inventory Picker for this Slot */}
          <div className="mt-4 border-t border-white/10 pt-3">
            <div className="mb-2 text-xs font-bold text-slate-300">
              手持ちアイテムを台座 {selectedSlot + 1} に置く
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ownedPlaceables.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => onPlaceItem(selectedSlot, it.id)}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                    currentSlot.itemId === it.id
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                      : 'border-white/10 bg-white/5 text-slate-200 hover:border-amber-400/40'
                  }`}
                >
                  <span>{it.icon}</span>
                  <span>{it.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Point Shop */}
      <div className="game-panel rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-amber-400" />
            <h3 className="text-base font-extrabold text-white">ポイントショップ</h3>
          </div>
          <div className="flex gap-1.5 rounded-xl bg-black/35 p-1">
            {[
              { id: 'plant' as const, label: '植物', icon: Flower2 },
              { id: 'decor' as const, label: 'インテリア', icon: Lamp },
              { id: 'theme' as const, label: '書斎ライト', icon: Palette },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setShopTab(t.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    shopTab === t.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {shopItems.map((item) => {
            const owned = data.ownedItems.includes(item.id);
            const activeTheme = item.category === 'theme' && data.activeTheme === item.id;
            const canAfford = data.points >= item.price;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#151c2b] p-3.5 transition hover:border-amber-400/30"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/5 text-2xl">
                      {item.icon}
                    </span>
                    {owned ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                        <Check className="h-3 w-3" /> 所持済み
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono-num text-xs font-extrabold text-amber-300">
                        {item.price} PT
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 text-sm font-extrabold text-white">{item.name}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.description}</p>
                </div>

                <div className="mt-3 pt-2">
                  {item.category === 'theme' && owned ? (
                    <button
                      type="button"
                      onClick={() => onSelectTheme(item.id as StudyThemeId)}
                      className={`btn-game w-full rounded-xl py-2 text-xs font-extrabold ${
                        activeTheme ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50' : 'btn-slate'
                      }`}
                    >
                      {activeTheme ? '適用中' : 'この書斎にする'}
                    </button>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onPlaceItem(selectedSlot, item.id)}
                      className="btn-game btn-slate w-full rounded-xl py-2 text-xs font-bold"
                    >
                      台座 {selectedSlot + 1} に飾る
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyItem(item.id)}
                      className="btn-game btn-amber w-full rounded-xl py-2 text-xs font-extrabold disabled:opacity-40"
                    >
                      {canAfford ? `${item.price} PT で購入` : `あと ${item.price - data.points} PT`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
