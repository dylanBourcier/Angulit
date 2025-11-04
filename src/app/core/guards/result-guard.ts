import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CaptchaState } from '../state/captcha-state';

export const resultGuard: CanActivateFn = (route, state) => {
  const cs = inject(CaptchaState);
  const router = inject(Router);
  return cs.completed() ? true : router.createUrlTree(['']);
};
