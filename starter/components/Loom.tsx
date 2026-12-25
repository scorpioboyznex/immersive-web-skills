"use client";

/**
 * THE NINE-THREAD LOOM — one procedural R3F scene, one canvas.
 * A monumental black-steel loom in a dark room weaving a bone cloth
 * toward the viewer: instanced warp threads, a reed comb, rollers,
 * hex bolts, a shuttle that crosses on every scroll pass, and a giant
 * punched pattern card carrying the 3×3 mark. The cloth is a weave
 * shader (plain / twill / satin from maths, nine bands, one blue
 * thread). No model, HDRI, or texture files; glow is emissive + one
 * additive sprite, never a post chain. See DESIGN.md.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { JourneyState, Tier } from "@/lib/journey";
import { motionAllowed } from "@/lib/motion";

const INK = "#070B12";
const GRAPHITE = "#131B28";
const BONE = "#EDE8DC";
const SILVER = "#9AA7B8";
const STEEL = "#46566E";
const THREAD = "#2E7CF6";

/* ---------- tier materials: the whole loom changes skin at station 05 ---------- */
function FrameMat({ tier }: { tier: Tier }) {
  switch (tier) {
    case 0:
      return <meshBasicMaterial wireframe color={SILVER} transparent opacity={0.75} />;
    case 1:
      return <meshStandardMaterial color="#2A3648" roughness={0.95} metalness={0} />;
    case 3:
      return (
        <meshStandardMaterial color="#7D93B5" roughness={0.18} metalness={0.2} transparent opacity={0.55} />
      );
    case 4:
      return (
        <meshStandardMaterial color="#05070C" roughness={0.22} metalness={0.9} emissive="#0A1E44" emissiveIntensity={0.35} />
      );
    default:
      return <meshStandardMaterial color="#5A7194" roughness={0.36} metalness={0.78} />;
  }
}
function BoneMat({ tier }: { tier: Tier }) {
  switch (tier) {
    case 0:
      return <meshBasicMaterial wireframe color={BONE} transparent opacity={0.8} />;
    case 1:
      return <meshStandardMaterial color="#D8D0BC" roughness={0.95} metalness={0} />;
    case 3:
      return (
        <meshStandardMaterial color="#EDE8DC" roughness={0.25} metalness={0.05} transparent opacity={0.7} />
      );
    case 4:
      return (
        <meshStandardMaterial color="#11182A" roughness={0.3} metalness={0.7} emissive="#0A1E44" emissiveIntensity={0.25} />
      );
    default:
      return <meshStandardMaterial color={BONE} roughness={0.62} metalness={0.05} />;
  }
}

