import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TopBar } from '../../src/studio/components/TopBar';
import { DispenserPrinterModal } from '../../src/studio/components/DispenserPrinterModal';
import { SessionConfigBar } from '../../src/studio/components/SessionConfigBar';
import { PinterestStripFrame } from '../../src/studio/components/PinterestStripFrame';
import { getStrings } from '../../src/shared/i18n';
import { getThemeBySlug } from '../../src/shared/themes';

describe('Studio React UI Components', () => {
  it('switches among all 7 themes and toggles bilingual EN/ID labels in TopBar', () => {
    const onSelectTheme = vi.fn();
    const onSelectMode = vi.fn();
    const onToggleLang = vi.fn();
    const onToggleMute = vi.fn();

    render(
      <TopBar
        lang="en"
        onToggleLang={onToggleLang}
        strings={getStrings('en')}
        activeThemeSlug="other-half"
        onSelectTheme={onSelectTheme}
        mode="async_ldr"
        onSelectMode={onSelectMode}
        muted={false}
        onToggleMute={onToggleMute}
        disabledDuringCapture={false}
      />,
    );

    fireEvent.click(screen.getByTestId('theme-btn-thermal-zine'));
    expect(onSelectTheme).toHaveBeenCalledWith('thermal-zine');

    fireEvent.click(screen.getByText('EN → ID'));
    expect(onToggleLang).toHaveBeenCalledTimes(1);
  });

  it('skips dispenser animation and fires download & close callbacks in DispenserPrinterModal', () => {
    const onDownloadPng = vi.fn();
    const onDownloadWebM = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <DispenserPrinterModal
        lang="en"
        strings={getStrings('en')}
        theme={getThemeBySlug('other-half')}
        stripDataUrl="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
        stripCanvas={null}
        onDownloadPng={onDownloadPng}
        onDownloadWebM={onDownloadWebM}
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByText('Skip animation'));
    fireEvent.click(screen.getByTestId('save-strip-btn'));
    expect(onDownloadPng).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('close-strip-modal-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders PinterestStripFrame with boarding-pass art, route code, and custom headline', () => {
    const theme = getThemeBySlug('other-half');
    const boardingPassPalette = theme.framePalettes.find((p) => p.id === 'boarding-pass')!;

    render(
      <PinterestStripFrame
        theme={theme}
        palette={boardingPassPalette}
        layout="2x4"
        cityA="Jakarta"
        cityB="Tokyo"
        songTitle="Midnight Chimes"
        dateStampEnabled
        customHeadline="AIR 350 · SPECIAL FLIGHT"
      >
        <div data-testid="mock-slots">Slots</div>
      </PinterestStripFrame>,
    );

    const frameEl = screen.getByTestId('booth-strip-frame');
    expect(frameEl.getAttribute('data-frame-art')).toBe('boarding-pass');
    expect(screen.getByText('AIR 350 · SPECIAL FLIGHT')).toBeTruthy();
    expect(screen.getByText('JAK ✈ TOK')).toBeTruthy();
  });

  it('supports laptop & external camera switching, mirror toggle, and quick Pinterest frame jumps in SessionConfigBar', () => {
    const onSelectDeviceId = vi.fn();
    const onToggleMirrorCamera = vi.fn();
    const onQuickSelectFrame = vi.fn();
    const theme = getThemeBySlug('other-half');

    render(
      <SessionConfigBar
        lang="en"
        strings={getStrings('en')}
        theme={theme}
        framePaletteId={theme.framePalettes[0].id}
        onSelectPalette={vi.fn()}
        stripLayout="2x4"
        onSelectLayout={vi.fn()}
        selectedTrackId="midnight-chimes"
        onSelectTrack={vi.fn()}
        customTrackName={null}
        onUploadCustomAudio={vi.fn()}
        onOpenCustomLrcModal={vi.fn()}
        cameraSource="webcam"
        onSelectCameraSource={vi.fn()}
        onUploadPoseImage={vi.fn()}
        cityA="Jakarta"
        cityB="Tokyo"
        onChangeCityA={vi.fn()}
        onChangeCityB={vi.fn()}
        isPartnerBView={false}
        aiMaskEnabled={false}
        onToggleAiMask={vi.fn()}
        aiStatus="idle"
        countdownSec={3}
        onChangeCountdownSec={vi.fn()}
        disabled={false}
        videoDevices={[
          { deviceId: 'builtin-1', label: 'Integrated Laptop HD Camera' },
          { deviceId: 'usb-cam-2', label: 'Logitech C920 External Webcam' },
        ]}
        selectedDeviceId="builtin-1"
        onSelectDeviceId={onSelectDeviceId}
        mirrorCamera
        onToggleMirrorCamera={onToggleMirrorCamera}
        onQuickSelectFrame={onQuickSelectFrame}
      />,
    );

    fireEvent.change(screen.getByTestId('webcam-device-select'), {
      target: { value: 'usb-cam-2' },
    });
    expect(onSelectDeviceId).toHaveBeenCalledWith('usb-cam-2');

    fireEvent.click(screen.getByTestId('mirror-toggle-btn'));
    expect(onToggleMirrorCamera).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('frame-preset-theater-ticket'));
    expect(onQuickSelectFrame).toHaveBeenCalledWith('life4cuts', 'theater-ticket');
  });
});
