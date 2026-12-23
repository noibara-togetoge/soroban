import { BeadMovement, FingerType, RuleTag, SorobanStep } from '../types';

export const TOTAL_RODS = 23;
/**
 * Standard 23-rod Tomoe Soroban positioning dots (定位点):
 * Rods counted 0..22 from RIGHT to LEFT.
 * Center rod is 11 (12th rod from either end).
 * Dots sit every 3 rods: 2, 5, 8, 11, 14, 17, 20.
 */
export const DOT_RODS = [2, 5, 8, 11, 14, 17, 20];
export const UNITS_ROD = 11; // Center positioning dot = 一の位

export function createEmptyRods(): number[] {
  return new Array(TOTAL_RODS).fill(0);
}

export function numberToRods(value: number, unitsRod = UNITS_ROD): number[] {
  const rods = createEmptyRods();
  const abs = Math.max(0, Math.floor(Math.abs(value)));
  const str = String(abs);
  for (let i = 0; i < str.length; i++) {
    const digit = Number(str[str.length - 1 - i]);
    const idx = unitsRod + i;
    if (idx >= 0 && idx < TOTAL_RODS) {
      rods[idx] = digit;
    }
  }
  return rods;
}

export function rodsToNumber(rods: number[], unitsRod = UNITS_ROD): number {
  let val = 0;
  let mul = 1;
  for (let i = unitsRod; i < TOTAL_RODS; i++) {
    val += (rods[i] || 0) * mul;
    mul *= 10;
  }
  return val;
}

export function rodPlaceName(rodIndex: number, unitsRod = UNITS_ROD): string {
  const offset = rodIndex - unitsRod;
  switch (offset) {
    case 0:
      return '一の位（定位点）';
    case 1:
      return '十の位';
    case 2:
      return '百の位';
    case 3:
      return '千の位';
    case 4:
      return '一万の位';
    case -1:
      return '小数第一位（右隣）';
    default:
      return offset > 0 ? `10^${offset}の位` : `右${Math.abs(offset)}桁目`;
  }
}

function earthIndicesForAdd(currentEarth: number, count: number): number[] {
  // Earth beads indexed 0..3 from TOP (closest to beam) to BOTTOM.
  // Active earth beads are 0 .. currentEarth-1.
  // Pushing up `count` beads moves indices currentEarth .. currentEarth + count - 1.
  const list: number[] = [];
  for (let i = 0; i < count; i++) {
    list.push(currentEarth + i);
  }
  return list;
}

function earthIndicesForSub(currentEarth: number, count: number): number[] {
  // Pulling down `count` active beads moves indices currentEarth - count .. currentEarth - 1.
  const list: number[] = [];
  for (let i = 0; i < count; i++) {
    list.push(currentEarth - 1 - i);
  }
  return list;
}

function fingerBadgeText(finger: FingerType): string {
  switch (finger) {
    case 'thumb':
      return '親指（上げる）';
    case 'index':
      return '人差し指';
    case 'both_pinch':
      return '親指＋人差し指（はさむ）';
    case 'both_spread':
      return '人差し指＋親指（ひらく／同時）';
    case 'sweep':
      return '人差し指の腹（ご破算）';
  }
}

interface BuildContext {
  steps: SorobanStep[];
  rods: number[];
  unitsRod: number;
}

function pushStep(
  ctx: BuildContext,
  termLabel: string,
  title: string,
  detail: string,
  finger: FingerType,
  ruleTag: RuleTag,
  movements: BeadMovement[],
  applyFn: (nextRods: number[]) => void
) {
  const beforeRods = [...ctx.rods];
  const afterRods = [...ctx.rods];
  applyFn(afterRods);
  ctx.rods = afterRods;
  const num = ctx.steps.length + 1;
  ctx.steps.push({
    id: `step-${num}-${Math.random().toString(36).slice(2, 6)}`,
    stepNumber: num,
    termLabel,
    title,
    detail,
    finger,
    fingerLabel: fingerBadgeText(finger),
    ruleTag,
    movements,
    beforeRods,
    afterRods,
    afterValue: rodsToNumber(afterRods, ctx.unitsRod),
  });
}

