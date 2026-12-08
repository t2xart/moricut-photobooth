# Implementation Plan: Dual-City Multi-Theme Photobooth Platform (V1)

Source spec: `spec/SPEC-photobooth-v1.md`
Capability map: `spec/capability-map.md`

## Overview
Build a complete full-stack dual-city multi-theme 2026 photobooth web platform combining:
1. A `design-taste-frontend` (`tasteskill 2.5.1`) compliant editorial showcase landing page at `/` (`index.html`), routing `?b=<code>` links directly to the studio.
2. A React 19 + TypeScript interactive Photobooth Studio (`/booth`) supporting 7 2026 visual themes, WebGL2 shaders, Floyd-Steinberg `384px` thermal receipt dithering, MediaPipe Selfie Segmentation (with deterministic fallback), Web Audio + LRC synchronized lyric choreography, Purikura sticker/doodle editing, mechanical dispenser print reveal, and 300-DPI PNG / WebM export.
3. An Express 5 + Socket.IO + SQLite WAL backend supporting `?b=<code>` async handoffs, real-time two-city countdown rooms, magic-byte MIME validation, rate limiting, and 72-hour ephemeral storage cleanup.

## Architecture Decisions
- **ADR-001**: React 19 + Vite 6 + TypeScript paired with Express 5 + Socket.IO + `better-sqlite3` (WAL) on a single origin (`dist/` served by Express in production, Vite proxy in dev).
- **ADR-002**: Dual-mode synchronization (`async_ldr` via `?b=<code>` + `live_ldr` via Socket.IO room clock sync + `solo`) paired with precision `AudioContext` + `requestAnimationFrame` LRC playback and bring-your-own-audio support.
- **ADR-003**: Dual-surface isolation (`/` passes `tasteskill 2.5.1` `gate.mjs`, `/booth` delivers full interactive studio ergonomics).

## Task List

### Phase 1: Foundation, Tooling & Deals
- [ ] Task 1: Initialize `package.json`, TypeScript strict configs, Vitest, ESLint, Vite multi-entry build, and copy `tasteskill` assets (`public/assets`, `assets`).
- [ ] Task 2: Execute `design-taste-frontend` deals (`gate.mjs --start`, `layout/deal.mjs`, `start.mjs deal/css`, `moments.mjs`, `effects.mjs`, `backgrounds/pick.mjs`, `icons.mjs`) and verify coined brand name (`names.json`).
- [ ] Task 3: Author shared TypeScript contracts, 7 theme definitions (`theme-catalog`), LRC parser & built-in soundtrack specs (`src/shared/`), plus TDD unit tests.

### Checkpoint: Foundation
- [ ] Typecheck passes, shared unit tests pass, dealt tokens & assets verified.

### Phase 2: Backend API, SQLite WAL & Socket.IO Hub
- [ ] Task 4: Implement SQLite WAL schema, ephemeral WebP Frame Vault, magic-byte validator, Zod request guards, TTL reaper, and REST routes (`/api/health`, `/api/sessions`, `/api/sessions/:code`, `/api/sessions/:code/complete`).
- [ ] Task 5: Implement Socket.IO live dual-city sync hub (`join-room`, `sync-countdown`, `theme-change`, `presence`, `heartbeat`) and Supertest API + Socket integration tests.

### Checkpoint: Backend
- [ ] All backend unit & Supertest integration tests pass; security boundaries verified.

### Phase 3: Client Media, WebGL2, Dithering, AI & Audio Engines
- [ ] Task 6: Build WebGL2 3D LUT / grain / flash / light-leak renderer + pure Floyd-Steinberg `384px` thermal ditherer + 2400×3600 PNG strip compositor + MediaRecorder WebM exporter (`src/studio/media/`) with TDD tests.
- [ ] Task 7: Build Web Audio API synthesizer + `AudioContext` LRC lyric engine + shutter/countdown audio cues + optional MediaPipe Selfie Segmentation manager (`src/studio/audio/`, `src/studio/media/segmentation.ts`).

### Checkpoint: Media & Audio Engines
- [ ] Media/Audio/Dither unit tests pass; shaders compile cleanly with graceful 2D Canvas fallback.

### Phase 4: Dual-Surface UI (Landing Showcase + Photobooth Studio)
- [ ] Task 8: Build `design-taste-frontend` compliant landing page (`index.html` + legal subpages + `share.jpg` + `favicon.svg` + query redirect for `/?b=<code>`) and pass `copy-lint`, `consistency`, `layout/check`, `perf`, and `gate.mjs`.
- [ ] Task 9: Build full Bilingual (EN/ID) Photobooth Studio UI (`/booth`): 7-theme switcher, Demo/Webcam viewfinder, `4 POSES · 1 SONG · 2 CITIES` lyric stage, `YOUR HALF IS READY` handoff, `YOUR HALF IS WAITING` side-by-side partner mirror, Purikura sticker/doodle editor, and mechanical dispenser print modal.

### Checkpoint: Complete Application & Verification
- [ ] Build succeeds (`npm run build`), `gate.mjs` prints `GATE: PASS`, Vitest unit+integration tests pass, and Playwright E2E verifies full desktop + mobile flows with zero console/page errors.

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Headless test environments lack webcam hardware | High | Provide built-in "Studio Demo Portrait Feed" + custom image upload alongside `getUserMedia` |
| WebGL2 / MediaPipe unavailable on restricted GPUs | Medium | Automatic graceful fallback to CSS/2D Canvas LUT & solid background |
| `design-taste-frontend` gate rules violated by app chrome | High | Isolate `/` editorial showcase (`index.html`) strictly to `tasteskill 2.5.1` recipes and route `/booth` & `/?b=<code>` to Studio SPA |
| Copy-lint or `consistency.mjs` flags wording or tablet layout | Medium | Follow `copy-voice.md` register, test 1440/1024/820/768/390/320 viewports explicitly |
