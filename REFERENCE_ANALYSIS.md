# Vol. III Engineering & Video-Reveal Synthesis

## 1. Multi-Act Procedural Reveal Pipeline (`geometry.js` + `renderer.js`)
- **Act I (Drawing & Atmosphere):** Stems (`kind=1`), pleated paper cones (`kind=3`), and satin ribbons (`kind=4`) draw progressively along `vUv.x` with a Gaussian comet spark (`growSpark`). Species-specific opening cues (Full Moon for Sakura, Kraft/Blush cones for Sunflower/Peony, shooting heart ribbons for Orchid, swirling floret galaxy for Lavender, frozen crystal water for Lotus) set the scene first.
- **Act II (Neon Lace Wireframe):** Petals (`kind=0`) unfurl first with near-black velvet interiors and crisp luminous `edge + tip + fresnel` lace contours.
- **Act III (Radial Velvet Ignition & Thaw/Vortex):** A glowing radial wavefront (`fillFront`) floods from root to tip, igniting subsurface core glow (`uCoreColor`), fine veins, opalescence, or Lotus's bottom-to-top golden thaw seam.

## 2. Flexible 3D Book Page-Flip Physics (`pageflip.js`)
- Uses constant arc-length integration across 26×16 grid segments anchored at the spine (`x=0, z=0`) so paper width stays invariant (`1.000`) with zero stretching or table clipping (`z >= 0`).
- Diagonal corner phase skew lifts the outer bottom corner first like a real thumb turn, while a dedicated shadow pass projects soft lift, landing, and spine-crease shadows onto the underlying spread.