/**
 * Adds a single digit `d` (1..9) at `rodIndex` following canonical Japanese Soroban rules.
 */
function addDigit(ctx: BuildContext, rodIndex: number, d: number, termLabel: string, isCarry = false) {
  if (d <= 0 || rodIndex < 0 || rodIndex >= TOTAL_RODS) return;
  const current = ctx.rods[rodIndex];
  const heaven = current >= 5;
  const earth = current % 5;
  const place = rodPlaceName(rodIndex, ctx.unitsRod);
  const carryPrefix = isCarry ? '【繰り上がり】' : '';

  // Case 1: +1..+4
  if (d <= 4) {
    if (earth + d <= 4) {
      pushStep(
        ctx,
        termLabel,
        `${carryPrefix}${place}に ${d} を入れる`,
        `親指で下の「1の珠」を ${d} 個上に押し上げます。`,
        'thumb',
        isCarry ? 'comp10_add' : 'basic_add',
        [
          {
            rodIndex,
            beadType: 'earth',
            delta: d,
            beadIndices: earthIndicesForAdd(earth, d),
            direction: 'up',
            finger: 'thumb',
          },
        ],
        (r) => {
          r[rodIndex] += d;
        }
      );
      return;
    }

    if (!heaven) {
      // 5の合成: +5, -(5-d)
      const sub = 5 - d;
      pushStep(
        ctx,
        termLabel,
        `【5の合成 ①】${place}の「5の珠」を下ろす`,
        `下の珠が足りないので、まず人差し指で上の「5の珠」を下ろします（+5）。`,
        'index',
        'comp5_add',
        [
          {
            rodIndex,
            beadType: 'heaven',
            delta: 1,
            beadIndices: [0],
            direction: 'down',
            finger: 'index',
          },
        ],
        (r) => {
          r[rodIndex] += 5;
        }
      );
      pushStep(
        ctx,
        termLabel,
        `【5の合成 ②】${place}から ${sub} をとる`,
        `続けて同じ人差し指で、下の「1の珠」を ${sub} 個下げます（+${d} = +5 - ${sub}）。`,
        'index',
        'comp5_add',
        [
          {
            rodIndex,
            beadType: 'earth',
            delta: -sub,
            beadIndices: earthIndicesForSub(earth, sub),
            direction: 'down',
            finger: 'index',
          },
        ],
        (r) => {
          r[rodIndex] -= sub;
        }
      );
      return;
    }

    // 10の繰り上がり (heaven=true, earth + d >= 5): subtract (10 - d) which is 6..9, then carry +1 left
    const comp = 10 - d; // 6..9
    const subEarth = comp - 5; // 1..4
    pushStep(
      ctx,
      termLabel,
      `【10の繰り上がり ①】${place}から ${comp} をとる`,
      `${d} を足すと10を超えるので、補数の ${comp} をとります。人差し指で下の珠を ${subEarth} 個下げ、5の珠を上げます。`,
      'both_spread',
      'comp10_add',
      [
        {
          rodIndex,
          beadType: 'earth',
          delta: -subEarth,
          beadIndices: earthIndicesForSub(earth, subEarth),
          direction: 'down',
          finger: 'index',
        },
        {
          rodIndex,
          beadType: 'heaven',
          delta: -1,
          beadIndices: [0],
          direction: 'up',
          finger: 'index',
        },
      ],
      (r) => {
        r[rodIndex] -= comp;
      }
    );
    addDigit(ctx, rodIndex + 1, 1, termLabel, true);
    return;
  }

  // Case 2: +5
  if (d === 5) {
    if (!heaven) {
      pushStep(
        ctx,
        termLabel,
        `${place}に 5 を入れる`,
        `人差し指で上の「5の珠」を下に下ろします。`,
        'index',
        'five_bead',
        [
          {
            rodIndex,
            beadType: 'heaven',
            delta: 1,
            beadIndices: [0],
            direction: 'down',
            finger: 'index',
          },
        ],
        (r) => {
          r[rodIndex] += 5;
        }
      );
      return;
    }
    // 5 already active -> take 5, carry 10
    pushStep(
      ctx,
      termLabel,
      `【10の繰り上がり ①】${place}から 5 をはらう`,
      `5の珠がすでに下がっているので、人差し指で「5の珠」を上に戻します（-5）。`,
      'index',
      'comp10_add',
      [
        {
          rodIndex,
          beadType: 'heaven',
          delta: -1,
          beadIndices: [0],
          direction: 'up',
          finger: 'index',
        },
      ],
      (r) => {
        r[rodIndex] -= 5;
      }
    );
    addDigit(ctx, rodIndex + 1, 1, termLabel, true);
    return;
  }

  // Case 3: +6..+9
  const low = d - 5; // 1..4
  if (!heaven && earth + low <= 4) {
    // Direct pinch!
    pushStep(
      ctx,
      termLabel,
      `${place}に ${d} を「はさんで」入れる`,
      `人差し指で上の「5の珠」を下ろし、同時に親指で下の「1の珠」を ${low} 個押し上げます。`,
      'both_pinch',
      'pinch_spread',
      [
        {
          rodIndex,
          beadType: 'heaven',
          delta: 1,
          beadIndices: [0],
          direction: 'down',
          finger: 'index',
        },
        {
          rodIndex,
          beadType: 'earth',
          delta: low,
          beadIndices: earthIndicesForAdd(earth, low),
          direction: 'up',
          finger: 'thumb',
        },
      ],
      (r) => {
        r[rodIndex] += d;
      }
    );
    return;
  }

  const comp = 10 - d; // 1..4
  if (earth >= comp) {
    // Simple 10 carry: subtract comp from earth, carry +1 left
    pushStep(
      ctx,
      termLabel,
      `【10の繰り上がり ①】${place}から ${comp} をとる`,
      `${d} の10の補数は ${comp}。人差し指で下の「1の珠」を ${comp} 個下げます。`,
      'index',
      'comp10_add',
      [
        {
          rodIndex,
          beadType: 'earth',
          delta: -comp,
          beadIndices: earthIndicesForSub(earth, comp),
          direction: 'down',
          finger: 'index',
        },
      ],
      (r) => {
        r[rodIndex] -= comp;
      }
    );
    addDigit(ctx, rodIndex + 1, 1, termLabel, true);
    return;
  }

  // 5と10の複合足し算! (heaven=true and earth < comp)
  // Example: 6 + 7 -> +2 (earth up with thumb) & -5 (heaven up with index), then carry +10 left!
  pushStep(
    ctx,
    termLabel,
    `【5と10の複合 ①】${place}で ${low} を上げ 5 をはらう`,
    `難所の複合ワザ！${comp} を引けないため、親指で下の珠を ${low} 個上げつつ、人差し指で「5の珠」を上に戻します（+${low} -5 = -${comp}）。`,
    'both_spread',
    'combo_add',
    [
      {
        rodIndex,
        beadType: 'earth',
        delta: low,
        beadIndices: earthIndicesForAdd(earth, low),
        direction: 'up',
        finger: 'thumb',
      },
      {
        rodIndex,
        beadType: 'heaven',
        delta: -1,
        beadIndices: [0],
        direction: 'up',
        finger: 'index',
      },
    ],
    (r) => {
      r[rodIndex] = r[rodIndex] + low - 5;
    }
  );
  addDigit(ctx, rodIndex + 1, 1, termLabel, true);
}

