import React from 'react';
import { StripLayout, ThemeFramePalette, ThemeSpec } from '../../shared/types.js';

export interface PinterestStripFrameProps {
  theme: ThemeSpec;
  palette: ThemeFramePalette;
  layout: StripLayout;
  cityA: string;
  cityB: string;
  songTitle: string;
  dateStampEnabled: boolean;
  customHeadline?: string;
  children: React.ReactNode;
}

function FourPointStar({
  fill,
  stroke,
  className = 'h-3.5 w-3.5',
}: {
  fill: string;
  stroke?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <polygon
        points="12,1 14.8,9.2 23,12 14.8,14.8 12,23 9.2,14.8 1,12 9.2,9.2"
        fill={fill}
        stroke={stroke}
        strokeWidth={stroke ? 1.5 : 0}
      />
    </svg>
  );
}

function FivePointStar({ fill, className = 'h-3.5 w-3.5' }: { fill: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <polygon
        points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"
        fill={fill}
      />
    </svg>
  );
}

function LightningIcon({ fill, className = 'h-4 w-4' }: { fill: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <polygon points="13,2 4,14 11,14 9,22 20,10 13,10" fill={fill} />
    </svg>
  );
}

function MiniCameraTopper() {
  return (
    <svg viewBox="0 0 56 44" className="h-7 w-9 drop-shadow-sm" aria-hidden="true">
      <rect x="4" y="4" width="48" height="36" rx="6" fill="#F7F4EC" stroke="#171614" strokeWidth="2.4" />
      <rect x="10" y="9" width="8" height="7" rx="1" fill="#1F2937" />
      <rect x="37" y="9" width="9" height="6" rx="1" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="1" />
      <rect x="22" y="26" width="2.4" height="12" fill="#EF4444" />
      <rect x="24.4" y="26" width="2.4" height="12" fill="#F59E0B" />
      <rect x="26.8" y="26" width="2.4" height="12" fill="#EAB308" />
      <rect x="29.2" y="26" width="2.4" height="12" fill="#10B981" />
      <rect x="31.6" y="26" width="2.4" height="12" fill="#3B82F6" />
      <circle cx="28" cy="20" r="9.5" fill="#111827" stroke="#D1D5DB" strokeWidth="2" />
      <circle cx="25" cy="17" r="2.2" fill="#93C5FD" />
    </svg>
  );
}

