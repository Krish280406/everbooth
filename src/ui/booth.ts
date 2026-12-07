import { CAMERA_MESSAGES, CameraError, openCamera, squareFrom, waitForFrame } from '../core/camera';
import { LOOK_KEYS, cssFilter, defaultLook, loadLook, matchPreset, saveLook } from '../core/look';
import type { LookParams } from '../core/pixels';
import { deliver } from '../core/share';
import { SnowField } from '../core/snow';
import { renderStory, renderStrip } from '../core/strip';
import type { Theme } from '../themes/types';

const SHOTS = 4;
const PX = 1080;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function el<T extends HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`missing #${id}`);
  return e as T;
}

export function createBooth(theme: Theme) {
  const video = el<HTMLVideoElement>('video');
  const startBtn = el<HTMLButtonElement>('start');
  const camErr = el('camErr');
  const idle = el<HTMLButtonElement>('idle');
  const countEl = el('count');
  const flashEl = el('flash');
  const tally = el('tally');
  const bar = el('bar');
  const statusEl = el('status');
  const result = el('result');
  const stripImg = el<HTMLImageElement>('strip');
  const lookEl = el('look');
  const fadeLayer = el('fadeLayer');
  const grainEl = el('grain');
  const presetsEl = el('presets');

  const state = {
    busy: false,
    stream: null as MediaStream | null,
    shots: [] as HTMLCanvasElement[],
    strip: null as HTMLCanvasElement | null,
    blob: null as Blob | null,
  };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- copy that depends on the theme ----------
  const headline = el('headline');
  headline.replaceChildren(...theme.copy.headline.map((line) => Object.assign(document.createElement('span'), { textContent: line })));
  el('howto').replaceChildren(
    ...theme.copy.howto.map((t) => {
      const li = document.createElement('li');
      const star = document.createElement('i');
      star.textContent = '✰';
      li.append(star, t);
      return li;
    }),
  );

  // ---------- look: one set of numbers drives the live preview (CSS) and the saved photos (pixels) ----------
  const look: LookParams = loadLook(theme);
  const sliders = [...document.querySelectorAll<HTMLInputElement>('[data-k]')];

  for (const [id, p] of Object.entries(theme.look.presets)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.preset = id;
    b.textContent = p.label;
    b.addEventListener('click', () => {
      Object.assign(look, p.values);
      applyLook();
    });
    presetsEl.append(b);
  }

  function applyLook(): void {
    lookEl.style.filter = cssFilter(look);
    fadeLayer.style.opacity = String(look.fade / 100);
    grainEl.style.opacity = String((look.grain / 100) * 0.45);
    sliders.forEach((s) => (s.value = String(look[s.dataset.k as keyof LookParams])));
    const match = matchPreset(theme, look);
    presetsEl.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === match)));
    saveLook(theme, look);
  }
  sliders.forEach((s) =>
    s.addEventListener('input', () => {
      const k = s.dataset.k as keyof LookParams;
      if (LOOK_KEYS.includes(k)) look[k] = Number(s.value);
      applyLook();
    }),
  );
  el('resetLook').addEventListener('click', () => {
    Object.assign(look, defaultLook(theme));
    applyLook();
  });
  applyLook();

  // ---------- live snow on the viewfinder ----------
  const snow = new SnowField(el<HTMLCanvasElement>('snowfall'), () => look.fx / 100);
  snow.start();

  // ---------- camera ----------
  function camFail(msg: string): void {
    camErr.textContent = msg;
    camErr.hidden = false;
  }
  async function startCamera(): Promise<boolean> {
    camErr.hidden = true;
    try {
      state.stream = await openCamera();
      video.srcObject = state.stream;
      await video.play().catch(() => {});
      await waitForFrame(video);
      idle.hidden = true;
      return true;
    } catch (e) {
      camFail(CAMERA_MESSAGES[e instanceof CameraError ? e.kind : 'other']);
      return false;
    }
  }
  idle.addEventListener('click', () => !state.stream && startCamera());

  // ---------- capture ----------
  function fillBar(ms: number): void {
    bar.style.transition = 'none';
    bar.style.width = '0';
    void bar.offsetWidth;
    bar.style.transition = `width ${ms}ms linear`;
    bar.style.width = '100%';
  }
  function resetRun(): void {
    state.shots = [];
    bar.style.transition = 'none';
    bar.style.width = '0';
    tally.textContent = `1/${SHOTS}`;
    countEl.textContent = '';
    statusEl.textContent = '';
  }
  function lock(on: boolean): void {
    state.busy = on;
    startBtn.disabled = on;
    document.querySelectorAll<HTMLButtonElement | HTMLInputElement>('#adjust button, #adjust input').forEach((b) => (b.disabled = on));
  }
  function retrigger(node: HTMLElement, cls: string): void {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  async function run(): Promise<void> {
    if (state.busy) return;
    if (!state.stream && !(await startCamera())) return;
    lock(true);
    resetRun();
    if (matchMedia('(max-width: 820px)').matches) {
      document.querySelector('.stage')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    }
    try {
      await sleep(700);
      for (let i = 0; i < SHOTS; i++) {
        tally.textContent = `${i + 1}/${SHOTS}`;
        fillBar(2400);
        for (const n of [3, 2, 1]) {
          countEl.textContent = String(n);
          retrigger(countEl, 'pop');
          await sleep(800);
        }
        countEl.textContent = '';
        state.shots.push(squareFrom(video, video.videoWidth, video.videoHeight, PX, true));
        retrigger(flashEl, 'go');
        await sleep(900);
      }
      await showStrip();
    } catch {
      camFail('Something went wrong while developing your strip. Please try again.');
    } finally {
      statusEl.textContent = '';
      lock(false);
    }
  }
  startBtn.addEventListener('click', run);

  el<HTMLInputElement>('files').addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement;
    const files = [...(input.files ?? [])].slice(0, SHOTS);
    input.value = '';
    if (!files.length || state.busy) return;
    lock(true);
    resetRun();
    camErr.hidden = true;
    const urls: string[] = [];
    try {
      const imgs = await Promise.all(
        files.map(
          (f) =>
            new Promise<HTMLImageElement>((res, rej) => {
              const img = new Image();
              const u = URL.createObjectURL(f);
              urls.push(u);
              img.onload = () => res(img);
              img.onerror = () => rej(new Error('image'));
              img.src = u;
            }),
        ),
      );
      for (let i = 0; i < SHOTS; i++) {
        const im = imgs[i % imgs.length];
        state.shots.push(squareFrom(im, im.naturalWidth, im.naturalHeight, PX, false));
      }
      await showStrip();
    } catch {
      camFail('One of those photos couldn’t be opened. Try different ones.');
    } finally {
      urls.forEach((u) => URL.revokeObjectURL(u));
      statusEl.textContent = '';
      lock(false);
    }
  });

  // ---------- result ----------
  async function showStrip(): Promise<void> {
    statusEl.textContent = 'developing your strip…';
    const canvas = await renderStrip(state.shots, look, theme);
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.93));
    state.strip = canvas;
    state.blob = blob;
    if (stripImg.src) URL.revokeObjectURL(stripImg.src);
    stripImg.src = URL.createObjectURL(blob);
    result.hidden = false;
    result.scrollTop = 0;
    document.body.classList.add('viewing');
    retrigger(stripImg, 'print');
    el('save').focus({ preventScroll: true });
  }

  function closeResult(): void {
    result.hidden = true;
    document.body.classList.remove('viewing');
    resetRun();
    startBtn.focus({ preventScroll: true });
  }

  el('save').addEventListener('click', () => state.blob && deliver(state.blob, `${theme.copy.shareName}-${Date.now()}.jpg`));
  el<HTMLButtonElement>('story').addEventListener('click', async (e) => {
    if (!state.strip) return;
    const btn = e.currentTarget as HTMLButtonElement;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'making it…';
    try {
      await deliver(await renderStory(state.strip, theme), `${theme.copy.shareName}-story-${Date.now()}.jpg`);
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  });
  el('again').addEventListener('click', () => {
    closeResult();
    if (state.stream) void run();
  });
  result.addEventListener('click', (e) => e.target === result && closeResult());
  document.addEventListener('keydown', (e) => e.key === 'Escape' && !result.hidden && closeResult());

  return {
    /** called when the lobby journey ends (or immediately when there is no lobby) */
    open: () => void startCamera(),
  };
}
