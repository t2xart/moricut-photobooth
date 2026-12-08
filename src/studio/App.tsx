import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  BoothMode,
  CapturedFrame,
  DoodleStroke,
  Language,
  StickerItem,
  StripLayout,
  ThemeSlug,
} from '../shared/types';
import { getThemeBySlug } from '../shared/themes';
import { BUILTIN_TRACKS, getTrackById } from '../shared/tracks';
import { parseLrc } from '../shared/lrc';
import { getStrings } from '../shared/i18n';
import { WebAudioLrcEngine } from './audio/webAudioLrc';
import { drawDemoPortraitFrame, PhotoboothVideoRenderer } from './media/webglFilter';
import { composeStripCanvas } from './media/stripCompositor';
import { exportStripRecapWebM } from './media/recorder';
import { SelfieSegmentationEngine } from './media/segmentation';
import { TopBar } from './components/TopBar';
import { CameraSourceMode, SessionConfigBar, VideoDeviceOption } from './components/SessionConfigBar';
import { PinterestStripFrame } from './components/PinterestStripFrame';
import { DecoEditor } from './components/DecoEditor';
import { DispenserPrinterModal } from './components/DispenserPrinterModal';
import { Check, Copy, Link2, Radio, RotateCcw, Sparkles, Star } from 'lucide-react';

type StudioPhase =
  | 'idle'
  | 'capturing'
  | 'half_ready'
  | 'waiting_b'
  | 'deco'
  | 'completed';

