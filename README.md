# Herbarium of Light — Vol. III

A living, GPU-accelerated botanical atlas featuring **ten procedural 3D luminous flowers** inside an interactive hardcover book with a **real-time WebGL flexible curved 3D page-flip engine**.

## Run locally

```sh
python -m http.server 8000
```

Open `http://localhost:8000` in a modern browser with WebGL enabled. Ready for instant static deployment on **GitHub Pages** or **Vercel**.

## What's New in Vol. III

- **Video-Authentic Multi-Act Reveal Choreography:**
  - **Progressive Tip-to-Tip Drawing:** Stems, leaves, pleated wrapping paper, and satin ribbon loops physically draw along their curves (`vUv.x`) with a blazing comet leading spark instead of uniformly scaling.
  - **Dark-Interior Neon Lace → Radial Color Flood:** Petals emerge first as razor-sharp dark-interior glowing wireframe lace, followed by a luminous paint wavefront sweeping radially from the heart to the petal tips.
  - **Bespoke 10-Species Reveals:** Staggered hero-first blooms across Rose, Lily, Sunflower (kraft cone first → converging golden pollen swarm), Sakura (rising full moon → twigs → branchwise bloom → front & back petal storm), Lavender (galaxy cloud → `FLY_SPIN` vortex lock-in), Tulip (opalescent iridescence + breathing chalices), Daisy (vertical bud burst + day-to-dusk light pool), Orchid (shooting comet-headed neon silk heart ribbons), Peony (folded blush paper first → 7-layer ruffled unfurling), and Lotus (frozen silver-cyan ice bloom → sweeping golden-rose thaw wave).
  - **Razor-Sharp High-Contrast ASCII Mode:** Deep dark void between luminous terminal characters plus velvety Silk and glowing Contour modes.
- **Truly Realistic 3D Curved Book Page Flip (`pageflip.js`):**
  - Replaced rigid flat CSS `rotateY` slabs with a dedicated **26×16 inextensible flexible WebGL paper mesh**.
  - Features **diagonal bottom-corner lead**, realistic aerodynamic arch & cushioned settling, exact 3D vertex normals, overhead gallery lamp **specular curl sheen**, spine gutter occlusion, and **dynamic soft cast shadows** projected onto the underlying left & right pages.
  - **Interactive Hover Corner Peel** (hover bottom-right corner to lift the real 3D paper corner) and **Physical Drag-to-Turn** (grab either outer edge of the book to curl & flip pages by hand).
