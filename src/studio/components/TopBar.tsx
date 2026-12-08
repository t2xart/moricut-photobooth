import React from 'react';
import {
  BoothMode,
  Language,
  ThemeSlug,
} from '../../shared/types';
import { THEMES } from '../../shared/themes';
import { StudioStrings } from '../../shared/i18n';
import { ArrowLeft, Globe, Users, User, Link2, Volume2, VolumeX } from 'lucide-react';

interface TopBarProps {
  lang: Language;
  onToggleLang: () => void;
  strings: StudioStrings;
  activeThemeSlug: ThemeSlug;
  onSelectTheme: (slug: ThemeSlug) => void;
  mode: BoothMode;
  onSelectMode: (mode: BoothMode) => void;
  muted: boolean;
  onToggleMute: () => void;
  disabledDuringCapture: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  lang,
  onToggleLang,
  strings,
  activeThemeSlug,
  onSelectTheme,
  mode,
  onSelectMode,
  muted,
  onToggleMute,
  disabledDuringCapture,
}) => {
  return (
    <header
      className="sticky top-0 z-30 border-b px-4 py-3 backdrop-blur-none"
      style={{
        backgroundColor: 'var(--st-bg)',
        borderColor: 'color-mix(in srgb, var(--st-ink) 14%, transparent)',
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-opacity hover:opacity-80"
            style={{
              borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
              color: 'var(--st-ink)',
            }}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{strings.backHome}</span>
          </a>
          <span className="font-editorial text-lg font-bold tracking-tight">
            {strings.brand} ★
          </span>
        </div>

        {/* Mode Switcher */}
        <div
          className="flex items-center gap-1 rounded-full p-1"
          style={{ backgroundColor: 'var(--st-surface)' }}
          role="group"
          aria-label="Capture mode"
        >
          {(
            [
              { id: 'async_ldr', label: strings.asyncModeLabel, icon: Link2 },
              { id: 'live_ldr', label: strings.liveModeLabel, icon: Users },
              { id: 'solo', label: strings.soloModeLabel, icon: User },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabledDuringCapture}
                onClick={() => onSelectMode(item.id)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--st-accent)' : 'transparent',
                  color: active ? 'var(--st-accent-ink)' : 'var(--st-ink)',
                }}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Language + Audio Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer"
            style={{
              borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
              color: 'var(--st-ink)',
            }}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold cursor-pointer"
            style={{
              borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
              color: 'var(--st-ink)',
            }}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'en' ? 'EN → ID' : 'ID → EN'}</span>
          </button>
        </div>
      </div>

      {/* 7-Theme 2026 Ribbon */}
      <div className="mx-auto mt-3 flex max-w-7xl items-center gap-2 overflow-x-auto pb-1">
        <span
          className="font-mono-code shrink-0 text-[11px] uppercase tracking-wider"
          style={{ color: 'var(--st-muted)' }}
        >
          {strings.themeLabel}:
        </span>
        {THEMES.map((theme) => {
          const active = theme.slug === activeThemeSlug;
          return (
            <button
              key={theme.slug}
              type="button"
              disabled={disabledDuringCapture}
              onClick={() => onSelectTheme(theme.slug)}
              data-testid={`theme-btn-${theme.slug}`}
              className="shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--st-ink)' : 'var(--st-surface)',
                color: active ? 'var(--st-bg)' : 'var(--st-ink)',
                borderColor: active
                  ? 'var(--st-ink)'
                  : 'color-mix(in srgb, var(--st-ink) 16%, transparent)',
              }}
            >
              {lang === 'id' ? theme.nameId : theme.name}
            </button>
          );
        })}
      </div>
    </header>
  );
};
