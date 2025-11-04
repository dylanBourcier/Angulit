import { Component, computed, effect, inject, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CaptchaState } from '../../core/state/captcha-state';
import { Challenge, ImageGridPayload, MathPayload, TextPayload } from '../../data/challenge-sets';

@Component({
  selector: 'app-captcha',
  imports: [RouterLink, NgOptimizedImage],
  templateUrl: './captcha.html',
  styleUrl: './captcha.css',
})
export class Captcha implements AfterViewInit {
  private readonly router = inject(Router);
  readonly state = inject(CaptchaState);

  @ViewChild('answerInput') answerInput?: ElementRef<HTMLInputElement>;

  readonly total = computed(() => this.state.challenges().length);
  readonly step = computed(() => this.state.currentIndex() + 1);
  readonly challenge = computed<Challenge | null>(() => this.state.currentChallenge());
  readonly isValid = computed<boolean>(() => this.state.isCurrentStepValid());

  readonly imageGrid = computed<ImageGridPayload | null>(() => {
    const c = this.challenge();
    return c?.type === 'image-grid' ? (c.payload as ImageGridPayload) : null;
  });

  readonly mathPayload = computed<MathPayload | null>(() => {
    const c = this.challenge();
    return c?.type === 'math' ? (c.payload as MathPayload) : null;
  });

  readonly textPayload = computed<TextPayload | null>(() => {
    const c = this.challenge();
    return c?.type === 'text' ? (c.payload as TextPayload) : null;
  });

  // Current answer helpers (for prefilling when navigating back)
  readonly currentAnswer = computed<unknown>(() => {
    const idx = this.state.currentIndex();
    return this.state.answers()[idx];
  });

  mathValue(): string {
    const v = this.currentAnswer();
    if (v === null || v === undefined) return '';
    return String(v);
  }

  textValue(): string {
    const v = this.currentAnswer();
    return typeof v === 'string' ? v : '';
  }

  constructor() {
    // Focus input whenever the current challenge changes to math/text
    effect(() => {
      const ch = this.challenge();
      if (ch && (ch.type === 'math' || ch.type === 'text')) {
        queueMicrotask(() => this.focusAnswer());
      }
    });
  }

  ngAfterViewInit(): void {
    const ch = this.challenge();
    if (ch && (ch.type === 'math' || ch.type === 'text')) {
      queueMicrotask(() => this.focusAnswer());
    }
  }

  private focusAnswer(): void {
    const el = this.answerInput?.nativeElement;
    if (el) {
      el.focus();
      // Move caret to end for text inputs
      const val = el.value;
      el.value = '';
      el.value = val ?? '';
    }
  }

  // Helpers for image-grid selection
  selectedIndexes(): number[] {
    const idx = this.state.currentIndex();
    const ans = this.state.answers()[idx];
    return Array.isArray(ans) ? (ans as number[]) : [];
  }

  isSelected(i: number): boolean {
    return this.selectedIndexes().includes(i);
  }

  toggleIndex(i: number): void {
    const current = new Set(this.selectedIndexes());
    if (current.has(i)) current.delete(i); else current.add(i);
    this.state.setAnswer(this.state.currentIndex(), Array.from(current.values()).sort((a,b)=>a-b));
  }

  // Handlers for math/text
  onMathInput(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const raw = input.value ?? '';
    // Keep only digits 0-9
    const digits = raw.replace(/[^0-9]/g, '');
    if (digits !== raw) input.value = digits;
    const num = digits === '' ? null : Number(digits);
    this.state.setAnswer(this.state.currentIndex(), num);
  }

  onMathKeyDown(ev: Event): void {
    const e = ev as KeyboardEvent;
    const allowedControl = [
      'Backspace',
      'Delete',
      'ArrowLeft',
      'ArrowRight',
      'Tab',
      'Home',
      'End',
      'Enter',
    ];
    if (allowedControl.includes(e.key)) return; // allow control keys
    // Allow Ctrl/Cmd shortcuts (copy/paste/select-all)
    if (e.ctrlKey || e.metaKey) return;
    // Allow digits only
    if (/^[0-9]$/.test(e.key)) return;
    e.preventDefault();
  }

  onTextInput(ev: Event): void {
    const value = (ev.target as HTMLInputElement).value ?? '';
    this.state.setAnswer(this.state.currentIndex(), value);
  }

  back(): void {
    this.state.prev();
  }

  next(): void {
    if (!this.isValid()) return;
    if (this.state.isLast()) {
      this.state.complete();
      this.router.navigateByUrl('/result');
    } else {
      this.state.next();
    }
  }

  onEnter(ev: Event): void {
    // Only advance when the current step is valid
    if (this.isValid()) {
      ev.preventDefault();
      this.next();
    }
  }

}
