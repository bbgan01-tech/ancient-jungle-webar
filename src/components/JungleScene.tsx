import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

interface JungleSceneProps {
  gateOpen: boolean;
  reactionKey: number;
  wrongPulse: boolean;
}

function AncientTree({ position, scale = 1, lean = 0 }: { position: [number, number, number]; scale?: number; lean?: number }) {
  return (
    <group position={position} scale={scale} rotation={[0, 0, lean]}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.32, 2.5, 7]} />
        <meshStandardMaterial color="#4a3424" roughness={1} />
      </mesh>
      <mesh position={[0, 2.7, 0]} castShadow>
        <coneGeometry args={[1.05, 2.4, 8]} />
        <meshStandardMaterial color="#173f2b" roughness={0.95} />
      </mesh>
      <mesh position={[-0.48, 2.4, 0.1]} rotation={[0.2, 0.4, -0.35]} castShadow>
        <coneGeometry args={[0.75, 1.65, 8]} />
        <meshStandardMaterial color="#245b35" roughness={0.95} />
      </mesh>
      <mesh position={[0.5, 2.35, -0.1]} rotation={[-0.1, -0.3, 0.3]} castShadow>
        <coneGeometry args={[0.72, 1.55, 8]} />
        <meshStandardMaterial color="#2e693c" roughness={0.95} />
      </mesh>
      <mesh position={[0.05, 3.55, 0]} castShadow>
        <sphereGeometry args={[0.52, 8, 7]} />
        <meshStandardMaterial color="#357347" roughness={1} />
      </mesh>
    </group>
  );
}

