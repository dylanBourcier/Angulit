import { Injectable, computed, effect, signal } from '@angular/core';
import {
  CHALLENGE_SETS,
  Challenge,
  ChallengeSet,
  ImageGridPayload,
  MathPayload,
  TextPayload,
} from '../../data/challenge-sets';

@Injectable({
  providedIn: 'root',
})
export class CaptchaState {
  private readonly schemaVersion = 1;
  private readonly storageKey = 'angul-it.captchaState.v1';

  // Core signals (stored)
  readonly selectedSetId = signal<string | null>(null);
  readonly currentIndex = signal<number>(0);
  readonly answers = signal<unknown[]>([]);
  readonly completed = signal<boolean>(false);
  readonly startedAt = signal<string | null>(null);
  readonly sessionSet = signal<ChallengeSet | null>(null);

  // Derived values
  readonly currentSet = computed<ChallengeSet | null>(() => {
    const session = this.sessionSet();
    if (session) return session;
    const id = this.selectedSetId();
    if (!id) return null;
    return CHALLENGE_SETS.find((s) => s.id === id) ?? null;
  });

  readonly challenges = computed<Challenge[]>(() => this.currentSet()?.challenges ?? []);

  readonly currentChallenge = computed<Challenge | null>(() => {
    const list = this.challenges();
    const idx = this.currentIndex();
    return list[idx] ?? null;
  });

  readonly isFirst = computed<boolean>(() => this.currentIndex() <= 0);

  readonly isLast = computed<boolean>(() => {
    const total = this.challenges().length;
    return total > 0 && this.currentIndex() >= total - 1;
  });

  readonly progress = computed<number>(() => {
    const total = this.challenges().length;
    if (total === 0) return 0;
    // percent of steps visited (0..100)
    const idx = this.currentIndex();
    return Math.round((idx / total) * 100);
  });

  readonly isCurrentStepValid = computed<boolean>(() => {
    const challenge = this.currentChallenge();
    if (!challenge) return false;
    const idx = this.currentIndex();
    const ans = this.answers()[idx];
    return this.validateAnswer(challenge, ans);
  });

  constructor() {
    // Attempt to restore persisted state in browser context
    this.restore();

    // Persist on every change
    effect(() => {
      // read all to establish dependencies
      const snapshot = {
        schemaVersion: this.schemaVersion,
        selectedSetId: this.selectedSetId(),
        currentIndex: this.currentIndex(),
        answers: this.answers(),
        completed: this.completed(),
        startedAt: this.startedAt(),
        sessionSet: this.sessionSet(),
      };
      if (isBrowser()) {
        try {
          localStorage.setItem(this.storageKey, JSON.stringify(snapshot));
        } catch {
          // ignore storage errors
        }
      }
    });
  }

  initWithSet(setId: string): void {
    this.selectedSetId.set(setId);
    const base = CHALLENGE_SETS.find((s) => s.id === setId);
    const materialized = base ? materializeSet(base) : null;
    this.sessionSet.set(materialized);
    const length = materialized?.challenges.length ?? base?.challenges.length ?? 0;
    this.currentIndex.set(0);
    this.answers.set(Array.from({ length }, () => null));
    this.completed.set(false);
    this.startedAt.set(new Date().toISOString());
  }

  setAnswer(stepIndex: number, value: unknown): void {
    const arr = this.answers().slice();
    if (stepIndex < 0) return;
    // ensure array long enough
    while (arr.length <= stepIndex) arr.push(null);
    arr[stepIndex] = value;
    this.answers.set(arr);
  }

  next(): void {
    const total = this.challenges().length;
    const idx = this.currentIndex();
    if (idx < total - 1) {
      this.currentIndex.set(idx + 1);
    }
  }

  prev(): void {
    const idx = this.currentIndex();
    if (idx > 0) {
      this.currentIndex.set(idx - 1);
    }
  }

  complete(): void {
    this.completed.set(true);
  }

  reset(): void {
    this.selectedSetId.set(null);
    this.currentIndex.set(0);
    this.answers.set([]);
    this.completed.set(false);
    this.startedAt.set(null);
    this.sessionSet.set(null);
  }

  private validateAnswer(ch: Challenge, ans: unknown): boolean {
    switch (ch.type) {
      case 'image-grid': {
        const p = ch.payload as ImageGridPayload;
        if (!Array.isArray(ans)) return false;
        // Compare sets of indexes (order-insensitive)
        const a = new Set<number>(ans as number[]);
        const b = new Set<number>(p.solution);
        if (a.size !== b.size) return false;
        for (const n of a) if (!b.has(n)) return false;
        return true;
      }
      case 'math': {
        const p = ch.payload as MathPayload;
        const tol = p.tolerance ?? 0;
        const num = typeof ans === 'number' ? ans : Number(ans);
        return Number.isFinite(num) && Math.abs(num - p.expected) <= tol;
      }
      case 'text': {
        const p = ch.payload as TextPayload;
        if (typeof ans !== 'string') return false;
        if (p.pattern) {
          try {
            const re = new RegExp(p.pattern);
            return re.test(ans);
          } catch {
            // invalid pattern -> fallback to expected
          }
        }
        const expected = p.expected;
        const ci = p.caseInsensitive ?? true;
        return ci
          ? ans.trim().toLowerCase() === expected.trim().toLowerCase()
          : ans === expected;
      }
    }
  }

