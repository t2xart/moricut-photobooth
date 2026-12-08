import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import express, { Express } from 'express';
import helmet from 'helmet';
import { PhotoboothDatabase } from './db/database.js';
import { createSessionRouter } from './routes/sessions.js';
import { attachSyncHub } from './ws/syncHub.js';
import { isValidShareCode } from './middleware/security.js';

export interface AppServerOptions {
  dataDir: string;
  distDir?: string;
  disableRateLimit?: boolean;
}

export function createPhotoboothServer(options: AppServerOptions): {
  app: Express;
  httpServer: http.Server;
  db: PhotoboothDatabase;
  close: () => Promise<void>;
} {
  const app = express();
  const db = new PhotoboothDatabase(options.dataDir);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=()');
    next();
  });
  app.use(express.json({ limit: '12mb' }));

  app.use('/api', createSessionRouter(db, options.disableRateLimit));

  if (options.distDir && fs.existsSync(options.distDir)) {
    const distDir = path.resolve(options.distDir);

    app.get('/', (req, res, next) => {
      const code = typeof req.query.b === 'string' ? req.query.b : '';
      const room = typeof req.query.room === 'string' ? req.query.room : '';
      if ((code && isValidShareCode(code)) || room) {
        res.sendFile(path.join(distDir, 'booth.html'));
        return;
      }
      next();
    });

    app.get('/booth', (_req, res) => {
      res.sendFile(path.join(distDir, 'booth.html'));
    });

    app.use(express.static(distDir, { extensions: ['html'] }));
  }

  const httpServer = http.createServer(app);
  const io = attachSyncHub(httpServer);

  const cleanupTimer = setInterval(() => {
    db.purgeExpiredSessions();
  }, 30 * 60 * 1000);
  cleanupTimer.unref();

  const close = async (): Promise<void> => {
    clearInterval(cleanupTimer);
    await new Promise<void>((resolve) => {
      io.close(() => resolve());
    });
    if (httpServer.listening) {
      await new Promise<void>((resolve) => {
        httpServer.close(() => resolve());
      });
    }
    db.close();
  };

  return { app, httpServer, db, close };
}
