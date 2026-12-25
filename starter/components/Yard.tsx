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
function steelTexture(variant = 0) {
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
    // Per-segment wear identity: 1 = scratched bright, 2 = oil-grimed.
    if (variant === 1) {
      for (let i = 0; i < 130; i++) {
        const x = Math.random() * 512, y = Math.random() * 512;
        g.strokeStyle = `rgba(226,234,244,${0.1 + Math.random() * 0.22})`;
        g.lineWidth = 0.7 + Math.random() * 1.4;
        g.beginPath(); g.moveTo(x, y);
        g.lineTo(x + (Math.random() - 0.5) * 130, y + (Math.random() - 0.5) * 26);
        g.stroke();
      }
    } else if (variant === 2) {
      for (let i = 0; i < 34; i++) {
        const x = Math.random() * 512, y = Math.random() * 512;
        const grad = g.createLinearGradient(x, y, x, y + 150);
        grad.addColorStop(0, `rgba(30,40,58,${0.16 + Math.random() * 0.2})`);
        grad.addColorStop(1, "rgba(30,40,58,0)");
        g.fillStyle = grad;
        g.fillRect(x, y, 4 + Math.random() * 16, 150);
      }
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
    g.fillStyle = "#8d9fb4";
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
    // Tyre arcs + oil blooms — a yard that is driven on, not a stage.
    for (let i = 0; i < 7; i++) {
      g.strokeStyle = `rgba(40,52,72,${0.1 + Math.random() * 0.14})`;
      g.lineWidth = 7 + Math.random() * 9;
      g.beginPath();
      g.arc(Math.random() * 512, Math.random() * 512, 90 + Math.random() * 220,
        Math.random() * 6.28, Math.random() * 2 + 0.6);
      g.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const x = Math.random() * 512, y = Math.random() * 512, r = 14 + Math.random() * 44;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(24,34,52,${0.16 + Math.random() * 0.18})`);
      grad.addColorStop(1, "rgba(24,34,52,0)");
      g.fillStyle = grad;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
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

/** Lit-window glass with interior depth: warm gradient, blind slats,
 *  a dark interior silhouette, vignette — never a flat cream sticker. */
function windowTexture(lit: boolean, seed = 0) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 288;
  const g = c.getContext("2d")!;
  if (lit) {
    const grad = g.createLinearGradient(0, 0, 0, 288);
    grad.addColorStop(0, "#f3d3a4");
    grad.addColorStop(0.45, "#ffcf97");
    grad.addColorStop(1, "#df9c5f");
    g.fillStyle = grad; g.fillRect(0, 0, 256, 288);
    // Interior glow pool, off-centre per window.
    const gx = 84 + seed * 44, gy = 150 + (seed % 2) * 40;
    const pool = g.createRadialGradient(gx, gy, 4, gx, gy, 150);
    pool.addColorStop(0, "rgba(255,244,214,0.95)");
    pool.addColorStop(1, "rgba(255,244,214,0)");
    g.fillStyle = pool; g.fillRect(0, 0, 256, 288);
    // Blind slats across the top third, shadowed.
    for (let y = 8; y < 96; y += 13) {
      g.fillStyle = "rgba(112,72,38,0.4)"; g.fillRect(0, y, 256, 5);
      g.fillStyle = "rgba(255,240,210,0.35)"; g.fillRect(0, y + 5, 256, 2.5);
    }
    // Interior silhouettes: shelving / cabinet masses against the light.
    g.fillStyle = "rgba(84,52,30,0.5)";
    g.fillRect(14 + seed * 18, 196, 88, 92);
    g.fillRect(168 - seed * 12, 226, 74, 62);
    g.fillStyle = "rgba(84,52,30,0.32)";
    g.fillRect(30 + seed * 18, 172, 54, 24);
  } else {
    const grad = g.createLinearGradient(0, 0, 0, 288);
    grad.addColorStop(0, "#41536c");
    grad.addColorStop(0.5, "#24344a");
    grad.addColorStop(1, "#141f30");
    g.fillStyle = grad; g.fillRect(0, 0, 256, 288);
    // Sky reflection sheen, diagonal.
    g.fillStyle = "rgba(198,216,238,0.16)";
    g.beginPath();
    g.moveTo(30, 288); g.lineTo(150, 0); g.lineTo(210, 0); g.lineTo(90, 288);
    g.closePath(); g.fill();
    for (let y = 8; y < 96; y += 13) {
      g.fillStyle = "rgba(10,16,28,0.45)"; g.fillRect(0, y, 256, 5);
    }
  }
  // Edge vignette: the reveal shadow inside the frame.
  const vig = g.createRadialGradient(128, 144, 70, 128, 144, 220);
  vig.addColorStop(0, "rgba(20,14,8,0)");
  vig.addColorStop(1, "rgba(20,14,8,0.42)");
  g.fillStyle = vig; g.fillRect(0, 0, 256, 288);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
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
/** Per-module body profile (round 6): width, dorsal flatness, keel
 *  depth, slab-vs-round exponent and flank asymmetry all differ, so
 *  the nine bodies are nine shapes — not one barrel with nine plates. */
interface Prof { z: number; dorsal: number; keel: number; exp: number; asym: number }
const PROFS: Prof[] = [
  { z: 1.14, dorsal: 0.8, keel: 0.92, exp: 0.5, asym: 0.03 },   // wide flat deck, slab sides
  { z: 0.86, dorsal: 0.98, keel: 1.14, exp: 0.72, asym: -0.04 }, // tall narrow, deep keel
  { z: 1.06, dorsal: 0.76, keel: 1.0, exp: 0.46, asym: 0.06 },  // widest flat top
  { z: 0.92, dorsal: 0.88, keel: 1.18, exp: 0.6, asym: -0.07 }, // keel-heavy, lopsided
  { z: 1.0, dorsal: 0.92, keel: 1.02, exp: 0.85, asym: 0 },     // roundest — the one barrel
  { z: 0.9, dorsal: 0.8, keel: 0.94, exp: 0.42, asym: 0.05 },   // slab wedge
  { z: 1.08, dorsal: 0.84, keel: 1.06, exp: 0.55, asym: -0.03 },// broad, front-heavy
  { z: 0.82, dorsal: 0.94, keel: 1.1, exp: 0.68, asym: 0.04 },  // narrow dart
  { z: 1.1, dorsal: 0.82, keel: 0.96, exp: 0.5, asym: -0.05 },  // chunky cap before the sting
];
const DEFAULT_PROF: Prof = { z: 0.97, dorsal: 0.9, keel: 1.02, exp: 0.62, asym: 0 };
function sectionOf(prof: Prof): [number, number][] {
  return Array.from({ length: 30 }, (_, i) => {
    const a = (i / 30) * Math.PI * 2;
    const cx = Math.cos(a);
    const sz = Math.sin(a);
    const px = Math.sign(cx) * Math.pow(Math.abs(cx), prof.exp);
    const pz = Math.sign(sz) * Math.pow(Math.abs(sz), prof.exp + 0.16);
    const x = px > 0 ? px * prof.dorsal : px * prof.keel;
    const z = pz * (px < -0.55 ? 0.72 : prof.z) * (pz > 0 ? 1 + prof.asym : 1 - prof.asym);
    return [x, z] as [number, number];
  });
}

function sweepGeometry(
  r: number,
  stations: { y: number; s: number }[],
  capStart = true,
  capEnd = true,
  prof: Prof = DEFAULT_PROF,
) {
  const SECTION = sectionOf(prof);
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
/** Longitudinal body templates: stepped, conical, bulged, shouldered,
 *  wedged — the silhouette along the spine differs per module too. */
const BODY_TEMPLATES: number[][] = [
  [0.62, 0.9, 1.0, 0.98, 0.9, 0.66],
  [0.7, 0.92, 1.0, 0.82, 0.66, 0.45],
  [0.58, 0.84, 0.96, 1.02, 0.8, 0.55],
  [0.66, 0.98, 1.02, 0.9, 0.74, 0.52],
  [0.6, 0.86, 0.97, 0.97, 0.82, 0.56],
  [0.52, 0.8, 0.94, 0.86, 0.7, 0.48],
  [0.56, 0.82, 0.93, 1.0, 0.88, 0.6],
  [0.5, 0.76, 0.9, 0.84, 0.68, 0.44],
  [0.68, 0.94, 1.0, 0.94, 0.8, 0.6],
];
function armourGeometry(r: number, len: number, prof: Prof = DEFAULT_PROF, tpl?: number[]) {
  const s = tpl ?? [0.6, 0.86, 0.95, 0.93, 0.82, 0.56];
  const yf = [-0.62, -0.54, -0.44, 0.3, 0.48, 0.62];
  return sweepGeometry(r, yf.map((y, k) => ({ y: y * len, s: s[k] })), true, true, prof);
}

/** One overlapping armour shingle: raised rear lip with a machined
 *  chamfer, crowned body, front edge tucked under the next plate.
 *  Three per segment, each overlapping the one ahead of it. */
function shingleGeometry(r: number, len: number, lift = 1, prof: Prof = DEFAULT_PROF, lip = 0.6) {
  // Rear lip height is authored per module: proud machined step on some,
  // near-flush on others.
  return sweepGeometry(r, [
    { y: -0.5 * len, s: 0.99 * lift },
    { y: -0.46 * len, s: (1.0 + lip * 0.075) * lift },
    { y: -0.38 * len, s: (1.01 + lip * 0.08) * lift },
    { y: -0.3 * len, s: (1.02 + lip * 0.028) * lift },
    { y: 0.18 * len, s: 1.005 * lift },
    { y: 0.4 * len, s: 0.97 * lift },
    { y: 0.5 * len, s: 0.94 * lift },
  ], false, false, prof);
}

/** Curved armour patch: a partial shell whose edges sink INTO the
 *  shingle surface — an inset plate that belongs to the body, never a
 *  block bolted onto it. Centre angle / arc / length differ per segment,
 *  which is what breaks the nine-copies read. Local: a=0 dorsal (+x),
 *  a=-PI/2 is the camera flank (-z local = +z world). */
function sectionPoint(a: number, prof: Prof = DEFAULT_PROF): [number, number] {
  const cx = Math.cos(a), sz = Math.sin(a);
  const px = Math.sign(cx) * Math.pow(Math.abs(cx), prof.exp);
  const pz = Math.sign(sz) * Math.pow(Math.abs(sz), prof.exp + 0.16);
  const x = px > 0 ? px * prof.dorsal : px * prof.keel;
  const z = pz * (px < -0.55 ? 0.72 : prof.z) * (pz > 0 ? 1 + prof.asym : 1 - prof.asym);
  return [x, z];
}
function patchGeometry(
  r: number, len: number, centre: number, arc: number, lift = 1.045,
  prof: Prof = DEFAULT_PROF,
) {
  const cols = 16;
  const rows: { y: number; s: number }[] = [
    { y: -0.5 * len, s: 0.985 }, { y: -0.42 * len, s: 1.0 },
    { y: -0.1 * len, s: 1.0 }, { y: 0.3 * len, s: 0.995 },
    { y: 0.5 * len, s: 0.97 },
  ];
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  rows.forEach((row) => {
    for (let i = 0; i <= cols; i++) {
      const t = i / cols;
      const a = centre + (t - 0.5) * arc;
      const [x, z] = sectionPoint(a, prof);
      // Edges sink below the shingle skin: plate merges, no step/handle.
      const sink = 1 - 0.055 * Math.pow(Math.abs(2 * t - 1), 3);
      const sc = r * lift * row.s * sink;
      pos.push(x * sc, row.y, z * sc);
      uv.push(t * 1.4, row.y * 1.6);
    }
  });
  for (let k = 0; k < rows.length - 1; k++) {
    for (let i = 0; i < cols; i++) {
      const a = k * (cols + 1) + i, b = a + 1, d = a + cols + 1, c = d + 1;
      idx.push(a, d, c, a, c, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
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

/** Light edge of the sting: a hairline tube riding each silhouette
 *  edge of the blade — the blade stays dark steel, only its edges
 *  carry the blue (round 6: no saturated plastic climax). */
function telsonEdgeGeometry(sideSign: 1 | -1) {
  const spine: [number, number][] = [
    [0, -0.1], [0.03, 0.42], [-0.05, 0.95], [-0.01, 1.38], [0.07, 1.74],
  ];
  const curve = new THREE.CatmullRomCurve3(spine.map(([x, y], k) => {
    const t = k / (spine.length - 1);
    const rad = 0.3 * Math.pow(1 - t, 0.62) + 0.004;
    return new THREE.Vector3(x + sideSign * rad * 0.94, y, 0);
  }));
  return new THREE.TubeGeometry(curve, 36, sideSign > 0 ? 0.016 : 0.011, 6, false);
}

/** Short angular band — collar at the rear, emissive seam line. */
function bandGeometry(r: number, len: number, scale: number, prof: Prof = DEFAULT_PROF) {
  return sweepGeometry(r, [
    { y: -len / 2, s: scale * 0.94 },
    { y: -len * 0.32, s: scale },
    { y: len * 0.32, s: scale },
    { y: len / 2, s: scale * 0.94 },
  ], false, false, prof);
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
  // Sculpt: thickness melts toward the crest and the spine bends back —
  // cast volume with a knife edge, not an extruded cardboard triangle.
  const pa = geo.getAttribute("position");
  const maxH = 0.46 * r * tall;
  for (let i = 0; i < pa.count; i++) {
    const h = Math.max(0, pa.getY(i));
    const f = Math.min(1, h / Math.max(maxH, 0.001));
    pa.setZ(i, pa.getZ(i) * (1 - f * 0.82));
    pa.setX(i, pa.getX(i) - f * f * 0.16 * len);
  }
  geo.computeVertexNormals();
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
  patches: { geo: THREE.BufferGeometry; y: number; dark: boolean;
    centre: number; arc: number; len: number }[];
  fins: { geo: THREE.BufferGeometry; y: number; z: number }[];
  grooves: number[];
  prof: Prof;
  shingleGeos: THREE.BufferGeometry[];
  shingleY: number[];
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
    // Authored radius steps: the taper is not a smooth cone — modules
    // swell and pinch against their neighbours.
    const R_MULT = [1.03, 1.0, 1.02, 0.97, 1.0, 0.95, 1.03, 0.94, 1.06];
    const L_MULT = [1.02, 1.08, 0.98, 1.1, 1.0, 1.06, 0.96, 1.04, 0.98];
    const LIP = [1.0, 0.25, 0.8, 1.0, 0.45, 0.9, 0.2, 0.65, 1.0];
    const ROLL = [-0.05, 0.04, -0.03, 0.06, -0.04, 0.03, -0.06, 0.05, -0.02];
    const radiusAt = (i: number) => 1.2 * Math.pow(0.33, i / 8) * R_MULT[i];
    const segments: Segment[] = Array.from({ length: 9 }, (_, i) => {
      const t = (i + 0.5) / 9;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const { n, quat: baseQuat } = basis(tangent);
      // Authored roll around the spine: decks never line up in a row.
      const quat = baseQuat.clone().multiply(
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ROLL[i]),
      );
      const prof = PROFS[i];
      const r = radiusAt(i);
      // Shells overlap the joints: no daylight between segments, ever.
      const len = (length / 9) * 1.04 * L_MULT[i];
      // Every module is authored differently: shingle lengths, deck and
      // cheek proportions, fin height all vary by segment so the eye
      // never reads nine copies of one part.
      // Authored per module — patch placement, fin grammar, shingle
      // count/lift and groove rhythm all differ, so no two of the nine
      // read as copies at close range (round-5 fix 1).
      const v = [
        { sh: [0.56, 0.62], shy: [-0.26, 0.3], lift: [1.0, 0.99], fin: [{ t: 0.55, y: -0.05, z: 0 }],
          patch: [{ c: -1.25, a: 1.5, l: 0.62, y: -0.08, d: true }, { c: 0.35, a: 1.1, l: 0.5, y: 0.16, d: false }],
          grooves: [-0.28] },
        { sh: [0.4, 0.5, 0.38], lift: [1.01, 0.995, 1.0], fin: [{ t: 1.15, y: 0.02, z: 0 }],
          patch: [{ c: -1.75, a: 1.15, l: 0.48, y: 0.14, d: false }],
          grooves: [0.3, -0.34] },
        { sh: [0.48, 0.44, 0.4], lift: [0.99, 1.015, 1.0],
          fin: [{ t: 0.8, y: -0.02, z: 0.24 }, { t: 0.8, y: -0.02, z: -0.24 }],
          patch: [{ c: -0.95, a: 1.35, l: 0.56, y: -0.16, d: false }, { c: -2.2, a: 0.9, l: 0.4, y: 0.2, d: true }],
          grooves: [0.05] },
        { sh: [0.62, 0.4], lift: [1.02, 0.99], fin: [{ t: 1.3, y: 0.06, z: 0 }],
          patch: [{ c: -1.45, a: 1.7, l: 0.7, y: 0.0, d: true }],
          grooves: [-0.38, 0.36] },
        { sh: [0.42, 0.46, 0.44], lift: [1.0, 1.01, 0.995], fin: [{ t: 0.7, y: -0.1, z: 0 }],
          patch: [{ c: -1.1, a: 1.25, l: 0.52, y: 0.18, d: false }, { c: 0.15, a: 1.3, l: 0.62, y: -0.14, d: true }],
          grooves: [0.32] },
        { sh: [0.5, 0.38, 0.42], lift: [0.995, 1.02, 1.0], fin: [{ t: 1.2, y: 0.0, z: 0 }],
          patch: [{ c: -1.9, a: 1.05, l: 0.44, y: -0.2, d: true }, { c: -0.8, a: 0.95, l: 0.38, y: 0.22, d: false }],
          grooves: [-0.05, 0.38] },
        { sh: [0.44, 0.52], lift: [1.01, 0.99],
          fin: [{ t: 0.85, y: 0.04, z: 0.22 }, { t: 0.85, y: 0.04, z: -0.22 }],
          patch: [{ c: -1.3, a: 1.55, l: 0.66, y: -0.04, d: false }],
          grooves: [0.28] },
        { sh: [0.4, 0.44, 0.4], lift: [1.0, 0.995, 1.015], fin: [{ t: 1.35, y: 0.08, z: 0 }],
          patch: [{ c: -1.6, a: 1.2, l: 0.5, y: 0.12, d: true }],
          grooves: [-0.3, 0.34] },
        { sh: [0.54, 0.42], lift: [1.015, 1.0], fin: [{ t: 0.6, y: -0.06, z: 0 }],
          patch: [{ c: -1.15, a: 1.4, l: 0.58, y: -0.1, d: false }],
          grooves: [0.1] },
      ][i];
      const shY = (v as { shy?: number[] }).shy ?? (v.sh.length === 2 ? [-0.26, 0.24] : [-0.36, -0.02, 0.3]);
      return {
        pos, quat, normal: n, tangent, r, len,
        prof,
        geo: armourGeometry(r, len, prof, BODY_TEMPLATES[i]),
        collarGeo: bandGeometry(r, len * 0.13, 1.045, prof),
        seamGeo: bandGeometry(r, len * 0.022, 0.985, prof),
        shingleGeos: v.sh.map((f, k) => shingleGeometry(r, len * f, v.lift[k], prof, LIP[i])),
        shingleY: shY.map((f) => len * (f + ((i * 5) % 3 - 1) * 0.02)),
        patches: v.patch.map((pt) => ({
          geo: patchGeometry(r, len * pt.l, pt.c, pt.a, 1.045, prof),
          y: len * pt.y, dark: pt.d, centre: pt.c, arc: pt.a, len: len * pt.l,
        })),
        fins: v.fin.map((f) => ({
          geo: bladeGeometry(r, len * (f.t < 0.75 ? 0.92 : 0.78), f.t),
          y: len * f.y, z: r * f.z,
        })),
        grooves: v.grooves.map((f) => len * f),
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
    const steels = [steel, steelTexture(1), steelTexture(2)];
    steels.forEach((t) => t.repeat.set(2, 1));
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
        const wear = [0, 0.14, -0.09, 0.2, 0.04, -0.13, 0.17, 0.07, -0.05][i];
        const skin = steels[[1, 0, 2, 1, 2, 0, 1, 2, 0][i]];
        return new THREE.MeshStandardMaterial({
          color: shade(i, "#4e637e", "#7d92ab").offsetHSL(0, 0, wear * 0.4),
          map: skin, roughnessMap: skin, bumpMap: skin, bumpScale: 0.006,
          roughness: 0.64 + wear,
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

/** Window with depth: proud frame, glass recessed behind it, mullions
 *  in front of the glass, sill and lintel catching light. */
function YardWindow({
  position, w, h, tex, lit, frameMat,
}: {
  position: [number, number, number];
  w: number; h: number;
  tex: THREE.Texture; lit: boolean;
  frameMat: THREE.Material;
}) {
  return (
    <group position={position}>
      {/* frame, proud of the wall */}
      <mesh position={[0, 0, 0]} material={frameMat}>
        <boxGeometry args={[w + 0.16, h + 0.16, 0.12]} />
      </mesh>
      {/* reveal shadow between frame and glass */}
      <mesh position={[0, 0, 0.045]}>
        <boxGeometry args={[w + 0.05, h + 0.05, 0.03]} />
        <meshStandardMaterial color="#0d1624" roughness={0.9} />
      </mesh>
      {/* glass, recessed behind the frame face */}
      <mesh position={[0, 0, 0.055]}>
        <boxGeometry args={[w, h, 0.03]} />
        <meshStandardMaterial
          map={tex}
          emissiveMap={lit ? tex : undefined}
          emissive={lit ? "#ffb37c" : "#000000"}
          emissiveIntensity={lit ? 0.72 : 0}
          color={lit ? "#f7e8d2" : "#c9d6e6"}
          roughness={0.38}
          metalness={0.08}
        />
      </mesh>
      {/* mullions in front of the glass */}
      <mesh position={[0, 0, 0.085]} material={frameMat}>
        <boxGeometry args={[0.055, h, 0.035]} />
      </mesh>
      <mesh position={[0, 0, 0.085]} material={frameMat}>
        <boxGeometry args={[w, 0.055, 0.035]} />
      </mesh>
      {/* sill + lintel */}
      <mesh position={[0, -h / 2 - 0.1, 0.06]} material={frameMat}>
        <boxGeometry args={[w + 0.3, 0.09, 0.2]} />
      </mesh>
      <mesh position={[0, h / 2 + 0.1, 0.04]} material={frameMat}>
        <boxGeometry args={[w + 0.26, 0.09, 0.16]} />
      </mesh>
    </group>
  );
}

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
  const edgeMat = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: "#0d1c38", emissive: "#8fc0ff", emissiveIntensity: 0.35,
      roughness: 0.35, metalness: 0.2,
    }),
    [],
  );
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
        color: "#42597a", map: steelTexture(2), roughness: 0.62, metalness: 0.38,
      }),
      bolt: new THREE.MeshStandardMaterial({
        color: "#7e90a8", roughness: 0.58, metalness: 0.5,
      }),
      vent: new THREE.MeshStandardMaterial({
        color: "#101927", roughness: 0.8, metalness: 0.2,
      }),
      joint: new THREE.MeshStandardMaterial({
        color: "#2e415c", roughness: 0.74, metalness: 0.3,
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
  const hangarTex = useMemo(() => {
    const t = hangarTexture();
    t.repeat.set(3, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const poolTex = useMemo(() => poolTexture(), []);
  const streakTex = useMemo(() => streakTexture(), []);
  const telsonGeo = useMemo(() => telsonGeometry(), []);
  const telsonEdgeA = useMemo(() => telsonEdgeGeometry(1), []);
  const telsonEdgeB = useMemo(() => telsonEdgeGeometry(-1), []);
  const winLit = useMemo(() => [windowTexture(true, 0), windowTexture(true, 1), windowTexture(true, 2)], []);
  const winDark = useMemo(() => windowTexture(false, 0), []);
  // Dark steel blade (round 6): low env, no emissive wash — the blue
  // lives only on the edge tubes and the needle tip.
  const telsonMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#27364c", map: steelTexture(2), roughness: 0.42, metalness: 0.58,
        envMapIntensity: 0.7, emissive: "#050f22", emissiveIntensity: 0.35,
      }),
    [],
  );
  const groundTex = useMemo(() => {
    const tex = concreteTexture();
    tex.repeat.set(7, 7);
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
      ? { pos: new THREE.Vector3(0.2, 3.35, 25.2), look: new THREE.Vector3(0.15, 0.8, 0) }
      : { pos: new THREE.Vector3(-0.5, 3.95, 22.4), look: new THREE.Vector3(-2.05, 3.7, 0) };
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
        // Performance: focal segment WHOLE, neighbours anchoring both
        // sides, panel left, rail clear — never a pipe crossing frame.
        return {
          pos: new THREE.Vector3(seg.pos.x + 0.6, seg.pos.y + 0.1, 16.4),
          look: new THREE.Vector3(seg.pos.x - 1.55, seg.pos.y + 0.15, 0),
        };
      }
      if (i === 3) {
        // Shaders: active segment clear of the panel's right edge.
        return {
          pos: new THREE.Vector3(seg.pos.x - 0.4, seg.pos.y + 0.4, 15.4),
          look: new THREE.Vector3(seg.pos.x + 1.9, seg.pos.y + 0.2, 0),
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
    rim.current.intensity = 0.65 + finale * 0.95;
    stingLight.current.intensity = 0.35 + finale * 2.3;
    tipMat.current.emissiveIntensity =
      0.3 + finale * 1.35 + (frozen ? 0 : Math.sin(t * 1.6) * 0.08);
    edgeMat.emissiveIntensity = 0.3 + finale * 2.1;
    streakMat.current.opacity = 0.03 + finale * 0.42;
    poolMat.current.opacity = 0.04 + finale * 0.58;
    for (const p of paintMats.current) {
      if (p?.m) p.m.opacity = p.base * (1 - night * 0.8);
    }
    groundMat.current.color
      .set("#71869e")
      .lerp(new THREE.Color("#131e2f"), night);
    groundMat.current.envMapIntensity = 0.85 * (1 - night * 0.9);
    groundMat.current.roughness = 0.26 + night * 0.18;
    silhouette.color.set("#5d738f").lerp(new THREE.Color("#1a2639"), night);
    sunSprite.current.opacity = (j.ground === 0 ? 0.55 : 0.2) * (1 - finale);
    tail.current.position.y = -0.2 * finale + (frozen ? 0 : Math.sin(t * 0.5) * 0.02);
    tail.current.rotation.z = -0.026 * finale;
    // Mobile hero: yaw the arc so base, busur and sting share one
    // portrait frame; unwinds as scroll travels to station 01.
    const heroAmt = mobile
      ? 1 - THREE.MathUtils.smoothstep(p, 0.05, 0.95)
      : 0;
    tail.current.rotation.y = heroAmt * -0.36;
    // Whole curve in one portrait frame: base, arc and sting above the
    // sheet; scale returns to 1 as the camera travels to station 01.
    tail.current.scale.setScalar(1 - heroAmt * 0.24);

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
      if (!m) return;
      const want = j.tier === 2 ? telsonMat : tierMats[j.tier][8];
      if (m.material !== want) m.material = want;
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
      <pointLight ref={stingLight} position={[6.55, 0.28, 2.7]} intensity={0.8} color="#7fb0ff" distance={8.5} decay={2} />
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
        <group position={[-13, 0, -17.5]} rotation={[0, 0.14, 0]}>
          <mesh position={[0, 2.9, 0]} castShadow receiveShadow>
            <boxGeometry args={[19, 5.8, 6.5]} />
            <meshStandardMaterial map={hangarTex} color="#aebfd2" roughness={0.82} metalness={0.12} />
          </mesh>
          {/* gabled roof: two slabs meeting at a ridge, overhang shadow */}
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[0, 6.28, side * 1.72]}
              rotation={[side * 0.24, 0, 0]}
              castShadow
              material={detailMats.dark}
            >
              <boxGeometry args={[19.7, 0.16, 3.9]} />
            </mesh>
          ))}
          <mesh position={[0, 6.72, 0]} material={detailMats.jointRib}>
            <boxGeometry args={[19.7, 0.14, 0.34]} />
          </mesh>
          {/* corner downpipes + louvre vents: scale cues a slab never has */}
          {[-9.2, 9.2].map((x) => (
            <mesh key={x} position={[x, 2.9, 3.34]} material={detailMats.jointRib}>
              <cylinderGeometry args={[0.07, 0.07, 5.8, 10]} />
            </mesh>
          ))}
          {[1.8, 7.6].map((x) => (
            <group key={`louvre-${x}`} position={[x, 4.7, 3.3]}>
              {[0, 1, 2, 3].map((k) => (
                <mesh key={k} position={[0, -k * 0.13, 0]} rotation={[0.5, 0, 0]} material={detailMats.dark}>
                  <boxGeometry args={[1.15, 0.07, 0.1]} />
                </mesh>
              ))}
            </group>
          ))}
          <mesh position={[-4.6, 6.55, -0.8]} material={detailMats.jointRib}>
            <boxGeometry args={[2.6, 0.75, 1.8]} />
          </mesh>
          <mesh position={[3.4, 6.42, 0.6]} material={detailMats.dark}>
            <boxGeometry args={[1.6, 0.5, 1.3]} />
          </mesh>
          {/* main hangar door, ribbed, slightly proud of the wall */}
          <mesh position={[-2.2, 1.95, 3.32]} material={detailMats.core}>
            <boxGeometry args={[8.6, 3.9, 0.14]} />
          </mesh>
          {Array.from({ length: 9 }, (_, k) => (
            <mesh key={k} position={[-6.1 + k * 0.98, 1.95, 3.42]} material={detailMats.jointRib}>
              <boxGeometry args={[0.1, 3.9, 0.07]} />
            </mesh>
          ))}
          <mesh position={[-2.2, 3.98, 3.4]} material={detailMats.dark}>
            <boxGeometry args={[8.9, 0.22, 0.16]} />
          </mesh>
          {/* personnel door + step + wall light */}
          <mesh position={[4.4, 1.05, 3.33]} material={detailMats.dark}>
            <boxGeometry args={[0.95, 2.1, 0.12]} />
          </mesh>
          <mesh position={[4.4, 0.09, 3.7]} receiveShadow>
            <boxGeometry args={[1.5, 0.18, 0.8]} />
            <meshStandardMaterial color="#7d90aa" roughness={0.9} />
          </mesh>
          <mesh position={[4.4, 2.42, 3.42]}>
            <boxGeometry args={[0.34, 0.1, 0.12]} />
            <meshStandardMaterial color="#3a475c" emissive="#ffd9ae" emissiveIntensity={1.8} />
          </mesh>
          {/* window strip right of the door: one lit with interior
              depth, one dark glass with sky sheen */}
          {[5.9, 7.1].map((x, k) => (
            <YardWindow
              key={x}
              position={[x, 3.1, 3.3]}
              w={0.95} h={1.15}
              tex={k === 0 ? winLit[0] : winDark}
              lit={k === 0}
              frameMat={detailMats.dark}
            />
          ))}
          {/* painted yard sign on the wall */}
          <mesh position={[6.5, 4.35, 3.32]}>
            <boxGeometry args={[2.6, 0.62, 0.07]} />
            <meshStandardMaterial color="#16233a" roughness={0.7} />
          </mesh>
        </group>
        {/* Control hut, authored small: overhang roof, lit window band,
            door, step, wall light — a place with a person scale. */}
        <group position={[14.8, 0, -15.5]} rotation={[0, -0.22, 0]}>
          <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[6.4, 3.1, 4.2]} />
            <meshStandardMaterial map={hangarTex} color="#9fb2c8" roughness={0.85} metalness={0.1} />
          </mesh>
          <mesh position={[0, 3.32, 0]} castShadow material={detailMats.dark}>
            <boxGeometry args={[7.1, 0.24, 4.9]} />
          </mesh>
          <mesh position={[-1.4, 3.72, -0.6]} material={detailMats.jointRib}>
            <boxGeometry args={[1.5, 0.55, 1.1]} />
          </mesh>
          {[-2.2, -0.9, 0.4].map((x, k) => (
            <YardWindow
              key={x}
              position={[x, 2.05, 2.13]}
              w={1.05} h={1.1}
              tex={k === 1 ? winLit[1] : k === 2 ? winLit[2] : winDark}
              lit={k !== 0}
              frameMat={detailMats.dark}
            />
          ))}
          <mesh position={[2.1, 1.05, 2.14]} material={detailMats.dark}>
            <boxGeometry args={[0.95, 2.1, 0.1]} />
          </mesh>
          <mesh position={[2.1, 0.09, 2.55]} receiveShadow>
            <boxGeometry args={[1.5, 0.18, 0.85]} />
            <meshStandardMaterial color="#7d90aa" roughness={0.9} />
          </mesh>
          <mesh position={[2.1, 2.42, 2.2]}>
            <boxGeometry args={[0.34, 0.1, 0.12]} />
            <meshStandardMaterial color="#3a475c" emissive="#ffd9ae" emissiveIntensity={1.8} />
          </mesh>
          {/* bollards guarding the hut corner */}
          {[-3.4, 3.4].map((x) => (
            <mesh key={x} position={[x, 0.42, 2.9]} castShadow material={detailMats.dark}>
              <cylinderGeometry args={[0.11, 0.13, 0.84, 12]} />
            </mesh>
          ))}
        </group>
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
        <mesh position={[0, 0.62, -16.5]}>
          <planeGeometry args={[37, 1.24]} />
          <meshStandardMaterial
            map={fenceTex} transparent alphaTest={0.12}
            side={THREE.DoubleSide} roughness={0.5} metalness={0.6}
            color="#c9d6e6"
          />
        </mesh>
        {/* Authored prop cluster by the hangar: framed crates, barrels,
            cones — few, but each with thickness and a job. */}
        <group position={[-8.6, 0, -11.6]} rotation={[0, 0.3, 0]}>
          {[[0, 0.45, 0, 0], [0.95, 0.45, 0.15, 0.12], [0.45, 1.32, 0.05, -0.08]].map(
            ([x, y, z, ry], i) => (
              <group key={i} position={[x, y, z]} rotation={[0, ry, 0]}>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[0.9, 0.9, 0.9]} />
                  <meshStandardMaterial color="#5d7189" roughness={0.8} metalness={0.15} />
                </mesh>
                <mesh position={[0, 0, 0.46]} material={detailMats.dark}>
                  <boxGeometry args={[0.94, 0.1, 0.03]} />
                </mesh>
                <mesh position={[0, 0.4, 0.46]} material={detailMats.dark}>
                  <boxGeometry args={[0.94, 0.08, 0.03]} />
                </mesh>
              </group>
            ),
          )}
          {[1.9, 2.45].map((x, i) => (
            <group key={`barrel-${i}`} position={[x, 0, -0.3 + i * 0.4]}>
              <mesh position={[0, 0.44, 0]} castShadow>
                <cylinderGeometry args={[0.3, 0.3, 0.88, 18]} />
                <meshStandardMaterial color={i ? "#33507e" : "#46566e"} roughness={0.55} metalness={0.4} />
              </mesh>
              {[0.22, 0.66].map((y) => (
                <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={detailMats.dark}>
                  <torusGeometry args={[0.305, 0.022, 8, 24]} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
        {[[-4.9, -6.4], [8.9, -5.2]].map(([x, z], i) => (
          <group key={`cone-${i}`} position={[x, 0, z]}>
            <mesh position={[0, 0.03, 0]} receiveShadow material={detailMats.dark}>
              <boxGeometry args={[0.42, 0.06, 0.42]} />
            </mesh>
            <mesh position={[0, 0.34, 0]} castShadow>
              <coneGeometry args={[0.19, 0.62, 18]} />
              <meshStandardMaterial color="#96604a" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <cylinderGeometry args={[0.125, 0.15, 0.13, 18]} />
              <meshStandardMaterial color="#eef3f9" roughness={0.6} />
            </mesh>
          </group>
        ))}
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
            {/* Overlapping armour shingles over the dark core — count,
                length and lift authored per segment. */}
            {seg.shingleGeos.map((geo, k) => (
              <mesh
                key={`shingle-${k}`}
                geometry={geo}
                position={[0, seg.shingleY[k], 0]}
                castShadow
                receiveShadow
                material={tierMats[2][i]}
                ref={(el) => { tierMeshes.current[i][k] = el; }}
              />
            ))}
            {/* Curved inset patches, edges sunk into the skin — the
                plate belongs to the body. Placement differs per module;
                rivets sit only along each patch's rear edge, in a row
                that explains itself. */}
            {seg.patches.map((pt, k) => (
              <group key={`patch-${k}`}>
                <mesh
                  geometry={pt.geo}
                  position={[0, pt.y, 0]}
                  castShadow
                  receiveShadow
                  material={pt.dark ? detailMats.dark : tierMats[2][i]}
                  ref={pt.dark ? undefined : (el) => {
                    tierMeshes.current[i][3 + k] = el;
                  }}
                />
                {[-0.32, 0, 0.32].map((f) => {
                  const a = pt.centre + f * pt.arc;
                  const [px, pz] = sectionPoint(a, seg.prof);
                  return (
                    <mesh
                      key={f}
                      position={[
                        px * seg.r * 1.045,
                        pt.y - pt.len * 0.4,
                        pz * seg.r * 1.045,
                      ]}
                      material={detailMats.bolt}
                    >
                      <sphereGeometry args={[seg.r * 0.042, 12, 10]} />
                    </mesh>
                  );
                })}
              </group>
            ))}
            {/* Dorsal fin grammar varies: low ridge, tall sculpt, or
                twin blades — rooted in a cast fairing, crest tapered. */}
            {seg.fins.map((fin, k) => (
              <group key={`fin-${k}`}>
                <mesh
                  position={[seg.r * 0.88, fin.y, fin.z]}
                  scale={[0.55, 1.5, 0.8]}
                  castShadow
                  material={detailMats.dark}
                >
                  <sphereGeometry args={[seg.r * 0.34, 20, 14]} />
                </mesh>
                <mesh
                  geometry={fin.geo}
                  position={[seg.r * 0.92, fin.y, fin.z]}
                  castShadow
                  material={tierMats[2][i]}
                  ref={(el) => { tierMeshes.current[i][5 + k] = el; }}
                />
              </group>
            ))}
            {/* Machined groove rings at authored positions. */}
            {seg.grooves.map((gy) => (
              <mesh
                key={`groove-${gy}`}
                geometry={bandGeometry(seg.r, seg.len * 0.016, 1.012, seg.prof)}
                position={[0, gy, 0]}
                material={detailMats.vent}
              />
            ))}
            {/* Vent slits sunk flush into the camera flank, count and
                rhythm varying by segment. */}
            {(i % 3 === 1 ? [-0.3, -0.14, 0.02, 0.18]
              : i % 3 === 2 ? [-0.18, 0.0]
              : [-0.26, -0.11, 0.04]).map((fy) => (
              <mesh
                key={`vent-${fy}`}
                position={[-seg.r * 0.34, seg.len * fy, -seg.r * 0.9]}
                rotation={[0.12, 0, 0.16]}
                material={detailMats.vent}
              >
                <boxGeometry args={[seg.r * 0.4, seg.r * 0.065, seg.r * 0.06]} />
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
            <mesh scale={[1.12, 1.6, 1.12]} castShadow material={detailMats.joint}>
              <sphereGeometry args={[joint.r * 0.82, 28, 20]} />
            </mesh>
            {[-0.34, 0, 0.34].map((fy) => (
              <mesh
                key={fy}
                position={[0, joint.r * fy, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={detailMats.jointRib}
              >
                <torusGeometry args={[joint.r * 0.8, joint.r * 0.1, 12, 40]} />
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
            material={telsonMat}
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
            material={telsonMat}
            ref={(el) => { telsonMeshes.current[1] = el; }}
          />
          {/* light edges: hairlines on both silhouette edges of the
              dark blade, plus a seam ring on the bulb */}
          {[telsonEdgeA, telsonEdgeB].map((geo, k) => (
            <mesh key={`edge-${k}`} geometry={geo} position={[0, 0.34, 0]} material={edgeMat} />
          ))}
          <mesh geometry={bandGeometry(0.36, 0.035, 1.02)} position={[0, 0.3, 0]} material={edgeMat} />
          {/* emissive needle at the very point */}
          <mesh position={[0.07, 2.02, 0]} scale={[0.4, 2.8, 0.4]}>
            <sphereGeometry args={[0.045, 14, 12]} />
            <meshStandardMaterial
              ref={tipMat}
              color="#6ea8ff"
              emissive="#6ea8ff"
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
          color="#71869e"
          roughness={0.26}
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
            color="#4d637e" roughness={0.06} metalness={0.35}
            transparent opacity={0.72} envMapIntensity={1.6}
            alphaMap={poolTex} depthWrite={false}
          />
        </mesh>
      ))}
      {/* Drain channel: dark trench + grate slats, water's address. */}
      <mesh position={[0, 0.012, -7.6]} receiveShadow>
        <boxGeometry args={[30, 0.025, 0.42]} />
        <meshStandardMaterial color="#2c3c52" roughness={0.35} metalness={0.3} />
      </mesh>
      {Array.from({ length: 40 }, (_, i) => (
        <mesh key={`grate-${i}`} position={[-14.6 + i * 0.75, 0.028, -7.6]}>
          <boxGeometry args={[0.34, 0.02, 0.4]} />
          <meshStandardMaterial color="#5d7189" roughness={0.5} metalness={0.6} />
        </mesh>
      ))}
      {/* Centreline dashes running under the tail. */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh
          key={`dash-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[-8.6 + i * 1.72, 0.015, 3.31]}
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
            position={[seg.pos.x, 0.018, 3.31]}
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
