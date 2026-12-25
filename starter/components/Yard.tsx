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

const FOG = new THREE.Color("#a9bccd");
const PAPER = new THREE.Color("#e8eef6");
const INK = new THREE.Color("#0b1220");
const LAMP = new THREE.Color("#1e6bff");
const STEEL = new THREE.Color("#46566e");

const GROUNDS = [
  { fog: FOG, hemi: 1.0, sun: 2.35, sunColor: new THREE.Color("#ffd9ae") },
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
    g.fillStyle = "#a7b2c0";
    g.fillRect(0, 0, 512, 512);
    // Brushed grain along V (segment length).
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const l = 24 + Math.random() * 90;
      const v = 138 + Math.floor(Math.random() * 52);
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
      g.strokeStyle = `rgba(214,222,232,${0.04 + Math.random() * 0.1})`;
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
      g.fillStyle = "rgba(38,50,70,0.45)";
      g.fillRect(x, y, w, h);
      g.fillStyle = "rgba(226,234,244,0.5)";
      if (w > h) g.fillRect(x, y + h, w, 1.6);
      else g.fillRect(x + w, y, 1.6, h);
    };
    // One saw-cut per tile edge only — joints are rare events in a
    // poured apron, never a tile grid.
    joint(0, 0, 512, 3);
    joint(0, 0, 3, 512);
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

