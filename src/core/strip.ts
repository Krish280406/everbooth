import { developImage, grainImage } from './compute';
import { mulberry32, type LookParams, type Rng } from './pixels';
import { bakeSnow } from './snow';
import type { StripGeom, Theme } from '../themes/types';

export const STRIP_W = 1000;
export const STRIP_H = 4000;

export function stripGeom(): StripGeom {
  const side = 64;
  const top = 196;
  const gap = 24;
  const size = STRIP_W - side * 2;
  const foot = STRIP_H - top - size * 4 - gap * 3;
  const rects = [0, 1, 2, 3].map((i) => ({ x: side, y: top + i * (size + gap) }));
  return { W: STRIP_W, H: STRIP_H, side, top, foot, gap, size, rects };
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export function stamp(d = new Date()): string {
  return `${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')} ${d.getFullYear()}`;
}

async function loadFonts(specs: string[]): Promise<void> {
  await Promise.all(specs.map((s) => document.fonts.load(s))).catch(() => {});
}

const track = (g: CanvasRenderingContext2D, px: number) => {
  if ('letterSpacing' in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
};

/** Render the 1:4 photo strip. `shots` are square canvases straight from the camera. */
export async function renderStrip(shots: HTMLCanvasElement[], look: LookParams, theme: Theme, seed = Date.now()): Promise<HTMLCanvasElement> {
  const S = theme.strip;
  await loadFonts(S.fonts);
  const geom = stripGeom();
  const rnd = mulberry32(seed);

  const c = document.createElement('canvas');
  c.width = geom.W;
  c.height = geom.H;
  const g = c.getContext('2d')!;

  // stock with a little uneven light
  g.fillStyle = S.stock;
  g.fillRect(0, 0, geom.W, geom.H);
  const lg = g.createRadialGradient(geom.W * 0.3, geom.H * 0.2, 0, geom.W * 0.3, geom.H * 0.2, geom.H * 0.8);
  lg.addColorStop(0, S.glow);
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = lg;
  g.fillRect(0, 0, geom.W, geom.H);
  S.paintBack(g, geom, rnd);

  // photos: develop off-thread, then freeze snow on top so the flakes stay white
  for (let i = 0; i < shots.length; i++) {
    const tmp = document.createElement('canvas');
    tmp.width = tmp.height = geom.size;
    const tg = tmp.getContext('2d')!;
    tg.imageSmoothingQuality = 'high';
    tg.drawImage(shots[i], 0, 0, geom.size, geom.size);
    const out = await developImage(tg.getImageData(0, 0, geom.size, geom.size), look, theme.look.fadeTo, (seed % 100000) + i + 1);
    tg.putImageData(new ImageData(out, geom.size, geom.size), 0, 0);
    bakeSnow(tg, geom.size, look.fx, mulberry32(seed * 31 + i));
    g.drawImage(tmp, geom.rects[i].x, geom.rects[i].y);
  }

  S.paintFront(g, geom, rnd);

  // credit, set vertically in the right margin
  g.save();
  g.translate(geom.W - geom.side / 2 + 6, geom.rects[3].y + geom.size);
  g.rotate(-Math.PI / 2);
  g.font = '500 19px "Oswald"';
  track(g, 3);
  g.fillStyle = S.creditColor;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(`EVERBOOTH  —  ${stamp()}`, 0, 0);
  g.restore();

  // caption + date under the last frame
  const fy = geom.rects[3].y + geom.size;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  track(g, 0);
  g.font = S.captionFont;
  g.fillStyle = S.captionColor;
  g.fillText(S.caption, geom.side, fy + 82);
  g.font = S.metaFont;
  track(g, 2);
  g.fillStyle = S.metaColor;
  g.fillText(stamp(), geom.side, fy + 118);
  track(g, 0);

  flare(g, geom, S.leak, rnd);
  drawTape(g, geom.W * 0.5 - 18, 52, geom.W * 0.7, 96, -0.025, rnd);
  drawTape(g, geom.W * 0.5 + 24, geom.H - 52, geom.W * 0.74, 96, 0.018, rnd);

  // film grain, then dust and a hair or two
  const whole = g.getImageData(0, 0, geom.W, geom.H);
  const grained = await grainImage(whole, look, seed % 100000);
  g.putImageData(new ImageData(grained, geom.W, geom.H), 0, 0);
  dust(g, geom, rnd);
  return c;
}

function flare(g: CanvasRenderingContext2D, geom: StripGeom, L: { edge: string; soft: string; hot: string; ghosts: string[] }, R: Rng): void {
  const { W, H, size, gap } = geom;
  g.save();
  g.globalCompositeOperation = 'screen';
  // warm light leak bleeding in from one edge
  const fromLeft = R() < 0.5;
  const ly = H * (0.15 + R() * 0.6);
  const lx = fromLeft ? -W * 0.15 : W * 1.15;
  let gr = g.createRadialGradient(lx, ly, 0, lx, ly, W * (0.9 + R() * 0.4));
  gr.addColorStop(0, `rgba(${L.edge},.6)`);
  gr.addColorStop(0.35, `rgba(${L.edge},.26)`);
  gr.addColorStop(1, `rgba(${L.edge},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  // softer second leak at the other end
  const ly2 = ly < H / 2 ? H * (0.75 + R() * 0.2) : H * (0.05 + R() * 0.2);
  const lx2 = fromLeft ? W * 1.1 : -W * 0.1;
  gr = g.createRadialGradient(lx2, ly2, 0, lx2, ly2, W * 0.8);
  gr.addColorStop(0, `rgba(${L.soft},.34)`);
  gr.addColorStop(1, `rgba(${L.soft},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  // lens flare: hot spot, a soft streak, ghosts toward the centre
  const fx = W * (0.2 + R() * 0.6);
  const fy = geom.top + size * (0.15 + R() * 0.5) + (size + gap) * Math.floor(R() * 4);
  gr = g.createRadialGradient(fx, fy, 0, fx, fy, 380);
  gr.addColorStop(0, `rgba(${L.hot},.95)`);
  gr.addColorStop(0.08, `rgba(${L.hot},.7)`);
  gr.addColorStop(0.3, `rgba(${L.soft},.28)`);
  gr.addColorStop(1, `rgba(${L.soft},0)`);
  g.fillStyle = gr;
  g.fillRect(fx - 380, fy - 380, 760, 760);
  g.save();
  g.translate(fx, fy);
  g.rotate((R() - 0.5) * 0.2);
  g.scale(1, 0.05);
  gr = g.createRadialGradient(0, 0, 0, 0, 0, W * 0.9);
  gr.addColorStop(0, `rgba(${L.hot},.55)`);
  gr.addColorStop(0.4, `rgba(${L.soft},.2)`);
  gr.addColorStop(1, `rgba(${L.soft},0)`);
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, W * 0.9, 0, Math.PI * 2);
  g.fill();
  g.restore();
  const cx = W / 2;
  const cy = fy + (R() - 0.5) * size * 0.6;
  const ghosts: [number, number][] = [[0.5, 60], [0.8, 28], [1.25, 95], [1.6, 40]];
  ghosts.forEach(([t, r], i) => {
    const gx = fx + (cx - fx) * t * 1.4;
    const gy = fy + (cy - fy) * t * 1.4;
    gr = g.createRadialGradient(gx, gy, r * 0.6, gx, gy, r);
    gr.addColorStop(0, `rgba(${L.ghosts[i]},.24)`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(gx, gy, r, 0, Math.PI * 2);
    g.fill();
  });
  g.restore();
}

/** translucent masking tape with torn ends */
function drawTape(g: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, angle: number, R: Rng): void {
  const jag = (n: number, x: number, y0: number, y1: number, dir: number): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => [x + dir * R() * 9, y0 + (y1 - y0) * (i / n)]);
  const path = new Path2D();
  const left = jag(9, -w / 2, h / 2, -h / 2, 1);
  const right = jag(9, w / 2, -h / 2, h / 2, -1);
  path.moveTo(left[0][0], left[0][1]);
  left.forEach(([x, y]) => path.lineTo(x, y));
  path.lineTo(right[0][0], right[0][1]);
  right.forEach(([x, y]) => path.lineTo(x, y));
  path.closePath();
  g.save();
  g.translate(cx, cy);
  g.rotate(angle);
  g.shadowColor = 'rgba(0,0,0,.35)';
  g.shadowBlur = 5;
  g.shadowOffsetY = 2;
  const grd = g.createLinearGradient(0, -h / 2, 0, h / 2);
  grd.addColorStop(0, 'rgba(245,239,222,.86)');
  grd.addColorStop(1, 'rgba(232,223,200,.84)');
  g.fillStyle = grd;
  g.fill(path);
  g.shadowColor = 'transparent';
  g.clip(path);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${R() < 0.5 ? '120,105,80' : '255,255,255'},${R() * 0.12})`;
    g.fillRect(-w / 2 + R() * w, -h / 2 + R() * h, 2, 1 + R() * 3);
  }
  g.restore();
}

function dust(g: CanvasRenderingContext2D, geom: StripGeom, R: Rng): void {
  g.save();
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(255,252,245,${0.25 + R() * 0.55})`;
    g.beginPath();
    g.arc(R() * geom.W, R() * geom.H, 0.6 + R() * 1.8, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 2; i++) {
    let x = R() * geom.W;
    let y = R() * geom.H;
    g.strokeStyle = `rgba(255,250,240,${0.3 + R() * 0.25})`;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (R() - 0.5) * 40;
      y += 8 + R() * 18;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.restore();
}

/** 9:16 story: the taped strip, slightly tilted, on the theme's backdrop. */
export async function renderStory(strip: HTMLCanvasElement, theme: Theme): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  await loadFonts(['700 40px "Oswald"', '500 24px "Oswald"']);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = theme.story.bg;
  g.fillRect(0, 0, W, H);
  const rnd = mulberry32(Date.now() % 100000);
  g.fillStyle = theme.story.dots;
  for (let i = 0; i < 160; i++) {
    g.beginPath();
    g.arc(rnd() * W, rnd() * H, 1 + rnd() * 3.2, 0, Math.PI * 2);
    g.fill();
  }
  const sh = 1400;
  const sw = (sh * strip.width) / strip.height;
  g.save();
  g.translate(W / 2, 215 + sh / 2);
  g.rotate(-0.02);
  g.shadowColor = 'rgba(0,0,0,.5)';
  g.shadowBlur = 36;
  g.shadowOffsetY = 14;
  g.imageSmoothingQuality = 'high';
  g.drawImage(strip, -sw / 2, -sh / 2, sw, sh);
  g.restore();
  g.textAlign = 'center';
  g.fillStyle = theme.story.ink;
  track(g, 5);
  g.font = '700 40px "Oswald"';
  g.fillText('EVERBOOTH', W / 2, H - 215);
  g.font = '500 24px "Oswald"';
  g.fillStyle = theme.story.soft;
  g.fillText(location.host.toUpperCase() || 'EVERBOOTH', W / 2, H - 172);
  track(g, 0);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('story'))), 'image/jpeg', 0.92));
}