/**
 * Subtracts a single digit `d` (1..9) at `rodIndex` following canonical Japanese Soroban rules.
 */
function subDigit(ctx: BuildContext, rodIndex: number, d: number, termLabel: string, isBorrow = false) {
  if (d <= 0 || rodIndex < 0 || rodIndex >= TOTAL_RODS) return;
  const current = ctx.rods[rodIndex];
  const heaven = current >= 5;
  const earth = current % 5;
  const place = rodPlaceName(rodIndex, ctx.unitsRod);
  const borrowPrefix = isBorrow ? '【繰り下がり】' : '';

  // Case 1: -1..-4
  if (d <= 4) {
    if (earth >= d) {
      pushStep(
        ctx,
        termLabel,
        `${borrowPrefix}${place}から ${d} をとる`,
        `人差し指で下の「1の珠」を ${d} 個下に下げます。`,
        'index',
        isBorrow ? 'comp10_sub' : 'basic_sub',
        [
          {
            rodIndex,
            beadType: 'earth',
            delta: -d,
            beadIndices: earthIndicesForSub(earth, d),
            direction: 'down',
            finger: 'index',
          },
        ],
        (r) => {
          r[rodIndex] -= d;
        }
      );
      return;
    }

    if (heaven) {
      // 5の分解: +(5-d), -5
      const add = 5 - d;
      pushStep(
        ctx,
        termLabel,
        `【5の分解 ①】${place}に ${add} を入れる`,
        `下の珠が足りないので、まず親指で下の「1の珠」を ${add} 個上げます（+${add}）。`,
        'thumb',
        'comp5_sub',
        [
          {
            rodIndex,
            beadType: 'earth',
            delta: add,
            beadIndices: earthIndicesForAdd(earth, add),
            direction: 'up',
            finger: 'thumb',
          },
        ],
        (r) => {
          r[rodIndex] += add;
        }
      );
      pushStep(
        ctx,
        termLabel,
        `【5の分解 ②】${place}の「5の珠」をはらう`,
        `次に人差し指で上の「5の珠」を上に戻します（-${d} = +${add} -5）。`,
        'index',
        'comp5_sub',
        [
          {
            rodIndex,
            beadType: 'heaven',
            delta: -1,
            beadIndices: [0],
            direction: 'up',
            finger: 'index',
          },
        ],
        (r) => {
          r[rodIndex] -= 5;
        }
      );
      return;
    }

    // 10の繰り下がり (!heaven && earth < d): borrow 1 from left, add (10 - d) which is 6..9
    const comp = 10 - d; // 6..9
    const addEarth = comp - 5; // 1..4
    subDigit(ctx, rodIndex + 1, 1, termLabel, true);
    const updatedEarth = ctx.rods[rodIndex] % 5;
    pushStep(
      ctx,
      termLabel,
      `【10の繰り下がり ②】${place}に ${comp} を「はさんで」入れる`,
      `左の桁から10を借りたので、補数の ${comp} を足します。親指で下の珠を ${addEarth} 個上げ、人差し指で5を下ろします。`,
      'both_pinch',
      'comp10_sub',
      [
        {
          rodIndex,
          beadType: 'heaven',
          delta: 1,
          beadIndices: [0],
          direction: 'down',
          finger: 'index',
        },
        {
          rodIndex,
          beadType: 'earth',
          delta: addEarth,
          beadIndices: earthIndicesForAdd(updatedEarth, addEarth),
          direction: 'up',
          finger: 'thumb',
        },
      ],
      (r) => {
        r[rodIndex] += comp;
      }
    );
    return;
  }

  // Case 2: -5
  if (d === 5) {
    if (heaven) {
      pushStep(
        ctx,
        termLabel,
        `${place}から 5 をはらう`,
        `人差し指で上の「5の珠」を上に押し戻します。`,
        'index',
        'five_bead',
        [
          {
            rodIndex,
            beadType: 'heaven',
            delta: -1,
            beadIndices: [0],
            direction: 'up',
            finger: 'index',
          },
        ],
        (r) => {
          r[rodIndex] -= 5;
        }
      );
      return;
    }
    subDigit(ctx, rodIndex + 1, 1, termLabel, true);
    pushStep(
      ctx,
      termLabel,
      `【10の繰り下がり ②】${place}に 5 を入れる`,
      `左の桁から10を借りたので、人差し指で「5の珠」を下ろします（-5 = -10 + 5）。`,
      'index',
      'comp10_sub',
      [
        {
          rodIndex,
          beadType: 'heaven',
          delta: 1,
          beadIndices: [0],
          direction: 'down',
          finger: 'index',
        },
      ],
      (r) => {
        r[rodIndex] += 5;
      }
    );
    return;
  }

  // Case 3: -6..-9
  const low = d - 5; // 1..4
  if (heaven && earth >= low) {
    // Direct spread!
    pushStep(
      ctx,
      termLabel,
      `${place}から ${d} を「ひらいて」とる`,
      `人差し指で下の「1の珠」を ${low} 個下げ、続けて上の「5の珠」を上に戻します（ひらく動き）。`,
      'both_spread',
      'pinch_spread',
      [
        {
          rodIndex,
          beadType: 'earth',
          delta: -low,
          beadIndices: earthIndicesForSub(earth, low),
          direction: 'down',
          finger: 'index',
        },
        {
          rodIndex,
          beadType: 'heaven',
          delta: -1,
          beadIndices: [0],
          direction: 'up',
          finger: 'index',
        },
      ],
      (r) => {
        r[rodIndex] -= d;
      }
    );
    return;
  }

  const comp = 10 - d; // 1..4
  if (earth + comp <= 4) {
    // Simple 10 borrow: borrow 1 from left, then add comp to earth
    subDigit(ctx, rodIndex + 1, 1, termLabel, true);
    const updatedEarth = ctx.rods[rodIndex] % 5;
    pushStep(
      ctx,
      termLabel,
      `【10の繰り下がり ②】${place}に ${comp} を入れる`,
      `左から10を借りたので、親指で下の「1の珠」を ${comp} 個押し上げます（-${d} = -10 + ${comp}）。`,
      'thumb',
      'comp10_sub',
      [
        {
          rodIndex,
          beadType: 'earth',
          delta: comp,
          beadIndices: earthIndicesForAdd(updatedEarth, comp),
          direction: 'up',
          finger: 'thumb',
        },
      ],
      (r) => {
        r[rodIndex] += comp;
      }
    );
    return;
  }

  // 5と10の複合引き算! (!heaven && earth + comp >= 5)
  // Example: 13 - 7 -> borrow 10, then +5 - 2 (index down 5, index down 2)
  subDigit(ctx, rodIndex + 1, 1, termLabel, true);
  const updatedEarth = ctx.rods[rodIndex] % 5;
  pushStep(
    ctx,
    termLabel,
    `【5と10の複合 ②】${place}で 5 を下ろし ${low} をとる`,
    `左から10を借りて +${comp} したいところ。下の珠が足りないので、人差し指で「5の珠」を下ろし、続けて下の珠を ${low} 個下げます（+5 -${low} = +${comp}）。`,
    'index',
    'combo_sub',
    [
      {
        rodIndex,
        beadType: 'heaven',
        delta: 1,
        beadIndices: [0],
        direction: 'down',
        finger: 'index',
      },
      {
        rodIndex,
        beadType: 'earth',
        delta: -low,
        beadIndices: earthIndicesForSub(updatedEarth, low),
        direction: 'down',
        finger: 'index',
      },
    ],
    (r) => {
      r[rodIndex] = r[rodIndex] + 5 - low;
    }
  );
}

