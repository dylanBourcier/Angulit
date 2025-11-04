import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Result } from './result';
import { CaptchaState } from '../../core/state/captcha-state';

describe('Result', () => {
  let component: Result;
  let fixture: ComponentFixture<Result>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Result],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Result);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('restart should reset state and navigate home', () => {
    const state = TestBed.inject(CaptchaState);
    state.initWithSet('A');
    const navigateSpy = spyOn((component as any).router, 'navigateByUrl');
    component.restart();
    expect(state.selectedSetId()).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith('/');
  });
});
