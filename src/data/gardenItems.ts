import { GardenItemDef, StudyThemeId } from '../types';

export const GARDEN_ITEMS: GardenItemDef[] = [
  // ---- Plants (枯れない・4段階成長！) ----
  {
    id: 'plant_kokedama',
    name: '苔玉（こけだま）',
    category: 'plant',
    price: 0, // Starter gift!
    description: '最初から机に置いてある小さな苔玉。練習のしずくでみずみずしく育ちます。',
    icon: '🪴',
    stages: ['丸い苔玉', '小さな新芽', '青々とした若葉', '露きらめく見事な苔玉'],
    waterPerStage: 2,
    accentColor: '#34d399',
  },
  {
    id: 'plant_gajumaru',
    name: 'ガジュマル（多幸の木）',
    category: 'plant',
    price: 90,
    description: 'どっしりした幹が可愛い観葉植物。育つと豊かな葉冠が広がります。',
    icon: '🌳',
    stages: ['ころんと小さな幹', '双葉がぴょこん', 'わさわさ若木', '精霊宿る立派なガジュマル'],
    waterPerStage: 3,
    accentColor: '#22c55e',
  },
  {
    id: 'plant_succulent',
    name: '多肉植物エケベリア',
    category: 'plant',
    price: 110,
    description: 'バラの花のようなロゼット形。宝石のようにぷっくり育ちます。',
    icon: '🌵',
    stages: ['ちいさな子株', 'ぷっくりロゼット', '紅葉した大株', '花茎が伸びる宝石株'],
    waterPerStage: 3,
    accentColor: '#14b8a6',
  },
  {
    id: 'plant_kuromatsu',
    name: '黒松のミニ盆栽',
    category: 'plant',
    price: 180,
    description: '巴そろばんの和の佇まいにぴったり。力強い枝ぶりが書斎を引き締めます。',
    icon: '🌲',
    stages: ['松の若苗', '曲がり始めた幹', '風格ある小盆栽', '堂々たる懸崖黒松'],
    waterPerStage: 4,
    accentColor: '#15803d',
  },
  {
    id: 'plant_sakura',
    name: '旭山桜のミニ盆栽',
    category: 'plant',
    price: 260,
    description: '育てきると机の上に満開の八重桜が咲き誇り、花びらが舞います。',
    icon: '🌸',
    stages: ['冬芽の小さな枝', 'ふっくらピンクの蕾', '五分咲きの桜', '満開の桜盆栽'],
    waterPerStage: 4,
    accentColor: '#f472b6',
  },
  {
    id: 'plant_monstera',
    name: 'ヒメモンステラ',
    category: 'plant',
    price: 200,
    description: '切れ込みのある南国の大きな葉が、書斎に爽やかな抜け感を作ります。',
    icon: '🌿',
    stages: ['ハートの幼葉', '最初の切れ込み葉', '鮮やかな3枚葉', '南国ジャングルの主役'],
    waterPerStage: 3,
    accentColor: '#10b981',
  },
  {
    id: 'plant_orchid',
    name: '白胡蝶蘭ミニ',
    category: 'plant',
    price: 340,
    description: '気品あふれる白い胡蝶蘭。満開になると凛とした光沢を放ちます。',
    icon: '🤍',
    stages: ['つやつやの葉', '伸びる花茎', 'ほころぶ蕾', '気高き満開の胡蝶蘭'],
    waterPerStage: 5,
    accentColor: '#f8fafc',
  },
  {
    id: 'plant_maple',
    name: '紅もみじ盆栽',
    category: 'plant',
    price: 300,
    description: '成長するほど鮮やかな朱色に色づく紅葉のミニ盆栽。',
    icon: '🍁',
    stages: ['若緑のもみじ苗', 'ほんのり色づく葉', '秋の錦もみじ', '燃える紅の極上盆栽'],
    waterPerStage: 4,
    accentColor: '#f97316',
  },

  // ---- Decor / Interior Items ----
  {
    id: 'decor_andon',
    name: '和紙の行灯（あんどん）',
    category: 'decor',
    price: 120,
    description: '温かい琥珀色の灯りで箱庭の植物をやさしく照らす小さな和紙ランタン。',
    icon: '🏮',
    accentColor: '#fbbf24',
  },
  {
    id: 'decor_stone_lantern',
    name: '小さな雪見灯籠',
    category: 'decor',
    price: 150,
    description: '苔むした石灯籠。盆栽の横に置くと一気に日本庭園の風情が出ます。',
    icon: '🪨',
    accentColor: '#94a3b8',
  },
  {
    id: 'decor_tea_set',
    name: '抹茶茶碗と茶筅',
    category: 'decor',
    price: 140,
    description: '黒楽茶碗に点てた一服の抹茶。そろばん練習の合間のほっと一息に。',
    icon: '🍵',
    accentColor: '#84cc16',
  },
  {
    id: 'decor_crystal',
    name: 'アメジスト水晶クラスター',
    category: 'decor',
    price: 220,
    description: '集中力と暗算のひらめきを高める（気がする）美しい結晶インテリア。',
    icon: '💎',
    accentColor: '#a78bfa',
  },
  {
    id: 'decor_maneki',
    name: '白磁の招き猫',
    category: 'decor',
    price: 240,
    description: '計算力とポイントを招いてくれる、ころんと上品な瀬戸焼の招き猫。',
    icon: '🐱',
    accentColor: '#f59e0b',
  },
  {
    id: 'decor_karesansui',
    name: 'ミニ枯山水トレイ',
    category: 'decor',
    price: 280,
    description: '白砂の波紋と景石を収めた極小の禅庭園。心を整えるエアそろばんのお供。',
    icon: '⛩️',
    accentColor: '#e2e8f0',
  },

  // ---- Lighting / Study Themes ----
  {
    id: 'theme_morning',
    name: '木漏れ日の朝書斎',
    category: 'theme',
    price: 0,
    description: 'やわらかな朝日が差し込む爽やかなデフォルトの書斎ライティング。',
    icon: '☀️',
    accentColor: '#fde68a',
  },
  {
    id: 'theme_sunset',
    name: '茜色の夕暮れ書斎',
    category: 'theme',
    price: 160,
    description: '夕焼けの温かなオレンジ光が樺玉と盆栽をドラマチックに染めます。',
    icon: '🌇',
    accentColor: '#fb923c',
  },
  {
    id: 'theme_moonlight',
    name: '静寂の月夜アトリエ',
    category: 'theme',
    price: 200,
    description: '青い月光と行灯の灯りが際立つ、夜の集中モードにぴったりの空間。',
    icon: '🌙',
    accentColor: '#60a5fa',
  },
  {
    id: 'theme_rain',
    name: '雨音のボタニカル温室',
    category: 'theme',
    price: 240,
    description: 'しっとり翠色の光に包まれた静かな温室。植物の色がいちばん映えます。',
    icon: '🌧️',
    accentColor: '#34d399',
  },
];

