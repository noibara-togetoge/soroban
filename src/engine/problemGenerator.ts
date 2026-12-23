import { DrillCategory, LessonQuizQuestion, RuleStats, RuleTag } from '../types';
import { buildArithmeticSteps } from './sorobanSteps';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function formatTermsExpression(terms: number[]): string {
  return terms
    .map((t, i) => (i === 0 ? `${t}` : t >= 0 ? ` + ${t}` : ` - ${Math.abs(t)}`))
    .join('');
}

export function extractRuleTagsFromTerms(terms: number[]): RuleTag[] {
  const steps = buildArithmeticSteps(0, terms);
  const set = new Set<RuleTag>();
  steps.forEach((s) => set.add(s.ruleTag));
  return Array.from(set);
}

/**
 * Generates a single problem targeting a specific bead-movement rule.
 */
export function generateRuleTargetedQuestion(
  rule: 'basic' | 'comp5_add' | 'comp5_sub' | 'comp10_add' | 'comp10_sub' | 'combo_add' | 'combo_sub'
): LessonQuizQuestion {
  const id = `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (rule === 'basic') {
    const start = randInt(1, 4);
    const canAdd = 4 - start;
    if (canAdd > 0 && Math.random() > 0.4) {
      const add = randInt(1, canAdd);
      const terms = [start, add];
      return {
        id,
        expression: formatTermsExpression(terms),
        terms,
        answer: start + add,
        ruleTags: ['basic_add'],
      };
    } else {
      const sub = randInt(1, start);
      const terms = [start, -sub];
      return {
        id,
        expression: formatTermsExpression(terms),
        terms,
        answer: start - sub,
        ruleTags: ['basic_sub'],
      };
    }
  }

  if (rule === 'comp5_add') {
    // Pairs (a, b) where a in 1..4, b in 1..4, a + b >= 5
    const pairs: [number, number][] = [
      [1, 4], [2, 3], [2, 4], [3, 2], [3, 3], [3, 4], [4, 1], [4, 2], [4, 3], [4, 4],
    ];
    const [a, b] = pick(pairs);
    const terms = [a, b];
    return {
      id,
      expression: formatTermsExpression(terms),
      terms,
      answer: a + b,
      ruleTags: ['comp5_add'],
    };
  }

  if (rule === 'comp5_sub') {
    // Pairs (a, b) where a in 5..8, b in 1..4, (a - 5) < b
    const pairs: [number, number][] = [
      [5, 1], [5, 2], [5, 3], [5, 4],
      [6, 2], [6, 3], [6, 4],
      [7, 3], [7, 4],
      [8, 4],
    ];
    const [a, b] = pick(pairs);
    const terms = [a, -b];
    return {
      id,
      expression: formatTermsExpression(terms),
      terms,
      answer: a - b,
      ruleTags: ['comp5_sub'],
    };
  }

  if (rule === 'comp10_add') {
    // Clean 10 carry without 5-combo: e.g. 4+6, 3+8, 8+4, 9+2, 5+5
    const pairs: [number, number][] = [
      [1, 9], [2, 8], [2, 9], [3, 7], [3, 8], [3, 9],
      [4, 6], [4, 7], [4, 8], [4, 9],
      [5, 5], [6, 4], [7, 3], [7, 4], [8, 2], [8, 3], [8, 4], [8, 7], [9, 1], [9, 2], [9, 6], [9, 8],
    ];
    const [a, b] = pick(pairs);
    const terms = [a, b];
    return {
      id,
      expression: formatTermsExpression(terms),
      terms,
      answer: a + b,
      ruleTags: ['comp10_add'],
    };
  }

  if (rule === 'comp10_sub') {
    // Clean 10 borrow without 5-combo
    const pairs: [number, number][] = [
      [10, 1], [10, 2], [10, 3], [10, 4], [10, 5], [10, 6], [10, 7], [10, 8], [10, 9],
      [11, 2], [11, 3], [11, 4], [11, 7], [11, 8], [11, 9],
      [12, 3], [12, 4], [12, 8], [12, 9],
      [13, 4], [13, 9], [15, 6], [16, 7], [17, 8],
    ];
    const [a, b] = pick(pairs);
    const terms = [a, -b];
    return {
      id,
      expression: formatTermsExpression(terms),
      terms,
      answer: a - b,
      ruleTags: ['comp10_sub'],
    };
  }

  if (rule === 'combo_add') {
    // 5と10の複合足し算 (heaven=true, earth < 10 - d, d in 6..9)
    const pairs: [number, number][] = [
      [5, 6], [5, 7], [5, 8], [5, 9],
      [6, 6], [6, 7], [6, 8],
      [7, 6], [7, 7],
      [8, 6],
    ];
    const [a, b] = pick(pairs);
    const terms = [a, b];
    return {
      id,
      expression: formatTermsExpression(terms),
      terms,
      answer: a + b,
      ruleTags: ['combo_add'],
    };
  }

  // combo_sub: 5と10の複合引き算 (!heaven, earth + (10 - d) >= 5, d in 6..9)
  const pairs: [number, number][] = [
    [11, 6],
    [12, 6], [12, 7],
    [13, 6], [13, 7], [13, 8],
    [14, 6], [14, 7], [14, 8], [14, 9],
  ];
  const [a, b] = pick(pairs);
  const terms = [a, -b];
  return {
    id,
    expression: formatTermsExpression(terms),
    terms,
    answer: a - b,
    ruleTags: ['combo_sub'],
  };
}

/**
 * Generates multi-term 見取り算 (Mitori-zan) ensuring intermediate sums never go negative!
 */
export function generateMitoriQuestion(
  digits: 1 | 2 | 3 | 4,
  termCount: number,
  allowSubtraction = true
): LessonQuizQuestion {
  const minVal = digits === 1 ? 1 : Math.pow(10, digits - 1);
  const maxVal = Math.pow(10, digits) - 1;

  const terms: number[] = [];
  let running = 0;

  for (let i = 0; i < termCount; i++) {
    const canSub = allowSubtraction && i > 0 && running > minVal && Math.random() < 0.36;
    if (canSub) {
      const upper = Math.min(maxVal, running);
      const val = randInt(Math.min(minVal, upper), upper);
      terms.push(-val);
      running -= val;
    } else {
      const val = randInt(minVal, maxVal);
      terms.push(val);
      running += val;
    }
  }

  return {
    id: `mitori-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    expression: formatTermsExpression(terms),
    terms,
    answer: running,
    ruleTags: digits >= 2 ? ['multi_digit', ...extractRuleTagsFromTerms(terms)] : extractRuleTagsFromTerms(terms),
  };
}

