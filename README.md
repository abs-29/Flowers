# Herbarium of Light · Volume X
A browser-native living botanical book. The primary artwork is **procedural 3D particle sculpture**, not an image reveal.

- Ten original parametric chapter meshes, independent petals, stems, leaves, fins, tentacles, feathers and wings.
- Barycentric samples of the 3D mesh and UV-axis filaments, each with an independent launch and landing time; lighted normals, orbit perspective, coherent deformation, and GPU particle sprites.
- The Rose Atelier uses 32 independently curled petals, complete 3D boundary rims, branching leaf veins and a progressive depth-shaded geometric underlayer to prevent rear particles ghosting through front petals.
- Real-time shape animation persists after the construction, including koi swimming, jellyfish pulses, wingbeats and plant sway.
- Particle Sculpture, 3D Bloom, ASCII, Velvet and Crystal Lace rendering modes use geometry. No source image, raster mask or photo texture participates in the live art. Older reference assets remain archived in the repository.
- Workers generate geometry and particles; nearby plates are cached; adaptive density/resolution and a reduced-motion/static state are supported.
- CSS/Canvas book with curved page turns, keyboard, timeline, replay, mobile navigation, full screen and index.

Run: `python3 -m http.server 8000`, then open `http://localhost:8000`.
Geometry validation: `node tests/geometry.cjs`; particle validation: `node tests/v9.cjs`.
