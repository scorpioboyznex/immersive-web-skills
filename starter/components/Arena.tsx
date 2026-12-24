"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";

export type Tier = 0 | 1 | 2 | 3 | 4;

export interface DragState {
  dragging: boolean;
  explodeTarget: number;
  rotY: number;
  velY: number;
  invalidate: (() => void) | null;
}
export const newDragState = (): DragState => ({
  dragging: false, explodeTarget: 0, rotY: 0, velY: 0, invalidate: null,
});

const LAMP = "#2e7cf6";
const STEEL = "#8b98ab";

/**
 * The sting, round 2 (AUDIT1 fix #3): nine lathe-turned vertebrae, each a
 * tapered teardrop profile with a machined collar seam, shrinking
 * exponentially toward a flattened blade. No floating shards, no hex
 * blocks, no chunky pedestal: a thin plinth disc and a tapered stem.
 * The selected skill's segment is marked by its collar lighting up.
 */
function useStingGeometry() {
  return useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.72, -1.62, 0),
      new THREE.Vector3(1.86, -0.62, 0),
      new THREE.Vector3(1.66, 0.42, 0),
      new THREE.Vector3(1.1, 1.34, 0),
      new THREE.Vector3(0.28, 1.94, 0),
      new THREE.Vector3(-0.66, 2.04, 0),
      new THREE.Vector3(-1.42, 1.66, 0),
      new THREE.Vector3(-1.84, 0.98, 0),
    ]);
    const length = curve.getLength();
    const up = new THREE.Vector3(0, 1, 0);
    // Lathe profile: (radius factor, height factor) — swells low, draws
    // to a fine neck, so segments read turned, not extruded.
    const profile: [number, number][] = [
      [0.3, -0.52], [0.78, -0.46], [0.97, -0.3], [1, -0.05],
      [0.95, 0.2], [0.78, 0.4], [0.45, 0.5], [0.12, 0.54],
    ];
    const segments = Array.from({ length: 9 }, (_, i) => {
      const t = (i + 0.5) / 9;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, tangent);
      const r = 0.305 * Math.pow(0.42, i / 8);
      const len = (length / 9) * 1.14;
      const pts = profile.map(([rf, hf]) => new THREE.Vector2(Math.max(0.004, rf * r), hf * len));
      const geo = new THREE.LatheGeometry(pts, 30);
      const out = pos.clone().sub(new THREE.Vector3(0.05, 0.2, 0)).normalize();
      return { pos, quat, r, len, geo, out, tangent };
    });
    const tipPos = curve.getPointAt(1);
    const tipTan = curve.getTangentAt(1).normalize();
    const tipQuat = new THREE.Quaternion().setFromUnitVectors(up, tipTan);
    return { segments, tipPos, tipTan, tipQuat };
  }, []);
}

function SegmentMaterial({ tier, tip = false }: { tier: Tier; tip?: boolean }) {
  switch (tier) {
    case 0: return <meshBasicMaterial wireframe color={tip ? LAMP : "#c3d2e6"} />;
    case 1: return (
      <meshStandardMaterial color={tip ? LAMP : "#46536a"} roughness={0.85} metalness={0.05} />);
    case 3: return (
      // Glass, visibly not chrome: see-through pale body, hard clearcoat
      // rim, iridescent skin. Deliberately NOT MeshTransmissionMaterial:
      // its FBO pass costs seconds per frame on software renderers and
      // starved the tier switch itself (AUDIT2 T0 never rendered).
      <meshPhysicalMaterial
        color={tip ? "#bcd7ff" : "#a9c6ee"} transparent opacity={0.34}
        roughness={0.06} metalness={0} clearcoat={1} clearcoatRoughness={0.08}
        envMapIntensity={2.4} iridescence={0.65} iridescenceIOR={1.3}
        emissive="#123a7a" emissiveIntensity={tip ? 0.55 : 0.22} depthWrite={false} />);
    case 4: return (
      // Molten obsidian, not blue plastic: near-black body, iridescent
      // skin, heat only in the seams and the blade (glow well under 10%).
      <meshPhysicalMaterial color="#05080f" roughness={0.58} metalness={0.15}
        clearcoat={0.35} clearcoatRoughness={0.4} envMapIntensity={0.25}
        iridescence={0.3} iridescenceIOR={1.3}
        emissive="#0d2c63" emissiveIntensity={tip ? 0.9 : 0.3} />);
    default: return (
      <meshPhysicalMaterial
        color={tip ? "#cfe2ff" : "#7d8ea9"} roughness={tip ? 0.1 : 0.24}
        metalness={0.95} clearcoat={0.5} clearcoatRoughness={0.3}
        envMapIntensity={1.35} />);
  }
}

