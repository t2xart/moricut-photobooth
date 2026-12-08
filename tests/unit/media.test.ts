import { describe, it, expect } from 'vitest';
import {
  applyFloydSteinbergDither,
  computeTargetDimensions,
  THERMAL_WIDTH_58MM,
} from '../../src/studio/media/dither';
import {
  drawFrameCanvasOverlay,
  drawFrameCanvasUnderlay,
  FrameLayoutMetrics,
} from '../../src/studio/media/frameArtwork';
import { THEMES } from '../../src/shared/themes';

describe('Floyd-Steinberg 58mm thermal dither engine', () => {
  it('maintains 384px thermal aspect ratio cleanly', () => {
    const dims = computeTargetDimensions(1280, 960, THERMAL_WIDTH_58MM);
    expect(dims).toEqual({ width: 384, height: 288 });
  });

  it('quantizes arbitrary gradient RGB pixels strictly into 1-bit 0 or 255 outputs', () => {
    const width = 16;
    const height = 16;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const idx = (y * width + x) * 4;
        const val = Math.round(((x + y) / (width + height - 2)) * 255);
        rgba[idx] = val;
        rgba[idx + 1] = val;
        rgba[idx + 2] = val;
        rgba[idx + 3] = 255;
      }
    }

    const out = applyFloydSteinbergDither(rgba, width, height);
    let blackCount = 0;
    let whiteCount = 0;

    for (let i = 0; i < out.length; i += 4) {
      expect(out[i]).toBe(out[i + 1]);
      expect(out[i]).toBe(out[i + 2]);
      expect(out[i + 3]).toBe(255);
      expect(out[i] === 0 || out[i] === 255).toBe(true);
      if (out[i] === 0) blackCount += 1;
      else whiteCount += 1;
    }

    expect(blackCount).toBeGreaterThan(20);
    expect(whiteCount).toBeGreaterThan(20);
  });
});

describe('Designer Pinterest frame canvas artwork renderer', () => {
  it('draws underlay and overlay decorations cleanly for every palette in all 7 themes', () => {
    const metrics: FrameLayoutMetrics = {
      canvasW: 1200,
      canvasH: 1800,
      padX: 44,
      padTop: 76,
      padBottom: 156,
      colGap: 16,
      rowGap: 16,
      cellW: 548,
      cellH: 427,
      cols: 2,
      rows: 4,
      scale: 1,
    };

    for (const theme of THEMES) {
      for (const palette of theme.framePalettes) {
        let drawOps = 0;
        const fakeCtx = {
          fillStyle: '',
          strokeStyle: '',
          lineWidth: 1,
          font: '',
          textAlign: 'left',
          textBaseline: 'middle',
          globalAlpha: 1,
          save: () => {},
          restore: () => {},
          translate: () => {},
          rotate: () => {},
          beginPath: () => {},
          closePath: () => {},
          moveTo: () => {},
          lineTo: () => {},
          rect: () => {},
          roundRect: () => {},
          clip: () => {},
          setLineDash: () => {},
          fillRect: () => {
            drawOps += 1;
          },
          strokeRect: () => {
            drawOps += 1;
          },
          fillText: () => {
            drawOps += 1;
          },
          arc: () => {
            drawOps += 1;
          },
          fill: () => {
            drawOps += 1;
          },
          stroke: () => {
            drawOps += 1;
          },
        } as unknown as CanvasRenderingContext2D;

        drawFrameCanvasUnderlay(fakeCtx, metrics, {
          theme,
          palette,
          layout: '2x4',
          cityA: 'Jakarta',
          cityB: 'Seoul',
          songTitle: 'Midnight Chimes',
          dateStampText: '2026-12-08',
        });
        drawFrameCanvasOverlay(fakeCtx, metrics, {
          theme,
          palette,
          layout: '2x4',
          cityA: 'Jakarta',
          cityB: 'Seoul',
          songTitle: 'Midnight Chimes',
          dateStampText: '2026-12-08',
        });

        expect(drawOps).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
