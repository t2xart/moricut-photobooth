# ADR-002: Dual-City Synchronization & Precision Web Audio LRC Engine

## Status
Proposed (Pending User Spec Approval)

## Context
The reference video demonstrates `"4 POSES · 1 SONG · 2 CITIES"`. Two core technical challenges arise:
1. Partners in different cities may shoot **asynchronously** (hours apart, as in the video's `YOUR HALF IS READY` -> `YOUR HALF IS WAITING` screens) OR **synchronously** (on a live date call).
2. Browser `<audio>` `timeupdate` events fire inconsistently (~4–15 Hz), causing visible lyric lag during a fast 3-2-1 pose countdown. Moreover, commercial tracks like Wham!'s *"Last Christmas"* cannot be legally redistributed inside an open codebase.

## Decision
### 1. Three Booth Session Modes on One Unified State Machine
- **Async LDR Mode (Default Video Flow)**:
  - Partner A captures 4 left-column frames (`pose_index` 0..3).
  - Client compresses each graded frame to WebP and submits `POST /api/sessions` (guarded by Zod + magic-byte MIME verification).
  - Server returns a 128-bit NanoID capability token `shareCode` and `/?b=<shareCode>` URL.
  - Partner B visits `/?b=<shareCode>`, receives Partner A's 4 frames, theme, city tag, and song selection, and poses side-by-side (`YOUR HALF IS WAITING`).
  - Submitting Partner B's 4 frames via `PATCH /api/sessions/:code/complete` locks the strip and triggers the mechanical printer reveal on both ends.
- **Live Sync Room Mode (Socket.IO)**:
  - Both partners join `/booth?room=<code>` via Socket.IO room (`join-room`).
  - Server broadcasts synchronized `start-sequence` target epoch timestamp + NTP-style client clock offset estimation so both cities snap poses at the exact same beat, with live presence indicators and 25s/20s heartbeat ping/pong.
- **Solo Booth Mode (`1×4` or `2×4`)**:
  - Local-only capture & instant dispenser print with zero required upload.

### 2. Precision Web Audio + LRC Timeline Engine
- Build a dual-source `WebAudioLrcEngine`:
  - **Built-in Royalty-Free Tracks**: 4 curated original date-night tracks generated via crisp Web Audio polyphonic synthesis (Lo-Fi Winter Chime, Midnight Synthwave, Warm Acoustic Rhodes, Y2K Arcade Pop) paired with exact `.lrc` lyric timelines (`[mm:ss.xx]`).
  - **Local Bring-Your-Own-Song Mode**: Users can drop any local `.mp3`/`.wav`/`.m4a` + `.lrc` (or quick-paste lyrics) into the browser—decoded locally via `AudioContext.decodeAudioData()` without ever uploading copyrighted files to the server.
- Synchronize lyric cues inside `requestAnimationFrame` against `audioCtx.currentTime - startTime`, with an immediate `visibilitychange` resync hook.

## Consequences
- **Positive**: Zero copyright liability, 60Hz jitter-free lyric choreography, offline-capable built-in tracks, and full support for both async timezone-spanning couples and live date-night sessions.
- **Negative**: Procedural Web Audio tracks are lighter than studio vocals -> mitigated by rich warm Rhodes/chime/pad synthesis + zero-friction local MP3/LRC dropzone.
