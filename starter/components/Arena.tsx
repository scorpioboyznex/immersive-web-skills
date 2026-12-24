"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Grid, Lightformer, MeshReflectorMaterial, MeshTransmissionMaterial } from "@react-three/drei";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";

export type Tier = 0 | 1 | 2 | 3 | 4;

/** Shared drag state: page writes pointer physics here, the scene integrates
 *  it in useFrame. No React re-render per pointermove (apple-design: 1:1
 *  tracking, velocity carried into release, interruptible at any instant). */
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
 * The sting: nine machined hexagonal segments on a scorpion-tail arc,
 * tapering to a blade. Deliberately abstract sculpture — it never pretends
 * to be an animal. One segment per skill; drag splits the arc apart.
 */
function useStingGeometry() {
  return useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.95, -1.55, 0),
      new THREE.Vector3(2.05, -0.55, 0),
      new THREE.Vector3(1.8, 0.5, 0),
      new THREE.Vector3(1.18, 1.42, 0),
      new THREE.Vector3(0.28, 2.02, 0),
      new THREE.Vector3(-0.72, 2.12, 0),
      new THREE.Vector3(-1.52, 1.72, 0),
      new THREE.Vector3(-1.92, 1.02, 0),
    ]);
    const length = curve.getLength();
    const up = new THREE.Vector3(0, 1, 0);
    const segments = Array.from({ length: 9 }, (_, i) => {
      const t = (i + 0.5) / 9;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, tangent);
      const twist = new THREE.Quaternion().setFromAxisAngle(tangent, i * 0.21);
      const r = THREE.MathUtils.lerp(0.385, 0.15, i / 8);
      const out = pos.clone().sub(new THREE.Vector3(0.1, 0.25, 0)).normalize();
      return { pos, quat: twist.multiply(quat), r, len: (length / 9) * 0.94, out, tangent };
    });
    const tipPos = curve.getPointAt(1);
    const tipTan = curve.getTangentAt(1).normalize();
    const tipQuat = new THREE.Quaternion().setFromUnitVectors(up, tipTan);
    return { segments, tipPos, tipTan, tipQuat };
  }, []);
}

function SegmentMaterial({ tier, tip = false }: { tier: Tier; tip?: boolean }) {
  switch (tier) {
    case 0: return <meshBasicMaterial wireframe color={tip ? LAMP : STEEL} />;
    case 1: return <meshStandardMaterial color={tip ? LAMP : "#33415c"} roughness={0.6} metalness={0.15} flatShading />;
    case 3: return (
      <MeshTransmissionMaterial
        color={tip ? "#9ec5ff" : "#c7d6ee"} transmission={0.92} thickness={1.4}
        roughness={0.14} ior={1.45} samples={4} resolution={256}
        attenuationColor="#1d4ed8" attenuationDistance={1.6} flatShading
      />);
    case 4: return (
      <meshPhysicalMaterial color="#0b1e42" roughness={0.12} metalness={0.9} clearcoat={1}
        emissive={LAMP} emissiveIntensity={tip ? 1.5 : 0.55} flatShading />);
    default: return (
      <meshPhysicalMaterial
        color={tip ? "#cfe2ff" : "#6b7c99"} roughness={tip ? 0.08 : 0.27}
        metalness={0.92} clearcoat={0.7} clearcoatRoughness={0.25}
        envMapIntensity={1.55} flatShading />);
  }
}

