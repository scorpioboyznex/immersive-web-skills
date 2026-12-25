"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import {
  useEffect,
  useMemo,
  useRef,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import type { JourneyState, Tier } from "@/lib/journey";

/**
 * The dawn test yard (DESIGN.md, rebuild round 2 — 25 Dec 2026).
 * One fixed canvas: a three-storey scorpion tail built as authored armour —
 * angular bevelled plates, dorsal blade, cheek plates, hex bolts, vents,
 * bellows joints closing every gap — in machined steel under a dawn sky,
 * standing on a real concrete yard: slab joints, painted markings, station
 * numerals, hangar silhouettes, low sun. Scroll drives the camera along the
 * nine segments; the finale darkens the yard to ink and the sting plants.
 * Blue glow is event-light only: active seam, sting tip, wet-ground streak.
 */

const FOG = new THREE.Color("#c8d4e4");
const PAPER = new THREE.Color("#e8eef6");
const INK = new THREE.Color("#0b1220");
const LAMP = new THREE.Color("#1e6bff");
const STEEL = new THREE.Color("#46566e");

const GROUNDS = [
  { fog: FOG, hemi: 0.95, sun: 3.1, sunColor: new THREE.Color("#ffd9ae") },
  { fog: PAPER, hemi: 1.1, sun: 2.0, sunColor: new THREE.Color("#ffffff") },
  { fog: INK, hemi: 0.3, sun: 0.55, sunColor: new THREE.Color("#bcd3ff") },
] as const;

