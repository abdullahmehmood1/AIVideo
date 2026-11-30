import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { createSignTexture, StickCharacter } from '../components/StickCharacter';
import { createConcreteTexture } from '../utils/textures';
import { generateParticleSeeds } from '../utils/prng';
import { getAct, getLocalWordFrame, lerp } from '../utils/sync';

const BARRIERS = [
  { num: '01', name: 'COOLER', status: 'OFF — COST CUT', word: 'cooler', fallback: 0.20, x: -12 },
  { num: '02', name: 'DUMP TANK', status: 'ALREADY FULL', word: 'dump', fallback: 0.38, x: -6 },
  { num: '03', name: 'SCRUBBER', status: 'OFFLINE', word: 'scrubber', fallback: 0.54, x: 0 },
  { num: '04', name: 'FLARE TOWER', status: 'PIPE MISSING', word: 'flare', fallback: 0.68, x: 6 },
  { num: '05', name: 'WATER SPRAYS', status: '10M vs 30M GAS', word: 'water', fallback: 0.84, x: 12 },
];

export const Scene3Barriers: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('scene3');
  const progress = frame / Math.max(1, act.durationInFrames);

  const concreteTex = useMemo(() => createConcreteTexture(), []);
  const spraySeeds = useMemo(() => generateParticleSeeds(24, 301), []);
  const gasSeeds = useMemo(() => generateParticleSeeds(28, 302), []);

  const triggerFrames = useMemo(() => {
    let cursor = 0;
    return BARRIERS.map((b) => {
      const f = getLocalWordFrame('scene3', b.word, b.fallback, cursor);
      cursor = f + 8;
      return f;
    });
  }, []);

  const activeIdx = Math.max(0, triggerFrames.reduce((acc, f, i) => (frame >= f ? i : acc), -1));
  const targetX = BARRIERS[activeIdx].x;
  const prevX = activeIdx > 0 ? BARRIERS[activeIdx - 1].x : targetX;
  const dt = Math.min(1, Math.max(0, (frame - triggerFrames[activeIdx]) / 6));
  const camX = lerp(prevX, targetX, dt);

  const signTexs = useMemo(
    () => BARRIERS.map((b) => createSignTexture(`${b.num}. ${b.name}`, b.status, '#991B1B', '#FACC15')),
    []
  );

  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} camera={{ fov: 44, near: 0.1, far: 140 }} gl={{ preserveDrawingBuffer: true, antialias: true }}>
        <color attach="background" args={['#111827']} />
        <StudioLighting keyIntensity={3.3} rimColor="#F59E0B" rimIntensity={2.6} fogDensity={0.015} />
        <CameraRig position={[camX, 2.3, 8.8]} lookAt={[camX, 1.4, 0]} />

        {/* Continuous factory floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[48, 18]} />
          <meshStandardMaterial map={concreteTex} roughness={0.9} />
        </mesh>

        {/* Station 1: Chiller Unit + Smug Exec */}
        <group position={[-12, 0, 0]}>
          <mesh position={[0, 0.9, -0.5]}>
            <boxGeometry args={[2.0, 1.8, 1.4]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 2.7, -0.2]}>
            <boxGeometry args={[2.6, 1.15, 0.12]} />
            <meshStandardMaterial map={signTexs[0]} roughness={0.4} />
          </mesh>
          <StickCharacter position={[-1.4, 1.05, 1.0]} scale={0.95} role="exec" mood="smug" wavePhase={frame * 0.4} />
        </group>

        {/* Station 2: Dump Tank + Worried Worker */}
        <group position={[-6, 0, 0]}>
          <mesh position={[0, 1.0, -0.5]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.9, 0.9, 2.4, 24]} />
            <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.9, 0.1]}>
            <boxGeometry args={[2.1, 0.9, 1.1]} />
            <meshStandardMaterial color="#F59E0B" emissive="#B45309" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0, 2.7, -0.2]}>
            <boxGeometry args={[2.6, 1.15, 0.12]} />
            <meshStandardMaterial map={signTexs[1]} roughness={0.4} />
          </mesh>
          <StickCharacter position={[1.4, 1.05, 1.0]} scale={0.95} role="worker" mood="worried" wavePhase={frame * 0.5} />
        </group>

        {/* Station 3: Gas Scrubber */}
        <group position={[0, 0, 0]}>
          <mesh position={[0, 1.5, -0.6]}>
            <cylinderGeometry args={[0.65, 0.75, 3.0, 24]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0.95, 1.5, -0.6]}>
            <cylinderGeometry args={[0.15, 0.15, 2.6, 12]} />
            <meshStandardMaterial color="#F59E0B" emissive="#DC2626" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0, 3.4, -0.2]}>
            <boxGeometry args={[2.6, 1.15, 0.12]} />
            <meshStandardMaterial map={signTexs[2]} roughness={0.4} />
          </mesh>
          <StickCharacter position={[-1.4, 1.05, 1.0]} scale={0.95} role="worker" mood="panicked" wavePhase={frame * 0.6} />
        </group>

        {/* Station 4: Flare Tower (Missing Pipe Gap) */}
        <group position={[6, 0, 0]}>
          <mesh position={[0, 0.7, -0.5]}>
            <cylinderGeometry args={[0.25, 0.35, 1.4, 16]} />
            <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, 2.5, -0.5]}>
            <cylinderGeometry args={[0.2, 0.25, 1.1, 16]} />
            <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, 3.5, -0.2]}>
            <boxGeometry args={[2.6, 1.15, 0.12]} />
            <meshStandardMaterial map={signTexs[3]} roughness={0.4} />
          </mesh>
          <StickCharacter position={[1.3, 1.05, 1.0]} scale={0.95} role="worker" mood="panicked" wavePhase={frame * 0.6} />
        </group>

        {/* Station 5: Water Sprays (10M vs 30M Gas) */}
        <group position={[12, 0, 0]}>
          <mesh position={[0.6, 1.8, -0.8]}>
            <cylinderGeometry args={[0.28, 0.34, 3.6, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
          </mesh>
          {spraySeeds.map((p, i) => {
            const c = (progress * 6.0 * p.speed + p.phase) % 1;
            return (
              <mesh key={`s-${i}`} position={[-0.7 + p.x * 0.5, 0.3 + Math.sin(c * Math.PI) * 1.1, p.z * 0.4]}>
                <sphereGeometry args={[0.07, 8, 8]} />
                <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.1} />
              </mesh>
            );
          })}
          {gasSeeds.map((p, i) => {
            const c = (progress * 4.5 * p.speed + p.phase) % 1;
            return (
              <mesh key={`g-${i}`} position={[0.6 + p.x * 0.7, 2.2 + c * 2.4, p.z * 0.5]}>
                <sphereGeometry args={[0.14, 8, 8]} />
                <meshStandardMaterial color="#F59E0B" emissive="#DC2626" emissiveIntensity={0.8} transparent opacity={0.75 * (1 - c)} />
              </mesh>
            );
          })}
          <mesh position={[0, 3.5, -0.2]}>
            <boxGeometry args={[2.7, 1.15, 0.12]} />
            <meshStandardMaterial map={signTexs[4]} roughness={0.4} />
          </mesh>
          <StickCharacter position={[-1.4, 1.05, 1.0]} scale={0.95} role="worker" mood="panicked" wavePhase={frame * 0.8} />
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
