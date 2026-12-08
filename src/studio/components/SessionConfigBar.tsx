import React from 'react';
import {
  BuiltinTrack,
  Language,
  StripLayout,
  ThemeSlug,
  ThemeSpec,
} from '../../shared/types';
import { THEMES } from '../../shared/themes';
import { BUILTIN_TRACKS } from '../../shared/tracks';
import { StudioStrings } from '../../shared/i18n';
import { Camera, FlipHorizontal2, ImagePlus, Music, Sparkles, Upload } from 'lucide-react';

export type CameraSourceMode = 'webcam' | 'demo' | 'upload';

export interface VideoDeviceOption {
  deviceId: string;
  label: string;
}

const DESIGNER_GALLERY_ITEMS = THEMES.flatMap((t) =>
  t.framePalettes
    .filter((p) => p.frameArt !== 'alabaster' && p.frameArt !== 'noir')
    .map((p) => ({ themeSlug: t.slug, themeName: t.name, palette: p })),
);

interface SessionConfigBarProps {
  lang: Language;
  strings: StudioStrings;
  theme: ThemeSpec;
  framePaletteId: string;
  onSelectPalette: (id: string) => void;
  stripLayout: StripLayout;
  onSelectLayout: (layout: StripLayout) => void;
  selectedTrackId: string;
  onSelectTrack: (trackId: string) => void;
  customTrackName: string | null;
  onUploadCustomAudio: (file: File) => void;
  onOpenCustomLrcModal: () => void;
  cameraSource: CameraSourceMode;
  onSelectCameraSource: (mode: CameraSourceMode) => void;
  onUploadPoseImage: (file: File) => void;
  cityA: string;
  cityB: string;
  onChangeCityA: (val: string) => void;
  onChangeCityB: (val: string) => void;
  isPartnerBView: boolean;
  aiMaskEnabled: boolean;
  onToggleAiMask: () => void;
  aiStatus: 'idle' | 'loading' | 'ready' | 'unavailable';
  countdownSec: 1 | 3 | 5;
  onChangeCountdownSec: (sec: 1 | 3 | 5) => void;
  disabled: boolean;
  videoDevices?: VideoDeviceOption[];
  selectedDeviceId?: string;
  onSelectDeviceId?: (deviceId: string) => void;
  mirrorCamera?: boolean;
  onToggleMirrorCamera?: () => void;
  customFrameHeadline?: string;
  onChangeCustomFrameHeadline?: (val: string) => void;
  onQuickSelectFrame?: (slug: ThemeSlug, paletteId: string) => void;
}