function GateDoors({ open }: { open: boolean }) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const progress = useRef(0);

  useFrame((_, delta) => {
    const target = open ? 1 : 0;
    progress.current = THREE.MathUtils.damp(progress.current, target, 2.5, delta);
    if (left.current) left.current.rotation.y = -progress.current * 0.92;
    if (right.current) right.current.rotation.y = progress.current * 0.92;
  });

  return (
    <group position={[0, 0, -4.5]}>
      <mesh position={[-1.75, 1.55, 0]} castShadow>
        <boxGeometry args={[0.55, 3.1, 0.65]} />
        <meshStandardMaterial color="#77705c" roughness={1} />
      </mesh>
      <mesh position={[1.75, 1.55, 0]} castShadow>
        <boxGeometry args={[0.55, 3.1, 0.65]} />
        <meshStandardMaterial color="#77705c" roughness={1} />
      </mesh>
      <mesh position={[0, 3.03, 0]} castShadow>
        <boxGeometry args={[4.15, 0.55, 0.8]} />
        <meshStandardMaterial color="#857b62" roughness={1} />
      </mesh>
      <mesh position={[0, 3.35, 0.02]}>
        <boxGeometry args={[1.45, 0.18, 0.9]} />
        <meshStandardMaterial color="#b18a45" emissive="#6b4814" emissiveIntensity={0.25} />
      </mesh>
      <group ref={left} position={[-1.46, 1.5, 0.12]}>
        <mesh position={[0.72, 0, 0]} castShadow>
          <boxGeometry args={[1.45, 2.85, 0.28]} />
          <meshStandardMaterial color="#625b4b" roughness={1} />
        </mesh>
        <mesh position={[0.72, 0, 0.17]}>
          <boxGeometry args={[1.18, 2.56, 0.04]} />
          <meshStandardMaterial color="#81765f" roughness={0.9} />
        </mesh>
        <mesh position={[0.72, 0.25, 0.205]}>
          <torusGeometry args={[0.35, 0.045, 5, 12]} />
          <meshStandardMaterial color="#b69a61" metalness={0.3} roughness={0.7} />
        </mesh>
      </group>
      <group ref={right} position={[1.46, 1.5, 0.12]}>
        <mesh position={[-0.72, 0, 0]} castShadow>
          <boxGeometry args={[1.45, 2.85, 0.28]} />
          <meshStandardMaterial color="#625b4b" roughness={1} />
        </mesh>
        <mesh position={[-0.72, 0, 0.17]}>
          <boxGeometry args={[1.18, 2.56, 0.04]} />
          <meshStandardMaterial color="#81765f" roughness={0.9} />
        </mesh>
        <mesh position={[-0.72, 0.25, 0.205]}>
          <torusGeometry args={[0.35, 0.045, 5, 12]} />
          <meshStandardMaterial color="#b69a61" metalness={0.3} roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

function CrystalCore({ wrongPulse }: { wrongPulse: boolean }) {
  const altar = useRef<THREE.Group>(null);
  const crystal = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const pulse = useRef(0);

  useFrame((state, delta) => {
    if (altar.current) {
      const shake = wrongPulse ? 0.045 : 0;
      altar.current.position.x = Math.sin(state.clock.elapsedTime * 42) * shake;
      altar.current.rotation.z = Math.sin(state.clock.elapsedTime * 36) * shake * 0.55;
    }
    if (crystal.current) {
      crystal.current.rotation.y += delta * 0.48;
      crystal.current.position.y = 1.72 + Math.sin(state.clock.elapsedTime * 1.7) * 0.09;
      const target = wrongPulse ? 0.14 : 0.05;
      pulse.current = THREE.MathUtils.damp(pulse.current, target, 3, delta);
      crystal.current.scale.setScalar(1 + pulse.current);
    }
    if (ring.current) ring.current.rotation.z += delta * 0.22;
  });

  return (
    <group ref={altar}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[1.1, 1.35, 0.65, 6]} />
        <meshStandardMaterial color="#82745c" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.88, 0]}>
        <cylinderGeometry args={[0.92, 1.1, 0.16, 6]} />
        <meshStandardMaterial color="#b09458" metalness={0.22} roughness={0.7} />
      </mesh>
      {/* A carved CPU package and RAM-like memory bar sit beneath the energy crystal. */}
      <mesh position={[0, 1.04, 0]} castShadow>
        <boxGeometry args={[0.82, 0.18, 0.82]} />
        <meshStandardMaterial color="#273f34" metalness={0.55} roughness={0.42} />
      </mesh>
      <mesh position={[0, 1.145, 0]}>
        <boxGeometry args={[0.56, 0.045, 0.56]} />
        <meshStandardMaterial color="#c4a65f" metalness={0.65} roughness={0.35} emissive="#6f5422" emissiveIntensity={0.3} />
      </mesh>
      {[-0.34, -0.17, 0, 0.17, 0.34].map((offset) => (
        <group key={offset}>
          <mesh position={[offset, 1.03, 0.47]}><boxGeometry args={[0.055, 0.1, 0.12]} /><meshStandardMaterial color="#c7a45c" metalness={0.7} /></mesh>
          <mesh position={[offset, 1.03, -0.47]}><boxGeometry args={[0.055, 0.1, 0.12]} /><meshStandardMaterial color="#c7a45c" metalness={0.7} /></mesh>
          <mesh position={[0.47, 1.03, offset]}><boxGeometry args={[0.12, 0.1, 0.055]} /><meshStandardMaterial color="#c7a45c" metalness={0.7} /></mesh>
          <mesh position={[-0.47, 1.03, offset]}><boxGeometry args={[0.12, 0.1, 0.055]} /><meshStandardMaterial color="#c7a45c" metalness={0.7} /></mesh>
        </group>
      ))}
      <mesh position={[1.04, 0.93, 0]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.72, 0.13, 0.28]} />
        <meshStandardMaterial color="#3d7051" metalness={0.35} roughness={0.48} emissive="#1b583a" emissiveIntensity={0.28} />
      </mesh>
      <mesh ref={crystal} position={[0, 1.72, 0]} castShadow>
        <octahedronGeometry args={[0.62, 0]} />
        <meshStandardMaterial color="#81ffe4" emissive="#20a98f" emissiveIntensity={1.9} metalness={0.42} roughness={0.18} />
      </mesh>
      <mesh ref={ring} position={[0, 1.55, 0]} rotation={[Math.PI / 2.5, 0.2, 0]}>
        <torusGeometry args={[0.92, 0.025, 7, 60]} />
        <meshStandardMaterial color="#d8b66e" emissive="#96723d" emissiveIntensity={0.4} metalness={0.65} />
      </mesh>
      <mesh position={[0, 1.06, 0]}>
        <torusGeometry args={[0.73, 0.025, 6, 36]} />
        <meshStandardMaterial color="#59cdb1" emissive="#1f967a" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function JungleProps({ reactionKey, wrongPulse }: { reactionKey: number; wrongPulse: boolean }) {
  const particles = useRef<THREE.Group>(null);
  const flash = useRef(0);
  const lastReaction = useRef(reactionKey);

  useFrame((state, delta) => {
    if (reactionKey !== lastReaction.current) {
      lastReaction.current = reactionKey;
      flash.current = 1;
    }
    flash.current = Math.max(0, flash.current - delta * 1.6);
    if (particles.current) {
      particles.current.children.forEach((child, index) => {
        child.position.y += Math.sin(state.clock.elapsedTime * 0.7 + index) * delta * 0.12;
        child.rotation.y += delta * 0.08;
      });
    }
  });

  return (
    <group ref={particles}>
      {Array.from({ length: 18 }, (_, index) => {
        const x = ((index * 17) % 29) / 5 - 2.8;
        const y = 0.55 + ((index * 13) % 19) / 10;
        const z = -1.2 - ((index * 7) % 24) / 5;
        return (
          <mesh key={index} position={[x, y, z]}>
            <sphereGeometry args={[0.025 + (index % 3) * 0.008, 6, 6]} />
            <meshBasicMaterial color={wrongPulse ? '#ff9c5d' : '#e8d68b'} transparent opacity={0.34 + flash.current * 0.5} />
          </mesh>
        );
      })}
    </group>
  );
}

