---
applyTo: '**'
---

# Repository-specific instructions for AI coding agents

This file contains concise, actionable guidance for automated coding agents working on this Angular (v20) project. Focus on discoverable patterns and concrete file references.

<!-- NOTE: This file is repo-specific. The canonical Angular LLM/system instruction set is in `instructions.md` at the project root; read that for general Angular conventions that are intentionally kept up-to-date. -->

Quick summary

- This is a modern Angular standalone-components application with optional server-side rendering (SSR) using @angular/ssr and an Express wrapper in `src/server.ts`.
- Entrypoints:
  - Client bootstrap: `src/main.ts`
  - Server bootstrap (SSR): `src/main.server.ts`
  - Express server: `src/server.ts` (used to run the built SSR bundle)
- App-level configuration and routing:
  - Browser config: `src/app/app.config.ts`
  - Server config: `src/app/app.config.server.ts`
  - Client routes: `src/app/app.routes.ts`
  - Server routes (SSR behaviour): `src/app/app.routes.server.ts`

What to change and why (high-value areas)

- For UI changes or new components, prefer standalone components and update `src/app/app.routes.ts` for client routes. Keep components small and single-responsibility (the project uses signals for state).
- For SSR-related changes (prerendering, server routes, APIs), edit `src/app/app.config.server.ts`, `src/app/app.routes.server.ts`, and `src/server.ts`.
  - `src/server.ts` contains an Express app and the exported `reqHandler` used by dev/server tooling.

Developer workflows and commands

- Development server: `npm start` (runs `ng serve`). Dev server defaults to port 4200.
- Build (browser + server/SSR): `npm run build` (runs `ng build`). The Angular build is configured in `angular.json` and emits browser/server outputs under `dist/angul-it`.
- Run SSR-built server: `npm run serve:ssr:angul-it` (runs the built Node server from `dist/angul-it/server/server.mjs`). The Express server in `src/server.ts` expects `PORT` (defaults to 4000).
- Tests: `npm test` (Karma + Jasmine; see `tsconfig.spec.json` and `angular.json` test configuration).

Project-specific conventions (observed)

- Standalone components over NgModules. Refer to `src/app/app.ts` for the root component pattern.
- Use of Angular signals and zoneless change detection (see `src/app/app.config.ts`). Prefer `signal`, `computed`, and `update` patterns.
- Templates: small inline templates are encouraged for small components. The repository uses `templateUrl` in the root component as an exception; match the existing style for the area you edit.
- Server rendering: `app.routes.server.ts` marks all paths with `RenderMode.Prerender` (catch-all). If adding dynamic server-only endpoints, update `src/server.ts` and export handlers through `reqHandler`.

Integration points and dependencies

- Server-side: `express` and `@angular/ssr` (check `package.json` dependencies). When editing server code, prefer ESM imports and `import.meta` usage (see `src/server.ts`).
- Static assets are served from `public/` (configured in `angular.json` build assets). When adding assets, place them under `public/` and reference them from templates or styles.

Small examples and patterns

- Add a new client route (example):

  - Update `src/app/app.routes.ts` by pushing a Routes entry (lazy-load or direct component import).
  - Ensure any server prerender rules that should differ from the catch-all are added to `src/app/app.routes.server.ts`.

- Add an Express API endpoint (example):
  - Edit `src/server.ts` and add `app.get('/api/your-endpoint', (req, res) => { ... })` before the static and catch-all handlers.
  - Keep the handler synchronous or return a Promise; the server code expects a Promise and uses `writeResponseToNodeResponse` on success.

Files to inspect first when starting work

- `package.json` — scripts and dependencies
- `angular.json` — build targets and SSR wiring
- `src/main.ts`, `src/main.server.ts`, `src/server.ts` — bootstrapping paths
- `src/app/app.config*.ts`, `src/app/app.routes*.ts` — routing and SSR configuration
- `src/app/app.ts`, `src/app/app.html`, `src/app/app.css` — root component template/style and signals usage

Edge cases and gotchas

- The project uses ESM (import.meta.dirname) and recent Angular features — prefer Node/Electron patterns compatible with ESM when editing server files.
- `NgOptimizedImage` is recommended by the project's developer guidelines (see `instructions.md`) — avoid inlining base64 images for optimized images.

If you modify the build or server behavior

- After changes to SSR/server code, run a production build and then `npm run serve:ssr:angul-it` locally to smoke test server rendering. The built server is an ESM module; run it with a Node version that supports ESM (Node 18+ recommended).

When in doubt

- Prefer following patterns already present in the repo (signals, standalone components, ESM server). Reference exact files above rather than introducing new architecture.

Ask the human for

- Which Node version the CI/production environment uses (if you need to change server ESM patterns).
- Any preferred testing pattern for SSR endpoints (unit vs integration) if you add API endpoints.

---

End of file.

## Agent contract (tiny)

- Inputs: repository files and the current branch. Don't change project-wide configs unless asked. Keep patches small and focused.
- Outputs: small PRs or edits (single feature/bugfix per PR) with a short description and tests when applicable.
- Error modes: if a change requires a Node version different from the repo's expected runtime, call out the required version and do not modify `src/server.ts` to force a breaking change.

## Quick examples

1. Add a minimal Express API endpoint (place before the static and catch-all handlers in `src/server.ts`):

```ts
// ...existing code...
app.get('/api/health', async (req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});
// ...existing code...
```

2. Add a client route (edit `src/app/app.routes.ts`):

```ts
import { Routes } from '@angular/router';
import { MyFeature } from './features/my-feature.component';

export const routes: Routes = [{ path: 'feature', component: MyFeature }];
```

## Smoke test commands

Run development server:

```bash
npm start
```

Build and run SSR bundle (requires a Node 18+ runtime for ESM):

```bash
npm run build
npm run serve:ssr:angul-it
```

---

Small, targeted changes only. If you want larger refactors, request a design plan first.
