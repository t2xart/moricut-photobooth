import React, { useRef, useState } from 'react';
import { DoodleStroke, Language, StickerItem } from '../../shared/types';
import { StudioStrings } from '../../shared/i18n';
import { Eraser, PenTool, Sparkles, Trash2, Undo2 } from 'lucide-react';

const STICKER_CATALOG: Array<{ kind: StickerItem['kind']; label: string; glyph: string; color: string }> = [
  { kind: 'star', label: 'Star', glyph: '★', color: '#171614' },
  { kind: 'heart', label: 'Heart', glyph: '♥', color: '#E11D48' },
  { kind: 'sparkle', label: 'Sparkle', glyph: '✦', color: '#F59E0B' },
  { kind: 'bow', label: 'Ribbon', glyph: '🎀', color: '#EC4899' },
  { kind: 'pixel-heart', label: 'Y2K', glyph: '♡', color: '#0057D9' },
  { kind: 'butterfly', label: 'Wing', glyph: '🦋', color: '#0D7480' },
  { kind: 'music-note', label: 'Note', glyph: '♪', color: '#171614' },
  { kind: 'stamp-love', label: 'Love', glyph: '💌', color: '#DC2626' },
];

const PEN_COLORS = ['#FF2E93', '#A1FFCB', '#FFFFFF', '#FFD166', '#171614'];

interface DecoEditorProps {
  lang: Language;
  strings: StudioStrings;
  stickers: StickerItem[];
  onChangeStickers: (items: StickerItem[]) => void;
  doodles: DoodleStroke[];
  onChangeDoodles: (strokes: DoodleStroke[]) => void;
  previewImageUrl: string;
  onPrintNow: () => void;
  onBackToRetake: () => void;
}

