import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createPhotoboothServer } from '../../server/app.js';

// Minimal valid 1x1 PNG (67 bytes)
const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('Session REST API & Security Boundaries', () => {
  let tmpDir: string;
  let serverInstance: ReturnType<typeof createPhotoboothServer>;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moricut-api-test-'));
    serverInstance = createPhotoboothServer({ dataDir: tmpDir, disableRateLimit: true });
  });

  afterEach(async () => {
    await serverInstance.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('reports healthy WAL SQLite status', async () => {
    const res = await request(serverInstance.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.sqlite).toBe('wal');
  });

  it('runs complete two-city session lifecycle and blocks double-completion with 409', async () => {
    const createRes = await request(serverInstance.app)
      .post('/api/sessions')
      .send({
        themeSlug: 'other-half',
        trackId: 'midnight-chimes',
        mode: 'async_ldr',
        stripLayout: '2x4',
        cityA: 'Jakarta',
        frames: [VALID_PNG_DATA_URL, VALID_PNG_DATA_URL, VALID_PNG_DATA_URL, VALID_PNG_DATA_URL],
        lyricCues: ['LINE 1', 'LINE 2', 'LINE 3', 'LINE 4'],
      });

    expect(createRes.status).toBe(201);
    const shareCode = createRes.body.shareCode as string;
    expect(shareCode).toMatch(/^[A-Za-z0-9_-]{8,32}$/);
    expect(createRes.body.session.status).toBe('half_ready');
    expect(createRes.body.session.framesA).toHaveLength(4);

    const fetchRes = await request(serverInstance.app).get(`/api/sessions/${shareCode}`);
    expect(fetchRes.status).toBe(200);
    expect(fetchRes.body.session.cityA).toBe('Jakarta');
    expect(fetchRes.body.session.framesA).toHaveLength(4);

    const completeRes = await request(serverInstance.app)
      .patch(`/api/sessions/${shareCode}/complete`)
      .send({
        cityB: 'Tokyo',
        frames: [VALID_PNG_DATA_URL, VALID_PNG_DATA_URL, VALID_PNG_DATA_URL, VALID_PNG_DATA_URL],
      });

    expect(completeRes.status).toBe(200);
    expect(completeRes.body.session.status).toBe('completed');
    expect(completeRes.body.session.cityB).toBe('Tokyo');
    expect(completeRes.body.session.framesB).toHaveLength(4);

    const duplicateRes = await request(serverInstance.app)
      .patch(`/api/sessions/${shareCode}/complete`)
      .send({
        cityB: 'Seoul',
        frames: [VALID_PNG_DATA_URL],
      });
    expect(duplicateRes.status).toBe(409);
  });

  it('rejects spoofed non-image MIME payloads and path traversal share codes', async () => {
    const spoofedPng = 'data:image/png;base64,' + Buffer.from('<script>alert(1)</script>').toString('base64');
    const spoofRes = await request(serverInstance.app)
      .post('/api/sessions')
      .send({
        themeSlug: 'thermal-zine',
        trackId: 'receipt-3am',
        mode: 'async_ldr',
        cityA: 'Bandung',
        frames: [spoofedPng],
      });
    expect(spoofRes.status).toBe(400);

    const traversalRes = await request(serverInstance.app).get('/api/sessions/..%2F..%2Fetc');
    expect(traversalRes.status).toBe(400);
  });

  it('purges expired sessions and cleans orphaned disk directories', async () => {
    const created = serverInstance.db.createSession({
      themeSlug: 'y2k-ccd',
      trackId: 'flashback-2003',
      mode: 'async_ldr',
      stripLayout: '2x4',
      cityA: 'Surabaya',
      frames: [
        {
          mime: 'image/png',
          ext: 'png',
          buffer: Buffer.from(VALID_PNG_DATA_URL.split(',')[1], 'base64'),
        },
      ],
      ttlMs: 5000,
    });

    const futureIso = new Date(Date.now() + 60_000).toISOString();
    const purged = serverInstance.db.purgeExpiredSessions(futureIso);
    expect(purged).toBe(1);
    expect(serverInstance.db.getSessionByCode(created.shareCode)).toBeNull();
    expect(fs.existsSync(path.join(tmpDir, 'frames', created.shareCode))).toBe(false);
  });
});