function CollarMaterial({ tier, on }: { tier: Tier; on: boolean }) {
  if (tier === 0) return <meshBasicMaterial wireframe color={on ? LAMP : "#5a6d8f"} />;
  const lit = on || tier === 4;
  return (
    <meshStandardMaterial
      color={lit ? "#1d4ed8" : "#2a3648"} roughness={0.35} metalness={0.8}
      emissive={LAMP} emissiveIntensity={tier === 4 ? 1.7 : tier === 3 ? 0.95 : on ? 0.75 : 0} />);
}

function Sting({ tier, active, frozen, drag }: {
  tier: Tier; active: number; frozen: boolean; drag: MutableRefObject<DragState>;
}) {
  const group = useRef<THREE.Group>(null!);
  const segRefs = useRef<(THREE.Group | null)[]>([]);
  const explode = useRef(0);
  const { segments, tipPos, tipTan, tipQuat } = useStingGeometry();
  const width = useThree((s) => s.size.width);
  const mobile = width < 640;

  useFrame((state, dt) => {
    const d = drag.current;
    const step = Math.min(dt, 1 / 30);
    explode.current = THREE.MathUtils.damp(explode.current, d.explodeTarget, 7, step);
    if (!d.dragging) {
      d.rotY += d.velY * step;
      d.velY = THREE.MathUtils.damp(d.velY, 0, 2.2, step);
    }
    const t = state.clock.elapsedTime;
    const idleYaw = frozen ? 0.3 : Math.sin(t * 0.2) * 0.15;
    const parX = frozen ? 0 : state.pointer.x * 0.2;
    const parY = frozen ? 0 : -state.pointer.y * 0.09;
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y, idleYaw + parX + d.rotY, 6, step);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, parY, 6, step);
    group.current.position.y = (mobile ? 1.48 : 0.02) + (frozen ? 0 : Math.sin(t * 0.65) * 0.045);

    segRefs.current.forEach((child, i) => {
      const seg = segments[i];
      if (!child || !seg) return;
      child.position.copy(seg.pos)
        .addScaledVector(seg.out, explode.current * 0.8)
        .addScaledVector(seg.tangent, explode.current * (i - 4) * 0.085);
      const target = i === active ? 1.07 : 1;
      const s = THREE.MathUtils.damp(child.scale.x, target, 8, step);
      child.scale.setScalar(s);
    });
  });

  return (
    <>
      <group ref={group} scale={mobile ? 0.5 : 0.92} position={[mobile ? -0.05 : 1.58, mobile ? 1.48 : 0.02, 0]}>
        {segments.map((seg, i) => (
          <group
            key={i}
            ref={(el) => { segRefs.current[i] = el; }}
            position={seg.pos}
            quaternion={seg.quat}
          >
            <mesh key={`seg-${tier}`} geometry={seg.geo}>
              <SegmentMaterial tier={tier} />
            </mesh>
            {/* Machined collar seam at the swell of each vertebra. */}
            <mesh key={`col-${tier}`} position={[0, -seg.len * 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[seg.r * 0.97, Math.max(0.008, seg.r * 0.045), 10, 36]} />
              <CollarMaterial tier={tier} on={i === active} />
            </mesh>
          </group>
        ))}
        {/* The blade: flattened, long, fine. */}
        <mesh key={`blade-${tier}`} position={tipPos} quaternion={tipQuat} scale={[1, 1, 0.3]}>
          <coneGeometry args={[0.135, 1.18, 30]} />
          <SegmentMaterial tier={tier} tip />
        </mesh>
        {/* Tapered stem into a thin plinth disc. */}
        <mesh position={[1.74, -1.92, 0]}>
          <cylinderGeometry args={[0.12, 0.3, 0.52, 36]} />
          {tier === 0 ? <meshBasicMaterial wireframe color="#5a6d8f" /> : <meshStandardMaterial color="#1a2434" roughness={0.38} metalness={0.85} />}
        </mesh>
        <mesh position={[1.74, -2.2, 0]}>
          <cylinderGeometry args={[0.88, 0.99, 0.09, 56]} />
          {tier === 0 ? <meshBasicMaterial wireframe color="#5a6d8f" /> : <meshStandardMaterial color="#111927" roughness={0.3} metalness={0.9} />}
        </mesh>
        <mesh position={[1.74, -2.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.7, 0.011, 8, 72]} />
          <meshStandardMaterial color="#1d4ed8" emissive={LAMP} emissiveIntensity={0.35} roughness={0.4} metalness={0.6} />
        </mesh>
      </group>

      <mesh visible={tier !== 0} rotation={[-Math.PI / 2, 0, 0]} position={[mobile ? 0 : 1.58, -2.26, 0]}>
        <circleGeometry args={[mobile ? 3.2 : 4.4, 64]} />
        {tier === 0 ? <meshBasicMaterial color="#0a0e14" /> : <MeshReflectorMaterial
          blur={[240, 60]} resolution={mobile ? 512 : 1024} mixBlur={0.94}
          mixStrength={8} roughness={0.94} depthScale={1}
          minDepthThreshold={0.4} maxDepthThreshold={1.3}
          color="#0c1320" metalness={0.5} mirror={0.45}
        />}
      </mesh>
      {/* Ruled measurement rings on the table, replacing the grid. */}
      {[1.7, 2.7].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[mobile ? 0 : 1.58, -2.24, 0]}>
          <ringGeometry args={[r - 0.012, r, 96]} />
          <meshBasicMaterial color="#33465f" transparent opacity={0.5} />
        </mesh>
      ))}
    </>
  );
}

