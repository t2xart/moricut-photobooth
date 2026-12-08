import { describe, it, expect } from 'vitest';
import {
  THEMES,
  THEME_SLUGS,
  getThemeBySlug,
} from '../../src/shared/themes';
import { parseLrc, getLyricCueAtTime } from '../../src/shared/lrc';
import { BUILTIN_TRACKS, getTrackById } from '../../src/shared/tracks';
import {
  CreateSessionRequestSchema,
  CompleteSessionRequestSchema,
} from '../../src/shared/types';
import { getStrings } from '../../src/shared/i18n';

describe('theme-catalog', () => {
  it('exposes all 7 required 2026 photobooth themes with unique slugs', () => {
    expect(THEME_SLUGS).toHaveLength(7);
    expect(THEMES).toHaveLength(7);
    const slugs = new Set(THEMES.map((t) => t.slug));
    expect(slugs.size).toBe(7);
    expect(slugs).toContain('other-half');
    expect(slugs).toContain('life4cuts');
    expect(slugs).toContain('y2k-ccd');
    expect(slugs).toContain('thermal-zine');
    expect(slugs).toContain('analog-film');
    expect(slugs).toContain('purikura-deco');
    expect(slugs).toContain('cyber-chrome');
  });

  it('falls back gracefully to other-half when unknown slug requested', () => {
    expect(getThemeBySlug('unknown-theme').slug).toBe('other-half');
    expect(getThemeBySlug('thermal-zine').printerVariant).toBe('receipt');
  });
});

describe('lrc parser & cue lookup', () => {
  it('parses [mm:ss.xx] and [mm:ss.xxx] tags sorted chronologically', () => {
    const raw = `
      [ti:Test Song]
      [00:12.50] Third line
      [00:02.100] First line
      [00:07.00] Second line
    `;
    const cues = parseLrc(raw);
    expect(cues).toHaveLength(3);
    expect(cues[0]).toEqual({ time: 2.1, text: 'First line' });
    expect(cues[1]).toEqual({ time: 7.0, text: 'Second line' });
    expect(cues[2]).toEqual({ time: 12.5, text: 'Third line' });
  });

  it('resolves active, previous, and next cue lines accurately at any timestamp', () => {
    const cues = parseLrc('[00:01.00] Line A\n[00:05.00] Line B\n[00:09.00] Line C');
    expect(getLyricCueAtTime(cues, 0.5).index).toBe(-1);
    expect(getLyricCueAtTime(cues, 0.5).nextLine?.text).toBe('Line A');

    const mid = getLyricCueAtTime(cues, 6.2);
    expect(mid.index).toBe(1);
    expect(mid.prevLine?.text).toBe('Line A');
    expect(mid.currentLine?.text).toBe('Line B');
    expect(mid.nextLine?.text).toBe('Line C');
    expect(mid.progressInCue).toBeCloseTo(0.3, 2);
  });
});

describe('builtin audio tracks', () => {
  it('provides at least 4 royalty-free tracks with 4+ LRC cues each', () => {
    expect(BUILTIN_TRACKS.length).toBeGreaterThanOrEqual(4);
    for (const track of BUILTIN_TRACKS) {
      const cues = parseLrc(track.lrc);
      expect(cues.length).toBeGreaterThanOrEqual(4);
      expect(track.poseTriggerTimes).toHaveLength(4);
    }
    expect(getTrackById('nonexistent').id).toBe(BUILTIN_TRACKS[0].id);
  });
});

describe('session Zod schemas & bilingual dictionary', () => {
  it('validates valid create and complete payloads and rejects invalid frames', () => {
    const valid = CreateSessionRequestSchema.safeParse({
      themeSlug: 'other-half',
      trackId: 'midnight-chimes',
      mode: 'async_ldr',
      stripLayout: '2x4',
      cityA: 'Jakarta',
      frames: ['data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA='],
    });
    expect(valid.success).toBe(true);

    const invalidCount = CompleteSessionRequestSchema.safeParse({
      cityB: 'Tokyo',
      frames: [],
    });
    expect(invalidCount.success).toBe(false);
  });

  it('returns complete English and Indonesian UI strings', () => {
    const en = getStrings('en');
    const id = getStrings('id');
    expect(en.posesHeader).toContain('4 POSES');
    expect(id.posesHeader).toContain('4 POSE');
    expect(en.yourHalfReady).toBe('YOUR HALF IS READY');
    expect(id.yourHalfReady).toBe('BAGIANMU SUDAH SIAP');
  });
});
