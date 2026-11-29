# CHROMA by Signal9

A local-first colour discovery and palette development PWA for Signal9 Studio.

## Current prototype (0.1)
- Responsive interface for desktop and mobile.
- Palette generation using analogous, complementary, split-complementary, triadic and monochromatic relationships.
- Local image colour extraction in the browser.
- Camera capture and local colour extraction (requires HTTPS and camera permission).
- Palette saving in IndexedDB, plus JSON backup export.
- Wada Library placeholder that intentionally distinguishes verified historical source data from illustrative/generated palettes.
- PWA manifest and service worker foundation.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## GitHub Pages deployment

1. Create a GitHub repository named `chroma-by-signal9`.
2. Push this project to the repository's `main` branch.
3. In repository Settings → Pages, choose **GitHub Actions** as the build/deployment source.
4. The included workflow builds and deploys the Vite app to GitHub Pages.
5. After deployment, open the Pages URL on iPhone and Mac. On iPhone use Share → Add to Home Screen; on Mac use the browser's install/add-to-dock option where available.

The Vite base path is configured for a repository named `chroma-by-signal9`. If the repository name changes, update `vite.config.ts` and the deployment path accordingly.

## Architecture

- `src/App.tsx`: application shell and views.
- `src/colour.ts`: colour harmony and image sampling functions.
- `src/db.ts`: IndexedDB persistence.
- `src/styles.css`: responsive visual system.
- `public/manifest.webmanifest`: PWA metadata.
- `public/sw.js`: offline cache foundation.

## Data integrity

The Wada reference library is deliberately empty until we import source-verified records. Generated palettes are never labelled as original Wada combinations. Future records should include volume, plate/page reference, source URL or bibliographic reference, transcription confidence, sampled colour values, and notes about screen/print approximation.

## Roadmap

1. Import verified Wada Volume 1 data and provenance.
2. Add Volume 2 seasonal and historical design records as verified.
3. Add CIELAB conversion and Delta E matching.
4. Improve extraction with clustering, colour prominence and optional region sampling.
5. Add palette editing, moodboards and print-oriented export.
6. Add optional cloud synchronisation only when needed.
