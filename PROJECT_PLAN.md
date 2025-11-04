# Angul‑It – Implementation Plan (No Code)

This plan translates the Subject and Audit into a clean, testable Angular v20 app using standalone components and signals. It focuses on clarity, small surfaces, and verifiable outcomes.

## Goals

- Multi‑stage captcha with varied challenges.
- Strict per‑step validation; cannot advance until valid.
- State persists across refresh (localStorage) and drives flow.
- Result page is guarded and reachable only after completion.
- Bonus-ready: random challenge sets, animations, responsive layout, and tests.

## Architecture Overview

- App style: Angular v20, standalone components, signals, zoneless change detection.
- Components: `Home`, `Captcha` (stepper), `Result`.
- Routing: `''` → Home, `'captcha'` → Captcha, `'result'` → Result (guarded).
- State: `CaptchaState` service (signals) + browser persistence (localStorage).
- Data: challenge sets (image grid, math, text) defined as static data assets.
- SSR (optional): keep any storage access browser‑only; Express server untouched unless needed.

## Phase 1 — Foundation

1) Verify setup
- Confirm `npm start` serves the app and `npm test` executes.
- Ensure styles from `src/styles.css` are global; component styles remain scoped.

2) Define challenge model (data‑first)
- Decide supported types: image‑grid, math, text.
- Data shape (conceptual):
  - Challenge: id, type, prompt, payload (type‑specific), validator or correctAnswer, optional hint, weight/points.
  - ChallengeSet: id, title, challenges: Challenge[].
- Prepare 2–3 sets to enable random assignment per session.

3) State service contract (signals)
- Tracked signals: selectedSetId, currentIndex, answers[], completed, startedAt.
- Derived/computed: currentChallenge, isFirst/isLast, progress%.
- Methods: initWithSet(id), setAnswer(step, value), next(), prev(), complete(), reset().
- Persistence: write‑through to localStorage on change; restore on app start; include version key for schema changes.
- Error handling: ignore corrupted storage; fall back to clean state.

4) Routing and access control
- Routes defined as above.
- Guard for `'result'`: allow only if `completed === true`; otherwise redirect to `'captcha'`.

## Phase 2 — User Flow

5) Home flow
- UI: short intro + CTA “Start challenge”. Optional: “Resume previous” if unfinished session exists.
- On Start: pick a random set, reset state, navigate to `/captcha`.

6) Captcha stepper
- Layout: header with progress (e.g., “Step 2/5”), main area for the current challenge, footer with Back/Next.
- Behavior: Next disabled until current challenge is valid. Back available except on first step.
- Revisiting: editing previous steps keeps persisted answers.

7) Results page
- Guarded access only after completion.
- Content: friendly success message, brief summary of challenges/answers (no PII), and a “New challenge” button → reset + Home.

## Phase 3 — Challenge Types (UX + Validation)

8) Validation strategy
- Option A (recommended): Reactive Forms per challenge type (robust errors/validators).
- Option B: Signals + custom validators for lightweight setup.
- Rule: don’t enable Next until valid; show concise, accessible error feedback.

9) Image grid challenge
- UX: CSS Grid responsive layout; selected state clearly visible.
- Data: list of image URLs and a rule (e.g., “Select all images with bridges”).
- Validation: at least one image selected and matches target rule.
- Perf: prefer `NgOptimizedImage`.

10) Math challenge
- UX: prompt + input field; allow keyboard only numbers; simple formatting.
- Validation: exact or tolerant check (e.g., integer only or within tolerance for floats).

11) Text challenge
- UX: prompt + input; optional case‑insensitive check; trim spaces.
- Validation: match against expected text or pattern.

## Phase 4 — Quality & Experience

12) Responsiveness and theme
- Use global tokens in `src/styles.css` (`:root` variables). Ensure layouts adapt to mobile (grid `minmax`, buttons stacked on narrow screens).

13) Transitions / animations (bonus)
- Subtle step transitions (fade/slide) that don’t hinder a11y or performance.

14) Accessibility (a11y)
- Keyboard: Tab order, Space/Enter toggles for grid items.
- Focus: programmatic focus to the main heading on step change.
- ARIA: roles/labels for grids and feedback regions.
- Contrast: use your gray and accent tokens to meet WCAG.

15) Persistence & SSR safety
- Only touch `localStorage` in the browser; guard with platform checks if SSR is enabled.
- Handle corrupted storage gracefully; include `schemaVersion` in persisted data.

## Phase 5 — Testing

16) Unit tests (targeted)
- State service: next/prev bounds, persistence write/read, reset, complete flag.
- Guard: navigation allowed/blocked based on `completed`.
- Components: Next disabled until valid; navigation triggers; restoring state after simulated refresh.

17) Optional integration tests
- A basic flow that completes a small set end‑to‑end in the browser runner.

## Deliverables Checklist (map to Audit)

- [ ] Setup & installation: app runs; tests run.
- [ ] Components: Home, Captcha, Result present and routed.
- [ ] Captcha: multiple challenges across steps; user can revisit previous.
- [ ] Validation: strict per step; cannot proceed until valid.
- [ ] State management: signals service; progress persists across refresh.
- [ ] Results page: guarded redirect; feedback message; restart option.
- [ ] Bonus — multiple sets: randomly assign per session.
- [ ] Bonus — transitions: subtle animations between steps.
- [ ] Bonus — responsiveness: works well on mobile/desktop.
- [ ] Bonus — unit tests: service, guard, and critical component cases.

## Risks & Mitigations

- Corrupted storage → try/catch parsing; reset to clean state.
- Over‑engineering validation → keep rules small and type‑specific.
- Navigation edge cases → clamp indices in `next/prev`; recompute validity on restore.
- SSR pitfalls → gate window/storage usage; no server‑only code needed for core flow.

## Suggested Iteration Order (Time‑boxed)

1) Data shape + state contract (1–2h): write tests for transitions and persistence.
2) Routing + guard (0.5h): static placeholder components first.
3) Stepper UX with one challenge type (1–2h): wire validation + Next/Back.
4) Add remaining challenge types (1–2h): math, text.
5) Results page + guard validation (0.5h).
6) Persistence polish + restore/resume (0.5h).
7) Responsiveness + small animations (0.5–1h).
8) Tests pass, docs touch‑up (0.5–1h).

## Notes for this Repository

- Use standalone components and signals (matches existing `app` files).
- Global tokens belong in `src/styles.css` under `:root`; keep component styles scoped.
- Build & run (reference):
  - Dev: `npm start` (port 4200).
  - Build: `npm run build` → `dist/angul-it`.
  - SSR run (if used): `npm run serve:ssr:angul-it` (Express ESM server on port 4000 by default).

---

When you’re ready, start at Phase 1 and move top‑down; each phase is small and verifiable. Keep commits focused (one feature per commit) and update tests alongside behavior changes.