/**
 * Generates full step-by-step bead movements for an arithmetic sequence (left-to-right per multi-digit term).
 */
export function buildArithmeticSteps(
  initialValue: number,
  operations: number[],
  unitsRod = UNITS_ROD
): SorobanStep[] {
  const ctx: BuildContext = {
    steps: [],
    rods: numberToRods(initialValue, unitsRod),
    unitsRod,
  };

  operations.forEach((op, idx) => {
    if (op === 0) return;
    const isAdd = op > 0;
    const abs = Math.abs(op);
    const termLabel = idx === 0 && initialValue === 0 ? `${abs} を置く` : isAdd ? `+ ${abs}` : `- ${abs}`;
    const digits = String(abs);

    // Soroban ALWAYS operates from most-significant digit (LEFT) to least-significant digit (RIGHT)!
    for (let i = 0; i < digits.length; i++) {
      const digit = Number(digits[i]);
      if (digit === 0) continue;
      const placeOffset = digits.length - 1 - i;
      const targetRod = unitsRod + placeOffset;
      if (isAdd) {
        addDigit(ctx, targetRod, digit, termLabel);
      } else {
        subDigit(ctx, targetRod, digit, termLabel);
      }
    }
  });

  return ctx.steps;
}

/**
 * Builds a special "ご破算（クリア）" tutorial sequence for the classic non-button Tomoe soroban.
 */