/* ------------------------------------------------------------------ */
/* Procedural textures — brushed/cast steel and slab concrete.         */
/* ------------------------------------------------------------------ */

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  draw(g);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Luminance-only steel skin: brushing lines, cast speckle, scuffs. */
function steelTexture() {
  return canvasTexture(512, (g) => {
    g.fillStyle = "#d4d9e0";
    g.fillRect(0, 0, 512, 512);
    // Brushed grain along V (segment length).
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const l = 24 + Math.random() * 90;
      const v = 168 + Math.floor(Math.random() * 72);
      g.strokeStyle = `rgba(${v},${v + 4},${v + 10},${0.07 + Math.random() * 0.12})`;
      g.lineWidth = Math.random() < 0.12 ? 1.6 : 0.7;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (Math.random() - 0.5) * 3, y + l);
      g.stroke();
    }
    // Cast speckle.
    for (let i = 0; i < 5200; i++) {
      const v = 140 + Math.floor(Math.random() * 100);
      g.fillStyle = `rgba(${v},${v + 3},${v + 8},${0.1 + Math.random() * 0.2})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 1.4, 1.4);
    }
    // Machining scuffs + edge wear streaks.
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      g.strokeStyle = `rgba(238,242,248,${0.1 + Math.random() * 0.24})`;
      g.lineWidth = 0.8 + Math.random();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.5) * 18);
      g.stroke();
    }
    // Faint panel grime bands.
    for (let i = 0; i < 7; i++) {
      const y = Math.random() * 512;
      const grad = g.createLinearGradient(0, y, 0, y + 42);
      grad.addColorStop(0, "rgba(52,64,84,0)");
      grad.addColorStop(0.5, "rgba(52,64,84,0.14)");
      grad.addColorStop(1, "rgba(52,64,84,0)");
      g.fillStyle = grad;
      g.fillRect(0, y, 512, 42);
    }
  });
}

/** One tile = 2×2 concrete slabs with joints, aggregate, stains, cracks. */
function concreteTexture() {
  return canvasTexture(512, (g) => {
    g.fillStyle = "#a7b4c6";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 15000; i++) {
      const v = 128 + Math.floor(Math.random() * 92);
      g.fillStyle = `rgba(${v - 12},${v},${v + 14},${0.12 + Math.random() * 0.26})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
    }
    // Damp stains.
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 30 + Math.random() * 110;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(58,72,94,${0.05 + Math.random() * 0.13})`);
      grad.addColorStop(1, "rgba(58,72,94,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    // Hairline cracks.
    g.strokeStyle = "rgba(44,56,76,0.22)";
    for (let i = 0; i < 6; i++) {
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (Math.random() - 0.5) * 74;
        y += (Math.random() - 0.5) * 74;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    // Slab joints: dark saw-cut + light arris highlight beside it.
    const joint = (x: number, y: number, w: number, h: number) => {
      g.fillStyle = "rgba(38,50,70,0.85)";
      g.fillRect(x, y, w, h);
      g.fillStyle = "rgba(226,234,244,0.5)";
      if (w > h) g.fillRect(x, y + h, w, 1.6);
      else g.fillRect(x + w, y, 1.6, h);
    };
    joint(0, 0, 512, 4);
    joint(0, 254, 512, 4);
    joint(0, 0, 4, 512);
    joint(254, 0, 4, 512);
  });
}

/** Painted station numeral, worn white on transparent. */
function numeralTexture(n: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "#ffffff";
  g.font = "600 150px 'Archivo', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(n).padStart(2, "0"), 128, 136);
  // Wear: punch speckle out of the paint.
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(0,0,0,${0.25 + Math.random() * 0.6})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2.2, 2.2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,236,205,1)");
  grad.addColorStop(0.28, "rgba(255,205,150,0.55)");
  grad.addColorStop(0.65, "rgba(255,180,130,0.16)");
  grad.addColorStop(1, "rgba(255,170,120,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/* ------------------------------------------------------------------ */
/* Authored armour geometry. Local axes: Y along the spine, X dorsal   */
/* (out of the arc), Z lateral. The cross-section is an angular shield */
/* — flat dorsal deck, bevelled shoulders, tapered ventral keel —     */
/* swept through bevel stations so every edge is a machined chamfer,  */
/* never a capsule. Flat shading is deliberate: large planes catch     */
/* dawn light the way cut plate does.                                  */
/* ------------------------------------------------------------------ */

const SECTION: [number, number][] = [
  // [x dorsal, z lateral] in units of r, ordered around the shield.
  [0.86, -0.4], [0.86, 0.4], [0.52, 0.8], [-0.08, 0.94],
  [-0.72, 0.42], [-0.98, 0], [-0.72, -0.42], [-0.08, -0.94],
  [0.52, -0.8],
];

function sweepGeometry(
  r: number,
  stations: { y: number; s: number }[],
  capStart = true,
  capEnd = true,
) {
  const pos: number[] = [];
  const uv: number[] = [];
  const ring = (st: { y: number; s: number }) =>
    SECTION.map(([x, z]) => [x * r * st.s, st.y, z * r * st.s] as const);
  const rings = stations.map(ring);
  const quad = (
    a: readonly number[], b: readonly number[],
    c: readonly number[], d: readonly number[],
    u0: number, u1: number, v0: number, v1: number,
  ) => {
    pos.push(...a, ...d, ...c, ...a, ...c, ...b);
    uv.push(u0, v0, u0, v1, u1, v1, u0, v0, u1, v1, u1, v0);
  };
  for (let s = 0; s < rings.length - 1; s++) {
    for (let i = 0; i < SECTION.length; i++) {
      const j = (i + 1) % SECTION.length;
      quad(
        rings[s][i], rings[s][j], rings[s + 1][j], rings[s + 1][i],
        i / SECTION.length, (i + 1) / SECTION.length,
        stations[s].y, stations[s + 1].y,
      );
    }
  }
  const cap = (ringPts: (readonly number[])[], y: number, flip: boolean) => {
    const centre = [0, y, 0];
    for (let i = 0; i < ringPts.length; i++) {
      const j = (i + 1) % ringPts.length;
      const [a, b] = flip ? [ringPts[j], ringPts[i]] : [ringPts[i], ringPts[j]];
      pos.push(...centre, ...a, ...b);
      uv.push(0.5, 0.5, a[2] / (2 * r) + 0.5, a[0] / (2 * r) + 0.5,
        b[2] / (2 * r) + 0.5, b[0] / (2 * r) + 0.5);
    }
  };
  if (capStart) cap(rings[0], stations[0].y, true);
  if (capEnd) cap(rings[rings.length - 1], stations[stations.length - 1].y, false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Main armour shell: rear bevel, full plate, shingle lip over the joint. */
function armourGeometry(r: number, len: number) {
  return sweepGeometry(r, [
    { y: -0.6 * len, s: 0.68 },
    { y: -0.5 * len, s: 0.94 },
    { y: -0.34 * len, s: 1.0 },
    { y: 0.24 * len, s: 0.985 },
    { y: 0.44 * len, s: 0.88 },
    { y: 0.6 * len, s: 0.62 },
  ]);
}

/** Short angular band — collar at the rear, emissive seam line. */
function bandGeometry(r: number, len: number, scale: number) {
  return sweepGeometry(r, [
    { y: -len / 2, s: scale * 0.97 },
    { y: -len / 4, s: scale },
    { y: len / 4, s: scale },
    { y: len / 2, s: scale * 0.97 },
  ], false, false);
}

/** Tapered plate prism (dorsal deck plate, cheek plates, telson blade). */
function plateGeometry(
  w: number, l: number, h: number, taper = 0.72,
) {
  // Box with the top face pulled in — a bevelled slab, 8 corners.
  const hw = w / 2, hl = l / 2;
  const tw = hw * taper, tl = hl * (0.82 + taper * 0.18);
  const c: [number, number, number][] = [
    [-hw, -hl, 0], [hw, -hl, 0], [hw, hl, 0], [-hw, hl, 0],
    [-tw, -tl, h], [tw, -tl, h], [tw, tl, h], [-tw, tl, h],
  ];
  const faces = [
    [0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1],
    [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0],
  ];
  const pos: number[] = [];
  const uv: number[] = [];
  for (const [a, b, cc, d] of faces) {
    pos.push(...c[a], ...c[d], ...c[cc], ...c[a], ...c[cc], ...c[b]);
    uv.push(0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Swept dorsal blade — extruded triangle prism, thick at the root. */
function bladeGeometry(r: number, len: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.27 * len, 0);
  shape.lineTo(0.23 * len, 0);
  shape.lineTo(-0.01 * len, 0.52 * r);
  shape.lineTo(-0.14 * len, 0.3 * r);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.17 * r, bevelEnabled: true,
    bevelThickness: 0.03 * r, bevelSize: 0.03 * r, bevelSegments: 1,
  });
  geo.translate(0, 0, -0.085 * r);
  // Shape XY (length, height) -> local (height X, length Y, thickness Z).
  geo.rotateZ(-Math.PI / 2);
  return geo;
}

interface Segment {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  normal: THREE.Vector3;
  tangent: THREE.Vector3;
  r: number;
  len: number;
  geo: THREE.BufferGeometry;
  collarGeo: THREE.BufferGeometry;
  seamGeo: THREE.BufferGeometry;
  deckGeo: THREE.BufferGeometry;
  bladeGeo: THREE.BufferGeometry;
  cheekGeo: THREE.BufferGeometry;
}

interface Joint {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  tangent: THREE.Vector3;
  r: number;
}

function useTailGeometry() {
  return useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-7.7, -0.6, 0),
      new THREE.Vector3(-7.35, 1.55, 0),
      new THREE.Vector3(-6.15, 3.9, 0),
      new THREE.Vector3(-4.1, 5.9, 0),
      new THREE.Vector3(-0.9, 7.0, 0),
      new THREE.Vector3(1.6, 7.12, 0),
      new THREE.Vector3(3.8, 6.2, 0),
      new THREE.Vector3(5.3, 4.6, 0),
      new THREE.Vector3(6.08, 2.72, 0),
      new THREE.Vector3(6.36, 1.45, 0),
    ]);
    const length = curve.getLength();
    const basis = (tangent: THREE.Vector3) => {
      const n = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
      const b = new THREE.Vector3(0, 0, -1);
      const m = new THREE.Matrix4().makeBasis(n, tangent, b);
      return { n, quat: new THREE.Quaternion().setFromRotationMatrix(m) };
    };
    const radiusAt = (i: number) => 1.2 * Math.pow(0.33, i / 8);
    const segments: Segment[] = Array.from({ length: 9 }, (_, i) => {
      const t = (i + 0.5) / 9;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const { n, quat } = basis(tangent);
      const r = radiusAt(i);
      // Shells overlap the joints: no daylight between segments, ever.
      const len = (length / 9) * 1.04;
      return {
        pos, quat, normal: n, tangent, r, len,
        geo: armourGeometry(r, len),
        collarGeo: bandGeometry(r, len * 0.12, 1.04),
        seamGeo: bandGeometry(r, len * 0.035, 1.055),
        deckGeo: plateGeometry(r * 0.76, len * 0.6, r * 0.15),
        bladeGeo: bladeGeometry(r, len),
        cheekGeo: plateGeometry(r * 1.02, len * 0.64, r * 0.09, 0.8),
      };
    });
    // Bellows joints at every boundary — the gap-closers.
    const joints: Joint[] = Array.from({ length: 8 }, (_, k) => {
      const t = (k + 1) / 9;
      const tangent = curve.getTangentAt(t).normalize();
      const { quat } = basis(tangent);
      return {
        pos: curve.getPointAt(t), quat, tangent,
        r: (radiusAt(k) + radiusAt(k + 1)) / 2,
      };
    });
    const tipPos = curve.getPointAt(1);
    const tipTan = curve.getTangentAt(1).normalize();
    const { quat: tipQuat } = basis(tipTan);
    return { segments, joints, tipPos, tipQuat };
  }, []);
}

/** Segment materials for all five tiers, built once, swapped by reference. */
function useTierMaterials() {
  return useMemo(() => {
    const steel = steelTexture();
    steel.repeat.set(2, 1);
    const shade = (i: number, a: string, b: string) =>
      new THREE.Color(a).lerp(new THREE.Color(b), i / 8);
    const sets: THREE.Material[][] = [
      // T0 blueprint wireframe on fog — the armour drawing itself.
      Array.from({ length: 9 }, () =>
        new THREE.MeshBasicMaterial({
          wireframe: true, color: STEEL, transparent: true, opacity: 0.55,
        })),
      // T1 flat matte.
      Array.from({ length: 9 }, (_, i) =>
        new THREE.MeshStandardMaterial({
          color: shade(i, "#42536a", "#5d7189"),
          roughness: 0.94, metalness: 0.04, flatShading: true,
        })),
      // T2 machined steel (default): dark gunmetal, real metalness,
      // brushed/cast skin, dawn environment doing the talking.
      Array.from({ length: 9 }, (_, i) =>
        new THREE.MeshPhysicalMaterial({
          color: shade(i, "#667b93", "#97aCC0".toLowerCase()),
          map: steel, roughnessMap: steel, bumpMap: steel, bumpScale: 0.05,
          roughness: 0.5, metalness: 0.62,
          clearcoat: 0.22, clearcoatRoughness: 0.42,
          envMapIntensity: 1.15, flatShading: true,
        })),
      // T3 frosted glass.
      Array.from({ length: 9 }, () =>
        new THREE.MeshPhysicalMaterial({
          color: "#b9cde6", transparent: true, opacity: 0.42,
          roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12,
          envMapIntensity: 1.7, iridescence: 0.35, iridescenceIOR: 1.3,
          depthWrite: false, flatShading: true,
        })),
      // T4 obsidian with blue seams (finale material).
      Array.from({ length: 9 }, () =>
        new THREE.MeshPhysicalMaterial({
          color: "#0d1626", map: steel,
          roughness: 0.38, metalness: 0.72,
          clearcoat: 0.4, clearcoatRoughness: 0.35, envMapIntensity: 0.75,
          emissive: "#0d2c63", emissiveIntensity: 0.3, flatShading: true,
        })),
    ];
    return sets;
  }, []);
}

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
  }
`;
const SKY_FRAG = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uWarm;
  uniform float uWarmAmt;
  varying vec3 vDir;
  void main() {
    float h = vDir.y;
    vec3 col = mix(uHorizon, uTop, smoothstep(-0.04, 0.55, h));
    // Dawn glow low toward the sun azimuth (left-back), never a gradient wash.
    vec2 flat_ = normalize(vDir.xz + vec2(0.0001));
    float az = pow(max(dot(flat_, normalize(vec2(-0.72, -0.69))), 0.0), 3.0);
    float band = exp(-abs(h - 0.035) * 8.5);
    col += uWarm * az * band * uWarmAmt;
    col = mix(col, uHorizon * 0.82, smoothstep(-0.02, -0.3, h));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const SHADER_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
const SHADER_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.4);
    float bands = smoothstep(0.46, 0.5, abs(fract(vWorld.y * 2.6 - uTime * 0.14) - 0.5));
    vec3 base = vec3(0.1, 0.15, 0.24);
    vec3 lamp = vec3(0.12, 0.42, 1.0);
    vec3 col = base + lamp * (fresnel * 0.95 + (1.0 - bands) * 0.55);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function YardScene({
  journey,
  frozen,
  qa,
}: {
  journey: MutableRefObject<JourneyState>;
  frozen: boolean;
  qa: boolean;
}) {
  const { segments, joints, tipPos, tipQuat } = useTailGeometry();
  const tierMats = useTierMaterials();
  const width = useThree((s) => s.size.width);
  const mobile = width < 640;

  const tail = useRef<THREE.Group>(null!);
  const segGroups = useRef<(THREE.Group | null)[]>([]);
  const segMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const tierMeshes = useRef<(THREE.Mesh | null)[][]>(segments.map(() => []));
  const seamMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const markerMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const numeralMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const jointGroups = useRef<(THREE.Group | null)[]>([]);
  const telsonMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const tipMat = useRef<THREE.MeshStandardMaterial>(null!);
  const streakMat = useRef<THREE.MeshBasicMaterial>(null!);
  const groundMat = useRef<THREE.MeshStandardMaterial>(null!);
  const sun = useRef<THREE.DirectionalLight>(null!);
  const rim = useRef<THREE.DirectionalLight>(null!);
  const hemi = useRef<THREE.HemisphereLight>(null!);
  const stingLight = useRef<THREE.PointLight>(null!);
  const sunSprite = useRef<THREE.SpriteMaterial>(null!);
  const explode = useRef(0);
  const camPos = useRef(new THREE.Vector3(-0.25, 3.15, 16.6));
  const camLook = useRef(new THREE.Vector3(-1.25, 3.35, 0));
  const fpsCount = useRef({ frames: 0, since: 0, warm: 0 });

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SHADER_VERT,
        fragmentShader: SHADER_FRAG,
        uniforms: { uTime: { value: 0 } },
      }),
    [],
  );

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        uniforms: {
          uTop: { value: new THREE.Color("#b7c8dc") },
          uHorizon: { value: new THREE.Color("#e9eff6") },
          uWarm: { value: new THREE.Color("#ffb37c") },
          uWarmAmt: { value: 0.85 },
        },
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  );

  const detailMats = useMemo(
    () => ({
      dark: new THREE.MeshStandardMaterial({
        color: "#2c3e57", roughness: 0.46, metalness: 0.82, flatShading: true,
      }),
      bolt: new THREE.MeshStandardMaterial({
        color: "#a9bccd", roughness: 0.3, metalness: 0.96,
      }),
      vent: new THREE.MeshStandardMaterial({
        color: "#0c131e", roughness: 0.62, metalness: 0.45,
      }),
      joint: new THREE.MeshStandardMaterial({
        color: "#26364c", roughness: 0.5, metalness: 0.7, flatShading: true,
      }),
      jointRib: new THREE.MeshStandardMaterial({
        color: "#42597a", roughness: 0.38, metalness: 0.88,
      }),
    }),
    [],
  );

  const silhouette = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#93a5bc", roughness: 0.95, metalness: 0 }),
    [],
  );
  const groundTex = useMemo(() => {
    const tex = concreteTexture();
    tex.repeat.set(11, 11);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  const numeralTex = useMemo(
    () => segments.map((_, i) => numeralTexture(i + 1)),
    [segments],
  );
  const sunTex = useMemo(() => glowTexture(), []);

  /** Camera keyframes: 0 hero, 1–9 stations, 10 finale. Stations vary in
   *  distance, height and obliquity so nine stops feel like nine places. */
  const keys = useMemo(() => {
    const hero = mobile
      ? { pos: new THREE.Vector3(0.1, 3.6, 16.5), look: new THREE.Vector3(0.05, 4.9, 0) }
      : { pos: new THREE.Vector3(-0.25, 3.15, 16.6), look: new THREE.Vector3(-1.25, 3.35, 0) };
    const dist = [8.8, 9.6, 7.6, 8.4, 6.6, 7.4, 5.8, 6.8, 6.4];
    const yOff = [1.25, 0.35, 1.8, 0.8, 1.05, 2.0, 0.45, 1.5, 0.7];
    const lookOff = [0, -0.35, 0.45, 0.1, 0, -0.5, -0.2, 0.3, -0.1];
    const stations = segments.map((s, i) => {
      if (mobile) {
        return {
          pos: new THREE.Vector3(s.pos.x * 0.55 + 0.6, s.pos.y + 0.55, 9.2),
          look: new THREE.Vector3(s.pos.x * 0.78, s.pos.y - 2.15, 0),
        };
      }
      const panelLeft = i % 2 === 0;
      const side = panelLeft ? -1 : 1;
      return {
        pos: new THREE.Vector3(
          s.pos.x + side * 2.1 + 1.05, s.pos.y + yOff[i], dist[i],
        ),
        look: new THREE.Vector3(
          s.pos.x + side * 1.18, s.pos.y + lookOff[i], 0,
        ),
      };
    });
    const finale = mobile
      ? { pos: new THREE.Vector3(0.7, 1.9, 13.2), look: new THREE.Vector3(4.7, 1.45, 0) }
      : { pos: new THREE.Vector3(2.15, 1.55, 10.8), look: new THREE.Vector3(5.45, 1.35, 0) };
    return [hero, ...stations, finale];
  }, [segments, mobile]);

  useFrame((state, dt) => {
    const j = journey.current;
    // Real elapsed time (capped) drives damping — a 2fps software renderer
    // must still settle in seconds, not slow-motion.
    const step = Math.min(dt, 0.25);
    const t = state.clock.elapsedTime;

    // Measured FPS for station 05 — after warmup, real, not printed.
    const fc = fpsCount.current;
    fc.warm += dt;
    fc.frames += 1;
    fc.since += dt;
    if (fc.since >= 0.75) {
      if (fc.warm > 1.4) j.fps = Math.round(fc.frames / fc.since);
      j.dpr = state.viewport.dpr;
      fc.frames = 0;
      fc.since = 0;
    }

    // Camera travel: interpolate keyframes by scroll progress.
    const p = THREE.MathUtils.clamp(j.progress, 0, 10);
    const i0 = Math.min(9, Math.floor(p));
    const frac = p - i0;
    const ease = frac * frac * (3 - 2 * frac);
    const targetPos = keys[i0].pos.clone().lerp(keys[i0 + 1].pos, ease);
    const targetLook = keys[i0].look.clone().lerp(keys[i0 + 1].look, ease);
    if (!frozen) {
      targetPos.x += state.pointer.x * 0.26;
      targetPos.y += state.pointer.y * 0.15;
    }
    const lambda = frozen ? 60 : 3.6;
    camPos.current.x = THREE.MathUtils.damp(camPos.current.x, targetPos.x, lambda, step);
    camPos.current.y = THREE.MathUtils.damp(camPos.current.y, targetPos.y, lambda, step);
    camPos.current.z = THREE.MathUtils.damp(camPos.current.z, targetPos.z, lambda, step);
    camLook.current.x = THREE.MathUtils.damp(camLook.current.x, targetLook.x, lambda, step);
    camLook.current.y = THREE.MathUtils.damp(camLook.current.y, targetLook.y, lambda, step);
    camLook.current.z = THREE.MathUtils.damp(camLook.current.z, targetLook.z, lambda, step);
    state.camera.position.copy(camPos.current);
    state.camera.lookAt(camLook.current);

    // Finale amount: yard darkens, tail plants, sting lights.
    const finale = THREE.MathUtils.smoothstep(p, 9.1, 9.95);
    const ground = GROUNDS[j.ground];
    const night = Math.max(finale, j.ground === 2 ? 0.9 : 0);
    const scene = state.scene;
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(ground.fog).lerp(INK, finale);
    }
    const skyTop = new THREE.Color(j.ground === 1 ? "#d2dfee" : "#bfcfe2")
      .lerp(new THREE.Color("#060b16"), night);
    const skyHorizon = ground.fog.clone()
      .lerp(new THREE.Color("#101b2e"), night);
    (skyMat.uniforms.uTop.value as THREE.Color).copy(skyTop);
    (skyMat.uniforms.uHorizon.value as THREE.Color).copy(skyHorizon);
    skyMat.uniforms.uWarmAmt.value =
      (j.ground === 0 ? 0.62 : j.ground === 1 ? 0.2 : 0.05) * (1 - finale);
    hemi.current.intensity = THREE.MathUtils.lerp(ground.hemi, 0.3, finale);
    sun.current.intensity = THREE.MathUtils.lerp(ground.sun, 0.6, finale);
    sun.current.color.copy(ground.sunColor).lerp(new THREE.Color("#bcd3ff"), finale);
    rim.current.intensity = 1.15 + finale * 1.6;
    stingLight.current.intensity = 2.5 + finale * 15;
    tipMat.current.emissiveIntensity =
      0.7 + finale * 2.8 + (frozen ? 0 : Math.sin(t * 1.6) * 0.12);
    streakMat.current.opacity = 0.12 + finale * 0.34;
    groundMat.current.color
      .set("#96a9bf")
      .lerp(new THREE.Color("#232f42"), night);
    silhouette.color.set("#93a5bc").lerp(new THREE.Color("#0d1626"), night);
    sunSprite.current.opacity = (j.ground === 0 ? 0.95 : 0.3) * (1 - finale * 0.92);
    tail.current.position.y = -0.5 * finale + (frozen ? 0 : Math.sin(t * 0.5) * 0.02);
    tail.current.rotation.z = -0.026 * finale;

    // Segment split + active emphasis.
    explode.current = THREE.MathUtils.damp(explode.current, j.explodeTarget, 7, step);
    shaderMat.uniforms.uTime.value = frozen ? 0 : t;
    segments.forEach((seg, i) => {
      const g = segGroups.current[i];
      if (g) {
        g.position
          .copy(seg.pos)
          .addScaledVector(seg.tangent, explode.current * (i - 4) * 0.19)
          .addScaledVector(seg.normal, explode.current * 0.34);
        const target = i === j.active && p > 0.55 && p < 9.6 ? 1.035 : 1;
        const s = THREE.MathUtils.damp(g.scale.x, target, 8, step);
        g.scale.setScalar(s);
      }
      const want =
        j.shader && i === j.active && p > 0.55 && p < 9.6
          ? shaderMat
          : tierMats[j.tier][i];
      const shell = segMeshes.current[i];
      if (shell && shell.material !== want) shell.material = want;
      for (const m of tierMeshes.current[i]) {
        if (m && m.material !== tierMats[j.tier][i]) {
          m.material = tierMats[j.tier][i];
        }
      }
      const seam = seamMats.current[i];
      if (seam) {
        const on = (i === j.active && p > 0.55) || i === j.hover || j.tier === 4;
        const target = on ? (j.tier === 4 && i !== j.active ? 1.15 : 2.1) : 0;
        seam.emissiveIntensity = THREE.MathUtils.damp(
          seam.emissiveIntensity, target, 10, step,
        );
      }
      const on = i === j.active && p > 0.55;
      const marker = markerMats.current[i];
      if (marker) {
        marker.color.copy(on ? LAMP : STEEL);
        marker.opacity = on ? 0.95 : 0.5;
      }
      const numeral = numeralMats.current[i];
      if (numeral) {
        numeral.color.set(on ? "#1e6bff" : "#eef3f9");
        numeral.opacity = on ? 0.98 : 0.8;
      }
    });
    // Bellows follow the midpoint of their two segments when split.
    joints.forEach((joint, k) => {
      const g = jointGroups.current[k];
      if (!g) return;
      const mid = explode.current * (k - 3.5) * 0.19;
      g.position.copy(joint.pos).addScaledVector(joint.tangent, mid);
      const s = 1 - explode.current * 0.22;
      g.scale.set(s, 1, s);
    });
    telsonMeshes.current.forEach((m) => {
      if (m && m.material !== tierMats[j.tier][8]) m.material = tierMats[j.tier][8];
    });
  });

  return (
    <>
      <fog attach="fog" args={["#c8d4e4", 26, 58]} />
      {/* Dawn sky dome — horizon, warm azimuth glow, no flat wash. */}
      <mesh material={skyMat} renderOrder={-10}>
        <sphereGeometry args={[62, 32, 20]} />
      </mesh>
      <hemisphereLight ref={hemi} args={["#e8eff8", "#7d8ea6", 0.95]} />
      {/* Low warm dawn sun, left-back: long shadows across the slabs. */}
      <directionalLight
        ref={sun}
        position={[-11, 5.2, 6.5]}
        intensity={3.1}
        color="#ffd9ae"
        castShadow
        shadow-mapSize={[qa ? 512 : mobile ? 1024 : 2048, qa ? 512 : mobile ? 1024 : 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={11}
        shadow-camera-bottom={-4}
        shadow-camera-far={42}
        shadow-bias={-0.00035}
        shadow-normalBias={0.02}
      />
      {/* Cool blue rim from the right-back — identity light, rationed. */}
      <directionalLight
        ref={rim}
        position={[10, 6, -7]}
        intensity={1.15}
        color="#7fb0ff"
      />
      <pointLight ref={stingLight} position={[6.5, 0.7, 1.7]} intensity={2.5} color="#1e6bff" />
      {/* Dawn environment for the steel: warm horizon strip, cool sky,
          one blue rim card. No HDR fetch. */}
      <Environment resolution={qa ? 64 : 256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer form="rect" intensity={3.4} position={[0, 6, -9]} scale={[13, 9, 1]} color="#eef3fa" />
          <Lightformer form="rect" intensity={2.2} position={[-8, 0.6, -4]} scale={[9, 2.2, 1]} color="#ffc890" />
          <Lightformer form="rect" intensity={1.0} position={[0, 2, 9]} scale={[13, 6, 1]} color="#c9d8ec" />
          <Lightformer form="rect" intensity={1.5} position={[7, 1, -2]} scale={[1.1, 8, 1]} color="#2f7bff" />
          <Lightformer form="rect" intensity={0.8} position={[0, -6, 0]} scale={[12, 12, 1]} color="#5d6f88" />
        </group>
      </Environment>

      {/* The sun itself, low over the hangars. */}
      <sprite position={[-17.5, 3.1, -27]} scale={[15, 15, 1]}>
        <spriteMaterial
          ref={sunSprite}
          map={sunTex}
          transparent
          opacity={0.95}
          depthWrite={false}
          fog={false}
        />
      </sprite>
      <mesh position={[-17.5, 3.1, -27.5]}>
        <circleGeometry args={[1.15, 40]} />
        <meshBasicMaterial color="#fff0d2" fog={false} transparent opacity={0.95} />
      </mesh>

      {/* Horizon: hangar silhouettes, light poles, fence line in the fog. */}
      <group>
        {[
          { x: -16, w: 12, h: 2.5, z: -27 },
          { x: -4, w: 9, h: 1.9, z: -29 },
          { x: 6.5, w: 11, h: 2.2, z: -28 },
          { x: 17, w: 8, h: 1.7, z: -26 },
        ].map((b, i) => (
          <group key={i} position={[b.x, 0, b.z]}>
            <mesh position={[0, b.h / 2, 0]} material={silhouette}>
              <boxGeometry args={[b.w, b.h, 4]} />
            </mesh>
            <mesh position={[0, b.h + 0.14, 0]} rotation={[0, 0, 0.045]} material={silhouette}>
              <boxGeometry args={[b.w * 1.04, 0.28, 4.4]} />
            </mesh>
          </group>
        ))}
        {[-11, -1, 9.5].map((x, i) => (
          <group key={`pole-${i}`} position={[x, 0, -14.5]}>
            <mesh position={[0, 2.6, 0]}>
              <cylinderGeometry args={[0.05, 0.07, 5.2, 8]} />
              <meshStandardMaterial color="#5d6f88" roughness={0.7} metalness={0.6} />
            </mesh>
            <mesh position={[0.55, 5.15, 0]} rotation={[0, 0, -0.12]}>
              <boxGeometry args={[1.3, 0.07, 0.07]} />
              <meshStandardMaterial color="#5d6f88" roughness={0.7} metalness={0.6} />
            </mesh>
            <mesh position={[1.15, 5.05, 0]}>
              <boxGeometry args={[0.34, 0.1, 0.2]} />
              <meshStandardMaterial
                color="#3a475c" emissive="#ffd9ae" emissiveIntensity={0.85}
                roughness={0.5}
              />
            </mesh>
          </group>
        ))}
        {Array.from({ length: 17 }, (_, i) => (
          <mesh key={`fence-${i}`} position={[-19.2 + i * 2.4, 0.55, -16.5]}>
            <boxGeometry args={[0.07, 1.1, 0.07]} />
            <meshStandardMaterial color="#66788f" roughness={0.8} metalness={0.4} />
          </mesh>
        ))}
        {[0.62, 1.02].map((y) => (
          <mesh key={`rail-${y}`} position={[0, y, -16.5]}>
            <boxGeometry args={[39, 0.035, 0.035]} />
            <meshStandardMaterial color="#66788f" roughness={0.8} metalness={0.4} />
          </mesh>
        ))}
      </group>

      <group ref={tail}>
        {segments.map((seg, i) => (
          <group
            key={i}
            ref={(el) => { segGroups.current[i] = el; }}
            position={seg.pos}
            quaternion={seg.quat}
          >
            {/* Armour shell — angular shield section, bevel stations. */}
            <mesh
              ref={(el) => { segMeshes.current[i] = el; }}
              geometry={seg.geo}
              castShadow
              receiveShadow
              onPointerOver={(e) => {
                e.stopPropagation();
                journey.current.hover = i;
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                journey.current.hover = -1;
                document.body.style.cursor = "";
              }}
              onClick={(e) => {
                e.stopPropagation();
                journey.current.onPick?.(i);
              }}
            />
            {/* Raised dorsal deck plate, bolted. */}
            <mesh
              geometry={seg.deckGeo}
              position={[seg.r * 0.82, -seg.len * 0.02, 0]}
              rotation={[0, Math.PI / 2, 0]}
              castShadow
              receiveShadow
              material={detailMats.dark}
            />
            {/* Swept dorsal blade, rooted in the deck. */}
            <mesh
              geometry={seg.bladeGeo}
              position={[seg.r * 0.9, seg.len * 0.04, 0]}
              castShadow
              material={tierMats[2][i]}
              ref={(el) => { tierMeshes.current[i][0] = el; }}
            />
            {/* Raised lateral armour plate — breaks the flank into machined
                planes that catch dawn light at different angles. */}
            <mesh
              geometry={seg.cheekGeo}
              position={[-seg.r * 0.04, -seg.len * 0.03, seg.r * 0.88]}
              castShadow
              receiveShadow
              material={tierMats[2][i]}
              ref={(el) => { tierMeshes.current[i][1] = el; }}
            />
            <mesh
              geometry={seg.cheekGeo}
              position={[-seg.r * 0.04, -seg.len * 0.03, -seg.r * 0.88]}
              rotation={[Math.PI, 0, 0]}
              castShadow
              material={tierMats[2][i]}
              ref={(el) => { tierMeshes.current[i][2] = el; }}
            />
            {/* Hex bolts: deck corners + flank rows. */}
            {[
              [seg.r * 1.06, -seg.len * 0.3, seg.r * 0.3],
              [seg.r * 1.06, -seg.len * 0.3, -seg.r * 0.3],
              [seg.r * 1.06, seg.len * 0.26, seg.r * 0.3],
              [seg.r * 1.06, seg.len * 0.26, -seg.r * 0.3],
            ].map((p, k) => (
              <mesh
                key={`bolt-${k}`}
                position={p as [number, number, number]}
                rotation={[0, 0, Math.PI / 2]}
                material={detailMats.bolt}
              >
                <cylinderGeometry args={[seg.r * 0.075, seg.r * 0.075, seg.r * 0.09, 6]} />
              </mesh>
            ))}
            {[1, -1].map((side) =>
              [-0.24, 0.02, 0.28].map((fy) => (
                <mesh
                  key={`cbolt-${side}-${fy}`}
                  position={[seg.r * 0.3, seg.len * fy, side * seg.r * 0.94]}
                  rotation={[Math.PI / 2, 0, 0]}
                  material={detailMats.bolt}
                >
                  <cylinderGeometry args={[seg.r * 0.065, seg.r * 0.065, seg.r * 0.08, 6]} />
                </mesh>
              )),
            )}
            {/* Vent slits on the camera flank. */}
            {[-0.2, -0.02, 0.16].map((fy) => (
              <mesh
                key={`vent-${fy}`}
                position={[-seg.r * 0.34, seg.len * fy, seg.r * 0.93]}
                rotation={[0.5, 0, 0.22]}
                material={detailMats.vent}
              >
                <boxGeometry args={[seg.r * 0.5, seg.r * 0.09, seg.r * 0.06]} />
              </mesh>
            ))}
            {/* Rear collar + emissive seam line. */}
            <mesh
              geometry={seg.collarGeo}
              position={[0, -seg.len * 0.42, 0]}
              castShadow
              material={detailMats.dark}
            />
            <mesh geometry={seg.seamGeo} position={[0, -seg.len * 0.315, 0]}>
              <meshStandardMaterial
                ref={(el) => { seamMats.current[i] = el; }}
                color="#101a29"
                roughness={0.4}
                metalness={0.6}
                emissive="#1e6bff"
                emissiveIntensity={0}
              />
            </mesh>
          </group>
        ))}

        {/* Bellows joints: ball + ribs, no gap ever shows. */}
        {joints.map((joint, k) => (
          <group
            key={`joint-${k}`}
            ref={(el) => { jointGroups.current[k] = el; }}
            position={joint.pos}
            quaternion={joint.quat}
          >
            <mesh scale={[0.92, 1.25, 0.92]} castShadow material={detailMats.joint}>
              <sphereGeometry args={[joint.r * 0.68, 24, 18]} />
            </mesh>
            {[-0.34, 0, 0.34].map((fy) => (
              <mesh
                key={fy}
                position={[0, joint.r * fy, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={detailMats.jointRib}
              >
                <torusGeometry args={[joint.r * 0.68, joint.r * 0.065, 10, 36]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Telson: angular bulb + flattened blade at the ground. */}
        <group position={tipPos} quaternion={tipQuat}>
          <mesh
            geometry={armourGeometry(0.42, 0.95)}
            position={[0, 0.18, 0]}
            castShadow
            material={tierMats[2][8]}
            ref={(el) => { telsonMeshes.current[0] = el; }}
          />
          <mesh
            position={[0, 1.02, 0]}
            scale={[1, 1, 0.3]}
            castShadow
            material={tierMats[2][8]}
            ref={(el) => { telsonMeshes.current[1] = el; }}
          >
            <coneGeometry args={[0.34, 1.5, 4]} />
          </mesh>
          <mesh position={[0, 1.78, 0]}>
            <sphereGeometry args={[0.08, 20, 16]} />
            <meshStandardMaterial
              ref={tipMat}
              color="#1e6bff"
              emissive="#1e6bff"
              emissiveIntensity={0.7}
              roughness={0.3}
            />
          </mesh>
        </group>

        {/* Octagonal plinth planted in the concrete, bolted down. */}
        <group position={[-7.5, 0, 0]}>
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow material={detailMats.dark}>
            <cylinderGeometry args={[1.45, 1.65, 0.32, 8]} />
          </mesh>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow material={detailMats.jointRib}>
            <cylinderGeometry args={[1.12, 1.3, 0.34, 8]} />
          </mesh>
          {Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
            return (
              <mesh
                key={k}
                position={[Math.cos(a) * 1.42, 0.36, Math.sin(a) * 1.42]}
                material={detailMats.bolt}
              >
                <cylinderGeometry args={[0.07, 0.07, 0.1, 6]} />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* Concrete yard: slab joints, aggregate, damp stains. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[110, 110]} />
        <meshStandardMaterial
          ref={groundMat}
          map={groundTex}
          bumpMap={groundTex}
          bumpScale={0.22}
          color="#96a9bf"
          roughness={0.46}
          metalness={0.06}
          envMapIntensity={0.55}
        />
      </mesh>
      {/* Painted yard ring, worn. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.4, 0.014, 0.6]}>
        <ringGeometry args={[8.9, 9.22, 110]} />
        <meshBasicMaterial color="#eef3f9" transparent opacity={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.4, 0.013, 0.6]}>
        <ringGeometry args={[6.1, 6.22, 96]} />
        <meshBasicMaterial color="#eef3f9" transparent opacity={0.28} />
      </mesh>
      {/* Centreline dashes running under the tail. */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh
          key={`dash-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[-8.6 + i * 1.72, 0.015, 3.05]}
        >
          <planeGeometry args={[0.95, 0.14]} />
          <meshBasicMaterial color="#eef3f9" transparent opacity={0.55} />
        </mesh>
      ))}
      {/* Hazard chevrons where the sting lands. */}
      {[-1, 0, 1].map((k) => (
        <mesh
          key={`chev-${k}`}
          rotation={[-Math.PI / 2, 0, Math.PI / 4]}
          position={[6.45 + k * 0.62, 0.016, 1.35]}
        >
          <planeGeometry args={[0.85, 0.2]} />
          <meshBasicMaterial
            color={k === 0 ? "#1e6bff" : "#eef3f9"}
            transparent
            opacity={k === 0 ? 0.75 : 0.55}
          />
        </mesh>
      ))}
      {/* Painted station numerals + markers on the concrete. */}
      {segments.map((seg, i) => (
        <group key={`paint-${i}`}>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[seg.pos.x, 0.017, 4.15]}
          >
            <planeGeometry args={[1.15, 1.15]} />
            <meshBasicMaterial
              ref={(el) => { numeralMats.current[i] = el; }}
              map={numeralTex[i]}
              transparent
              opacity={0.8}
              depthWrite={false}
            />
          </mesh>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[seg.pos.x, 0.018, 3.05]}
          >
            <circleGeometry args={[0.16, 28]} />
            <meshBasicMaterial
              ref={(el) => { markerMats.current[i] = el; }}
              color="#46566e"
              transparent
              opacity={0.5}
            />
          </mesh>
        </group>
      ))}
      {/* Wet-ground streak under the sting — fake reflection, tier-cheap. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6.45, 0.02, 2.6]}>
        <planeGeometry args={[0.5, 5.4]} />
        <meshBasicMaterial
          ref={streakMat}
          color="#1e6bff"
          transparent
          opacity={0.12}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

export default function Yard({
  journey,
  frozen,
  tier,
}: {
  journey: MutableRefObject<JourneyState>;
  frozen: boolean;
  tier: Tier;
}) {
  const invalidateRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    journey.current.tier = tier;
    invalidateRef.current?.();
  }, [tier, journey]);
  useEffect(() => {
    invalidateRef.current?.();
  }, [frozen]);

  const mobile =
    typeof window !== "undefined" && window.innerWidth < 640;
  // QA force (?gl=1 on a software renderer): render at DPR 1 so headless
  // screenshots finish; real devices keep the 1.75 / 1.5 caps.
  const qa =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("gl") === "1";
  return (
    <Canvas
      camera={{ position: [-0.25, 3.15, 16.6], fov: mobile ? 50 : 37, near: 0.1, far: 140 }}
      dpr={[1, qa ? 1 : mobile ? 1.5 : 1.75]}
      shadows
      gl={{ antialias: !qa, powerPreference: "high-performance" }}
      frameloop={frozen ? "demand" : "always"}
      onCreated={(state) => {
        invalidateRef.current = state.invalidate;
        journey.current.invalidate = state.invalidate;
        // Honest readout: know when this is a software rasteriser so the
        // page never parades a headless frame rate as a device result.
        try {
          const gl = state.gl.getContext();
          const ext = gl.getExtension("WEBGL_debug_renderer_info");
          const renderer = ext
            ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
            : "";
          journey.current.software =
            /swiftshader|llvmpipe|software rasterizer|angle \(google/i.test(renderer);
        } catch {
          journey.current.software = false;
        }
        state.invalidate();
      }}
      aria-hidden
    >
      <YardScene journey={journey} frozen={frozen} qa={qa} />
    </Canvas>
  );
}
