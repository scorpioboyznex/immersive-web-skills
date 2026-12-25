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
      return <meshStandardMaterial color="#42597A" roughness={0.30} metalness={0.82} />;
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
  void main() {
    vUv = uv;
    vec3 p = position;
    float free = 1.0 - uv.y;
    p.z += sin(uv.x * 9.0 + uTime * 0.7) * 0.055 * free;
    p.z += sin(uv.y * 7.0 - uTime * 0.5) * 0.045 * free;
    p.z += uFinale * pow(abs(uv.x - 0.5) * 2.0, 2.0) * 0.4;
    p.z += uFinale * sin(uv.y * 3.14159) * 0.18;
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

    vec2 g = vUv * vec2(24.0, 30.0);
    vec2 cell = floor(g);
    vec2 f = fract(g);

    // weave structure: which thread is on top
    float over;
    if (uPattern < 0.5) over = mod(cell.x + cell.y, 2.0);
    else if (uPattern < 1.5) over = step(2.0, mod(cell.x - cell.y, 4.0));
    else over = step(3.0, mod(cell.x + cell.y * 2.0, 5.0));

    float warpShade = 0.945 + 0.055 * sin(f.x * 3.14159);
    float weftShade = 0.945 + 0.055 * sin(f.y * 3.14159);
    float shade = mix(weftShade, warpShade, over);
    float grain = 0.99 + 0.02 * hash(cell);

    vec3 col = bone * shade * grain;
    // gentle vertical light falloff, warm key from upper left
    col *= 0.96 + 0.10 * vUv.y + 0.03 * (1.0 - vUv.x);
    // finale: the cut cloth stays warm bone, never dirty grey
    col = mix(col, vec3(0.949, 0.929, 0.878) * shade, uFinale);

    // unwoven: only warp threads remain, gaps are see-through
    if (!woven) {
      if (f.x > 0.42) discard;
      col = silver * (0.45 + 0.35 * sin(f.x / 0.42 * 3.14159));
      col *= 0.7 + 0.3 * vUv.y;
    }

    // band seams; the active band carries the blue
    float seam = smoothstep(0.055, 0.0, fract(bandPos));
    col = mix(col, ink, seam * 0.16);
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

    // station 04: contour bands + iridescence on the active band
    if (uShader > 0.5 && woven && band == activeBand) {
      float contour = smoothstep(0.46, 0.5, abs(fract((vUv.x + vUv.y) * 26.0 + uTime * 0.14) - 0.5));
      vec3 irid = mix(blue, vec3(0.75, 0.85, 1.0), fres * 1.6);
      col = mix(col, irid, 0.35 + 0.4 * contour);
      col += blue * (1.0 - contour) * 0.25;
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
  [-0.7, 0.55, 14.6], [0.9, 1.35, 12.4], [-1.9, 0.8, 13.5], [1.7, 0.2, 12.6],
  [-1.5, 0.05, 12.2], [0.7, -0.1, 13.6], [-1.1, -0.7, 12.5], [1.5, -0.5, 13.7],
  [-1.7, 0.5, 12.8], [0.5, 0.95, 13.4], [-0.5, 0.3, 13.9],
];
const LOOM_ROT = [-0.05, 0.10, -0.15, 0.13, -0.10, 0.06, -0.16, 0.11, -0.07, 0.05, -0.03];
/* Loom x per stop: copy left -> loom right, copy right -> loom left. */
const LOOM_X = [2.5, 2.5, -2.0, 2.5, -2.0, 2.5, -2.0, 2.5, -2.0, 2.5, 2.55];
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
    const warpCount = mobile ? 36 : 42;
    for (let i = 0; i < warpCount; i++) {
      const x = -2.3 + (4.6 * i) / (warpCount - 1);
      m.makeTranslation(x, 0.85, i % 2 === 0 ? -0.16 : -0.05);
      warpRef.current.setMatrixAt(i, m);
      col.set(i % 5 === 0 ? "#B9C2CF" : STEEL).multiplyScalar(0.62 + (i % 7) * 0.05);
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
      loom.current.scale.setScalar(0.94);
    } else {
      // hero/finale: loom owns the bottom ~40% stage; stations: close
      // crop of cloth+shuttle above the sheet, readable at 375px
      const baseY = THREE.MathUtils.lerp(-3.12, -2.8, finale);
      loom.current.position.y = THREE.MathUtils.lerp(baseY, 2.5, atStation);
      const baseScale = THREE.MathUtils.lerp(0.80, 0.88, finale);
      loom.current.scale.setScalar(THREE.MathUtils.lerp(baseScale, 0.98, atStation));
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
      loom.current.position.x = THREE.MathUtils.lerp(LOOM_X[i], LOOM_X[i + 1], f);
      loom.current.rotation.y = THREE.MathUtils.lerp(LOOM_ROT[i], LOOM_ROT[i + 1], f);
      tmpTgt.x = loom.current.position.x * 0.52;
    }
    if (!wide) {
      loom.current.rotation.y = -0.04;
      tmpPos.x *= 0.35;
      tmpPos.z += THREE.MathUtils.lerp(2.7, 1.7, atStation);
      tmpTgt.x = 0;
      tmpTgt.y -= THREE.MathUtils.lerp(0.35, 0.85, atStation);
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
    cardG.current.position.y = 4.12 + ex * 0.9;
    cardG.current.rotation.z = allowed ? Math.sin(time.current * 0.5) * 0.012 : 0;

    // cloth: diagonal out of the machine; finale cuts it free to face you
    clothG.current.position.set(
      0,
      THREE.MathUtils.lerp(-0.55, 0.15, finale) - ex * 0.25,
      THREE.MathUtils.lerp(1.37, 2.05, finale) + ex * 1.1,
    );
    clothG.current.rotation.x = THREE.MathUtils.lerp(-0.52, -0.07, finale);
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
    shuttle.current.position.set(
      sx,
      1.66 + (allowed ? Math.sin(time.current * 2.1) * 0.015 : 0),
      0.48 + ex * 1.5,
    );
    shuttle.current.rotation.z = Math.cos(p * Math.PI) * 0.07;
    shuttle.current.rotation.y = -Math.cos(p * Math.PI) * 0.18 + j.pointerX * 0.05;
    shuttle.current.visible = finale < 0.85;

    // the one blue thread feeds the shuttle from the pattern card above
    blueThread.current.rotation.z = -j.pointerX * 0.02 + sx * -0.06;
    blueThread.current.position.x = sx + j.pointerX * 0.08;
    blueThread.current.visible = finale < 0.85;
    if (labelGlow.current) {
      (labelGlow.current.material as THREE.SpriteMaterial).opacity = finale * 0.55;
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

  const warpCount = mobile ? 36 : 42;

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
      <directionalLight position={[7, 3, -6]} intensity={1.7} color={THREAD} />
      <directionalLight position={[0, 6, -8]} intensity={1.1} color="#DCE9F8" />
      <directionalLight position={[-7, 2, -5]} intensity={0.7} color="#CFE0F5" />
      <pointLight position={[2.0, 1.6, 3.2]} intensity={7} distance={9} color={THREAD} />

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
            <meshStandardMaterial color="#3D5A86" roughness={0.15} metalness={0.3} transparent opacity={0.32} />
          </mesh>
          {/* steel rim edge: frame silhouette leaves the background */}
          <mesh position={[-2.42, 0.3, 0.2]}>
            <boxGeometry args={[0.035, 6.9, 0.035]} />
            <meshStandardMaterial color={SILVER} roughness={0.3} metalness={0.9} />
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
            <meshStandardMaterial color="#3D5A86" roughness={0.15} metalness={0.3} transparent opacity={0.32} />
          </mesh>
          <mesh position={[2.42, 0.3, 0.2]}>
            <boxGeometry args={[0.035, 6.9, 0.035]} />
            <meshStandardMaterial color={SILVER} roughness={0.3} metalness={0.9} />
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
            <boxGeometry args={[0.017, 4.3, 0.017]} />
            <meshStandardMaterial roughness={0.55} metalness={0.35} />
          </instancedMesh>
        </group>

        {/* the one blue thread + its rationed glow */}
        <group ref={blueThread} position={[0, 0, 0]}>
          <mesh position={[0, 2.78, 0.34]}>
            <cylinderGeometry args={[0.02, 0.02, 2.25, 10]} />
            <meshBasicMaterial color={THREAD} />
          </mesh>
          <sprite position={[0, 2.78, 0.34]} scale={[0.7, 2.3, 1]}>
            <spriteMaterial
              map={glow}
              transparent
              opacity={0.16}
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
        <group ref={shuttle} position={[0, 1.66, 0.48]} scale={1.62}>
          <mesh rotation-z={Math.PI / 2} scale={[1, 1, 0.52]} castShadow>
            <capsuleGeometry args={[0.14, 0.95, 6, 16]} />
            <meshStandardMaterial color="#2A3C57" roughness={0.30} metalness={0.85} />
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
            <cylinderGeometry args={[0.062, 0.062, 0.5, 14]} />
            <meshStandardMaterial color={THREAD} roughness={0.55} metalness={0.1} />
          </mesh>
        </group>

        {/* giant pattern card carrying the mark */}
        <group ref={cardG} position={[0.15, 4.12, 0.15]} scale={0.78}>
          {[-0.95, 0.95].map((x) => (
            <mesh key={`strut-${x}`} position={[x, -0.86, -0.04]}>
              <cylinderGeometry args={[0.035, 0.035, 0.78, 8]} />
              <FrameMat tier={tier} />
            </mesh>
          ))}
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
        <group position={[3.02, 0.85, 0.3]} rotation-y={-0.2} scale={0.9}>
          {/* bracket arm + chain: cards hang from the frame, never float */}
          <mesh position={[-0.62, 2.28, 0]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.045, 0.045, 1.5, 10]} />
            <FrameMat tier={tier} />
          </mesh>
          <mesh position={[-0.56, 0.75, 0.1]}>
            <cylinderGeometry args={[0.04, 0.04, 3.3, 8]} />
            <FrameMat tier={tier} />
          </mesh>
          {[0.7, -0.7].map((y) => (
            <mesh key={`hinge-${y}`} position={[-0.58, y, 0]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.035, 0.035, 0.28, 8]} />
              <meshStandardMaterial color={SILVER} roughness={0.35} metalness={0.9} />
            </mesh>
          ))}
          {[1.4, 0, -1.4].map((y, ci) => (
            <group key={ci} position={[0, y, 0]}>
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
