import { SnowField } from '../core/snow';
import type { Theme } from '../themes/types';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (t: number) => t * t * (3 - 2 * t);

function byId<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function machineHTML(theme: Theme): string {
  const c = theme.copy;
  const { art } = theme.lobby;
  return `
    <div class="gifts">${art.gifts}</div>
    <div class="marquee"><span class="word">${c.marquee}</span><span class="bulbs" id="bulbs"></span></div>
    <div class="topper">${art.topper}</div>
    <div class="cabinet">
      <div class="doorway" id="doorway"><div class="glow"></div><div class="stool"></div><div class="rod"></div><div class="curtain" id="curtain"></div></div>
      <div class="side">
        <div class="window"><div class="sample"><i></i><i></i><i></i><i></i></div></div>
        <div class="coin">${c.coin}</div>
      </div>
      <div class="chute"><div class="out"></div></div>
      <div class="plate">${c.plate}</div>
      <div class="fairy left" id="fairyL"></div><div class="fairy right" id="fairyR"></div>
    </div>
    <div class="swag">${art.swag}</div>
    <div class="plinth"></div><div class="legs"></div>`;
}

export function createLobby(theme: Theme, cb: { onEnter: () => void }): void {
  const lobby = byId('lobby');
  const body = document.body;
  const app = byId('app');

  // deep link straight to the camera
  if (location.hash === '#take') {
    lobby.hidden = true;
    body.classList.remove('in-lobby');
    cb.onEnter();
    return;
  }

  // ---------- build the scene from the theme ----------
  const machine = byId('machine');
  machine.innerHTML = machineHTML(theme);
  const scene = byId('scene');
  const bg = byId('lobbyBg');
  const deep = byId('lobbyDeep');
  const url = `url("data:image/svg+xml;utf8,${encodeURIComponent(theme.lobby.scene)}")`;
  bg.style.backgroundImage = url;
  deep.style.backgroundImage = url;

  byId('seg').replaceChildren(...theme.copy.seg.map((t) => Object.assign(document.createElement('b'), { textContent: t })));
  if (matchMedia('(hover: none)').matches) byId('hint').textContent = theme.copy.hintTouch;

  const colors = theme.lobby.bulbColors;
  const bulbs = byId('bulbs');
  const N = 11;
  for (let i = 0; i < N; i++) {
    const x = 4 + (92 * i) / (N - 1);
    const col = colors[i % colors.length];
    const col2 = colors[(i + 2) % colors.length];
    bulbs.insertAdjacentHTML(
      'beforeend',
      `<i style="left:calc(${x}% - 4.5px);top:8px;--c:${col};animation-delay:${(i % 2) * 0.8}s"></i><i style="left:calc(${x}% - 4.5px);bottom:8px;--c:${col2};animation-delay:${((i + 1) % 2) * 0.8}s"></i>`,
    );
  }
  for (const side of ['fairyL', 'fairyR']) {
    const holder = byId(side);
    for (let i = 0; i < 9; i++) {
      holder.insertAdjacentHTML('beforeend', `<i style="top:${4 + i * 11}%;--c:${colors[(i + (side === 'fairyL' ? 0 : 3)) % colors.length]};animation-delay:${(i % 3) * 0.6}s"></i>`);
    }
  }

  const bokeh = byId('bokeh');
  for (let i = 0; i < 16; i++) {
    const s = 30 + Math.random() * 90;
    const col = theme.lobby.bokeh[i % theme.lobby.bokeh.length];
    bokeh.insertAdjacentHTML(
      'beforeend',
      `<span style="width:${s}px;height:${s}px;left:${Math.random() * 100}%;top:${Math.random() * 60}%;opacity:${0.25 + Math.random() * 0.4};animation-delay:${-Math.random() * 9}s;background:radial-gradient(circle,rgba(${col},.55),rgba(${col},.12) 60%,transparent 70%)"></span>`,
    );
  }

  const snow = theme.lobby.snow ? new SnowField(byId<HTMLCanvasElement>('lobbySnow'), () => 0.8, { refWidth: 900 }) : null;
  snow?.start();

  // ---------- gentle 3D tilt + parallax with the pointer ----------
  let raf = 0;
  lobby.addEventListener('pointermove', (e) => {
    if (lobby.classList.contains('scrubbing') || e.pointerType === 'touch') return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const x = e.clientX / innerWidth - 0.5;
      const y = e.clientY / innerHeight - 0.5;
      machine.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 6}deg)`;
      bg.style.transform = `translate(${-x * 24}px, ${-y * 16}px) scale(1.02)`;
    });
  });
  lobby.addEventListener('pointerleave', () => {
    machine.style.transform = '';
    bg.style.transform = '';
  });

  // ---------- the journey: curtain opens, camera pushes into the doorway, room fades to paper ----------
  const curtain = byId('curtain');
  const veil = byId('veil');
  const glassbar = byId('glassbar');
  const hint = byId('hint');
  const doorway = byId('doorway');

  let progress = 0; // what is on screen
  let target = 0; // where it is heading
  let dragging = false;
  let auto = false; // click-to-enter: constant-speed run to 1
  let looping = false;
  let last = 0;
  let idleTimer = 0;
  let arrived = false;
  let geom: { cx: number; cy: number; S: number } | null = null;

  function measure(): void {
    machine.style.transform = '';
    bg.style.transform = '';
    lobby.classList.add('scrubbing');
    const d = doorway.getBoundingClientRect();
    geom = { cx: d.left + d.width / 2, cy: d.top + d.height * 0.45, S: Math.max(innerWidth / d.width, innerHeight / d.height) * 1.15 };
  }

  function render(): void {
    if (!geom) return;
    const p = progress;
    const open = ease(clamp(p / 0.35));
    const z = clamp((p - 0.18) / 0.82);
    const f = clamp((p - 0.82) / 0.18);
    curtain.style.transform = `scaleX(${1 - 0.84 * open})`;
    scene.style.transformOrigin = `${geom.cx}px ${geom.cy}px`;
    scene.style.transform = `scale(${Math.pow(geom.S, Math.pow(z, 1.35))})`;
    deep.style.opacity = String(z);
    glassbar.style.opacity = hint.style.opacity = String(1 - clamp(p / 0.22));
    veil.style.opacity = String(f);
  }

  function resetStyles(): void {
    lobby.classList.remove('scrubbing');
    geom = null;
    [curtain, scene, bg, deep, glassbar, hint, veil].forEach((n) => n.removeAttribute('style'));
    bg.style.backgroundImage = url;
    deep.style.backgroundImage = url;
  }

  function arrive(): void {
    if (arrived) return;
    arrived = true;
    snow?.destroy();
    lobby.hidden = true;
    body.classList.remove('in-lobby');
    app.classList.add('app-enter');
    scrollTo(0, 0);
    cb.onEnter();
  }

  function step(now: number): void {
    const dt = Math.min(100, last ? now - last : 16.7);
    last = now;
    if (dragging) progress = target;
    else if (auto) progress = Math.min(1, progress + dt / 1500);
    else progress += (target - progress) * (1 - Math.pow(0.62, dt / 16.7));
    if (!auto && Math.abs(target - progress) < 0.003) progress = target;
    render();
    if (progress >= 1) {
      looping = false;
      last = 0;
      arrive();
      return;
    }
    if (progress <= 0 && target <= 0 && !auto) {
      looping = false;
      last = 0;
      resetStyles();
      return;
    }
    if (!auto && !dragging && progress === target) {
      looping = false;
      last = 0;
      return;
    }
    requestAnimationFrame(step);
  }

  function kick(): void {
    if (arrived) return;
    if (!geom) measure();
    clearTimeout(idleTimer);
    // let go partway: past halfway carries you in, otherwise ease back out
    idleTimer = window.setTimeout(() => {
      if (auto || arrived || dragging) return;
      target = target > 0.5 ? 1 : 0;
      if (!looping) {
        looping = true;
        requestAnimationFrame(step);
      }
    }, 260);
    if (!looping) {
      looping = true;
      requestAnimationFrame(step);
    }
  }

  const nudge = (d: number) => {
    if (auto || arrived) return;
    target = clamp(target + d);
    kick();
  };

  function enter(): void {
    if (auto || arrived) return;
    auto = true;
    clearTimeout(idleTimer);
    if (!geom) measure();
    if (!looping) {
      looping = true;
      requestAnimationFrame(step);
    }
  }

  lobby.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      nudge((e.deltaY * (e.deltaMode === 1 ? 32 : 1)) / 1100);
    },
    { passive: false },
  );

  let y0: number | null = null;
  let t0 = 0;
  lobby.addEventListener(
    'touchstart',
    (e) => {
      if ((e.target as HTMLElement).closest('button, a')) return;
      y0 = e.touches[0].clientY;
      t0 = target;
    },
    { passive: true },
  );
  lobby.addEventListener(
    'touchmove',
    (e) => {
      if (y0 === null || auto || arrived) return;
      e.preventDefault();
      const d = (y0 - e.touches[0].clientY) / (innerHeight * 0.75);
      if (Math.abs(d) < 0.01 && !geom) return;
      dragging = true;
      target = clamp(t0 + d);
      kick();
    },
    { passive: false },
  );
  lobby.addEventListener('touchend', () => {
    y0 = null;
    if (dragging) {
      dragging = false;
      target = target > 0.5 ? 1 : 0;
      kick();
    }
  });

  addEventListener('keydown', (e) => {
    if (lobby.hidden) return;
    const onMachine = e.target === machine;
    if (['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && e.target === body)) {
      e.preventDefault();
      nudge(0.34);
    } else if (['ArrowUp', 'PageUp'].includes(e.key)) {
      e.preventDefault();
      nudge(-0.34);
    } else if (onMachine && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      enter();
    }
  });

  machine.addEventListener('click', enter);
  byId('enterBtn').addEventListener('click', enter);
}
