import { developPixels, grainPixels, type LookParams, type RGB } from '../core/pixels';

export type PixelJob =
  | { id: number; kind: 'develop'; buffer: ArrayBuffer; size: number; look: LookParams; fadeTo: RGB; seed: number }
  | { id: number; kind: 'grain'; buffer: ArrayBuffer; w: number; h: number; look: LookParams; seed: number };

const ctx = self as unknown as {
  onmessage: ((e: MessageEvent<PixelJob>) => void) | null;
  postMessage(message: unknown, transfer: Transferable[]): void;
};

ctx.onmessage = (e) => {
  const job = e.data;
  const data = new Uint8ClampedArray(job.buffer);
  if (job.kind === 'develop') developPixels(data, job.size, job.look, job.fadeTo, job.seed);
  else grainPixels(data, job.w, job.h, job.look, job.seed);
  ctx.postMessage({ id: job.id, buffer: job.buffer }, [job.buffer]);
};