export function generateMultiplyQuestion(level: 'easy' | 'medium' | 'hard' = 'easy'): LessonQuizQuestion {
  let a = 12;
  let b = 3;
  if (level === 'easy') {
    a = randInt(11, 49);
    b = randInt(2, 9);
  } else if (level === 'medium') {
    a = randInt(21, 98);
    b = randInt(12, 39);
  } else {
    a = randInt(123, 498);
    b = randInt(12, 49);
  }
  return {
    id: `mul-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    expression: `${a} × ${b}`,
    terms: [a * b],
    answer: a * b,
    ruleTags: ['multiply'],
    mode: 'multiply',
    operands: [a, b],
  };
}

export function generateDivideQuestion(level: 'easy' | 'medium' = 'easy'): LessonQuizQuestion {
  const divisor = level === 'easy' ? randInt(2, 9) : randInt(3, 19);
  const quotient = level === 'easy' ? randInt(11, 49) : randInt(15, 95);
  const dividend = divisor * quotient;
  return {
    id: `div-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    expression: `${dividend} ÷ ${divisor}`,
    terms: [quotient],
    answer: quotient,
    ruleTags: ['divide'],
    mode: 'divide',
    operands: [dividend, divisor],
  };
}

/**
 * Generates a full drill set based on category and user's weakness stats!
 */
export function generateDrillSet(
  category: DrillCategory,
  count: number,
  ruleStats: Partial<Record<RuleTag, RuleStats>>
): LessonQuizQuestion[] {
  const list: LessonQuizQuestion[] = [];

  for (let i = 0; i < count; i++) {
    switch (category) {
      case 'weakness': {
        // Pick the rule with lowest accuracy (or default to tricky rules if no history yet)
        const candidates: {
          tag: RuleTag;
          gen: () => LessonQuizQuestion;
        }[] = [
          { tag: 'comp5_add', gen: () => generateRuleTargetedQuestion('comp5_add') },
          { tag: 'comp5_sub', gen: () => generateRuleTargetedQuestion('comp5_sub') },
          { tag: 'comp10_add', gen: () => generateRuleTargetedQuestion('comp10_add') },
          { tag: 'comp10_sub', gen: () => generateRuleTargetedQuestion('comp10_sub') },
          { tag: 'combo_add', gen: () => generateRuleTargetedQuestion('combo_add') },
          { tag: 'combo_sub', gen: () => generateRuleTargetedQuestion('combo_sub') },
        ];
        const scored = candidates.map((c) => {
          const st = ruleStats[c.tag];
          const acc = st && st.total > 0 ? st.correct / st.total : 0.72;
          return { ...c, acc };
        });
        scored.sort((a, b) => a.acc - b.acc);
        // Weight heavily toward top 2 weakest rules
        const chosen = scored[i % Math.min(3, scored.length)];
        list.push(chosen.gen());
        break;
      }
      case 'basic':
        list.push(generateRuleTargetedQuestion('basic'));
        break;
      case 'comp5':
        list.push(generateRuleTargetedQuestion(i % 2 === 0 ? 'comp5_add' : 'comp5_sub'));
        break;
      case 'comp10':
        list.push(generateRuleTargetedQuestion(i % 2 === 0 ? 'comp10_add' : 'comp10_sub'));
        break;
      case 'combo':
        list.push(generateRuleTargetedQuestion(i % 2 === 0 ? 'combo_add' : 'combo_sub'));
        break;
      case 'mitori_1d':
        list.push(generateMitoriQuestion(1, 5, true));
        break;
      case 'mitori_2d':
        list.push(generateMitoriQuestion(2, 5, true));
        break;
      case 'mitori_3d':
        list.push(generateMitoriQuestion(3, 5, true));
        break;
      case 'mitori_4d':
        list.push(generateMitoriQuestion(4, 5, true));
        break;
      case 'multiply':
        list.push(generateMultiplyQuestion(i < count / 2 ? 'easy' : 'medium'));
        break;
      case 'divide':
        list.push(generateDivideQuestion(i < count / 2 ? 'easy' : 'medium'));
        break;
    }
  }
  return list;
}

export const RULE_TAG_LABELS: Record<RuleTag, string> = {
  basic_add: '基本の足し算',
  basic_sub: '基本の引き算',
  five_bead: '5の珠の操作',
  pinch_spread: 'はさみ・ひらき',
  comp5_add: '5の合成（足し算）',
  comp5_sub: '5の分解（引き算）',
  comp10_add: '10の繰り上がり',
  comp10_sub: '10の繰り下がり',
  combo_add: '5と10の複合（足し）',
  combo_sub: '5と10の複合（引き）',
  multi_digit: '多桁の見取り算',
  multiply: '掛け算（片落とし）',
  divide: '割り算（確商）',
  air_mental: 'エアそろばん暗算',
};
