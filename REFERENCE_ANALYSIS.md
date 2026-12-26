# Technical Architecture & Reference Synthesis (Vol. II)

This upgrade synthesizes procedural botanical shader, lighting, and choreography techniques observed across ten generative floral animation studies into an original, real-time WebGL + Canvas 2D browser engine:

| Chapter | Signature Visual Effect | GPU / Engine Implementation |
|---|---|---|
| **Rose** | Recessed warm core + silk energy threads | Subsurface radial `uCoreColor` glow + foreground orbiting silk trajectories with glint beads |
| **Lily** | Luminous vein wave propagation | Fragment shader traveling exponential wave modulated by procedural branching veins |
| **Sunflower** | Swirling golden pollen assembling into seed discs | Golden-angle phyllotactic octahedron seeds (`Mesh.gem`) + eased converging pollen swarm |
| **Sakura** | Moonlit translucent bouquet + drifting petal storm | Pre-baked textured Full Moon backdrop + pleated violet wrap + 3D tumbling petal sprite storm |
| **Lavender** | Vortex cloud spiraling into whorled stalks | Per-floret cloud start positions (`aClosed`) + vertex shader `FLY_SPIN` rotational convergence |
| **Tulip** | Opalescent pearlescent sheen + breathing cups | Dynamic 4-stop `opalPalette` fresnel iridescence + sinusoidal vertex chalice expansion |
| **Daisy** | Smooth day-to-dusk moving light pool | Animated key-light direction + world-space exponential light pool interpolating dawn ↔ dusk |
| **Orchid** | Flowing luminous silk ribbons with traveling pulses | Procedural layered heart-ribbon backdrop with exponential traveling glow beads + magenta rim reflection |
| **Peony** | Ruffled blush petals unfolding with warm rim shine | 7-layer ruffled concentric shells + subsurface core bloom + warm linen wrapping |
| **Lotus** | Frost-to-warm-gold alchemy + crystal flakes | Smoothstep shader crossfade between silver-cyan frost crystals and rose-gold core + 6-arm snowflake sprites |

## Performance Engineering

1. **Zero-Lag Animation:** Removed the 29 ms frame cap, disabled `preserveDrawingBuffer`, replaced `ctx.shadowBlur` with pre-baked radial/star/petal/snowflake offscreen sprites, and switched tiny seeds/florets from 32-triangle spheres to 8-triangle octahedrons.
2. **Zero-Lag Page Flip:** Replaced per-turn DOM cloning and `sketchStudy()` redraws with a persistent GPU `#turnLeaf`, pre-uploaded `vboPool` GPU buffers, and compositor-only `rotateY` + lighting-sweep `opacity` keyframes.
