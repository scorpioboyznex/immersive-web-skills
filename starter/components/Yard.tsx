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
 * The dawn test yard (DESIGN.md, rebuild 25 Dec 2026).
 * One fixed canvas: a three-storey matte powder-coat scorpion tail over wet
 * concrete in blue-grey fog. Scroll drives the camera along the nine
 * segments (one station per skill); the finale darkens the yard to ink and
 * the sting plants. Blue glow is event-light only: active seam, sting tip,
 * wet-ground streak — well under the 10% ration.
 */

const FOG = new THREE.Color("#d9e1ec");
const PAPER = new THREE.Color("#eff3f8");
const INK = new THREE.Color("#0b1220");
const LAMP = new THREE.Color("#1e6bff");
const STEEL = new THREE.Color("#46566e");

const GROUNDS = [
  { bg: FOG, hemi: 1.15, sun: 2.3, sunColor: new THREE.Color("#fff1de") },
  { bg: PAPER, hemi: 1.25, sun: 1.7, sunColor: new THREE.Color("#ffffff") },
  { bg: INK, hemi: 0.32, sun: 0.7, sunColor: new THREE.Color("#bcd3ff") },
] as const;

interface Segment {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  normal: THREE.Vector3;
  tangent: THREE.Vector3;
  r: number;
  len: number;
  geo: THREE.LatheGeometry;
}

function useTailGeometry() {
  return useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-7.7, -0.5, 0),
      new THREE.Vector3(-7.35, 1.55, 0),
      new THREE.Vector3(-6.15, 3.9, 0),
      new THREE.Vector3(-4.1, 5.9, 0),
      new THREE.Vector3(-0.9, 7.0, 0),
      new THREE.Vector3(1.6, 7.12, 0),
      new THREE.Vector3(3.8, 6.2, 0),
      new THREE.Vector3(5.3, 4.6, 0),
      new THREE.Vector3(6.08, 2.72, 0),
      new THREE.Vector3(6.36, 1.52, 0),
    ]);
    const length = curve.getLength();
    // Machined profile: firm shoulder, drawn neck — turned, not extruded.
    const profile: [number, number][] = [
      [0.6, -0.5], [0.94, -0.42], [1, -0.14], [0.95, 0.16],
      [0.8, 0.38], [0.52, 0.5], [0.28, 0.54],
    ];
    const basis = (tangent: THREE.Vector3) => {
      // Curve is planar (XY): normal points out of the arc, binormal -Z.
      const n = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
      const b = new THREE.Vector3(0, 0, -1);
      const m = new THREE.Matrix4().makeBasis(n, tangent, b);
      return { n, quat: new THREE.Quaternion().setFromRotationMatrix(m) };
    };
    const segments: Segment[] = Array.from({ length: 9 }, (_, i) => {
      const t = (i + 0.5) / 9;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const { n, quat } = basis(tangent);
      const r = 1.04 * Math.pow(0.3, i / 8);
      const len = (length / 9) * 0.94;
      const pts = profile.map(
        ([rf, hf]) => new THREE.Vector2(Math.max(0.01, rf * r), hf * len),
      );
      return {
        pos, quat, normal: n, tangent, r, len,
        geo: new THREE.LatheGeometry(pts, 36),
      };
    });
    const tipPos = curve.getPointAt(1);
    const tipTan = curve.getTangentAt(1).normalize();
    const { quat: tipQuat } = basis(tipTan);
    return { segments, tipPos, tipQuat };
  }, []);
}