export const SessionConfigBar: React.FC<SessionConfigBarProps> = ({
  lang,
  strings,
  theme,
  framePaletteId,
  onSelectPalette,
  stripLayout,
  onSelectLayout,
  selectedTrackId,
  onSelectTrack,
  customTrackName,
  onUploadCustomAudio,
  onOpenCustomLrcModal,
  cameraSource,
  onSelectCameraSource,
  onUploadPoseImage,
  cityA,
  cityB,
  onChangeCityA,
  onChangeCityB,
  isPartnerBView,
  aiMaskEnabled,
  onToggleAiMask,
  aiStatus,
  countdownSec,
  onChangeCountdownSec,
  disabled,
  videoDevices = [],
  selectedDeviceId = '',
  onSelectDeviceId,
  mirrorCamera = true,
  onToggleMirrorCamera,
  customFrameHeadline = '',
  onChangeCustomFrameHeadline,
  onQuickSelectFrame,
}) => {
  return (
    <section
      aria-label="Booth settings"
      className="mx-auto mt-4 max-w-7xl rounded-2xl border px-4 py-3"
      style={{
        backgroundColor: 'var(--st-surface)',
        borderColor: 'color-mix(in srgb, var(--st-ink) 14%, transparent)',
      }}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        {/* Strip Frame Palette & Layout */}
        <div className="flex flex-col gap-1.5">
          <span className="font-mono-code text-[11px] uppercase" style={{ color: 'var(--st-muted)' }}>
            {lang === 'id' ? 'Bingkai & Format' : 'Frame & Strip Format'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {theme.framePalettes.map((pal) => {
              const active = pal.id === framePaletteId;
              return (
                <button
                  key={pal.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectPalette(pal.id)}
                  title={pal.label}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer disabled:opacity-50"
                  style={{
                    borderColor: active ? 'var(--st-ink)' : 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
                    backgroundColor: active ? 'var(--st-bg)' : 'transparent',
                  }}
                >
                  <span
                    className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border"
                    style={{ backgroundColor: pal.stripBg, borderColor: pal.stripBorder }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: pal.accentColor }} />
                  </span>
                  <span>{pal.label}</span>
                </button>
              );
            })}
            {!isPartnerBView && (
              <div className="ml-auto flex gap-1">
                {(['2x4', '1x4'] as const).map((ly) => (
                  <button
                    key={ly}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectLayout(ly)}
                    className="rounded-md border px-2 py-0.5 font-mono-code text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    style={{
                      backgroundColor: stripLayout === ly ? 'var(--st-ink)' : 'transparent',
                      color: stripLayout === ly ? 'var(--st-bg)' : 'var(--st-ink)',
                      borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
                    }}
                  >
                    {ly}
                  </button>
                ))}
              </div>
            )}
          </div>
          {onChangeCustomFrameHeadline && !isPartnerBView && (
            <input
              type="text"
              aria-label={strings.frameTemplateLabel}
              value={customFrameHeadline}
              maxLength={36}
              disabled={disabled}
              onChange={(e) => onChangeCustomFrameHeadline(e.target.value)}
              placeholder={lang === 'id' ? 'Judul custom strip (opsional)' : 'Custom frame title (optional)'}
              className="w-full rounded-lg border px-2.5 py-1 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--st-bg)',
                color: 'var(--st-ink)',
                borderColor: 'color-mix(in srgb, var(--st-ink) 18%, transparent)',
              }}
            />
          )}
        </div>

        {/* Soundtrack & Lyrics */}
        <div className="flex flex-col gap-1.5">
          <span className="font-mono-code text-[11px] uppercase" style={{ color: 'var(--st-muted)' }}>
            {strings.songLabel}
          </span>
          <div className="flex items-center gap-1.5">
            <Music className="h-4 w-4 shrink-0" aria-hidden="true" />
            <select
              aria-label={strings.songLabel}
              disabled={disabled || isPartnerBView}
              value={selectedTrackId}
              onChange={(e) => onSelectTrack(e.target.value)}
              className="w-full rounded-lg border px-2 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--st-bg)',
                color: 'var(--st-ink)',
                borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
              }}
            >
              {BUILTIN_TRACKS.map((t: BuiltinTrack) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.bpm} BPM)
                </option>
              ))}
              {customTrackName && <option value="custom">{customTrackName}</option>}
            </select>
            <label
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold"
              title="Upload MP3/WAV"
              style={{
                borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
                backgroundColor: 'var(--st-bg)',
              }}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>MP3</span>
              <input
                type="file"
                accept="audio/*"
                className="sr-only"
                disabled={disabled}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadCustomAudio(file);
                }}
              />
            </label>
            <button
              type="button"
              disabled={disabled}
              onClick={onOpenCustomLrcModal}
              className="shrink-0 rounded-lg border px-2 py-1.5 text-xs font-semibold cursor-pointer"
              style={{
                borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
                backgroundColor: 'var(--st-bg)',
              }}
            >
              LRC
            </button>
          </div>
        </div>

        {/* Camera Source & AI Studio Mask */}
        <div className="flex flex-col gap-1.5">
          <span className="font-mono-code text-[11px] uppercase" style={{ color: 'var(--st-muted)' }}>
            {lang === 'id' ? 'Sumber Kamera & AI' : 'Camera Source & AI'}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelectCameraSource('webcam')}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: cameraSource === 'webcam' ? 'var(--st-ink)' : 'var(--st-bg)',
                color: cameraSource === 'webcam' ? 'var(--st-bg)' : 'var(--st-ink)',
                borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
              }}
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{strings.liveCameraLabel}</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              data-testid="camera-demo-btn"
              onClick={() => onSelectCameraSource('demo')}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: cameraSource === 'demo' ? 'var(--st-ink)' : 'var(--st-bg)',
                color: cameraSource === 'demo' ? 'var(--st-bg)' : 'var(--st-ink)',
                borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
              }}
            >
              <span>{strings.demoCameraLabel}</span>
            </button>
            <label
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: cameraSource === 'upload' ? 'var(--st-ink)' : 'var(--st-bg)',
                color: cameraSource === 'upload' ? 'var(--st-bg)' : 'var(--st-ink)',
                borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
              }}
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{strings.uploadPhotoLabel}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={disabled}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadPoseImage(file);
                }}
              />
            </label>
            <button
              type="button"
              disabled={disabled}
              onClick={onToggleAiMask}
              title={aiStatus === 'unavailable' ? 'AI model offline fallback' : strings.aiBackgroundLabel}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: aiMaskEnabled ? 'var(--st-accent)' : 'var(--st-bg)',
                color: aiMaskEnabled ? 'var(--st-accent-ink)' : 'var(--st-ink)',
                borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
              }}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI BG</span>
            </button>
          </div>
          {(onSelectDeviceId || onToggleMirrorCamera) && (
            <div className="flex items-center gap-1.5">
              {onSelectDeviceId && (
                <select
                  data-testid="webcam-device-select"
                  aria-label={strings.cameraDeviceLabel}
                  disabled={disabled}
                  value={selectedDeviceId}
                  onChange={(e) => {
                    onSelectDeviceId(e.target.value);
                    if (cameraSource !== 'webcam') onSelectCameraSource('webcam');
                  }}
                  className="min-w-0 flex-1 rounded-lg border px-2 py-1 text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--st-bg)',
                    color: 'var(--st-ink)',
                    borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
                  }}
                >
                  <option value="">
                    {lang === 'id' ? 'Kamera Auto (Laptop / USB)' : 'Auto Camera (Laptop / External USB)'}
                  </option>
                  {videoDevices.map((dev, idx) => (
                    <option key={dev.deviceId || `cam-${idx}`} value={dev.deviceId}>
                      {dev.label || `${lang === 'id' ? 'Kamera' : 'Camera'} #${idx + 1}`}
                    </option>
                  ))}
                </select>
              )}
              {onToggleMirrorCamera && (
                <button
                  type="button"
                  data-testid="mirror-toggle-btn"
                  disabled={disabled}
                  onClick={onToggleMirrorCamera}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: mirrorCamera ? 'var(--st-ink)' : 'var(--st-bg)',
                    color: mirrorCamera ? 'var(--st-bg)' : 'var(--st-ink)',
                    borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
                  }}
                >
                  <FlipHorizontal2 className="h-3 w-3" aria-hidden="true" />
                  <span>{strings.mirrorLabel}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* City Labels & Timer */}
        <div className="flex flex-col gap-1.5">
          <span className="font-mono-code text-[11px] uppercase" style={{ color: 'var(--st-muted)' }}>
            {lang === 'id' ? 'Kota & Timer' : 'Cities & Countdown'}
          </span>
          <div className="flex items-center gap-1.5">
            {!isPartnerBView ? (
              <input
                type="text"
                aria-label={strings.cityALabel}
                value={cityA}
                maxLength={24}
                disabled={disabled}
                onChange={(e) => onChangeCityA(e.target.value)}
                placeholder="City A"
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--st-bg)',
                  color: 'var(--st-ink)',
                  borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
                }}
              />
            ) : (
              <input
                type="text"
                aria-label={strings.cityBLabel}
                value={cityB}
                maxLength={24}
                disabled={disabled}
                onChange={(e) => onChangeCityB(e.target.value)}
                placeholder="City B"
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--st-bg)',
                  color: 'var(--st-ink)',
                  borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
                }}
              />
            )}
            <button
              type="button"
              data-testid="countdown-toggle-btn"
              disabled={disabled}
              onClick={() => onChangeCountdownSec(countdownSec === 3 ? 5 : countdownSec === 5 ? 1 : 3)}
              className="shrink-0 rounded-lg border px-2.5 py-1.5 font-mono-code text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--st-bg)',
                color: 'var(--st-ink)',
                borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
              }}
            >
              {countdownSec}s
            </button>
          </div>
        </div>
      </div>

      {onQuickSelectFrame && !isPartnerBView && (
        <div
          className="mt-3 border-t pt-2.5"
          style={{ borderColor: 'color-mix(in srgb, var(--st-ink) 10%, transparent)' }}
        >
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono-code text-[10px] uppercase tracking-wider" style={{ color: 'var(--st-muted)' }}>
              {strings.allFramesLabel} ({DESIGNER_GALLERY_ITEMS.length})
            </span>
          </div>
          <div
            data-testid="designer-frame-gallery"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {DESIGNER_GALLERY_ITEMS.map(({ themeSlug, palette }) => {
              const isSelected = theme.slug === themeSlug && framePaletteId === palette.id;
              return (
                <button
                  key={`${themeSlug}-${palette.id}`}
                  type="button"
                  disabled={disabled}
                  data-testid={`frame-preset-${palette.id}`}
                  onClick={() => onQuickSelectFrame(themeSlug, palette.id)}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs font-semibold transition-transform hover:-translate-y-0.5 cursor-pointer disabled:opacity-50"
                  style={{
                    borderColor: isSelected ? 'var(--st-ink)' : 'color-mix(in srgb, var(--st-ink) 18%, transparent)',
                    backgroundColor: isSelected ? 'var(--st-ink)' : 'var(--st-bg)',
                    color: isSelected ? 'var(--st-bg)' : 'var(--st-ink)',
                  }}
                >
                  <span
                    className="relative flex h-6 w-5 shrink-0 flex-col justify-between overflow-hidden rounded-[3px] border p-0.5"
                    style={{ backgroundColor: palette.stripBg, borderColor: palette.stripBorder }}
                  >
                    <span className="h-1 w-full rounded-[1px]" style={{ backgroundColor: palette.accentColor }} />
                    <span className="h-1 w-full rounded-[1px]" style={{ backgroundColor: palette.slotBg }} />
                    <span className="h-1 w-full rounded-[1px]" style={{ backgroundColor: palette.slotBg }} />
                  </span>
                  <span className="flex flex-col leading-tight">
                    <span>{palette.label}</span>
                    <span className="font-mono-code text-[9px] opacity-70">{palette.frameArt}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