export const BoothApp: React.FC = () => {
  const initialParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const initialShareCode = initialParams.get('b');
  const initialRoomParam = initialParams.get('room');
  const initialThemeParam = initialParams.get('theme') as ThemeSlug | null;
  const initialModeParam = initialParams.get('mode') as BoothMode | null;

  const [lang, setLang] = useState<Language>('en');
  const strings = useMemo(() => getStrings(lang), [lang]);

  const [themeSlug, setThemeSlug] = useState<ThemeSlug>(
    initialThemeParam ? getThemeBySlug(initialThemeParam).slug : 'other-half',
  );
  const theme = useMemo(() => getThemeBySlug(themeSlug), [themeSlug]);
  const [framePaletteId, setFramePaletteId] = useState<string>(theme.framePalettes[0].id);
  const framePalette = useMemo(
    () => theme.framePalettes.find((p) => p.id === framePaletteId) ?? theme.framePalettes[0],
    [theme, framePaletteId],
  );

  const [mode, setMode] = useState<BoothMode>(
    initialShareCode
      ? 'async_ldr'
      : initialRoomParam
        ? 'live_ldr'
        : initialModeParam && ['async_ldr', 'live_ldr', 'solo'].includes(initialModeParam)
          ? initialModeParam
          : 'async_ldr',
  );
  const [stripLayout, setStripLayout] = useState<StripLayout>(theme.defaultLayout);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(BUILTIN_TRACKS[0].id);
  const [customTrackName, setCustomTrackName] = useState<string | null>(null);
  const [customLrcText, setCustomLrcText] = useState<string>(BUILTIN_TRACKS[0].lrc);
  const [showLrcModal, setShowLrcModal] = useState(false);

  const [cityA, setCityA] = useState('Jakarta');
  const [cityB, setCityB] = useState('Tokyo');
  const [countdownSec, setCountdownSec] = useState<1 | 3 | 5>(3);
  const [dateStampEnabled, setDateStampEnabled] = useState(true);
  const [muted, setMuted] = useState(false);

  const [cameraSource, setCameraSource] = useState<CameraSourceMode>('webcam');
  const [cameraBanner, setCameraBanner] = useState<string | null>(null);
  const [videoDevices, setVideoDevices] = useState<VideoDeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [mirrorCamera, setMirrorCamera] = useState<boolean>(true);
  const [cameraRetryNonce, setCameraRetryNonce] = useState<number>(0);
  const [customFrameHeadline, setCustomFrameHeadline] = useState<string>('');
  const [uploadedImageEl, setUploadedImageEl] = useState<HTMLImageElement | null>(null);
  const [aiMaskEnabled, setAiMaskEnabled] = useState(false);
  const [aiStatus, setAiStatus] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>('idle');

  const [phase, setPhase] = useState<StudioPhase>(initialShareCode ? 'waiting_b' : 'idle');
  const [activeSide, setActiveSide] = useState<'A' | 'B'>(initialShareCode ? 'B' : 'A');
  const [activePoseIdx, setActivePoseIdx] = useState<number>(0);
  const [countdownDigit, setCountdownDigit] = useState<number | null>(null);
  const [flashBurst, setFlashBurst] = useState(false);

  const [framesA, setFramesA] = useState<CapturedFrame[]>([]);
  const [framesB, setFramesB] = useState<CapturedFrame[]>([]);
  const [shareCode, setShareCode] = useState<string | null>(initialShareCode);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [isSavingSession, setIsSavingSession] = useState(false);

  // Lyrics UI state
  const [activeLyric, setActiveLyric] = useState<string>('');
  const [nextLyric, setNextLyric] = useState<string>('');

  // Deco & Print state
  const [stickers, setStickers] = useState<StickerItem[]>([]);
  const [doodles, setDoodles] = useState<DoodleStroke[]>([]);
  const [decoPreviewUrl, setDecoPreviewUrl] = useState<string>('');
  const [printedCanvas, setPrintedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [printedDataUrl, setPrintedDataUrl] = useState<string | null>(null);
  const [showPrinterModal, setShowPrinterModal] = useState(false);

  // Live Socket.IO room state
  const [roomCode, setRoomCode] = useState<string>(initialRoomParam || 'DUO-2026');
  const [roomConnected, setRoomConnected] = useState(false);
  const [roomMembers, setRoomMembers] = useState<Array<{ socketId: string; city: string; role: string }>>([]);

  // Refs for stable access inside async loops & animation frames
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const demoBufferRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<PhotoboothVideoRenderer | null>(null);
  const segEngineRef = useRef<SelfieSegmentationEngine | null>(null);
  const audioRef = useRef<WebAudioLrcEngine | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const flashIntensityRef = useRef(0);
  const captureCancelRef = useRef(false);
  const framesARef = useRef<CapturedFrame[]>([]);
  const framesBRef = useRef<CapturedFrame[]>([]);

  useEffect(() => {
    framesARef.current = framesA;
  }, [framesA]);
  useEffect(() => {
    framesBRef.current = framesB;
  }, [framesB]);

  const activeTrack = useMemo(() => getTrackById(selectedTrackId), [selectedTrackId]);

  const activeCues = useMemo(() => {
    const raw = selectedTrackId === 'custom' ? customLrcText : activeTrack.lrc;
    return parseLrc(raw);
  }, [selectedTrackId, customLrcText, activeTrack]);

  // Keep palette and layout aligned when user picks a new theme (outside Partner B lock)
  const handleSelectTheme = (slug: ThemeSlug) => {
    const next = getThemeBySlug(slug);
    setThemeSlug(next.slug);
    setFramePaletteId(next.framePalettes[0].id);
    if (phase !== 'waiting_b') {
      setStripLayout(next.defaultLayout);
    }
  };

  // Load shared Partner A session when ?b=<code> is present
  useEffect(() => {
    if (!initialShareCode) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/sessions/${encodeURIComponent(initialShareCode)}`);
        if (!res.ok) {
          throw new Error('Share link not found or expired after 72 hours.');
        }
        const payload = (await res.json()) as {
          session: {
            shareCode: string;
            themeSlug: ThemeSlug;
            framePaletteId: string;
            trackId: string;
            mode: BoothMode;
            stripLayout: StripLayout;
            status: 'half_ready' | 'completed';
            cityA: string;
            cityB: string | null;
            framesA: CapturedFrame[];
            framesB: CapturedFrame[];
            stickers: StickerItem[];
          };
        };
        if (cancelled) return;
        const s = payload.session;
        setShareCode(s.shareCode);
        setThemeSlug(s.themeSlug);
        setFramePaletteId(s.framePaletteId);
        setSelectedTrackId(s.trackId);
        setStripLayout(s.stripLayout);
        setCityA(s.cityA);
        if (s.cityB) setCityB(s.cityB);
        setFramesA(s.framesA);
        setFramesB(s.framesB);
        setStickers(s.stickers ?? []);

        if (s.status === 'completed') {
          setPhase('completed');
        } else {
          setActiveSide('B');
          setPhase('waiting_b');
        }
      } catch (err) {
        if (!cancelled) {
          setSessionError(err instanceof Error ? err.message : 'Could not load shared booth.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialShareCode]);

  // Initialize Web Audio LRC Engine
  useEffect(() => {
    const engine = new WebAudioLrcEngine({
      onTick: (_time, lyric) => {
        setActiveLyric(lyric.currentLine?.text ?? '');
        setNextLyric(lyric.nextLine?.text ?? '');
      },
    });
    audioRef.current = engine;
    const firstCue = activeCues[0]?.text ?? '';
    setActiveLyric(firstCue);
    setNextLyric(activeCues[1]?.text ?? '');

    return () => {
      engine.destroy();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    setActiveLyric(activeCues[0]?.text ?? '');
    setNextLyric(activeCues[1]?.text ?? '');
  }, [activeCues]);

  const handleQuickSelectFrame = (slug: ThemeSlug, paletteId: string) => {
    const next = getThemeBySlug(slug);
    setThemeSlug(next.slug);
    setFramePaletteId(paletteId);
    if (phase !== 'waiting_b') {
      setStripLayout(next.defaultLayout);
    }
  };

  // Enumerate laptop & external USB cameras whenever devices change
  const refreshVideoDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const cams = all
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera #${idx + 1}`,
        }));
      setVideoDevices(cams);
    } catch {
      // Ignore enumeration rejection when hardware access is unavailable
    }
  }, []);

  useEffect(() => {
    void refreshVideoDevices();
    const md = navigator.mediaDevices;
    if (!md?.addEventListener) return () => {};
    md.addEventListener('devicechange', refreshVideoDevices);
    return () => {
      md.removeEventListener('devicechange', refreshVideoDevices);
    };
  }, [refreshVideoDevices]);

  // Camera initialization with laptop & external USB webcam support + automatic Demo Portrait fallback
  useEffect(() => {
    let active = true;

    const stopMedia = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };

    if (cameraSource !== 'webcam') {
      stopMedia();
      return () => {};
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraBanner(
        lang === 'id'
          ? 'Kamera browser tidak tersedia; beralih otomatis ke Potret Demo Studio.'
          : 'Browser camera unavailable; switched automatically to Studio Demo Portrait.',
      );
      setCameraSource('demo');
      return () => {};
    }

    (async () => {
      try {
        const primaryConstraints: MediaTrackConstraints = selectedDeviceId
          ? { deviceId: { exact: selectedDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 } };

        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: primaryConstraints, audio: false });
        } catch (primaryErr) {
          const errName = primaryErr instanceof DOMException ? primaryErr.name : '';
          if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
            throw primaryErr;
          }
          // Fallback without resolution/device constraints for external USB capture cards or virtual cameras
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const activeSettings = stream.getVideoTracks()[0]?.getSettings();
        if (activeSettings?.deviceId && !selectedDeviceId) {
          setSelectedDeviceId(activeSettings.deviceId);
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraBanner(null);
        void refreshVideoDevices();
      } catch (err) {
        if (!active) return;
        const errName = err instanceof DOMException ? err.name : '';
        const isBusy = errName === 'NotReadableError' || errName === 'TrackStartError';
        const isDenied = errName === 'NotAllowedError' || errName === 'PermissionDeniedError';
        if (lang === 'id') {
          setCameraBanner(
            isBusy
              ? 'Kamera sedang dipakai aplikasi lain (Zoom/Meet/OBS); sementara beralih ke Potret Demo Studio.'
              : isDenied
                ? 'Izin kamera diblokir browser — klik ikon gembok/kamera di address bar lalu tekan Aktifkan Kamera.'
                : 'Kamera laptop/eksternal tidak terdeteksi; menggunakan Potret Demo Studio agar semua fitur tetap berjalan.',
          );
        } else {
          setCameraBanner(
            isBusy
              ? 'Camera is busy in another app; temporarily using Studio Demo Portrait.'
              : isDenied
                ? 'Camera permission blocked in browser — allow camera access in the address bar and click Enable Camera.'
                : 'No active webcam detected; using Studio Demo Portrait so all frames remain testable.',
          );
        }
        setCameraSource('demo');
      }
    })();

    return () => {
      active = false;
      stopMedia();
    };
  }, [cameraSource, selectedDeviceId, cameraRetryNonce, lang, refreshVideoDevices]);

  // Toggle optional MediaPipe AI Selfie Segmentation
  const handleToggleAiMask = async () => {
    if (aiMaskEnabled) {
      setAiMaskEnabled(false);
      return;
    }
    if (!segEngineRef.current) {
      segEngineRef.current = new SelfieSegmentationEngine();
    }
    setAiStatus('loading');
    const ready = await segEngineRef.current.init();
    if (ready) {
      setAiStatus('ready');
      setAiMaskEnabled(true);
    } else {
      setAiStatus('unavailable');
      setAiMaskEnabled(false);
      setCameraBanner(
        lang === 'id'
          ? 'Model AI latar membutuhkan koneksi CDN; kamera berjalan normal tanpa masker latar.'
          : 'AI background model unavailable offline; camera continues cleanly without segmentation.',
      );
    }
  };

  useEffect(() => {
    return () => {
      segEngineRef.current?.destroy();
    };
  }, []);

  // WebGL2 Live Rendering Loop onto active viewfinder canvas
  useEffect(() => {
    const canvas = liveCanvasRef.current;
    if (!canvas) return;
    if (!rendererRef.current) {
      rendererRef.current = new PhotoboothVideoRenderer(canvas);
    }

    if (!demoBufferRef.current) {
      const buf = document.createElement('canvas');
      buf.width = 640;
      buf.height = 480;
      demoBufferRef.current = buf;
    }

    let raf = 0;
    const startMs = performance.now();

    const loop = (nowMs: number) => {
      const targetCanvas = liveCanvasRef.current;
      if (targetCanvas && rendererRef.current) {
        // Rebind renderer if canvas element remounted inside another slot
        if ((rendererRef.current as unknown as { canvas?: HTMLCanvasElement }).canvas !== targetCanvas) {
          rendererRef.current.destroy();
          rendererRef.current = new PhotoboothVideoRenderer(targetCanvas);
        }

        const timeSec = (nowMs - startMs) / 1000;
        let source: TexImageSource | null = null;

        if (cameraSource === 'webcam' && videoRef.current && videoRef.current.readyState >= 2) {
          source = videoRef.current;
        } else if (cameraSource === 'upload' && uploadedImageEl) {
          source = uploadedImageEl;
        } else if (demoBufferRef.current) {
          const dCtx = demoBufferRef.current.getContext('2d');
          if (dCtx) {
            drawDemoPortraitFrame(
              dCtx,
              demoBufferRef.current.width,
              demoBufferRef.current.height,
              activePoseIdx,
              activeSide,
              timeSec,
            );
            source = demoBufferRef.current;
          }
        }

        if (source) {
          let maskCanvas: HTMLCanvasElement | null = null;
          if (aiMaskEnabled && segEngineRef.current && source instanceof HTMLCanvasElement) {
            maskCanvas = segEngineRef.current.processFrame(source, nowMs);
          } else if (aiMaskEnabled && segEngineRef.current && source instanceof HTMLVideoElement) {
            maskCanvas = segEngineRef.current.processFrame(source, nowMs);
          }

          flashIntensityRef.current = Math.max(0, flashIntensityRef.current - 0.08);
          rendererRef.current.render(source, {
            shader: theme.shader,
            timeSec,
            flash: flashIntensityRef.current,
            mirror: cameraSource === 'webcam' && mirrorCamera,
            maskCanvas,
          });
        }
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cameraSource, uploadedImageEl, theme.shader, activePoseIdx, activeSide, aiMaskEnabled, phase, mirrorCamera]);

  // Grab snapshot from the live WebGL2 canvas
  const captureCurrentCanvasSnapshot = useCallback((): string => {
    const canvas = liveCanvasRef.current;
    if (!canvas) {
      throw new Error('Viewfinder canvas not mounted');
    }
    const webp = canvas.toDataURL('image/webp', 0.88);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/png');
  }, []);

  // Build final high-DPI strip preview + trigger Dispenser Printer modal
  const generateAndPrintStrip = useCallback(
    async (finalA: CapturedFrame[], finalB: CapturedFrame[]) => {
      const dateText = dateStampEnabled
        ? new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' }).replace(/\//g, " '")
        : undefined;
      const shareFullUrl = shareCode ? `${window.location.origin}/?b=${shareCode}` : window.location.href;
      const trackLabel = customTrackName || activeTrack.title;

      const canvas = await composeStripCanvas({
        theme,
        palette: framePalette,
        layout: stripLayout,
        framesA: finalA,
        framesB: finalB,
        cityA,
        cityB: stripLayout === '2x4' ? cityB : null,
        songTitle: trackLabel,
        dateStampText: dateText,
        shareUrl: shareFullUrl,
        stickers,
        doodles,
        customHeadline: customFrameHeadline.trim() || undefined,
      });

      setPrintedCanvas(canvas);
      setPrintedDataUrl(canvas.toDataURL('image/png'));
      setShowPrinterModal(true);
    },
    [
      activeTrack.title,
      cityA,
      cityB,
      customFrameHeadline,
      customTrackName,
      dateStampEnabled,
      doodles,
      framePalette,
      shareCode,
      stickers,
      stripLayout,
      theme,
    ],
  );

  // Open Purikura Sticker / Doodle preview before printing
  const openDecoStep = useCallback(
    async (finalA: CapturedFrame[], finalB: CapturedFrame[]) => {
      const dateText = dateStampEnabled
        ? new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' }).replace(/\//g, " '")
        : undefined;
      const shareFullUrl = shareCode ? `${window.location.origin}/?b=${shareCode}` : window.location.href;
      const previewCanvas = await composeStripCanvas({
        theme,
        palette: framePalette,
        layout: stripLayout,
        framesA: finalA,
        framesB: finalB,
        cityA,
        cityB: stripLayout === '2x4' ? cityB : null,
        songTitle: customTrackName || activeTrack.title,
        dateStampText: dateText,
        shareUrl: shareFullUrl,
        scaleFactor: 1,
        customHeadline: customFrameHeadline.trim() || undefined,
      });
      setDecoPreviewUrl(previewCanvas.toDataURL('image/png'));
      setPhase('deco');
    },
    [activeTrack.title, cityA, cityB, customFrameHeadline, customTrackName, dateStampEnabled, framePalette, shareCode, stripLayout, theme],
  );

  // Execute the 4-pose choreographed capture sequence
  const runFourPoseSequence = useCallback(
    async (targetSide: 'A' | 'B') => {
      captureCancelRef.current = false;
      setSessionError(null);
      setPhase('capturing');
      setActiveSide(targetSide);

      if (targetSide === 'A') {
        setFramesA([]);
        framesARef.current = [];
        if (stripLayout === '1x4' || mode === 'solo') {
          setFramesB([]);
          framesBRef.current = [];
        }
      } else {
        setFramesB([]);
        framesBRef.current = [];
      }

      audioRef.current?.startTrack(activeTrack);

      const capturedList: CapturedFrame[] = [];
      for (let idx = 0; idx < 4; idx += 1) {
        if (captureCancelRef.current) {
          audioRef.current?.stop();
          return;
        }
        setActivePoseIdx(idx);

        for (let sec: number = countdownSec; sec >= 1; sec -= 1) {
          if (captureCancelRef.current) {
            audioRef.current?.stop();
            return;
          }
          setCountdownDigit(sec);
          audioRef.current?.playCountdownBeep(sec === 1);
          await new Promise((r) => setTimeout(r, 900));
        }

        if (captureCancelRef.current) {
          audioRef.current?.stop();
          return;
        }

        setCountdownDigit(null);
        flashIntensityRef.current = 1.0;
        setFlashBurst(true);
        audioRef.current?.playShutterClick();

        await new Promise((r) => setTimeout(r, 120));
        const dataUrl = captureCurrentCanvasSnapshot();
        const cueText = activeCues[idx]?.text ?? activeLyric;
        const shot: CapturedFrame = {
          index: idx,
          dataUrl,
          lyricCue: cueText,
          capturedAt: new Date().toISOString(),
        };
        capturedList.push(shot);

        if (targetSide === 'A') {
          const next = [...capturedList];
          framesARef.current = next;
          setFramesA(next);
        } else {
          const next = [...capturedList];
          framesBRef.current = next;
          setFramesB(next);
        }

        if (mode === 'live_ldr' && socketRef.current?.connected) {
          socketRef.current.emit('pose-captured', {
            roomCode,
            side: targetSide,
            poseIndex: idx,
            previewDataUrl: dataUrl,
          });
        }

        setTimeout(() => setFlashBurst(false), 320);
        await new Promise((r) => setTimeout(r, 420));
      }

      audioRef.current?.stop();

      // Determine post-capture path
      if (mode === 'async_ldr' && targetSide === 'A' && stripLayout === '2x4') {
        setIsSavingSession(true);
        try {
          const res = await fetch('/api/sessions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              themeSlug,
              framePaletteId: framePalette.id,
              trackId: selectedTrackId,
              mode: 'async_ldr',
              stripLayout,
              cityA,
              frames: capturedList.map((f) => f.dataUrl),
              lyricCues: capturedList.map((f) => f.lyricCue),
            }),
          });
          if (!res.ok) throw new Error('Failed to create share link.');
          const payload = (await res.json()) as { shareCode: string };
          setShareCode(payload.shareCode);
          setPhase('half_ready');
        } catch (err) {
          setSessionError(err instanceof Error ? err.message : 'Unable to save session.');
          setPhase('idle');
        } finally {
          setIsSavingSession(false);
        }
        return;
      }

      if (mode === 'async_ldr' && targetSide === 'B' && shareCode) {
        setIsSavingSession(true);
        try {
          const res = await fetch(`/api/sessions/${encodeURIComponent(shareCode)}/complete`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              cityB,
              frames: capturedList.map((f) => f.dataUrl),
              lyricCues: capturedList.map((f) => f.lyricCue),
              stickers,
            }),
          });
          if (!res.ok) throw new Error('Failed to complete shared strip.');
          if (theme.supportsStickers) {
            await openDecoStep(framesARef.current, capturedList);
          } else {
            setPhase('completed');
            await generateAndPrintStrip(framesARef.current, capturedList);
          }
        } catch (err) {
          setSessionError(err instanceof Error ? err.message : 'Could not complete shared session.');
        } finally {
          setIsSavingSession(false);
        }
        return;
      }

      // Solo or Live Room completion
      if (mode === 'solo' && stripLayout === '2x4' && targetSide === 'A') {
        // In Solo 2x4 mode, gracefully prompt or mirror right side with Partner B pass
        setActiveSide('B');
        setPhase('waiting_b');
        return;
      }

      if (theme.supportsStickers) {
        await openDecoStep(framesARef.current, framesBRef.current);
      } else {
        setPhase('completed');
        await generateAndPrintStrip(framesARef.current, framesBRef.current);
      }
    },
    [
      activeCues,
      activeLyric,
      activeTrack,
      captureCurrentCanvasSnapshot,
      cityA,
      cityB,
      countdownSec,
      framePalette.id,
      generateAndPrintStrip,
      mode,
      openDecoStep,
      roomCode,
      selectedTrackId,
      shareCode,
      stickers,
      stripLayout,
      theme.supportsStickers,
      themeSlug,
    ],
  );

  // Socket.IO Live Two-City Room connection
  useEffect(() => {
    if (mode !== 'live_ldr') {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setRoomConnected(false);
      setRoomMembers([]);
      return;
    }

    const socket = io({
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setRoomConnected(true);
      socket.emit('join-room', {
        roomCode,
        city: activeSide === 'A' ? cityA : cityB,
        role: activeSide === 'A' ? 'host' : 'guest',
      });
    });

    socket.on('disconnect', () => {
      setRoomConnected(false);
    });

    socket.on('room-presence', (data: { members: Array<{ socketId: string; city: string; role: string }> }) => {
      setRoomMembers(data.members);
    });

    socket.on('room-state-updated', (data: { themeSlug?: ThemeSlug; trackId?: string }) => {
      if (data.themeSlug) handleSelectTheme(data.themeSlug);
      if (data.trackId) setSelectedTrackId(data.trackId);
    });

    socket.on('sequence-started', (data: { targetStartAt: number; trackId: string; themeSlug: ThemeSlug }) => {
      const waitMs = Math.max(0, data.targetStartAt - Date.now());
      window.setTimeout(() => {
        void runFourPoseSequence(activeSide);
      }, waitMs);
    });

    socket.on('partner-pose-captured', (data: { side: 'A' | 'B'; poseIndex: number; previewDataUrl: string }) => {
      const shot: CapturedFrame = {
        index: data.poseIndex,
        dataUrl: data.previewDataUrl,
        lyricCue: '',
        capturedAt: new Date().toISOString(),
      };
      if (data.side === 'A') {
        setFramesA((prev) => {
          const next = [...prev];
          next[data.poseIndex] = shot;
          return next;
        });
      } else {
        setFramesB((prev) => {
          const next = [...prev];
          next[data.poseIndex] = shot;
          return next;
        });
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [mode, roomCode]);

  const handleUploadCustomAudio = async (file: File) => {
    try {
      await audioRef.current?.loadCustomAudioFile(file, customLrcText);
      setCustomTrackName(file.name.replace(/\.[^.]+$/, ''));
      setSelectedTrackId('custom');
    } catch {
      setSessionError('Could not decode audio file. Please pick an MP3, WAV, or OGG track.');
    }
  };

  const handleUploadPoseImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setUploadedImageEl(img);
        setCameraSource('upload');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRetake = () => {
    captureCancelRef.current = true;
    audioRef.current?.stop();
    if (activeSide === 'B' && shareCode) {
      setFramesB([]);
      setPhase('waiting_b');
    } else {
      setFramesA([]);
      setFramesB([]);
      setShareCode(null);
      setStickers([]);
      setDoodles([]);
      setPhase('idle');
    }
  };

  const handleCopyShareLink = async () => {
    if (!shareCode) return;
    const url = `${window.location.origin}/?b=${shareCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(true);
    }
  };

  const handleDownloadPng = () => {
    if (!printedDataUrl) return;
    const a = document.createElement('a');
    a.href = printedDataUrl;
    a.download = `moricut-${theme.slug}-${Date.now()}.png`;
    a.click();
  };

  const handleDownloadWebM = async () => {
    if (!printedCanvas) return;
    const blob = await exportStripRecapWebM(printedCanvas);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moricut-${theme.slug}-recap.webm`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const shareUrl = shareCode ? `${window.location.origin}/?b=${shareCode}` : '';

  const themeVars = {
    '--st-bg': theme.uiBg,
    '--st-surface': theme.uiSurface,
    '--st-ink': theme.uiInk,
    '--st-muted': theme.uiMuted,
    '--st-accent': theme.uiAccent,
    '--st-accent-ink': theme.uiAccentInk,
    '--st-display': theme.fontDisplay,
    '--st-mono': theme.fontMono,
    '--strip-bg': framePalette.stripBg,
  } as React.CSSProperties;

  return (
    <div className="studio-shell pb-16" style={themeVars}>
      {/* Hidden hardware video source */}
      <video ref={videoRef} playsInline muted className="hidden" />

      <TopBar
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'id' : 'en'))}
        strings={strings}
        activeThemeSlug={themeSlug}
        onSelectTheme={handleSelectTheme}
        mode={mode}
        onSelectMode={(nextMode) => {
          setMode(nextMode);
          if (nextMode === 'solo' && phase === 'half_ready') setPhase('idle');
        }}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        disabledDuringCapture={phase === 'capturing'}
      />

      <main className="px-4">
        <SessionConfigBar
          lang={lang}
          strings={strings}
          theme={theme}
          framePaletteId={framePalette.id}
          onSelectPalette={setFramePaletteId}
          stripLayout={stripLayout}
          onSelectLayout={setStripLayout}
          selectedTrackId={selectedTrackId}
          onSelectTrack={setSelectedTrackId}
          customTrackName={customTrackName}
          onUploadCustomAudio={handleUploadCustomAudio}
          onOpenCustomLrcModal={() => setShowLrcModal(true)}
          cameraSource={cameraSource}
          onSelectCameraSource={setCameraSource}
          onUploadPoseImage={handleUploadPoseImage}
          cityA={cityA}
          cityB={cityB}
          onChangeCityA={setCityA}
          onChangeCityB={setCityB}
          isPartnerBView={Boolean(initialShareCode)}
          aiMaskEnabled={aiMaskEnabled}
          onToggleAiMask={handleToggleAiMask}
          aiStatus={aiStatus}
          countdownSec={countdownSec}
          onChangeCountdownSec={setCountdownSec}
          disabled={phase === 'capturing'}
          videoDevices={videoDevices}
          selectedDeviceId={selectedDeviceId}
          onSelectDeviceId={setSelectedDeviceId}
          mirrorCamera={mirrorCamera}
          onToggleMirrorCamera={() => setMirrorCamera((m) => !m)}
          customFrameHeadline={customFrameHeadline}
          onChangeCustomFrameHeadline={setCustomFrameHeadline}
          onQuickSelectFrame={handleQuickSelectFrame}
        />

        {/* Optional Status / Privacy / Camera Notice */}
        {(cameraBanner || sessionError) && (
          <div
            role="status"
            className="mx-auto mt-3 flex max-w-7xl flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2 text-xs font-medium"
            style={{
              backgroundColor: 'var(--st-surface)',
              borderColor: sessionError ? '#DC2626' : 'color-mix(in srgb, var(--st-ink) 18%, transparent)',
            }}
          >
            <span>{sessionError ?? cameraBanner}</span>
            <div className="ml-auto flex items-center gap-3">
              {cameraBanner && cameraSource !== 'webcam' && (
                <button
                  type="button"
                  data-testid="retry-camera-btn"
                  onClick={() => {
                    setCameraBanner(null);
                    setCameraSource('webcam');
                    setCameraRetryNonce((n) => n + 1);
                  }}
                  className="rounded-md border px-2.5 py-1 font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--st-ink)',
                    color: 'var(--st-bg)',
                    borderColor: 'var(--st-ink)',
                  }}
                >
                  {strings.retryCameraLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setCameraBanner(null);
                  setSessionError(null);
                }}
                className="underline cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {/* Deco Editor Step */}
        {phase === 'deco' && decoPreviewUrl ? (
          <DecoEditor
            lang={lang}
            strings={strings}
            stickers={stickers}
            onChangeStickers={setStickers}
            doodles={doodles}
            onChangeDoodles={setDoodles}
            previewImageUrl={decoPreviewUrl}
            onPrintNow={async () => {
              setPhase('completed');
              await generateAndPrintStrip(framesA, framesB);
            }}
            onBackToRetake={handleRetake}
          />
        ) : (
          /* Core 3-Column Viral Reference Stage (00:00-00:14) */
          <div className="mx-auto mt-6 grid max-w-7xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* LEFT COLUMN: Title, State Headline, Controls */}
            <div className="flex flex-col items-start gap-5 lg:col-span-4">
              <div className="flex items-center gap-2">
                <Star className="h-6 w-6 fill-current" aria-hidden="true" />
                <span className="font-mono-code text-xs uppercase tracking-widest" style={{ color: 'var(--st-muted)' }}>
                  {theme.eraBadge}
                </span>
              </div>

              {phase === 'half_ready' ? (
                <>
                  <h1 className="font-editorial text-4xl font-extrabold uppercase leading-[0.96] tracking-tight sm:text-5xl">
                    {strings.yourHalfReady}
                  </h1>
                  <p className="max-w-sm text-sm leading-relaxed" style={{ color: 'var(--st-muted)' }}>
                    {strings.yourHalfReadySub}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      data-testid="copy-share-link-btn"
                      onClick={handleCopyShareLink}
                      className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold tracking-wide transition-transform hover:-translate-y-0.5 cursor-pointer"
                      style={{ backgroundColor: 'var(--st-ink)', color: 'var(--st-bg)' }}
                    >
                      {copiedLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                      <span>{copiedLink ? strings.linkCopied : strings.sendTheLink}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRetake}
                      className="inline-flex items-center gap-1.5 rounded-full border px-5 py-3 text-sm font-semibold cursor-pointer"
                      style={{
                        borderColor: 'color-mix(in srgb, var(--st-ink) 28%, transparent)',
                        color: 'var(--st-ink)',
                      }}
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>{strings.retake}</span>
                    </button>
                  </div>
                  {shareCode && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 font-mono-code text-xs">
                        <a
                          href={`/?b=${shareCode}`}
                          data-testid="partner-share-anchor"
                          className="underline break-all"
                        >
                          {shareUrl}
                        </a>
                        <button
                          type="button"
                          aria-label="Copy link"
                          onClick={handleCopyShareLink}
                          className="p-1 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : phase === 'waiting_b' || (activeSide === 'B' && phase === 'capturing') ? (
                <>
                  <h1 className="font-editorial text-4xl font-extrabold uppercase leading-[0.96] tracking-tight sm:text-5xl">
                    {strings.yourHalfWaiting}
                  </h1>
                  <p className="max-w-sm text-sm leading-relaxed" style={{ color: 'var(--st-muted)' }}>
                    {strings.yourHalfWaitingSub}
                  </p>
                  {phase === 'waiting_b' && (
                    <button
                      type="button"
                      data-testid="start-partner-b-btn"
                      onClick={() => void runFourPoseSequence('B')}
                      className="rounded-full px-7 py-3.5 text-sm font-bold tracking-wide transition-transform hover:-translate-y-0.5 cursor-pointer"
                      style={{ backgroundColor: 'var(--st-ink)', color: 'var(--st-bg)' }}
                    >
                      {strings.startSession}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <h1 className="font-editorial whitespace-pre-line text-4xl font-extrabold uppercase leading-[0.96] tracking-tight sm:text-5xl">
                    {strings.posesHeader}
                  </h1>
                  <p className="max-w-sm text-sm leading-relaxed" style={{ color: 'var(--st-muted)' }}>
                    {lang === 'id' ? theme.taglineId : theme.tagline}
                  </p>

                  {mode === 'live_ldr' && (
                    <div
                      className="w-full max-w-sm rounded-xl border p-3 text-xs"
                      style={{
                        backgroundColor: 'var(--st-surface)',
                        borderColor: 'color-mix(in srgb, var(--st-ink) 16%, transparent)',
                      }}
                    >
                      <div className="mb-2 flex items-center justify-between font-mono-code">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Radio className={`h-3.5 w-3.5 ${roomConnected ? 'text-emerald-500' : ''}`} />
                          {strings.liveRoomTitle}
                        </span>
                        <span>{roomMembers.length} online</span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={roomCode}
                          onChange={(e) => setRoomCode(e.target.value)}
                          aria-label={strings.roomCodeLabel}
                          className="w-full rounded-lg border px-2.5 py-1.5 font-mono-code text-xs"
                          style={{
                            backgroundColor: 'var(--st-bg)',
                            borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)',
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            socketRef.current?.emit('start-sequence', {
                              roomCode,
                              trackId: selectedTrackId,
                              themeSlug,
                            });
                          }}
                          className="shrink-0 rounded-lg px-3 py-1.5 font-semibold cursor-pointer"
                          style={{ backgroundColor: 'var(--st-ink)', color: 'var(--st-bg)' }}
                        >
                          {strings.joinLiveRoom}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    {phase === 'completed' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void generateAndPrintStrip(framesA, framesB)}
                          className="rounded-full px-7 py-3.5 text-sm font-bold tracking-wide cursor-pointer"
                          style={{ backgroundColor: 'var(--st-ink)', color: 'var(--st-bg)' }}
                        >
                          {strings.printNow}
                        </button>
                        <button
                          type="button"
                          onClick={handleRetake}
                          className="rounded-full border px-6 py-3.5 text-sm font-semibold cursor-pointer"
                          style={{ borderColor: 'color-mix(in srgb, var(--st-ink) 25%, transparent)' }}
                        >
                          {strings.retake}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        data-testid="start-capture-btn"
                        disabled={phase === 'capturing' || isSavingSession}
                        onClick={() => void runFourPoseSequence(activeSide)}
                        className="rounded-full px-7 py-3.5 text-sm font-bold tracking-wide transition-transform hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer"
                        style={{ backgroundColor: 'var(--st-ink)', color: 'var(--st-bg)' }}
                      >
                        {isSavingSession
                          ? 'Saving...'
                          : phase === 'capturing'
                            ? `${strings.posingBadge} (${activePoseIdx + 1}/4)`
                            : strings.startSession}
                      </button>
                    )}

                    {theme.supportsDateStamp && (
                      <button
                        type="button"
                        onClick={() => setDateStampEnabled((v) => !v)}
                        className="rounded-full border px-4 py-3 text-xs font-semibold cursor-pointer"
                        style={{
                          borderColor: 'color-mix(in srgb, var(--st-ink) 22%, transparent)',
                          backgroundColor: dateStampEnabled ? 'var(--st-surface)' : 'transparent',
                        }}
                      >
                        {strings.dateStampLabel}: {dateStampEnabled ? 'ON' : 'OFF'}
                      </button>
                    )}
                  </div>
                </>
              )}

              <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
                {strings.privacyNote}
              </p>
            </div>

            {/* CENTER COLUMN: Interactive 2x4 or 1x4 Strip inside Pinterest Designer Frame */}
            <div className="flex justify-center lg:col-span-4">
              <PinterestStripFrame
                theme={theme}
                palette={framePalette}
                layout={stripLayout}
                cityA={cityA}
                cityB={cityB}
                songTitle={customTrackName || activeTrack.title}
                dateStampEnabled={dateStampEnabled}
                customHeadline={customFrameHeadline.trim() || undefined}
              >
                <div className={`grid gap-2 ${stripLayout === '2x4' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {[0, 1, 2, 3].map((rowIdx) => {
                    const renderSlot = (side: 'A' | 'B') => {
                      const captured = side === 'A' ? framesA[rowIdx] : framesB[rowIdx];
                      const isLiveCell =
                        side === activeSide &&
                        ((phase === 'capturing' && activePoseIdx === rowIdx) ||
                          ((phase === 'idle' || phase === 'waiting_b') && rowIdx === 0 && !captured));

                      return (
                        <div
                          key={`${side}-${rowIdx}`}
                          data-testid={`strip-slot-${side}-${rowIdx}`}
                          className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px]"
                          style={{ backgroundColor: framePalette.slotBg }}
                        >
                          {captured ? (
                            <img
                              src={captured.dataUrl}
                              alt={`Pose ${side}${rowIdx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          ) : isLiveCell ? (
                            <>
                              <canvas
                                ref={liveCanvasRef}
                                width={640}
                                height={480}
                                className={`h-full w-full object-cover ${
                                  theme.supportsDither ? 'pixelated-canvas' : ''
                                }`}
                              />
                              {/* Viewfinder Overlays (00:00 of viral video) */}
                              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-1.5 text-white">
                                <div className="flex items-start justify-between">
                                  <span className="rounded bg-black/55 px-1.5 py-0.5 font-mono-code text-[10px]">
                                    {rowIdx + 1}/4
                                  </span>
                                  {phase === 'capturing' && (
                                    <span className="inline-flex items-center gap-1 rounded bg-red-600/85 px-1.5 py-0.5 font-mono-code text-[9px] font-bold">
                                      ● REC
                                    </span>
                                  )}
                                </div>
                                {countdownDigit !== null && (
                                  <div className="self-center font-editorial text-4xl font-extrabold drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                                    {countdownDigit}
                                  </div>
                                )}
                                <div className="flex justify-end">
                                  <span className="rounded bg-black/55 px-1.5 py-0.5 font-mono-code text-[9px] uppercase">
                                    {phase === 'capturing' ? strings.posingBadge : strings.readyBadge}
                                  </span>
                                </div>
                              </div>
                              {flashBurst && <div className="shutter-flash pointer-events-none absolute inset-0 bg-white" />}
                            </>
                          ) : (
                            <div className="flex h-full w-full items-center justify-center font-mono-code text-[10px] text-neutral-500">
                              {side}
                              {rowIdx + 1}
                            </div>
                          )}

                          {theme.showSprockets && (
                            <span className="pointer-events-none absolute bottom-1 left-1.5 font-mono-code text-[9px] font-bold text-amber-400">
                              {rowIdx + 1}
                              {side}
                            </span>
                          )}
                        </div>
                      );
                    };

                    if (stripLayout === '1x4') {
                      return renderSlot('A');
                    }
                    return (
                      <React.Fragment key={`row-${rowIdx}`}>
                        {renderSlot('A')}
                        {renderSlot('B')}
                      </React.Fragment>
                    );
                  })}
                </div>
              </PinterestStripFrame>
            </div>

            {/* RIGHT COLUMN: Real-Time Synchronized Song Lyrics (00:00-00:14) */}
            <div className="flex flex-col items-start gap-4 lg:col-span-4">
              <div className="inline-flex items-center gap-2 font-mono-code text-xs uppercase tracking-widest" style={{ color: 'var(--st-muted)' }}>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{customTrackName || activeTrack.title}</span>
              </div>

              <div
                data-testid="lyric-stage-line"
                className="font-editorial min-h-[112px] text-2xl font-extrabold uppercase leading-[1.08] tracking-tight sm:text-3xl"
              >
                {activeLyric || 'COUNTING DOWN FROM ACROSS THE MAP'}
              </div>

              {nextLyric && (
                <p className="font-mono-code text-xs uppercase tracking-wide" style={{ color: 'var(--st-muted)' }}>
                  NEXT: {nextLyric}
                </p>
              )}

              <div className="w-full max-w-xs border-t pt-3 font-mono-code text-[11px]" style={{ borderColor: 'color-mix(in srgb, var(--st-ink) 14%, transparent)', color: 'var(--st-muted)' }}>
                <div className="flex justify-between">
                  <span>{activeTrack.bpm} BPM</span>
                  <span>{theme.supportsDither ? '384 PX DITHER' : '2400 PX PNG'}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Custom LRC Lyric Editor Modal */}
      {showLrcModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label="Edit LRC Lyrics">
          <div
            className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl"
            style={{ backgroundColor: 'var(--st-bg)', color: 'var(--st-ink)', borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)' }}
          >
            <h2 className="font-editorial text-xl font-bold">Custom LRC Timestamps</h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--st-muted)' }}>
              Paste timestamped [mm:ss.xx] lyrics to sync with your own uploaded MP3 or WAV track.
            </p>
            <textarea
              rows={8}
              value={customLrcText}
              onChange={(e) => setCustomLrcText(e.target.value)}
              className="mt-3 w-full rounded-xl border p-3 font-mono-code text-xs"
              style={{ backgroundColor: 'var(--st-surface)', borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)' }}
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLrcModal(false)}
                className="rounded-full border px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{ borderColor: 'color-mix(in srgb, var(--st-ink) 20%, transparent)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.setCustomLyrics(customLrcText);
                  setShowLrcModal(false);
                }}
                className="rounded-full px-5 py-2 text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--st-ink)', color: 'var(--st-bg)' }}
              >
                Save LRC
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mechanical Dispenser Printer & Final Review Modal */}
      {showPrinterModal && printedDataUrl && (
        <DispenserPrinterModal
          lang={lang}
          strings={strings}
          theme={theme}
          stripDataUrl={printedDataUrl}
          stripCanvas={printedCanvas}
          onDownloadPng={handleDownloadPng}
          onDownloadWebM={handleDownloadWebM}
          onClose={() => setShowPrinterModal(false)}
        />
      )}
    </div>
  );
};
