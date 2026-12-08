import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { io as createClient, Socket } from 'socket.io-client';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createPhotoboothServer } from '../../server/app.js';

describe('Socket.IO Dual-City Live Sync Hub', () => {
  let tmpDir: string;
  let serverInstance: ReturnType<typeof createPhotoboothServer>;
  let baseUrl: string;
  const clients: Socket[] = [];

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moricut-ws-test-'));
    serverInstance = createPhotoboothServer({ dataDir: tmpDir, disableRateLimit: true });
    await new Promise<void>((resolve) => {
      serverInstance.httpServer.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = serverInstance.httpServer.address();
    if (!addr || typeof addr === 'string') throw new Error('Expected TCP address');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterEach(async () => {
    for (const client of clients) {
      client.disconnect();
    }
    clients.length = 0;
    await serverInstance.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('tracks live room presence and broadcasts synchronized start-sequence ticks across two cities', async () => {
    const clientA = createClient(baseUrl, { transports: ['websocket'] });
    const clientB = createClient(baseUrl, { transports: ['websocket'] });
    clients.push(clientA, clientB);

    await Promise.all([
      new Promise<void>((res) => clientA.on('connect', () => res())),
      new Promise<void>((res) => clientB.on('connect', () => res())),
    ]);

    const bothPresent = new Promise<void>((resolve) => {
      clientA.on('room-presence', (payload: { members: Array<{ city: string }> }) => {
        if (payload.members.length === 2) {
          resolve();
        }
      });
    });

    clientA.emit('join-room', { roomCode: 'DUO-9921', city: 'Jakarta', role: 'host' });
    clientB.emit('join-room', { roomCode: 'DUO-9921', city: 'Osaka', role: 'guest' });
    await bothPresent;

    const bStarted = new Promise<{ targetStartAt: number; trackId: string }>((resolve) => {
      clientB.on('sequence-started', (payload) => resolve(payload));
    });

    clientA.emit('start-sequence', {
      roomCode: 'DUO-9921',
      trackId: 'midnight-chimes',
      themeSlug: 'other-half',
    });

    const event = await bStarted;
    expect(event.trackId).toBe('midnight-chimes');
    expect(event.targetStartAt).toBeGreaterThan(Date.now() - 5000);
  });
});
