# Herbarium of Light — Volume VIII
An original interactive living atlas in a cream archival book. Ten original, detailed reference artworks with scene-specific GPU image-space movement, plus ten interactive 3D WebGL studies. All art assets are local; no external runtime libraries or artwork downloads.

## Run
```sh
python -m http.server 8000
node tests/geometry.cjs
node tests/v6.cjs
```
Open http://localhost:8000. All ten deep links are retained.

## Vol. VIII — Pixel Atelier
- Each source pixel has its own deterministic 16-bit landing time and destination. Visible particles retain the source RGB and move along smooth GPU trajectories, then the aligned source texel appears only at its own arrival time.
- Artwork-specific object regions give the stems, petals, leaves, moon, koi anatomy, wings, tail, tentacles, branches and accessories different assembly schedules. The environment resolves last. Regions are authored image-space masks, not independently modeled photoreal 3D objects.
- An 8.4-second reversible timeline and worker-generated metadata. Full-size frames track every source pixel, with a density cap on moving sprites on narrow screens; dark/background pixels are resolved by the per-pixel map. Reduced motion bypasses construction; a 2D fallback uses the same map.
- Individual styles replay their own construction. Turning a chapter resumes playback and starts a fresh build, even after the previous plate was scrubbed. The original 3D Bloom is preserved.
- Run `node tests/v8.cjs` (requires ImageMagick) to verify the actual decoded image RGB, mapping, timing, and individual region counts for all fourteen source assets.

## Vol. VII — Cinematic reference foundation
- Uses the actual ten concept-art panels from the earlier visual specification, extracted without retouching and encoded as local WebP assets. The default Cinematic mode preserves their proportions, photographic detail, and composition, with a dark palette-matched matte.
- Per-plate image-space motion fields: rose breathing/ribbon, lily and rippling water, koi ring/deformation and aquatic shimmer, moonflower glow, jellyfish bell/tentacles, phoenix feather flex/embers, sakura breeze, lavender stalk sway, butterfly wing flex/iridescence, lotus/pond ripples.
- This photo-based mode is an animated 2.5D image study; it is not a freely rotatable photoreal 3D mesh. Drag pans and zooms the artwork. 3D Bloom retains the original orbiting meshes. Velvet, ASCII and Crystal Lace are reference-image studies, with the four original style examples used where they match Rose and Moonflower. Other chapters derive their style from the same detailed image using shader-based tone, glyph and edge/lattice rendering.
- Page curl captures the reference plate; index thumbnails use the original images. Image textures and VBOs are bounded, and reduced motion suppresses ambient displacement.

## Vol. VI foundation
- Reworked geometry across all ten chapters: overlapping crimson rose shells and cloth; thin recurved spider lily, rounded anthers; common fish-space longitudinal deformation and onset for koi body, tail, fins and face; continuous fivefold moonflower trumpet; translucent blend-pass jellyfish; anatomical phoenix and layered wings; woody sakura branch; varied lavender micro-florets and linen tie; overlapping articulated Morpho wings/segmented body; slit lily pads and separated koi paths.
- Controlled species-dependent lighting, micro-scale shading, cavity contrast, iridescence, selective glows, persistent gold thaw, designed scene-specific backgrounds and atmospheric motion.
- Default Artist’s Cut combines a trace with material reveal; three previous modes remain.
- Responsive editorial book, accessible timeline with Home/End, precise scrub with pause, keyboard camera, reset, artwork focus view, mobile Field Notes, stage and chapter shortcuts, index thumbnails. First trace uses geometry-derived preview, visited index uses captured living plate; showcase stops when manually navigating or scrubbing.
- Desktop curved page deformation on a static GPU grid and reusable texture allocations, idle paper/geometry snapshot preparation, bounded VBO/CPU caches, adaptive DPR sampling, reduced-motion preference, paused camera redraw. Mobile uses a lightweight perspective turn, not full desktop book curl.

## Controls
- Drag artwork or focus and use arrow keys to orbit; + / - or Ctrl/Shift + wheel to zoom; 0/double-click/reset button to reset.
- Previous/Next, page dots, index, desktop edge drag; swipe mobile paper (artwork drag is separate).
- Focus timeline: Arrow keys, Page Up/Down, Home/End scrub; pause and Resume.
- Outside interactive controls: Left/Right turns pages, Home/End first/last, R replay, M mode, Space pause.
- Reduced-motion preference starts at mature artwork; use the controls to inspect without forced auto-motion.

The target is smooth 60 FPS on capable hardware; adaptive resolution helps slower GPUs, but no universal FPS guarantee is made. Static geometry/contract tests are not substitutes for device-specific WebGL frame-time measurements.
