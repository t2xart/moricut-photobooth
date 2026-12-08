# Spec: Dual-City Multi-Theme Photobooth Platform — V1

> Authored per `agent-skills/spec-driven-development` (Phase 1) & `fullstack-guardian` (Three-Perspective Security/Frontend/Backend Design).

## Surface Assumptions (To Confirm Before Phase 2)
```text
ASSUMPTIONS I'M MAKING:
1. Language: The editorial landing & core video-faithful booth phrases ("4 POSES · 1 SONG · 2 CITIES", "YOUR HALF IS READY", "YOUR HALF IS WAITING") use clean English by default, with an instant EN / ID (Bahasa Indonesia) UI toggle inside the Studio.
2. Stack: Full-stack TypeScript (React 19 + Vite 6 frontend, Express 5 + Socket.IO + SQLite WAL backend on Node.js 22) running out-of-the-box locally with zero external cloud keys required.
3. Dual Surface: "/" is a design-taste-frontend compliant editorial showcase (passing gate.mjs), while "/booth" and "/?b=<code>" launch straight into the interactive Multi-Theme Photobooth Studio.
4. Music & Lyrics: Ships with 4 original Web Audio synthesized date-night tracks with real-time LRC lyric cues (copyright-safe) plus local MP3/LRC file drop-in so users can use any personal song locally.
5. Hardware-Free Fallback: Users or automated tests without a physical webcam can test the full workflow using a built-in "Studio Portrait / Demo Pose Feed" or image upload fallback.
-> Correct me now or approve to proceed with Phase 2 (Planning & Implementation).
```

---

## 1. Objective
Build a complete, production-grade **Multi-Theme & Long-Distance Photobooth Web Platform** inspired directly by the viral dual-city photobooth video (`Referensi/new date idea for your long distance relationship 🤍.mp4`) and enriched with seven authentic **2026 photobooth aesthetics**.

### Core User Stories & Acceptance Criteria
1. **Video-Faithful LDR Async Flow (`4 POSES · 1 SONG · 2 CITIES`)**:
   - Partner A selects a theme, track, and optional City A label, then triggers a 4-pose session synced to real-time LRC song lyrics and `3-2-1` visual/audio countdowns.
   - Left column (`4×1`) of the `2×4` strip captures sequentially while showing live webcam preview, shot counter (`1/4`–`4/4`), and active `POSING` badge.
   - Upon completing 4 poses, the `YOUR HALF IS READY` screen renders with `SEND THE LINK` (copyable `/?b=<shareCode>` URL), `RETAKE`, and a half-exposed `2×4` strip.
   - Opening `/?b=<shareCode>` renders `YOUR HALF IS WAITING`: Partner A's 4 captured poses remain visible in the left column while Partner B captures poses 1–4 **side-by-side** in the right column for coordinated long-distance poses (half-heart, shoulder lean, mirror framing).
2. **Mechanical Strip Dispenser Animation & Review Modal**:
   - Completing all poses triggers a smooth mechanical tabletop strip-printer reveal where the physical strip extrudes vertically into a catch tray (theme-matched casing: minimalist studio dispenser, thermal receipt printer, or arcade Purikura slot; skips smoothly under `prefers-reduced-motion`).
   - Final strip modal displays full crisp artwork with `SAVE THIS STRIP` (high-res `2400×3600` PNG or `384px` thermal dithered PNG) and `CLOSE`.
3. **7 Distinct 2026 Themes (Unified Multi-Layer Engine)**:
   - `other-half`: Editorial Alabaster & Silver Gelatin Monochrome (exact video tribute).
   - `life4cuts`: Korean Four-Cut / Harufilm pastel & obsidian studio frames (`1×4` & `2×4`), clean skin-glow LUT, date/city badge.
   - `y2k-ccd`: 2003 Digicam CCD sensor cool/warm flash LUT, vignette, glowing orange digital timestamp (`08 '12 '26`), cyber-star decals.
   - `thermal-zine`: 58mm Receipt Printer aesthetic with **Floyd-Steinberg 1-bit dithering** (`384px`), monospace checkout metadata, dashed rules, scannable QR code to session URL, serrated receipt edge.
   - `analog-film`: Disposable Portra 400 warm grain + light-leak edge shader + `35mm` sprocket frame borders (`1A`–`4A`).
   - `purikura-deco`: Japanese Arcade pastel/holographic frames + post-capture **Sticker & Neon Doodle Canvas** (drag/resize/rotate stickers + freehand neon marker before print).
   - `cyber-chrome`: 2026 high-contrast metallic editorial HUD (`REC · 24FPS · CITY SYNC`) with duotone chrome LUT.
