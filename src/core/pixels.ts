// Pure pixel maths. Runs in a Web Worker (see workers/pixels.worker.ts) and as an inline fallback.
// The film look is defined once (LookParams) and applied twice:
//   - live preview: CSS filter chain (core/look.ts → cssFilter)
//   - saved photos: the per-pixel version below, written to match that filter chain.

export interface LookParams {
  warmth: number; // 0–100  sepia amount
  color: number; // 0–150  saturation %
  bright: number; // 80–135 brightness %
  contrast: number; // 75–135 contrast %
  fade: number; // 0–40   wash toward the paper colour
  grain: number; // 0–100  film grain
  fx: number; // 0–100  theme effect (snowfall on Christmas)
}

export type RGB = [number, number, number];
export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Develop one square photo in place: fade → sepia → saturate → brightness → contrast → vignette → grain. */
export function developPixels(d: Uint8ClampedArray, size: number, look: LookParams, fadeTo: RGB, seed: number): void {
  const f = look.fade / 100;
  const s = look.warmth / 100;
  const a = look.color / 100;
  const br = look.bright / 100;
  const ct = look.contrast / 100;
  const z = 1 - s;
  const grain = (look.grain / 100) * 60;
  const half = size / 2;
  const maxR = Math.hypot(half, half);
  const rnd = mulberry32(seed * 7919 + 13);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      // wash toward paper
      r = r * (1 - f) + fadeTo[0] * f;
      g = g * (1 - f) + fadeTo[1] * f;
      b = b * (1 - f) + fadeTo[2] * f;

      // sepia(s)
      const t1 = clamp((0.393 + 0.607 * z) * r + (0.769 - 0.769 * z) * g + (0.189 - 0.189 * z) * b);
      const t2 = clamp((0.349 - 0.349 * z) * r + (0.686 + 0.314 * z) * g + (0.168 - 0.168 * z) * b);
      const t3 = clamp((0.272 - 0.272 * z) * r + (0.534 - 0.534 * z) * g + (0.131 + 0.869 * z) * b);

      // saturate(a)
      r = clamp((0.213 + 0.787 * a) * t1 + (0.715 - 0.715 * a) * t2 + (0.072 - 0.072 * a) * t3);
      g = clamp((0.213 - 0.213 * a) * t1 + (0.715 + 0.285 * a) * t2 + (0.072 - 0.072 * a) * t3);
      b = clamp((0.213 - 0.213 * a) * t1 + (0.715 - 0.715 * a) * t2 + (0.072 + 0.928 * a) * t3);

      // brightness, contrast
      r = clamp(r * br);
      g = clamp(g * br);
      b = clamp(b * br);
      r = (r - 127.5) * ct + 127.5;
      g = (g - 127.5) * ct + 127.5;
      b = (b - 127.5) * ct + 127.5;

      // vignette + grain
      const vig = 1 - Math.pow(Math.hypot(x - half, y - half) / maxR, 2.4) * 0.35;
      const n = (rnd() - 0.5) * grain;
      d[i] = r * vig + n;
      d[i + 1] = g * vig + n;
      d[i + 2] = b * vig + n;
    }
  }
}

/** Coarse + fine film grain over a whole strip, strongest in the mid-tones. */
export function grainPixels(d: Uint8ClampedArray, w: number, h: number, look: LookParams, seed: number): void {
  const rnd = mulberry32(seed * 104729 + 7);
  const cell = 3;
  const cw = Math.ceil(w / cell);
  const ch = Math.ceil(h / cell);
  const coarse = new Float32Array(cw * ch);
  for (let i = 0; i < coarse.length; i++) coarse[i] = rnd() - 0.5;
  const fine = 24 + (look.grain / 100) * 24;
  const clump = 18 + (look.grain / 100) * 16;
  for (let y = 0, i = 0; y < h; y++) {
    const row = Math.floor(y / cell) * cw;
    for (let x = 0; x < w; x++, i += 4) {
      const lum = (d[i] + d[i + 1] + d[i + 2]) / 765;
      const mid = 0.55 + 0.9 * lum * (1 - lum);
      const n = ((rnd() - 0.5) * fine + coarse[row + Math.floor(x / cell)] * clump) * mid;
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
  }
}
