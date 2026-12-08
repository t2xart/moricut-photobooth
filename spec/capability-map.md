# Capability Map: Dual-City Multi-Theme Photobooth Platform (V1)

> Generated per `agent-skills/spec-driven-development` (Phase 0 Scope Check).  
> Stable kebab-case module IDs with strictly acyclic dependencies (DAG).

| Module ID | Responsibility | Depends On |
|---|---|---|
| `theme-catalog` | Declarative definitions for 7 2026 photobooth themes (LUT params, strip layout geometry, printer casing style, typography, audio cues, sticker packs) and built-in LRC audio tracks | — |
| `media-webgl-engine` | Client-side WebGL2 shader pipeline (3D LUTs, CCD flash, film grain, light leaks, halftone), Floyd-Steinberg `384px` thermal receipt dithering, optional MediaPipe Selfie Segmentation, and 300-DPI PNG / WebM MediaRecorder compositor | `theme-catalog` |
| `audio-lrc-sync` | Precision Web Audio API (`AudioContext` + `AudioBuffer` / procedural synth tracks) and `requestAnimationFrame` `.lrc` lyric cue engine with shutter/beep SFX and `visibilitychange` drift recovery | `theme-catalog` |
| `session-sync-backend` | Node.js + Express 5 + Zod validation + SQLite WAL persistence + ephemeral WebP Blob Vault + 72h TTL reaper + Socket.IO dual-city live sync rooms | `theme-catalog` |
| `landing-showcase` | Editorial `/` showcase surface built strictly with `design-taste-frontend` (`tasteskill 2.5.1`) passing `copy-lint`, `consistency`, `check`, `perf`, and `gate.mjs` (`GATE: PASS`), plus `/?b=code` redirect/routing to `/booth` | `theme-catalog` |
| `booth-studio-ui` | Interactive React 19 + TypeScript Photobooth Studio (`/booth`): theme/song/mode selector, `4 POSES · 1 SONG · 2 CITIES` viewfinder, `YOUR HALF IS READY` handoff, `YOUR HALF IS WAITING` side-by-side partner mirror, and Purikura sticker/doodle canvas | `theme-catalog`, `media-webgl-engine`, `audio-lrc-sync`, `session-sync-backend` |
| `printer-export-pipeline` | Mechanical tabletop strip dispenser reveal animation (theme-matched housing), final strip inspection modal (`SAVE THIS STRIP` / `CLOSE`), thermal receipt preview, and shareable QR / animated recap export | `theme-catalog`, `media-webgl-engine`, `booth-studio-ui` |

## Build Order (Topological)
1. `theme-catalog` + `session-sync-backend` (parallel foundation)
2. `media-webgl-engine` + `audio-lrc-sync` (parallel client media engines)
3. `landing-showcase` + `booth-studio-ui`
4. `printer-export-pipeline` + End-to-End Verification & Quality Gates
