import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { nanoid } from 'nanoid';
import {
  BoothMode,
  CapturedFrame,
  SessionResponseDto,
  StickerItem,
  StripLayout,
  ThemeSlug,
} from '../../src/shared/types.js';
import { getThemeBySlug } from '../../src/shared/themes.js';
import { resolveSafeInside, VerifiedImagePayload } from '../middleware/security.js';

export const DEFAULT_TTL_MS = 72 * 60 * 60 * 1000;

export interface CreateSessionInput {
  themeSlug: ThemeSlug;
  framePaletteId?: string;
  trackId: string;
  mode: BoothMode;
  stripLayout: StripLayout;
  cityA: string;
  cityB?: string;
  frames: VerifiedImagePayload[];
  lyricCues?: string[];
  ttlMs?: number;
}

export interface CompleteSessionInput {
  cityB: string;
  frames: VerifiedImagePayload[];
  lyricCues?: string[];
  stickers?: StickerItem[];
}

export class PhotoboothDatabase {
  private readonly db: DatabaseSync;
  private readonly framesRoot: string;

  constructor(dataDir: string) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.framesRoot = path.join(dataDir, 'frames');
    fs.mkdirSync(this.framesRoot, { recursive: true });

    const dbPath = path.join(dataDir, 'photobooth.sqlite');
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS booth_session (
        id TEXT PRIMARY KEY,
        share_code TEXT NOT NULL UNIQUE,
        theme_slug TEXT NOT NULL,
        frame_palette_id TEXT NOT NULL,
        track_id TEXT NOT NULL,
        mode TEXT NOT NULL,
        strip_layout TEXT NOT NULL,
        status TEXT NOT NULL,
        city_a TEXT NOT NULL,
        city_b TEXT,
        stickers_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS pose_frame (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        side TEXT NOT NULL CHECK(side IN ('A', 'B')),
        pose_index INTEGER NOT NULL CHECK(pose_index BETWEEN 0 AND 3),
        mime_type TEXT NOT NULL,
        rel_path TEXT NOT NULL,
        lyric_cue TEXT NOT NULL DEFAULT '',
        captured_at TEXT NOT NULL,
        FOREIGN KEY (session_id) REFERENCES booth_session(id) ON DELETE CASCADE,
        UNIQUE(session_id, side, pose_index)
      );

      CREATE INDEX IF NOT EXISTS idx_session_share_code ON booth_session(share_code);
      CREATE INDEX IF NOT EXISTS idx_session_expires ON booth_session(expires_at);
    `);
  }

  createSession(input: CreateSessionInput): SessionResponseDto {
    const id = nanoid(16);
    const shareCode = nanoid(12);
    const now = new Date();
    const ttl = input.ttlMs ?? DEFAULT_TTL_MS;
    const expiresAt = new Date(now.getTime() + ttl);
    const theme = getThemeBySlug(input.themeSlug);
    const paletteId =
      theme.framePalettes.find((p) => p.id === input.framePaletteId)?.id ?? theme.framePalettes[0].id;

    const sessionDir = resolveSafeInside(this.framesRoot, shareCode);
    fs.mkdirSync(sessionDir, { recursive: true });

    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db
        .prepare(
          `INSERT INTO booth_session
          (id, share_code, theme_slug, frame_palette_id, track_id, mode, strip_layout, status, city_a, city_b, stickers_json, created_at, expires_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          shareCode,
          theme.slug,
          paletteId,
          input.trackId,
          input.mode,
          input.stripLayout,
          'half_ready',
          input.cityA,
          input.cityB ?? null,
          '[]',
          now.toISOString(),
          expiresAt.toISOString(),
        );

      const insertFrame = this.db.prepare(
        `INSERT INTO pose_frame (id, session_id, side, pose_index, mime_type, rel_path, lyric_cue, captured_at)
         VALUES (?, ?, 'A', ?, ?, ?, ?, ?)`,
      );

      input.frames.forEach((img, index) => {
        const filename = `a-${index}.${img.ext}`;
        const relPath = path.join(shareCode, filename);
        const absPath = resolveSafeInside(this.framesRoot, relPath);
        fs.writeFileSync(absPath, img.buffer);
        insertFrame.run(
          nanoid(12),
          id,
          index,
          img.mime,
          relPath,
          input.lyricCues?.[index] ?? '',
          now.toISOString(),
        );
      });

      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      fs.rmSync(sessionDir, { recursive: true, force: true });
      throw err;
    }