export function buildGohasanSteps(): SorobanStep[] {
  const initialRods = numberToRods(5839, UNITS_ROD);
  const afterRods = createEmptyRods();
  const movements: BeadMovement[] = [];

  for (let r = UNITS_ROD; r <= UNITS_ROD + 3; r++) {
    const v = initialRods[r];
    if (v >= 5) {
      movements.push({
        rodIndex: r,
        beadType: 'heaven',
        delta: -1,
        beadIndices: [0],
        direction: 'up',
        finger: 'index',
      });
    }
    const e = v % 5;
    if (e > 0) {
      movements.push({
        rodIndex: r,
        beadType: 'earth',
        delta: -e,
        beadIndices: earthIndicesForSub(e, e),
        direction: 'down',
        finger: 'index',
      });
    }
  }

  return [
    {
      id: 'gohasan-1',
      stepNumber: 1,
      termLabel: 'ご破算（手動リセット）',
      title: 'そろばんを少し手前に傾け、人差し指で梁を左から右へ払う',
      detail:
        'ワンタッチボタンのないクラシックな巴そろばんの基本技！まず本体を軽く手前に傾けて下の珠を落とし、人差し指の腹を白い梁（はり）に添えて左から右へスーッと払うと、5の珠が一斉に上に戻って0になります。',
      finger: 'sweep',
      fingerLabel: fingerBadgeText('sweep'),
      ruleTag: 'basic_sub',
      movements,
      beforeRods: initialRods,
      afterRods,
      afterValue: 0,
    },
  ];
}

