import { describe, it, expect, vi, afterEach } from 'vitest';
import { BUILTIN_TRACKS } from '../../src/shared/tracks';
import { WebAudioLrcEngine } from '../../src/studio/audio/webAudioLrc';

describe('WebAudioLrcEngine', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts a track without browser AudioContext and triggers LRC ticks', async () => {
    const ticks: number[] = [];
    const engine = new WebAudioLrcEngine({
      onTick: (t) => ticks.push(t),
    });

    engine.startTrack(BUILTIN_TRACKS[0], 0.5);
    await new Promise((r) => setTimeout(r, 80));
    expect(engine.getCurrentTime()).toBeGreaterThanOrEqual(0.5);
    expect(ticks.length).toBeGreaterThan(0);

    engine.stop();
    expect(engine.getCurrentTime()).toBe(0);
    engine.destroy();
  });
});
