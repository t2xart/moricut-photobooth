import QRCode from 'qrcode';
import {
  CapturedFrame,
  DoodleStroke,
  StickerItem,
  StripLayout,
  ThemeFramePalette,
  ThemeSpec,
} from '../../shared/types.js';
import { applyFloydSteinbergDither, THERMAL_WIDTH_58MM } from './dither.js';
import {
  drawFrameCanvasOverlay,
  drawFrameCanvasUnderlay,
  FrameLayoutMetrics,
  FrameRenderMeta,
} from './frameArtwork.js';

export interface ComposeStripOptions {
  theme: ThemeSpec;
  palette: ThemeFramePalette;
  layout: StripLayout;
  framesA: CapturedFrame[];
  framesB: CapturedFrame[];
  cityA: string;
  cityB?: string | null;
  songTitle: string;
  dateStampText?: string;
  shareUrl?: string;
  stickers?: StickerItem[];
  doodles?: DoodleStroke[];
  scaleFactor?: number;
  customHeadline?: string;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const srcRatio = img.width / Math.max(1, img.height);
  const dstRatio = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (srcRatio > dstRatio) {
    sw = img.height * dstRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / dstRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * Renders a high-DPI photobooth strip (2x4 or 1x4) onto a downloadable canvas.
 * For thermal-zine, enforces 384px 58mm dot-matrix width with Floyd-Steinberg 1-bit dithering.
 */
export async function composeStripCanvas(options: ComposeStripOptions): Promise<HTMLCanvasElement> {
  const { theme, palette, layout, framesA, framesB } = options;
  const isThermal = theme.supportsDither;

  const baseWidth = isThermal ? THERMAL_WIDTH_58MM : layout === '2x4' ? 1200 : 680;
  const scale = isThermal ? 1 : options.scaleFactor ?? 2; // 2400px wide for 2x4 print!
  const canvasW = Math.round(baseWidth * scale);

  const padX = Math.round((isThermal ? 16 : 44) * scale);
  const padTop = Math.round((isThermal ? 42 : 76) * scale);
  const padBottom = Math.round((isThermal ? 110 : 156) * scale);
  const colGap = Math.round((isThermal ? 8 : 16) * scale);
  const rowGap = Math.round((isThermal ? 10 : 16) * scale);

  const cols = layout === '2x4' ? 2 : 1;
  const rows = 4;
  const innerW = canvasW - padX * 2 - (cols === 2 ? colGap : 0);
  const cellW = Math.floor(innerW / cols);
  const cellH = Math.round(cellW * 0.78);
  const canvasH = padTop + rows * cellH + (rows - 1) * rowGap + padBottom;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D strip canvas');

  const metrics: FrameLayoutMetrics = {
    canvasW,
    canvasH,
    padX,
    padTop,
    padBottom,
    colGap,
    rowGap,
    cellW,
    cellH,
    cols,
    rows,
    scale,
  };
  const dateLine = options.dateStampText || new Date().toISOString().slice(0, 10);
  const frameMeta: FrameRenderMeta = {
    theme,
    palette,
    layout,
    cityA: options.cityA,
    cityB: options.cityB,
    songTitle: options.songTitle,
    dateStampText: dateLine,
    customHeadline: options.customHeadline,
  };

  // Designer frame paper underlay & themed borders/artwork
  drawFrameCanvasUnderlay(ctx, metrics, frameMeta);

  // Generic 35mm film sprocket holes when using plain monochrome frames
  const usesGenericSprockets =
    theme.showSprockets && !isThermal && (palette.frameArt === 'alabaster' || palette.frameArt === 'noir');
  if (usesGenericSprockets) {
    ctx.fillStyle = '#0B0A09';
    const holeW = Math.round(14 * scale);
    const holeH = Math.round(22 * scale);
    const stepY = Math.round(48 * scale);
    for (let y = Math.round(24 * scale); y < canvasH - holeH; y += stepY) {
      ctx.fillRect(Math.round(10 * scale), y, holeW, holeH);
      ctx.fillRect(canvasW - Math.round(24 * scale), y, holeW, holeH);
    }
  }

  // Standard header label only for styles that don't draw a custom header plaque
  const artNeedsStandardHeader =
    palette.frameArt === 'alabaster' || palette.frameArt === 'noir' || palette.frameArt === 'cyber-chrome';
  ctx.fillStyle = palette.stripInk;
  ctx.textBaseline = 'middle';
  if (isThermal) {
    ctx.font = `700 ${Math.round(14 * scale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(options.customHeadline || 'MORICUT THERMAL BOOTH #04', canvasW / 2, Math.round(16 * scale));
  } else if (artNeedsStandardHeader) {
    ctx.font = `600 ${Math.round(18 * scale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(options.customHeadline || 'MORICUT ★', padX, Math.round(38 * scale));
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.stripMuted;
    ctx.font = `500 ${Math.round(14 * scale)}px "JetBrains Mono", monospace`;
    ctx.fillText(theme.eraBadge, canvasW - padX, Math.round(38 * scale));
  }

  // Draw frames (left col = framesA, right col = framesB or mirrored)
  const loadedA = await Promise.all(
    framesA.map(async (f) => (f?.dataUrl ? loadImageElement(f.dataUrl) : null)),
  );
  const loadedB = await Promise.all(
    framesB.map(async (f) => (f?.dataUrl ? loadImageElement(f.dataUrl) : null)),
  );

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const dx = padX + c * (cellW + colGap);
      const dy = padTop + r * (cellH + rowGap);

      ctx.fillStyle = palette.slotBg;
      ctx.fillRect(dx, dy, cellW, cellH);

      const img = c === 0 ? loadedA[r] : loadedB[r];
      if (img) {
        if (isThermal) {
          // Dither each cell individually before compositing so header/footer typography stays razor sharp
          const off = document.createElement('canvas');
          off.width = cellW;
          off.height = cellH;
          const offCtx = off.getContext('2d');
          if (offCtx) {
            drawCoverImage(offCtx, img, 0, 0, cellW, cellH);
            const data = offCtx.getImageData(0, 0, cellW, cellH);
            applyFloydSteinbergDither(data.data, cellW, cellH);
            offCtx.putImageData(data, 0, 0);
            ctx.drawImage(off, dx, dy);
          }
        } else {
          drawCoverImage(ctx, img, dx, dy, cellW, cellH);
        }
      }

      // Film frame code or Y2K orange LED stamp
      if (theme.showSprockets && !isThermal) {
        ctx.fillStyle = '#D98B4E';
        ctx.font = `600 ${Math.round(11 * scale)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'left';
        ctx.fillText(`${r + 1}${c === 0 ? 'A' : 'B'}`, dx + 8 * scale, dy + cellH - 12 * scale);
      }

      if (theme.supportsDateStamp && options.dateStampText && img && !isThermal && theme.slug === 'y2k-ccd') {
        ctx.fillStyle = '#FF6A1A';
        ctx.font = `700 ${Math.round(15 * scale)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'right';
        ctx.fillText(options.dateStampText, dx + cellW - 14 * scale, dy + cellH - 16 * scale);
      }
    }
  }

  // Draw doodles (normalized coordinates across strip)
  for (const stroke of options.doodles ?? []) {
    if (stroke.points.length < 2) continue;
    ctx.save();
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = Math.max(2, stroke.width * canvasW);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (stroke.glow) {
      ctx.shadowColor = stroke.color;
      ctx.shadowBlur = 12 * scale;
    }
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x * canvasW, stroke.points[0].y * canvasH);
    for (let i = 1; i < stroke.points.length; i += 1) {
      ctx.lineTo(stroke.points[i].x * canvasW, stroke.points[i].y * canvasH);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Draw stickers
  for (const sticker of options.stickers ?? []) {
    ctx.save();
    ctx.translate(sticker.x * canvasW, sticker.y * canvasH);
    ctx.rotate((sticker.rotationDeg * Math.PI) / 180);
    ctx.scale(sticker.scale, sticker.scale);
    ctx.fillStyle = sticker.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(34 * scale)}px "Manrope", system-ui, sans-serif`;
    ctx.fillText(sticker.glyph, 0, 0);
    ctx.restore();
  }

  // Draw corner-overlapping designer pins, yarn string, tape, and enamel patches
  drawFrameCanvasOverlay(ctx, metrics, frameMeta);

  // Footer metadata
  const footerTop = padTop + rows * cellH + (rows - 1) * rowGap + Math.round((isThermal ? 32 : 42) * scale);
  ctx.fillStyle = palette.stripInk;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const cityLabel =
    layout === '2x4' && options.cityB
      ? `${options.cityA.toUpperCase()} × ${options.cityB.toUpperCase()}`
      : options.cityA.toUpperCase();

  ctx.font = `600 ${Math.round((isThermal ? 12 : 20) * scale)}px "JetBrains Mono", monospace`;
  ctx.fillText(cityLabel, padX, footerTop);

  ctx.fillStyle = palette.stripMuted;
  ctx.font = `500 ${Math.round((isThermal ? 10 : 15) * scale)}px "JetBrains Mono", monospace`;
  ctx.fillText(options.songTitle.toUpperCase(), padX, footerTop + Math.round((isThermal ? 18 : 28) * scale));

  ctx.fillText(dateLine, padX, footerTop + Math.round((isThermal ? 36 : 54) * scale));

  // Optional QR code on right side of footer (placed cleanly beside boarding-pass barcode in 2x4)
  const canPlaceQrNextToBarcode = palette.frameArt !== 'boarding-pass' || layout === '2x4';
  if ((theme.showQrOnStrip || isThermal) && options.shareUrl && canPlaceQrNextToBarcode) {
    const qrSize = Math.round((isThermal ? 64 : 84) * scale);
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, options.shareUrl, {
      width: qrSize,
      margin: 1,
      color: {
        dark: palette.stripInk,
        light: palette.stripBg,
      },
    });
    const qrX =
      palette.frameArt === 'boarding-pass'
        ? canvasW - padX - Math.round(196 * scale) - qrSize
        : canvasW - padX - qrSize;
    ctx.drawImage(qrCanvas, qrX, footerTop - Math.round(10 * scale));
  }

  return canvas;
}
