# CHROMA by Signal9 — v0.2

A local-first colour research workspace for the Signal9 creative practice. Built with React, TypeScript and Vite.

## What's new in v0.2 — Colour Intelligence

- Live palette character reading: restrained / balanced / energetic.
- Warm, cool and neutral temperature balance.
- Average saturation and palette tonal range.
- Suggested colour roles based on saturation and relative lightness.
- Pairwise WCAG contrast check, with a clear note that accessibility contrast is a readability reference, not an artistic score.
- Colour-science calculations using sRGB relative luminance and CIE L*a*b* lightness.
- Corrected complementary, split-complementary, triadic, analogous and balanced palette generation.
- Responsive analysis cards designed to fit the existing desktop and mobile interface.

## Existing features

Palette generator, image colour extraction, camera sampling, local IndexedDB palette storage, JSON backup export, and a Wada reference-library placeholder that intentionally contains no unverified historical entries.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
```

## Deploy to GitHub Pages

The included GitHub Actions workflow builds the Vite app and deploys the `dist` directory. The Vite base path is configured for the repository name `chroma-by-signal9`. The workflow intentionally does not enable npm caching because this repository does not currently include a committed lockfile.

## Data and privacy

Palette collections are stored in the browser on the current device using IndexedDB. Image and camera colour sampling run locally in the browser. No image or camera data is uploaded by these features. Export JSON backups from the My Collections tab.

## Colour accuracy note

On-screen colour depends on display calibration, colour profile, brightness and ambient light. HEX values describe sRGB colours; they are not a guarantee of a particular printed result. For print production, use a calibrated workflow and a printer/paper-specific ICC profile.

## Wada reference data

The Wada Library remains an empty, clearly labelled placeholder until historical palette entries can be verified against reliable source reproductions and recorded with provenance. Generated Signal9 palettes must not be presented as original Wada combinations.
