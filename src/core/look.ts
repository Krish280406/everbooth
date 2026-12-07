import type { LookParams } from './pixels';
import type { Theme } from '../themes/types';

export const LOOK_KEYS: (keyof LookParams)[] = ['warmth', 'color', 'bright', 'contrast', 'fade', 'grain', 'fx'];

/** The CSS filter chain that the saved-photo pixel maths mirrors. */
export function cssFilter(l: LookParams): string {
  return `sepia(${l.warmth / 100}) saturate(${l.color / 100}) brightness(${l.bright / 100}) contrast(${l.contrast / 100})`;
}

const storeKey = (themeId: string) => `everbooth.look.${themeId}`;

export function defaultLook(theme: Theme): LookParams {
  return { ...theme.look.presets[theme.look.default].values, fx: theme.look.fxDefault } as LookParams;
}

export function loadLook(theme: Theme): LookParams {
  const base = defaultLook(theme);
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey(theme.id)) || 'null') as Partial<LookParams> | null;
    if (saved) for (const k of LOOK_KEYS) if (typeof saved[k] === 'number') base[k] = saved[k] as number;
  } catch {
    /* storage unavailable: fine */
  }
  return base;
}

export function saveLook(theme: Theme, look: LookParams): void {
  try {
    localStorage.setItem(storeKey(theme.id), JSON.stringify(look));
  } catch {
    /* ignore */
  }
}

/** Which preset (if any) the current sliders exactly match, ignoring the fx slider. */
export function matchPreset(theme: Theme, look: LookParams): string | null {
  for (const [id, p] of Object.entries(theme.look.presets)) {
    const v = p.values;
    if ((Object.keys(v) as (keyof typeof v)[]).every((k) => v[k] === look[k])) return id;
  }
  return null;
}
