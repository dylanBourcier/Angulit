import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { CaptchaState } from '../../core/state/captcha-state';

import { Captcha } from './captcha';

describe('Captcha', () => {
  let component: Captcha;
  let fixture: ComponentFixture<Captcha>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Captcha],
      providers: [provideRouter([])],
    })
    .compileComponents();

    fixture = TestBed.createComponent(Captcha);
    component = fixture.componentInstance;
    // Initialize state with a known set so the first step is image-grid
  const state = TestBed.inject(CaptchaState);
  state.initWithSet('A');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('Next is disabled until current step is valid (image-grid first)', () => {
    const btn = fixture.debugElement.query(By.css('footer .btn-primary'))!
      .nativeElement as HTMLButtonElement;
    expect(btn.disabled).toBeTrue();

    // Select the expected indexes for set A (1,4,7)
    const tiles = fixture.debugElement.queryAll(By.css('.image-tile'));
    // Toggle 3 expected indexes
    [1,4,7].forEach(i => tiles[i].nativeElement.click());
    fixture.detectChanges();

    expect(btn.disabled).toBeFalse();
  });
});
