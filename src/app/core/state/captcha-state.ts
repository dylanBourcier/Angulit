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

  // Derived values
  readonly currentSet = computed<ChallengeSet | null>(() => {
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
    const set = CHALLENGE_SETS.find((s) => s.id === setId);
    const length = set?.challenges.length ?? 0;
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