4. **Live Simultaneous Room & Solo Mode**:
   - **Live Room Mode** via Socket.IO: two partners join a shared room code (`?room=<code>`), see live presence, and fire synchronized countdowns simultaneously across cities.
   - **Solo Mode**: self-timed `1×4` or `2×4` capture with zero required server persistence.
5. **Privacy & Security Controls**:
   - Raw webcam stream stays 100% client-side; only final compressed WebP frames (`<= 2 MB` each) transmit when creating/completing a shared link.
   - Capability tokens use cryptographically random 128-bit NanoIDs (`share_code`); strict Zod validation + image magic-byte check (`RIFF...WEBP` / PNG) + Express rate limiting + 72-hour automatic TTL deletion.

---

## 2. Tech Stack
- **Frontend**: React `19.x`, TypeScript `5.x` (strict mode), Vite `6.x`, Tailwind CSS `4.x` (Studio), `tasteskill 2.5.1` vanilla CSS/JS assets (Landing `/`), `lucide-react`, `qrcode` (for Thermal Receipt & Share QR), `socket.io-client`.
- **Client Media & Graphics**: WebGL2 (custom GLSL fragment shaders for LUT/grain/flash/light-leak), HTML5 2D Canvas (Floyd-Steinberg dithering, 300-DPI strip compositor, Purikura doodle layer, `MediaRecorder` animated recap export), Web Audio API (`AudioContext` + `requestAnimationFrame` LRC parser).
- **Backend**: Node.js `22.5+`, Express `5.x`, `socket.io`, `node:sqlite` (`DatabaseSync` in WAL mode, parameterized queries), `zod`, `nanoid`, `helmet`, `express-rate-limit`.
- **Testing & Quality**: Vitest + React Testing Library (unit & integration), Supertest (API security & lifecycle), Playwright (real Chromium E2E across viewports), `design-taste-frontend` (`copy-lint.mjs`, `consistency.mjs`, `layout/check.mjs`, `perf.mjs`, `gate.mjs`).

---

## 3. Commands
```bash
# Install dependencies (workspace root)
npm install

# Development (starts Express/Socket.IO API on :3001 + Vite dev server on :5173)
npm run dev

# Production build (compiles landing + React studio into dist/ and server TS into dist-server/)
npm run build

# Start unified production server (serves dist/ + API + WebSockets on :3001)
npm start

# Unit + API Integration Tests
npm test

# Typecheck & Lint
npm run typecheck
npm run lint

# Playwright E2E Verification
npm run test:e2e

# design-taste-frontend Quality Gate on Landing Surface (/)
node "C:/Users/Arya/.gemini/config/plugins/taste-skill/skills/design-taste-frontend/scripts/gate.mjs" dist/index.html
```

---

## 4. Project Structure
```text
Project_Photoboth/
├── .archify/                  # Validated interactive Archify diagrams (architecture, sequence, erd)
├── docs/
│   ├── RESEARCH_2026_PHOTOBOOTH_TRENDS.md
│   ├── ADR-001-system-architecture.md
│   ├── ADR-002-ldr-sync-and-audio-engine.md
│   └── ADR-003-design-taste-frontend-dual-surface.md
├── spec/
│   ├── capability-map.md
│   └── SPEC-photobooth-v1.md
├── tasks/                     # Created in Phase 2 (plan.md, todo.md)
├── public/
│   └── assets/                # design-taste-frontend kit assets & fetched icons/photos
├── src/
│   ├── landing/               # Landing interactions if needed alongside index.html
│   ├── shared/                # Shared TypeScript contracts, theme catalog, LRC parser, Zod schemas
│   ├── studio/
│   │   ├── audio/             # Web Audio synthesizer + LRC requestAnimationFrame engine
│   │   ├── media/             # WebGL2 shaders, Floyd-Steinberg ditherer, Canvas strip compositor
│   │   ├── components/        # Viewfinder, LyricStage, StripPreview, StickerEditor, DispenserPrinter
│   │   ├── hooks/             # useWebcam, useSessionSync, useCountdownChoreography
│   │   └── App.tsx
│   └── main.tsx
├── server/
│   ├── db/                    # SQLite WAL schema, migrations, TTL cleanup reaper
│   ├── middleware/            # Helmet, rate-limit, Zod + magic-byte upload guard
│   ├── routes/                # /api/health, /api/sessions, /api/sessions/:code
│   ├── ws/                    # Socket.IO room sync, clock offset & heartbeat handlers
│   └── index.ts
├── tests/
│   ├── unit/                  # LRC parser, Floyd-Steinberg dither, Zod & theme tests
│   ├── integration/           # Supertest REST API + SQLite TTL + security boundary tests
│   └── e2e/                   # Playwright E2E (landing, studio demo capture, ?b=code handoff, print)
├── index.html                 # design-taste-frontend compliant editorial showcase (/)
└── booth.html                 # Interactive Multi-Theme Photobooth Studio entry (/booth)
```

