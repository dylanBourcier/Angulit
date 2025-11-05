# Angul‑It

An accessible, responsive Angular app that verifies you’re human through a short multi‑step captcha: select images, solve a simple math problem, and type a word. Each session uses randomized content and preserves progress on refresh.

## Table of contents

- Features
- Tech stack
- Getting started
- Usage and keyboard shortcuts
- Project structure
- Configuration (challenge sets)
- Testing
- Accessibility
- Troubleshooting

## Features

- Multi‑step captcha flow with Back/Next and a guarded results page
- Challenge types:
	- Image grid (3×3) with per‑session shuffle and solution remapping
	- Math with per‑session random generation (friendly times tables)
	- Text entry with case‑insensitive validation by default
- State management via Angular signals; state is persisted to localStorage and restored on reload
- Randomly assigned challenge set per session (A/B/C)
- Responsive layout (auto‑fit image grid, touch‑friendly buttons)
- Accessibility:
	- Keyboardable tiles (role=checkbox; Space/Enter toggles)
	- Visible focus, live region for validity, reduced‑motion support
	- Images non‑draggable and non‑selectable
- Subtle animations (tile select “pop”, step cross‑fade)

## Tech stack

- Angular 20 (standalone components, built‑in control flow)
- Angular signals for state
- Angular Router (with `canActivate` guard)
- Karma + Jasmine for unit testing
- NgOptimizedImage for performant images

## Getting started

Prerequisites
- Node 18+ and npm

Install dependencies
```bash
npm install
```

Start the dev server
```bash
npm start
# or
ng serve
```
Open http://localhost:4200/ in your browser. The app reloads on changes.

Build for production
```bash
npm run build
# output in dist/angul-it
```

Run unit tests
```bash
npm test
# or
ng test --watch=false
```

## Usage and keyboard shortcuts

1) Home → Start new challenge to begin (or Resume if a session exists)
2) Image grid → select all matching tiles
3) Math → enter the result (digits only)
4) Text → type the word

General rules
- Next/Finish stays disabled until the current step is valid
- Press Enter to advance when valid
- Use Back to revisit previous steps (answers are preserved)

Keyboard on image grid
- Tab to focus a tile; Space toggles selection

## Project structure (excerpt)

```
src/
	app/
		components/
			home/      # Start/resume
			captcha/   # Stepper UI and challenges
			result/    # Completion screen
		core/
			state/     # CaptchaState (signals, persistence)
			guards/    # Result guard
		data/
			challenge-sets.ts  # Challenge models and sets (A/B/C)
```

## Configuration (challenge sets)

Edit `src/app/data/challenge-sets.ts`.

- Image grid
	- `images`: array of 9 asset URLs
	- `solution`: array of correct tile indexes (0‑8)
	- `shuffle?: boolean`: when true, images are shuffled per session and the solution is remapped automatically

- Math
	- `expression`: string (placeholder; replaced if `random` provided)
	- `expected`: number (placeholder; replaced if `random` provided)
	- `tolerance?: number`: allowed error (default 0)
	- `random?: { min, max, ops, integersOnly?, nonNegative?, tablesUpTo?, multiplyTablesUpTo? }`
		- Division uses `tablesUpTo` to keep results in easy times tables
		- Multiplication can be constrained with `multiplyTablesUpTo`

- Text
	- `expected`: string
	- `caseInsensitive?: boolean` (default true)

Tip: Add a new set (e.g., `D`) and the app will randomly assign one per session.

## Testing

- Unit tests use TestBed with `provideRouter([])`; run with Chrome via Karma.
- Key coverage:
	- State transitions and persistence restore
	- Guard behavior for `/result`
	- Component behavior (Next disabled until valid, keyboard toggle on tiles)

Run tests once
```bash
ng test --watch=false
```

## Accessibility

- Keyboard: tiles are focusable checkboxes; Space toggles; inputs get focus on step change
- Screen reader: live announcements for validity; descriptive labels
- Visuals: high‑contrast focus rings; large touch targets
- Motion: respects `prefers-reduced-motion`

## Troubleshooting

- Tests don’t start: ensure a recent Chrome is available for Karma
- Port conflicts: dev server uses 4200; stop other processes or run `ng serve --port 4300`
- State “stuck”: clear `localStorage` key `angul-it.captchaState.v1`
- Node version: prefer Node 18+ for Angular 20 toolchain

---

Made with Angular standalone components and signals.
