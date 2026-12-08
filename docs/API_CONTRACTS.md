# MoriCut API & WebSocket Contracts (V1)

## 1. REST Endpoints (`/api`)

### `GET /api/health`
Returns server, SQLite WAL, and active session diagnostics.
```json
{
  "ok": true,
  "sqlite": "wal",
  "activeSessions": 4,
  "uptimeSec": 128
}
```

### `GET /api/catalog`
Returns all 7 2026 theme configurations (`THEMES`) and 4 built-in royalty-free tracks (`BUILTIN_TRACKS`).

### `POST /api/sessions`
Creates a new Partner A half-strip session (`status = "half_ready"`) with 72-hour automatic TTL expiry.
- **Validation**: `CreateSessionRequestSchema` (Zod) + `verifyImageDataUrl` magic-byte check (`WebP`, `PNG`, `JPEG` <= `2 MB` per frame).
- **Response (`201`)**:
```json
{
  "shareCode": "4iur787two9x",
  "sharePath": "/?b=4iur787two9x",
  "session": { "...": "SessionResponseDto" }
}
```

### `GET /api/sessions/:code`
Fetches an existing non-expired session for Partner B (`YOUR HALF IS WAITING`) or completed strip review.
- **Guards**: `SHARE_CODE_REGEX` (`^[A-Za-z0-9_-]{8,32}$`), expires and deletes stale sessions lazily.
- **Status Codes**: `200`, `400` (malformed token), `404` (missing or expired).

### `PATCH /api/sessions/:code/complete`
Commits Partner B's 4 frames, city label, and optional Purikura sticker metadata; locks session to `status = "completed"`.
- **Status Codes**: `200`, `400` (invalid frames/payload), `404` (missing/expired), `409` (already completed).

---

## 2. Socket.IO Live Dual-City Events (`/socket.io`)

| Direction | Event | Payload | Purpose |
|---|---|---|---|
| Client -> Server | `join-room` | `{ roomCode, city, role }` | Joins live room and broadcasts `room-presence` |
| Client -> Server | `start-sequence` | `{ roomCode, trackId, themeSlug }` | Server calculates `targetStartAt = serverNow + 1200` |
| Server -> Room | `sequence-started` | `{ roomCode, trackId, themeSlug, serverNow, targetStartAt }` | Synchronized countdown clock across cities |
| Client -> Server | `pose-captured` | `{ roomCode, side, poseIndex, previewDataUrl }` | Streams captured thumbnail live to partner |
| Server -> Partner | `partner-pose-captured` | `{ side, poseIndex, previewDataUrl }` | Updates partner's side of the live strip |
| Client <-> Server | `clock-ping` / `clock-pong` | `{ clientSentAt, serverNow }` | Clock offset estimation |
