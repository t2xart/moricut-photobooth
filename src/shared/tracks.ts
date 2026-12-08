import { BuiltinTrack } from './types.js';

export const BUILTIN_TRACKS: BuiltinTrack[] = [
  {
    id: 'midnight-chimes',
    title: 'Midnight Chimes (Two Cities)',
    artist: 'MoriCut House Synth',
    bpm: 104,
    durationSec: 22,
    mood: 'Warm Winter Date',
    poseTriggerTimes: [3.5, 8.0, 12.5, 17.0],
    patternLengthBeats: 16,
    lrc: `[00:00.20] COUNTING DOWN FROM ACROSS THE MAP
[00:03.60] SAME MOONLIGHT ON A DIFFERENT FLOOR
[00:08.10] HOLD MY HALF THROUGH THE CAMERA GLASS
[00:12.60] FOUR QUICK FRAMES TILL WE MEET AGAIN
[00:17.10] SAVE THIS NIGHT IN A PAPER STRIP`,
    pattern: [
      { beatOffset: 0, durationBeats: 2, midi: 60, voice: 'pad', gain: 0.14 },
      { beatOffset: 0, durationBeats: 1.5, midi: 67, voice: 'rhodes', gain: 0.18 },
      { beatOffset: 0.5, durationBeats: 1, midi: 72, voice: 'bell', gain: 0.12 },
      { beatOffset: 2, durationBeats: 2, midi: 64, voice: 'rhodes', gain: 0.16 },
      { beatOffset: 3, durationBeats: 1, midi: 71, voice: 'bell', gain: 0.11 },
      { beatOffset: 4, durationBeats: 2, midi: 57, voice: 'pad', gain: 0.14 },
      { beatOffset: 4, durationBeats: 1.5, midi: 69, voice: 'rhodes', gain: 0.18 },
      { beatOffset: 5.5, durationBeats: 1, midi: 76, voice: 'bell', gain: 0.12 },
      { beatOffset: 6.5, durationBeats: 1.5, midi: 72, voice: 'rhodes', gain: 0.15 },
      { beatOffset: 8, durationBeats: 2, midi: 53, voice: 'pad', gain: 0.14 },
      { beatOffset: 8, durationBeats: 1.5, midi: 65, voice: 'rhodes', gain: 0.18 },
      { beatOffset: 9.5, durationBeats: 1, midi: 72, voice: 'bell', gain: 0.12 },
      { beatOffset: 11, durationBeats: 1, midi: 69, voice: 'rhodes', gain: 0.16 },
      { beatOffset: 12, durationBeats: 2, midi: 55, voice: 'pad', gain: 0.14 },
      { beatOffset: 12, durationBeats: 2, midi: 67, voice: 'rhodes', gain: 0.18 },
      { beatOffset: 13.5, durationBeats: 1, midi: 74, voice: 'bell', gain: 0.13 },
      { beatOffset: 15, durationBeats: 1, midi: 71, voice: 'bell', gain: 0.1 },
    ],
  },
  {
    id: 'seoul-lofi',
    title: 'Seoul Midnight Train',
    artist: 'MoriCut House Synth',
    bpm: 92,
    durationSec: 22,
    mood: 'Lo-Fi Café Booth',
    poseTriggerTimes: [3.5, 8.0, 12.5, 17.0],
    patternLengthBeats: 16,
    lrc: `[00:00.20] NEON RAIN ON THE CORNER GLASS
[00:03.60] HALF A HEART FROM A QUIET ROOM
[00:08.10] CATCH MY SMILE BEFORE FLASH GOES OFF
[00:12.60] TWO TIMEZONES IN A SINGLE FRAME
[00:17.10] PRINT THE MOMENT AND KEEP IT CLOSE`,
    pattern: [
      { beatOffset: 0, durationBeats: 3, midi: 62, voice: 'pad', gain: 0.13 },
      { beatOffset: 0, durationBeats: 1.5, midi: 69, voice: 'rhodes', gain: 0.17 },
      { beatOffset: 1.5, durationBeats: 1.5, midi: 74, voice: 'pluck', gain: 0.14 },
      { beatOffset: 4, durationBeats: 3, midi: 55, voice: 'pad', gain: 0.13 },
      { beatOffset: 4, durationBeats: 1.5, midi: 71, voice: 'rhodes', gain: 0.17 },
      { beatOffset: 6, durationBeats: 1.5, midi: 76, voice: 'pluck', gain: 0.13 },
      { beatOffset: 8, durationBeats: 3, midi: 60, voice: 'pad', gain: 0.14 },
      { beatOffset: 8, durationBeats: 2, midi: 72, voice: 'rhodes', gain: 0.17 },
      { beatOffset: 10.5, durationBeats: 1.5, midi: 79, voice: 'bell', gain: 0.1 },
      { beatOffset: 12, durationBeats: 3, midi: 57, voice: 'pad', gain: 0.14 },
      { beatOffset: 12, durationBeats: 2, midi: 69, voice: 'rhodes', gain: 0.17 },
      { beatOffset: 14, durationBeats: 2, midi: 72, voice: 'pluck', gain: 0.13 },
    ],
  },
  {
    id: 'flashback-2003',
    title: "Flashback '03 (CCD Pop)",
    artist: 'MoriCut House Synth',
    bpm: 118,
    durationSec: 20,
    mood: 'Y2K Digicam Energy',
    poseTriggerTimes: [3.2, 7.2, 11.2, 15.2],
    patternLengthBeats: 16,
    lrc: `[00:00.20] BATTERY GREEN AND THE FLASH IS HOT
[00:03.30] POSE ONE READY ON THREE TWO ONE
[00:07.30] PEACE SIGN UP LIKE IT'S TWO THOUSAND THREE
[00:11.30] SEND THE LINK TO YOUR CITY TONIGHT
[00:15.30] PIXEL MEMORIES DEVELOPING NOW`,
    pattern: [
      { beatOffset: 0, durationBeats: 1, midi: 60, voice: 'pluck', gain: 0.16 },
      { beatOffset: 1, durationBeats: 1, midi: 67, voice: 'pluck', gain: 0.15 },
      { beatOffset: 2, durationBeats: 1, midi: 72, voice: 'bell', gain: 0.13 },
      { beatOffset: 3, durationBeats: 1, midi: 76, voice: 'pluck', gain: 0.14 },
      { beatOffset: 4, durationBeats: 1, midi: 57, voice: 'pluck', gain: 0.16 },
      { beatOffset: 5, durationBeats: 1, midi: 69, voice: 'pluck', gain: 0.15 },
      { beatOffset: 6, durationBeats: 1, midi: 72, voice: 'bell', gain: 0.13 },
      { beatOffset: 7, durationBeats: 1, midi: 79, voice: 'pluck', gain: 0.14 },
      { beatOffset: 8, durationBeats: 1, midi: 53, voice: 'pluck', gain: 0.16 },
      { beatOffset: 9, durationBeats: 1, midi: 65, voice: 'pluck', gain: 0.15 },
      { beatOffset: 10, durationBeats: 1, midi: 69, voice: 'bell', gain: 0.13 },
      { beatOffset: 11, durationBeats: 1, midi: 72, voice: 'pluck', gain: 0.14 },
      { beatOffset: 12, durationBeats: 2, midi: 55, voice: 'pad', gain: 0.15 },
      { beatOffset: 12, durationBeats: 1, midi: 67, voice: 'pluck', gain: 0.16 },
      { beatOffset: 14, durationBeats: 2, midi: 71, voice: 'bell', gain: 0.13 },
    ],
  },
  {
    id: 'receipt-3am',
    title: '3AM Convenience Store',
    artist: 'MoriCut House Synth',
    bpm: 88,
    durationSec: 22,
    mood: 'Thermal Zine Calm',
    poseTriggerTimes: [3.5, 8.0, 12.5, 17.0],
    patternLengthBeats: 16,
    lrc: `[00:00.20] FLUORESCENT LIGHT OVER THERMAL INK
[00:03.60] YOU STAND STILL ON THE LEFT HAND SIDE
[00:08.10] I FILL IN FROM ANOTHER COAST
[00:12.60] PAPER FADES BUT THE MEMORY STAYS
[00:17.10] TEAR THE RECEIPT AND KEEP IT SAFE`,
    pattern: [
      { beatOffset: 0, durationBeats: 4, midi: 55, voice: 'pad', gain: 0.12 },
      { beatOffset: 0, durationBeats: 1.5, midi: 67, voice: 'pluck', gain: 0.15 },
      { beatOffset: 2, durationBeats: 1.5, midi: 74, voice: 'bell', gain: 0.11 },
      { beatOffset: 4, durationBeats: 4, midi: 52, voice: 'pad', gain: 0.12 },
      { beatOffset: 4, durationBeats: 1.5, midi: 64, voice: 'pluck', gain: 0.15 },
      { beatOffset: 6, durationBeats: 1.5, midi: 71, voice: 'bell', gain: 0.11 },
      { beatOffset: 8, durationBeats: 4, midi: 48, voice: 'pad', gain: 0.12 },
      { beatOffset: 8, durationBeats: 2, midi: 60, voice: 'rhodes', gain: 0.16 },
      { beatOffset: 10.5, durationBeats: 1.5, midi: 67, voice: 'pluck', gain: 0.14 },
      { beatOffset: 12, durationBeats: 4, midi: 50, voice: 'pad', gain: 0.12 },
      { beatOffset: 12, durationBeats: 2, midi: 62, voice: 'rhodes', gain: 0.16 },
      { beatOffset: 14.5, durationBeats: 1.5, midi: 69, voice: 'bell', gain: 0.11 },
    ],
  },
];

export function getTrackById(trackId: string | null | undefined): BuiltinTrack {
  const match = BUILTIN_TRACKS.find((t) => t.id === trackId);
  return match ?? BUILTIN_TRACKS[0];
}