---

## 5. Code Style & Security Pattern
```typescript
// Strict Zod + Parameterized SQL + Magic-Byte Validation Boundary
const CreateSessionSchema = z.object({
  themeSlug: z.enum(THEME_SLUGS),
  trackId: z.string().min(1).max(64),
  mode: z.enum(['async_ldr', 'live_ldr', 'solo']),
  cityA: z.string().trim().max(48).default('City A'),
  frames: z.array(z.string().max(2_800_000)).min(1).max(4),
});

export function verifyWebpOrPngMagicBytes(buf: Buffer): 'image/webp' | 'image/png' | null {
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  return null;
}
```
- **TypeScript Strict**: `"strict": true`, zero `any` in domain/API code, explicit return types on public engine functions.
- **Pure Functional Media Helpers**: Keep dithering, LRC parsing, and canvas layout math pure and unit-testable without DOM coupling where possible.

---

## 6. Testing Strategy
1. **Unit Tests (Vitest)**: LRC timestamp parser & binary-search cue selector, Floyd-Steinberg error-diffusion invariance (only `0` or `255` pixel outputs), theme catalog integrity, capability token generation, magic-byte validator.
2. **Backend Integration Tests (Vitest + Supertest)**: Full session lifecycle (`POST /api/sessions` -> `GET /api/sessions/:code` -> `PATCH /complete` -> 409 conflict on double-complete -> 400 rejection on invalid MIME/oversized frame -> TTL expiration purge).
3. **Landing Gate (`design-taste-frontend`)**: `copy-lint.mjs`, `consistency.mjs`, `layout/check.mjs`, `perf.mjs`, and `gate.mjs` reaching `GATE: PASS` at 1440, 1024, 820, 768, 390, and 320px.
4. **End-to-End Browser Tests (Playwright)**: Landing -> `/booth`, Demo Camera capture flow across 4 poses with LRC lyric progression -> `YOUR HALF IS READY` link generation -> Partner B opens `/?b=<code>` -> side-by-side 4 poses -> Dispenser Print -> `SAVE THIS STRIP` verification with zero console/page errors.

---

## 7. Boundaries
- **Always**:
  - Run tests and `gate.mjs` checks after edits before reporting completion.
  - Validate every incoming API payload with Zod and magic-byte inspection.
  - Provide reduced-motion and non-webcam demo fallbacks so accessibility and headless testing always work.
  - Preserve user-provided reference directory (`Referensi/`) untouched.
- **Ask First**:
  - Adding paid external SaaS dependencies (Supabase, AWS S3, Stripe) or changing database engine away from SQLite.
  - Bundling third-party copyrighted audio assets.
- **Never**:
  - Edit or game `design-taste-frontend` kit scripts (`scripts/`, `assets/`) to bypass checks.
  - Store raw unconsented video streams on the server or expose sequential session IDs.
  - Leave placeholder copy (`lorem ipsum`, `[TODO]`, `#` dead links) on any page.

---

## 8. Success Criteria
1. All 3 Archify diagrams (`architecture`, `sequence`, `erd`) pass `finalize` showcase browser checks.
2. Landing page (`/`) passes `design-taste-frontend` `gate.mjs` with `GATE: PASS`.
3. Photobooth Studio (`/booth` and `/?b=<code>`) accurately reproduces the viral video flow (`4 POSES · 1 SONG · 2 CITIES`, `YOUR HALF IS READY`, `YOUR HALF IS WAITING`, synchronized lyrics, mechanical strip dispenser, `SAVE THIS STRIP`) AND delivers all 7 2026 themes + Floyd-Steinberg thermal receipt + Purikura sticker/doodle editor + WebSocket live sync room + optional animated WebM recap export.
4. Unit, integration, and Playwright E2E test suites pass 100% after final edits.

---

## 9. Out of Scope (Deferred to V2)
- User accounts, OAuth login, and permanent cloud photo albums (V1 uses zero-friction ephemeral capability tokens per the viral UX).
- Direct Web Bluetooth ESC/POS physical thermal hardware printing (V1 renders authentic `384px` dithered thermal strips ready for download or OS print).
- Commercial music streaming API integrations (Spotify/Apple Music OAuth) and multi-person (>2) group booth grids.

---

## 10. Open Questions
See structured decision options presented for user confirmation before entering Phase 2 (Planning & Implementation).
