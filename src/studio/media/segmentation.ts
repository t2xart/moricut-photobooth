/**
 * Optional client-side AI Selfie Segmentation powered by MediaPipe Tasks Vision.
 * Fails closed cleanly when running offline, in headless test browsers, or without WebGL2.
 */
export class SelfieSegmentationEngine {
  private segmenter: {
    segmentForVideo: (
      video: HTMLVideoElement | HTMLCanvasElement,
      timestampMs: number,
    ) => { categoryMask?: { getAsFloat32Array?: () => Float32Array; width: number; height: number; close?: () => void }; close?: () => void };
    close: () => void;
  } | null = null;

  private maskCanvas: HTMLCanvasElement;
  private maskCtx: CanvasRenderingContext2D | null;
  private initialized = false;
  private unavailable = false;

  constructor() {
    this.maskCanvas = document.createElement('canvas');
    this.maskCanvas.width = 256;
    this.maskCanvas.height = 192;
    this.maskCtx = this.maskCanvas.getContext('2d');
  }

  async init(): Promise<boolean> {
    if (this.initialized) return true;
    if (this.unavailable) return false;

    try {
      const vision = await import('@mediapipe/tasks-vision');
      const fileset = await vision.FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm',
      );
      this.segmenter = await vision.ImageSegmenter.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        outputCategoryMask: true,
        outputConfidenceMasks: false,
      });
      this.initialized = true;
      return true;
    } catch {
      this.unavailable = true;
      return false;
    }
  }

  processFrame(source: HTMLVideoElement | HTMLCanvasElement, timestampMs: number): HTMLCanvasElement | null {
    if (!this.segmenter || !this.maskCtx) return null;
    try {
      const result = this.segmenter.segmentForVideo(source, timestampMs);
      const mask = result.categoryMask;
      if (!mask || !mask.getAsFloat32Array) {
        result.close?.();
        return null;
      }

      const w = mask.width;
      const h = mask.height;
      if (this.maskCanvas.width !== w || this.maskCanvas.height !== h) {
        this.maskCanvas.width = w;
        this.maskCanvas.height = h;
      }

      const data = mask.getAsFloat32Array();
      const imgData = this.maskCtx.createImageData(w, h);
      for (let i = 0; i < data.length; i += 1) {
        // Selfie segmenter category 0 is person/foreground in many masks or >0 depending on model; smooth threshold
        const fg = data[i] < 0.5 ? 255 : 0;
        const idx = i * 4;
        imgData.data[idx] = fg;
        imgData.data[idx + 1] = fg;
        imgData.data[idx + 2] = fg;
        imgData.data[idx + 3] = 255;
      }
      this.maskCtx.putImageData(imgData, 0, 0);
      mask.close?.();
      result.close?.();
      return this.maskCanvas;
    } catch {
      return null;
    }
  }

  destroy(): void {
    this.segmenter?.close();
    this.segmenter = null;
    this.initialized = false;
  }
}
