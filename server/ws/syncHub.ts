import { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { z } from 'zod';
import { THEME_SLUGS } from '../../src/shared/themes.js';

const JoinRoomSchema = z.object({
  roomCode: z.string().regex(/^[A-Za-z0-9_-]{4,24}$/),
  city: z.string().trim().min(1).max(48),
  role: z.enum(['host', 'guest']),
});

const RoomStateSyncSchema = z.object({
  roomCode: z.string().regex(/^[A-Za-z0-9_-]{4,24}$/),
  themeSlug: z.enum(THEME_SLUGS as [string, ...string[]]).optional(),
  trackId: z.string().trim().min(1).max(64).optional(),
});

const StartSequenceSchema = z.object({
  roomCode: z.string().regex(/^[A-Za-z0-9_-]{4,24}$/),
  trackId: z.string().trim().min(1).max(64),
  themeSlug: z.enum(THEME_SLUGS as [string, ...string[]]),
});

const PosePreviewSchema = z.object({
  roomCode: z.string().regex(/^[A-Za-z0-9_-]{4,24}$/),
  side: z.enum(['A', 'B']),
  poseIndex: z.number().int().min(0).max(3),
  previewDataUrl: z.string().max(400_000),
});

export interface RoomMember {
  socketId: string;
  city: string;
  role: 'host' | 'guest';
}

export function attachSyncHub(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: { origin: true, credentials: true },
    pingTimeout: 20_000,
    pingInterval: 25_000,
    maxHttpBufferSize: 512_000,
  });

  const rooms = new Map<string, Map<string, RoomMember>>();

  const emitPresence = (roomCode: string): void => {
    const membersMap = rooms.get(roomCode);
    const members = membersMap ? Array.from(membersMap.values()) : [];
    io.to(roomCode).emit('room-presence', { roomCode, members });
  };

  io.on('connection', (socket: Socket) => {
    let joinedRoom: string | null = null;

    socket.on('join-room', (rawPayload: unknown) => {
      const parsed = JoinRoomSchema.safeParse(rawPayload);
      if (!parsed.success) {
        socket.emit('room-error', { message: 'Invalid room join payload' });
        return;
      }

      const { roomCode, city, role } = parsed.data;
      if (joinedRoom && joinedRoom !== roomCode) {
        socket.leave(joinedRoom);
        rooms.get(joinedRoom)?.delete(socket.id);
        emitPresence(joinedRoom);
      }

      joinedRoom = roomCode;
      socket.join(roomCode);

      if (!rooms.has(roomCode)) {
        rooms.set(roomCode, new Map());
      }
      rooms.get(roomCode)?.set(socket.id, { socketId: socket.id, city, role });
      emitPresence(roomCode);
    });

    socket.on('clock-ping', (clientSentAt: unknown) => {
      socket.emit('clock-pong', {
        clientSentAt: typeof clientSentAt === 'number' ? clientSentAt : Date.now(),
        serverNow: Date.now(),
      });
    });

    socket.on('room-state-sync', (rawPayload: unknown) => {
      const parsed = RoomStateSyncSchema.safeParse(rawPayload);
      if (!parsed.success) return;
      socket.to(parsed.data.roomCode).emit('room-state-updated', {
        themeSlug: parsed.data.themeSlug,
        trackId: parsed.data.trackId,
      });
    });

    socket.on('start-sequence', (rawPayload: unknown) => {
      const parsed = StartSequenceSchema.safeParse(rawPayload);
      if (!parsed.success) return;

      const serverNow = Date.now();
      io.to(parsed.data.roomCode).emit('sequence-started', {
        roomCode: parsed.data.roomCode,
        trackId: parsed.data.trackId,
        themeSlug: parsed.data.themeSlug,
        serverNow,
        targetStartAt: serverNow + 1200,
      });
    });

    socket.on('pose-captured', (rawPayload: unknown) => {
      const parsed = PosePreviewSchema.safeParse(rawPayload);
      if (!parsed.success) return;
      socket.to(parsed.data.roomCode).emit('partner-pose-captured', parsed.data);
    });

    socket.on('disconnect', () => {
      if (!joinedRoom) return;
      const members = rooms.get(joinedRoom);
      if (members) {
        members.delete(socket.id);
        if (members.size === 0) {
          rooms.delete(joinedRoom);
        } else {
          emitPresence(joinedRoom);
        }
      }
      joinedRoom = null;
    });
  });

  return io;
}
