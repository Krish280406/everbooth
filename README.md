# EverBooth

A tiny photo booth that lives in the browser and dresses up for every season.
v1 ships the **Christmas** theme: a lit-up vintage booth lobby, a four-shot camera session, and a keepsake photo strip with garland, snow caps and film grain.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview
```

Camera access needs HTTPS or `localhost`. Deep link straight to the camera with `/#take`; force a theme with `?theme=christmas`.

## How it works

| Piece | Where |
|---|---|
| Lobby journey (parallax, curtain, scroll/swipe zoom into the doorway) | `src/ui/lobby.ts`, `src/styles/lobby.css` |
| Booth session (camera, countdown, 4 shots, upload fallback, result) | `src/ui/booth.ts` |
| Look engine: one set of numbers drives the live CSS preview **and** the saved pixels | `src/core/look.ts`, `src/core/pixels.ts` |
| Heavy pixel work off the main thread, with inline fallback | `src/core/compute.ts`, `src/workers/pixels.worker.ts` |
| Strip + story renderer (1000x4000 and 1080x1920 canvases) | `src/core/strip.ts` |
| Snowfall: animated on the viewfinder, frozen into saved photos | `src/core/snow.ts` |
| Themes | `src/themes/` |

## Adding a season (Diwali, Holi, New Year...)

1. Copy `src/themes/christmas.ts` to `src/themes/diwali.ts` and change the palette, copy, presets and date `window`.
2. Write its art in a `diwali.art.ts`: lobby scene SVG, booth dressing SVG, and the strip painters (`paintBack`, `paintFront`).
3. Register it in `src/themes/index.ts`. The page picks a theme by date window, or `?theme=<id>`.

Nothing else in the app knows which season it is.

## Deploy

Static site, no environment variables needed. `vercel.json` sets the camera Permissions-Policy and long-lived asset caching. On Vercel the social-preview URLs are filled in from `VERCEL_PROJECT_PRODUCTION_URL` at build time (override with `SITE_URL`).

## Roadmap

- v2: public wall (Supabase Storage + Postgres + edge functions), hearts, report button, admin takedown
- Auto-switching themes through the year
