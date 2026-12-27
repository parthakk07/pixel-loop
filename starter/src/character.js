import * as THREE from "three";
import { COLORS, makeCelMaterial } from "./palette.js";

/**
 * Articulated pixel-3D figure proportioned to match the source character's height & flared-robe silhouette:
 * - Natural ~0.98 height relative to the 3.4-unit tree (no skinny vertical bar)
 * - Flared dark-indigo robe/cloak, red cap with brim, dark hair, warm skin, flush red scarf, wooden wand
 * - Relaxed idle stance with separated arms/legs & wand so 0.00s & 12.00s read clearly as a person
 */
export function createCharacter() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const capMat = makeCelMaterial({
    light: COLORS.capRed,
    mid: COLORS.capRed,
    shadow: COLORS.capShadow,
  });
  const robeMat = makeCelMaterial({
    light: COLORS.robeLight,
    mid: COLORS.robeMid,
    shadow: COLORS.robeShadow,
  });
  const hairMat = makeCelMaterial({
    light: COLORS.hair,
    mid: COLORS.hair,
    shadow: 0x1e1512,
  });
  const skinMat = makeCelMaterial({
    light: COLORS.skin,
    mid: COLORS.skin,
    shadow: COLORS.skinShadow,
  });
  const shirtMat = makeCelMaterial({
    light: COLORS.shirt,
    mid: COLORS.shirt,
    shadow: 0xd8cec6,
  });
  const wandMat = makeCelMaterial({
    light: COLORS.wand,
    mid: COLORS.wand,
    shadow: COLORS.barkShadow,
  });

  // Compact readable legs (pivoted at hip y = 0.34)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0, 0.34, -0.075);
  const legGeom = new THREE.BoxGeometry(0.145, 0.34, 0.125);
  const lLegMesh = new THREE.Mesh(legGeom, robeMat);
  lLegMesh.position.y = -0.17;
  leftLeg.add(lLegMesh);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0, 0.34, 0.075);
  const rLegMesh = new THREE.Mesh(legGeom, robeMat);
  rLegMesh.position.y = -0.17;
  rightLeg.add(rLegMesh);
  bodyPivot.add(rightLeg);

  // Flared dark-indigo Robe / Torso (wider at hem than shoulders so profile reads as a person, not a bar!)
  const torso = new THREE.Group();
  torso.position.set(0, 0.34, 0);
  bodyPivot.add(torso);

  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.27), robeMat);
  hips.position.set(0.015, 0.02, 0);
  torso.add(hips);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.25), robeMat);
  chest.position.set(0, 0.24, 0);
  torso.add(chest);

  // Subtle cream shirt accent on front (-X toward tree)
  const frontShirt = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.075), shirtMat);
  frontShirt.position.set(-0.108, 0.25, 0);
  torso.add(frontShirt);

  // Red scarf collar + flush red back cloak-scarf accent
  const scarfCollar = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.075, 0.24), capMat);
  scarfCollar.position.set(0.0, 0.39, 0);
  torso.add(scarfCollar);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.16), capMat);
  scarfTail.position.set(0.115, 0.24, 0);
  torso.add(scarfTail);

  // Head (warm brown skin + dark hair on back/crown)
  const head = new THREE.Group();
  head.position.set(-0.01, 0.43, 0);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.185, 0.185), skinMat);
  skull.position.y = 0.092;
  head.add(skull);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.155, 0.195), hairMat);
  hairBack.position.set(0.045, 0.105, 0);
  head.add(hairBack);

  // Bold Red Cap with clear forward brim (detachable world-space holder)
  const cap = new THREE.Group();
  const capDome = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.095, 0.215), capMat);
  capDome.position.set(0, 0.048, 0);
  cap.add(capDome);
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.038, 0.185), capMat);
  capBrim.position.set(-0.12, 0.016, 0);
  cap.add(capBrim);
  const capHolder = new THREE.Group();
  capHolder.add(cap);

  // Articulated arms
  const armGeom = new THREE.BoxGeometry(0.10, 0.28, 0.10);
  const handGeom = new THREE.BoxGeometry(0.075, 0.072, 0.075);

  const leftArm = new THREE.Group();
  leftArm.position.set(0, 0.35, -0.17);
  const lArmMesh = new THREE.Mesh(armGeom, robeMat);
  lArmMesh.position.y = -0.135;
  leftArm.add(lArmMesh);
  const lHand = new THREE.Mesh(handGeom, skinMat);
  lHand.position.y = -0.28;
  leftArm.add(lHand);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0, 0.35, 0.17);
  const rArmMesh = new THREE.Mesh(armGeom, robeMat);
  rArmMesh.position.y = -0.135;
  rightArm.add(rArmMesh);
  const rHand = new THREE.Mesh(handGeom, skinMat);
  rHand.position.y = -0.28;
  rightArm.add(rHand);

  // Wooden wand / stick
  const wand = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.40, 0.040), wandMat);
  wand.position.set(-0.08, -0.40, 0);
  wand.rotation.z = -0.58;
  rightArm.add(wand);
  torso.add(rightArm);

  function resetPose() {
    root.scale.set(1, 1, 1);
    capHolder.scale.set(1, 1, 1);
    bodyPivot.position.set(0, 0, 0);
    bodyPivot.rotation.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    leftLeg.rotation.set(0, 0, 0);
    rightLeg.rotation.set(0, 0, 0);
    leftArm.rotation.set(0, 0, 0);
    rightArm.rotation.set(0, 0, 0);
    wand.visible = true;
    wand.rotation.set(0, 0, -0.58);
  }

  function applyReadableIdleStance() {
    // Relaxed natural stance so profile at 0.00s & 12.00s shows separated legs, forward wand arm, and flared robe!
    torso.rotation.z = 0.08;
    leftLeg.rotation.z = 0.20;
    rightLeg.rotation.z = -0.18;
    rightArm.rotation.z = -0.42; // Wand arm angled forward in front of torso
    leftArm.rotation.z = 0.22;   // Back arm slightly behind torso
    wand.rotation.z = -0.45;
  }

  function update(u, worldGroup, camera) {
    if (!capHolder.parent && worldGroup) {
      worldGroup.add(capHolder);
    }

    resetPose();

    const startX = 3.15;
    const vortexX = 1.48;
    let charX = vortexX;
    let charY = 0;
    let facingY = 0;

    let capDetached = false;
    const capPos = new THREE.Vector3();
    const capRot = new THREE.Euler();

    if (u < 3.45) {
      // Phase 1: Readable idle opening (0.00s) -> Walk toward the tree
      const p = THREE.MathUtils.clamp(u / 3.25, 0, 1);
      charX = THREE.MathUtils.lerp(startX, vortexX, p);
      const walkFade = THREE.MathUtils.clamp((3.28 - u) / 0.32, 0, 1) * THREE.MathUtils.clamp(u / 0.25, 0, 1);
      if (walkFade < 0.05) {
        applyReadableIdleStance();
        facingY = 0.24; // Subtle 3/4 turn keeps silhouette readable as a person
      } else {
        const stride = Math.sin(u * 7.2) * walkFade;
        torso.rotation.z = 0.10;
        leftLeg.rotation.z = stride * 0.58;
        rightLeg.rotation.z = -stride * 0.58;
        leftArm.rotation.z = -stride * 0.46;
        rightArm.rotation.z = stride * 0.46 - 0.18;
        bodyPivot.position.y = Math.abs(stride) * 0.045;
        facingY = 0.12;
      }
    } else if (u < 4.35) {
      // Phase 2: Shedding stream — readable character watching petals pour from the left of the canopy
      const p = (u - 3.45) / 0.9;
      charX = vortexX;
      facingY = 0.26;
      bodyPivot.position.y = -Math.sin(p * Math.PI) * 0.08;
      torso.rotation.z = 0.12 + p * 0.16;
      leftLeg.rotation.z = 0.22;
      rightLeg.rotation.z = -0.22;
      leftArm.rotation.z = 0.25 - p * 0.45;
      rightArm.rotation.z = -0.42 - p * 0.35;
    } else if (u < 7.05) {
      // Phase 3 (APPROVED): Lifted high & tumbling dynamically inside the swirling heart-funnel vortex!
      const p = (u - 4.35) / 2.7;
      root.scale.set(1.12, 1.12, 1.12);
      capHolder.scale.set(1.12, 1.12, 1.12);
      charX = vortexX + Math.sin(u * 4.2) * 0.10;
      charY = THREE.MathUtils.lerp(0.42, 1.65, Math.sin(p * Math.PI * 0.68));
      bodyPivot.rotation.z = Math.sin(u * 3.5) * 0.55 + 0.42;
      bodyPivot.rotation.y = u * 4.2;
      leftArm.rotation.z = -2.45 + Math.sin(u * 9) * 0.32;
      rightArm.rotation.z = -2.70 + Math.cos(u * 8) * 0.28;
      leftLeg.rotation.z = 0.65 + Math.sin(u * 10) * 0.35;
      rightLeg.rotation.z = -0.55 - Math.sin(u * 10) * 0.35;

      capDetached = true;
      capPos.set(
        charX + Math.cos(u * 5.0) * 0.20,
        charY + 1.08 + Math.sin(u * 6.0) * 0.16,
        Math.sin(u * 5.0) * 0.20
      );
      capRot.set(Math.sin(u * 4) * 0.45, u * 5, Math.cos(u * 3.5) * 0.55);
    } else if (u < 7.55) {
      // Phase 4 (APPROVED): Radial burst! Bold character inside pink core, wide V-pose arms facing camera
      const p = (u - 7.05) / 0.5;
      root.scale.set(1.22, 1.22, 1.22);
      capHolder.scale.set(1.15, 1.15, 1.15);
      charX = vortexX;
      charY = THREE.MathUtils.lerp(1.22, 0.98, p);
      if (camera) {
        const angToCam = Math.atan2(camera.position.z, camera.position.x - charX);
        bodyPivot.rotation.y = -angToCam + Math.PI;
      } else {
        bodyPivot.rotation.y = 0.4;
      }
      leftArm.rotation.x = -0.72;
      leftArm.rotation.z = -2.42;
      rightArm.rotation.x = 0.72;
      rightArm.rotation.z = -2.42;
      leftLeg.rotation.z = -0.16;
      rightLeg.rotation.z = 0.16;

      capDetached = true;
      capPos.set(
        charX + 0.26,
        THREE.MathUtils.lerp(charY + 1.05, 3.62, Math.min(1, p * 1.2)),
        0.06
      );
      capRot.set(0.25, u * 3, -0.45);
    } else if (u < 8.55) {
      // Phase 5 (APPROVED): Deep low crouch on ground inside hollow ring (t=8.00s) while cap floats at top apex!
      const p = (u - 7.55) / 1.0;
      charX = vortexX;
      const fallP = THREE.MathUtils.clamp(p / 0.26, 0, 1);
      charY = THREE.MathUtils.lerp(0.98, 0.0, fallP * fallP);
      const crouch = p > 0.20 ? Math.sin(THREE.MathUtils.clamp((p - 0.20) / 0.76, 0, 1) * Math.PI) : 0;
      bodyPivot.position.y = -crouch * 0.32;
      torso.rotation.z = crouch * 0.78;
      leftLeg.rotation.z = -crouch * 1.15;
      rightLeg.rotation.z = crouch * 1.15;
      leftArm.rotation.z = (1 - fallP) * -2.4 + crouch * 0.55;
      rightArm.rotation.z = (1 - fallP) * -2.4 + crouch * 0.55;

      capDetached = true;
      const capDrop = THREE.MathUtils.clamp((p - 0.52) / 0.48, 0, 1);
      const headY = 0.90 - crouch * 0.32;
      const apexX = -0.42;
      capPos.set(
        THREE.MathUtils.lerp(apexX, charX, capDrop),
        THREE.MathUtils.lerp(3.76, headY, capDrop * capDrop),
        0
      );
      capRot.set(0, 0, (1 - capDrop) * 0.15);
    } else if (u < 10.0) {
      // Phase 6: Bent / softly crouched inside the fuller low petal pile at t=9.00s, gradually rising before cast
      const p = (u - 8.55) / 1.45;
      charX = vortexX;
      charY = 0;
      facingY = 0.22;
      // Hold gentle crouch/bend across 8.55..9.55s (so t=9.00s matches f_037.jpg!) then ease up
      const bend = 1.0 - THREE.MathUtils.clamp((p - 0.65) / 0.35, 0, 1);
      bodyPivot.position.y = -0.18 * bend;
      torso.rotation.z = 0.44 * bend + 0.08 * (1 - bend);
      leftLeg.rotation.z = -0.58 * bend + 0.16 * (1 - bend);
      rightLeg.rotation.z = 0.58 * bend - 0.16 * (1 - bend);
      leftArm.rotation.z = -0.35 * bend;
      rightArm.rotation.z = -0.55 * bend - 0.30 * (1 - bend);
    } else if (u < 11.75) {
      // Phase 7 (APPROVED): Kneeling / low lunging cast pose lifting petals from ground up into the tree!
      const p = (u - 10.0) / 1.75;
      charX = vortexX;
      if (p < 0.14) {
        const w = p / 0.14;
        bodyPivot.position.y = -w * 0.24;
        torso.rotation.z = w * 0.52;
        leftLeg.rotation.z = -w * 0.95;
        rightLeg.rotation.z = w * 0.95;
        rightArm.rotation.z = w * 0.85;
        leftArm.rotation.z = -w * 0.5;
      } else if (p < 0.84) {
        const cast = THREE.MathUtils.clamp((p - 0.14) / 0.18, 0, 1);
        const ease = cast * (2 - cast);
        bodyPivot.position.y = -0.25 * ease;
        torso.rotation.z = 0.48 * ease;
        leftLeg.rotation.z = -1.05 * ease;
        rightLeg.rotation.z = 1.05 * ease;
        rightArm.rotation.z = -2.38 * ease;
        leftArm.rotation.z = 1.15 * ease;
        wand.rotation.z = -0.10;
      } else {
        const rec = (p - 0.84) / 0.16;
        const ease = 1 - rec;
        bodyPivot.position.y = -0.25 * ease;
        torso.rotation.z = 0.48 * ease + 0.08 * rec;
        leftLeg.rotation.z = -1.05 * ease + 0.20 * rec;
        rightLeg.rotation.z = 1.05 * ease - 0.18 * rec;
        rightArm.rotation.z = -2.38 * ease - 0.42 * rec;
        leftArm.rotation.z = 1.15 * ease + 0.22 * rec;
      }
    } else {
      // Phase 8: Readable idle hold at 12.00s -> Walk back out to starting position
      const p = THREE.MathUtils.clamp((u - 12.2) / 3.4, 0, 1);
      charX = THREE.MathUtils.lerp(vortexX, startX, p);
      const walkActive = u > 12.2 && u < 15.6 ? 1 : 0;
      if (!walkActive) {
        applyReadableIdleStance();
        facingY = 0.24;
      } else {
        facingY = Math.PI;
        const stride = Math.sin(u * 7.2);
        torso.rotation.z = 0.10;
        leftLeg.rotation.z = stride * 0.56;
        rightLeg.rotation.z = -stride * 0.56;
        leftArm.rotation.z = -stride * 0.44;
        rightArm.rotation.z = stride * 0.44;
        bodyPivot.position.y = Math.abs(stride) * 0.045;
      }
    }

    root.position.set(charX, charY, 0);
    root.rotation.y = facingY;

    if (capDetached) {
      capHolder.position.copy(capPos);
      capHolder.rotation.copy(capRot);
    } else {
      root.updateMatrixWorld(true);
      const localTop = new THREE.Vector3(0, 0.185, 0);
      head.localToWorld(localTop);
      capHolder.position.copy(localTop);
      capHolder.rotation.set(0, facingY, torso.rotation.z + bodyPivot.rotation.z);
    }

    return { x: charX, y: charY };
  }

  return { root, capHolder, update };
}
