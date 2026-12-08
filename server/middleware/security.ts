import path from 'node:path';
import rateLimit from 'express-rate-limit';

export const SHARE_CODE_REGEX = /^[A-Za-z0-9_-]{8,32}$/;
export const MAX_FRAME_BYTES = 2_000_000;

export interface VerifiedImagePayload {
  mime: 'image/webp' | 'image/png' | 'image/jpeg';
  ext: 'webp' | 'png' | 'jpg';
  buffer: Buffer;
}

/**
 * Validates a data URL against allowed raster formats and inspects raw magic bytes.
 * Rejects SVG, HTML, oversized payloads, and spoofed MIME headers.
 */
export function verifyImageDataUrl(dataUrl: string): VerifiedImagePayload | null {
  const match = /^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;

  const declaredMime = match[1] as 'image/webp' | 'image/png' | 'image/jpeg';
  const base64Body = match[2];

  // Fast pre-decode ceiling check
  const approxBytes = Math.floor((base64Body.length * 3) / 4);
  if (approxBytes === 0 || approxBytes > MAX_FRAME_BYTES) return null;

  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_FRAME_BYTES) return null;

  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isJpeg =
    buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

  if (declaredMime === 'image/webp' && isWebp) {
    return { mime: 'image/webp', ext: 'webp', buffer };
  }
  if (declaredMime === 'image/png' && isPng) {
    return { mime: 'image/png', ext: 'png', buffer };
  }
  if (declaredMime === 'image/jpeg' && isJpeg) {
    return { mime: 'image/jpeg', ext: 'jpg', buffer };
  }

  return null;
}

export function isValidShareCode(code: string): boolean {
  return SHARE_CODE_REGEX.test(code);
}

/**
 * Resolves a child path inside baseDir and rejects any directory escape.
 */
export function resolveSafeInside(baseDir: string, ...segments: string[]): string {
  const resolvedBase = path.resolve(baseDir);
  const candidate = path.resolve(resolvedBase, ...segments);
  const prefix = resolvedBase.endsWith(path.sep) ? resolvedBase : `${resolvedBase}${path.sep}`;
  if (candidate !== resolvedBase && !candidate.startsWith(prefix)) {
    throw new Error('Path traversal attempt rejected');
  }
  return candidate;
}

export function createWriteLimiter(disabled = false) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max: disabled ? 10_000 : 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many session requests. Please try again in a few minutes.' },
  });
}