export const ITEM_BY_ID: Record<string, GardenItemDef> = Object.fromEntries(
  GARDEN_ITEMS.map((item) => [item.id, item])
);

export const THEME_COLORS: Record<
  StudyThemeId,
  { bgTop: string; bgBot: string; ambient: number; key: number; keyIntensity: number; accent: number }
> = {
  theme_morning: {
    bgTop: '#192234',
    bgBot: '#0f1420',
    ambient: 0xfff5e4,
    key: 0xfff7e6,
    keyIntensity: 1.5,
    accent: 0x7dd3fc,
  },
  theme_sunset: {
    bgTop: '#2d1a24',
    bgBot: '#130e18',
    ambient: 0xffd1b3,
    key: 0xff8c42,
    keyIntensity: 1.65,
    accent: 0xf472b6,
  },
  theme_moonlight: {
    bgTop: '#0d182d',
    bgBot: '#070b15',
    ambient: 0x93c5fd,
    key: 0xcbd5e1,
    keyIntensity: 1.15,
    accent: 0xfbbf24,
  },
  theme_rain: {
    bgTop: '#0f2422',
    bgBot: '#091416',
    ambient: 0xa7f3d0,
    key: 0xd1fae5,
    keyIntensity: 1.3,
    accent: 0x38bdf8,
  },
};

export interface RankInfo {
  title: string;
  minXp: number;
  badgeColor: string;
}

export const RANKS: RankInfo[] = [
  { title: '見習い', minXp: 0, badgeColor: '#94a3b8' },
  { title: '十級', minXp: 100, badgeColor: '#38bdf8' },
  { title: '九級', minXp: 240, badgeColor: '#38bdf8' },
  { title: '八級', minXp: 420, badgeColor: '#34d399' },
  { title: '七級', minXp: 650, badgeColor: '#34d399' },
  { title: '六級', minXp: 950, badgeColor: '#a3e635' },
  { title: '五級', minXp: 1300, badgeColor: '#facc15' },
  { title: '四級', minXp: 1700, badgeColor: '#facc15' },
  { title: '三級', minXp: 2200, badgeColor: '#fb923c' },
  { title: '二級', minXp: 2800, badgeColor: '#fb923c' },
  { title: '一級', minXp: 3500, badgeColor: '#f97316' },
  { title: '初段', minXp: 4400, badgeColor: '#f43f5e' },
  { title: '三段', minXp: 5600, badgeColor: '#ec4899' },
  { title: '名人', minXp: 7200, badgeColor: '#c084fc' },
  { title: 'エアそろばん仙人', minXp: 9500, badgeColor: '#fbbf24' },
];

export function getRankForXp(xp: number): { current: RankInfo; next: RankInfo | null; progressPct: number } {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) idx = i;
  }
  const current = RANKS[idx];
  const next = idx + 1 < RANKS.length ? RANKS[idx + 1] : null;
  if (!next) return { current, next: null, progressPct: 100 };
  const span = next.minXp - current.minXp;
  const pct = Math.max(0, Math.min(100, Math.round(((xp - current.minXp) / span) * 100)));
  return { current, next, progressPct: pct };
}
