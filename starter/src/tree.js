import * as THREE from "three";
import { COLORS, LIGHT_DIR, makeCelMaterial } from "./palette.js";

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeBranchSegment(p0, p1, r0, r1, material) {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  const geom = new THREE.CylinderGeometry(r1, r0, len, 6, 1);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(p0).add(p1).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

/**
 * Builds the cherry blossom tree:
 * - Gently leaning dark-brown trunk with 4 clean curved main limbs
 * - Soft, rounded, overlapping voxel-shell blossom lobes (STEP = 0.092) that break up flat slabs
 *   into fluffy pixel-art clouds while detaching cube by cube during shedding.
 */
export function createCherryTree(treeX = -2.35) {
  const group = new THREE.Group();
  group.position.set(treeX, 0, 0);

  const barkMat = makeCelMaterial({
    light: COLORS.barkLight,
    mid: COLORS.barkMid,
    shadow: COLORS.barkShadow,
  });

  // Gently leaning trunk & root flare
  const trunkGroup = new THREE.Group();
  const rootBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 0.12, 7), barkMat);
  rootBase.position.set(0, 0.06, 0);
  trunkGroup.add(rootBase);

  const p0 = new THREE.Vector3(0.0, 0.06, 0.0);
  const p1 = new THREE.Vector3(0.18, 0.68, 0.04);
  const p2 = new THREE.Vector3(0.02, 1.34, -0.02);
  trunkGroup.add(makeBranchSegment(p0, p1, 0.175, 0.140, barkMat));
  trunkGroup.add(makeBranchSegment(p1, p2, 0.140, 0.112, barkMat));

  // 4 clean curved main limbs with gentle lean
  const branches = [
    // Left sweeping curved branch (exposed cleanly during 3.75s shedding)
    [p2, new THREE.Vector3(-0.52, 1.82, 0.10), 0.088, 0.054],
    [new THREE.Vector3(-0.52, 1.82, 0.10), new THREE.Vector3(-1.12, 2.16, 0.18), 0.054, 0.028],
    // Central tall gently leaning branch
    [p2, new THREE.Vector3(-0.04, 2.06, -0.05), 0.082, 0.048],
    [new THREE.Vector3(-0.04, 2.06, -0.05), new THREE.Vector3(-0.18, 2.52, -0.08), 0.048, 0.026],
    // Upper-right curved branch
    [p2, new THREE.Vector3(0.46, 1.90, -0.10), 0.076, 0.044],
    [new THREE.Vector3(0.46, 1.90, -0.10), new THREE.Vector3(0.66, 2.40, -0.16), 0.044, 0.025],
    // Sweeping lower-right branch
    [new THREE.Vector3(0.10, 1.18, 0.03), new THREE.Vector3(0.76, 1.76, 0.12), 0.080, 0.048],
    [new THREE.Vector3(0.76, 1.76, 0.12), new THREE.Vector3(1.36, 2.02, 0.18), 0.048, 0.026],
  ];

  for (const [a, b, r0, r1] of branches) {
    trunkGroup.add(makeBranchSegment(a, b, r0, r1, barkMat));
  }
  group.add(trunkGroup);

  // Soft, rounded, genuinely fluffy overlapping cloud lobes (high ry/rx ratio — NO flat pancake slabs!)
  const clouds = [
    { cx: -0.18, cy: 2.74, cz: 0.00, rx: 0.88, ry: 0.72, rz: 0.82 }, // fluffy rounded upper crown
    { cx: -0.96, cy: 2.26, cz: 0.10, rx: 0.68, ry: 0.54, rz: 0.64 }, // round overhanging left lobe
    { cx: -0.46, cy: 2.16, cz: -0.18, rx: 0.64, ry: 0.50, rz: 0.58 }, // soft inner-left round puff
    { cx: 0.64, cy: 2.32, cz: 0.04, rx: 0.72, ry: 0.58, rz: 0.66 },  // round mid-right lobe
    { cx: 1.36, cy: 2.00, cz: 0.12, rx: 0.42, ry: 0.34, rz: 0.38 },  // cute round far-right tip puff
    { cx: 0.16, cy: 2.24, cz: 0.30, rx: 0.58, ry: 0.46, rz: 0.54 },  // round front-center puff
    { cx: -0.08, cy: 2.38, cz: -0.36, rx: 0.62, ry: 0.48, rz: 0.54 }, // round back-center puff
  ];

  // Finer voxel grid (0.092) gives soft, fluffy pixel-art cloud edges instead of blocky horizontal slabs
  const STEP = 0.092;
  const rand = seededRandom(20261227);
  const occupied = new Set();
  const rawVoxels = [];
  const keyOf = (ix, iy, iz) => `${ix},${iy},${iz}`;

  for (let ix = -22; ix <= 22; ix++) {
    for (let iy = 16; iy <= 40; iy++) {
      for (let iz = -13; iz <= 13; iz++) {
        const x = ix * STEP;
        const y = iy * STEP;
        const z = iz * STEP;

        const h = Math.sin(ix * 12.9898 + iy * 78.233 + iz * 37.719) * 43758.5453;
        const jitter = (h - Math.floor(h) - 0.5) * 0.08;

        let bestCloud = null;
        let bestDist = 999;
        for (const c of clouds) {
          const dx = (x - c.cx) / c.rx;
          const dy = (y - c.cy) / c.ry;
          const dz = (z - c.cz) / c.rz;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + jitter;
          if (d < bestDist) {
            bestDist = d;
            bestCloud = c;
          }
        }
        if (bestDist <= 1.0) {
          occupied.add(keyOf(ix, iy, iz));
          rawVoxels.push({ ix, iy, iz, x, y, z, cloud: bestCloud });
        }
      }
    }
  }

  // Keep only exposed shell voxels (at least one 6-neighbor empty)
  const dirs = [
    [1, 0, 0], [-1, 0, 0],
    [0, 1, 0], [0, -1, 0],
    [0, 0, 1], [0, 0, -1],
  ];
  const shellVoxels = rawVoxels.filter((v) =>
    dirs.some(([dx, dy, dz]) => !occupied.has(keyOf(v.ix + dx, v.iy + dy, v.iz + dz)))
  );

  // Deterministically cap to ~1,950 voxels if needed so vortex/burst/sphere/reform densities stay crisp
  const targetMax = 1950;
  const keepRatio = shellVoxels.length > targetMax ? targetMax / shellVoxels.length : 1.0;

  const petalHomes = [];
  const norm = new THREE.Vector3();

  for (let i = 0; i < shellVoxels.length; i++) {
    if (keepRatio < 1.0 && ((i * 2654435761) >>> 0) / 4294967296 > keepRatio) continue;
    const v = shellVoxels[i];
    norm.set(
      (v.x - v.cloud.cx) / v.cloud.rx,
      (v.y - v.cloud.cy) / v.cloud.ry,
      (v.z - v.cloud.cz) / v.cloud.rz
    ).normalize();

    const ndl = norm.dot(LIGHT_DIR);
    const heightBias = THREE.MathUtils.clamp((v.y - 1.85) / 1.60, 0, 1) * 0.24;
    const shade = ndl + heightBias + (rand() - 0.5) * 0.09;

    let hex;
    if (shade > 0.54) hex = COLORS.pinkHighlight;
    else if (shade > 0.04) hex = COLORS.pinkLight;
    else if (shade > -0.34) hex = COLORS.pinkMid;
    else hex = COLORS.pinkShadow;

    // Shedding order: +X side (facing the character, screen-left at t=3.75s) detaches FIRST!
    const shedOrder = THREE.MathUtils.clamp((1.72 - v.x) / 3.35, 0, 1);

    petalHomes.push({
      home: new THREE.Vector3(treeX + v.x, v.y, v.z),
      color: new THREE.Color(hex),
      voxelSize: STEP * 1.18, // Slight overlap keeps rounded lobes lush & solid with zero pinholes
      shedOrder,
      seed: rand(),
      strand: petalHomes.length % 3,
      angle0: rand() * Math.PI * 2,
      heightSlot: rand(),
    });
  }

  return {
    group,
    petalHomes,
    treeX,
    voxelStep: STEP,
  };
}
