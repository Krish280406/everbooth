export type CameraErrorKind = 'unsupported' | 'denied' | 'notfound' | 'busy' | 'other';

export class CameraError extends Error {
  constructor(public kind: CameraErrorKind) {
    super(kind);
  }
}

export const CAMERA_MESSAGES: Record<CameraErrorKind, string> = {
  unsupported: 'This browser can’t open the camera, but you can use 4 photos instead.',
  denied: 'Camera access is blocked. Allow it in your browser settings, or use 4 photos instead.',
  notfound: 'Couldn’t find a camera. You can use 4 photos instead.',
  busy: 'Your camera is busy in another app. Close it and try again, or use 4 photos instead.',
  other: 'The camera wouldn’t start. Try again, or use 4 photos instead.',
};

export async function openCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError('unsupported');
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1440 }, height: { ideal: 1080 } },
      audio: false,
    });
  } catch (e) {
    const name = (e as DOMException)?.name;
    if (name === 'NotAllowedError' || name === 'SecurityError') throw new CameraError('denied');
    if (name === 'NotFoundError' || name === 'OverconstrainedError') throw new CameraError('notfound');
    if (name === 'NotReadableError' || name === 'AbortError') throw new CameraError('busy');
    throw new CameraError('other');
  }
}

export function stopStream(s: MediaStream | null): void {
  s?.getTracks().forEach((t) => t.stop());
}

/** Resolves once the video has real frames (videoWidth > 0). */
export function waitForFrame(video: HTMLVideoElement, timeoutMs = 5000): Promise<void> {
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    const tick = () => {
      if (video.videoWidth > 0 && video.readyState >= 2) return resolve();
      if (performance.now() - t0 > timeoutMs) return reject(new CameraError('other'));
      requestAnimationFrame(tick);
    };
    tick();
  });
}

/** Centre-crop any image source to a square canvas. */
export function squareFrom(src: CanvasImageSource, sw: number, sh: number, px: number, mirror: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d')!;
  const k = Math.max(px / sw, px / sh);
  const w = sw * k;
  const h = sh * k;
  if (mirror) {
    g.translate(px, 0);
    g.scale(-1, 1);
  }
  g.drawImage(src, (px - w) / 2, (px - h) / 2, w, h);
  return c;
}
