// Runs the heavy pixel passes off the main thread, with an inline fallback.
import { developPixels, grainPixels, type LookParams, type RGB } from './pixels';

type Resolver = { resolve: (b: ArrayBuffer) => void; reject: (e: unknown) => void };

let worker: Worker | null | undefined;
let seq = 0;
const pending = new Map<number, Resolver>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    const w = new Worker(new URL('../workers/pixels.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<{ id: number; buffer: ArrayBuffer }>) => {
      const p = pending.get(e.data.id);
      if (p) {
        pending.delete(e.data.id);
        p.resolve(e.data.buffer);
      }
    };
    w.onerror = (err) => {
      worker = null; // fall back to inline from now on
      pending.forEach((p) => p.reject(err));
      pending.clear();
    };
    worker = w;
  } catch {
    worker = null;
  }
  return worker;
}

function post(msg: Record<string, unknown>, buffer: ArrayBuffer): Promise<ArrayBuffer> | null {
  const w = getWorker();
  if (!w) return null;
  const id = ++seq;
  return new Promise<ArrayBuffer>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    w.postMessage({ ...msg, id, buffer }, [buffer]);
  });
}

/** Returns developed RGBA bytes for a square photo. */
export async function developImage(img: ImageData, look: LookParams, fadeTo: RGB, seed: number): Promise<Uint8ClampedArray<ArrayBuffer>> {
  const size = img.width;
  // Copy so a failed worker attempt can still fall back to the original bytes.
  const copy = img.data.slice().buffer;
  const job = post({ kind: 'develop', size, look, fadeTo, seed }, copy);
  if (job) {
    try {
      return new Uint8ClampedArray(await job);
    } catch {
      /* fall through to inline */
    }
  }
  const d = img.data.slice();
  developPixels(d, size, look, fadeTo, seed);
  return d;
}

export async function grainImage(img: ImageData, look: LookParams, seed: number): Promise<Uint8ClampedArray<ArrayBuffer>> {
  const copy = img.data.slice().buffer;
  const job = post({ kind: 'grain', w: img.width, h: img.height, look, seed }, copy);
  if (job) {
    try {
      return new Uint8ClampedArray(await job);
    } catch {
      /* fall through to inline */
    }
  }
  const d = img.data.slice();
  grainPixels(d, img.width, img.height, look, seed);
  return d;
}
