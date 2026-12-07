// Canvas + SVG art for the Christmas theme.
import type { Rng } from '../core/pixels';
import type { StripGeom } from './types';

const NEEDLES = ['#1d5a3a', '#2a7a4d', '#0f3a25', '#3b8f5c', '#144a2f'];
const BULBS = ['#c8322e', '#e2b24a', '#2e8b57', '#f2efe6', '#3a6fb0'];

/** closed smooth shape through points using midpoint quadratics */
function smoothClosed(g: CanvasRenderingContext2D, pts: [number, number][]): void {
  const n = pts.length;
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(pts[n - 1], pts[0]);
  g.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  g.closePath();
}

// ---------- strip: stock embellishment ----------
export function paintStripBack(g: CanvasRenderingContext2D, geom: StripGeom, rnd: Rng): void {
  // tiny gold + white star specks in the margins, like gift wrap
  g.save();
  for (let i = 0; i < 70; i++) {
    const x = rnd() < 0.5 ? rnd() * geom.side : geom.W - rnd() * geom.side;
    const y = rnd() * geom.H;
    g.fillStyle = rnd() < 0.5 ? 'rgba(214,176,98,.35)' : 'rgba(255,255,255,.18)';
    g.beginPath();
    g.arc(x, y, 0.8 + rnd() * 1.6, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

// ---------- strip: over the photos ----------
export function paintStripFront(g: CanvasRenderingContext2D, geom: StripGeom, rnd: Rng): void {
  geom.rects.forEach((r) => {
    // gold hairline around each frame
    g.save();
    g.strokeStyle = 'rgba(214,176,98,.62)';
    g.lineWidth = 2;
    g.strokeRect(r.x + 0.5, r.y + 0.5, geom.size - 1, geom.size - 1);
    g.restore();
  });
  geom.rects.forEach((r) => snowCap(g, r.x, r.y, geom.size, rnd));
  garland(g, geom.W, 120, rnd);
  holly(g, geom.W - 150, geom.H - 150, 1, rnd);
}

function snowCap(g: CanvasRenderingContext2D, x: number, y: number, w: number, rnd: Rng): void {
  const top: [number, number][] = [];
  const bottom: [number, number][] = [];
  const x0 = x - 8;
  const x1 = x + w + 8;
  for (let px = x0; px <= x1; px += 30 + rnd() * 18) top.push([px, y - 4 - rnd() * 9]);
  top.push([x1, y + 2]);
  for (let px = x1; px >= x0; px -= 26 + rnd() * 16) {
    const drip = rnd() < 0.22 ? 14 + rnd() * 20 : 0;
    bottom.push([px, y + 12 + rnd() * 9 + drip]);
  }
  bottom.push([x0, y + 4]);
  g.save();
  g.shadowColor = 'rgba(0,0,0,.35)';
  g.shadowBlur = 8;
  g.shadowOffsetY = 3;
  g.fillStyle = '#f4f7fc';
  g.beginPath();
  smoothClosed(g, [...top, ...bottom]);
  g.fill();
  g.shadowColor = 'transparent';
  // a soft blue shade under the lip + a bright top edge
  const grd = g.createLinearGradient(0, y - 12, 0, y + 30);
  grd.addColorStop(0, 'rgba(255,255,255,.9)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0)');
  grd.addColorStop(1, 'rgba(150,175,215,.35)');
  g.fillStyle = grd;
  g.beginPath();
  smoothClosed(g, [...top, ...bottom]);
  g.fill();
  g.restore();
}

function garland(g: CanvasRenderingContext2D, W: number, y0: number, rnd: Rng): void {
  const swags = 3;
  const sag = 30;
  const segW = (W + 60) / swags;
  const at = (s: number, t: number): { x: number; y: number; a: number } => {
    const xa = -30 + s * segW;
    const xb = xa + segW;
    const cx = (xa + xb) / 2;
    const cy = y0 + sag * 2;
    const u = 1 - t;
    const x = u * u * xa + 2 * u * t * cx + t * t * xb;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y0;
    const dx = 2 * u * (cx - xa) + 2 * t * (xb - cx);
    const dy = 2 * u * (cy - y0) + 2 * t * (y0 - cy);
    return { x, y, a: Math.atan2(dy, dx) };
  };

  g.save();
  g.lineCap = 'round';
  g.shadowColor = 'rgba(0,0,0,.45)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 5;
  g.strokeStyle = '#123c28';
  g.lineWidth = 20;
  for (let s = 0; s < swags; s++) {
    const xa = -30 + s * segW;
    g.beginPath();
    g.moveTo(xa, y0);
    g.quadraticCurveTo(xa + segW / 2, y0 + sag * 2, xa + segW, y0);
    g.stroke();
  }
  g.shadowColor = 'transparent';

  // needles fanning off the rope
  for (let i = 0; i < 520; i++) {
    const p = at(Math.floor(rnd() * swags), rnd());
    const ang = p.a + (rnd() - 0.5) * 2.7 + (rnd() < 0.5 ? Math.PI : 0) * 0;
    const len = 14 + rnd() * 24;
    g.strokeStyle = NEEDLES[Math.floor(rnd() * NEEDLES.length)];
    g.lineWidth = 2.2 + rnd() * 1.4;
    g.beginPath();
    g.moveTo(p.x, p.y);
    g.lineTo(p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len);
    g.stroke();
  }

  // berries
  for (let i = 0; i < 26; i++) {
    const p = at(Math.floor(rnd() * swags), rnd());
    const bx = p.x + (rnd() - 0.5) * 20;
    const by = p.y + (rnd() - 0.5) * 16;
    g.fillStyle = '#b3262a';
    g.beginPath();
    g.arc(bx, by, 3.4 + rnd() * 1.6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath();
    g.arc(bx - 1.2, by - 1.3, 1.2, 0, Math.PI * 2);
    g.fill();
  }

  // hanging baubles
  let c = 0;
  for (let s = 0; s < swags; s++) {
    for (const t of [0.2, 0.5, 0.8]) {
      const p = at(s, t);
      const drop = 20 + rnd() * 18;
      const r = 12 + rnd() * 3;
      const col = BULBS[c++ % BULBS.length];
      g.strokeStyle = 'rgba(214,176,98,.9)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x, p.y + drop);
      g.stroke();
      // glow
      g.save();
      g.globalCompositeOperation = 'screen';
      const glow = g.createRadialGradient(p.x, p.y + drop + r, 0, p.x, p.y + drop + r, r * 2.6);
      glow.addColorStop(0, col + 'aa');
      glow.addColorStop(1, col + '00');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(p.x, p.y + drop + r, r * 2.6, 0, Math.PI * 2);
      g.fill();
      g.restore();
      // cap + sphere
      g.fillStyle = '#d6b062';
      g.fillRect(p.x - 4, p.y + drop - 3, 8, 7);
      const sph = g.createRadialGradient(p.x - r * 0.35, p.y + drop + r * 0.6, r * 0.1, p.x, p.y + drop + r, r * 1.1);
      sph.addColorStop(0, '#ffffff');
      sph.addColorStop(0.25, col);
      sph.addColorStop(1, '#00000066');
      g.fillStyle = sph;
      g.beginPath();
      g.arc(p.x, p.y + drop + r, r, 0, Math.PI * 2);
      g.fill();
    }
  }

  // bows at the swag joins
  for (let s = 0; s <= swags; s++) {
    const bx = -30 + s * segW;
    if (bx < 10 || bx > W - 10) continue;
    bow(g, bx, y0 + 2);
  }
  g.restore();
}

function bow(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.save();
  g.translate(x, y);
  g.shadowColor = 'rgba(0,0,0,.4)';
  g.shadowBlur = 6;
  g.shadowOffsetY = 3;
  g.fillStyle = '#b3262a';
  for (const dir of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(dir * 18, -26, dir * 46, -14, dir * 38, 6);
    g.bezierCurveTo(dir * 46, 24, dir * 18, 22, 0, 0);
    g.fill();
  }
  g.fillStyle = '#7d1519';
  g.beginPath();
  g.moveTo(-6, 6);
  g.lineTo(-18, 38);
  g.lineTo(-8, 32);
  g.lineTo(-2, 42);
  g.lineTo(4, 8);
  g.fill();
  g.beginPath();
  g.moveTo(6, 6);
  g.lineTo(18, 38);
  g.lineTo(8, 32);
  g.lineTo(2, 42);
  g.lineTo(-4, 8);
  g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = '#d93a3f';
  g.beginPath();
  g.ellipse(0, 2, 9, 8, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function holly(g: CanvasRenderingContext2D, x: number, y: number, k: number, rnd: Rng): void {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const leaf = (ang: number, len: number) => {
    g.save();
    g.rotate(ang);
    const grd = g.createLinearGradient(0, 0, len, 0);
    grd.addColorStop(0, '#0f3a25');
    grd.addColorStop(1, '#2f8a55');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(0, 0);
    // scalloped edge
    const bumps = 4;
    for (let i = 0; i < bumps; i++) {
      const t0 = (i / bumps) * len;
      const t1 = ((i + 1) / bumps) * len;
      g.quadraticCurveTo((t0 + t1) / 2, -len * 0.2 - 4, t1, -len * 0.06);
    }
    g.lineTo(len, 0);
    for (let i = bumps; i > 0; i--) {
      const t0 = (i / bumps) * len;
      const t1 = ((i - 1) / bumps) * len;
      g.quadraticCurveTo((t0 + t1) / 2, len * 0.2 + 4, t1, len * 0.06);
    }
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.22)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(2, 0);
    g.lineTo(len - 4, 0);
    g.stroke();
    g.restore();
  };
  leaf(-2.5, 72);
  leaf(-0.6, 78);
  leaf(1.5, 66);
  leaf(2.7, 60);
  for (const [bx, by] of [[-6, -4], [8, 6], [-2, 10]] as const) {
    g.fillStyle = '#c8322e';
    g.beginPath();
    g.arc(bx + (rnd() - 0.5) * 2, by, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)';
    g.beginPath();
    g.arc(bx - 3, by - 3.5, 2.6, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

// ---------- lobby: SVG scenery ----------

/** A blurred living room: warm wall, a lit tree, fairy lights and a glowing hearth. */
export function lobbyScene(): string {
  const dots: string[] = [];
  const cols = ['#ff5a4a', '#ffd27a', '#6ee0a0', '#fff1d0', '#7fb2ff'];
  let seed = 7;
  const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  // tree lights
  for (let i = 0; i < 70; i++) {
    const y = 250 + r() * 520;
    const half = 40 + ((y - 230) / 540) * 190;
    const x = 250 + (r() * 2 - 1) * half;
    dots.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(5 + r() * 7).toFixed(1)}" fill="${cols[i % cols.length]}" opacity=".95"/>`);
  }
  // string lights across the wall
  for (let i = 0; i < 22; i++) {
    const x = 560 + i * 44;
    const y = 90 + Math.sin(i * 0.7) * 26 + (i % 7) * 3;
    dots.push(`<circle cx="${x}" cy="${y.toFixed(0)}" r="${(6 + r() * 5).toFixed(1)}" fill="${cols[(i + 2) % cols.length]}"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1f19"/><stop offset=".6" stop-color="#2a1612"/><stop offset="1" stop-color="#170d0a"/></linearGradient>
    <radialGradient id="hearth" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb35a" stop-opacity=".95"/><stop offset=".5" stop-color="#e2692a" stop-opacity=".45"/><stop offset="1" stop-color="#e2692a" stop-opacity="0"/></radialGradient>
    <linearGradient id="tree" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f7a4d"/><stop offset="1" stop-color="#123c28"/></linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#wall)"/>
  <rect y="760" width="1600" height="140" fill="#1b0f0b"/>
  <circle cx="1230" cy="640" r="330" fill="url(#hearth)"/>
  <rect x="1090" y="480" width="280" height="300" rx="10" fill="#1a0f0c"/>
  <rect x="1130" y="540" width="200" height="220" rx="6" fill="#ff9a45" opacity=".85"/>
  <path d="M250 150 L90 460 L170 460 L40 740 L460 740 L330 460 L410 460 Z" fill="url(#tree)"/>
  <rect x="226" y="738" width="48" height="50" fill="#4a2c1a"/>
  <polygon points="250,108 262,142 298,142 269,163 280,198 250,176 220,198 231,163 202,142 238,142" fill="#ffd27a"/>
  ${dots.join('\n  ')}
  <rect x="600" y="300" width="300" height="190" rx="8" fill="#0d1620" opacity=".9"/>
  <circle cx="650" cy="350" r="3" fill="#fff" opacity=".8"/><circle cx="760" cy="420" r="2" fill="#fff" opacity=".8"/><circle cx="840" cy="340" r="2.5" fill="#fff" opacity=".8"/>
</svg>`;
}

// ---------- lobby: booth dressing (all SVG, drawn in the machine's own coordinate space) ----------

/** a lumpy cap of snow sitting on the marquee */
export const topperSVG = `<svg viewBox="0 0 340 40" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 40 C0 28 10 24 18 26 C22 10 44 8 54 20 C62 6 90 6 98 22 C110 8 138 6 148 20 C160 4 190 4 200 20 C212 8 238 8 246 22 C258 6 286 8 292 24 C306 14 326 20 326 30 C334 28 340 32 340 40 Z" fill="#f6f8fd"/>
  <path d="M0 40 C0 33 6 30 12 31 C30 36 60 30 90 34 C130 38 190 30 240 35 C290 38 320 32 340 38 L340 40 Z" fill="#c9d6ea" opacity=".7"/>
</svg>`;

/** pine garland with baubles and a bow, draped under the marquee */
export const swagSVG = `<svg viewBox="0 0 340 70" preserveAspectRatio="none" aria-hidden="true">
  <defs><filter id="gs" x="-5%" y="-20%" width="110%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#000" flood-opacity=".4"/></filter></defs>
  <g filter="url(#gs)" fill="none" stroke-linecap="round">
    <path d="M-4 8 Q85 56 170 14 Q255 56 344 8" stroke="#123c28" stroke-width="15"/>
    <path d="M-4 8 Q85 56 170 14 Q255 56 344 8" stroke="#2a7a4d" stroke-width="10" stroke-dasharray="1 5.5"/>
    <path d="M-4 8 Q85 56 170 14 Q255 56 344 8" stroke="#3b8f5c" stroke-width="6" stroke-dasharray="1 9" stroke-dashoffset="3"/>
  </g>
  <g>
    <circle cx="58" cy="33" r="6.5" fill="#c8322e"/><circle cx="56" cy="31" r="1.8" fill="#fff" opacity=".7"/>
    <circle cx="112" cy="37" r="6.5" fill="#e2b24a"/><circle cx="110" cy="35" r="1.8" fill="#fff" opacity=".7"/>
    <circle cx="228" cy="37" r="6.5" fill="#e2b24a"/><circle cx="226" cy="35" r="1.8" fill="#fff" opacity=".7"/>
    <circle cx="282" cy="33" r="6.5" fill="#c8322e"/><circle cx="280" cy="31" r="1.8" fill="#fff" opacity=".7"/>
    <circle cx="150" cy="22" r="3" fill="#b3262a"/><circle cx="156" cy="25" r="3" fill="#b3262a"/><circle cx="190" cy="22" r="3" fill="#b3262a"/>
  </g>
  <g transform="translate(170 18)">
    <path d="M0 0 C-10 -14 -28 -10 -24 2 C-28 14 -10 14 0 0Z" fill="#b3262a"/>
    <path d="M0 0 C10 -14 28 -10 24 2 C28 14 10 14 0 0Z" fill="#b3262a"/>
    <path d="M-3 4 L-12 30 L-6 26 L-1 34 L3 6Z" fill="#7d1519"/><path d="M3 4 L12 30 L6 26 L1 34 L-3 6Z" fill="#7d1519"/>
    <ellipse cx="0" cy="1" rx="6" ry="5.5" fill="#d93a3f"/>
  </g>
</svg>`;

/** a stack of presents at the foot of the booth */
export const giftsSVG = `<svg viewBox="0 0 150 90" aria-hidden="true">
  <defs><filter id="gf" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".45"/></filter></defs>
  <g filter="url(#gf)">
    <rect x="6" y="38" width="58" height="48" rx="3" fill="#a3211f"/><rect x="29" y="38" width="12" height="48" fill="#e2b24a"/><rect x="6" y="54" width="58" height="10" fill="#e2b24a" opacity=".92"/>
    <path d="M35 38 C22 20 6 26 18 38Z M35 38 C48 20 64 26 52 38Z" fill="#e2b24a"/>
    <rect x="70" y="52" width="46" height="34" rx="3" fill="#1f5a3f"/><rect x="87" y="52" width="12" height="34" fill="#f1ead8"/>
    <path d="M93 52 C84 38 72 42 80 52Z M93 52 C102 38 114 42 106 52Z" fill="#f1ead8"/>
    <rect x="104" y="64" width="40" height="22" rx="3" fill="#f1ead8"/><rect x="119" y="64" width="10" height="22" fill="#a3211f"/>
  </g>
</svg>`;