    const created = this.getSessionByCode(shareCode);
    if (!created) throw new Error('Failed to load created session');
    return created;
  }

  getSessionByCode(shareCode: string): SessionResponseDto | null {
    const row = this.db
      .prepare('SELECT * FROM booth_session WHERE share_code = ?')
      .get(shareCode) as Record<string, unknown> | undefined;

    if (!row) return null;

    const expiresAtMs = Date.parse(String(row.expires_at));
    if (Number.isFinite(expiresAtMs) && expiresAtMs <= Date.now()) {
      this.deleteSessionById(String(row.id), shareCode);
      return null;
    }

    const frameRows = this.db
      .prepare(
        'SELECT side, pose_index, mime_type, rel_path, lyric_cue, captured_at FROM pose_frame WHERE session_id = ? ORDER BY pose_index ASC',
      )
      .all(String(row.id)) as Array<Record<string, unknown>>;

    const framesA: CapturedFrame[] = [];
    const framesB: CapturedFrame[] = [];

    for (const fr of frameRows) {
      const absPath = resolveSafeInside(this.framesRoot, String(fr.rel_path));
      if (!fs.existsSync(absPath)) continue;
      const b64 = fs.readFileSync(absPath).toString('base64');
      const item: CapturedFrame = {
        index: Number(fr.pose_index),
        dataUrl: `data:${String(fr.mime_type)};base64,${b64}`,
        lyricCue: String(fr.lyric_cue ?? ''),
        capturedAt: String(fr.captured_at),
      };
      if (fr.side === 'A') framesA.push(item);
      else framesB.push(item);
    }

    let stickers: StickerItem[] = [];
    try {
      stickers = JSON.parse(String(row.stickers_json ?? '[]')) as StickerItem[];
    } catch {
      stickers = [];
    }

    return {
      shareCode: String(row.share_code),
      themeSlug: String(row.theme_slug) as ThemeSlug,
      framePaletteId: String(row.frame_palette_id),
      trackId: String(row.track_id),
      mode: String(row.mode) as BoothMode,
      stripLayout: String(row.strip_layout) as StripLayout,
      status: String(row.status) as 'half_ready' | 'completed',
      cityA: String(row.city_a),
      cityB: row.city_b ? String(row.city_b) : null,
      framesA,
      framesB,
      stickers,
      createdAt: String(row.created_at),
      expiresAt: String(row.expires_at),
    };
  }

  completeSession(
    shareCode: string,
    input: CompleteSessionInput,
  ): { ok: true; session: SessionResponseDto } | { ok: false; code: 'NOT_FOUND' | 'ALREADY_COMPLETED' } {
    const row = this.db
      .prepare('SELECT id, status, expires_at FROM booth_session WHERE share_code = ?')
      .get(shareCode) as Record<string, unknown> | undefined;

    if (!row) return { ok: false, code: 'NOT_FOUND' };

    if (Date.parse(String(row.expires_at)) <= Date.now()) {
      this.deleteSessionById(String(row.id), shareCode);
      return { ok: false, code: 'NOT_FOUND' };
    }

    if (row.status === 'completed') {
      return { ok: false, code: 'ALREADY_COMPLETED' };
    }

    const sessionId = String(row.id);
    const now = new Date().toISOString();
    const sessionDir = resolveSafeInside(this.framesRoot, shareCode);
    fs.mkdirSync(sessionDir, { recursive: true });

    this.db.exec('BEGIN IMMEDIATE;');
    try {
      this.db
        .prepare('UPDATE booth_session SET status = ?, city_b = ?, stickers_json = ? WHERE id = ?')
        .run('completed', input.cityB, JSON.stringify(input.stickers ?? []), sessionId);

      const insertFrame = this.db.prepare(
        `INSERT INTO pose_frame (id, session_id, side, pose_index, mime_type, rel_path, lyric_cue, captured_at)
         VALUES (?, ?, 'B', ?, ?, ?, ?, ?)`,
      );

      input.frames.forEach((img, index) => {
        const filename = `b-${index}.${img.ext}`;
        const relPath = path.join(shareCode, filename);
        const absPath = resolveSafeInside(this.framesRoot, relPath);
        fs.writeFileSync(absPath, img.buffer);
        insertFrame.run(
          nanoid(12),
          sessionId,
          index,
          img.mime,
          relPath,
          input.lyricCues?.[index] ?? '',
          now,
        );
      });

      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }

    const updated = this.getSessionByCode(shareCode);
    if (!updated) return { ok: false, code: 'NOT_FOUND' };
    return { ok: true, session: updated };
  }

  deleteSessionById(id: string, shareCode: string): void {
    this.db.prepare('DELETE FROM booth_session WHERE id = ?').run(id);
    const sessionDir = resolveSafeInside(this.framesRoot, shareCode);
    fs.rmSync(sessionDir, { recursive: true, force: true });
  }

  purgeExpiredSessions(nowIso = new Date().toISOString()): number {
    const rows = this.db
      .prepare('SELECT id, share_code FROM booth_session WHERE expires_at <= ?')
      .all(nowIso) as Array<Record<string, unknown>>;

    for (const row of rows) {
      this.deleteSessionById(String(row.id), String(row.share_code));
    }
    return rows.length;
  }

  countActiveSessions(): number {
    const res = this.db
      .prepare('SELECT COUNT(*) AS cnt FROM booth_session WHERE expires_at > ?')
      .get(new Date().toISOString()) as Record<string, unknown>;
    return Number(res?.cnt ?? 0);
  }

  close(): void {
    this.db.close();
  }
}