/* ---------- cloth weave shader ---------- */
const CLOTH_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uFinale;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vDrape;
  void main() {
    vUv = uv;
    vec3 p = position;
    float free = 1.0 - uv.y;
    float across = sin(uv.x * 3.14159); // 0 at selvedges, 1 mid-cloth
    // drape: the free cloth sags in the middle, bellies toward the
    // viewer, curls at the selvedges, and the hem waves — cloth
    // falling, not a board floating.
    p.y -= across * 0.17 * free * free;
    p.y -= sin(uv.x * 11.0 + 1.3) * 0.035 * pow(free, 3.0);
    p.z += across * 0.30 * free;
    p.z += pow(abs(uv.x - 0.5) * 2.0, 3.0) * 0.34 * free;
    p.z += sin(uv.x * 9.0 + uTime * 0.7) * 0.05 * free;
    p.z += sin(uv.y * 7.0 - uTime * 0.5) * 0.04 * free;
    p.z += uFinale * pow(abs(uv.x - 0.5) * 2.0, 2.0) * 0.4;
    p.z += uFinale * sin(uv.y * 3.14159) * 0.18;
    // analytic drape shading: light rolls over the belly and falls
    // off into the sag, so the fold reads even in a still frame
    vDrape = 0.93 + 0.09 * across * free - 0.05 * pow(abs(uv.x - 0.5) * 2.0, 2.0) * free
           + 0.035 * sin(uv.x * 11.0 + 1.3) * free;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalMatrix * normal;
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;
const CLOTH_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uWoven;   // 0..9 bands woven, bottom-up
  uniform float uPattern; // 0 plain · 1 twill · 2 satin
  uniform float uShader;  // station 04 contour/iridescence
  uniform float uTier;
  uniform float uFinale;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vDrape;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void main() {
    vec3 bone = vec3(0.929, 0.910, 0.863);
    vec3 silver = vec3(0.604, 0.655, 0.722);
    vec3 blue = vec3(0.180, 0.486, 0.965);
    vec3 ink = vec3(0.027, 0.043, 0.071);

    float bandPos = vUv.y * 9.0;
    float band = floor(bandPos);
    float activeBand = clamp(floor(uWoven), 0.0, 8.0);
    bool woven = bandPos < uWoven;

    // weave structure: which thread is on top. Each of the nine bands
    // carries its own structure AND its own thread density (plain is
    // chunky, twill mid, satin fine), so bands differ by texture,
    // not only by their woven number.
    float bandKind = mod(band + uPattern, 3.0);
    float density = bandKind < 0.5 ? 19.0 : bandKind < 1.5 ? 24.0 : 32.0;
    vec2 g = vUv * vec2(density, density * 1.25);
    vec2 cell = floor(g);
    vec2 f = fract(g);
    float over;
    if (bandKind < 0.5) over = mod(cell.x + cell.y, 2.0);
    else if (bandKind < 1.5) over = step(2.0, mod(cell.x - cell.y, 4.0));
    else over = step(3.0, mod(cell.x + cell.y * 2.0, 5.0));

    float amp = bandKind < 0.5 ? 0.075 : bandKind < 1.5 ? 0.055 : 0.03;
    float warpShade = 1.0 - amp + amp * sin(f.x * 3.14159);
    float weftShade = 1.0 - amp + amp * sin(f.y * 3.14159);
    float shade = mix(weftShade, warpShade, over);
    float grain = 0.99 + 0.02 * hash(cell);

    vec3 col = bone * shade * grain;
    // band value alternates like real woven stripes; stronger at finale
    col *= 1.0 + (mod(band, 2.0) - 0.5) * (0.045 + 0.085 * uFinale);
    col *= 0.965 + 0.07 * hash(vec2(band, 7.0)); // each band its own dye lot
    col *= vDrape;
    col = mix(col, col * vec3(1.02, 0.985, 0.94), step(2.5, mod(band, 3.0)) * (0.35 + 0.65 * uFinale));
    // gentle vertical light falloff, warm key from upper left
    col *= 0.96 + 0.10 * vUv.y + 0.03 * (1.0 - vUv.x);
    // finale: the cut cloth stays warm bone, never dirty grey
    col = mix(col, vec3(0.949, 0.929, 0.878) * shade, uFinale);

    // unwoven: only warp threads remain, gaps are see-through.
    // Fine, uneven threads — never uniform organ pipes.
    if (!woven) {
      float warpCell = fract(vUv.x * 76.0);
      float warpId = floor(vUv.x * 76.0);
      if (warpCell > 0.34 + 0.14 * hash(vec2(warpId, 3.0))) discard;
      col = silver * (0.34 + 0.42 * sin(warpCell / 0.42 * 3.14159));
      col *= (0.55 + 0.55 * hash(vec2(warpId, 9.0))) * (0.7 + 0.3 * vUv.y);
    }

    // band seams; the active band carries the blue
    float seam = smoothstep(0.075, 0.0, fract(bandPos));
    col = mix(col, ink, seam * (0.30 + 0.30 * uFinale));
    // stitched selvedge ticks down both edges, one per band
    float tick = step(abs(vUv.x - 0.028), 0.012) * step(abs(fract(bandPos) - 0.5), 0.06);
    tick += step(abs(vUv.x - 0.972), 0.012) * step(abs(fract(bandPos) - 0.5), 0.06);
    if (woven) col = mix(col, blue, tick * (0.35 + 0.45 * uFinale));
    if (woven && band == activeBand) {
      col = mix(col, blue, (0.10 + 0.06 * sin(f.y * 3.14159)) * (1.0 - uFinale));
      col += blue * seam * 0.55;
    }
    // one blue weft line woven through the cloth
    float weftLine = smoothstep(0.012, 0.0, abs(vUv.y - 0.36));
    if (woven) col = mix(col, blue * 1.15, weftLine * 0.85);

    // fresnel sheen — cloth, not plastic
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vView);
    float fres = pow(1.0 - abs(dot(N, V)), 3.0);
    col += fres * vec3(0.20, 0.22, 0.26);
    // woven sheen: one soft diagonal band of light across the cloth,
    // strongest on satin bands — the surface answers the room
    if (woven) {
      float sheen = pow(max(0.0, 1.0 - abs(vUv.x + vUv.y * 0.38 - 0.82) * 2.1), 2.0);
      col += sheen * vec3(0.038, 0.036, 0.032) * (bandKind > 1.5 ? 1.5 : 0.8);
    }

    // station 04: contour bands + iridescence on the active band
    if (uShader > 0.5 && woven && band >= activeBand - 1.0 && band <= activeBand) {
      float contour = smoothstep(0.42, 0.5, abs(fract((vUv.x + vUv.y) * 22.0 + uTime * 0.14) - 0.5));
      vec3 irid = mix(blue, vec3(0.78, 0.87, 1.0), fres * 1.6);
      irid = mix(irid, silver, 0.38); // same family as the room, never neon
      col = mix(col, irid, 0.27 + 0.30 * contour);
      col = mix(col, ink, (1.0 - contour) * 0.30);
      col += blue * (1.0 - contour) * 0.18;
    }

    float alpha = 1.0;
    if (uTier < 0.5) {
      // T0 blueprint: grid lines only
      float line = max(step(0.92, f.x), step(0.92, f.y));
      if (line < 0.5 && woven) discard;
      col = mix(silver, blue, step(0.5, seam));
    } else if (uTier > 2.5 && uTier < 3.5) {
      alpha = 0.84; // T3 frosted
      col += fres * 0.25;
    } else if (uTier > 3.5) {
      // T4 obsidian cloth, blue seams lit
      col = mix(vec3(0.043, 0.071, 0.125), col * 0.35, 0.35);
      col += blue * seam * 0.9;
      col += blue * weftLine * 0.6;
    }
    gl_FragColor = vec4(col, alpha);
  }
