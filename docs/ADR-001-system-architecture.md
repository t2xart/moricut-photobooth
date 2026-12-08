# ADR-001: Unified Full-Stack Architecture (React 19 + Vite + Express 5 + Socket.IO + SQLite)

## Status
Accepted (Implemented in V1)

## Context
The viral LDR photobooth flow observed in the reference video (`other-half-rosy.vercel.app`) relies on two critical capabilities:
1. **Rich client-side media processing**: 60 FPS webcam rendering, monochrome/film filters, countdown overlays, synchronized song lyrics, mechanical dispenser print animations, and high-DPI PNG strip downloads.
2. **Cross-city tokenized handoff (`?b=<code>`)**: Partner A completes 4 poses in City A and shares a short link (`?b=4iur787two`). Partner B opens that link hours later from City B, sees Partner A's frozen left column, and captures the right column side-by-side.

In addition, the platform must support multiple 2026 photobooth themes (Korean Four-Cut, Y2K CCD Digicam, Thermal Receipt Dithering, Purikura Deco, Analog Film, Cyber-Chrome) plus optional real-time two-city rooms.

## Decision
Adopt a **Single-Repo TypeScript Full-Stack Architecture**:
- **Frontend**: React 19 + TypeScript + Vite 6 (multi-entry: `/` editorial showcase via `design-taste-frontend` and `/booth` interactive studio SPA) + Tailwind CSS / design tokens.
- **Backend**: Node.js (v22.5+) + Express 5 + Zod + Socket.IO + SQLite (`node:sqlite` `DatabaseSync` in WAL mode) + local ephemeral WebP file vault (`data/frames/`).
- **Client Media Engine**: Native WebGL2 fragment shaders + HTML5 2D Canvas (Floyd-Steinberg dithering, 300-DPI strip composition, Purikura sticker/doodle layer) + Web Audio API + optional `@mediapipe/tasks-vision` segmentation.

## Alternatives Considered
1. **Pure Static Client-Side URL State (No Backend)**:
   - *Rejected*: Four WebP/JPEG webcam frames (~150–400 KB total) cannot fit into standard URL query strings (2–8 KB practical limits across messaging apps like WhatsApp/iMessage/Instagram DM) and cannot support live cross-city rooms.
2. **Next.js + External Managed Cloud DB / S3 / Redis**:
   - *Rejected for V1*: Adds external service credentials and cloud setup friction before the app can run locally on the user's machine. SQLite WAL + local disk vault provides zero-config local execution while keeping clean repository interfaces for future cloud S3/Postgres migration.
3. **WebRTC-Only Peer-to-Peer**:
   - *Rejected as sole transport*: Fails whenever Partner B is asleep or in another timezone (asynchronous handoff is the primary value proposition in the reference video).

## Consequences
- **Positive**: Runs locally with one command (`npm run dev` or `npm start`) with zero external API keys; real `?b=<code>` links work across browser tabs, LAN devices, or tunnels (ngrok/Cloudflare Tunnel); raw camera feeds never leave the user's browser until Partner A explicitly commits their 4 snapshots.
- **Negative / Mitigations**: Disk usage grows with saved sessions -> mitigated by strict `2 MB` per-frame upload caps, WebP compression, and an automated **72-hour TTL reaper** that purges expired sessions and orphaned blobs.
