"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

const LAMP = "#2e7cf6";

/**
 * One cast-metal knot under one blue lamp. The environment is built from
 * Lightformers in-scene — no external HDR is fetched, so the starter works
 * offline and never blocks first paint on a CDN.
 */
function Knot({ animate }: { animate: boolean }) {
  const parallax = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const outer = parallax.current;
    const inner = spin.current;
    if (!outer || !inner) return;

    if (animate) {
      inner.rotation.y += delta * 0.14;
      inner.rotation.x = Math.sin(state.clock.elapsedTime * 0.22) * 0.16;
      inner.position.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.07;
    }
    // Pointer parallax answers even at rest pose; it eases, never snaps.
    const targetX = animate ? -state.pointer.y * 0.16 : 0.08;
    const targetY = animate ? state.pointer.x * 0.22 : -0.35;
    outer.rotation.x = THREE.MathUtils.damp(outer.rotation.x, targetX, 3.2, delta);
    outer.rotation.y = THREE.MathUtils.damp(outer.rotation.y, targetY, 3.2, delta);
  });

  return (
    <group ref={parallax}>
      <group ref={spin} rotation={[0.08, -0.35, 0]}>
        {/* The cast knot: brushed dark steel, clearcoat skin. */}
        <mesh>
          <torusKnotGeometry args={[1.12, 0.335, 200, 32]} />
          <meshPhysicalMaterial
            color="#263b57"
            metalness={0.92}
            roughness={0.38}
            clearcoat={0.65}
            clearcoatRoughness={0.32}
            iridescence={0.18}
            iridescenceIOR={1.32}
            envMapIntensity={1.35}
          />
        </mesh>
        {/* Blueprint ghost: the same form as a wireframe drawing, lamp-blue,
            faint enough to read as annotation, not decoration. */}
        <mesh scale={1.035}>
          <torusKnotGeometry args={[1.12, 0.335, 64, 10]} />
          <meshBasicMaterial
            color={LAMP}
            wireframe
            transparent
            opacity={0.05}
          />
        </mesh>
      </group>

      {/* Dimension ring with a single lamp marker. */}
      <group rotation={[Math.PI / 2.35, 0, -0.18]}>
        <mesh>
          <torusGeometry args={[2.02, 0.0045, 8, 160]} />
          <meshBasicMaterial color="#5d718c" transparent opacity={0.55} />
        </mesh>
        <mesh position={[2.02, 0, 0]}>
          <sphereGeometry args={[0.035, 16, 16]} />
          <meshBasicMaterial color={LAMP} />
        </mesh>
      </group>
    </group>
  );
}

export default function Scene({
  animate,
  running,
}: {
  animate: boolean;
  running: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={running ? "always" : "never"}
      camera={{ position: [0, 0.1, 8.4], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.18} />
      <directionalLight position={[4, 6, 4]} intensity={1.1} color="#dfe9f5" />
      {/* The one blue lamp. Everything else is neutral. */}
      <pointLight position={[-4.2, 1.6, 2.6]} intensity={20} color={LAMP} />
      <Knot animate={animate} />
      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={3.2}
          position={[0, 5, 2]}
          rotation-x={Math.PI / 2}
          scale={[7, 2.2, 1]}
          color="#eef3fa"
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[-5, 1, 1]}
          rotation-y={Math.PI / 2}
          scale={[4.5, 0.7, 1]}
          color={LAMP}
        />
        <Lightformer
          form="rect"
          intensity={0.7}
          position={[5, -2, 1]}
          rotation-y={-Math.PI / 2}
          scale={[5, 1.4, 1]}
          color="#93a7c2"
        />
      </Environment>
    </Canvas>
  );
}
