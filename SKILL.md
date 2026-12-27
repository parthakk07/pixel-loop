---
name: pixel-loop
description: Build pixel-art / voxel 3D web animations with Three.js inspired by the "Carried Away" cherry-blossom diorama: low-res nearest-neighbor pixel rendering, flat 3-4 band cel shading on pure white, soft fading floor reflections, quantized 3D voxel-shell foliage that detaches into instanced cube particles, orbiting camera, and a seamless loop. Use when the user asks for pixel-art 3D, voxel 3D, low-res cel-shaded 3D, or a particle-choreographed Three.js scene.
---

# Carried Away 3D — Pixel / Voxel 3D Animation Skill

Recreate and adapt the **pixel-art 3D voxel diorama** look: chunky square pixels, a 4-band flat-shaded limited palette, a pure white void with soft vertical floor reflections (no horizon or floor line), a quantized 3D voxel-shell canopy that breaks apart into instanced cube particles, a slim articulated voxel character, and a seamless looping orbit.

## When to use this skill

- The user wants a **pixel-art 3D** or **voxel 3D** Three.js animation with crisp square pixels and flat cel shading.
- The user wants a **white-background diorama** with soft fading ground reflections and no visible floor plane.
- The user wants **particle-choreographed foliage or voxels** (shedding, vortex funnel, radial burst, hollow sphere, floor carpet, and reforming canopy) in a seamless loop.
- The user wants to adapt the *Carried Away* cherry-blossom loop to a new theme (autumn maple, golden ginkgo, snow pine, cyber-neon tree, etc.).

## Starter & scaffolding

Create a fresh project in any folder:

```bash
python3 scripts/new-project.py ./my-voxel-scene
cd my-voxel-scene
python3 -m http.server 8000
```

Open `http://localhost:8000`. Everything runs offline using the vendored `vendor/three.module.js` (Three.js r169, MIT).

For deterministic frame capture at any timestamp `t` (in seconds):

```
http://localhost:8000/?t=7.25
```

Controls: `Space` pause/resume, `R` restart loop, `P` toggle pixel resolution (`180p / 240p / 360p`), `1–9` jump to key choreography beats.

## Core visual recipe (do not break these)

1. **Low-res pixel buffer + nearest-neighbor upscale**
   - Render the WebGL canvas at `internalHeight = 180` (maintaining viewport aspect ratio), `antialias: false`, `setPixelRatio(1)`.
   - Style the canvas with `width: 100%; height: 100%; image-rendering: pixelated;` so every pixel stays razor-sharp.
2. **4-band flat cel shading with explicit sRGB output**
   - Use a custom `ShaderMaterial` (`src/palette.js`) with `uColorHighlight`, `uColorLight`, `uColorMid`, `uColorShadow` and a fixed directional key light (`normalize(vec3(-0.55, 0.78, 0.35))`).
   - Three.js converts hex `THREE.Color` values from sRGB to linear; custom `ShaderMaterial` outputs directly to the framebuffer, so always encode `pow(max(col, 0.0), vec3(1.0 / 2.2))` in the fragment shader or colors will look muddy and dark.
   - For the voxel-shell canopy and detached cube petals, set `useInstanceColor: true` and `flatUnlit: true` so each voxel keeps its crisp pre-baked 4-band palette shade with zero smooth shading gradients.
3. **Quantized 3D voxel-shell canopy (not smooth ellipsoids)**
   - Never use smooth `IcosahedronGeometry` or `SphereGeometry` lobes for the blossom canopy.
   - Sculpt asymmetric cloud volumes on a quantized 3D integer grid (`STEP = 0.092`) with subtle deterministic edge jitter, then keep only **exposed shell voxels** (voxels with at least one empty 6-neighbor) so every cube contributes to the chunky stepped pixel silhouette (~1,950 shell cubes).
   - Assign each shell voxel one of 4 cherry-pink palette tones (`pinkHighlight`, `pinkLight`, `pinkMid`, `pinkShadow`) from its local cloud normal and height, and render the entire canopy + detached particles in a **single `InstancedMesh` of `BoxGeometry(1,1,1)` cubes** so the canopy literally disassembles cube by cube.
4. **Two-pass vertical floor reflection on pure white**
   - Keep `scene.background = null` and `renderer.autoClear = false`.
   - Clear to pure white (`#ffffff`), flip `worldGroup.scale.y = -1` with `uReflect = 1.0` (fading to white with depth `-vWorldPos.y`), render Pass 1, call `renderer.clearDepth()`, restore `worldGroup.scale.y = 1` with `uReflect = 0.0`, and render Pass 2.
   - Setting `scene.background` would overwrite Pass 1 on Pass 2 — keep it `null`.
5. **Slim articulated voxel character**
   - Keep the silhouette slim and faithful: dark indigo robe (`robeLight/Mid/Shadow`), pale cream shirt front strip, warm brown skin, dark hair, bright red cap/hood (detachable for vortex/burst/hollow-ring beats), thin flush red neck scarf (no oversized backpack), and a thin wooden wand.
6. **Choreography & seamless 32s loop**
   - Orbit the camera continuously at 3 full revolutions per 32 seconds (`angle = (t / 32) * 3 * 2π`), low eye-level `y = 1.08`, `lookAt(0, 1.50, 0)`.
   - Key beats in each 16s half-cycle:
     - `0.0–3.2s`: Character walks toward the tree under the full voxel canopy.
     - `3.2–4.55s`: Directional shedding — voxels detach from the left/right edges and stream across to the character.
     - `4.55–7.05s`: 3-ribbon swirling tornado funnel of square petals lifting and tumbling the character, cap detached above.
     - `7.05–7.45s`: Explosive radial dandelion burst — a camera-aligned flat pink circular core (`CircleGeometry`) behind the character (who faces the camera in a crisp raised-arms V-pose) surrounded by 68 spaced deep-rose radial ray streaks.
     - `7.45–8.28s`: Crisp hollow spherical ring of petals around the bare tree; character crouches low on the ground while the red cap floats at the top apex.
     - `8.28–9.38s`: Staggered petal rain settling into a wide flat floor carpet with the character standing inside it.
     - `9.38–12.0s`: Large billowing cloud rising from the ground in front of the kneeling character back into the exact voxel-shell home positions, restoring the canopy cleanly (resetting instance colors to the pastel palette).

## Verification workflow

Always verify visually in headless Chrome against key beats:

```bash
python3 scripts/screenshot.py ./my-voxel-scene --out ./verify-shots
```

To generate side-by-side comparisons against reference frames:

```bash
python3 scripts/screenshot.py ./my-voxel-scene --out ./compare --compare-dir /path/to/reference-frames
```

Inspect the rendered screenshots directly before finishing. Check:
- Chunky stepped voxel silhouette on the canopy (no smooth spheres/ellipsoids)
- Soft fading floor reflections visible beneath tree, character, and floor carpet
- Character proportions (slim robe, red cap, no stray blocks)
- Distinct beats at `0.00s`, `1.50s`, `3.75s`, `5.50s`, `7.25s`, `8.00s`, `9.00s`, `10.75s`, `12.00s`
- Clean pastel colors restored at `12.00s` (no stuck burst tint)

## Reference guides

- `reference/pixel-3d-pipeline.md` — Low-res pixel buffer, sRGB cel shader, and two-pass floor reflection setup.
- `reference/voxel-and-character.md` — Quantized 3D voxel-shell canopy construction, branching trunk, slim character rig, and theme swaps.
- `reference/choreography.md` — Exact timestamps, camera orbit math, and particle state transitions for the 32s seamless loop.