function SceneContents({ gateOpen, reactionKey, wrongPulse }: JungleSceneProps) {
  return (
    <>
      <color attach="background" args={['#10251d']} />
      <fog attach="fog" args={['#10251d', 11, 28]} />
      <ambientLight intensity={0.72} color="#c6d6a5" />
      <hemisphereLight args={['#d7e5b2', '#203a28', 1.1]} />
      <directionalLight position={[-4, 8, 4]} intensity={2.2} color="#ffdb9a" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <pointLight position={[0, 2.3, 0.5]} color={wrongPulse ? '#ff8b45' : '#62f4d7'} intensity={wrongPulse ? 1.1 : 1.8} distance={7} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, -4]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#283d29" roughness={1} />
      </mesh>

      <GateDoors open={gateOpen} />
      <group position={[0, -0.05, 0.35]}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[1.62, 1.82, 0.34, 8]} />
          <meshStandardMaterial color="#68614e" roughness={0.98} />
        </mesh>
        <mesh position={[0, 0.38, 0]} castShadow>
          <cylinderGeometry args={[1.2, 1.42, 0.22, 8]} />
          <meshStandardMaterial color="#918366" roughness={0.94} />
        </mesh>
        <mesh position={[0, 0.52, 0]}>
          <torusGeometry args={[1.05, 0.035, 6, 8]} />
          <meshStandardMaterial color="#cfb779" metalness={0.3} roughness={0.7} />
        </mesh>
        <CrystalCore wrongPulse={wrongPulse} />
      </group>

      <AncientTree position={[-5.6, -0.1, -5.5]} scale={1.55} lean={0.08} />
      <AncientTree position={[5.9, -0.1, -6.2]} scale={1.7} lean={-0.08} />
      <AncientTree position={[-6.9, -0.1, 0.3]} scale={1.35} lean={0.12} />
      <AncientTree position={[7.1, -0.1, 0.1]} scale={1.42} lean={-0.14} />
      <AncientTree position={[-3.6, -0.1, -8.8]} scale={1.15} />
      <AncientTree position={[3.8, -0.1, -9.1]} scale={1.2} />

      {/* Ruined pillars and broken carved stones frame the altar. */}
      <mesh position={[-3.25, 0.68, -2.2]} rotation={[0, 0, 0.06]} castShadow>
        <cylinderGeometry args={[0.3, 0.42, 1.45, 6]} />
        <meshStandardMaterial color="#77715c" roughness={1} />
      </mesh>
      <mesh position={[3.35, 0.45, -2.7]} rotation={[0.1, 0.1, -0.13]} castShadow>
        <boxGeometry args={[0.72, 0.9, 0.62]} />
        <meshStandardMaterial color="#6c6754" roughness={1} />
      </mesh>
      <mesh position={[-2.3, 0.15, 1.9]} rotation={[0.08, 0.3, 0.04]} castShadow>
        <dodecahedronGeometry args={[0.52, 0]} />
        <meshStandardMaterial color="#77705a" roughness={1} />
      </mesh>
      <mesh position={[2.4, 0.16, 1.7]} rotation={[0.1, -0.6, 0]} castShadow>
        <dodecahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial color="#716a56" roughness={1} />
      </mesh>

      {/* Soft shafts of sunlight through the canopy. */}
      <mesh position={[-2.5, 3.7, -3.2]} rotation={[0.05, 0.15, -0.15]}>
        <coneGeometry args={[0.55, 5.8, 12, 1, true]} />
        <meshBasicMaterial color="#f7d99a" transparent opacity={0.055} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[2.9, 4, -5.5]} rotation={[0.05, -0.12, 0.12]}>
        <coneGeometry args={[0.42, 6.2, 12, 1, true]} />
        <meshBasicMaterial color="#f7d99a" transparent opacity={0.045} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <JungleProps reactionKey={reactionKey} wrongPulse={wrongPulse} />
      <Float speed={0.7} rotationIntensity={0.04} floatIntensity={0.08}>
        <mesh position={[0, 3.4, -4.7]}>
          <torusGeometry args={[0.3, 0.035, 7, 40]} />
          <meshBasicMaterial color="#c8a86a" transparent opacity={0.55} />
        </mesh>
      </Float>
    </>
  );
}

export default function JungleScene(props: JungleSceneProps) {
  return (
    <div className="scene-root" aria-hidden="true">
      <Canvas
        shadows
        dpr={[1, 1.6]}
        camera={{ position: [0, 3.1, 11.8], fov: 48, near: 0.1, far: 80 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      >
        <SceneContents {...props} />
      </Canvas>
    </div>
  );
}
