import * as THREE from "three";
import { COLORS, setReflectionMode } from "./palette.js";
import { createCherryTree } from "./tree.js";
import { createCharacter } from "./character.js";
import { createPetalSystem } from "./particles.js";

const LOOP_DURATION = 32.0;
const HALF_CYCLE = 16.0;
const PIXEL_HEIGHT = 128;

const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: false,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setClearColor(COLORS.bg, 1);
renderer.autoClear = false;

const scene = new THREE.Scene();
// Keep scene.background null so Pass 2 does not overwrite Pass 1's floor reflection
scene.background = null;

const camera = new THREE.PerspectiveCamera(27, window.innerWidth / window.innerHeight, 0.1, 100);
const lookTarget = new THREE.Vector3(0, 1.50, 0);

const worldGroup = new THREE.Group();
scene.add(worldGroup);

const tree = createCherryTree(-2.35);
worldGroup.add(tree.group);

const character = createCharacter();
worldGroup.add(character.root);
worldGroup.add(character.capHolder);

const petals = createPetalSystem(tree.petalHomes, tree.treeX);
worldGroup.add(petals.mesh);
worldGroup.add(petals.burstCore);
worldGroup.add(petals.puffGroup);

function resize() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const pixelW = Math.max(64, Math.round(PIXEL_HEIGHT * aspect));
  renderer.setSize(pixelW, PIXEL_HEIGHT, false);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

function updateScene(tSec) {
  const t = ((tSec % LOOP_DURATION) + LOOP_DURATION) % LOOP_DURATION;
  const u = t % HALF_CYCLE;

  // Continuous camera orbit: 3 full revolutions per 32 seconds (1.5 per 16s half-cycle)
  // Low eye-level camera (y=1.08) keeps the fallen petal carpet flat and horizontal
  const orbitAngle = (t / LOOP_DURATION) * Math.PI * 6.0 - 0.12;
  const radius = 14.0;
  camera.position.set(
    Math.sin(orbitAngle) * radius,
    1.08,
    Math.cos(orbitAngle) * radius
  );
  camera.lookAt(lookTarget);

  const charState = character.update(u, worldGroup, camera);
  petals.update(u, charState.x, camera);
}

function renderFrame() {
  renderer.clear(true, true, true);

  // Pass 1: Soft vertical floor reflection (mirrored y <= 0, fading to pure white)
  setReflectionMode(true);
  renderer.render(scene, camera);

  // Pass 2: Main upright scene above floor (y >= 0)
  renderer.clearDepth();
  setReflectionMode(false);
  renderer.render(scene, camera);
}

const params = new URLSearchParams(window.location.search);
const fixedT = params.has("t") ? parseFloat(params.get("t")) : null;

let paused = Number.isFinite(fixedT);
let simTime = Number.isFinite(fixedT) ? fixedT : 0;
let lastNow = performance.now();

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    paused = !paused;
    lastNow = performance.now();
  } else if (e.code === "ArrowRight") {
    paused = true;
    simTime = (simTime + 0.25) % LOOP_DURATION;
    updateScene(simTime);
    renderFrame();
  } else if (e.code === "ArrowLeft") {
    paused = true;
    simTime = (simTime - 0.25 + LOOP_DURATION) % LOOP_DURATION;
    updateScene(simTime);
    renderFrame();
  }
});

window.CARRIED_AWAY = {
  setTime(seconds) {
    paused = true;
    simTime = seconds;
    updateScene(simTime);
    renderFrame();
  },
  getTime() {
    return simTime;
  },
};

function tick(now) {
  requestAnimationFrame(tick);
  if (!paused) {
    const dt = Math.min(0.1, (now - lastNow) / 1000);
    simTime = (simTime + dt) % LOOP_DURATION;
  }
  lastNow = now;
  updateScene(simTime);
  renderFrame();
}

updateScene(simTime);
renderFrame();
if (!paused) {
  requestAnimationFrame(tick);
}
