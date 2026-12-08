# Task Checklist: Dual-City Multi-Theme Photobooth Platform (V1)

## Phase 1: Foundation, Tooling & Deals
- [x] Task 1: Workspace scaffolding (`package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`)
  - Acceptance: `npm install`, `npm run typecheck`, and test runner initialize cleanly.
  - Verify: `npm run typecheck` exits 0.
  - Files: `package.json`, `tsconfig.json`, `tsconfig.server.json`, `vite.config.ts`
- [x] Task 2: Brand search (`names.json`) + `design-taste-frontend` deals & asset setup
  - Acceptance: Coined brand verified via search, `gate.mjs --start` armed, palette/type/hero/moments/effects/grounds/icons dealt and saved.
  - Verify: `names.json` written, `.taste-skill/` initialized, assets copied cleanly.
  - Files: `names.json`, `assets/` (and `public/assets/`)
- [x] Task 3: Shared contracts, 7 theme definitions (`theme-catalog`), and LRC audio catalog (`src/shared/`)
  - Acceptance: Strict Zod schemas, 7 complete 2026 theme specs, LRC parser, and built-in tracks implemented with unit tests.
  - Verify: `npx vitest run tests/unit/shared.test.ts` passes.
  - Files: `src/shared/types.ts`, `src/shared/themes.ts`, `src/shared/lrc.ts`, `src/shared/tracks.ts`, `tests/unit/shared.test.ts`

## Checkpoint: Foundation
- [x] Shared unit tests pass and TypeScript compiles cleanly.

## Phase 2: Backend API, SQLite WAL & Socket.IO Hub
- [x] Task 4: SQLite WAL database, Frame Vault, magic-byte validation, and REST API routes
  - Acceptance: Sessions persist with 128-bit NanoID `shareCode`, magic-byte check rejects spoofs, 409 prevents double-completion, 72h TTL reaper cleans expired blobs.
  - Verify: `npx vitest run tests/integration/api.test.ts` passes.
  - Files: `server/db/database.ts`, `server/middleware/security.ts`, `server/routes/sessions.ts`, `tests/integration/api.test.ts`
- [x] Task 5: Express app shell + Socket.IO live dual-city sync hub
  - Acceptance: `createApp()` serves REST + Socket.IO room sync (`join-room`, `sync-start`, `pose-progress`, `theme-sync`, ping/pong heartbeat) and static `dist/` in production.
  - Verify: `npx vitest run tests/integration/socket.test.ts` passes.
  - Files: `server/ws/syncHub.ts`, `server/index.ts`, `tests/integration/socket.test.ts`

## Checkpoint: Backend
- [x] All backend unit and Supertest/Socket integration tests pass.

## Phase 3: Client Media, WebGL2, Dithering, AI & Audio Engines
- [x] Task 6: WebGL2 LUT/Grain/Flash renderer + Floyd-Steinberg `384px` thermal ditherer + 2400×3600 strip compositor + WebM recorder
  - Acceptance: Pure dither function outputs strict 0/255 binary pixels; WebGL2 shader compiles with 2D fallback; compositor renders `1×4` & `2×4` strips with city/date/QR/stickers.
  - Verify: `npx vitest run tests/unit/media.test.ts` passes.
  - Files: `src/studio/media/dither.ts`, `src/studio/media/webglFilter.ts`, `src/studio/media/stripCompositor.ts`, `src/studio/media/recorder.ts`, `tests/unit/media.test.ts`
- [x] Task 7: Web Audio API synthesizer + `AudioContext` LRC lyric clock + MediaPipe Selfie Segmentation wrapper
  - Acceptance: `WebAudioLrcEngine` plays polyphonic synthesized tracks or decoded user MP3s, triggers 60Hz LRC lyric cues & shutter sounds, handles `visibilitychange`; segmentation fails closed to clean original feed if unavailable.
  - Verify: `npx vitest run tests/unit/audio.test.ts` passes.
  - Files: `src/studio/audio/webAudioLrc.ts`, `src/studio/media/segmentation.ts`, `tests/unit/audio.test.ts`

## Checkpoint: Media & Audio Engines
- [x] Media, dither, and audio unit tests pass.

## Phase 4: Dual-Surface UI (Landing Showcase + Photobooth Studio)
- [x] Task 8: `design-taste-frontend` editorial showcase (`index.html`, `privacy.html`, `terms.html`, `credits.html`)
  - Acceptance: Built strictly from dealt hero, palette, pairing, moments, effects, icons, and 1-section-per-screen recipes; routes `/?b=<code>` to `/booth?b=<code>`; passes `copy-lint`, `consistency`, `layout/check`, `perf`, and `gate.mjs` with `GATE: PASS`.
  - Verify: `gate.mjs` outputs `GATE: PASS`.
  - Files: `index.html`, `privacy.html`, `terms.html`, `credits.html`, `favicon.svg`, `share.jpg`
- [x] Task 9: Interactive Bilingual (EN/ID) Photobooth Studio (`/booth`) + Mechanical Dispenser Print Modal
  - Acceptance: Implements all 7 themes, Solo/Async/Live modes, `4 POSES · 1 SONG · 2 CITIES`, `YOUR HALF IS READY`, `YOUR HALF IS WAITING` side-by-side partner mirror, Purikura sticker/doodle editor, thermal receipt preview, dispenser print animation, and `SAVE THIS STRIP`.
  - Verify: Full Playwright E2E test suite passes across desktop & mobile viewports with zero console/page errors.
  - Files: `booth.html`, `src/studio/**`, `tests/e2e/photobooth.spec.ts`

## Checkpoint: Complete Application
- [x] `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`, and `gate.mjs` all pass cleanly.
