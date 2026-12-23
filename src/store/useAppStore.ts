import { useCallback, useEffect, useState } from 'react';
import { ITEM_BY_ID } from '../data/gardenItems';
import {
  AppSettings,
  DrillCategory,
  GardenSlotState,
  RuleTag,
  StudyThemeId,
  UserSaveData,
} from '../types';
import { soundEngine } from '../utils/sound';

const STORAGE_KEY = 'tomoe_soroban_dojo_save_v1';

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDefaultSaveData(): UserSaveData {
  const slots: GardenSlotState[] = Array.from({ length: 8 }, (_, i) => ({
    slotIndex: i,
    itemId: i === 0 ? 'plant_kokedama' : null,
    stage: 0,
    waterProgress: 0,
  }));

  return {
    schemaVersion: 1,
    points: 60, // Friendly starter bonus so you can feel the garden/shop quickly!
    waterDrops: 3, // Enough for an immediate first watering!
    xp: 0,
    totalProblemsSolved: 0,
    totalCorrect: 0,
    bestCombo: 0,
    lastCheckInDate: null,
    activeDaysCount: 0,
    lessonProgress: {},
    ruleStats: {},
    recentHistory: [],
    ownedItems: ['plant_kokedama', 'theme_morning'],
    activeTheme: 'theme_morning',
    gardenSlots: slots,
    settings: {
      soundEnabled: true,
      speechEnabled: false,
      speechRate: 1.0,
      showFingerBadges: true,
      autoFocusActiveRods: true,
    },
  };
}

function loadSaveData(): UserSaveData {
  if (typeof window === 'undefined') return createDefaultSaveData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<UserSaveData>;
    const base = createDefaultSaveData();
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      gardenSlots:
        Array.isArray(parsed.gardenSlots) && parsed.gardenSlots.length === 8
          ? parsed.gardenSlots
          : base.gardenSlots,
      ownedItems: Array.isArray(parsed.ownedItems) ? parsed.ownedItems : base.ownedItems,
      lessonProgress: parsed.lessonProgress || {},
      ruleStats: parsed.ruleStats || {},
      recentHistory: Array.isArray(parsed.recentHistory) ? parsed.recentHistory : [],
    };
  } catch {
    return createDefaultSaveData();
  }
}