/**
 * Builds an intuitive Japanese Kata-otoshi (片落とし) multiplication demonstration.
 * Example: 14 × 3 -> puts 14 on soroban, replaces 4 with 4×3=12, then 1 with 1×3=03 -> 42!
 */
export function buildMultiplyDemoSteps(a: number, b: number): SorobanStep[] {
  const ctx: BuildContext = {
    steps: [],
    rods: createEmptyRods(),
    unitsRod: UNITS_ROD,
  };

  // For clear visualization on 1-digit or 2-digit multiplier:
  // Place multiplicand `a` shifted left by (digits(b) + 1) or show partial products directly onto unitsRod.
  // To keep the final answer cleanly aligned on UNITS_ROD (一の位):
  // Let's explain "片落とし（右の桁から九九を足していく）" clearly!
  const aStr = String(a);
  const bStr = String(b);

  if (bStr.length === 1) {
    // 2-digit or 3-digit × 1-digit: show placing partial products from lowest digit of A or highest digit of A
    for (let i = 0; i < aStr.length; i++) {
      const da = Number(aStr[i]);
      const power = aStr.length - 1 - i;
      const prod = da * b;
      const termLabel = `${a}×${b}（${da}×${b}=${prod}）`;
      const pStr = String(prod);
      for (let j = 0; j < pStr.length; j++) {
        const pd = Number(pStr[j]);
        if (pd === 0) continue;
        const rod = UNITS_ROD + power + (pStr.length - 1 - j);
        addDigit(ctx, rod, pd, termLabel);
      }
    }
  } else {
    // 2-digit × 2-digit: break down by each digit of A × each digit of B
    for (let i = 0; i < aStr.length; i++) {
      const da = Number(aStr[i]);
      const powA = aStr.length - 1 - i;
      for (let k = 0; k < bStr.length; k++) {
        const db = Number(bStr[k]);
        const powB = bStr.length - 1 - k;
        const prod = da * db;
        const termLabel = `${da}×${db}=${prod}`;
        const pStr = String(prod);
        for (let j = 0; j < pStr.length; j++) {
          const pd = Number(pStr[j]);
          if (pd === 0) continue;
          const rod = UNITS_ROD + powA + powB + (pStr.length - 1 - j);
          addDigit(ctx, rod, pd, termLabel);
        }
      }
    }
  }

  return ctx.steps.map((s) => ({ ...s, ruleTag: 'multiply' as RuleTag }));
}

