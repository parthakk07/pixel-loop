# Pixel-3D Rendering Pipeline

## 1. Crisp low-resolution pixel buffer

The signature look comes from rendering real 3D geometry into a tiny vertical buffer (`180px` tall) and upscaling with nearest-neighbor filtering:

```js
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
renderer.setPixelRatio(1);
renderer.setClearColor(0xffffff, 1);
renderer.autoClear = false;

function resize() {
  const aspect = window.innerWidth / window.innerHeight;
  const internalH = 180;
  const internalW = Math.max(1, Math.round(internalH * aspect));
  renderer.setSize(internalW, internalH, false);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}
```

CSS on the canvas:

```css
canvas {
  display: block;
  width: 100vw;
  height: 100vh;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}
```

## 2. Custom 4-band cel shader with explicit sRGB encoding

Three.js converts hex colors passed to `new THREE.Color(hex)` from sRGB to linear space. Because `THREE.ShaderMaterial` bypasses Three.js's built-in output encoding, you **must** encode linear back to sRGB in the fragment shader:

```glsl
vec3 srgb = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
```

Two shading modes share the same shader (`src/palette.js`):
- **Stepped cel-shaded meshes** (trunk, branches, character parts): quantize `dot(normalize(vWorldNormal), lightDir)` into 3–4 flat palette bands (`uColorHighlight`, `uColorLight`, `uColorMid`, `uColorShadow`).
- **Flat unlit instanced voxels** (`uUseInstColor = 1.0`, `uFlatUnlit = 1.0`): output each voxel's pre-baked palette color directly without per-face normal shading, so the voxel-shell canopy reads as cohesive pixel-art blossom clusters rather than noisy lit cubes.

## 3. Two-pass vertical floor reflection (no floor plane)

To get soft fading reflections on a pure white void with zero horizon line:
1. Keep `scene.background = null` (never set `scene.background = new THREE.Color(0xffffff)`, or Pass 2 will clear Pass 1's reflection!).
2. Clear the framebuffer once: `renderer.clear(true, true, true)`.
3. **Pass 1 (Reflection)**: Flip `worldGroup.scale.y = -1`, set `uReflect = 1.0` on all cel materials, and switch faces to `THREE.BackSide` (since negative Y scale inverts winding). In the fragment shader, discard fragments with `vWorldPos.y > 0.0` and blend `srgb` toward white based on `depth = -vWorldPos.y`:
   ```glsl
   float depth = max(0.0, -vWorldPos.y);
   float fade = clamp(0.68 + depth * 0.42, 0.68, 1.0);
   if (fade >= 0.995) discard;
   srgb = mix(srgb, vec3(1.0), fade);
   ```
4. Call `renderer.clearDepth()` (depth only — keep the color buffer!).
5. **Pass 2 (Main scene)**: Restore `worldGroup.scale.y = 1`, `uReflect = 0.0`, `THREE.FrontSide`, and render normally.
