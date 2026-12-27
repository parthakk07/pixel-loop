# Voxel-Shell Canopy, Trunk & Character Rig

## 1. Quantized 3D voxel-shell canopy (why not ellipsoids)

Smooth `IcosahedronGeometry` or `SphereGeometry` lobes look like soft mushroom caps with curved edges. To get the authentic chunky pixel-cluster look:

1. Define 5–7 asymmetric cloud volumes (tall upper-left crown, overhanging left cloud, lower-left pad, sloping mid-right cloud, far-right tip puff, plus front/back center fills).
2. Rasterize those volumes onto a 3D integer grid (`STEP = 0.092`) with subtle deterministic per-voxel edge jitter so edges break organically in pixel steps.
3. Filter to **exposed shell voxels** (keep only voxels where at least one of the 6 orthogonal neighbors is empty). This keeps the count lean (~1,950 exposed shell cubes) while making every voxel contribute to the outer silhouette.
4. Pre-bake each voxel's palette color from its local cloud normal and vertical height into 4 cherry-pink bands (`pinkHighlight`, `pinkLight`, `pinkMid`, `pinkShadow`), plus a deeper rose `pinkBurstDeep` tint for the radial burst beat.
5. Render the entire canopy AND all flying petals in a **single `InstancedMesh(BoxGeometry(1,1,1))`**. At rest, each cube sits at its exact `home` coordinate scaled to `STEP * 1.06`. During shedding, individual cubes shrink to petal scale (`0.058`) and fly away, leaving crisp pixel gaps in the canopy.

## 2. Branching voxel-style trunk

Build the bare tree from tapered low-segment `CylinderGeometry` limbs (6 radial segments) positioned so the trunk has a gentle organic bend and 4 clean curved main limbs (8 segments total, max height ~2.55 so the bare tree sits cleanly inside the hollow ring) that stay cleanly visible when the canopy detaches during the vortex, burst, hollow sphere, and floor carpet beats.

## 3. Slim articulated character

Build the figure from slim box primitives with simple group pivots:
- **Legs** (pivoted at hip `y = 0.39`): slim dark indigo boxes (`0.16 × 0.45 × 0.135`).
- **Robe / torso**: dark indigo tunic (`0.23 × 0.36 × 0.27`) with a narrow cream shirt strip on the front (`-X`) and a thin flush red neck scarf collar + short back ribbon — **no bulky backpack**.
- **Head**: warm brown skin box with dark hair cap at the back.
- **Detachable red cap**: built as its own `THREE.Group` so `character.update()` can reparent it between `headGroup` and `worldGroup` when the cap lifts off in the vortex, floats at the top of the hollow ring (`t = 8.00s`), and drops back onto the character's head.
- **Arms & wand**: slim articulated boxes pivoted at the shoulders; the left hand holds a thin wooden wand raised during the burst V-pose and the reform sweep.

## 4. Adapting to a new theme

To reskin the diorama while preserving the look, edit only `COLORS` in `src/palette.js` and optionally the cloud offsets in `src/tree.js`:
- **Autumn maple**: highlight `#ffd27d`, light `#f2934b`, mid `#d65a31`, shadow `#9c2f24`, burst deep `#7a1d1d`.
- **Golden ginkgo**: highlight `#fff3a8`, light `#f6d55c`, mid `#dfb02f`, shadow `#b07d16`.
- **Winter snow pine**: highlight `#ffffff`, light `#d9eef7`, mid `#9fc6db`, shadow `#6b96b3`.
