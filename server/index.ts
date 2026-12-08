import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPhotoboothServer } from './app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..', '..');
const dataDir = process.env.MORICUT_DATA_DIR
  ? path.resolve(process.env.MORICUT_DATA_DIR)
  : path.join(projectRoot, 'data');
const distDir = path.join(projectRoot, 'dist');
const port = Number.parseInt(process.env.PORT ?? '3001', 10);

const { httpServer, db } = createPhotoboothServer({
  dataDir,
  distDir,
});

db.purgeExpiredSessions();

httpServer.listen(port, () => {
  console.log(`MoriCut server listening on http://127.0.0.1:${port}`);
});
