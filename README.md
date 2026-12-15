# HomiGo assets

Photos used by the HomiGo hotel booking prototype, served via jsDelivr:

`https://cdn.jsdelivr.net/gh/mattzaim/homigo-ai@main/<file>.webp`

## Design source

`design/` holds the HomiGo app prototype source from Claude Design: `App.dc.html` (the working app), `Showcase.dc.html` (framed phone view) and `canvas.json`.

Live prototype: https://homigo-ai-cd-564668bbd6.netlify.app

## Deploy

This repo is a ready-to-deploy static site: no build step, no dependencies.

- **Netlify:** Add new site → Import from Git → pick this repo. Build command: none. Publish directory: `.` (already set in `netlify.toml`).
- **Vercel:** New Project → import this repo → Framework preset: *Other*, no build command, output directory: `.`.
- **GitHub Pages:** Settings → Pages → Deploy from branch → `main` / root.
- **Local:** `npx serve .` (open the printed URL; opening `index.html` as a file won't load the design).

`index.html` shows the app in an iPhone frame that scales to the browser. It loads `design/App.dc.html` through a small runtime in `runtime/dc-runtime.js` (React 18 from unpkg), so editing `design/App.dc.html` updates the site on the next deploy.
