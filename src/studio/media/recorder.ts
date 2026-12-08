/**
 * Generates an animated WebM video reveal from a finished strip canvas via captureStream() + MediaRecorder.
 */
export async function exportStripRecapWebM(stripCanvas: HTMLCanvasElement, durationMs = 3200): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined' || typeof stripCanvas.captureStream !== 'function') {
    throw new Error('MediaRecorder is not supported in this browser.');
  }

  const animCanvas = document.createElement('canvas');
  animCanvas.width = 720;
  animCanvas.height = 1080;
  const ctx = animCanvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create video export context.');

  const stream = animCanvas.captureStream(30);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Video export failed during recording.'));
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };

    recorder.start(100);
    const start = performance.now();

    const drawTick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const ease = 1 - Math.pow(1 - t, 3);
      ctx.fillStyle = '#141413';
      ctx.fillRect(0, 0, animCanvas.width, animCanvas.height);

      const aspect = stripCanvas.height / Math.max(1, stripCanvas.width);
      const drawW = 540;
      const drawH = Math.min(960, drawW * aspect);
      const dx = (animCanvas.width - drawW) / 2;
      const startY = -drawH * 0.35;
      const targetY = (animCanvas.height - drawH) / 2;
      const dy = startY + (targetY - startY) * ease;

      ctx.drawImage(stripCanvas, dx, dy, drawW, drawH);

      if (t < 1) {
        requestAnimationFrame(drawTick);
      } else {
        setTimeout(() => recorder.stop(), 180);
      }
    };

    requestAnimationFrame(drawTick);
  });
}