export const DecoEditor: React.FC<DecoEditorProps> = ({
  lang,
  strings,
  stickers,
  onChangeStickers,
  doodles,
  onChangeDoodles,
  previewImageUrl,
  onPrintNow,
  onBackToRetake,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [drawEnabled, setDrawEnabled] = useState(false);
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [activeStroke, setActiveStroke] = useState<DoodleStroke | null>(null);
  const [draggingStickerId, setDraggingStickerId] = useState<string | null>(null);

  const getRelativePoint = (clientX: number, clientY: number): { x: number; y: number } => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0.5, y: 0.5 };
    return {
      x: Math.max(0.02, Math.min(0.98, (clientX - rect.left) / rect.width)),
      y: Math.max(0.02, Math.min(0.98, (clientY - rect.top) / rect.height)),
    };
  };

  const handleAddSticker = (item: (typeof STICKER_CATALOG)[number]) => {
    const offset = (stickers.length % 5) * 0.06;
    onChangeStickers([
      ...stickers,
      {
        id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: item.kind,
        label: item.label,
        glyph: item.glyph,
        x: 0.35 + offset,
        y: 0.25 + offset,
        scale: 1.15,
        rotationDeg: (stickers.length % 2 === 0 ? -1 : 1) * 8,
        color: item.color,
      },
    ]);
  };

  const handlePointerDownBoard = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawEnabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getRelativePoint(e.clientX, e.clientY);
    setActiveStroke({
      id: `dr-${Date.now()}`,
      color: penColor,
      width: 0.009,
      glow: true,
      points: [pt],
    });
  };

  const handlePointerMoveBoard = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getRelativePoint(e.clientX, e.clientY);
    if (drawEnabled && activeStroke) {
      setActiveStroke({ ...activeStroke, points: [...activeStroke.points, pt] });
      return;
    }
    if (draggingStickerId) {
      onChangeStickers(
        stickers.map((s) => (s.id === draggingStickerId ? { ...s, x: pt.x, y: pt.y } : s)),
      );
    }
  };

  const handlePointerUpBoard = () => {
    if (activeStroke && activeStroke.points.length >= 2) {
      onChangeDoodles([...doodles, activeStroke]);
    }
    setActiveStroke(null);
    setDraggingStickerId(null);
  };

  const allStrokes = activeStroke ? [...doodles, activeStroke] : doodles;

  return (
    <div className="mx-auto mt-6 grid max-w-6xl grid-cols-1 gap-8 px-4 lg:grid-cols-12">
      <div className="flex flex-col justify-center gap-5 lg:col-span-5">
        <div className="inline-flex items-center gap-2 font-mono-code text-xs uppercase tracking-wider" style={{ color: 'var(--st-muted)' }}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{strings.decoStepTitle}</span>
        </div>
        <h2 className="font-editorial text-3xl font-bold leading-tight">
          {lang === 'id' ? 'Hias strip sebelum dicetak' : 'Decorate your strip before printing'}
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--st-muted)' }}>
          {lang === 'id'
            ? 'Tambahkan stiker atau aktifkan pena neon untuk menggambar langsung di atas strip. Geser stiker untuk memindahkannya.'
            : 'Tap any sticker to drop it on the strip, drag to position it, or toggle the neon pen to draw freehand doodles.'}
        </p>

        {/* Sticker palette */}
        <div className="grid grid-cols-4 gap-2">
          {STICKER_CATALOG.map((st) => (
            <button
              key={st.kind}
              type="button"
              onClick={() => handleAddSticker(st)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-sm font-medium transition-transform hover:-translate-y-0.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--st-surface)',
                borderColor: 'color-mix(in srgb, var(--st-ink) 16%, transparent)',
              }}
            >
              <span className="text-xl" style={{ color: st.color }}>{st.glyph}</span>
              <span className="text-[11px]">{st.label}</span>
            </button>
          ))}
        </div>

        {/* Neon Doodle Controls */}
        <div
          className="flex flex-wrap items-center gap-2 rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--st-surface)',
            borderColor: 'color-mix(in srgb, var(--st-ink) 14%, transparent)',
          }}
        >
          <button
            type="button"
            onClick={() => setDrawEnabled((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: drawEnabled ? 'var(--st-ink)' : 'var(--st-bg)',
              color: drawEnabled ? 'var(--st-bg)' : 'var(--st-ink)',
            }}
          >
            <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{drawEnabled ? (lang === 'id' ? 'Pena Aktif' : 'Pen On') : (lang === 'id' ? 'Pena Neon' : 'Neon Pen')}</span>
          </button>

          {PEN_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Color ${c}`}
              onClick={() => {
                setPenColor(c);
                setDrawEnabled(true);
              }}
              className="h-6 w-6 rounded-full border-2 cursor-pointer"
              style={{
                backgroundColor: c,
                borderColor: penColor === c ? 'var(--st-ink)' : 'transparent',
              }}
            />
          ))}

          <div className="ml-auto flex gap-1.5">
            <button
              type="button"
              aria-label="Undo doodle"
              onClick={() => onChangeDoodles(doodles.slice(0, -1))}
              className="rounded-lg border p-1.5 cursor-pointer"
              style={{ borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)' }}
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Clear decorations"
              onClick={() => {
                onChangeStickers([]);
                onChangeDoodles([]);
              }}
              className="rounded-lg border p-1.5 cursor-pointer"
              style={{ borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)' }}
            >
              <Eraser className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            data-testid="print-strip-btn"
            onClick={onPrintNow}
            className="rounded-full px-7 py-3 text-sm font-bold tracking-wide transition-transform hover:-translate-y-0.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--st-ink)',
              color: 'var(--st-bg)',
            }}
          >
            {strings.printNow}
          </button>
          <button
            type="button"
            onClick={onBackToRetake}
            className="rounded-full border px-6 py-3 text-sm font-semibold cursor-pointer"
            style={{
              borderColor: 'color-mix(in srgb, var(--st-ink) 25%, transparent)',
              color: 'var(--st-ink)',
            }}
          >
            {strings.retake}
          </button>
        </div>
      </div>

      {/* Interactive Strip Deco Surface */}
      <div className="flex items-center justify-center lg:col-span-7">
        <div
          ref={boardRef}
          onPointerDown={handlePointerDownBoard}
          onPointerMove={handlePointerMoveBoard}
          onPointerUp={handlePointerUpBoard}
          className={`relative w-full max-w-sm select-none overflow-hidden rounded-lg border shadow-xl ${
            drawEnabled ? 'cursor-crosshair touch-none' : ''
          }`}
          style={{ borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)' }}
        >
          <img src={previewImageUrl} alt="Captured photobooth strip preview" className="block w-full h-auto pointer-events-none" />

          {/* SVG doodle layer */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {allStrokes.map((st) => {
              const d = st.points
                .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${(p.x * 100).toFixed(2)} ${(p.y * 100).toFixed(2)}`)
                .join(' ');
              return (
                <path
                  key={st.id}
                  d={d}
                  fill="none"
                  stroke={st.color}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}
          </svg>

          {/* Draggable stickers */}
          {stickers.map((st) => (
            <div
              key={st.id}
              onPointerDown={(e) => {
                if (drawEnabled) return;
                e.stopPropagation();
                setDraggingStickerId(st.id);
              }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing"
              style={{
                left: `${st.x * 100}%`,
                top: `${st.y * 100}%`,
                transform: `translate(-50%, -50%) rotate(${st.rotationDeg}deg) scale(${st.scale})`,
                color: st.color,
              }}
            >
              <span className="text-3xl drop-shadow-sm">{st.glyph}</span>
              <button
                type="button"
                aria-label={`Remove ${st.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeStickers(stickers.filter((item) => item.id !== st.id));
                }}
                className="absolute -right-2 -top-2 hidden h-5 w-5 items-center justify-center rounded-full bg-black text-white group-hover:flex cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
