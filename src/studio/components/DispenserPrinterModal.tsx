import React, { useEffect, useState } from 'react';
import { Language, ThemeSpec } from '../../shared/types';
import { StudioStrings } from '../../shared/i18n';
import { Download, Film, X } from 'lucide-react';

interface DispenserPrinterModalProps {
  lang: Language;
  strings: StudioStrings;
  theme: ThemeSpec;
  stripDataUrl: string;
  stripCanvas: HTMLCanvasElement | null;
  onDownloadPng: () => void;
  onDownloadWebM: () => Promise<void>;
  onClose: () => void;
}

export const DispenserPrinterModal: React.FC<DispenserPrinterModalProps> = ({
  lang,
  strings,
  theme,
  stripDataUrl,
  stripCanvas,
  onDownloadPng,
  onDownloadWebM,
  onClose,
}) => {
  const [phase, setPhase] = useState<'printing' | 'review'>(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'review';
    }
    return 'printing';
  });
  const [exportingVideo, setExportingVideo] = useState(false);

  useEffect(() => {
    if (phase !== 'printing') return;
    const timer = window.setTimeout(() => {
      setPhase('review');
    }, 2250);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const printerShellBg =
    theme.printerVariant === 'industrial-matte'
      ? '#1E2226'
      : theme.printerVariant === 'receipt'
        ? '#E7E4DC'
        : theme.printerVariant === 'film-canister'
          ? '#241D17'
          : '#F7F7F5';
  const printerShellBorder =
    theme.printerVariant === 'industrial-matte' || theme.printerVariant === 'film-canister'
      ? '#3D4249'
      : '#D4D2CC';

  const handleVideoClick = async () => {
    if (!stripCanvas || exportingVideo) return;
    setExportingVideo(true);
    try {
      await onDownloadWebM();
    } finally {
      setExportingVideo(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Photobooth strip printer"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--st-bg) 94%, transparent)',
      }}
    >
      {phase === 'printing' ? (
        <div className="flex w-full max-w-md flex-col items-center">
          <p className="font-mono-code mb-4 text-xs uppercase tracking-widest" style={{ color: 'var(--st-muted)' }}>
            {strings.printingLabel}
          </p>

          {/* Tabletop Strip Dispenser Housing (00:15 of viral video) */}
          <div
            className="relative w-full rounded-2xl border p-5 shadow-2xl"
            style={{ backgroundColor: printerShellBg, borderColor: printerShellBorder }}
          >
            <div className="mb-3 flex items-center justify-between">
              <span
                className="font-mono-code text-[11px] font-semibold uppercase"
                style={{
                  color:
                    theme.printerVariant === 'industrial-matte' || theme.printerVariant === 'film-canister'
                      ? '#ECECEC'
                      : '#232323',
                }}
              >
                MORICUT DISPENSER · {theme.eraBadge}
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </div>

            {/* Paper Ejection Slot */}
            <div className="h-3.5 w-full rounded-full bg-neutral-900 shadow-inner" />

            {/* Ejecting Strip Viewport */}
            <div className="relative mx-auto -mt-1.5 w-[72%] overflow-hidden px-1 pb-4 pt-1">
              <img
                src={stripDataUrl}
                alt="Printing photobooth strip"
                className={`dispenser-eject block w-full rounded-sm shadow-xl ${
                  theme.supportsDither ? 'pixelated-canvas' : ''
                }`}
              />
            </div>

            {/* Catch Tray */}
            <div className="mt-1 h-4 w-full rounded-b-xl border-t bg-neutral-800/15" style={{ borderColor: printerShellBorder }} />
          </div>

          <button
            type="button"
            onClick={() => setPhase('review')}
            className="mt-4 font-mono-code text-xs underline cursor-pointer"
            style={{ color: 'var(--st-muted)' }}
          >
            {lang === 'id' ? 'Lewati animasi' : 'Skip animation'}
          </button>
        </div>
      ) : (
        /* Phase 2: Final Completed Strip Modal (00:16 of viral video) */
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center gap-8 md:flex-row">
          <div className="relative max-h-[82vh] overflow-y-auto rounded-lg p-2">
            <img
              src={stripDataUrl}
              alt="Completed photobooth strip"
              data-testid="final-strip-img"
              className={`max-h-[78vh] w-auto rounded-sm shadow-2xl ${
                theme.supportsDither ? 'pixelated-canvas' : ''
              }`}
            />
          </div>

          <div className="flex w-full max-w-xs flex-col gap-3">
            <span className="font-mono-code text-xs uppercase tracking-wider" style={{ color: 'var(--st-muted)' }}>
              {theme.name}
            </span>
            <h3 className="font-editorial text-2xl font-bold">
              {lang === 'id' ? 'Strip foto selesai dicetak' : 'Your photo strip is ready'}
            </h3>

            <button
              type="button"
              data-testid="save-strip-btn"
              onClick={onDownloadPng}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold tracking-wide transition-transform hover:-translate-y-0.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--st-ink)',
                color: 'var(--st-bg)',
              }}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{theme.supportsDither ? strings.saveThermalReceipt : strings.saveThisStrip}</span>
            </button>

            {typeof MediaRecorder !== 'undefined' && (
              <button
                type="button"
                disabled={exportingVideo}
                onClick={handleVideoClick}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border px-6 py-3 text-xs font-bold tracking-wide transition-opacity hover:opacity-80 disabled:opacity-50 cursor-pointer"
                style={{
                  borderColor: 'color-mix(in srgb, var(--st-ink) 28%, transparent)',
                  color: 'var(--st-ink)',
                }}
              >
                <Film className="h-4 w-4" aria-hidden="true" />
                <span>{exportingVideo ? 'Rendering WebM...' : strings.recordRecap}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="close-strip-modal-btn"
              onClick={onClose}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border px-6 py-3 text-sm font-semibold cursor-pointer"
              style={{
                borderColor: 'color-mix(in srgb, var(--st-ink) 24%, transparent)',
                color: 'var(--st-ink)',
              }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>{strings.close}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
