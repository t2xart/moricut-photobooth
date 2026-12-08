import { z } from 'zod';

export const THEME_SLUGS = [
  'other-half',
  'life4cuts',
  'y2k-ccd',
  'thermal-zine',
  'analog-film',
  'purikura-deco',
  'cyber-chrome',
] as const;

export type ThemeSlug = (typeof THEME_SLUGS)[number];

export const BOOTH_MODES = ['async_ldr', 'live_ldr', 'solo'] as const;
export type BoothMode = (typeof BOOTH_MODES)[number];

export const STRIP_LAYOUTS = ['2x4', '1x4'] as const;
export type StripLayout = (typeof STRIP_LAYOUTS)[number];

export type Language = 'en' | 'id';

export type ShaderPreset =
  | 'silver-gelatin'
  | 'soft-glow'
  | 'ccd-flash'
  | 'thermal-dither'
  | 'portra-film'
  | 'arcade-bright'
  | 'cyber-chrome';

export type PrinterVariant = 'tabletop-white' | 'korean-kiosk' | 'receipt' | 'film-canister' | 'arcade-slot' | 'industrial-matte';

export type FrameArtStyle =
  | 'boarding-pass'
  | 'theater-ticket'
  | 'street-zine'
  | 'rock-scrapbook'
  | 'vintage-newsprint'
  | 'hollywood-reel'
  | 'retro-70s'
  | 'denim-instant'
  | 'haru-ribbon'
  | 'receipt-58mm'
  | 'y2k-digicam'
  | 'purikura-candy'
  | 'cyber-chrome'
  | 'alabaster'
  | 'noir';

export interface ThemeFramePalette {
  id: string;
  label: string;
  frameArt: FrameArtStyle;
  accentColor: string;
  secondaryAccent?: string;
  headerBadge?: string;
  stripBg: string;
  stripBorder: string;
  stripInk: string;
  stripMuted: string;
  slotBg: string;
}

export interface ThemeSpec {
  slug: ThemeSlug;
  name: string;
  nameId: string;
  tagline: string;
  taglineId: string;
  eraBadge: string;
  shader: ShaderPreset;
  defaultLayout: StripLayout;
  printerVariant: PrinterVariant;
  supportsDateStamp: boolean;
  supportsStickers: boolean;
  supportsDither: boolean;
  showSprockets: boolean;
  showQrOnStrip: boolean;
  uiBg: string;
  uiSurface: string;
  uiInk: string;
  uiMuted: string;
  uiAccent: string;
  uiAccentInk: string;
  isDarkUi: boolean;
  fontDisplay: string;
  fontMono: string;
  framePalettes: ThemeFramePalette[];
}

export interface LyricCue {
  time: number;
  text: string;
}

export interface SynthNote {
  beatOffset: number;
  durationBeats: number;
  midi: number;
  gain?: number;
  voice: 'rhodes' | 'pad' | 'pluck' | 'bell';
}

export interface BuiltinTrack {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  durationSec: number;
  mood: string;
  lrc: string;
  poseTriggerTimes: [number, number, number, number];
  pattern: SynthNote[];
  patternLengthBeats: number;
}

export interface StickerItem {
  id: string;
  kind: 'star' | 'heart' | 'sparkle' | 'bow' | 'pixel-heart' | 'stamp-love' | 'butterfly' | 'music-note';
  label: string;
  glyph: string;
  x: number; // normalized 0..1 on strip
  y: number; // normalized 0..1 on strip
  scale: number;
  rotationDeg: number;
  color: string;
}

export interface DoodleStroke {
  id: string;
  color: string;
  width: number; // normalized fraction of strip width
  glow: boolean;
  points: Array<{ x: number; y: number }>; // normalized 0..1
}

export interface CapturedFrame {
  index: number;
  dataUrl: string;
  lyricCue: string;
  capturedAt: string;
}

export const CreateSessionRequestSchema = z.object({
  themeSlug: z.enum(THEME_SLUGS),
  framePaletteId: z.string().trim().min(1).max(40).optional(),
  trackId: z.string().trim().min(1).max(64),
  mode: z.enum(BOOTH_MODES),
  stripLayout: z.enum(STRIP_LAYOUTS).default('2x4'),
  cityA: z.string().trim().min(1).max(48).default('City A'),
  cityB: z.string().trim().max(48).optional(),
  frames: z.array(z.string().min(20).max(2_800_000)).min(1).max(4),
  lyricCues: z.array(z.string().max(160)).max(4).optional(),
});

export type CreateSessionRequest = z.infer<typeof CreateSessionRequestSchema>;

export const CompleteSessionRequestSchema = z.object({
  cityB: z.string().trim().min(1).max(48).default('City B'),
  frames: z.array(z.string().min(20).max(2_800_000)).min(1).max(4),
  lyricCues: z.array(z.string().max(160)).max(4).optional(),
  stickers: z
    .array(
      z.object({
        id: z.string().max(40),
        kind: z.enum(['star', 'heart', 'sparkle', 'bow', 'pixel-heart', 'stamp-love', 'butterfly', 'music-note']),
        label: z.string().max(32),
        glyph: z.string().max(12),
        x: z.number().min(0).max(1),
        y: z.number().min(0).max(1),
        scale: z.number().min(0.3).max(3),
        rotationDeg: z.number().min(-180).max(180),
        color: z.string().max(24),
      }),
    )
    .max(40)
    .optional(),
});

export type CompleteSessionRequest = z.infer<typeof CompleteSessionRequestSchema>;

export interface SessionResponseDto {
  shareCode: string;
  themeSlug: ThemeSlug;
  framePaletteId: string;
  trackId: string;
  mode: BoothMode;
  stripLayout: StripLayout;
  status: 'half_ready' | 'completed';
  cityA: string;
  cityB: string | null;
  framesA: CapturedFrame[];
  framesB: CapturedFrame[];
  stickers: StickerItem[];
  createdAt: string;
  expiresAt: string;
}
