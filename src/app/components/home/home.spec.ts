import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';
import { CaptchaState } from '../../core/state/captcha-state';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('startNew should init state and navigate to /captcha', () => {
    const state = TestBed.inject(CaptchaState);
    state.reset();
    const navigateSpy = spyOn((component as any).router, 'navigateByUrl');

    expect(state.selectedSetId()).toBeNull();
    component.startNew();

    expect(state.selectedSetId()).not.toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith('/captcha');
  });
});