/** Segment materials for all five tiers, built once, swapped by reference. */
function useTierMaterials() {
  return useMemo(() => {
    const shade = (i: number, a: string, b: string) =>
      new THREE.Color(a).lerp(new THREE.Color(b), i / 8);
    const sets: THREE.Material[][] = [
      // T0 blueprint wireframe on fog — thin, anti-moiré opacity.
      Array.from({ length: 9 }, () =>
        new THREE.MeshBasicMaterial({
          wireframe: true, color: STEEL, transparent: true, opacity: 0.5,
        })),
      // T1 flat matte.
      Array.from({ length: 9 }, (_, i) =>
        new THREE.MeshStandardMaterial({
          color: shade(i, "#55677f", "#7689a3"), roughness: 0.92, metalness: 0.02,
        })),
      // T2 powder-coat steel (default): matte, cast, not chrome.
      Array.from({ length: 9 }, (_, i) =>
        new THREE.MeshPhysicalMaterial({
          color: shade(i, "#5d6f88", "#93a7bf"),
          roughness: 0.72, metalness: 0.18,
          clearcoat: 0.14, clearcoatRoughness: 0.6, envMapIntensity: 1.05,
        })),
      // T3 frosted glass.
      Array.from({ length: 9 }, () =>
        new THREE.MeshPhysicalMaterial({
          color: "#c9d8ec", transparent: true, opacity: 0.4,
          roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12,
          envMapIntensity: 1.6, iridescence: 0.35, iridescenceIOR: 1.3,
          depthWrite: false,
        })),
      // T4 obsidian with blue seams (finale material).
      Array.from({ length: 9 }, () =>
        new THREE.MeshPhysicalMaterial({
          color: "#0b1220", roughness: 0.5, metalness: 0.2,
          clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.4,
          emissive: "#0d2c63", emissiveIntensity: 0.32,
        })),
    ];
    return sets;
  }, []);
}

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
    // Authored contour lines sweeping the segment — a shader with a job:
    // it draws the silhouette the taste audit measures.
    float bands = smoothstep(0.46, 0.5, abs(fract(vWorld.y * 2.6 - uTime * 0.14) - 0.5));
    vec3 base = vec3(0.16, 0.22, 0.33);
    vec3 lamp = vec3(0.12, 0.42, 1.0);
    vec3 col = base + lamp * (fresnel * 0.9 + (1.0 - bands) * 0.55);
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
  const { segments, tipPos, tipQuat } = useTailGeometry();
  const tierMats = useTierMaterials();
  const width = useThree((s) => s.size.width);
  const mobile = width < 640;

  const tail = useRef<THREE.Group>(null!);
  const segGroups = useRef<(THREE.Group | null)[]>([]);
  const segMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const seamMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const markerMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const finMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const telsonMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const tipMat = useRef<THREE.MeshStandardMaterial>(null!);
  const streakMat = useRef<THREE.MeshBasicMaterial>(null!);
  const groundMat = useRef<THREE.MeshStandardMaterial>(null!);
  const sun = useRef<THREE.DirectionalLight>(null!);
  const hemi = useRef<THREE.HemisphereLight>(null!);
  const stingLight = useRef<THREE.PointLight>(null!);
  const explode = useRef(0);
  const camPos = useRef(new THREE.Vector3(2.0, 3.35, 15.8));
  const camLook = useRef(new THREE.Vector3(1.35, 3.1, 0));
  const fpsCount = useRef({ frames: 0, since: 0 });

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SHADER_VERT,
        fragmentShader: SHADER_FRAG,
        uniforms: { uTime: { value: 0 } },
      }),
    [],
  );

  const seamGeo = useMemo(
    () =>
      segments.map(
        (s) =>
          new THREE.TorusGeometry(
            s.r * 1.005, Math.max(0.02, s.r * 0.05), 10, 40,
          ),
      ),
    [segments],
  );

  /** Camera keyframes: 0 hero, 1–9 stations, 10 finale. */
  const keys = useMemo(() => {
    const hero = mobile
      ? { pos: new THREE.Vector3(0.4, 4.1, 29.5), look: new THREE.Vector3(0.2, 3.55, 0) }
      : { pos: new THREE.Vector3(2.0, 3.35, 15.8), look: new THREE.Vector3(1.35, 3.1, 0) };
    const stations = segments.map((s, i) => {
      if (mobile) {
        return {
          pos: new THREE.Vector3(s.pos.x * 0.55, s.pos.y + 0.4, 11.5),
          look: new THREE.Vector3(s.pos.x * 0.8, s.pos.y - 1.15, 0),
        };
      }
      const panelLeft = i % 2 === 0;
      const side = panelLeft ? -1 : 1;
      const dist = 9.8 - i * 0.38;
      return {
        pos: new THREE.Vector3(s.pos.x + side * 2.3, s.pos.y + 1.05, dist),
        look: new THREE.Vector3(s.pos.x + side * 1.25, s.pos.y + 0.05, 0),
      };
    });
    const finale = mobile
      ? { pos: new THREE.Vector3(1.2, 2.1, 13.5), look: new THREE.Vector3(4.9, 1.5, 0) }
      : { pos: new THREE.Vector3(2.4, 1.7, 10.4), look: new THREE.Vector3(5.7, 1.45, 0) };
    return [hero, ...stations, finale];
  }, [segments, mobile]);

  useFrame((state, dt) => {
    const j = journey.current;
    const step = Math.min(dt, 1 / 30);
    const t = state.clock.elapsedTime;

    // Measured FPS for station 05 — real, not printed.
    const fc = fpsCount.current;
    fc.frames += 1;
    fc.since += dt;
    if (fc.since >= 0.5) {
      j.fps = Math.round(fc.frames / fc.since);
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
      targetPos.x += state.pointer.x * 0.28;
      targetPos.y += state.pointer.y * 0.16;
    }
    const lambda = frozen ? 60 : 3.4;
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
    const bg = ground.bg.clone().lerp(INK, finale);
    const scene = state.scene;
    if (scene.background instanceof THREE.Color) scene.background.copy(bg);
    if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(bg);
    hemi.current.intensity = THREE.MathUtils.lerp(ground.hemi, 0.3, finale);
    sun.current.intensity = THREE.MathUtils.lerp(ground.sun, 0.65, finale);
    sun.current.color.copy(ground.sunColor).lerp(new THREE.Color("#bcd3ff"), finale);
    stingLight.current.intensity = 2 + finale * 13;
    tipMat.current.emissiveIntensity = 0.55 + finale * 2.6 + (frozen ? 0 : Math.sin(t * 1.6) * 0.12);
    streakMat.current.opacity = 0.1 + finale * 0.3;
    groundMat.current.color
      .set("#b6c3d6")
      .lerp(new THREE.Color("#141e2e"), Math.max(finale, j.ground === 2 ? 0.85 : 0));
    tail.current.position.y = -0.52 * finale + (frozen ? 0 : Math.sin(t * 0.5) * 0.02);
    tail.current.rotation.z = -0.028 * finale;

    // Segment split + active emphasis.
    explode.current = THREE.MathUtils.damp(explode.current, j.explodeTarget, 7, step);
    shaderMat.uniforms.uTime.value = frozen ? 0 : t;
    segments.forEach((seg, i) => {
      const g = segGroups.current[i];
      if (g) {
        g.position
          .copy(seg.pos)
          .addScaledVector(seg.tangent, explode.current * (i - 4) * 0.17)
          .addScaledVector(seg.normal, explode.current * 0.32);
        const target = i === j.active && p > 0.55 && p < 9.6 ? 1.045 : 1;
        const s = THREE.MathUtils.damp(g.scale.x, target, 8, step);
        g.scale.setScalar(s);
      }
      const mesh = segMeshes.current[i];
      if (mesh) {
        const want =
          j.shader && i === j.active && p > 0.55 && p < 9.6
            ? shaderMat
            : tierMats[j.tier][i];
        if (mesh.material !== want) mesh.material = want;
      }
      const fin = finMeshes.current[i];
      if (fin && fin.material !== tierMats[j.tier][i]) fin.material = tierMats[j.tier][i];
      const seam = seamMats.current[i];
      if (seam) {
        const on = (i === j.active && p > 0.55) || i === j.hover || j.tier === 4;
        const target = on ? (j.tier === 4 && i !== j.active ? 1.1 : 1.9) : 0;
        seam.emissiveIntensity = THREE.MathUtils.damp(
          seam.emissiveIntensity, target, 10, step,
        );
      }
      const marker = markerMats.current[i];
      if (marker) {
        marker.color.copy(i === j.active && p > 0.55 ? LAMP : STEEL);
        marker.opacity = i === j.active && p > 0.55 ? 0.95 : 0.45;
      }
    });
    telsonMeshes.current.forEach((m) => {
      if (m && m.material !== tierMats[j.tier][8]) m.material = tierMats[j.tier][8];
    });
  });

  return (
    <>
      <color attach="background" args={["#d9e1ec"]} />
      <fog attach="fog" args={["#d9e1ec", 17, 36]} />
      <hemisphereLight ref={hemi} args={["#eef3fb", "#93a3b8", 1.15]} />
      <directionalLight
        ref={sun}
        position={[-7, 11, 7]}
        intensity={2.3}
        color="#fff1de"
        castShadow
        shadow-mapSize={[mobile || qa ? 1024 : 2048, mobile || qa ? 1024 : 2048]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-4}
        shadow-camera-far={32}
        shadow-bias={-0.0004}
      />
      <pointLight ref={stingLight} position={[6.5, 0.7, 1.6]} intensity={2} color="#1e6bff" />
      <Environment resolution={qa ? 128 : 256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer form="rect" intensity={3.2} position={[0, 5, -9]} scale={[12, 10, 1]} color="#eef3fa" />
          <Lightformer form="rect" intensity={1.1} position={[0, 2, 9]} scale={[13, 6, 1]} color="#d7e2f0" />
          <Lightformer form="rect" intensity={0.9} position={[-6, 1, -1]} scale={[1.2, 8, 1]} color="#1e6bff" />
          <Lightformer form="rect" intensity={1.4} position={[6, 0, 0]} scale={[1, 7, 1]} color="#ffffff" />
        </group>
      </Environment>

      <group ref={tail}>
        {segments.map((seg, i) => (
          <group
            key={i}
            ref={(el) => { segGroups.current[i] = el; }}
            position={seg.pos}
            quaternion={seg.quat}
          >
            <mesh
              ref={(el) => { segMeshes.current[i] = el; }}
              geometry={seg.geo}
              scale={[1, 1, 0.86]}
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
            {/* Dorsal ridge fin — the silhouette's teeth. */}
            <mesh
              position={[seg.r * 0.95, seg.len * 0.02, 0]}
              rotation={[0, 0, -Math.PI / 2]}
              scale={[1, 1, 0.3]}
              castShadow
              material={tierMats[2][i]}
              ref={(el) => { finMeshes.current[i] = el; }}
            >
              <coneGeometry args={[seg.r * 0.52, seg.r * 1.8, 20]} />
            </mesh>
            {/* Dark seam at the segment base; lamp light when active. */}
            <mesh
              geometry={seamGeo[i]}
              position={[0, -seg.len * 0.08, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[1, 0.86, 1]}
            >
              <meshStandardMaterial
                ref={(el) => { seamMats.current[i] = el; }}
                color="#141e2e"
                roughness={0.45}
                metalness={0.5}
                emissive="#1e6bff"
                emissiveIntensity={0}
              />
            </mesh>
          </group>
        ))}

        {/* Telson: oversized bulb + flattened blade at the ground. */}
        <group position={tipPos} quaternion={tipQuat}>
          <mesh scale={[1, 1.3, 0.82]} castShadow material={tierMats[2][8]}
            ref={(el) => { telsonMeshes.current[0] = el; }}>
            <sphereGeometry args={[0.4, 36, 28]} />
          </mesh>
          <mesh position={[0, 0.82, 0]} scale={[1, 1, 0.34]} castShadow
            material={tierMats[2][8]}
            ref={(el) => { telsonMeshes.current[1] = el; }}>
            <coneGeometry args={[0.3, 1.55, 28]} />
          </mesh>
          <mesh position={[0, 1.58, 0]}>
            <sphereGeometry args={[0.075, 20, 16]} />
            <meshStandardMaterial
              ref={tipMat}
              color="#1e6bff"
              emissive="#1e6bff"
              emissiveIntensity={0.55}
              roughness={0.3}
            />
          </mesh>
        </group>

        {/* Base collar planted in the concrete. */}
        <mesh position={[-7.55, 0.22, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.02, 1.3, 0.5, 40]} />
          <meshStandardMaterial color="#39485e" roughness={0.7} metalness={0.3} />
        </mesh>
      </group>

      {/* Wet concrete yard. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[36, 64]} />
        <meshStandardMaterial ref={groundMat} color="#b6c3d6" roughness={0.5} metalness={0.08} envMapIntensity={0.6} />
      </mesh>
      {/* Painted yard ring + station line. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[8.55, 8.72, 96]} />
        <meshBasicMaterial color="#eff3f8" transparent opacity={0.55} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 2.7]}>
        <planeGeometry args={[16.5, 0.13]} />
        <meshBasicMaterial color="#eff3f8" transparent opacity={0.4} />
      </mesh>
      {segments.map((seg, i) => (
        <mesh
          key={`marker-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[seg.pos.x, 0.02, 2.7]}
        >
          <circleGeometry args={[0.17, 28]} />
          <meshBasicMaterial
            ref={(el) => { markerMats.current[i] = el; }}
            color="#46566e"
            transparent
            opacity={0.45}
          />
        </mesh>
      ))}
      {/* Wet-ground streak under the sting — fake reflection, tier-cheap. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6.45, 0.018, 2.5]}>
        <planeGeometry args={[0.55, 5.2]} />
        <meshBasicMaterial
          ref={streakMat}
          color="#1e6bff"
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
      camera={{ position: [2.0, 3.35, 15.8], fov: mobile ? 44 : 37, near: 0.1, far: 80 }}
      dpr={[1, qa ? 1 : mobile ? 1.5 : 1.75]}
      shadows
      gl={{ antialias: !qa, powerPreference: "high-performance" }}
      frameloop={frozen ? "demand" : "always"}
      onCreated={(state) => {
        invalidateRef.current = state.invalidate;
        journey.current.invalidate = state.invalidate;
        state.invalidate();
      }}
      aria-hidden
    >
      <YardScene journey={journey} frozen={frozen} qa={qa} />
    </Canvas>
  );
}
