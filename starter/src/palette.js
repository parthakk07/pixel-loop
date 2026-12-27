import * as THREE from "three";

export const COLORS = {
  bg: 0xffffff,
  pinkHighlight: 0xf7d6e3,
  pinkLight: 0xefaec5,
  pinkMid: 0xde8aa9,
  pinkShadow: 0xc56d90,
  pinkBurstDeep: 0xaf5278,
  barkLight: 0x6b4d40,
  barkMid: 0x563c31,
  barkShadow: 0x3e2a22,
  capRed: 0xc93a3c,
  capShadow: 0x9c2629,
  robeLight: 0x58537c,
  robeMid: 0x464268,
  robeShadow: 0x33304f,
  hair: 0x2e221e,
  skin: 0x8e5a42,
  skinShadow: 0x704431,
  shirt: 0xf2eae2,
  wand: 0x96704c,
};

export const LIGHT_DIR = new THREE.Vector3(-0.46, 0.82, 0.34).normalize();

const VERT_SHARED = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  varying vec3 vInstColor;
  uniform float uReflect;

  void main() {
    #ifdef USE_INSTANCING
      vec4 localPos = instanceMatrix * vec4(position, 1.0);
      vec3 localNormal = mat3(instanceMatrix) * normal;
    #else
      vec4 localPos = vec4(position, 1.0);
      vec3 localNormal = normal;
    #endif

    #ifdef USE_INSTANCING_COLOR
      vInstColor = instanceColor;
    #else
      vInstColor = vec3(1.0);
    #endif

    vec4 worldPos = modelMatrix * localPos;
    vec3 worldNorm = normalize(mat3(modelMatrix) * localNormal);

    if (uReflect > 0.5) {
      worldPos.y = -worldPos.y;
      worldNorm.y = -worldNorm.y;
    }

    vWorldPos = worldPos.xyz;
    vNormalW = worldNorm;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAG_CEL = /* glsl */ `
  uniform vec3 uColorLight;
  uniform vec3 uColorMid;
  uniform vec3 uColorShadow;
  uniform vec3 uColorHighlight;
  uniform float uUseHighlight;
  uniform vec3 uLightDir;
  uniform float uReflect;
  uniform float uUseInstColor;
  uniform float uFlatUnlit;

  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  varying vec3 vInstColor;

  void main() {
    if (uReflect > 0.5 && vWorldPos.y > 0.001) discard;
    if (uReflect < 0.5 && vWorldPos.y < -0.001) discard;

    vec3 n = normalize(vNormalW);
    vec3 l = normalize(uReflect > 0.5 ? vec3(uLightDir.x, -uLightDir.y, uLightDir.z) : uLightDir);
    float ndl = dot(n, l);

    vec3 col;
    if (uUseInstColor > 0.5) {
      if (uFlatUnlit > 0.5) {
        col = vInstColor;
      } else {
        float band = ndl > 0.25 ? 1.03 : (ndl > -0.25 ? 0.97 : 0.88);
        col = clamp(vInstColor * band, 0.0, 1.0);
      }
    } else if (uFlatUnlit > 0.5) {
      col = uColorLight;
    } else if (uUseHighlight > 0.5) {
      if (ndl > 0.50) col = uColorHighlight;
      else if (ndl > 0.05) col = uColorLight;
      else if (ndl > -0.35) col = uColorMid;
      else col = uColorShadow;
    } else {
      if (ndl > 0.12) col = uColorLight;
      else if (ndl > -0.32) col = uColorMid;
      else col = uColorShadow;
    }

    vec3 srgb = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));

    if (uReflect > 0.5) {
      float depth = max(0.0, -vWorldPos.y);
      float fade = clamp(0.68 + depth * 0.42, 0.68, 1.0);
      if (fade >= 0.995) discard;
      srgb = mix(srgb, vec3(1.0), fade);
    }

    gl_FragColor = vec4(srgb, 1.0);
  }
`;

export const allCelMaterials = [];

export function makeCelMaterial({
  highlight = null,
  light,
  mid,
  shadow,
  useInstanceColor = false,
  flatUnlit = false,
}) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT_SHARED,
    fragmentShader: FRAG_CEL,
    side: THREE.DoubleSide,
    uniforms: {
      uColorHighlight: { value: new THREE.Color(highlight ?? light) },
      uColorLight: { value: new THREE.Color(light) },
      uColorMid: { value: new THREE.Color(mid ?? light) },
      uColorShadow: { value: new THREE.Color(shadow ?? mid ?? light) },
      uUseHighlight: { value: highlight != null ? 1.0 : 0.0 },
      uLightDir: { value: LIGHT_DIR.clone() },
      uReflect: { value: 0.0 },
      uUseInstColor: { value: useInstanceColor ? 1.0 : 0.0 },
      uFlatUnlit: { value: flatUnlit ? 1.0 : 0.0 },
    },
  });
  allCelMaterials.push(mat);
  return mat;
}

export function setReflectionMode(enabled) {
  const v = enabled ? 1.0 : 0.0;
  for (const m of allCelMaterials) {
    m.uniforms.uReflect.value = v;
  }
}
