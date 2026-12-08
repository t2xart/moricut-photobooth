import { LyricCue } from './types.js';

const TIME_LINE_REGEX = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

/**
 * Parses standard LRC lyric files into chronologically sorted cues.
 * Supports multiple timestamps per line and .xx / .xxx fractional seconds.
 */
export function parseLrc(lrcText: string): LyricCue[] {
  const lines = lrcText.split(/\r?\n/);
  const cues: LyricCue[] = [];

  for (const rawLine of lines) {
    const matches = Array.from(rawLine.matchAll(TIME_LINE_REGEX));
    if (matches.length === 0) continue;

    const cleanText = rawLine.replace(TIME_LINE_REGEX, '').trim();
    if (!cleanText) continue;

    for (const match of matches) {
      const minutes = Number.parseInt(match[1], 10);
      const seconds = Number.parseInt(match[2], 10);
      const msRaw = match[3] ? match[3].padEnd(3, '0') : '000';
      const millis = Number.parseInt(msRaw, 10);
      const time = minutes * 60 + seconds + millis / 1000;
      cues.push({ time, text: cleanText });
    }
  }

  return cues.sort((a, b) => a.time - b.time);
}

export interface LyricLookupResult {
  index: number;
  prevLine: LyricCue | null;
  currentLine: LyricCue | null;
  nextLine: LyricCue | null;
  progressInCue: number;
}

/**
 * Resolves the active lyric cue and surrounding context for a playback timestamp.
 */
export function getLyricCueAtTime(cues: LyricCue[], currentTime: number): LyricLookupResult {
  if (cues.length === 0) {
    return { index: -1, prevLine: null, currentLine: null, nextLine: null, progressInCue: 0 };
  }

  let activeIndex = -1;
  for (let i = 0; i < cues.length; i += 1) {
    if (currentTime >= cues[i].time) {
      activeIndex = i;
    } else {
      break;
    }
  }

  const currentLine = activeIndex >= 0 ? cues[activeIndex] : null;
  const prevLine = activeIndex > 0 ? cues[activeIndex - 1] : null;
  const nextLine = activeIndex + 1 < cues.length ? cues[activeIndex + 1] : null;

  let progressInCue = 0;
  if (currentLine) {
    const start = currentLine.time;
    const end = nextLine ? nextLine.time : start + 4;
    const span = Math.max(0.1, end - start);
    progressInCue = Math.max(0, Math.min(1, (currentTime - start) / span));
  }

  return {
    index: activeIndex,
    prevLine,
    currentLine,
    nextLine,
    progressInCue,
  };
}
