# EverBooth

A tiny photo booth that lives in the browser and dresses up for every season.
Step inside, strike four poses, and get a keepsake photo strip. **Current theme: Christmas.**

**Live:** https://everbooth.vercel.app

## Features

- **Lobby intro:** a Christmas-lit vintage booth. Scroll, swipe or click to pull the curtain and zoom inside.
- **Photo session:** 3-2-1 countdown, 4 shots, flash. You can use 4 photos from your camera roll instead.
- **Film look:** cozy, sepia, b&w and color presets, plus warmth, color, brightness, contrast, fade, grain and snow sliders.
- **Photo strip:** snow-capped frames, garland, holly, tape, light leaks and film grain. Different every time.
- **Save or share:** download the strip, or make a 9:16 story image and share it from your phone.
- **Private by design:** photos are processed in your browser and never uploaded.

## Tech

TypeScript, Vite and plain CSS, with no framework. The strip is drawn on canvas. The pixel-heavy film processing runs in a Web Worker. Hosted on Vercel.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build into dist/
```

The camera needs `localhost` or HTTPS. Add `/#take` to the URL to skip the lobby, or `?theme=christmas` to force a theme.

## Project structure

```
src/
  core/      camera, film look, strip + story renderer, snow, share
  themes/    one file per season: palette, copy, lobby art, strip art
  ui/        lobby and booth screens
  styles/    base, lobby, booth, per-theme CSS
  workers/   pixel processing off the main thread
scripts/     generates the social image and app icon at build time
```

## Adding a season

1. Copy `src/themes/christmas.ts` and `christmas.art.ts`, then change the palette, copy, date window and art.
2. Register the new theme in `src/themes/index.ts`.

The app picks a theme by date window, or by `?theme=<id>`.

## Deploy

Push to GitHub and import the repo in Vercel. It detects Vite, so no settings or environment variables are needed, and every push to `main` redeploys.

## Roadmap

- [x] v1: Christmas booth, strip, save and share
- [ ] v2: public wall (Supabase), hearts and report button
- [ ] More seasons: New Year, Holi, Diwali, and more
- [ ] Auto-switch themes through the year

## Credits

Fonts: [Oswald](https://fonts.google.com/specimen/Oswald) and [Mountains of Christmas](https://fonts.google.com/specimen/Mountains+of+Christmas), via Fontsource.
