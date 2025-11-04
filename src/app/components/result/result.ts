import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CaptchaState } from '../../core/state/captcha-state';

@Component({
  selector: 'app-result',
  imports: [],
  templateUrl: './result.html',
  styleUrl: './result.css',
})
export class Result {
  private readonly router = inject(Router);
  readonly state = inject(CaptchaState);

  restart(): void {
    this.state.reset();
    this.router.navigateByUrl('/');
  }
}