function Sting({ tier, active, frozen, drag }: {
  tier: Tier; active: number; frozen: boolean; drag: MutableRefObject<DragState>;
}) {
  const group = useRef<THREE.Group>(null!);
  const ring = useRef<THREE.Group>(null!);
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
    const idleYaw = frozen ? 0.32 : Math.sin(t * 0.22) * 0.16;
    const parX = frozen ? 0 : state.pointer.x * 0.22;
    const parY = frozen ? 0 : -state.pointer.y * 0.1;
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y, idleYaw + parX + d.rotY, 6, step);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, parY, 6, step);
    group.current.position.y = (mobile ? 1.52 : 0.05) + (frozen ? 0 : Math.sin(t * 0.7) * 0.05);

    group.current.children.forEach((child, i) => {
      const seg = segments[i];
      if (seg) {
        child.position.copy(seg.pos)
          .addScaledVector(seg.out, explode.current * 0.85)
          .addScaledVector(seg.tangent, explode.current * (i - 4) * 0.09);
      } else if (i === segments.length) {
        child.position.copy(tipPos).addScaledVector(tipTan, explode.current * 1.15);
      }
    });

    ring.current.children.forEach((shard, i) => {
      const on = i === active;
      const target = on ? 1.9 : 1;
      const s = THREE.MathUtils.damp(shard.scale.x, target, 8, step);
      shard.scale.setScalar(s);
      shard.position.y = -1.86 + (on ? 0.16 : 0);
      if (!frozen) shard.rotation.y += step * (on ? 1.6 : 0.25);
    });
  });

  return (
    <>
      <group ref={group} scale={mobile ? 0.54 : 0.94} position={[mobile ? -0.12 : 1.62, mobile ? 1.52 : 0.05, 0]}>
        {segments.map((seg, i) => (
          <mesh key={i} position={seg.pos} quaternion={seg.quat}>
            <cylinderGeometry args={[seg.r * 0.8, seg.r, seg.len, 6, 1]} />
            <SegmentMaterial tier={tier} />
          </mesh>
        ))}
        <mesh position={tipPos} quaternion={tipQuat}>
          <coneGeometry args={[0.15, 0.95, 6]} />
          <SegmentMaterial tier={tier} tip />
        </mesh>
        <mesh position={[1.98, -1.78, 0]} rotation={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.54, 0.68, 0.4, 6]} />
          <SegmentMaterial tier={tier} />
        </mesh>
        <mesh position={[1.98, -2.02, 0]} rotation={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.82, 0.94, 0.14, 6]} />
          <meshStandardMaterial color="#141c2a" roughness={0.42} metalness={0.85} flatShading />
        </mesh>
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[mobile ? 0 : 1.62, -2.1, 0]}>
        <circleGeometry args={[mobile ? 3.4 : 4.6, 64]} />
        <MeshReflectorMaterial
          blur={[260, 70]} resolution={mobile ? 512 : 1024} mixBlur={0.92}
          mixStrength={15} roughness={0.92} depthScale={1.1}
          minDepthThreshold={0.4} maxDepthThreshold={1.35}
          color="#0d1524" metalness={0.55} mirror={0.55}
        />
      </mesh>
      <Grid
        position={[mobile ? 0 : 1.62, -2.08, 0]} args={[10, 10]}
        cellSize={0.55} cellThickness={0.85} cellColor="#27395e"
        sectionSize={2.75} sectionThickness={1} sectionColor="#3a5a94"
        fadeDistance={26} fadeStrength={2.6} infiniteGrid={false}
      />
      <group ref={ring} position={[mobile ? 0 : 1.62, 0, 0]}>
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2 + 0.5;
          const rad = mobile ? 2.05 : 2.95;
          return (
            <mesh key={i} position={[Math.cos(a) * rad, -1.86, Math.sin(a) * rad]}>
              <octahedronGeometry args={[0.145, 0]} />
              <meshStandardMaterial
                color={i === active ? LAMP : "#5a6d8f"} roughness={0.25} metalness={0.9}
                emissive={i === active ? LAMP : "#000000"} emissiveIntensity={i === active ? 0.9 : 0}
                flatShading />
            </mesh>
          );
        })}
      </group>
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
      camera={{ position: [0, 0.35, 8.8], fov: 40 }}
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
      <fog attach="fog" args={["#05070d", 10, 19]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4.5, 6.5, 4]} intensity={3.1} color="#f4f8ff" />
      <pointLight position={[-6.5, 3, -3.5]} intensity={46} color={LAMP} />
      <pointLight position={[6, -1, 3.5]} intensity={13} color="#7ea8e8" />
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer form="rect" intensity={5} position={[0, 5, -9]} scale={[10, 10, 1]} />
          <Lightformer form="rect" intensity={1.7} position={[0, 2, 9]} scale={[13, 6, 1]} color="#c9d9f2" />
          <Lightformer form="rect" intensity={3.2} position={[-6, 1, -1]} scale={[1.2, 8, 1]} color={LAMP} />
          <Lightformer form="rect" intensity={2.4} position={[6, 0, 0]} scale={[1, 7, 1]} color="#dbeafe" />
          <Lightformer form="rect" intensity={1.1} position={[0, -5, 2]} scale={[8, 2, 1]} color="#33415c" />
        </group>
      </Environment>
      <Sting tier={tier} active={active} frozen={frozen} drag={drag} />
    </Canvas>
  );
}
