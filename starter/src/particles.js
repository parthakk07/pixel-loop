import * as THREE from "three";
import { COLORS, makeCelMaterial } from "./palette.js";

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Instanced voxel-petal particle system:
 * - At rest (0..3.05s & 12..16s), cubes sit at their exact voxel-shell canopy home coordinates.
 * - 3.05..4.55s: Left half of canopy opens up exposing branches, pouring a wide stream to the character.
 * - 4.55..7.05s: Tight, cohesive 3-coil tornado/heart funnel wrapping around the lifted tumbling character.
 * - 7.05..7.45s: Radial dandelion burst with solid pink circular core + spaced deep-rose radial rays.
 * - 7.45..8.28s: Hollow spherical ring around the bare tree & low crouched character, red cap at top apex.
 * - 8.28..9.38s: Staggered rain into a wide flat oval petal carpet on the floor.
 * - 9.38..12.0s: Large billowing cloud rising continuously from the ground into the bare branches.
 */
export function createPetalSystem(petalHomes, treeX = -2.35) {
  const count = petalHomes.length;
  const geom = new THREE.BoxGeometry(1, 1, 1);
  const mat = makeCelMaterial({
    light: COLORS.pinkLight,
    mid: COLORS.pinkMid,
    shadow: COLORS.pinkShadow,
    useInstanceColor: true,
    flatUnlit: true,
  });

  const mesh = new THREE.InstancedMesh(geom, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  // Camera-facing circular pink core behind the character during the radial burst (7.05..7.45s)
  const coreMat = makeCelMaterial({
    light: COLORS.pinkMid,
    mid: COLORS.pinkMid,
    shadow: COLORS.pinkMid,
    flatUnlit: true,
  });
  const burstCore = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), coreMat);
  burstCore.visible = false;

  const puffGroup = new THREE.Group();

  const deepBurstColor = new THREE.Color(COLORS.pinkBurstDeep);
  const midBurstColor = new THREE.Color(COLORS.pinkShadow);

  // Precompute 68 discrete ray directions so the radial burst has crisp, spaced-out streaks like f_030.jpg
  const RAY_COUNT = 68;
  const rayDirs = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let r = 0; r < RAY_COUNT; r++) {
    const ry = 1 - (r / (RAY_COUNT - 1)) * 2;
    const rr = Math.sqrt(Math.max(0, 1 - ry * ry));
    const rt = golden * r;
    rayDirs.push(new THREE.Vector3(Math.cos(rt) * rr, ry, Math.sin(rt) * rr));
  }

  const meta = petalHomes.map((p, i) => {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const sphereDir = new THREE.Vector3(Math.cos(theta) * rad, y, Math.sin(theta) * rad);

    // Snapped ray direction with slight organic spread for spaced dandelion burst rays
    const ray = rayDirs[i % RAY_COUNT];
    const burstDir = ray.clone().lerp(sphereDir, 0.14).normalize();

    // Wide flat oval floor carpet spanning from past the trunk base across and around the character!
    const trailT = Math.pow(p.seed, 0.78);
    const trailX = THREE.MathUtils.lerp(treeX - 0.45, 4.10, trailT);
    const zNoise = Math.sin(i * 12.9898) * 0.5 + Math.cos(i * 78.233) * 0.5;
    const trailZ = zNoise * (0.62 + 0.68 * Math.sin(trailT * Math.PI));

    const burstColor = p.color.clone().lerp(i % 2 === 0 ? deepBurstColor : midBurstColor, 0.60);

    mesh.setColorAt(i, p.color);
    return {
      ...p,
      sphereDir,
      burstDir,
      burstColor,
      floorPos: new THREE.Vector3(trailX, 0.032 + (i % 4) * 0.006, trailZ),
    };
  });
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();
  const pos = new THREE.Vector3();
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const radialQuat = new THREE.Quaternion();
  const curColor = new THREE.Color();
  const camDir = new THREE.Vector3();

  function vortexPos(m, u, cx, out) {
    const h = m.heightSlot;
    const compress = smoothstep(6.55, 7.05, u);
    // Tight, unmistakable heart/tornado funnel: pointed tip at bottom, widening smoothly in 3 crisp coils,
    // with a gentle heart-like curl near the top rim!
    const heartFlare = Math.pow(h, 1.15) * 1.92 * (1.0 - 0.14 * smoothstep(0.84, 1.0, h));
    const coneR = THREE.MathUtils.lerp(0.14 + heartFlare, 0.34 + h * 0.85, compress);
    const strandAngle = (m.strand * Math.PI * 2) / 3;
    // Tight ribbon width so coils clearly read as swirling funnel bands rather than a scattered cloud
    const bandSpread = (m.seed - 0.5) * 0.22;
    const swirl = h * 10.4 + strandAngle - u * 6.8 + bandSpread;
    const wallThickness = Math.sin(m.angle0 * 3.0) * 0.08;
    const r = Math.max(0.10, coneR + wallThickness);
    const y = THREE.MathUtils.lerp(0.32 + h * 2.48, 0.72 + h * 1.85, compress);
    out.set(cx + Math.cos(swirl) * r, y, Math.sin(swirl) * r);
  }

  function update(u, charX, camera) {
    const burstCenterY = 1.66;
    const sphereCenterX = -0.52; // Places bare tree right-of-center and crouched character low-left!
    const sphereCenterY = 1.84;

    // Show & orient the solid pink circular core cleanly behind the character during the radial burst
    if (u >= 7.05 && u < 7.45) {
      const p = smoothstep(7.05, 7.30, u);
      const fadeOut = 1.0 - smoothstep(7.35, 7.45, u);
      const s = (0.28 + 0.78 * (1 - Math.pow(1 - p, 2.2))) * fadeOut;
      burstCore.visible = s > 0.02;
      if (camera) {
        camDir.subVectors(camera.position, tmpA.set(charX, burstCenterY, 0)).normalize();
        burstCore.position.set(charX, burstCenterY, 0).addScaledVector(camDir, -0.32);
        burstCore.lookAt(camera.position);
      } else {
        burstCore.position.set(charX, burstCenterY, -0.32);
      }
      burstCore.scale.set(s, s, 1);
    } else {
      burstCore.visible = false;
    }

    const burstTint = smoothstep(7.05, 7.18, u) * (1.0 - smoothstep(7.36, 7.50, u));

    for (let i = 0; i < count; i++) {
      const m = meta[i];
      let sx = m.voxelSize;
      let sy = m.voxelSize;
      let sz = m.voxelSize;
      let orientRadial = false;
      let atHome = false;

      if (u < 3.05 || u >= 12.0) {
        pos.copy(m.home);
        atHome = true;
      } else if (u < 4.55) {
        // Directional shedding: left ~35% opens cleanly exposing the bare branch while right 65% stays intact;
        // detached petals fall as a light, airy diagonal sprinkle toward the character (never a dense clump on them)
        const delay = Math.pow(m.shedOrder, 0.76) * 1.18 + m.seed * 0.14;
        const p = smoothstep(3.04 + delay, 4.18 + delay * 0.42, u);
        if (p <= 0.001) {
          pos.copy(m.home);
          atHome = true;
        } else {
          vortexPos(m, u, charX, tmpB);
          const spreadX = (Math.sin(m.angle0 * 3.1)) * 0.65;
          const spreadY = (Math.cos(m.angle0 * 2.7)) * 0.62;
          const midX = THREE.MathUtils.lerp(m.home.x, charX - 0.25, 0.48) + spreadX;
          const midY = THREE.MathUtils.lerp(m.home.y, 1.55, 0.42) + spreadY;
          const midZ = THREE.MathUtils.lerp(m.home.z, 0, 0.45) + (m.seed - 0.5) * 0.95;
          const inv = 1 - p;
          pos.set(
            inv * inv * m.home.x + 2 * inv * p * midX + p * p * tmpB.x,
            inv * inv * m.home.y + 2 * inv * p * midY + p * p * tmpB.y,
            inv * inv * m.home.z + 2 * inv * p * midZ + p * p * tmpB.z
          );
          // Hide 1/3 of mid-flight shedding petals briefly around 3.75s so the stream reads as a light airy sprinkle
          const sprinkleMask = (u < 4.10 && i % 3 === 0) ? 0.001 : 1.0;
          const flightSize = THREE.MathUtils.lerp(m.voxelSize, 0.048, smoothstep(0.0, 0.18, p)) * sprinkleMask;
          sx = sy = sz = flightSize;
        }
      } else if (u < 7.05) {
        // Tight swirling heart/tornado funnel
        vortexPos(m, u, charX, pos);
        sx = sy = sz = 0.060;
      } else if (u < 7.45) {
        // Explosive radial burst: spaced deep-rose rays outside the solid pink core
        const p = smoothstep(7.05, 7.36, u);
        const ease = 1 - Math.pow(1 - p, 2.1);
        vortexPos(m, 7.05, charX, tmpA);
        const burstR = (0.88 + Math.pow(m.seed, 0.65) * 1.24) * ease;
        tmpB.set(charX, burstCenterY, 0).addScaledVector(m.burstDir, burstR);
        pos.lerpVectors(tmpA, tmpB, Math.min(1, p * 1.65));
        if (i % 3 === 0) {
          // Hide 1/3 of outer streaks so clean white gaps separate the radial rays like f_030.jpg
          sx = sy = sz = 0.001;
        } else {
          const streak = Math.sin(p * Math.PI) * 5.0;
          sx = 0.048;
          sy = 0.056 * (1.0 + streak);
          sz = 0.048;
          orientRadial = true;
        }
      } else if (u < 8.28) {
        // Crisp hollow spherical ring centered at (-0.35, 1.84) enclosing bare tree + crouched character
        const p = smoothstep(7.45, 7.70, u);
        const r = THREE.MathUtils.lerp(1.88, 2.00, p) * (0.96 + m.seed * 0.08);
        tmpA.set(charX, burstCenterY, 0).addScaledVector(m.burstDir, 0.88 + Math.pow(m.seed, 0.65) * 1.24);
        tmpB.set(sphereCenterX, sphereCenterY, 0).addScaledVector(m.sphereDir, r);
        pos.lerpVectors(tmpA, tmpB, p);
        sx = sy = sz = (i % 4 === 0) ? 0.001 : 0.052;
      } else if (u < 9.38) {
        // Staggered rain into a fuller wide floor carpet + soft low falling dome around the bent character at 9.00s
        const isDome = (i % 3 === 0);
        const late = isDome ? 0.42 : 0.0;
        const delay = (1.0 - (m.sphereDir.y * 0.5 + 0.5)) * 0.18 + m.seed * 0.24 + late;
        const p = smoothstep(8.18 + delay * 0.52, 8.74 + delay * 0.68, u);
        const r = 2.00 * (0.96 + m.seed * 0.08);
        tmpA.set(sphereCenterX, sphereCenterY, 0).addScaledVector(m.sphereDir, r);
        if (isDome) {
          // Soft low dome of petals still drifting down right over the carpet & bent character
          const domeY = (1.0 - p) * (0.45 + m.seed * 0.75);
          pos.set(
            THREE.MathUtils.lerp(tmpA.x, m.floorPos.x, Math.min(1, p * 1.15)),
            m.floorPos.y + domeY,
            THREE.MathUtils.lerp(tmpA.z, m.floorPos.z, Math.min(1, p * 1.15))
          );
        } else {
          pos.lerpVectors(tmpA, m.floorPos, p);
          // Slight mound height in the carpet around the character
          const distChar = Math.abs(m.floorPos.x - charX);
          pos.y += Math.max(0, 1.0 - distChar / 2.2) * 0.07 * m.seed + Math.sin(p * Math.PI) * 0.12 * m.seed;
        }
        sx = sy = sz = 0.054;
      } else {
        // Large continuous billowing cloud rising FROM THE GROUND up into the bare branches!
        // Stagger from right (+X behind character) to left (-X near trunk base) so at t=10.75s
        // a continuous plume connects the floor right up into the branches!
        // Wide stagger so at t=10.75s petals span continuously from the floor (p~0.02..0.22)
        // through the dense rising cloud in front of the kneeling caster (p~0.25..0.55)
        // all the way up into the top bare branches (p~0.55..0.85)!
        const delay = m.seed * 0.92;
        const p = smoothstep(9.92 + delay * 0.92, 11.08 + delay * 0.52, u);
        // Sweep any petals right of the character forward into the ground zone between trunk & caster
        const sweepIn = smoothstep(9.38, 10.35, u);
        const startX = THREE.MathUtils.lerp(m.floorPos.x, Math.min(m.floorPos.x, charX + 0.18), sweepIn);
        const midX = THREE.MathUtils.lerp(charX - 0.12, treeX + 0.65, 0.25 + (Math.sin(m.angle0 * 2.3) * 0.5 + 0.5) * 0.65);
        const midY = THREE.MathUtils.lerp(0.55, 2.75, Math.cos(m.angle0 * 1.9) * 0.5 + 0.5);
        const midZ = (Math.sin(m.angle0 * 4.1)) * 0.72;
        const inv = 1 - p;
        pos.set(
          inv * inv * startX + 2 * inv * p * midX + p * p * m.home.x,
          inv * inv * m.floorPos.y + 2 * inv * p * midY + p * p * m.home.y,
          inv * inv * m.floorPos.z + 2 * inv * p * midZ + p * p * m.home.z
        );
        const reformSize = THREE.MathUtils.lerp(0.056, m.voxelSize, smoothstep(0.75, 1.0, p));
        sx = sy = sz = reformSize;
        if (p >= 0.995) atHome = true;
      }

      dummy.position.copy(pos);
      if (atHome) {
        dummy.rotation.set(0, 0, 0);
      } else if (orientRadial) {
        radialQuat.setFromUnitVectors(up, m.burstDir);
        dummy.quaternion.copy(radialQuat);
      } else {
        dummy.rotation.set(u * 2.2 + m.angle0, u * 1.8 + m.seed * 6, m.angle0);
      }
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      if (burstTint > 0.001) {
        curColor.copy(m.color).lerp(m.burstColor, burstTint);
        mesh.setColorAt(i, curColor);
      } else {
        mesh.setColorAt(i, m.color);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }

  return { mesh, burstCore, puffGroup, update };
}