  private restore(): void {
    if (!isBrowser()) return;
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.schemaVersion !== this.schemaVersion) return;

      this.selectedSetId.set(parsed.selectedSetId ?? null);
      this.currentIndex.set(typeof parsed.currentIndex === 'number' ? parsed.currentIndex : 0);
      this.answers.set(Array.isArray(parsed.answers) ? parsed.answers : []);
      this.completed.set(!!parsed.completed);
      this.startedAt.set(parsed.startedAt ?? null);
      this.sessionSet.set(parsed.sessionSet ?? null);

      // Clamp indices and answers to current set length
      const len = this.challenges().length;
      if (this.currentIndex() >= len) this.currentIndex.set(len > 0 ? len - 1 : 0);
      if (this.answers().length !== len) {
        const arr = this.answers().slice(0, len);
        while (arr.length < len) arr.push(null);
        this.answers.set(arr);
      }
    } catch {
      // ignore restore errors
    }
  }
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
}

// Helpers to materialize a set with any randomized math challenges per session
import type { RandomMathConfig } from '../../data/challenge-sets';

function materializeSet(src: ChallengeSet): ChallengeSet {
  return {
    id: src.id,
    title: src.title,
    challenges: src.challenges.map((ch) => {
      if (ch.type === 'math') {
        const p = ch.payload as MathPayload & { random?: RandomMathConfig };
        if (!p.random) return ch;
        const generated = generateMath(p.random);
        return {
          ...ch,
          prompt: `Solve: ${generated.expression.replace('*', '×').replace('/', '÷')}`,
          payload: {
            expression: generated.expression,
            expected: generated.expected,
            tolerance: p.tolerance ?? 0,
          } satisfies MathPayload,
        } as Challenge;
      }

      if (ch.type === 'image-grid') {
        const p = ch.payload as ImageGridPayload & { shuffle?: boolean };
        if (!p.shuffle) return ch;
        const shuffled = shuffleImagesWithSolution(p.images, p.solution);
        return {
          ...ch,
          payload: {
            ...p,
            images: shuffled.images,
            solution: shuffled.solution,
          } as ImageGridPayload,
        } as Challenge;
      }

      return ch;
    }),
  };
}

function generateMath(cfg: RandomMathConfig): { expression: string; expected: number } {
  const min = Math.floor(cfg.min);
  const max = Math.floor(cfg.max);
  const op = cfg.ops[Math.floor(Math.random() * cfg.ops.length)];
  let a = randInt(min, max);
  let b = randInt(min, max);

  if (op === '-' && cfg.nonNegative !== false) {
    // ensure non-negative
    if (a < b) [a, b] = [b, a];
  }

  if (op === '/' && (cfg.integersOnly ?? true)) {
    // Friendly division: choose factors from a small times table (default 12)
    const table = Math.max(2, Math.min(cfg.tablesUpTo ?? 12, 20));
    let tries = 40;
    let found = false;
    while (tries-- > 0) {
      const divisor = randInt(2, table);
      const minQ = Math.max(1, Math.ceil(min / divisor));
      const maxQ = Math.min(table, Math.floor(max / divisor));
      if (minQ <= maxQ) {
        const q = randInt(minQ, maxQ);
        a = divisor * q;
        b = divisor;
        found = true;
        break;
      }
    }
    if (!found) {
      // Fallback: pick divisor, clamp quotient to fit within [min, max]
      const divisor = Math.max(2, Math.min(table, max));
      const maxQ = Math.max(1, Math.floor(max / divisor));
      const minQ = Math.max(1, Math.ceil(min / divisor));
      const q = Math.max(1, Math.min(maxQ, minQ));
      a = divisor * q;
      b = divisor;
    }
  }

  let expected: number = 0;
  switch (op) {
    case '+': expected = a + b; break;
    case '-': expected = a - b; break;
    case '*': {
      const table = Math.max(2, Math.min(cfg.multiplyTablesUpTo ?? cfg.tablesUpTo ?? 12, 20));
      let tries = 40;
      let found = false;
      while (tries-- > 0) {
        const f1 = randInt(2, table);
        const f2 = randInt(2, table);
        const prod = f1 * f2;
        if (prod >= min && prod <= max) {
          a = f1; b = f2; expected = prod; found = true; break;
        }
      }
      if (!found) {
        // Fallback to original a*b within bounds (best-effort clamp)
        expected = a * b;
        if (expected < min || expected > max) {
          const f1 = Math.min(table, Math.max(2, Math.floor(Math.sqrt(min))));
          const f2 = Math.min(table, Math.max(2, Math.floor(min / f1)));
          a = f1; b = f2; expected = a * b;
        }
      }
      break;
    }
    case '/': expected = b === 0 ? 0 : a / b; break;
    default: expected = a + b;
  }
  return { expression: `${a}${op}${b}`, expected };
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleImagesWithSolution(images: string[], solution: number[]): { images: string[]; solution: number[] } {
  const entries = images.map((img, idx) => ({ img, idx }));
  // Fisher-Yates shuffle
  for (let i = entries.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [entries[i], entries[j]] = [entries[j], entries[i]];
  }
  const newImages = entries.map(e => e.img);
  const solSet = new Set(solution);
  const newSolution: number[] = [];
  entries.forEach((entry, newIdx) => {
    if (solSet.has(entry.idx)) newSolution.push(newIdx);
  });
  newSolution.sort((a,b)=>a-b);
  return { images: newImages, solution: newSolution };
}
