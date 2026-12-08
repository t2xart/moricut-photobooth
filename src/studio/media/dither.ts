export const THERMAL_WIDTH_58MM = 384;

export interface DitherOptions {
  contrast?: number;
  threshold?: number;
}

/**
 * Computes proportional target height for a fixed print width.
 */
export function computeTargetDimensions(
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
): { width: number; height: number } {
  if (srcWidth <= 0 || srcHeight <= 0 || targetWidth <= 0) {
    return { width: THERMAL_WIDTH_58MM, height: THERMAL_WIDTH_58MM };
  }
  const ratio = srcHeight / srcWidth;
  return {
    width: Math.round(targetWidth),
    height: Math.max(1, Math.round(targetWidth * ratio)),
  };
}

/**
 * Pure Floyd-Steinberg error-diffusion dithering into 1-bit monochrome (0 or 255).
 * Mutates the supplied RGBA buffer in place and returns it for chaining.
 */
export function applyFloydSteinbergDither(
  rgbaData: Uint8ClampedArray,
  width: number,
  height: number,
  options: DitherOptions = {},
): Uint8ClampedArray {
  const contrast = options.contrast ?? 1.16;
  const threshold = options.threshold ?? 128;
  const pixelCount = width * height;
  if (pixelCount === 0 || rgbaData.length < pixelCount * 4) {
    return rgbaData;
  }

  const gray = new Float32Array(pixelCount);
  for (let i = 0, j = 0; j < pixelCount; i += 4, j += 1) {
    const lum = rgbaData[i] * 0.299 + rgbaData[i + 1] * 0.587 + rgbaData[i + 2] * 0.114;
    const adjusted = (lum - 128) * contrast + 128;
    gray[j] = adjusted < 0 ? 0 : adjusted > 255 ? 255 : adjusted;
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = y * width + x;
      const oldVal = gray[idx];
      const newVal = oldVal < threshold ? 0 : 255;
      gray[idx] = newVal;
      const err = oldVal - newVal;

      if (x + 1 < width) {
        gray[idx + 1] += err * (7 / 16);
      }
      if (x - 1 >= 0 && y + 1 < height) {
        gray[idx + width - 1] += err * (3 / 16);
      }
      if (y + 1 < height) {
        gray[idx + width] += err * (5 / 16);
      }
      if (x + 1 < width && y + 1 < height) {
        gray[idx + width + 1] += err * (1 / 16);
      }
    }
  }

  for (let i = 0, j = 0; j < pixelCount; i += 4, j += 1) {
    const val = gray[j] < threshold ? 0 : 255;
    rgbaData[i] = val;
    rgbaData[i + 1] = val;
    rgbaData[i + 2] = val;
    rgbaData[i + 3] = 255;
  }

  return rgbaData;
}
