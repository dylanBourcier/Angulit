import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CaptchaState } from '../../core/state/captcha-state';
import { getRandomSet } from '../../data/challenge-sets';

@Component({
  selector: 'app-home',
  imports: [],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly router = inject(Router);
  readonly state = inject(CaptchaState);

  readonly hasUnfinished = computed(() => {
    return !!this.state.selectedSetId() && !this.state.completed();
  });

  startNew(): void {
    const set = getRandomSet();
    this.state.initWithSet(set.id);
    this.router.navigateByUrl('/captcha');
  }

  resume(): void {
    this.router.navigateByUrl('/captcha');
  }
}