/**
 * Builds a clear Japanese soroban division demonstration (e.g., 84 ÷ 4 = 21).
 * Shows dividend placed on UNITS_ROD, then quotient placed on the left while subtracting divisor × quotient!
 */
export function buildDivideDemoSteps(dividend: number, divisor: number): SorobanStep[] {
  const ctx: BuildContext = {
    steps: [],
    rods: createEmptyRods(),
    unitsRod: UNITS_ROD,
  };

  // Step 0: place dividend on soroban
  const dStr = String(dividend);
  for (let i = 0; i < dStr.length; i++) {
    const dg = Number(dStr[i]);
    if (dg > 0) {
      addDigit(ctx, UNITS_ROD + (dStr.length - 1 - i), dg, `わられる数 ${dividend} を置く`);
    }
  }

  const quotient = Math.floor(dividend / divisor);
  const qStr = String(quotient);
  const quotientBaseRod = UNITS_ROD + dStr.length + 1; // Left of dividend (商を左に立てる)

  for (let i = 0; i < qStr.length; i++) {
    const qDigit = Number(qStr[i]);
    const power = qStr.length - 1 - i;
    const qRod = quotientBaseRod + power;
    if (qDigit > 0) {
      addDigit(ctx, qRod, qDigit, `商に ${qDigit} を立てる`);
      const subVal = qDigit * divisor;
      const sStr = String(subVal);
      for (let j = 0; j < sStr.length; j++) {
        const sd = Number(sStr[j]);
        if (sd > 0) {
          subDigit(
            ctx,
            UNITS_ROD + power + (sStr.length - 1 - j),
            sd,
            `${qDigit}×${divisor}=${subVal} を引く`
          );
        }
      }
    }
  }

  return ctx.steps.map((s) => ({ ...s, ruleTag: 'divide' as RuleTag }));
}

/**
 * Determines which rod indices are active across a sequence of steps so the 3D camera can frame them crisply.
 */
export function getActiveRodRange(steps: SorobanStep[], fallbackRods?: number[]): [number, number] {
  let minRod = UNITS_ROD;
  let maxRod = UNITS_ROD;

  const inspect = (rods: number[]) => {
    rods.forEach((v, idx) => {
      if (v > 0) {
        if (idx < minRod) minRod = idx;
        if (idx > maxRod) maxRod = idx;
      }
    });
  };

  steps.forEach((s) => {
    inspect(s.beforeRods);
    inspect(s.afterRods);
    s.movements.forEach((m) => {
      if (m.rodIndex < minRod) minRod = m.rodIndex;
      if (m.rodIndex > maxRod) maxRod = m.rodIndex;
    });
  });

  if (fallbackRods) inspect(fallbackRods);

  // Give at least 1 rod margin on each side, and at least 5 rods visible for great soroban context
  const paddedMin = Math.max(0, minRod - 1);
  const paddedMax = Math.min(TOTAL_RODS - 1, Math.max(maxRod + 1, paddedMin + 4));
  return [paddedMin, paddedMax];
}
