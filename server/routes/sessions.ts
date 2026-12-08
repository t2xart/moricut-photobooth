import { Router } from 'express';
import { CompleteSessionRequestSchema, CreateSessionRequestSchema } from '../../src/shared/types.js';
import { THEMES } from '../../src/shared/themes.js';
import { BUILTIN_TRACKS } from '../../src/shared/tracks.js';
import { PhotoboothDatabase } from '../db/database.js';
import {
  createWriteLimiter,
  isValidShareCode,
  VerifiedImagePayload,
  verifyImageDataUrl,
} from '../middleware/security.js';

function verifyFrameBatch(frames: string[]): VerifiedImagePayload[] | null {
  const verifiedFrames: VerifiedImagePayload[] = [];
  for (const frameDataUrl of frames) {
    const checked = verifyImageDataUrl(frameDataUrl);
    if (!checked) return null;
    verifiedFrames.push(checked);
  }
  return verifiedFrames;
}

export function createSessionRouter(db: PhotoboothDatabase, disableRateLimit = false): Router {
  const router = Router();
  const writeLimiter = createWriteLimiter(disableRateLimit);

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      sqlite: 'wal',
      activeSessions: db.countActiveSessions(),
      uptimeSec: Math.round(process.uptime()),
    });
  });

  router.get('/catalog', (_req, res) => {
    res.json({
      themes: THEMES,
      tracks: BUILTIN_TRACKS,
    });
  });

  router.post('/sessions', writeLimiter, (req, res) => {
    const parsed = CreateSessionRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid session payload', issues: parsed.error.issues });
      return;
    }

    const verifiedFrames = verifyFrameBatch(parsed.data.frames);
    if (!verifiedFrames) {
      res.status(400).json({ error: 'Each pose frame must be a valid WebP, PNG, or JPEG under 2 MB.' });
      return;
    }

    const session = db.createSession({
      themeSlug: parsed.data.themeSlug,
      framePaletteId: parsed.data.framePaletteId,
      trackId: parsed.data.trackId,
      mode: parsed.data.mode,
      stripLayout: parsed.data.stripLayout,
      cityA: parsed.data.cityA,
      cityB: parsed.data.cityB,
      frames: verifiedFrames,
      lyricCues: parsed.data.lyricCues,
    });

    res.status(201).json({
      shareCode: session.shareCode,
      sharePath: `/?b=${session.shareCode}`,
      session,
    });
  });

  router.get('/sessions/:code', (req, res) => {
    const code = String(req.params.code ?? '');
    if (!isValidShareCode(code)) {
      res.status(400).json({ error: 'Invalid session share code format.' });
      return;
    }

    const session = db.getSessionByCode(code);
    if (!session) {
      res.status(404).json({ error: 'Session not found or expired.' });
      return;
    }

    res.json({ session });
  });

  router.patch('/sessions/:code/complete', writeLimiter, (req, res) => {
    const code = String(req.params.code ?? '');
    if (!isValidShareCode(code)) {
      res.status(400).json({ error: 'Invalid session share code format.' });
      return;
    }

    const parsed = CompleteSessionRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid partner completion payload', issues: parsed.error.issues });
      return;
    }

    const verifiedFrames = verifyFrameBatch(parsed.data.frames);
    if (!verifiedFrames) {
      res.status(400).json({ error: 'Each pose frame must be a valid WebP, PNG, or JPEG under 2 MB.' });
      return;
    }

    const result = db.completeSession(code, {
      cityB: parsed.data.cityB,
      frames: verifiedFrames,
      lyricCues: parsed.data.lyricCues,
      stickers: parsed.data.stickers,
    });

    if (!result.ok) {
      if (result.code === 'NOT_FOUND') {
        res.status(404).json({ error: 'Session not found or expired.' });
        return;
      }
      res.status(409).json({ error: 'This dual-city strip has already been completed.' });
      return;
    }

    res.json({ session: result.session });
  });

  return router;
}
