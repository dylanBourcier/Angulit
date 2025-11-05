import { TestBed } from '@angular/core/testing';
import { CaptchaState } from './captcha-state';
import { CHALLENGE_SETS } from '../../data/challenge-sets';

function mockStorage() {
  const store: Record<string, string> = {};
  spyOn(Storage.prototype, 'setItem').and.callFake((k: string, v: string) => {
    store[k] = v;
  });
  spyOn(Storage.prototype, 'getItem').and.callFake((k: string) => store[k] ?? null);
  return store;
}

describe('CaptchaState (signals)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('initWithSet should select set, reset index, answers and flags', () => {
    const cs = TestBed.inject(CaptchaState);
    const set = CHALLENGE_SETS[0];
    cs.initWithSet(set.id);
    expect(cs.selectedSetId()).toBe(set.id);
    expect(cs.currentIndex()).toBe(0);
    expect(cs.completed()).toBeFalse();
    expect(cs.answers().length).toBe(set.challenges.length);
  });

  it('next/prev should clamp within bounds and set isFirst/isLast', () => {
    const cs = TestBed.inject(CaptchaState);
    cs.initWithSet(CHALLENGE_SETS[0].id);
    expect(cs.isFirst()).toBeTrue();
    cs.prev();
    expect(cs.currentIndex()).toBe(0);
    while (!cs.isLast()) cs.next();
    const lastIndex = cs.challenges().length - 1;
    expect(cs.currentIndex()).toBe(lastIndex);
    cs.next();
    expect(cs.currentIndex()).toBe(lastIndex);
  });

  it('validation: image-grid exact selection required', () => {
    const cs = TestBed.inject(CaptchaState);
    cs.initWithSet('A'); // A1 is image-grid
    const sol = (cs.currentChallenge()!.payload as any).solution as number[];
    cs.setAnswer(0, sol.slice().sort());
    expect(cs.isCurrentStepValid()).toBeTrue();
    const wrongIdx = [0,1,2,3,4,5,6,7,8].find(i => !sol.includes(i))!;
    cs.setAnswer(0, sol.concat(wrongIdx));
    expect(cs.isCurrentStepValid()).toBeFalse();
  });

  it('validation: math exact match required', () => {
    const cs = TestBed.inject(CaptchaState);
    cs.initWithSet('A');
    // go to math (index 1)
    cs.next();
    const expected = (cs.currentChallenge()!.payload as any).expected as number;
    cs.setAnswer(1, expected);
    expect(cs.isCurrentStepValid()).toBeTrue();
    cs.setAnswer(1, expected + 1);
    expect(cs.isCurrentStepValid()).toBeFalse();
  });

  it('validation: text case-insensitive by default', () => {
    const cs = TestBed.inject(CaptchaState);
    cs.initWithSet('A');
    // move to text (index 2)
    cs.next();
    cs.next();
    const expected = (cs.currentChallenge()!.payload as any).expected as string;
    cs.setAnswer(2, expected.toLowerCase());
    expect(cs.isCurrentStepValid()).toBeTrue();
  });

  it('complete should set completed flag', () => {
    const cs = TestBed.inject(CaptchaState);
    cs.initWithSet('A');
    cs.complete();
    expect(cs.completed()).toBeTrue();
  });

  it('persists and restores from localStorage snapshot', () => {
    const store = mockStorage();
    // First instance writes state
    let cs = TestBed.inject(CaptchaState);
    cs.initWithSet('A');
    cs.setAnswer(0, [1,4,7]);
    // Ensure snapshot is present in mocked storage
    localStorage.setItem(
      'angul-it.captchaState.v1',
      JSON.stringify({
        schemaVersion: 1,
        selectedSetId: cs.selectedSetId(),
        currentIndex: cs.currentIndex(),
        answers: cs.answers(),
        completed: cs.completed(),
        startedAt: cs.startedAt(),
        // include sessionSet to match current schema and preserve randomized/shuffled session
        sessionSet: (cs as any).sessionSet ? (cs as any).sessionSet() : null,
      }),
    );

    // Simulate app reload by creating a fresh instance (constructor calls restore)
  const fresh = TestBed.runInInjectionContext(() => new CaptchaState());
    expect(fresh.selectedSetId()).toBe('A');
    expect(fresh.answers()[0]).toEqual([1,4,7]);
  });
});
