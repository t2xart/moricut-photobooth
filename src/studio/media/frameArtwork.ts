import { StripLayout, ThemeFramePalette, ThemeSpec } from '../../shared/types.js';

export interface FrameLayoutMetrics {
  canvasW: number;
  canvasH: number;
  padX: number;
  padTop: number;
  padBottom: number;
  colGap: number;
  rowGap: number;
  cellW: number;
  cellH: number;
  cols: number;
  rows: number;
  scale: number;
}

export interface FrameRenderMeta {
  theme: ThemeSpec;
  palette: ThemeFramePalette;
  layout: StripLayout;
  cityA: string;
  cityB?: string | null;
  songTitle: string;
  dateStampText: string;
  customHeadline?: string;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke?: string,
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(1.5, outerR * 0.08);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMultiPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  points: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke?: string,
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(1.5, outerR * 0.09);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string,
  rotationRad = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotationRad);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.5);
  ctx.lineTo(size * 0.35, -size * 0.5);
  ctx.lineTo(size * 0.05, -size * 0.06);
  ctx.lineTo(size * 0.42, -size * 0.06);
  ctx.lineTo(-size * 0.25, size * 0.55);
  ctx.lineTo(-size * 0.08, size * 0.08);
  ctx.lineTo(-size * 0.38, size * 0.08);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  const pattern = [2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 2, 1, 3, 1, 2];
  const totalUnits = pattern.reduce((a, b) => a + b, 0);
  const unitW = width / totalUnits;
  let cursor = x;
  for (let i = 0; i < pattern.length; i += 1) {
    const w = pattern[i] * unitW;
    if (i % 2 === 0) {
      ctx.fillRect(cursor, y, Math.max(1, w * 0.85), height);
    }
    cursor += w;
  }
  ctx.restore();
}

function drawTapeStrip(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  angleDeg: number,
  fill: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.fillStyle = fill;
  ctx.globalAlpha = 0.88;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

function drawCheckerStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cellSize: number,
  colorA: string,
  colorB: string,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const cols = Math.ceil(w / cellSize);
  const rows = Math.ceil(h / cellSize);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x + c * cellSize, y + r * cellSize, cellSize + 0.5, cellSize + 0.5);
    }
  }
  ctx.restore();
}