export default function Arena({ tier, active, frozen, drag }: {
  tier: Tier; active: number; frozen: boolean; drag: MutableRefObject<DragState>;
}) {
  const invalidateRef = useRef<(() => void) | null>(null);
  useEffect(() => { invalidateRef.current?.(); }, [tier, active, frozen]);
  return (
    <Canvas
      camera={{ position: [0, 0.3, 8.8], fov: 40 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={frozen ? "demand" : "always"}
      onCreated={(state) => {
        invalidateRef.current = state.invalidate;
        drag.current.invalidate = state.invalidate;
        state.invalidate();
      }}
      aria-hidden
    >
      <fog attach="fog" args={["#0a0e14", 10, 19]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[4.5, 6.5, 4]} intensity={3} color="#f4f8ff" />
      <pointLight position={[-6.5, 3, -3.5]} intensity={26} color={LAMP} />
      <pointLight position={[6, -1, 3.5]} intensity={11} color="#7ea8e8" />
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer form="rect" intensity={5} position={[0, 5, -9]} scale={[10, 10, 1]} />
          <Lightformer form="rect" intensity={1.7} position={[0, 2, 9]} scale={[13, 6, 1]} color="#c9d9f2" />
          <Lightformer form="rect" intensity={2.6} position={[-6, 1, -1]} scale={[1.2, 8, 1]} color={LAMP} />
          <Lightformer form="rect" intensity={2.4} position={[6, 0, 0]} scale={[1, 7, 1]} color="#dbeafe" />
          <Lightformer form="rect" intensity={1.1} position={[0, -5, 2]} scale={[8, 2, 1]} color="#33415c" />
        </group>
      </Environment>
      <Sting tier={tier} active={active} frozen={frozen} drag={drag} />
    </Canvas>
  );
}
