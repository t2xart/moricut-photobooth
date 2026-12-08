import { getLyricCueAtTime, LyricLookupResult, parseLrc } from '../../shared/lrc.js';
import { BuiltinTrack, LyricCue, SynthNote } from '../../shared/types.js';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Sample-accurate Web Audio synthesizer + custom AudioBuffer player synced to LRC lyrics via requestAnimationFrame.
 */
export class WebAudioLrcEngine {
  private audioCtx: AudioContext | null = null;
  private cues: LyricCue[] = [];
  private customBuffer: AudioBuffer | null = null;
  private bufferSource: AudioBufferSourceNode | null = null;
  private masterGain: GainNode | null = null;

  private isPlaying = false;
  private isMuted = false;
  private startTime = 0;
  private pauseOffset = 0;
  private durationSec = 22;
  private rafId = 0;
  private scheduledNodes: AudioNode[] = [];
  private synthTimers: number[] = [];

  private onTick?: (timeSec: number, lyric: LyricLookupResult) => void;
  private onEnded?: () => void;

  private readonly handleVisibilityChange = (): void => {
    if (document.visibilityState === 'visible' && this.isPlaying) {
      const nowTime = this.getCurrentTime();
      const lookup = getLyricCueAtTime(this.cues, nowTime);
      this.onTick?.(nowTime, lookup);
    }
  };

  constructor(callbacks?: {
    onTick?: (timeSec: number, lyric: LyricLookupResult) => void;
    onEnded?: () => void;
  }) {
    this.onTick = callbacks?.onTick;
    this.onEnded = callbacks?.onEnded;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.audioCtx) {
      this.audioCtx = new Ctor();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.75;
      this.masterGain.connect(this.audioCtx.destination);
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.75, this.audioCtx.currentTime, 0.02);
    }
  }

  loadBuiltinTrack(track: BuiltinTrack): void {
    this.stop();
    this.customBuffer = null;
    this.cues = parseLrc(track.lrc);
    this.durationSec = track.durationSec;
  }

  async loadCustomAudioFile(file: File, lrcText: string): Promise<number> {
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) throw new Error('Web Audio API unavailable');
    const arrayBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    this.customBuffer = decoded;
    this.cues = parseLrc(lrcText);
    this.durationSec = decoded.duration;
    return decoded.duration;
  }

  setCustomLyrics(lrcText: string): void {
    this.cues = parseLrc(lrcText);
  }

  startTrack(track: BuiltinTrack, startOffsetSec = 0): void {
    this.stop();
    if (!this.customBuffer) {
      this.cues = parseLrc(track.lrc);
      this.durationSec = track.durationSec;
    }
    const ctx = this.ensureContext();
    this.pauseOffset = startOffsetSec;
    this.isPlaying = true;

    if (ctx && this.masterGain) {
      this.startTime = ctx.currentTime - startOffsetSec;
      if (this.customBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.customBuffer;
        src.connect(this.masterGain);
        src.start(0, startOffsetSec);
        this.bufferSource = src;
      } else {
        this.scheduleSynthLoop(ctx, this.masterGain, track);
      }
    } else {
      // Headless / test environment monotonic fallback
      this.startTime = performance.now() / 1000 - startOffsetSec;
    }

    this.startLoop();
  }

  private scheduleSynthLoop(ctx: AudioContext, dest: AudioNode, track: BuiltinTrack): void {
    const beatSec = 60 / track.bpm;
    const loopSec = track.patternLengthBeats * beatSec;
    const totalLoops = Math.ceil(track.durationSec / loopSec) + 1;

    for (let loopIdx = 0; loopIdx < totalLoops; loopIdx += 1) {
      const loopStartOffset = loopIdx * loopSec;
      for (const note of track.pattern) {
        const noteWhen = ctx.currentTime + loopStartOffset + note.beatOffset * beatSec;
        if (loopStartOffset + note.beatOffset * beatSec > track.durationSec) continue;
        this.triggerSynthNote(ctx, dest, note, noteWhen, note.durationBeats * beatSec);
      }
    }
  }

  private triggerSynthNote(
    ctx: AudioContext,
    dest: AudioNode,
    note: SynthNote,
    when: number,
    durSec: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const freq = midiToFreq(note.midi);

    osc.type =
      note.voice === 'pad'
        ? 'sine'
        : note.voice === 'bell'
          ? 'triangle'
          : note.voice === 'pluck'
            ? 'triangle'
            : 'sine';
    osc.frequency.setValueAtTime(freq, when);

    const peak = note.gain ?? 0.14;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(peak, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.12, durSec));

    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + Math.max(0.15, durSec + 0.04));
    this.scheduledNodes.push(osc, gain);
  }

  playCountdownBeep(finalStep = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(finalStep ? 1046.5 : 659.25, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playShutterClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted) return;
    const now = ctx.currentTime;
    // Crisp mechanical shutter click using brief filtered noise burst
    const len = Math.floor(ctx.sampleRate * 0.065);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  getCurrentTime(): number {
    if (!this.isPlaying) return this.pauseOffset;
    if (this.audioCtx) {
      return Math.max(0, this.audioCtx.currentTime - this.startTime);
    }
    return Math.max(0, performance.now() / 1000 - this.startTime);
  }

  private startLoop(): void {
    const tick = () => {
      if (!this.isPlaying) return;
      const nowTime = this.getCurrentTime();
      const lookup = getLyricCueAtTime(this.cues, nowTime);
      this.onTick?.(nowTime, lookup);

      if (nowTime >= this.durationSec) {
        this.stop();
        this.onEnded?.();
        return;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    this.isPlaying = false;
    this.pauseOffset = 0;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.bufferSource) {
      try {
        this.bufferSource.stop();
        this.bufferSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.bufferSource = null;
    }
    for (const node of this.scheduledNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore stopped oscillator
      }
    }
    this.scheduledNodes = [];
    for (const tid of this.synthTimers) {
      window.clearTimeout(tid);
    }
    this.synthTimers = [];
  }

  destroy(): void {
    this.stop();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
  }
}