function drawScallopedNotches(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  radius: number,
  step: number,
  notchColor: string,
): void {
  ctx.save();
  ctx.fillStyle = notchColor;
  for (let x = step / 2; x < w; x += step) {
    ctx.beginPath();
    ctx.arc(x, 0, radius, 0, Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, h, radius, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  for (let y = step / 2; y < h; y += step) {
    ctx.beginPath();
    ctx.arc(0, y, radius, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w, y, radius, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMiniInstantCamera(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  const w = size;
  const h = size * 0.78;
  // Camera body
  ctx.fillStyle = '#F7F4EC';
  ctx.strokeStyle = '#171614';
  ctx.lineWidth = Math.max(2, size * 0.035);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, size * 0.12);
  ctx.fill();
  ctx.stroke();

  // Classic rainbow stripe below lens
  const stripeColors = ['#EF4444', '#F59E0B', '#EAB308', '#10B981', '#3B82F6'];
  const stripeW = size * 0.032;
  const startX = -((stripeColors.length * stripeW) / 2);
  stripeColors.forEach((col, idx) => {
    ctx.fillStyle = col;
    ctx.fillRect(startX + idx * stripeW, h * 0.12, stripeW + 0.5, h * 0.36);
  });

  // Viewfinder + flash
  ctx.fillStyle = '#1F2937';
  ctx.fillRect(-w * 0.36, -h * 0.32, w * 0.18, h * 0.18);
  ctx.fillStyle = '#E5E7EB';
  ctx.fillRect(w * 0.18, -h * 0.32, w * 0.18, h * 0.14);

  // Main black lens + glass glint
  ctx.beginPath();
  ctx.arc(0, -h * 0.04, size * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#111827';
  ctx.fill();
  ctx.lineWidth = Math.max(2, size * 0.04);
  ctx.strokeStyle = '#D1D5DB';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-size * 0.06, -h * 0.1, size * 0.05, 0, Math.PI * 2);
  ctx.fillStyle = '#93C5FD';
  ctx.fill();
  ctx.restore();
}

/**
 * Draws the designer graphic underlay beneath photo slots, matching Pinterest editorial/arcade strip styles.
 */
export function drawFrameCanvasUnderlay(
  ctx: CanvasRenderingContext2D,
  m: FrameLayoutMetrics,
  meta: FrameRenderMeta,
): void {
  const { canvasW, canvasH, padX, padTop, padBottom, colGap, rowGap, cellW, cellH, cols, rows, scale } = m;
  const { palette, layout, cityA, cityB, customHeadline } = meta;
  const art = palette.frameArt;

  ctx.fillStyle = palette.stripBg;
  ctx.fillRect(0, 0, canvasW, canvasH);

  switch (art) {
    case 'boarding-pass': {
      // Bold red airline vertical band on left edge & top stub banner
      const leftStripeW = Math.round(14 * scale);
      ctx.fillStyle = palette.accentColor;
      ctx.fillRect(0, 0, leftStripeW, canvasH);

      // Airline boarding header band
      const bandH = Math.round(52 * scale);
      ctx.fillStyle = palette.accentColor;
      ctx.fillRect(leftStripeW, 0, canvasW - leftStripeW, bandH);

      ctx.fillStyle = '#FAF6EE';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(18 * scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      const route = `${cityA.slice(0, 3).toUpperCase()} ✈ ${(cityB || 'DUET').slice(0, 3).toUpperCase()}`;
      ctx.fillText(customHeadline || `AIR 350 · BOARDING PASS · ${route}`, padX, Math.round(26 * scale));

      // Diagonal ticket hatch rule
      ctx.fillStyle = 'rgba(23, 22, 20, 0.1)';
      for (let x = padX; x < canvasW - padX; x += Math.round(24 * scale)) {
        ctx.fillRect(x, bandH + Math.round(6 * scale), Math.round(12 * scale), Math.round(4 * scale));
      }

      // Dashed perforation divider above footer
      const perfY = padTop + rows * cellH + (rows - 1) * rowGap + Math.round(14 * scale);
      ctx.save();
      ctx.strokeStyle = palette.stripMuted;
      ctx.lineWidth = Math.max(1.5, 2 * scale);
      ctx.setLineDash([8 * scale, 6 * scale]);
      ctx.beginPath();
      ctx.moveTo(padX, perfY);
      ctx.lineTo(canvasW - padX, perfY);
      ctx.stroke();
      ctx.restore();

      // Half-circle perforation bites on left/right edges
      drawScallopedNotches(ctx, canvasW, canvasH, Math.round(7 * scale), Math.round(99999 * scale), '#E6DFD1');
      ctx.fillStyle = '#E6DFD1';
      ctx.beginPath();
      ctx.arc(0, perfY, Math.round(9 * scale), -Math.PI / 2, Math.PI / 2);
      ctx.arc(canvasW, perfY, Math.round(9 * scale), Math.PI / 2, (Math.PI * 3) / 2);
      ctx.fill();

      // Airline barcode in footer right
      drawBarcode(
        ctx,
        canvasW - padX - Math.round(180 * scale),
        perfY + Math.round(22 * scale),
        Math.round(176 * scale),
        Math.round(40 * scale),
        palette.stripInk,
      );
      break;
    }

    case 'theater-ticket': {
      // Velvet ticket interior double gold/cream frame & scalloped edge cutouts
      const inset = Math.round(16 * scale);
      ctx.strokeStyle = palette.stripBorder;
      ctx.lineWidth = Math.max(2, 2.5 * scale);
      ctx.strokeRect(inset, inset, canvasW - inset * 2, canvasH - inset * 2);
      ctx.lineWidth = Math.max(1, 1.2 * scale);
      ctx.strokeRect(inset + Math.round(6 * scale), inset + Math.round(6 * scale), canvasW - (inset + Math.round(6 * scale)) * 2, canvasH - (inset + Math.round(6 * scale)) * 2);

      // Ornate top marquee banner
      const pillW = Math.round(310 * scale);
      const pillH = Math.round(34 * scale);
      ctx.fillStyle = palette.accentColor;
      ctx.beginPath();
      ctx.roundRect(canvasW / 2 - pillW / 2, Math.round(22 * scale), pillW, pillH, Math.round(17 * scale));
      ctx.fill();

      ctx.fillStyle = palette.stripBg;
      ctx.font = `800 ${Math.round(14 * scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(customHeadline || '★ THEATER SHOW · ADMIT TWO ★', canvasW / 2, Math.round(39 * scale));

      // Center ticket stub rule for 2x4 dual strips
      if (layout === '2x4') {
        ctx.save();
        ctx.strokeStyle = palette.stripBorder;
        ctx.globalAlpha = 0.55;
        ctx.setLineDash([6 * scale, 6 * scale]);
        ctx.beginPath();
        ctx.moveTo(canvasW / 2, padTop);
        ctx.lineTo(canvasW / 2, padTop + rows * cellH + (rows - 1) * rowGap);
        ctx.stroke();
        ctx.restore();
      }

      // Scalloped stamp perimeter
      drawScallopedNotches(ctx, canvasW, canvasH, Math.round(9 * scale), Math.round(32 * scale), '#F7F4ED');
      break;
    }

    case 'street-zine': {
      // Racing checkerboard corner strips & street collage tags
      drawCheckerStrip(ctx, 0, 0, canvasW, Math.round(20 * scale), Math.round(10 * scale), '#FFFFFF', '#111111');
      drawCheckerStrip(ctx, 0, canvasH - Math.round(20 * scale), canvasW, Math.round(20 * scale), Math.round(10 * scale), '#111111', '#FFFFFF');

      // Angled pop color bars
      ctx.fillStyle = palette.accentColor;
      ctx.fillRect(padX, Math.round(28 * scale), Math.round(190 * scale), Math.round(26 * scale));
      ctx.fillStyle = palette.secondaryAccent || '#FACC15';
      ctx.fillRect(canvasW - padX - Math.round(160 * scale), Math.round(32 * scale), Math.round(160 * scale), Math.round(18 * scale));

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(15 * scale)}px "Manrope", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(customHeadline || (palette.headerBadge ?? 'PHOTO CLUB 2026'), padX + Math.round(10 * scale), Math.round(41 * scale));

      drawLightningBolt(ctx, canvasW - padX - Math.round(20 * scale), Math.round(52 * scale), Math.round(28 * scale), '#FACC15', 0.25);
      drawFourPointStar(ctx, padX + Math.round(215 * scale), Math.round(42 * scale), Math.round(13 * scale), Math.round(4.5 * scale), '#A1FFCB');
      break;
    }

    case 'rock-scrapbook': {
      // Halftone crimson corner washes + gritty bold poster border
      ctx.fillStyle = palette.accentColor;
      ctx.fillRect(0, 0, canvasW, Math.round(10 * scale));
      ctx.fillRect(0, canvasH - Math.round(12 * scale), canvasW, Math.round(12 * scale));

      // Halftone corner dots
      ctx.fillStyle = 'rgba(225, 29, 72, 0.35)';
      for (let gx = 0; gx < 10; gx += 1) {
        for (let gy = 0; gy < 6; gy += 1) {
          ctx.beginPath();
          ctx.arc(Math.round(24 * scale + gx * 18 * scale), Math.round(24 * scale + gy * 18 * scale), Math.max(1.5, (4.5 - gx * 0.35) * scale), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Bold tilted rock headline plate
      ctx.save();
      ctx.fillStyle = palette.accentColor;
      ctx.fillRect(padX, Math.round(24 * scale), canvasW - padX * 2, Math.round(36 * scale));
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${Math.round(17 * scale)}px "Manrope", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(customHeadline || `FROM ${cityA.toUpperCase()} TO ${(cityB || 'STAGE').toUpperCase()} ★`, canvasW / 2, Math.round(42 * scale));
      ctx.restore();

      drawLightningBolt(ctx, canvasW - Math.round(28 * scale), canvasH - Math.round(64 * scale), Math.round(38 * scale), '#E11D48', -0.2);
      break;
    }

    case 'vintage-newsprint': {
      // Newspaper rules, faux editorial columns & crisp polaroid card mats behind slots
      const mastY = Math.round(16 * scale);
      ctx.strokeStyle = palette.stripBorder;
      ctx.lineWidth = Math.max(1.5, 2 * scale);
      ctx.beginPath();
      ctx.moveTo(padX, mastY);
      ctx.lineTo(canvasW - padX, mastY);
      ctx.moveTo(padX, mastY + Math.round(40 * scale));
      ctx.lineTo(canvasW - padX, mastY + Math.round(40 * scale));
      ctx.stroke();

      ctx.fillStyle = palette.stripInk;
      ctx.font = `700 ${Math.round(20 * scale)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(customHeadline || 'THE MORICUT TIMES · SPECIAL EDITION', canvasW / 2, mastY + Math.round(20 * scale));

      // Subtle newspaper column guide text lines in margin background
      ctx.fillStyle = 'rgba(75, 62, 46, 0.14)';
      for (let line = 0; line < 22; line += 1) {
        const ly = padTop + line * Math.round(38 * scale);
        if (ly < canvasH - padBottom) {
          ctx.fillRect(Math.round(10 * scale), ly, padX - Math.round(18 * scale), Math.round(3 * scale));
          ctx.fillRect(canvasW - padX + Math.round(8 * scale), ly, padX - Math.round(18 * scale), Math.round(3 * scale));
        }
      }

      // Polaroid ivory borders under every cell
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const dx = padX + c * (cellW + colGap) - Math.round(5 * scale);
          const dy = padTop + r * (cellH + rowGap) - Math.round(5 * scale);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(dx, dy, cellW + Math.round(10 * scale), cellH + Math.round(12 * scale));
          ctx.strokeStyle = 'rgba(0,0,0,0.14)';
          ctx.lineWidth = 1;
          ctx.strokeRect(dx, dy, cellW + Math.round(10 * scale), cellH + Math.round(12 * scale));
        }
      }
      break;
    }

    case 'hollywood-reel': {
      // Red cinema reel with crisp square film sprockets + gold stars
      ctx.fillStyle = '#5B080D';
      ctx.fillRect(0, 0, Math.round(26 * scale), canvasH);
      ctx.fillRect(canvasW - Math.round(26 * scale), 0, Math.round(26 * scale), canvasH);

      ctx.fillStyle = '#FAF3E6';
      const hSize = Math.round(13 * scale);
      const stepY = Math.round(30 * scale);
      for (let y = Math.round(18 * scale); y < canvasH - hSize; y += stepY) {
        ctx.beginPath();
        ctx.roundRect(Math.round(7 * scale), y, hSize, hSize * 1.15, Math.round(2 * scale));
        ctx.roundRect(canvasW - Math.round(20 * scale), y, hSize, hSize * 1.15, Math.round(2 * scale));
        ctx.fill();
      }

      // Gold Hollywood marquee title
      ctx.fillStyle = palette.accentColor;
      ctx.font = `800 ${Math.round(19 * scale)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(customHeadline || '★ HOLLYWOOD · ADMIT ONE ★', canvasW / 2, Math.round(38 * scale));

      drawMultiPointStar(ctx, padX + Math.round(14 * scale), Math.round(38 * scale), 5, Math.round(12 * scale), Math.round(5 * scale), '#F5C451');
      drawMultiPointStar(ctx, canvasW - padX - Math.round(14 * scale), Math.round(38 * scale), 5, Math.round(12 * scale), Math.round(5 * scale), '#F5C451');
      drawScallopedNotches(ctx, canvasW, canvasH, Math.round(6 * scale), Math.round(28 * scale), '#F6EFE6');
      break;
    }

    case 'retro-70s': {
      // 70s checkered borders along outer margins
      const checkW = Math.round(24 * scale);
      const checkCell = Math.round(12 * scale);
      drawCheckerStrip(ctx, 0, 0, checkW, canvasH, checkCell, palette.stripBorder, palette.accentColor);
      drawCheckerStrip(ctx, canvasW - checkW, 0, checkW, canvasH, checkCell, palette.accentColor, palette.stripBorder);
      drawCheckerStrip(ctx, checkW, 0, canvasW - checkW * 2, Math.round(18 * scale), checkCell, palette.stripBorder, palette.accentColor);

      ctx.fillStyle = palette.stripBorder;
      ctx.font = `900 ${Math.round(20 * scale)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(customHeadline || '✦ 70s GROOVY BOOTH ✦', canvasW / 2, Math.round(46 * scale));

      drawMultiPointStar(ctx, padX + Math.round(10 * scale), canvasH - Math.round(50 * scale), 6, Math.round(15 * scale), Math.round(6 * scale), palette.accentColor);
      drawMultiPointStar(ctx, canvasW - padX - Math.round(10 * scale), canvasH - Math.round(50 * scale), 6, Math.round(15 * scale), Math.round(6 * scale), palette.stripBorder);
      break;
    }

    case 'denim-instant': {
      // Subtle denim twill weave lines + golden topstitch dashed frame + mini Polaroid camera header
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = Math.max(1, 1.5 * scale);
      for (let d = -canvasH; d < canvasW + canvasH; d += Math.round(12 * scale)) {
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + canvasH * 0.4, canvasH);
        ctx.stroke();
      }
      ctx.restore();

      // Golden jeans topstitch border
      const stInset = Math.round(10 * scale);
      ctx.save();
      ctx.strokeStyle = palette.accentColor;
      ctx.lineWidth = Math.max(2, 2.2 * scale);
      ctx.setLineDash([7 * scale, 5 * scale]);
      ctx.strokeRect(stInset, stInset, canvasW - stInset * 2, canvasH - stInset * 2);
      ctx.restore();

      drawMiniInstantCamera(ctx, canvasW / 2, Math.round(38 * scale), Math.round(54 * scale));
      break;
    }

    case 'haru-ribbon': {
      // Pastel soft inner frame + corner sparkles & ribbon tag
      const inset = Math.round(14 * scale);
      ctx.strokeStyle = palette.stripBorder;
      ctx.lineWidth = Math.max(2, 2 * scale);
      ctx.beginPath();
      ctx.roundRect(inset, inset, canvasW - inset * 2, canvasH - inset * 2, Math.round(16 * scale));
      ctx.stroke();

      drawFourPointStar(ctx, padX + Math.round(14 * scale), Math.round(38 * scale), Math.round(11 * scale), Math.round(4 * scale), palette.accentColor);
      drawFourPointStar(ctx, canvasW - padX - Math.round(14 * scale), Math.round(38 * scale), Math.round(11 * scale), Math.round(4 * scale), palette.accentColor);

      ctx.fillStyle = palette.stripInk;
      ctx.font = `700 ${Math.round(16 * scale)}px "Manrope", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(customHeadline || 'MORICUT · FOUR-CUT 🎀', canvasW / 2, Math.round(38 * scale));
      break;
    }

    case 'receipt-58mm': {
      // Receipt dotted separators + thermal barcode
      ctx.fillStyle = palette.stripInk;
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(13 * scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(customHeadline || '================================', canvasW / 2, Math.round(32 * scale));

      const perfY = padTop + rows * cellH + (rows - 1) * rowGap + Math.round(12 * scale);
      ctx.font = `600 ${Math.round(11 * scale)}px "JetBrains Mono", monospace`;
      ctx.fillText('- - - - - - - - - - - - - - - -', canvasW / 2, perfY);
      drawScallopedNotches(ctx, canvasW, canvasH, Math.round(5 * scale), Math.round(18 * scale), '#FFFFFF');
      break;
    }

    case 'y2k-digicam': {
      // Metallic silver camcorder bezel + orange/cobalt OSD metadata
      const bezel = Math.round(12 * scale);
      ctx.strokeStyle = palette.stripBorder;
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.strokeRect(bezel, bezel, canvasW - bezel * 2, canvasH - bezel * 2);

      ctx.fillStyle = palette.secondaryAccent || '#FF6A1A';
      ctx.beginPath();
      ctx.arc(padX + Math.round(6 * scale), Math.round(38 * scale), Math.round(5 * scale), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.stripInk;
      ctx.font = `700 ${Math.round(15 * scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(customHeadline || 'REC · DSC-2003 F2.8', padX + Math.round(18 * scale), Math.round(38 * scale));
      break;
    }

    case 'purikura-candy': {
      // Pastel border + bubbly sparkles + candy tag
      const inset = Math.round(12 * scale);
      ctx.strokeStyle = palette.accentColor;
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.beginPath();
      ctx.roundRect(inset, inset, canvasW - inset * 2, canvasH - inset * 2, Math.round(18 * scale));
      ctx.stroke();

      drawFourPointStar(ctx, padX + Math.round(12 * scale), Math.round(38 * scale), Math.round(12 * scale), Math.round(4 * scale), palette.accentColor);
      drawFourPointStar(ctx, canvasW - padX - Math.round(12 * scale), Math.round(38 * scale), Math.round(12 * scale), Math.round(4 * scale), palette.secondaryAccent || palette.accentColor);

      ctx.fillStyle = palette.stripInk;
      ctx.font = `800 ${Math.round(17 * scale)}px "Manrope", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(customHeadline || 'PURIKURA ★ DECODAY', canvasW / 2, Math.round(38 * scale));
      break;
    }

    case 'cyber-chrome': {
      // Emerald HUD corner brackets + industrial reticle
      const mrg = Math.round(16 * scale);
      const arm = Math.round(28 * scale);
      ctx.strokeStyle = palette.accentColor;
      ctx.lineWidth = Math.max(2, 2.5 * scale);
      ctx.beginPath();
      // TL
      ctx.moveTo(mrg, mrg + arm); ctx.lineTo(mrg, mrg); ctx.lineTo(mrg + arm, mrg);
      // TR
      ctx.moveTo(canvasW - mrg - arm, mrg); ctx.lineTo(canvasW - mrg, mrg); ctx.lineTo(canvasW - mrg, mrg + arm);
      // BL
      ctx.moveTo(mrg, canvasH - mrg - arm); ctx.lineTo(mrg, canvasH - mrg); ctx.lineTo(mrg + arm, canvasH - mrg);
      // BR
      ctx.moveTo(canvasW - mrg - arm, canvasH - mrg); ctx.lineTo(canvasW - mrg, canvasH - mrg); ctx.lineTo(canvasW - mrg, canvasH - mrg - arm);
      ctx.stroke();

      drawFourPointStar(ctx, canvasW - padX - Math.round(16 * scale), Math.round(38 * scale), Math.round(11 * scale), Math.round(3 * scale), palette.accentColor);
      break;
    }

    default: {
      // Refined editorial gallery border + crop marks
      ctx.strokeStyle = palette.stripBorder;
      ctx.lineWidth = Math.max(2, 2 * scale);
      ctx.strokeRect(1, 1, canvasW - 2, canvasH - 2);
      break;
    }
  }
}

/**
 * Draws edge-overlapping pins, yarn thread, tape corners, and corner stars over captured frame corners.
 */
export function drawFrameCanvasOverlay(
  ctx: CanvasRenderingContext2D,
  m: FrameLayoutMetrics,
  meta: FrameRenderMeta,
): void {
  const { canvasW, canvasH, padX, padTop, colGap, rowGap, cellW, cellH, cols, rows, scale } = m;
  const art = meta.palette.frameArt;

  if (art === 'vintage-newsprint') {
    // Red string connecting corner pushpins between photo frames (matches Pinterest newspaper pinboard!)
    const pins: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < rows; r += 1) {
      const c = cols === 2 ? (r % 2 === 0 ? 0 : 1) : 0;
      const px = padX + c * (cellW + colGap) + (r % 2 === 0 ? cellW * 0.88 : cellW * 0.12);
      const py = padTop + r * (cellH + rowGap) + Math.round(10 * scale);
      pins.push({ x: px, y: py });
    }
    ctx.save();
    ctx.strokeStyle = '#C82626';
    ctx.lineWidth = Math.max(2, 2.5 * scale);
    ctx.beginPath();
    pins.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    pins.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.round(7 * scale), 0, Math.PI * 2);
      ctx.fillStyle = '#C82626';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x - Math.round(2 * scale), p.y - Math.round(2 * scale), Math.round(2.5 * scale), 0, Math.PI * 2);
      ctx.fillStyle = '#FCA5A5';
      ctx.fill();
    });
    ctx.restore();
    return;
  }

  if (art === 'street-zine') {
    drawTapeStrip(ctx, padX + Math.round(18 * scale), padTop + Math.round(6 * scale), Math.round(52 * scale), Math.round(14 * scale), -28, '#3B82F6');
    drawTapeStrip(ctx, canvasW - padX - Math.round(18 * scale), padTop + rows * cellH + (rows - 1) * rowGap - Math.round(8 * scale), Math.round(54 * scale), Math.round(14 * scale), -22, '#FACC15');
    drawFourPointStar(ctx, canvasW - padX + Math.round(4 * scale), padTop + cellH, Math.round(16 * scale), Math.round(5 * scale), '#FFFFFF', '#111111');
  } else if (art === 'rock-scrapbook') {
    drawTapeStrip(ctx, padX + Math.round(16 * scale), padTop, Math.round(48 * scale), Math.round(14 * scale), -32, '#E11D48');
    drawMultiPointStar(ctx, padX - Math.round(2 * scale), padTop + cellH * 2 + rowGap, 5, Math.round(15 * scale), Math.round(6 * scale), '#FFFFFF', '#111111');
    drawMultiPointStar(ctx, canvasW - padX + Math.round(2 * scale), padTop + cellH * 3 + rowGap * 2, 5, Math.round(14 * scale), Math.round(5.5 * scale), '#E11D48', '#FFFFFF');
  } else if (art === 'hollywood-reel') {
    drawMultiPointStar(ctx, padX + Math.round(4 * scale), padTop + cellH * 1.5, 5, Math.round(13 * scale), Math.round(5 * scale), '#F5C451');
    drawMultiPointStar(ctx, canvasW - padX - Math.round(4 * scale), padTop + cellH * 2.5 + rowGap * 2, 5, Math.round(13 * scale), Math.round(5 * scale), '#F5C451');
  } else if (art === 'denim-instant') {
    // Playful 8-ball & star enamel patches near bottom corners
    const bx = canvasW - padX + Math.round(6 * scale);
    const by = padTop + rows * cellH + (rows - 1) * rowGap - Math.round(14 * scale);
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, Math.round(15 * scale), 0, Math.PI * 2);
    ctx.fillStyle = '#111827';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx, by, Math.round(6.5 * scale), 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.font = `800 ${Math.round(9 * scale)}px "Manrope", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('8', bx, by + Math.round(0.5 * scale));
    ctx.restore();

    drawMultiPointStar(ctx, padX - Math.round(4 * scale), canvasH - Math.round(44 * scale), 5, Math.round(13 * scale), Math.round(5.5 * scale), '#EF4444');
  }
}
