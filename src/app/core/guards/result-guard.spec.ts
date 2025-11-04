import { TestBed } from '@angular/core/testing';
import { CanActivateFn, Router, provideRouter } from '@angular/router';
import { resultGuard } from './result-guard';
import { CaptchaState } from '../state/captcha-state';

describe('resultGuard', () => {
  const exec: CanActivateFn = (...params) =>
    TestBed.runInInjectionContext(() => resultGuard(...params));

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
  });

  it('redirects to / when not completed', () => {
    const cs = TestBed.inject(CaptchaState);
    const router = TestBed.inject(Router);
    cs.reset();
    const res = exec({} as any, {} as any);
    expect(res).toEqual(router.createUrlTree(['']));
  });

  it('allows navigation when completed', () => {
    const cs = TestBed.inject(CaptchaState);
    cs.complete();
    const res = exec({} as any, {} as any);
    expect(res).toBeTrue();
  });
});
