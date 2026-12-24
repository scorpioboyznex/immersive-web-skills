"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, MeshTransmissionMaterial, Environment, Lightformer } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export type Tier = 0 | 1 | 2 | 3 | 4;
const COLORS = Array(9).fill("#38bdf8");

function Scorpion({ explode, tier, active }: { explode: number; tier: Tier; active: number }) {
  const group = useRef<THREE.Group>(null!);
  const parts = useMemo(() => {
    const arr: { p: [number,number,number]; s: number; c: string }[] = [];
    // body segments
    for (let i=0;i<7;i++) arr.push({p:[-1.6+i*0.42, Math.sin(i*0.7)*0.12, 0], s:0.52-i*0.035, c:COLORS[active]});
    // tail curling up over body — the signature
    for (let i=0;i<11;i++){ const tt=i/10; arr.push({p:[1.35-Math.sin(tt*2.2)*1.5, 0.15+Math.sin(tt*Math.PI*0.72)*2.1, 0], s:0.32-tt*0.12, c: i===10?'#f59e0b':COLORS[active]}); }
    // claws
    for (const side of [-1,1]) for (let i=0;i<5;i++)
      arr.push({p:[-2.15-Math.sin(i*0.55)*0.55, side*(0.55+i*0.22), side*0.25], s:0.3-i*0.03, c:COLORS[active]});
    // legs
    for (const side of [-1,1]) for (let i=0;i<4;i++)
      arr.push({p:[-1.1+i*0.65, -0.75, side*0.95], s:0.16, c:"#e2e8f0"});
    return arr;
  }, [active]);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, Math.sin(t*0.25)*0.35 + state.pointer.x*0.4, dt*3);
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -state.pointer.y*0.15, dt*3);
    group.current.position.y = Math.sin(t*0.8)*0.12;
    group.current.children.forEach((child, i) => {
      const base = parts[i]; if (!base) return;
      const dir = new THREE.Vector3(...base.p).normalize().multiplyScalar(explode*1.5);
      child.position.lerp(new THREE.Vector3(...base.p).add(dir), dt*6);
    });
  });
  return (
    <group ref={group} scale={useThree(s=>s.size.width)<640?0.42:0.72} position={useThree(s=>s.size.width)<640?[0,1.6,0]:[1.9,0.9,0]}>
      {parts.map((part, i) => (
        <mesh key={i} position={part.p} scale={[1.25,0.72,0.9]}>
          <icosahedronGeometry args={[part.s, tier >= 3 ? 5 : 2]} />
          {tier === 0 ? <meshBasicMaterial wireframe color={part.c} /> :
           tier === 1 ? <meshStandardMaterial color={part.c} roughness={0.55} metalness={0.1} flatShading /> :
           tier === 2 ? <meshPhysicalMaterial color="#7dd3fc" roughness={0.08} metalness={1} clearcoat={1} emissive="#0369a1" emissiveIntensity={0.35} /> :
           tier === 3 ? <MeshTransmissionMaterial color={part.c} transmission={0.85} thickness={1.2} roughness={0.12} ior={1.4} /> :
           <meshPhysicalMaterial color={part.c} roughness={0.05} metalness={1} clearcoat={1} emissive={part.c} emissiveIntensity={0.6} />}
        </mesh>
      ))}
      <mesh position={[-0.05,2.45,0]} rotation={[0,0,-2.4]}><coneGeometry args={[0.22,0.9,20]} /><meshPhysicalMaterial color="#f59e0b" roughness={0.15} metalness={1} emissive="#b45309" emissiveIntensity={0.7} /></mesh>
      {[-1,1].map(s=><mesh key={s} position={[-2.85,s*1.05,s*0.3]} rotation={[0,0,s>0?2.2:-2.2]}><coneGeometry args={[0.42,1.15,20]} /><meshPhysicalMaterial color="#7dd3fc" roughness={0.1} metalness={1} emissive="#0369a1" emissiveIntensity={0.4} /></mesh>)}
    </group>
  );
}

function Stations({ active }: { active: number }) {
  return <group>{COLORS.map((c,i)=>{ const a=(i/9)*Math.PI*2;
    return <mesh key={i} position={[Math.cos(a)*4.4, Math.sin(i*1.7)*1.1, Math.sin(a)*2.2-1.5]}>
      <torusGeometry args={[i===active?0.55:0.34, 0.035, 12, 48]} />
      <meshBasicMaterial color={c} transparent opacity={i===active?1:0.45} />
    </mesh>;})}</group>;
}

export default function Arena({ explode, tier, active }: { explode:number; tier:Tier; active:number }) {
  return (
    <Canvas camera={{ position:[0,0.4,8.2], fov:42 }} dpr={[1,1.75]} gl={{ antialias:true, alpha:true }}>
      <ambientLight intensity={0.7} />
      <directionalLight position={[5,6,5]} intensity={2.4} color="#ffffff" />
      <pointLight position={[-6,-2,3]} intensity={30} color="#2563eb" />
      <pointLight position={[6,3,-2]} intensity={22} color="#f59e0b" />
      <Environment resolution={256}><group rotation={[-Math.PI/3,0,0]}>
        <Lightformer form="rect" intensity={5} position={[0,5,-9]} scale={[10,10,1]} />
        <Lightformer intensity={2} position={[-5,1,-1]} scale={[8,2,1]} color="#38bdf8" />
        <Lightformer intensity={2} position={[5,-1,-1]} scale={[8,2,1]} color="#f59e0b" />
      </group></Environment>
      <Float speed={1.4} rotationIntensity={0.15} floatIntensity={0.35}>
        <Scorpion explode={explode} tier={tier} active={active} />
      </Float>
      
    </Canvas>
  );
}
