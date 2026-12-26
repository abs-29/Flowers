# Herbarium of Light

A living botanical atlas: ten original mathematically modeled flowers in a two-page, animated book. Every bloom is generated at runtime from geometry, not a photograph, video, or downloaded 3D model.

## Run locally

No dependencies, npm installation, or build process are required. Serve this folder with a static web server:

```sh
python -m http.server 8000
```

Open http://localhost:8000 in a current browser with WebGL enabled. The project can also be hosted directly on GitHub Pages, Vercel (Other framework, no build command, root output directory), or any static hosting service. Deployment is not required to run the source locally.

## Explore

- Turn the paper leaf using Previous, Next, the folded corner, arrow keys, or horizontal swipe.
- Open the Index to jump to any flower.
- Replay bloom, pause or resume, or switch between glyph-textured and smooth botanical rendering.
- Use the URL fragment (e.g. `#lotus`) to bookmark a flower.
- Move the pointer over the plate for a subtle interactive camera angle.
- Reduced-motion system settings disable continuous motion and animated page turns.

## Chapters

Rose · Lily · Sunflower · Sakura · Lavender · Tulip · Daisy · Orchid · Peony · Lotus

## Architecture

- `index.html`: semantic two-page book and controls
- `styles.css`: editorial responsive layout, paper/spine detail, 3D page turning
- `chapters.js`: distinct species, palette, arrangement and original chapter text
- `renderer.js`: custom WebGL mesh generation, petal/leaf/stem/seed geometry, shader-based growth, perspective, lighting, generated ASCII texture, and Canvas atmosphere
- `app.js`: book state, navigation, keyboard/swipe, index, controls and accessibility
- `REFERENCE_ANALYSIS.md`: independent technical review and implementation notes
- `tests/geometry.cjs`: 10-species CPU mesh validation

```sh
node tests/geometry.cjs
```

## Creative reference

The educational reference was [diamondart.dev / @halilcolak.dev](https://www.tiktok.com/@halilcolak.dev) and the creator's [public code catalog](https://halilcolak.com/kaynak-kodlar). The catalog exposes static-frame Python artwork and explains the animation concepts. This website is a separate, original JavaScript/WebGL implementation with new flower geometry, visual composition, colors, typography, interaction, and text. No creator files, videos, artwork, source code, or music are bundled.

WebGL is preferred for the full shaded artwork. Browsers without WebGL use an animated Canvas 2D point-cloud renderer. No network services, analytics, fonts, images, or audio are loaded by the website.
