import type { Theme } from './types';
import { christmas } from './christmas';

/**
 * Every seasonal theme lives in its own file and is registered here.
 * Adding Diwali later = write `diwali.ts` (palette, copy, lobby art, strip painters) and add it to this list.
 */
export const THEMES: Theme[] = [christmas];
export const DEFAULT_THEME = christmas;

function inWindow(t: Theme, d: Date): boolean {
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  const from = t.window.from[0] * 100 + t.window.from[1];
  const to = t.window.to[0] * 100 + t.window.to[1];
  return from <= to ? md >= from && md <= to : md >= from || md <= to; // windows may wrap the new year
}

/** ?theme=id wins; otherwise the theme whose date window contains today; otherwise the default. */
export function resolveTheme(now = new Date(), search = location.search): Theme {
  const forced = new URLSearchParams(search).get('theme');
  const byId = THEMES.find((t) => t.id === forced);
  if (byId) return byId;
  return THEMES.find((t) => inWindow(t, now)) ?? DEFAULT_THEME;
}

/** Push a theme's palette and copy into the page. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.dataset.theme = theme.id;
  for (const [k, v] of Object.entries(theme.palette)) root.style.setProperty(`--${k}`, v);

  document.title = theme.copy.title;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.themeColor);
  document.querySelector('meta[name="description"]')?.setAttribute('content', theme.copy.description);

  document.querySelectorAll<HTMLElement>('[data-copy]').forEach((el) => {
    const v = (theme.copy as Record<string, string | string[]>)[el.dataset.copy!];
    if (typeof v === 'string') el.textContent = v;
  });
}
