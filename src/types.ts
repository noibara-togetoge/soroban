export type TabId = 'home' | 'lessons' | 'practice' | 'air' | 'garden';

export type FingerType = 'thumb' | 'index' | 'both_pinch' | 'both_spread' | 'sweep';

export type BeadDirection = 'up' | 'down';

export type RuleTag =
  | 'basic_add'
  | 'basic_sub'
  | 'five_bead'
  | 'pinch_spread'
  | 'comp5_add'
  | 'comp5_sub'
  | 'comp10_add'
  | 'comp10_sub'
  | 'combo_add'
  | 'combo_sub'
  | 'multi_digit'
  | 'multiply'
  | 'divide'
  | 'air_mental';

export interface RodDigitState {
  heaven: boolean; // true = down (value 5 active)
  earth: number; // 0..4 (number of 1-beads pushed up)
}

/**
 * 23-rod Tomoe Soroban state.
 * Index 0 is the rightmost rod (units or decimal), index 11 is the center rod (定位点 #4 of 7).
 * By convention for standard lessons, rodIndex = 11 (the center positioning dot!) is the Ones place (一の位),
 * rodIndex = 12 is Tens (十の位), rodIndex = 13 is Hundreds, etc.
 * Right of rodIndex 11 (10, 9, ...) can hold decimals if needed.
 */
export interface BeadMovement {
  /** 0-indexed from RIGHT (0..22). Center positioning dot = 11 (一の位). */
  rodIndex: number;
  beadType: 'heaven' | 'earth';
  /** For heaven: 1 (moved down/active) or -1 (moved up/inactive). For earth: +count (pushed up) or -count (pulled down). */
  delta: number;
  /** Which earth bead indices (0..3 from top) move, or [0] for heaven */
  beadIndices: number[];
  direction: BeadDirection;
  finger: 'thumb' | 'index';
}

export interface SorobanStep {
  id: string;
  stepNumber: number;
  /** Which overall term/operation this step belongs to (e.g., "+7") */
  termLabel: string;
  /** Human-readable Japanese instruction */
  title: string;
  detail: string;
  /** Finger guidance */
  finger: FingerType;
  fingerLabel: string;
  /** Rule tag for pedagogical badge */
  ruleTag: RuleTag;
  /** Simultaneous bead movements performed in this single step */
  movements: BeadMovement[];
  /** Board values (0..9 per rod, length 23, index 0 = rightmost) BEFORE this step */
  beforeRods: number[];
  /** Board values AFTER this step */
  afterRods: number[];
  /** Active display value after this step (centered at unitsRod) */
  afterValue: number;
}

export interface LessonDemo {
  title: string;
  description: string;
  /** Starting value on the soroban (usually 0) */
  initialValue: number;
  /** Sequence of operations, e.g., [4, 3] meaning +4 then +3, or [12, -7] */
  operations: number[];
  /** Optional custom expression string (e.g., "14 × 3" or "ご破算") */
  expressionLabel?: string;
  /** Optional custom steps for special demos like Goha-san or multiplication */
  mode?: 'arithmetic' | 'gohasan' | 'multiply' | 'divide';
  operands?: [number, number];
}

export interface LessonQuizQuestion {
  id: string;
  expression: string;
  terms: number[];
  answer: number;
  ruleTags: RuleTag[];
  mode?: 'arithmetic' | 'multiply' | 'divide';
  operands?: [number, number];
}

export interface LessonDef {
  id: string;
  chapter: number;
  chapterTitle: string;
  order: number;
  title: string;
  subtitle: string;
  difficulty: '入門' | '初級' | '中級' | '上級' | '達人';
  ruleTags: RuleTag[];
  pointsReward: number;
  xpReward: number;
  summaryPoints: string[];
  fingerTip: string;
  demos: LessonDemo[];
  /** Generator config for the lesson's real-soroban mini-quiz */
  quizGenerator: () => LessonQuizQuestion[];
}

export interface LessonProgress {
  completed: boolean;
  stars: 0 | 1 | 2 | 3;
  bestAccuracy: number; // 0..100
  bestAvgMs: number;
  attempts: number;
  lastPracticedAt: string;
}

export interface RuleStats {
  correct: number;
  total: number;
  totalMs: number;
}

export interface PracticeRecord {
  id: string;
  timestamp: string;
  category: DrillCategory;
  score: number;
  total: number;
  avgMs: number;
  pointsEarned: number;
}

export type DrillCategory =
  | 'weakness'
  | 'basic'
  | 'comp5'
  | 'comp10'
  | 'combo'
  | 'mitori_1d'
  | 'mitori_2d'
  | 'mitori_3d'
  | 'mitori_4d'
  | 'multiply'
  | 'divide';

export interface GardenItemDef {
  id: string;
  name: string;
  category: 'plant' | 'decor' | 'theme';
  price: number;
  description: string;
  icon: string;
  /** For plants: growth stages names */
  stages?: [string, string, string, string];
  /** Cost in water drops (or points) to level up each stage */
  waterPerStage?: number;
  /** Accent color for UI & 3D rendering */
  accentColor: string;
}

export interface GardenSlotState {
  slotIndex: number; // 0..7
  itemId: string | null;
  /** For plants: 0 (sprout) .. 3 (full bloom). Never decays! */
  stage: number;
  /** Water invested toward next stage */
  waterProgress: number;
}

export type StudyThemeId = 'theme_morning' | 'theme_sunset' | 'theme_moonlight' | 'theme_rain';

export interface AppSettings {
  soundEnabled: boolean;
  speechEnabled: boolean;
  speechRate: number; // 0.7 .. 1.6
  showFingerBadges: boolean;
  autoFocusActiveRods: boolean;
}

export interface UserSaveData {
  schemaVersion: 1;
  exportedAt?: string;
  points: number;
  waterDrops: number;
  xp: number;
  totalProblemsSolved: number;
  totalCorrect: number;
  bestCombo: number;
  lastCheckInDate: string | null;
  activeDaysCount: number;
  lessonProgress: Record<string, LessonProgress>;
  ruleStats: Partial<Record<RuleTag, RuleStats>>;
  recentHistory: PracticeRecord[];
  ownedItems: string[];
  activeTheme: StudyThemeId;
  gardenSlots: GardenSlotState[];
  settings: AppSettings;
}