export function useAppStore() {
  const [data, setData] = useState<UserSaveData>(loadSaveData);
  const [toast, setToast] = useState<{ id: number; text: string; tone?: 'amber' | 'jade' | 'sky' } | null>(null);

  const notify = useCallback((text: string, tone: 'amber' | 'jade' | 'sky' = 'amber') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist to localStorage & sync sound setting
  useEffect(() => {
    soundEngine.setEnabled(data.settings.soundEnabled);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota errors
    }
  }, [data]);

  // Daily guilt-free "ご破算チェックイン" (never penalizes missed days, just gives a warm bonus!)
  const claimDailyCheckIn = useCallback(() => {
    const today = todayKey();
    let awarded = false;
    setData((prev) => {
      if (prev.lastCheckInDate === today) return prev;
      awarded = true;
      return {
        ...prev,
        lastCheckInDate: today,
        activeDaysCount: prev.activeDaysCount + 1,
        points: prev.points + 35,
        waterDrops: prev.waterDrops + 2,
        xp: prev.xp + 25,
      };
    });
    if (awarded) {
      soundEngine.playFanfare();
      notify('今日のご破算チェックイン完了！ +35 PT ＆ しずく +2 💧', 'jade');
    }
  }, [notify]);

  const canCheckInToday = data.lastCheckInDate !== todayKey();

  const recordLessonResult = useCallback(
    (
      lessonId: string,
      accuracy: number,
      avgMs: number,
      basePoints: number,
      baseXp: number,
      ruleResults: { tags: RuleTag[]; correct: boolean; ms: number }[]
    ) => {
      let earnedPoints = 0;
      let earnedDrops = 0;
      let isFirstClear = false;

      setData((prev) => {
        const prevProg = prev.lessonProgress[lessonId];
        const passed = accuracy >= 60;
        isFirstClear = passed && !prevProg?.completed;
        const stars: 0 | 1 | 2 | 3 = !passed
          ? 0
          : accuracy === 100 && avgMs <= 6500
          ? 3
          : accuracy >= 80
          ? 2
          : 1;

        // First clear gets full bonus; re-practicing STILL gives rewarding points for mastery!
        earnedPoints = isFirstClear
          ? basePoints
          : passed
          ? Math.max(15, Math.round(basePoints * 0.45))
          : 10;
        const earnedXp = isFirstClear ? baseXp : passed ? Math.round(baseXp * 0.5) : 10;
        earnedDrops = isFirstClear ? 2 : passed ? 1 : 0;

        const nextRuleStats = { ...prev.ruleStats };
        let solvedCount = 0;
        let correctCount = 0;
        ruleResults.forEach((rr) => {
          solvedCount += 1;
          if (rr.correct) correctCount += 1;
          rr.tags.forEach((tag) => {
            const cur = nextRuleStats[tag] || { correct: 0, total: 0, totalMs: 0 };
            nextRuleStats[tag] = {
              correct: cur.correct + (rr.correct ? 1 : 0),
              total: cur.total + 1,
              totalMs: cur.totalMs + rr.ms,
            };
          });
        });

        const today = todayKey();
        const isNewDay = prev.lastCheckInDate !== today;

        return {
          ...prev,
          points: prev.points + earnedPoints,
          waterDrops: prev.waterDrops + earnedDrops,
          xp: prev.xp + earnedXp,
          totalProblemsSolved: prev.totalProblemsSolved + solvedCount,
          totalCorrect: prev.totalCorrect + correctCount,
          lastCheckInDate: isNewDay ? today : prev.lastCheckInDate,
          activeDaysCount: isNewDay ? prev.activeDaysCount + 1 : prev.activeDaysCount,
          ruleStats: nextRuleStats,
          lessonProgress: {
            ...prev.lessonProgress,
            [lessonId]: {
              completed: Boolean(prevProg?.completed || passed),
              stars: Math.max(prevProg?.stars || 0, stars) as 0 | 1 | 2 | 3,
              bestAccuracy: Math.max(prevProg?.bestAccuracy || 0, accuracy),
              bestAvgMs:
                prevProg?.bestAvgMs && prevProg.bestAvgMs > 0
                  ? Math.min(prevProg.bestAvgMs, avgMs)
                  : avgMs,
              attempts: (prevProg?.attempts || 0) + 1,
              lastPracticedAt: new Date().toISOString(),
            },
          },
        };
      });

      return { earnedPoints, earnedDrops, isFirstClear };
    },
    []
  );

  const recordDrillSession = useCallback(
    (
      category: DrillCategory,
      score: number,
      total: number,
      avgMs: number,
      maxCombo: number,
      ruleResults: { tags: RuleTag[]; correct: boolean; ms: number }[]
    ) => {
      const accuracy = total > 0 ? Math.round((score / total) * 100) : 0;
      const pointsEarned = Math.max(10, score * 8 + (accuracy === 100 ? 25 : 0) + Math.min(maxCombo * 2, 20));
      const xpEarned = Math.max(15, score * 10 + (accuracy === 100 ? 30 : 0));
      const dropsEarned = score >= Math.ceil(total * 0.6) ? (accuracy === 100 ? 2 : 1) : 0;

      setData((prev) => {
        const nextRuleStats = { ...prev.ruleStats };
        ruleResults.forEach((rr) => {
          rr.tags.forEach((tag) => {
            const cur = nextRuleStats[tag] || { correct: 0, total: 0, totalMs: 0 };
            nextRuleStats[tag] = {
              correct: cur.correct + (rr.correct ? 1 : 0),
              total: cur.total + 1,
              totalMs: cur.totalMs + rr.ms,
            };
          });
        });

        const today = todayKey();
        const isNewDay = prev.lastCheckInDate !== today;

        return {
          ...prev,
          points: prev.points + pointsEarned,
          waterDrops: prev.waterDrops + dropsEarned,
          xp: prev.xp + xpEarned,
          totalProblemsSolved: prev.totalProblemsSolved + total,
          totalCorrect: prev.totalCorrect + score,
          bestCombo: Math.max(prev.bestCombo, maxCombo),
          lastCheckInDate: isNewDay ? today : prev.lastCheckInDate,
          activeDaysCount: isNewDay ? prev.activeDaysCount + 1 : prev.activeDaysCount,
          ruleStats: nextRuleStats,
          recentHistory: [
            {
              id: `rec-${Date.now()}`,
              timestamp: new Date().toISOString(),
              category,
              score,
              total,
              avgMs,
              pointsEarned,
            },
            ...prev.recentHistory,
          ].slice(0, 40),
        };
      });

      return { pointsEarned, xpEarned, dropsEarned };
    },
    []
  );

  const awardAirPoints = useCallback(
    (score: number, total: number, avgMs: number) => {
      const pts = Math.max(10, score * 10 + (score === total ? 25 : 0));
      const xp = Math.max(15, score * 12);
      const drops = score >= Math.ceil(total * 0.6) ? 2 : 1;

      setData((prev) => {
        const cur = prev.ruleStats.air_mental || { correct: 0, total: 0, totalMs: 0 };
        return {
          ...prev,
          points: prev.points + pts,
          waterDrops: prev.waterDrops + drops,
          xp: prev.xp + xp,
          totalProblemsSolved: prev.totalProblemsSolved + total,
          totalCorrect: prev.totalCorrect + score,
          ruleStats: {
            ...prev.ruleStats,
            air_mental: {
              correct: cur.correct + score,
              total: cur.total + total,
              totalMs: cur.totalMs + avgMs * total,
            },
          },
        };
      });
      return { pts, xp, drops };
    },
    []
  );

  // ---- Garden & Shop Actions ----
  const buyItem = useCallback(
    (itemId: string): boolean => {
      const item = ITEM_BY_ID[itemId];
      if (!item) return false;
      let success = false;
      setData((prev) => {
        if (prev.ownedItems.includes(itemId)) return prev;
        if (prev.points < item.price) return prev;
        success = true;
        const nextOwned = [...prev.ownedItems, itemId];
        // If theme, also auto-activate it for immediate delight!
        const nextTheme = item.category === 'theme' ? (itemId as StudyThemeId) : prev.activeTheme;
        // If plant or decor and there's an empty slot, auto-place into first empty slot!
        let nextSlots = prev.gardenSlots;
        if (item.category === 'plant' || item.category === 'decor') {
          const emptyIdx = prev.gardenSlots.findIndex((s) => s.itemId === null);
          if (emptyIdx !== -1) {
            nextSlots = prev.gardenSlots.map((s, idx) =>
              idx === emptyIdx ? { ...s, itemId, stage: 0, waterProgress: 0 } : s
            );
          }
        }
        return {
          ...prev,
          points: prev.points - item.price,
          ownedItems: nextOwned,
          activeTheme: nextTheme,
          gardenSlots: nextSlots,
        };
      });
      if (success) {
        soundEngine.playFanfare();
        notify(`「${item.name}」を手に入れました！`, 'jade');
      }
      return success;
    },
    [notify]
  );

  const placeItemInSlot = useCallback(
    (slotIndex: number, itemId: string | null) => {
      setData((prev) => {
        const nextSlots = prev.gardenSlots.map((s) => {
          if (s.slotIndex !== slotIndex) return s;
          // Preserve stage if same item
          if (s.itemId === itemId) return s;
          return {
            ...s,
            itemId,
            stage: 0,
            waterProgress: 0,
          };
        });
        return { ...prev, gardenSlots: nextSlots };
      });
      soundEngine.playUiTap();
    },
    []
  );

  const waterSlot = useCallback(
    (slotIndex: number, usePointsFallback = false): { grew: boolean; stage: number } => {
      let grew = false;
      let nextStageOut = 0;

      setData((prev) => {
        const slot = prev.gardenSlots[slotIndex];
        if (!slot || !slot.itemId) return prev;
        const item = ITEM_BY_ID[slot.itemId];
        if (!item || item.category !== 'plant') return prev;
        if (slot.stage >= 3) return prev;

        const hasDrop = prev.waterDrops >= 1;
        const canBuyWater = usePointsFallback && prev.points >= 25;
        if (!hasDrop && !canBuyWater) return prev;

        const needed = item.waterPerStage || 3;
        let nextWater = slot.waterProgress + 1;
        let nextStage = slot.stage;
        if (nextWater >= needed) {
          nextWater = 0;
          nextStage = Math.min(3, slot.stage + 1);
          grew = true;
        }
        nextStageOut = nextStage;

        const nextSlots = prev.gardenSlots.map((s) =>
          s.slotIndex === slotIndex ? { ...s, stage: nextStage, waterProgress: nextWater } : s
        );

        return {
          ...prev,
          waterDrops: hasDrop ? prev.waterDrops - 1 : prev.waterDrops,
          points: hasDrop ? prev.points : prev.points - 25,
          gardenSlots: nextSlots,
        };
      });

      if (grew) {
        soundEngine.playFanfare();
        notify('植物がぐんっと成長しました！枯れないからずっと一緒 🌱✨', 'jade');
      } else {
        soundEngine.playWaterDrop();
      }
      return { grew, stage: nextStageOut };
    },
    [notify]
  );

  const setActiveTheme = useCallback((themeId: StudyThemeId) => {
    setData((prev) => ({ ...prev, activeTheme: themeId }));
    soundEngine.playUiTap();
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  // ---- JSON Export / Import ----
  const exportJson = useCallback(() => {
    const payload: UserSaveData = {
      ...data,
      exportedAt: new Date().toISOString(),
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tomoe-soroban-dojo-${todayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    soundEngine.playUiTap();
    notify('学習＆箱庭データをJSONで出力しました！', 'sky');
  }, [data, notify]);

  const importJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<UserSaveData>;
        if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== 1) {
          return { ok: false, error: '巴道場のJSONバックアップ形式ではありません（schemaVersion不一致）' };
        }
        const base = createDefaultSaveData();
        const merged: UserSaveData = {
          ...base,
          ...parsed,
          settings: { ...base.settings, ...(parsed.settings || {}) },
          gardenSlots:
            Array.isArray(parsed.gardenSlots) && parsed.gardenSlots.length === 8
              ? parsed.gardenSlots
              : base.gardenSlots,
          ownedItems: Array.isArray(parsed.ownedItems) ? parsed.ownedItems : base.ownedItems,
        };
        setData(merged);
        soundEngine.playFanfare();
        notify('JSONデータから復元しました！', 'jade');
        return { ok: true };
      } catch {
        return { ok: false, error: 'JSONの読み込みに失敗しました。ファイル内容を確認してください。' };
      }
    },
    [notify]
  );

  const resetAllData = useCallback(() => {
    setData(createDefaultSaveData());
    soundEngine.playSweepClear();
    notify('データを初期化しました（ご破算！）', 'amber');
  }, [notify]);

  return {
    data,
    toast,
    notify,
    canCheckInToday,
    claimDailyCheckIn,
    recordLessonResult,
    recordDrillSession,
    awardAirPoints,
    buyItem,
    placeItemInSlot,
    waterSlot,
    setActiveTheme,
    updateSettings,
    exportJson,
    importJson,
    resetAllData,
  };
}
