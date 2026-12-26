# Reference analysis

The TikTok profile displayed 14 posts (thumbnails and captions reviewed). The creator's source catalog contained 18 project entries; all 18 public code viewers were inspected, including source structure and technical descriptions. The catalog explicitly describes the published Python code as **single-frame visual versions**, not complete 15-second animation programs. This is a technical and visual-reference audit, not a claim that every TikTok video was played start-to-finish or that the downloaded scripts were executed.

| Reference entry | General technique observed | Independent implementation direction |
|---|---|---|
| Lantern tulips | Cupped petals, inner illumination, translucent material | Chalice-like mesh with warm tones |
| Ember roses | Layered petals, depth shadows, spark trails | Original radial rosette and floating motes |
| Lavender bouquet | Whorled tiny florets, spiral distribution, bending stems | Separate helical stem-floret construction |
| Sunflower bouquet | Radial petals and golden-angle disc | Independent phyllotactic seed geometry |
| Starlit roses | Layered petal profiles, curve-based stems | Distinct flower composition and bloom timing |
| Lily of the valley | Revolved bell geometry, internal light | Shape-dependent shading principle |
| Butterfly blossoms | Repeated floral forms and point-cloud depth | Depth-tested geometric forms |
| Luminous peonies | Overlapping petals, additive light and rim effects | Ruffled original concentric meshes |
| Peony bouquet | Layered shell surfaces, local fold shadows | Nested petal shells |
| Daisy bouquet | Radial narrow petals and seed pattern | Separate slender petal/amber-disc arrangement |
| Ribbon heart | Curve sampling, luminous ribbon edges | Smooth curves for plants and paper motion |
| Kokina bouquet | Clustered geometry, spheres, particles | Distributed small geometry and seeded air particles |
| Opal tulips | Smooth surfaces and changing edge colors | Color palette interpolation and rim lighting |
| Moonlit sakura | Five petals with a tip notch | Independent notched radial flowers |
| Tulip bouquet | Polynomial-like petal profiles, point depth | Parametric cup geometry |
| Glowing lilies | Curved six-petal forms, veins, brightness | Sixfold surface and stamen arrangement |
| Love heart | Mathematical 3D projection and text placement | A generated glyph texture on 3D floral surfaces |
| Lily bouquet | Depth-aware floral grouping and camera projection | Original multi-flower composition and pointer camera |

## Browser implementation

The engine samples parametric surfaces into triangle meshes, calculates normals, and projects geometry through a custom WebGL shader. An independent closed-to-open mapping and per-part delay make stems and petals grow over time. Glyph rendering uses a generated text texture instead of reproducing external art. A separate Canvas layer draws seeded moving motes. Page turns use a static copy of the outgoing image; geometry preparation and GPU uploads are outside the flip. The live frame loop is paused, and both sides of the leaf are prepared before the CSS transform begins.

References: https://www.tiktok.com/@halilcolak.dev and https://halilcolak.com/kaynak-kodlar


## Revision 2 — playback and visual audit

Revisited actual muted TikTok playback rather than relying only on thumbnails or published static code:

- Rose bouquet: bright contour tracing and sparks, then overlapping colored petals, shadowed recessed centers, folded wrapping and tied ribbon; mature image presented on a fine screen-space ASCII grid.
- Lily: long curling petals, pale luminous surfaces, visible veins and filament tips; atmospheric motion around the emerging stems.
- Lavender: many separate stalks, dense small florets and particle assembly, with a distinct bouquet silhouette.

These observations informed original surfaces, a time-dependent contour-to-material shader, a screen-aligned glyph grid, higher-density petal/seed/floret geometry, original folds and ribbon, and seeded atmospheric light motion. Actual frame samples were reviewed, not complete end-to-end reproductions of every video. No source code, assets, or music from the creator are included.

Performance investigation: the earlier renderer synchronously generated and uploaded the next scene during a page turn, and performed synchronous PNG serialization. The revision builds the scene in a separate worker, preloads neighbors, transfers buffers, captures a canvas copy before starting the turn, freezes the renderer during the CSS transform, and activates the new scene after the transform completes.
