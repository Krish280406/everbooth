import type { Rng } from './pixels';

interface Flake {
  x: number; // 0..1
  y: number; // 0..1
  r: number; // radius at reference width
  v: number; // fall speed (screens / second)
  phase: number;
  sway: number;
}

const POOL = 110;

function makeFlakes(rnd: Rng): Flake[] {
  return Array.from({ length: POOL }, () => {
    const depth = rnd();
    return {
      x: rnd(),
      y: rnd(),
      r: 0.8 + depth * depth * 3.4,
      v: 0.035 + depth * 0.09,
      phase: rnd() * Math.PI * 2,
      sway: 0.004 + rnd() * 0.012,
    };
  });
}

/** Animated snowfall on a canvas overlay. Intensity is 0..1 and can change while running. */
export class SnowField {
  private flakes = makeFlakes(Math.random);
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private t = 0;
  private running = false;
  private ro: ResizeObserver;
  private w = 0;
  private h = 0;
  private ref: number;

  constructor(
    private canvas: HTMLCanvasElement,
    private getIntensity: () => number,
    opts: { refWidth?: number } = {},
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.ref = opts.refWidth ?? 520;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
  }

  private resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(r.width * dpr));
    this.h = Math.max(1, Math.round(r.height * dpr));
    this.canvas.width = this.w;
    this.canvas.height = this.h;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.draw(); // a still frame is enough
      return;
    }
    const loop = (now: number) => {
      if (!this.running) return;
      const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0.016;
      this.last = now;
      this.t += dt;
      for (const f of this.flakes) {
        f.y += f.v * dt;
        if (f.y > 1.03) {
          f.y = -0.03;
          f.x = Math.random();
        }
      }
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  destroy(): void {
    this.stop();
    this.ro.disconnect();
  }

  private draw(): void {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    const n = Math.round(this.getIntensity() * POOL);
    if (n <= 0) return;
    const k = w / this.ref;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < n; i++) {
      const f = this.flakes[i];
      const x = (f.x + Math.sin(this.t * 0.8 + f.phase) * f.sway) * w;
      const y = f.y * h;
      const r = f.r * k;
      ctx.globalAlpha = Math.min(1, 0.35 + f.r * 0.2);
      if (r > 2.6 * k) {
        ctx.shadowColor = 'rgba(255,255,255,.9)';
        ctx.shadowBlur = 5 * k;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}

/** Freeze a snowfall into a photo: flakes plus a few four-point sparkles. fx is 0..100. */
export function bakeSnow(g: CanvasRenderingContext2D, size: number, fx: number, rnd: Rng): void {
  const n = Math.round((fx / 100) * 78);
  if (n <= 0) return;
  const k = size / 520;
  g.save();
  g.fillStyle = '#fff';
  for (let i = 0; i < n; i++) {
    const depth = rnd();
    const r = (0.8 + depth * depth * 3.4) * k;
    g.globalAlpha = Math.min(1, 0.35 + (r / k) * 0.2);
    if (r > 2.6 * k) {
      g.shadowColor = 'rgba(255,255,255,.9)';
      g.shadowBlur = 6 * k;
    } else g.shadowBlur = 0;
    g.beginPath();
    g.arc(rnd() * size, rnd() * size, r, 0, Math.PI * 2);
    g.fill();
  }
  g.shadowBlur = 0;
  g.globalAlpha = 0.95;
  const stars = fx > 25 ? 3 + Math.round(fx / 40) : 0;
  for (let i = 0; i < stars; i++) {
    const cx = rnd() * size;
    const cy = rnd() * size;
    const s = (7 + rnd() * 12) * k;
    g.shadowColor = 'rgba(255,255,255,.95)';
    g.shadowBlur = 8 * k;
    g.beginPath();
    g.moveTo(cx, cy - s);
    g.quadraticCurveTo(cx, cy, cx + s, cy);
    g.quadraticCurveTo(cx, cy, cx, cy + s);
    g.quadraticCurveTo(cx, cy, cx - s, cy);
    g.quadraticCurveTo(cx, cy, cx, cy - s);
    g.fill();
  }
  g.restore();
}