function BarcodeGraphic({ color }: { color: string }) {
  const widths = [2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 2, 3, 1, 2, 1, 3, 2, 1, 2];
  return (
    <div className="flex h-6 items-stretch gap-[1.5px]" aria-hidden="true">
      {widths.map((w, idx) => (
        <span
          key={idx}
          style={{
            width: `${w * 1.6}px`,
            backgroundColor: color,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Renders the live designer Pinterest-inspired photobooth strip artwork around the pose grid,
 * keeping rendered proportions clean while matching high-DPI canvas compositor styles.
 */
export const PinterestStripFrame: React.FC<PinterestStripFrameProps> = ({
  theme,
  palette,
  layout,
  cityA,
  cityB,
  songTitle,
  dateStampEnabled,
  customHeadline,
  children,
}) => {
  const art = palette.frameArt;
  const dateText = dateStampEnabled ? new Date().toISOString().slice(0, 10) : '';
  const routeCode = `${cityA.slice(0, 3).toUpperCase()} ✈ ${(cityB || 'DUET').slice(0, 3).toUpperCase()}`;

  const outerStyle: React.CSSProperties = {
    backgroundColor: palette.stripBg,
    borderColor: palette.stripBorder,
    color: palette.stripInk,
  };

  if (art === 'denim-instant') {
    outerStyle.backgroundImage =
      'repeating-linear-gradient(135deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 2px, transparent 2px, transparent 8px)';
  } else if (art === 'vintage-newsprint') {
    outerStyle.backgroundImage =
      'linear-gradient(to bottom, rgba(75,62,46,0.06) 1px, transparent 1px)';
    outerStyle.backgroundSize = '100% 18px';
  } else if (art === 'rock-scrapbook') {
    outerStyle.backgroundImage =
      'radial-gradient(rgba(225,29,72,0.22) 1.5px, transparent 1.5px)';
    outerStyle.backgroundSize = '12px 12px';
  }

  const maxWidthClass = layout === '2x4' ? 'max-w-[368px]' : 'max-w-[238px]';
  const showSideSprockets = art === 'hollywood-reel' || (theme.showSprockets && (art === 'alabaster' || art === 'noir'));

  return (
    <div
      data-testid="booth-strip-frame"
      data-frame-art={art}
      className={`strip-card relative w-full overflow-hidden rounded-md border shadow-2xl ${maxWidthClass} ${
        theme.supportsDither ? 'thermal-edge-bottom' : ''
      }`}
      style={outerStyle}
    >
      {/* Top Checkerboard Strip (street-zine / retro-70s) */}
      {(art === 'street-zine' || art === 'retro-70s') && (
        <div
          className="h-3 w-full"
          style={{
            backgroundImage:
              art === 'retro-70s'
                ? `repeating-conic-gradient(${palette.stripBorder} 0% 25%, ${palette.accentColor} 0% 50%)`
                : 'repeating-conic-gradient(#111111 0% 25%, #FFFFFF 0% 50%)',
            backgroundSize: '12px 12px',
          }}
        />
      )}

      {/* Boarding Pass Left Spine */}
      {art === 'boarding-pass' && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-2"
          style={{ backgroundColor: palette.accentColor }}
        />
      )}

      {/* Boarding Pass Red Airline Header */}
      {art === 'boarding-pass' && (
        <div
          className="flex items-center justify-between px-4 py-1.5 font-mono-code text-[10px] font-bold tracking-wider text-white"
          style={{ backgroundColor: palette.accentColor }}
        >
          <span>{customHeadline || `AIR 350 · BOARDING PASS`}</span>
          <span>{routeCode}</span>
        </div>
      )}

      {/* Side 35mm Reel Sprocket Holes */}
      {showSideSprockets && (
        <>
          <div
            className="pointer-events-none absolute inset-y-0 left-0 flex w-3.5 flex-col justify-around py-4"
            style={{ backgroundColor: art === 'hollywood-reel' ? '#5B080D' : 'transparent' }}
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <span
                key={`sl-${i}`}
                className="mx-auto block h-2.5 w-2 rounded-[1px]"
                style={{ backgroundColor: art === 'hollywood-reel' ? '#FAF3E6' : '#0B0A09' }}
              />
            ))}
          </div>
          <div
            className="pointer-events-none absolute inset-y-0 right-0 flex w-3.5 flex-col justify-around py-4"
            style={{ backgroundColor: art === 'hollywood-reel' ? '#5B080D' : 'transparent' }}
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <span
                key={`sr-${i}`}
                className="mx-auto block h-2.5 w-2 rounded-[1px]"
                style={{ backgroundColor: art === 'hollywood-reel' ? '#FAF3E6' : '#0B0A09' }}
              />
            ))}
          </div>
        </>
      )}

      {/* Retro 70s Side Checkers */}
      {art === 'retro-70s' && (
        <>
          <div
            className="pointer-events-none absolute inset-y-3 left-0 w-3"
            style={{
              backgroundImage: `repeating-conic-gradient(${palette.stripBorder} 0% 25%, ${palette.accentColor} 0% 50%)`,
              backgroundSize: '10px 10px',
            }}
          />
          <div
            className="pointer-events-none absolute inset-y-3 right-0 w-3"
            style={{
              backgroundImage: `repeating-conic-gradient(${palette.accentColor} 0% 25%, ${palette.stripBorder} 0% 50%)`,
              backgroundSize: '10px 10px',
            }}
          />
        </>
      )}

      {/* Velvet Scalloped Theater Ticket Double Border + Edge Notches */}
      {art === 'theater-ticket' && (
        <>
          <div
            className="pointer-events-none absolute inset-y-2 -left-1.5 w-3"
            style={{
              backgroundImage: 'radial-gradient(circle, var(--st-bg, #F6F7F9) 52%, transparent 56%)',
              backgroundSize: '12px 18px',
            }}
          />
          <div
            className="pointer-events-none absolute inset-y-2 -right-1.5 w-3"
            style={{
              backgroundImage: 'radial-gradient(circle, var(--st-bg, #F6F7F9) 52%, transparent 56%)',
              backgroundSize: '12px 18px',
            }}
          />
          <div
            className="pointer-events-none absolute inset-2.5 rounded border-2"
            style={{ borderColor: palette.stripBorder, opacity: 0.72 }}
          />
        </>
      )}

      {/* Denim Golden Jeans Topstitch Border */}
      {art === 'denim-instant' && (
        <div
          className="pointer-events-none absolute inset-1.5 rounded border-2 border-dashed"
          style={{ borderColor: palette.accentColor, opacity: 0.85 }}
        />
      )}

      {/* Cyber Chrome HUD Corner Brackets */}
      {art === 'cyber-chrome' && (
        <>
          <span
            className="pointer-events-none absolute left-1.5 top-1.5 h-3.5 w-3.5 border-l-2 border-t-2"
            style={{ borderColor: palette.accentColor }}
          />
          <span
            className="pointer-events-none absolute right-1.5 top-1.5 h-3.5 w-3.5 border-r-2 border-t-2"
            style={{ borderColor: palette.accentColor }}
          />
          <span
            className="pointer-events-none absolute bottom-1.5 left-1.5 h-3.5 w-3.5 border-b-2 border-l-2"
            style={{ borderColor: palette.accentColor }}
          />
          <span
            className="pointer-events-none absolute bottom-1.5 right-1.5 h-3.5 w-3.5 border-b-2 border-r-2"
            style={{ borderColor: palette.accentColor }}
          />
        </>
      )}

      {/* Inner Frame Body */}
      <div className={`relative z-10 ${showSideSprockets || art === 'retro-70s' ? 'px-5' : 'px-3.5'} py-3`}>
        {/* Art-Specific Header Plaques */}
        {art === 'theater-ticket' && (
          <div className="mb-2.5 flex justify-center">
            <span
              className="rounded-full px-3 py-0.5 font-mono-code text-[9px] font-extrabold uppercase tracking-wider"
              style={{ backgroundColor: palette.accentColor, color: palette.stripBg }}
            >
              {customHeadline || '★ THEATER SHOW · ADMIT TWO ★'}
            </span>
          </div>
        )}

        {art === 'street-zine' && (
          <div className="mb-2 flex items-center justify-between gap-1">
            <span
              className="inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 font-mono-code text-[10px] font-black uppercase text-white"
              style={{ backgroundColor: palette.accentColor }}
            >
              {customHeadline || palette.headerBadge || 'PHOTO CLUB'}
              <FourPointStar fill="#A1FFCB" className="h-3 w-3" />
            </span>
            <div className="flex items-center gap-1">
              <LightningIcon fill={palette.secondaryAccent || '#FACC15'} className="h-3.5 w-3.5" />
              <span
                className="rounded-[2px] px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-black"
                style={{ backgroundColor: palette.secondaryAccent || '#FACC15' }}
              >
                {routeCode}
              </span>
            </div>
          </div>
        )}

        {art === 'rock-scrapbook' && (
          <div
            className="mb-2 flex items-center justify-between px-2.5 py-1 text-white"
            style={{ backgroundColor: palette.accentColor }}
          >
            <FivePointStar fill="#FFFFFF" className="h-3 w-3" />
            <span className="font-editorial text-[10px] font-black uppercase tracking-wider">
              {customHeadline || `FROM ${cityA.toUpperCase()} TO ${(cityB || 'STAGE').toUpperCase()}`}
            </span>
            <LightningIcon fill="#FFFFFF" className="h-3.5 w-3.5" />
          </div>
        )}

        {art === 'vintage-newsprint' && (
          <div className="mb-2 border-y py-1 text-center" style={{ borderColor: palette.stripBorder }}>
            <span className="font-serif text-[11px] font-bold uppercase tracking-widest">
              {customHeadline || 'THE MORICUT TIMES'}
            </span>
          </div>
        )}

        {art === 'hollywood-reel' && (
          <div className="mb-2 flex items-center justify-center gap-1.5">
            <FivePointStar fill={palette.accentColor} className="h-3 w-3" />
            <span
              className="font-serif text-[11px] font-extrabold uppercase tracking-widest"
              style={{ color: palette.accentColor }}
            >
              {customHeadline || 'HOLLYWOOD · ADMIT ONE'}
            </span>
            <FivePointStar fill={palette.accentColor} className="h-3 w-3" />
          </div>
        )}

        {art === 'retro-70s' && (
          <div className="mb-2 flex items-center justify-center gap-1.5">
            <span className="font-serif text-[11px] font-black uppercase tracking-wider" style={{ color: palette.stripBorder }}>
              {customHeadline || '✦ 70s GROOVY BOOTH ✦'}
            </span>
          </div>
        )}

        {art === 'denim-instant' && (
          <div className="mb-1.5 flex flex-col items-center">
            <MiniCameraTopper />
            {customHeadline && (
              <span className="mt-0.5 font-mono-code text-[9px] font-bold uppercase tracking-wider">
                {customHeadline}
              </span>
            )}
          </div>
        )}

        {art === 'haru-ribbon' && (
          <div className="mb-2 flex items-center justify-center gap-1.5">
            <FourPointStar fill={palette.accentColor} className="h-3 w-3" />
            <span className="text-[10px] font-bold uppercase tracking-wider">
              {customHeadline || 'MORICUT · FOUR-CUT 🎀'}
            </span>
            <FourPointStar fill={palette.accentColor} className="h-3 w-3" />
          </div>
        )}

        {art === 'y2k-digicam' && (
          <div className="mb-2 flex items-center justify-between font-mono-code text-[9px] font-bold">
            <span className="inline-flex items-center gap-1">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: palette.secondaryAccent || '#FF6A1A' }}
              />
              {customHeadline || 'REC · DSC-2003 F2.8'}
            </span>
            <span style={{ color: palette.stripMuted }}>{routeCode}</span>
          </div>
        )}

        {art === 'purikura-candy' && (
          <div className="mb-2 flex items-center justify-center gap-1.5">
            <FourPointStar fill={palette.accentColor} className="h-3.5 w-3.5" />
            <span className="text-[10px] font-extrabold uppercase tracking-wider">
              {customHeadline || 'PURIKURA ★ DECODAY'}
            </span>
            <FourPointStar fill={palette.secondaryAccent || palette.accentColor} className="h-3.5 w-3.5" />
          </div>
        )}

        {art === 'receipt-58mm' && (
          <div className="mb-2 text-center font-mono-code text-[9px] font-bold">
            <div>{customHeadline || 'MORICUT THERMAL BOOTH #04'}</div>
            <div className="opacity-70">================================</div>
          </div>
        )}

        {(art === 'alabaster' || art === 'noir' || art === 'cyber-chrome' || art === 'boarding-pass') && (
          <div className="mb-2 flex items-center justify-between font-mono-code text-[10px]">
            <span className="font-bold">
              {art === 'boarding-pass' ? `FLIGHT ${routeCode}` : customHeadline || 'MORICUT ★'}
            </span>
            <span style={{ color: palette.stripMuted }}>
              {layout === '2x4' ? `${cityA} × ${cityB}` : cityA}
            </span>
          </div>
        )}

        {/* Polaroid / Photo Grid Area with subtle theme props */}
        <div
          className={`relative ${
            art === 'vintage-newsprint' ? 'rounded bg-white/85 p-1.5 shadow-inner ring-1 ring-black/10' : ''
          }`}
        >
          {children}

          {/* Corner Washi Tape on Street Zine / Rock Scrapbook */}
          {art === 'street-zine' && (
            <>
              <span
                className="pointer-events-none absolute -left-2 -top-2 h-3 w-8 -rotate-45 opacity-85"
                style={{ backgroundColor: '#3B82F6' }}
              />
              <span
                className="pointer-events-none absolute -bottom-2 -right-2 h-3 w-8 -rotate-45 opacity-85"
                style={{ backgroundColor: '#FACC15' }}
              />
            </>
          )}
          {art === 'rock-scrapbook' && (
            <span
              className="pointer-events-none absolute -left-2 -top-1.5 h-3 w-7 -rotate-45 opacity-90"
              style={{ backgroundColor: '#E11D48' }}
            />
          )}

          {/* Subtle Red Pushpins & String Accent on Vintage Newspaper margins */}
          {art === 'vintage-newsprint' && (
            <svg
              viewBox="0 0 100 160"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <polyline
                points="94,14 6,54 94,96 6,138"
                fill="none"
                stroke="#C82626"
                strokeWidth="1.2"
                strokeOpacity="0.82"
              />
              {[
                [94, 14],
                [6, 54],
                [94, 96],
                [6, 138],
              ].map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="2.6" fill="#C82626" stroke="#FCA5A5" strokeWidth="0.6" />
              ))}
            </svg>
          )}

          {/* Denim Enamel 8-Ball Badge */}
          {art === 'denim-instant' && (
            <div
              className="pointer-events-none absolute -bottom-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-neutral-900 text-[9px] font-black text-white shadow"
              aria-hidden="true"
            >
              8
            </div>
          )}
        </div>

        {/* Perforated Tear Line (boarding-pass & receipt-58mm) */}
        {(art === 'boarding-pass' || art === 'receipt-58mm') && (
          <div className="my-2 border-t border-dashed opacity-60" style={{ borderColor: palette.stripMuted }} />
        )}

        {/* Footer Metadata + Boarding Pass Barcode */}
        <div
          className="mt-2 flex items-center justify-between gap-2 font-mono-code text-[10px]"
          style={{ color: palette.stripMuted }}
        >
          <div className="flex flex-col leading-tight">
            <span className="truncate font-semibold" style={{ color: palette.stripInk }}>
              {layout === '2x4' ? `${cityA.toUpperCase()} × ${cityB.toUpperCase()}` : cityA.toUpperCase()}
            </span>
            <span className="truncate text-[9px]">{songTitle}</span>
            {dateText && <span className="text-[9px]">{dateText}</span>}
          </div>

          {art === 'boarding-pass' ? (
            <BarcodeGraphic color={palette.stripInk} />
          ) : art === 'hollywood-reel' ? (
            <FivePointStar fill={palette.accentColor} className="h-4 w-4 shrink-0" />
          ) : art === 'denim-instant' ? (
            <FivePointStar fill="#EF4444" className="h-4 w-4 shrink-0" />
          ) : null}
        </div>
      </div>

      {/* Bottom Checkerboard Strip (street-zine) */}
      {art === 'street-zine' && (
        <div
          className="h-3 w-full"
          style={{
            backgroundImage: 'repeating-conic-gradient(#FFFFFF 0% 25%, #111111 0% 50%)',
            backgroundSize: '12px 12px',
          }}
        />
      )}
    </div>
  );
};
