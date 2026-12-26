# Herbarium of Light — Vol. II

A living, GPU-accelerated botanical atlas featuring **ten procedural 3D luminous flowers** inside an interactive editorial book. Every petal, vein, seed disc, satin ribbon, and light atmosphere is generated mathematically in real time with WebGL shaders—zero external 3D models, videos, images, or build steps required.

## Run locally

Serve this directory with any static HTTP server:

```sh
python -m http.server 8000
```

Open `http://localhost:8000` in a modern browser with WebGL enabled. Ready for instant static deployment on **GitHub Pages** or **Vercel**.

## What's New in Vol. II

- **Locked 60/120 FPS WebGL Engine:** Removed artificial frame throttling, added vertex-shader pre-bloom clipping, pre-uploaded persistent GPU VBO caching (instant `<0.1 ms` chapter swaps), and adaptive DPR scaling.
- **Quarter-Resolution Filmic Bloom Pipeline:** Multi-pass separable Gaussian glow + ACES filmic tone mapping for radiant petals, neon ASCII highlights, and velvet shadow preservation.
- **Zero-Lag 3D Page Turns:** Replaced dynamic DOM cloning with a single persistent, compositor-only GPU 3D turning leaf (`transform` + `opacity` sweep) and lightweight pre-allocated canvas capture.
- **10 Distinct Species Shaders & Atmospheres:**
  - **Rose & Peony:** Subsurface warm core glow, sunlit rim highlights, and orbiting luminous silk threads.
  - **Lily:** Traveling bioluminescent vein pulses from throat to petal tips.
  - **Sunflower:** High-efficiency phyllotactic diamond seed disc, kraft wrap, and converging golden pollen swarm.
  - **Sakura:** Rising textured Full Moon backdrop, moonlit pleated wrap, violet satin bow, and tumbling 3D petal storm.
  - **Lavender:** GPU spiral vortex assembly (`FLY_SPIN`) whirling hundreds of lilac florets onto bending stalks.
  - **Tulip:** Dynamic opalescent pearlescent iridescence and organic breathing chalice motion.
  - **Daisy:** Living day-to-dusk moving golden-hour light pool with champagne satin bow.
  - **Orchid:** Flowing luminous magenta silk ribbons with traveling light pulses behind bilateral blooms.
  - **Lotus:** Crystalline frost-to-warm-gold shader alchemy with rotating 6-arm snowflakes and concentric water ripples.
- **Interactive Gallery Controls:**
  - **3 Visual Shader Modes:** High-DPI 16-level **ASCII**, smooth **Silk**, and glowing **Contour**.
  - **Interactive 3D Orbit & Zoom:** Drag anywhere on the plate to orbit in 3D, scroll to zoom, double-click to reset.
  - **Bloom Timeline Scrubber:** Scrub freely between `TRACING`, `UNFURLING`, `RADIANCE`, and `FULL BLOOM`.
  - **Showcase Mode:** Hands-free exhibition tour automatically stepping through all 10 plates.
  - **Keyboard Shortcuts:** `←` / `→` to turn pages, `Space` to pause, `R` to replay, `M` to cycle shader modes.

## Validation

```sh
node tests/geometry.cjs
```