/** Radial pool of light — alpha falls to zero, no hard decal edge. */
function poolTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(210,230,255,1)");
  grad.addColorStop(0.25, "rgba(90,150,255,0.75)");
  grad.addColorStop(0.6, "rgba(30,107,255,0.32)");
  grad.addColorStop(1, "rgba(30,107,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** Wet-ground streak: bright at the sting, dissolving down its length
 *  and across its width — light spreading, not a blue rectangle. */
function streakTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 512;
  const g = c.getContext("2d")!;
  const img = g.createImageData(128, 512);
  for (let y = 0; y < 512; y++) {
    const along = Math.pow(1 - y / 512, 1.7);
    for (let x = 0; x < 128; x++) {
      const across = Math.pow(1 - Math.abs(x - 64) / 64, 2.1);
      const a = Math.max(0, along * across);
      const k = (y * 128 + x) * 4;
      img.data[k] = 120; img.data[k + 1] = 175; img.data[k + 2] = 255;
      img.data[k + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}

/** Hangar skin: panel seams, window strip, grime at the foot. */
function hangarTexture() {
  return canvasTexture(512, (g) => {
    g.fillStyle = "#8fa2ba";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      const v = 118 + Math.floor(Math.random() * 70);
      g.fillStyle = `rgba(${v - 14},${v},${v + 16},${0.1 + Math.random() * 0.2})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    // Vertical cladding seams.
    g.fillStyle = "rgba(52,68,92,0.5)";
    for (let x = 0; x <= 512; x += 32) g.fillRect(x, 0, 2, 512);
    g.fillStyle = "rgba(230,238,248,0.35)";
    for (let x = 2; x <= 512; x += 32) g.fillRect(x, 0, 1.4, 512);
    // Window strip, some lit warm.
    for (let x = 24; x < 480; x += 56) {
      const lit = Math.random() < 0.3;
      g.fillStyle = lit ? "rgba(255,205,150,0.92)" : "rgba(34,50,74,0.88)";
      g.fillRect(x, 92, 38, 58);
      g.fillStyle = "rgba(230,238,248,0.5)";
      g.fillRect(x, 92, 38, 3);
      g.fillRect(x + 18, 92, 2.4, 58);
    }
    // Grime foot + streaks.
    const grad = g.createLinearGradient(0, 380, 0, 512);
    grad.addColorStop(0, "rgba(44,58,80,0)");
    grad.addColorStop(1, "rgba(44,58,80,0.42)");
    g.fillStyle = grad;
    g.fillRect(0, 380, 512, 132);
  });
}

/** Chain-link fence skin, alpha diamonds. */
function fenceTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(210,222,238,0.85)";
  g.lineWidth = 3.2;
  for (let i = -128; i < 256; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(56, 2);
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

/** Curved shield section: 30 points around a superellipse — dorsal deck
 *  gently crowned, shoulders rolled, ventral keel tucked. Smooth-shaded
 *  indexed sweep, so light travels across the plate instead of stopping
 *  at flat facets. */
const SECTION: [number, number][] = Array.from({ length: 30 }, (_, i) => {
  const a = (i / 30) * Math.PI * 2;
  const cx = Math.cos(a);
  const sz = Math.sin(a);
  const px = Math.sign(cx) * Math.pow(Math.abs(cx), 0.62);
  const pz = Math.sign(sz) * Math.pow(Math.abs(sz), 0.78);
  // Dorsal (+x) crowned flat-ish, ventral (-x) pulled to a keel.
  const x = px > 0 ? px * 0.9 : px * 1.02;
  const z = pz * (px < -0.55 ? 0.72 : 0.97);
  return [x, z] as [number, number];
});

function sweepGeometry(
  r: number,
  stations: { y: number; s: number }[],
  capStart = true,
  capEnd = true,
) {
  const n = SECTION.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  stations.forEach((st) => {
    for (let i = 0; i <= n; i++) {
      const [x, z] = SECTION[i % n];
      pos.push(x * r * st.s, st.y, z * r * st.s);
      uv.push(i / n, st.y * 1.6);
    }
  });
  const ringSize = n + 1;
  for (let sIdx = 0; sIdx < stations.length - 1; sIdx++) {
    for (let i = 0; i < n; i++) {
      const a = sIdx * ringSize + i;
      const b = a + 1;
      const d = a + ringSize;
      const c = d + 1;
      idx.push(a, d, c, a, c, b);
    }
  }
  const cap = (ringIdx: number, y: number, flip: boolean) => {
    const centre = pos.length / 3;
    pos.push(0, y, 0);
    uv.push(0.5, 0.5);
    for (let i = 0; i < n; i++) {
      const a = ringIdx * ringSize + i;
      const b = a + 1;
      if (flip) idx.push(centre, b, a);
      else idx.push(centre, a, b);
    }
  };
  if (capStart) cap(0, stations[0].y, true);
  if (capEnd) cap(stations.length - 1, stations[stations.length - 1].y, false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Main armour shell: rear bevel, full plate, shingle lip over the joint. */
function armourGeometry(r: number, len: number) {
  // Dark core under the shingles: bevelled in, full, bevelled out.
  return sweepGeometry(r, [
    { y: -0.62 * len, s: 0.6 },
    { y: -0.54 * len, s: 0.86 },
    { y: -0.44 * len, s: 0.95 },
    { y: 0.3 * len, s: 0.93 },
    { y: 0.48 * len, s: 0.82 },
    { y: 0.62 * len, s: 0.56 },
  ]);
}

/** One overlapping armour shingle: raised rear lip with a machined
 *  chamfer, crowned body, front edge tucked under the next plate.
 *  Three per segment, each overlapping the one ahead of it. */
function shingleGeometry(r: number, len: number) {
  return sweepGeometry(r, [
    { y: -0.5 * len, s: 0.99 },
    { y: -0.46 * len, s: 1.07 },
    { y: -0.38 * len, s: 1.085 },
    { y: -0.3 * len, s: 1.045 },
    { y: 0.18 * len, s: 1.005 },
    { y: 0.4 * len, s: 0.97 },
    { y: 0.5 * len, s: 0.94 },
  ], false, false);
}

/** Telson blade: curved spine, elliptical section flattening to a
 *  true point — a sting, not a cone with a ball on it. */
function telsonGeometry() {
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.1, 0),
    new THREE.Vector3(0.03, 0.42, 0),
    new THREE.Vector3(-0.05, 0.95, 0),
    new THREE.Vector3(-0.01, 1.38, 0),
    new THREE.Vector3(0.07, 1.74, 0),
  ]);
  const rings = 22;
  const sides = 20;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k <= rings; k++) {
    const t = k / rings;
    const p = spine.getPoint(t);
    const tan = spine.getTangent(t).normalize();
    const side = new THREE.Vector3(0, 0, 1);
    const up = new THREE.Vector3().crossVectors(side, tan).normalize();
    const rad = 0.3 * Math.pow(1 - t, 0.62) + 0.004;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const off = up.clone().multiplyScalar(Math.cos(a) * rad)
        .addScaledVector(side, Math.sin(a) * rad * 0.44);
      pos.push(p.x + off.x, p.y + off.y, p.z + off.z);
      uv.push(i / sides, t * 2);
    }
  }
  for (let k = 0; k < rings; k++) {
    for (let i = 0; i < sides; i++) {
      const a = k * (sides + 1) + i;
      idx.push(a, a + sides + 1, a + sides + 2, a, a + sides + 2, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Short angular band — collar at the rear, emissive seam line. */
function bandGeometry(r: number, len: number, scale: number) {
  return sweepGeometry(r, [
    { y: -len / 2, s: scale * 0.94 },
    { y: -len * 0.32, s: scale },
    { y: len * 0.32, s: scale },
    { y: len / 2, s: scale * 0.94 },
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
function bladeGeometry(r: number, len: number, tall = 1) {
  // Sculpted fin: curved leading edge sweeping back, thick root,
  // rounded crest — a cast volume, never a flat cardboard triangle.
  const shape = new THREE.Shape();
  shape.moveTo(-0.3 * len, 0);
  shape.quadraticCurveTo(-0.05 * len, 0.1 * r, 0.26 * len, 0.02 * r);
  shape.quadraticCurveTo(0.1 * len, 0.3 * r * tall, -0.04 * len, 0.46 * r * tall);
  shape.quadraticCurveTo(-0.16 * len, 0.3 * r * tall, -0.24 * len, 0.12 * r);
  shape.quadraticCurveTo(-0.29 * len, 0.04 * r, -0.3 * len, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.3 * r, bevelEnabled: true,
    bevelThickness: 0.09 * r, bevelSize: 0.08 * r, bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.15 * r);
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
  shingleGeos: THREE.BufferGeometry[];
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
      // Every module is authored differently: shingle lengths, deck and
      // cheek proportions, fin height all vary by segment so the eye
      // never reads nine copies of one part.
      const v = [
        { sh: [0.5, 0.4, 0.44], deck: 0.5, cheek: 0.46, fin: 0.8 },
        { sh: [0.42, 0.52, 0.38], deck: 0.4, cheek: 0.38, fin: 1.05 },
        { sh: [0.46, 0.42, 0.5], deck: 0.56, cheek: 0.5, fin: 0.9 },
        { sh: [0.38, 0.48, 0.42], deck: 0.44, cheek: 0.34, fin: 1.18 },
        { sh: [0.52, 0.4, 0.46], deck: 0.6, cheek: 0.54, fin: 0.95 },
        { sh: [0.44, 0.5, 0.4], deck: 0.42, cheek: 0.4, fin: 1.1 },
        { sh: [0.48, 0.38, 0.52], deck: 0.52, cheek: 0.44, fin: 0.85 },
        { sh: [0.4, 0.46, 0.42], deck: 0.46, cheek: 0.36, fin: 1.22 },
        { sh: [0.46, 0.44, 0.4], deck: 0.38, cheek: 0.42, fin: 1.0 },
      ][i];
      return {
        pos, quat, normal: n, tangent, r, len,
        geo: armourGeometry(r, len),
        collarGeo: bandGeometry(r, len * 0.13, 1.045),
        seamGeo: bandGeometry(r, len * 0.022, 0.985),
        shingleGeos: v.sh.map((f) => shingleGeometry(r, len * f)),
        deckGeo: plateGeometry(r * 0.66, len * v.deck, r * 0.2, 0.62),
        bladeGeo: bladeGeometry(r, len, v.fin),
        cheekGeo: plateGeometry(r * 0.68, len * v.cheek, r * 0.26, 0.48),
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
      Array.from({ length: 9 }, (_, i) => {
        // Powder-coat, not chrome: high roughness, low metalness, no
        // clearcoat — highlight is a broad soft sheen, never a blown
        // streak. Wear varies per segment so no two modules match.
        const wear = [0, 0.1, -0.06, 0.16, 0.03, -0.1, 0.13, 0.05, -0.03][i];
        return new THREE.MeshStandardMaterial({
          color: shade(i, "#546a84", "#7d92ab").offsetHSL(0, 0, wear * 0.35),
          map: steel, roughnessMap: steel, bumpMap: steel, bumpScale: 0.006,
          roughness: 0.66 + wear,
          metalness: 0.32,
          envMapIntensity: 0.5,
        });
      }),
      // T3 frosted glass.
      Array.from({ length: 9 }, () =>
        new THREE.MeshPhysicalMaterial({
          color: "#b9cde6", transparent: true, opacity: 0.42,
          roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12,
          envMapIntensity: 1.7, iridescence: 0.35, iridescenceIOR: 1.3,
          depthWrite: false,
        })),
      // T4 obsidian with blue seams (finale material).
      Array.from({ length: 9 }, () =>
        new THREE.MeshStandardMaterial({
          color: "#101b2c", map: steel,
          roughness: 0.6, metalness: 0.34,
          envMapIntensity: 0.4,
          emissive: "#0d2c63", emissiveIntensity: 0.3,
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
    float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    col += (dither - 0.5) * 0.012;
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
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.2);
    // Contour lines the audit can actually see: thin bright bands
    // sweeping the plate, white core inside lamp blue.
    float f = fract(vWorld.y * 2.1 + vWorld.x * 0.45 - uTime * 0.1);
    float d = min(f, 1.0 - f);
    float line = 1.0 - smoothstep(0.0, 0.05, d);
    float f2 = fract(vWorld.y * 6.3 + vWorld.x * 1.35 - uTime * 0.1);
    float d2 = min(f2, 1.0 - f2);
    float fine = (1.0 - smoothstep(0.0, 0.035, d2)) * 0.35;
    vec3 base = vec3(0.13, 0.19, 0.29);
    vec3 lamp = vec3(0.1, 0.3, 0.82);
    vec3 col = base + lamp * (fresnel * 0.42 + line * 0.55 + fine * 0.6)
      + vec3(0.6, 0.74, 0.95) * line * 0.16;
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
  const poolMat = useRef<THREE.MeshBasicMaterial>(null!);
  const paintMats = useRef<{ m: THREE.MeshBasicMaterial; base: number }[]>([]);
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
        color: "#31445e", roughness: 0.68, metalness: 0.35,
      }),
      bolt: new THREE.MeshStandardMaterial({
        color: "#7e90a8", roughness: 0.58, metalness: 0.5,
      }),
      vent: new THREE.MeshStandardMaterial({
        color: "#101927", roughness: 0.8, metalness: 0.2,
      }),
      joint: new THREE.MeshStandardMaterial({
        color: "#24344a", roughness: 0.74, metalness: 0.3,
      }),
      jointRib: new THREE.MeshStandardMaterial({
        color: "#4a5f7c", roughness: 0.64, metalness: 0.4,
      }),
      core: new THREE.MeshStandardMaterial({
        color: "#1d2c42", roughness: 0.76, metalness: 0.3,
      }),
    }),
    [],
  );

  const silhouette = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#5d738f", roughness: 0.9, metalness: 0.08,
      }),
    [],
  );
  const fenceTex = useMemo(() => fenceTexture(), []);
  const poolTex = useMemo(() => poolTexture(), []);
  const streakTex = useMemo(() => streakTexture(), []);
  const telsonGeo = useMemo(() => telsonGeometry(), []);
  const groundTex = useMemo(() => {
    const tex = concreteTexture();
    tex.repeat.set(4, 4);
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
      ? { pos: new THREE.Vector3(0.2, 3.4, 26), look: new THREE.Vector3(-0.3, 1.0, 0) }
      : { pos: new THREE.Vector3(1.0, 3.45, 20.2), look: new THREE.Vector3(-0.85, 3.6, 0) };
    const dist = [15.2, 13.8, 12.4, 11.8, 12.8, 11.2, 10.2, 10.6, 11.4];
    const yOff = [1.1, 0.3, 1.6, 0.7, 0.95, 1.8, 0.4, 1.3, 0.55];
    const lookOff = [0.4, 0.1, 0.45, 0.1, 0.05, -0.4, -0.1, 0.3, -0.35];
    const stations = segments.map((seg, i) => {
      if (mobile) {
        // Segment rides in the top half; the sheet owns the bottom.
        return {
          pos: new THREE.Vector3(seg.pos.x * 0.62 + 0.7, seg.pos.y + 0.4, 13.1 + (8 - i) * 0.55),
          look: new THREE.Vector3(seg.pos.x * 0.8, seg.pos.y - 3.0, 0),
        };
      }
      if (i === 4) {
        // Performance: focal segment whole in frame, rail clear right.
        return {
          pos: new THREE.Vector3(seg.pos.x + 1.3, seg.pos.y + 0.45, 12.9),
          look: new THREE.Vector3(seg.pos.x - 2.0, seg.pos.y + 0.6, 0),
        };
      }
      if (i === 8) {
        // Ship: whole last segment AND the telson blade in frame,
        // panel left, subject right, rail clear.
        return {
          pos: new THREE.Vector3(2.4, 2.7, 11.2),
          look: new THREE.Vector3(4.35, 2.15, 0),
        };
      }
      const panelLeft = i % 2 === 0;
      const side = panelLeft ? -1 : 1;
      return {
        pos: new THREE.Vector3(
          seg.pos.x + side * 1.15 + 0.9, seg.pos.y + yOff[i], dist[i],
        ),
        look: new THREE.Vector3(
          seg.pos.x + side * 1.6, seg.pos.y + lookOff[i] + 0.55, 0,
        ),
      };
    });
    const finale = mobile
      ? { pos: new THREE.Vector3(1.4, 2.0, 14.5), look: new THREE.Vector3(4.9, 0.15, 0) }
      : { pos: new THREE.Vector3(1.7, 1.7, 12.4), look: new THREE.Vector3(5.0, 1.25, 0) };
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
    rim.current.intensity = 0.65 + finale * 0.25;
    stingLight.current.intensity = 0.7 + finale * 9;
    tipMat.current.emissiveIntensity =
      0.35 + finale * 3.1 + (frozen ? 0 : Math.sin(t * 1.6) * 0.12);
    streakMat.current.opacity = 0.03 + finale * 0.42;
    poolMat.current.opacity = 0.04 + finale * 0.58;
    for (const p of paintMats.current) {
      if (p?.m) p.m.opacity = p.base * (1 - night * 0.8);
    }
    groundMat.current.color
      .set("#97aac0")
      .lerp(new THREE.Color("#131e2f"), night);
    groundMat.current.envMapIntensity = 0.85 * (1 - night * 0.9);
    groundMat.current.roughness = 0.34 + night * 0.18;
    silhouette.color.set("#5d738f").lerp(new THREE.Color("#1a2639"), night);
    sunSprite.current.opacity = (j.ground === 0 ? 0.55 : 0.2) * (1 - finale);
    tail.current.position.y = -0.2 * finale + (frozen ? 0 : Math.sin(t * 0.5) * 0.02);
    tail.current.rotation.z = -0.026 * finale;
    // Mobile hero: yaw the arc so base, busur and sting share one
    // portrait frame; unwinds as scroll travels to station 01.
    const heroAmt = mobile
      ? 1 - THREE.MathUtils.smoothstep(p, 0.05, 0.95)
      : 0;
    tail.current.rotation.y = heroAmt * -0.42;
    // Whole curve in one portrait frame: base, arc and sting above the
    // sheet; scale returns to 1 as the camera travels to station 01.
    tail.current.scale.setScalar(1 - heroAmt * 0.3);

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
      const shaderOn = j.shader && i === j.active && p > 0.55 && p < 9.6;
      const shell = segMeshes.current[i];
      const shellWant = shaderOn ? shaderMat : detailMats.core;
      if (shell && shell.material !== shellWant) shell.material = shellWant;
      for (const m of tierMeshes.current[i]) {
        if (!m) continue;
        const want = shaderOn ? shaderMat : tierMats[j.tier][i];
        if (m.material !== want) m.material = want;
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
        numeral.opacity = on ? 0.95 : 0.62;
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
      <fog attach="fog" args={["#a9bccd", 24, 58]} />
      {/* Dawn sky dome — horizon, warm azimuth glow, no flat wash. */}
      <mesh material={skyMat} renderOrder={-10}>
        <sphereGeometry args={[62, 32, 20]} />
      </mesh>
      <hemisphereLight ref={hemi} args={["#e8eff8", "#7d8ea6", 0.95]} />
      {/* Low warm dawn sun, left-back: long shadows across the slabs. */}
      <directionalLight
        ref={sun}
        position={[-11, 5.2, 6.5]}
        intensity={2.35}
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
        intensity={0.65}
        color="#7fb0ff"
      />
      <pointLight ref={stingLight} position={[6.55, 0.55, 0.9]} intensity={2.5} color="#1e6bff" distance={10} decay={2} />
      {/* Dawn environment for the steel: warm horizon strip, cool sky,
          one blue rim card. No HDR fetch. */}
      <Environment resolution={qa ? 64 : 256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer form="rect" intensity={1.5} position={[0, 6, -9]} scale={[13, 9, 1]} color="#eef3fa" />
          <Lightformer form="rect" intensity={1.1} position={[-8, 0.6, -4]} scale={[9, 2.2, 1]} color="#ffc890" />
          <Lightformer form="rect" intensity={0.45} position={[0, 2, 9]} scale={[13, 6, 1]} color="#c9d8ec" />
          <Lightformer form="rect" intensity={0.65} position={[7, 1, -2]} scale={[1.1, 8, 1]} color="#2f7bff" />
          <Lightformer form="rect" intensity={0.4} position={[0, -6, 0]} scale={[12, 12, 1]} color="#5d6f88" />
        </group>
      </Environment>

      {/* The sun itself, low over the hangars. */}
      <sprite position={[-17.5, 3.1, -27]} scale={[11, 11, 1]}>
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

      {/* Horizon: hangars with cladding, window strips, parapets and
          roof plant; lamps with bases and heads; chain-link fence. */}
      <group>
        {/* ONE hero building, authored: hangar door with ribs and a
            personnel door, window strip, parapet, roof plant, wall
            lights. Everything behind it is fog silhouette only. */}
        <group position={[-15, 0, -19]} rotation={[0, 0.16, 0]}>
          <mesh position={[0, 2.6, 0]} material={silhouette} castShadow receiveShadow>
            <boxGeometry args={[17, 5.2, 6]} />
          </mesh>
          <mesh position={[0, 5.34, 0]} material={detailMats.dark}>
            <boxGeometry args={[17.5, 0.3, 6.5]} />
          </mesh>
          <mesh position={[-4.6, 5.85, -0.8]} material={detailMats.jointRib}>
            <boxGeometry args={[2.6, 0.75, 1.8]} />
          </mesh>
          <mesh position={[3.4, 5.72, 0.6]} material={detailMats.dark}>
            <boxGeometry args={[1.6, 0.5, 1.3]} />
          </mesh>
          {/* main hangar door, ribbed, slightly proud of the wall */}
          <mesh position={[-2.2, 1.95, 3.06]} material={detailMats.core}>
            <boxGeometry args={[8.6, 3.9, 0.14]} />
          </mesh>
          {Array.from({ length: 9 }, (_, k) => (
            <mesh key={k} position={[-6.1 + k * 0.98, 1.95, 3.16]} material={detailMats.jointRib}>
              <boxGeometry args={[0.1, 3.9, 0.07]} />
            </mesh>
          ))}
          <mesh position={[-2.2, 3.98, 3.14]} material={detailMats.dark}>
            <boxGeometry args={[8.9, 0.22, 0.16]} />
          </mesh>
          {/* personnel door + step + wall light */}
          <mesh position={[4.4, 1.05, 3.07]} material={detailMats.dark}>
            <boxGeometry args={[0.95, 2.1, 0.12]} />
          </mesh>
          <mesh position={[4.4, 0.09, 3.45]} receiveShadow>
            <boxGeometry args={[1.5, 0.18, 0.8]} />
            <meshStandardMaterial color="#7d90aa" roughness={0.9} />
          </mesh>
          <mesh position={[4.4, 2.42, 3.16]}>
            <boxGeometry args={[0.34, 0.1, 0.12]} />
            <meshStandardMaterial color="#3a475c" emissive="#ffd9ae" emissiveIntensity={1.8} />
          </mesh>
          {/* window strip right of the door, two lit warm */}
          {[5.9, 7.1].map((x, k) => (
            <mesh key={x} position={[x, 3.1, 3.05]}>
              <boxGeometry args={[0.95, 1.15, 0.08]} />
              <meshStandardMaterial
                color={k === 0 ? "#ffcd96" : "#22334c"}
                emissive={k === 0 ? "#ffb37c" : "#0b1220"}
                emissiveIntensity={k === 0 ? 0.85 : 0}
                roughness={0.35}
              />
            </mesh>
          ))}
          {/* painted yard sign on the wall */}
          <mesh position={[6.5, 4.35, 3.06]}>
            <boxGeometry args={[2.6, 0.62, 0.07]} />
            <meshStandardMaterial color="#16233a" roughness={0.7} />
          </mesh>
          <mesh position={[6.5, 4.35, 3.11]}>
            <boxGeometry args={[2.3, 0.13, 0.02]} />
            <meshStandardMaterial color="#eef3f9" roughness={0.6} />
          </mesh>
        </group>
        {/* distant silhouettes dissolving into fog — no windows, no detail */}
        {[
          { x: 9, w: 15, h: 3.4, z: -38 },
          { x: 24, w: 12, h: 2.6, z: -34 },
          { x: -27, w: 13, h: 2.9, z: -36 },
        ].map((b, i) => (
          <mesh key={i} position={[b.x, b.h / 2, b.z]}>
            <boxGeometry args={[b.w, b.h, 5]} />
            <meshStandardMaterial color="#687f9c" roughness={0.95} />
          </mesh>
        ))}
        {/* antenna mast on the far hangar */}
        <group position={[-6.2, 3.4, -20.5]}>
          <mesh position={[0, 4.6, 0]} material={detailMats.dark}>
            <cylinderGeometry args={[0.035, 0.06, 3.6, 8]} />
          </mesh>
          <mesh position={[0, 5.9, 0]}>
            <sphereGeometry args={[0.09, 12, 10]} />
            <meshStandardMaterial color="#1e6bff" emissive="#1e6bff" emissiveIntensity={1.6} />
          </mesh>
        </group>
        {[-15.5, 14.6].map((x, i) => (
          <group key={`pole-${i}`} position={[x, 0, -14.5]}>
            <mesh position={[0, 0.3, 0]} castShadow material={detailMats.dark}>
              <cylinderGeometry args={[0.22, 0.3, 0.6, 10]} />
            </mesh>
            <mesh position={[0, 2.9, 0]} castShadow>
              <cylinderGeometry args={[0.085, 0.14, 5.2, 12]} />
              <meshStandardMaterial color="#46566e" roughness={0.65} metalness={0.4} />
            </mesh>
            <mesh position={[i === 0 ? 0.62 : -0.62, 5.42, 0]} rotation={[0, 0, i === 0 ? -0.1 : 0.1]}>
              <boxGeometry args={[1.45, 0.09, 0.09]} />
              <meshStandardMaterial color="#46566e" roughness={0.65} metalness={0.4} />
            </mesh>
            <mesh position={[i === 0 ? 1.3 : -1.3, 5.32, 0]} material={detailMats.dark}>
              <boxGeometry args={[0.52, 0.13, 0.26]} />
            </mesh>
            <mesh position={[i === 0 ? 1.3 : -1.3, 5.24, 0]}>
              <boxGeometry args={[0.42, 0.04, 0.18]} />
              <meshStandardMaterial
                color="#3a475c" emissive="#ffd9ae" emissiveIntensity={1.5}
                roughness={0.5}
              />
            </mesh>
          </group>
        ))}
        {/* chain-link fence: posts with caps, top rail, mesh skin */}
        {Array.from({ length: 15 }, (_, i) => (
          <group key={`fence-${i}`} position={[-18.2 + i * 2.6, 0, -16.5]}>
            <mesh position={[0, 0.62, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.07, 1.24, 10]} />
              <meshStandardMaterial color="#5d6f88" roughness={0.5} metalness={0.75} />
            </mesh>
            <mesh position={[0, 1.27, 0]} material={detailMats.jointRib}>
              <sphereGeometry args={[0.065, 10, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.18, -16.5]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 37, 10]} />
          <meshStandardMaterial color="#5d6f88" roughness={0.5} metalness={0.75} />
        </mesh>
        <mesh position={[0, 0.62, -16.5]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 37, 10]} />
          <meshStandardMaterial color="#5d6f88" roughness={0.55} metalness={0.6} />
        </mesh>
        {/* yard props with material thickness: jersey barriers, crates,
            barrels, cones — the yard is a place, not a stage flat */}
        {[[-12.6, -3.4, 0.22]].map(([x, z, ry], i) => (
          <group key={`barrier-${i}`} position={[x, 0, z]} rotation={[0, ry, 0]}>
            <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.3, 0.52, 0.58]} />
              <meshStandardMaterial color="#8b9cb4" roughness={0.85} metalness={0.05} />
            </mesh>
            <mesh position={[0, 0.66, 0]} castShadow>
              <boxGeometry args={[2.3, 0.3, 0.3]} />
              <meshStandardMaterial color="#7d90aa" roughness={0.85} metalness={0.05} />
            </mesh>
            <mesh position={[0, 0.42, 0.3]}>
              <boxGeometry args={[2.32, 0.13, 0.02]} />
              <meshStandardMaterial color="#33507e" roughness={0.6} emissive="#1e6bff" emissiveIntensity={0.08} />
            </mesh>
          </group>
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
            {/* Three overlapping armour shingles over the dark core —
                raised rear lips, chamfers catching dawn, front edges
                tucked under the next plate. No flat panel anywhere. */}
            {seg.shingleGeos.map((geo, k) => (
              <mesh
                key={`shingle-${k}`}
                geometry={geo}
                position={[0, seg.len * ([-0.34, -0.05, 0.26].map((f, kk) => f + ((i * 7 + kk * 3) % 5 - 2) * 0.018))[k], 0]}
                castShadow
                receiveShadow
                material={tierMats[2][i]}
                ref={(el) => { tierMeshes.current[i][k] = el; }}
              />
            ))}
            {/* Overlapping dorsal deck plates, bolted down. */}
            {[-0.2, 0.14].map((fy, k) => (
              <mesh
                key={`deck-${k}`}
                geometry={seg.deckGeo}
                position={[seg.r * (0.8 - k * 0.03), seg.len * (fy + (i % 3 - 1) * 0.03), (k === 0 ? 1 : -1) * seg.r * 0.07 * (i % 2 ? 1 : -1)]}
                rotation={[0, Math.PI / 2, 0]}
                castShadow
                receiveShadow
                material={k === 0 ? detailMats.dark : tierMats[2][i]}
                ref={k === 1 ? (el) => { tierMeshes.current[i][3] = el; } : undefined}
              />
            ))}
            {/* Swept dorsal blade, rooted in the deck. */}
            <mesh
              geometry={seg.bladeGeo}
              position={[seg.r * 0.94, seg.len * 0.04, 0]}
              castShadow
              material={tierMats[2][i]}
              ref={(el) => { tierMeshes.current[i][4] = el; }}
            />
            {/* Overlapping cheek plates per flank, seated on the shingle
                surface, each overlapping the one ahead. */}
            {[1, -1].map((side) =>
              [-0.19, 0.15].map((fy, k) => (
                <mesh
                  key={`cheek-${side}-${k}`}
                  geometry={seg.cheekGeo}
                  position={[
                    -seg.r * 0.04,
                    seg.len * (fy + ((i + k) % 3 - 1) * 0.035),
                    side * seg.r * (0.78 - k * 0.025),
                  ]}
                  rotation={side === 1 ? [0.1, 0, 0] : [Math.PI - 0.1, 0, 0]}
                  castShadow
                  receiveShadow
                  material={k === 0 ? detailMats.dark : tierMats[2][i]}
                  ref={k === 1 ? (el) => {
                    tierMeshes.current[i][5 + (side === 1 ? 0 : 2) + k] = el;
                  } : undefined}
                />
              )),
            )}
            {/* Hex bolts SEATED: washer disc on the plate surface, bolt
                shank sunk into it, head proud by a hair. Deck row: */}
            {[
              [seg.r * 0.99, -seg.len * 0.34, seg.r * 0.24],
              [seg.r * 0.99, -seg.len * 0.34, -seg.r * 0.24],
              [seg.r * 0.96, seg.len * 0.28, seg.r * 0.24],
              [seg.r * 0.96, seg.len * 0.28, -seg.r * 0.24],
            ].map((p, k) => (
              <group key={`bolt-${k}`} position={p as [number, number, number]}>
                <mesh rotation={[0, 0, Math.PI / 2]} material={detailMats.dark}>
                  <cylinderGeometry args={[seg.r * 0.105, seg.r * 0.105, seg.r * 0.035, 18]} />
                </mesh>
                <mesh
                  position={[seg.r * 0.035, 0, 0]}
                  rotation={[0, 0, Math.PI / 2]}
                  material={detailMats.bolt}
                >
                  <cylinderGeometry args={[seg.r * 0.068, seg.r * 0.068, seg.r * 0.07, 6]} />
                </mesh>
              </group>
            ))}
            {/* Flank bolt rows, seated on the cheek plates. */}
            {[1, -1].map((side) =>
              [-0.3, -0.08, 0.04, 0.26].map((fy) => (
                <group
                  key={`cbolt-${side}-${fy}`}
                  position={[seg.r * 0.22, seg.len * fy, side * seg.r * 1.0]}
                >
                  <mesh rotation={[Math.PI / 2, 0, 0]} material={detailMats.dark}>
                    <cylinderGeometry args={[seg.r * 0.095, seg.r * 0.095, seg.r * 0.03, 18]} />
                  </mesh>
                  <mesh
                    position={[0, 0, side * seg.r * 0.032]}
                    rotation={[Math.PI / 2, 0, 0]}
                    material={detailMats.bolt}
                  >
                    <cylinderGeometry args={[seg.r * 0.06, seg.r * 0.06, seg.r * 0.065, 6]} />
                  </mesh>
                </group>
              )),
            )}
            {/* Vent slits recessed flush into the camera flank. */}
            {(i % 3 === 1 ? [-0.28, -0.12, 0.04, 0.2] : i % 3 === 2 ? [-0.16, 0.02] : [-0.24, -0.1, 0.04]).map((fy) => (
              <mesh
                key={`vent-${fy}`}
                position={[-seg.r * 0.38, seg.len * fy, seg.r * 0.9]}
                rotation={[0, 0, 0.18]}
                material={detailMats.vent}
              >
                <boxGeometry args={[seg.r * 0.42, seg.r * 0.07, seg.r * 0.05]} />
              </mesh>
            ))}
            {/* Rear collar + recessed emissive seam in the joint groove
                (flush, never a tab of tape). */}
            <mesh
              geometry={seg.collarGeo}
              position={[0, -seg.len * 0.44, 0]}
              castShadow
              material={detailMats.dark}
            />
            <mesh geometry={seg.seamGeo} position={[0, -seg.len * 0.505, 0]}>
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
              <sphereGeometry args={[joint.r * 0.72, 28, 20]} />
            </mesh>
            {[-0.34, 0, 0.34].map((fy) => (
              <mesh
                key={fy}
                position={[0, joint.r * fy, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={detailMats.jointRib}
              >
                <torusGeometry args={[joint.r * 0.7, joint.r * 0.09, 12, 40]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Telson: armoured bulb, collar, and a curved blade tapering
            to a true point with an emissive needle tip. */}
        <group position={tipPos} quaternion={tipQuat} scale={[0.85, 0.6, 0.85]}>
          <mesh
            geometry={armourGeometry(0.4, 0.9)}
            position={[0, 0.1, 0]}
            castShadow
            material={tierMats[2][8]}
            ref={(el) => { telsonMeshes.current[0] = el; }}
          />
          <mesh
            geometry={bandGeometry(0.34, 0.16, 1.06)}
            position={[0, 0.42, 0]}
            castShadow
            material={detailMats.dark}
          />
          <mesh
            geometry={telsonGeo}
            position={[0, 0.34, 0]}
            castShadow
            material={tierMats[2][8]}
            ref={(el) => { telsonMeshes.current[1] = el; }}
          />
          {/* emissive needle at the very point */}
          <mesh position={[0.07, 2.02, 0]} scale={[0.4, 2.8, 0.4]}>
            <sphereGeometry args={[0.045, 14, 12]} />
            <meshStandardMaterial
              ref={tipMat}
              color="#1e6bff"
              emissive="#1e6bff"
              emissiveIntensity={0.7}
              roughness={0.3}
            />
          </mesh>
        </group>

        {/* Concrete footing slab the tail is anchored to, bolted down. */}
        <group position={[-7.5, 0, 0]}>
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.6, 0.28, 3.2]} />
            <meshStandardMaterial color="#7d90aa" roughness={0.88} metalness={0.02} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow material={detailMats.dark}>
            <cylinderGeometry args={[1.28, 1.45, 0.3, 8]} />
          </mesh>
          {Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
            return (
              <mesh
                key={k}
                position={[Math.cos(a) * 1.52, 0.32, Math.sin(a) * 1.36]}
                material={detailMats.bolt}
              >
                <cylinderGeometry args={[0.07, 0.07, 0.12, 6]} />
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
          color="#97aac0"
          roughness={0.34}
          metalness={0.04}
          envMapIntensity={0.85}
        />
      </mesh>
      {/* Painted yard ring, worn. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.4, 0.014, 0.6]}>
        <ringGeometry args={[8.9, 9.22, 110]} />
        <meshBasicMaterial
          ref={(el) => { if (el) paintMats.current[0] = { m: el, base: 0.42 }; }}
          color="#eef3f9" transparent opacity={0.42} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.4, 0.013, 0.6]}>
        <ringGeometry args={[6.1, 6.22, 96]} />
        <meshBasicMaterial
          ref={(el) => { if (el) paintMats.current[1] = { m: el, base: 0.24 }; }}
          color="#eef3f9" transparent opacity={0.24} />
      </mesh>
      {/* Wet patches: dark glossy ellipses that hold the sky. */}
      {[[-3.4, 4.6, 3.4, 1.5], [3.8, 5.4, 2.6, 1.2], [-8.2, -2.6, 2.8, 1.4], [7.6, -3.4, 3.6, 1.6], [0.6, -5.2, 4.2, 1.7]].map(([x, z, w, d], i) => (
        <mesh
          key={`wet-${i}`}
          rotation={[-Math.PI / 2, 0, i * 0.7]}
          position={[x, 0.011, z]}
          scale={[w, d, 1]}
          receiveShadow
        >
          <circleGeometry args={[1, 36]} />
          <meshStandardMaterial
            color="#5f738c" roughness={0.12} metalness={0.3}
            transparent opacity={0.55} envMapIntensity={1.3}
            alphaMap={poolTex} depthWrite={false}
          />
        </mesh>
      ))}
      {/* Centreline dashes running under the tail. */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh
          key={`dash-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[-8.6 + i * 1.72, 0.015, 3.05]}
        >
          <planeGeometry args={[0.95, 0.14]} />
          <meshBasicMaterial
            ref={(el) => { if (el) paintMats.current[2 + i] = { m: el, base: 0.48 }; }}
            color="#eef3f9" transparent opacity={0.48} />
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
            ref={(el) => { if (el) paintMats.current[14 + k] = { m: el, base: k === 0 ? 0.7 : 0.48 }; }}
            color={k === 0 ? "#1e6bff" : "#eef3f9"}
            transparent
            opacity={k === 0 ? 0.7 : 0.48}
          />
        </mesh>
      ))}
      {/* Painted station numerals + markers on the concrete. */}
      {segments.map((seg, i) => (
        <group key={`paint-${i}`}>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[seg.pos.x, 0.017, 4.7]}
          >
            <planeGeometry args={[0.92, 0.92]} />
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
      {/* Finale light spreading on wet concrete: radial pool at the
          sting point + gradient streak dissolving toward camera.
          Alpha falls to zero on every edge — no decal rectangle. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6.55, 0.024, 0.55]}>
        <planeGeometry args={[7, 7]} />
        <meshBasicMaterial
          ref={poolMat}
          map={poolTex}
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI]} position={[6.55, 0.026, 3.4]}>
        <planeGeometry args={[1.9, 6.4]} />
        <meshBasicMaterial
          ref={streakMat}
          map={streakTex}
          transparent
          opacity={0.1}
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