`;

/* Woven-in band numbers for the finale: 01 at the first-woven bottom
   band, 09 at the top — the recap reads off the cloth itself. */
function bandNumberTextures(): THREE.Texture[] {
  return Array.from({ length: 9 }, (_, i) => {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 64;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, 128, 64);
    ctx.font = "600 40px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(29,95,196,0.92)";
    ctx.fillText(String(i + 1).padStart(2, "0"), 64, 34);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });
}

function glowTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(120,180,255,0.9)");
  grad.addColorStop(0.35, "rgba(46,124,246,0.45)");
  grad.addColorStop(1, "rgba(46,124,246,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* Camera keyframes: hero, nine passes, finale. Piecewise smoothstep
   between stops so each station framing is deterministic. */
const CAM_POS: [number, number, number][] = [
  [-0.7, 0.55, 14.6], [0.9, 1.5, 14.2], [-2.1, 0.9, 13.8], [1.9, 0.35, 13.2],
  [-1.4, 0.1, 13.3], [0.6, 0.05, 13.2], [-1.0, -0.4, 12.9], [1.6, -0.4, 14.4],
  [-1.8, 0.6, 13.9], [0.5, 1.05, 13.0], [-0.4, 0.25, 13.6],
];
/* Loom scale per stop: Build passes push in close, Prove pulls back. */
const LOOM_SCALE = [0.94, 0.90, 0.92, 0.94, 0.94, 0.93, 0.95, 0.88, 0.90, 0.93, 0.92];
const LOOM_ROT = [-0.05, 0.10, -0.15, 0.13, -0.10, 0.06, -0.16, 0.11, -0.07, 0.05, -0.03];
/* Loom x per stop: copy left -> loom right, copy right -> loom left. */
const LOOM_X = [2.55, 2.6, -2.05, 2.6, -3.02, 2.92, -3.02, 2.65, -2.1, 2.6, 2.98];
const CAM_TGT: [number, number, number][] = [
  [1.15, 0.25, 0], [1.3, 0.95, 0], [1.05, 0.5, 0], [1.25, 0.3, 0],
  [1.1, 0.2, 0.2], [1.2, -0.1, 0.2], [1.1, -0.35, 0.3], [1.25, -0.15, 0.3],
  [1.1, 0.45, 0.2], [1.2, 0.8, 0.2], [1.15, 0.05, 0.9],
];

function Scene({
  journey,
  frozen,
  tier,
}: {
  journey: RefObject<JourneyState>;
  frozen: boolean;
  tier: Tier;
}) {
  const { invalidate, gl, camera, size, setDpr, viewport } = useThree();
  const loom = useRef<THREE.Group>(null!);
  const colL = useRef<THREE.Group>(null!);
  const colR = useRef<THREE.Group>(null!);
  const beam = useRef<THREE.Group>(null!);
  const warpG = useRef<THREE.Group>(null!);
  const clothG = useRef<THREE.Group>(null!);
  const cardG = useRef<THREE.Group>(null!);
  const chainG = useRef<THREE.Group>(null!);
  const shuttle = useRef<THREE.Group>(null!);
  const blueThread = useRef<THREE.Group>(null!);
  const labelGlow = useRef<THREE.Sprite>(null!);
  const clothMat = useRef<THREE.ShaderMaterial>(null!);
  const progress = useRef(0);
  const explode = useRef(0);
  const time = useRef(0);
  const frames = useRef({ n: 0, since: performance.now() });
  const mobile = size.width < 640;

  const clothUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFinale: { value: 0 },
      uWoven: { value: 4.4 },
      uPattern: { value: 1 },
      uShader: { value: 0 },
      uTier: { value: 2 },
    }),
    [],
  );
  const glow = useMemo(() => glowTexture(), []);
  const bandNums = useMemo(() => bandNumberTextures(), []);
  const bandNumMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useEffect(() => {
    journey.current.invalidate = invalidate;
    const ctx = gl.getContext();
    const ext = ctx.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    journey.current.software = /swiftshader|llvmpipe|software/i.test(renderer);
    journey.current.dpr = gl.getPixelRatio();
    invalidate();
    return () => {
      if (journey.current.invalidate === invalidate) journey.current.invalidate = null;
    };
  }, [gl, invalidate, journey]);

  /* instanced warp threads */
  const warpRef = useRef<THREE.InstancedMesh>(null!);
  const reedRef = useRef<THREE.InstancedMesh>(null!);
  const boltRef = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    const warpCount = mobile ? 72 : 84;
    for (let i = 0; i < warpCount; i++) {
      const x = -2.3 + (4.6 * i) / (warpCount - 1) + Math.sin(i * 12.9898) * 0.008;
      const w = 0.65 + ((i * 37) % 10) / 14; // thread gauge varies
      m.compose(
        new THREE.Vector3(x, 0.85, i % 2 === 0 ? -0.16 : -0.05),
        new THREE.Quaternion(),
        new THREE.Vector3(w, 1, w),
      );
      warpRef.current.setMatrixAt(i, m);
      col.set(i % 7 === 0 ? "#D8D0BC" : i % 5 === 0 ? "#C9CFD6" : i % 3 === 0 ? "#8E99A8" : "#6E7B8E")
        .multiplyScalar(0.24 + ((i * 53) % 10) * 0.05);
      warpRef.current.setColorAt(i, col);
    }
    warpRef.current.instanceMatrix.needsUpdate = true;
    if (warpRef.current.instanceColor) warpRef.current.instanceColor.needsUpdate = true;

    for (let i = 0; i < 31; i++) {
      m.makeTranslation(-2.25 + i * 0.15, 1.82, 0.12);
      reedRef.current.setMatrixAt(i, m);
    }
    reedRef.current.instanceMatrix.needsUpdate = true;

    const bolts: [number, number, number][] = [
      [-2.6, 3.35, 0.22], [2.6, 3.35, 0.22], [-2.6, 1.95, 0.22], [2.6, 1.95, 0.22],
      [-2.6, -2.55, 0.22], [2.6, -2.55, 0.22], [-2.6, 0.2, 0.22], [2.6, 0.2, 0.22],
    ];
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    bolts.forEach(([x, y, z], i) => {
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
      boltRef.current.setMatrixAt(i, m);
    });
    boltRef.current.instanceMatrix.needsUpdate = true;
  }, [mobile]);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTgt = useMemo(() => new THREE.Vector3(), []);
  const aPos = useMemo(() => new THREE.Vector3(), []);
  const bPos = useMemo(() => new THREE.Vector3(), []);
  const aTgt = useMemo(() => new THREE.Vector3(), []);
  const bTgt = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const j = journey.current;
    const allowed = motionAllowed({
      reduced: frozen,
      paused: frozen,
      hidden: document.hidden,
      inView: true,
    });
    const dt = Math.min(delta, 0.05);
    if (allowed) time.current += dt;

    // progress: damped glide, or snap when the gate is closed
    if (frozen) progress.current = j.progress;
    else progress.current = THREE.MathUtils.damp(progress.current, j.progress, 3.2, dt);
    const p = THREE.MathUtils.clamp(progress.current, 0, 10);
    const finale = THREE.MathUtils.smoothstep(p, 9.15, 10);

    // explode: direct manipulation, springs even when idle motion is off
    explode.current = THREE.MathUtils.damp(explode.current, j.explodeTarget, 7, dt);
    const ex = explode.current;

    // responsive composition: portrait is designed, not shrunk
    const aspect = size.width / Math.max(1, size.height);
    const wide = aspect > 1.05;
    loom.current.position.x = wide ? 2.5 : 0;
    const atStation =
      THREE.MathUtils.smoothstep(p, 0.3, 0.95) *
      (1 - THREE.MathUtils.smoothstep(p, 9.05, 9.7));
    if (wide) {
      loom.current.position.y = 0.0;
      const si = Math.min(9, Math.floor(p));
      const sf = p - si;
      const sScale = THREE.MathUtils.lerp(LOOM_SCALE[si], LOOM_SCALE[si + 1], sf * sf * (3 - 2 * sf));
      loom.current.scale.setScalar(sScale * (size.width < 1200 ? 0.78 : 1));
    } else {
      // hero/finale: loom owns the bottom stage; stations: close
      // crop of cloth+shuttle above the sheet, readable at 375px.
      // Finale sits lower + smaller so the cut cloth is a visible
      // stage under the copy, never a ghost behind it.
      // round 5 framing (audit 7,96): hero loom whole (card + feet
      // inside the frame), station loom lowered so the card clears
      // the solid header and a woven cloth strip stays visible above
      // the sheet, finale cloth small enough that all nine bands fit
      // the stage below the copy.
      const baseY = THREE.MathUtils.lerp(-3.25, -3.48, finale);
      loom.current.position.y = THREE.MathUtils.lerp(baseY, 1.55, atStation);
      loom.current.position.x = THREE.MathUtils.lerp(-0.22, -0.38, atStation);
      const baseScale = THREE.MathUtils.lerp(0.72, 0.54, finale);
      loom.current.scale.setScalar(THREE.MathUtils.lerp(baseScale, 0.88, atStation));
    }
    const cam = camera as THREE.PerspectiveCamera;
    const wantFov = wide ? 42 : 52;
    if (Math.abs(cam.fov - wantFov) > 0.1) {
      cam.fov = wantFov;
      cam.updateProjectionMatrix();
    }

    // camera route
    const i = Math.min(9, Math.floor(p));
    const f0 = THREE.MathUtils.clamp(p - i, 0, 1);
    const f = f0 * f0 * (3 - 2 * f0);
    aPos.fromArray(CAM_POS[i]); bPos.fromArray(CAM_POS[i + 1]);
    aTgt.fromArray(CAM_TGT[i]); bTgt.fromArray(CAM_TGT[i + 1]);
    tmpPos.lerpVectors(aPos, bPos, f);
    tmpTgt.lerpVectors(aTgt, bTgt, f);
    if (wide) {
      loom.current.position.x = THREE.MathUtils.lerp(LOOM_X[i], LOOM_X[i + 1], f) * (size.width < 1200 ? 0.88 : 1);
      loom.current.rotation.y = THREE.MathUtils.lerp(LOOM_ROT[i], LOOM_ROT[i + 1], f);
      tmpTgt.x = loom.current.position.x * 0.52;
    }
    if (!wide) {
      loom.current.rotation.y = -0.04;
      tmpPos.x *= 0.35;
      tmpPos.z += THREE.MathUtils.lerp(2.7, 1.7, atStation);
      tmpTgt.x = 0;
      tmpTgt.y -= THREE.MathUtils.lerp(0.35, 0.85, atStation);
      // one station framing on phones: camera height normalised so
      // the card clears the header at every pass, not just pass 1
      tmpPos.y = THREE.MathUtils.lerp(tmpPos.y, 1.35, atStation);
      tmpTgt.y = THREE.MathUtils.lerp(tmpTgt.y, 0.05, atStation);
    }
    if (allowed) {
      tmpPos.x += Math.sin(time.current * 0.24) * 0.07;
      tmpPos.y += Math.cos(time.current * 0.19) * 0.05;
    }
    camera.position.copy(tmpPos);
    camera.lookAt(tmpTgt);

    // layers (explode separates frame / warp / cloth / card)
    colL.current.position.x = -ex * 0.85;
    colR.current.position.x = ex * 0.85;
    beam.current.position.y = ex * 0.7;
    warpG.current.position.z = ex * 0.55;
    cardG.current.position.y = 4.32 + ex * 0.9;
    // finale: chained cards retire behind the cloth, no domino peek
    chainG.current.position.x = THREE.MathUtils.lerp(2.98, 2.05, finale);
    chainG.current.position.z = THREE.MathUtils.lerp(0.3, -1.0, finale);
    cardG.current.rotation.z = allowed ? Math.sin(time.current * 0.5) * 0.012 : 0;

    // cloth: diagonal out of the machine; finale cuts it free to face you
    clothG.current.position.set(
      0,
      THREE.MathUtils.lerp(-0.55, 0.15, finale) - ex * 0.25,
      THREE.MathUtils.lerp(1.37, 2.05, finale) + ex * 1.1,
    );
    clothG.current.rotation.x = THREE.MathUtils.lerp(-0.52, -0.07, finale);
    if (!wide) {
      // phone stations: cloth stands up and rises so the woven bands
      // stay visible in the strip above the sheet — the demo answers
      clothG.current.position.y += atStation * 1.05;
      clothG.current.rotation.x = THREE.MathUtils.lerp(
        clothG.current.rotation.x, -0.16, atStation,
      );
    }
    // R3F copies uniform values into the material, so mutate the
    // material's own uniform objects, not the memoised initial ones.
    const u = clothMat.current?.uniforms;
    if (u) {
      u.uTime.value = time.current;
      u.uFinale.value = finale;
      u.uWoven.value = Math.min(9, 4.4 + p * 0.46);
      u.uPattern.value = j.pattern;
      u.uShader.value = j.shader ? 1 : 0;
      u.uTier.value = tier;
    }

    // shuttle crosses the warp on every pass
    const sx = Math.sin(p * Math.PI) * 1.95;
    // finale: the shuttle parks upright against the right column,
    // resting beside the cut cloth — it never vanishes
    shuttle.current.position.set(
      THREE.MathUtils.lerp(sx, 3.08, finale),
      THREE.MathUtils.lerp(1.66 + (allowed ? Math.sin(time.current * 2.1) * 0.015 : 0), -1.15, finale),
      THREE.MathUtils.lerp(0.48 + ex * 1.5, 1.25, finale),
    );
    if (!wide) {
      shuttle.current.position.y += atStation * 0.95 * (1 - finale);
      blueThread.current.position.y = atStation * 0.5 * (1 - finale);
    }
    shuttle.current.rotation.z = THREE.MathUtils.lerp(Math.cos(p * Math.PI) * 0.07, 1.32, finale);
    shuttle.current.rotation.y = -Math.cos(p * Math.PI) * 0.18 * (1 - finale) + j.pointerX * 0.05;

    // the one blue thread feeds the shuttle from the pattern card above
    blueThread.current.rotation.z = -j.pointerX * 0.02 + sx * -0.06;
    blueThread.current.position.x = sx + j.pointerX * 0.08;
    blueThread.current.visible = finale < 0.45;
    bandNumMats.current.forEach((m) => { if (m) m.opacity = finale; });
    if (labelGlow.current) {
      (labelGlow.current.material as THREE.SpriteMaterial).opacity = finale * 0.12;
    }

    // measured fps for station 05; adaptive DPR only ever declines
    frames.current.n += 1;
    const now = performance.now();
    const span = now - frames.current.since;
    if (span >= 1000) {
      const fps = Math.round((frames.current.n * 1000) / span);
      j.fps = fps;
      j.dpr = gl.getPixelRatio();
      frames.current = { n: 0, since: now };
      if (fps > 0 && fps < 28 && viewport.dpr > 1 && !j.software) {
        setDpr(Math.max(1, viewport.dpr - 0.25));
      }
    }

    // demand frameloop: keep alive only while something is moving
    const settling =
      Math.abs(progress.current - j.progress) > 0.0005 ||
      Math.abs(explode.current - j.explodeTarget) > 0.0005;
    if ((allowed || settling) && !document.hidden) invalidate();
  });

  const warpCount = mobile ? 72 : 84;

  return (
    <>
      <fog attach="fog" args={[INK, 14, 26]} />
      <ambientLight intensity={0.72} color="#B9C6DA" />
      <directionalLight
        position={[-6, 8, 7]}
        intensity={2.4}
        color="#FFF1DC"
        castShadow={!mobile}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <directionalLight position={[7, 3, -6]} intensity={1.15} color={THREAD} />
      <directionalLight position={[0, 6, -8]} intensity={1.1} color="#DCE9F8" />
      <directionalLight position={[-7, 2, -5]} intensity={0.7} color="#CFE0F5" />
      <pointLight position={[2.0, 1.6, 3.2]} intensity={3.2} distance={9} color={THREAD} />

      <group ref={loom}>
        {/* floor */}
        <mesh rotation-x={-Math.PI / 2} position={[0, -3.12, 0.6]} receiveShadow>
          <circleGeometry args={[17, 48]} />
          <meshStandardMaterial color="#080D16" roughness={0.92} metalness={0.05} />
        </mesh>

        {/* back frame + depth braces */}
        <group position={[0, 0, -0.85]}>
          {[-2.6, 2.6].map((x) => (
            <mesh key={x} position={[x, 0.3, 0]} castShadow>
              <boxGeometry args={[0.24, 6.6, 0.24]} />
              <FrameMat tier={tier} />
            </mesh>
          ))}
          <mesh position={[0, 3.45, 0]}>
            <boxGeometry args={[5.5, 0.26, 0.24]} />
            <FrameMat tier={tier} />
          </mesh>
        </group>
        {[-2.6, 2.6].map((x) => (
          <mesh key={`brace-${x}`} position={[x, 3.42, -0.42]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.07, 0.07, 0.9, 10]} />
            <FrameMat tier={tier} />
          </mesh>
        ))}

        {/* front columns (explode outward) */}
        <group ref={colL}>
          <mesh position={[-2.6, 0.3, 0]} castShadow>
            <boxGeometry args={[0.34, 6.9, 0.4]} />
            <FrameMat tier={tier} />
          </mesh>
          <mesh position={[-2.6, -3.0, 0.35]}>
            <boxGeometry args={[0.6, 0.24, 1.5]} />
            <FrameMat tier={tier} />
          </mesh>
          {/* smoked-glass side plate */}
          <mesh position={[-2.6, 0.6, -0.45]}>
            <boxGeometry args={[0.05, 4.6, 0.85]} />
            <meshStandardMaterial color="#22344E" roughness={0.15} metalness={0.3} transparent opacity={0.22} />
          </mesh>
          {/* steel rim edge: frame silhouette leaves the background */}
          <mesh position={[-2.42, 0.3, 0.2]}>
            <boxGeometry args={[0.05, 6.9, 0.05]} />
            <meshStandardMaterial color={SILVER} roughness={0.25} metalness={0.9} emissive="#2A3648" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[-2.78, 0.3, 0.2]}>
            <boxGeometry args={[0.04, 6.9, 0.04]} />
            <meshStandardMaterial color={STEEL} roughness={0.3} metalness={0.9} emissive="#1B2637" emissiveIntensity={0.6} />
          </mesh>
          {/* T4 blue seam */}
          <mesh position={[-2.41, 0.3, 0.21]} visible={tier === 4}>
            <boxGeometry args={[0.035, 6.7, 0.035]} />
            <meshBasicMaterial color={THREAD} />
          </mesh>
        </group>
        <group ref={colR}>
          <mesh position={[2.6, 0.3, 0]} castShadow>
            <boxGeometry args={[0.34, 6.9, 0.4]} />
            <FrameMat tier={tier} />
          </mesh>
          <mesh position={[2.6, -3.0, 0.35]}>
            <boxGeometry args={[0.6, 0.24, 1.5]} />
            <FrameMat tier={tier} />
          </mesh>
          <mesh position={[2.6, 0.6, -0.45]}>
            <boxGeometry args={[0.05, 4.6, 0.85]} />
            <meshStandardMaterial color="#22344E" roughness={0.15} metalness={0.3} transparent opacity={0.22} />
          </mesh>
          <mesh position={[2.42, 0.3, 0.2]}>
            <boxGeometry args={[0.05, 6.9, 0.05]} />
            <meshStandardMaterial color={SILVER} roughness={0.25} metalness={0.9} emissive="#2A3648" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[2.78, 0.3, 0.2]}>
            <boxGeometry args={[0.04, 6.9, 0.04]} />
            <meshStandardMaterial color={STEEL} roughness={0.3} metalness={0.9} emissive="#1B2637" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[2.41, 0.3, 0.21]} visible={tier === 4}>
            <boxGeometry args={[0.035, 6.7, 0.035]} />
            <meshBasicMaterial color={THREAD} />
          </mesh>
        </group>

        {/* top beam + rollers + reed */}
        <group ref={beam}>
          <mesh position={[0, 3.5, 0]} castShadow>
            <boxGeometry args={[5.7, 0.38, 0.44]} />
            <FrameMat tier={tier} />
          </mesh>
          <mesh position={[0, 3.7, 0.2]}>
            <boxGeometry args={[5.7, 0.045, 0.045]} />
            <meshStandardMaterial color={SILVER} roughness={0.25} metalness={0.9} emissive="#2A3648" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0, 2.92, -0.1]} rotation-z={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 5.2, 28]} />
            <FrameMat tier={tier} />
          </mesh>
          {[-1.8, -0.9, 0, 0.9, 1.8].map((x) => (
            <mesh key={`groove-${x}`} position={[x, 2.92, -0.1]} rotation-y={Math.PI / 2}>
              <torusGeometry args={[0.305, 0.018, 8, 32]} />
              <meshStandardMaterial color={STEEL} roughness={0.5} metalness={0.8} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, -2.35, 0.55]} rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.44, 0.44, 5.2, 28]} />
          <FrameMat tier={tier} />
        </mesh>
        {/* cloth wound on the bottom roller */}
        <mesh position={[0, -2.35, 0.55]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.47, 0.47, 4.55, 28, 1, true]} />
          <BoneMat tier={tier} />
        </mesh>
        <mesh position={[0, 1.95, 0.12]}>
          <boxGeometry args={[5.5, 0.16, 0.18]} />
          <FrameMat tier={tier} />
        </mesh>
        <instancedMesh ref={reedRef} args={[undefined, undefined, 31]}>
          <boxGeometry args={[0.022, 0.5, 0.05]} />
          <meshStandardMaterial color={SILVER} roughness={0.4} metalness={0.85} />
        </instancedMesh>
        <instancedMesh ref={boltRef} args={[undefined, undefined, 8]}>
          <cylinderGeometry args={[0.085, 0.085, 0.09, 6]} />
          <meshStandardMaterial color={SILVER} roughness={0.35} metalness={0.9} />
        </instancedMesh>

        {/* warp threads */}
        <group ref={warpG}>
          <instancedMesh ref={warpRef} args={[undefined, undefined, warpCount]}>
            <boxGeometry args={[0.006, 4.3, 0.006]} />
            <meshStandardMaterial roughness={0.85} metalness={0.0} />
          </instancedMesh>
        </group>

        {/* the one blue thread + its rationed glow */}
        <group ref={blueThread} position={[0, 0, 0]}>
          <mesh position={[0, 2.78, 0.34]}>
            <cylinderGeometry args={[0.02, 0.02, 2.25, 10]} />
            <meshBasicMaterial color={THREAD} />
          </mesh>
          {/* pulley on the beam + guide eyelet on the reed: the thread
              visibly runs card -> pulley -> eyelet -> shuttle spool */}
          <mesh position={[0, 3.62, 0.34]}>
            <torusGeometry args={[0.11, 0.028, 8, 20]} />
            <meshStandardMaterial color={SILVER} roughness={0.3} metalness={0.9} />
          </mesh>
          <mesh position={[0, 1.98, 0.34]}>
            <torusGeometry args={[0.06, 0.018, 8, 16]} />
            <meshStandardMaterial color={SILVER} roughness={0.3} metalness={0.9} />
          </mesh>
          <sprite position={[0, 2.78, 0.34]} scale={[0.38, 2.3, 1]}>
            <spriteMaterial
              map={glow}
              transparent
              opacity={0.07}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        </group>

        {/* woven cloth */}
        <group ref={clothG} position={[0, -0.55, 1.37]} rotation-x={-0.52}>
          <mesh castShadow>
            <planeGeometry args={[4.6, 4.9, mobile ? 40 : 72, mobile ? 40 : 72]} />
            <shaderMaterial
              ref={clothMat}
              vertexShader={CLOTH_VERT}
              fragmentShader={CLOTH_FRAG}
              uniforms={clothUniforms}
              side={THREE.DoubleSide}
              transparent
            />
          </mesh>
          {/* nine band numbers woven into the left selvedge, finale only */}
          {bandNums.map((tex, i) => (
            <mesh key={i} position={[-1.98, -2.45 + (i + 0.5) * (4.9 / 9), 0.95]}>
              <planeGeometry args={[0.42, 0.21]} />
              <meshBasicMaterial
                ref={(m) => { bandNumMats.current[i] = m; }}
                map={tex}
                transparent
                opacity={0}
                depthWrite={false}
                depthTest={false}
              />
            </mesh>
          ))}
          {/* finale label glow at the cloth corner */}
          <sprite ref={labelGlow} position={[1.85, -2.05, 0.25]} scale={[2.6, 1.5, 1]}>
            <spriteMaterial
              map={glow}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        </group>

        {/* shuttle */}
        <group ref={shuttle} position={[0, 1.66, 0.48]} scale={1.45}>
          <mesh rotation-z={Math.PI / 2} scale={[1, 1, 0.52]} castShadow>
            <capsuleGeometry args={[0.14, 0.95, 6, 16]} />
            <meshStandardMaterial color="#232F42" roughness={0.42} metalness={0.72} />
          </mesh>
          <mesh position={[0.7, 0, 0]} rotation-z={-Math.PI / 2}>
            <coneGeometry args={[0.085, 0.36, 14]} />
            <meshStandardMaterial color={SILVER} roughness={0.28} metalness={0.92} />
          </mesh>
          <mesh position={[-0.7, 0, 0]} rotation-z={Math.PI / 2}>
            <coneGeometry args={[0.085, 0.36, 14]} />
            <meshStandardMaterial color={SILVER} roughness={0.28} metalness={0.92} />
          </mesh>
          {/* bone inlay + wound blue yarn spool */}
          <mesh position={[0, 0.045, 0.055]}>
            <boxGeometry args={[0.72, 0.05, 0.06]} />
            <BoneMat tier={tier} />
          </mesh>
          <mesh position={[0, 0.16, 0.02]}>
            <torusGeometry args={[0.055, 0.018, 8, 18]} />
            <meshStandardMaterial color={SILVER} roughness={0.3} metalness={0.9} />
          </mesh>
          <mesh position={[0, -0.01, 0.07]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.042, 0.042, 0.34, 14]} />
            <meshStandardMaterial color="#1D5FC4" roughness={0.75} metalness={0.0} />
          </mesh>
        </group>

        {/* giant pattern card carrying the mark */}
        <group ref={cardG} position={[0.15, 4.32, 0.15]} scale={0.78}>
          {[-0.95, 0.95].map((x) => (
            <group key={`strut-${x}`}>
              <mesh position={[x, -0.92, -0.04]}>
                <cylinderGeometry args={[0.055, 0.055, 0.85, 10]} />
                <meshStandardMaterial color={SILVER} roughness={0.3} metalness={0.9} emissive="#2A3648" emissiveIntensity={0.45} />
              </mesh>
              {/* clamp block bolted onto the top beam */}
              <mesh position={[x, -1.32, -0.04]}>
                <boxGeometry args={[0.3, 0.2, 0.34]} />
                <FrameMat tier={tier} />
              </mesh>
              <mesh position={[x, -1.32, 0.15]} rotation-x={Math.PI / 2}>
                <cylinderGeometry args={[0.06, 0.06, 0.06, 6]} />
                <meshStandardMaterial color={SILVER} roughness={0.35} metalness={0.9} />
              </mesh>
              {/* diagonal brace card -> beam */}
              <mesh position={[x * 0.72, -0.98, -0.04]} rotation-z={x > 0 ? -0.62 : 0.62}>
                <cylinderGeometry args={[0.032, 0.032, 0.95, 8]} />
                <meshStandardMaterial color={STEEL} roughness={0.35} metalness={0.9} />
              </mesh>
            </group>
          ))}
          {/* rail the card hangs from, strut to strut */}
          <mesh position={[0, -0.72, -0.04]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.04, 0.04, 2.2, 10]} />
            <meshStandardMaterial color={SILVER} roughness={0.3} metalness={0.9} emissive="#2A3648" emissiveIntensity={0.45} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[2.6, 1.3, 0.07]} />
            <BoneMat tier={tier} />
          </mesh>
          {[-0.38, 0, 0.38].map((y) =>
            [-0.58, 0, 0.58].map((x) =>
              x === 0 && y === 0 ? null : (
                <mesh key={`${x}-${y}`} position={[x, y, 0.045]} rotation-x={Math.PI / 2}>
                  <cylinderGeometry args={[0.115, 0.115, 0.03, 20]} />
                  <meshStandardMaterial color={INK} roughness={0.8} metalness={0.1} />
                </mesh>
              ),
            ),
          )}
          <mesh position={[0.18, 0, 0.06]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.028, 0.028, 1.95, 10]} />
            <meshBasicMaterial color={THREAD} />
          </mesh>
          <mesh position={[0, 0, 0.06]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.14, 0.14, 0.04, 20]} />
            <meshBasicMaterial color={THREAD} />
          </mesh>
        </group>

        {/* chained pattern cards, right side */}
        <group ref={chainG} position={[2.98, 0.85, 0.3]} rotation-y={-0.3} scale={0.86}>
          {/* cards ride a steel rail bolted to the right column:
              top + bottom arms, vertical rail in front of the card
              edges, hinge knuckles per card — never floating dominoes */}
          {[2.15, -2.15].map((y) => (
            <mesh key={`arm-${y}`} position={[-0.72, y, 0]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.055, 0.055, 1.7, 10]} />
              <FrameMat tier={tier} />
            </mesh>
          ))}
          <mesh position={[-0.64, 0, 0.09]}>
            <boxGeometry args={[0.09, 4.5, 0.09]} />
            <FrameMat tier={tier} />
          </mesh>
          <mesh position={[-0.64, 0, 0.145]}>
            <boxGeometry args={[0.03, 4.5, 0.03]} />
            <meshStandardMaterial color={SILVER} roughness={0.25} metalness={0.9} emissive="#2A3648" emissiveIntensity={0.5} />
          </mesh>
          {[1.4, 0, -1.4].map((y) => (
            <group key={`hinge-${y}`}>
              <mesh position={[-0.64, y + 0.45, 0.09]}>
                <cylinderGeometry args={[0.075, 0.075, 0.3, 10]} />
                <meshStandardMaterial color={SILVER} roughness={0.3} metalness={0.9} />
              </mesh>
              <mesh position={[-0.64, y - 0.45, 0.09]}>
                <cylinderGeometry args={[0.075, 0.075, 0.3, 10]} />
                <meshStandardMaterial color={SILVER} roughness={0.3} metalness={0.9} />
              </mesh>
              <mesh position={[-0.45, y, 0.06]} rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.04, 0.04, 0.42, 8]} />
                <FrameMat tier={tier} />
              </mesh>
            </group>
          ))}
          {[1.4, 0, -1.4].map((y, ci) => (
            <group key={ci} position={[0, y, 0]}>
              <mesh position={[0, 0, -0.035]}>
                <boxGeometry args={[1.23, 1.43, 0.04]} />
                <FrameMat tier={tier} />
              </mesh>
              <mesh>
                <boxGeometry args={[1.15, 1.35, 0.05]} />
                <BoneMat tier={tier} />
              </mesh>
              {[-0.36, 0, 0.36].map((hy) =>
                [-0.3, 0, 0.3].map((hx) => (
                  <mesh
                    key={`${hx}-${hy}`}
                    position={[hx, hy, 0.035]}
                    rotation-x={Math.PI / 2}
                  >
                    <cylinderGeometry args={[0.07, 0.07, 0.025, 14]} />
                    <meshStandardMaterial
                      color={ci === 1 && hx === 0 && hy === 0 ? THREAD : INK}
                      roughness={0.8}
                      metalness={0.1}
                    />
                  </mesh>
                )),
              )}
            </group>
          ))}
        </group>
      </group>
    </>
  );
}

export default function Loom({
  journey,
  frozen,
  tier,
}: {
  journey: RefObject<JourneyState>;
  frozen: boolean;
  tier: Tier;
}) {
  const mobile = typeof window !== "undefined" && window.innerWidth < 640;
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, mobile ? 1.5 : 1.75]}
      shadows={!mobile}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: mobile ? 52 : 42, near: 0.1, far: 60, position: CAM_POS[0] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <Scene journey={journey} frozen={frozen} tier={tier} />
    </Canvas>
  );
}
