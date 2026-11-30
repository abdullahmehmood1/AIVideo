import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { createSignTexture, StickCharacter } from '../components/StickCharacter';
import { createBrushedSteelTexture, createConcreteTexture, createPressureDialTexture } from '../utils/textures';
import { generateParticleSeeds } from '../utils/prng';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Scene2TankCrack: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('scene2');
  const progress = frame / Math.max(1, act.durationInFrames);

  const steelTex = useMemo(() => createBrushedSteelTexture(), []);
  const concreteTex = useMemo(() => createConcreteTexture(), []);
  const dialTex = useMemo(() => createPressureDialTexture(), []);
  const tankSignTex = useMemo(() => createSignTexture('TANK E-610', '42 TONS • 75%+ FULL', '#1E293B', '#F59E0B'), []);
  const crackSignTex = useMemo(() => createSignTexture('DANGER', 'CONCRETE CRACKED', '#991B1B', '#FACC15'), []);

  const waterSeeds = useMemo(() => generateParticleSeeds(22, 201), []);
  const dustSeeds = useMemo(() => generateParticleSeeds(28, 203), []);

  const waterFrame = getLocalWordFrame('scene2', 'water', 0.42);
  const crackFrame = getLocalWordFrame('scene2', 'cracked', 0.78);
  const isWaterIn = frame >= waterFrame;
  const isCrackShot = frame >= crackFrame - 8;

  const boilT = smoothstep(waterFrame / act.durationInFrames, 0.78, progress);
  const crackT = smoothstep((crackFrame - 6) / act.durationInFrames, 0.96, progress);
  const psi = lerp(12, 74, boilT);
  const needleRotZ = Math.PI * 0.75 - (psi / 80) * (Math.PI * 1.5);

  const camPos: [number, number, number] = isCrackShot
    ? [Math.sin(progress * 4) * 0.3, lerp(4.4, 3.6, crackT), lerp(5.4, 4.6, crackT)]
    : [Math.sin(progress * 2.2) * 0.9, 2.4, lerp(10.6, 9.5, progress)];

  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} camera={{ fov: 44, near: 0.1, far: 140 }} gl={{ preserveDrawingBuffer: true, antialias: true }}>
        <color attach="background" args={['#111827']} />
        <StudioLighting keyIntensity={3.4} rimColor={isWaterIn ? '#DC2626' : '#F59E0B'} rimIntensity={2.8} fogDensity={0.018} />
        <CameraRig position={camPos} lookAt={[0, isCrackShot ? 0.2 : 0.4, 0]} />

        {!isCrackShot ? (
          <group>
            {/* Buried Concrete Pad */}
            <mesh position={[0, -1.35, 0]}>
              <boxGeometry args={[8.5, 1.2, 5.5]} />
              <meshStandardMaterial map={concreteTex} roughness={0.9} />
            </mesh>

            {/* Cutaway Steel Tank E-610 */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[1.35, 1.35, 4.2, 36, 1, true, Math.PI * 0.35, Math.PI * 1.3]} />
              <meshStandardMaterial map={steelTex} color="#475569" metalness={0.55} roughness={0.35} side={THREE.DoubleSide} />
            </mesh>
            {[-2.1, 2.1].map((x, i) => (
              <mesh key={i} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[1.35, 1.35, 0.12, 32]} />
                <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.35} />
              </mesh>
            ))}

            {/* Liquid inside tank */}
            <mesh position={[0, -0.35, 0]}>
              <boxGeometry args={[4.0, 2.0, 2.2]} />
              <meshStandardMaterial
                color={isWaterIn ? '#F59E0B' : '#334155'}
                emissive={isWaterIn ? '#DC2626' : '#0F172A'}
                emissiveIntensity={0.35 + boilT * 1.0}
                transparent
                opacity={0.86}
              />
            </mesh>

            {/* Overhead water pipe & cyan stream */}
            <mesh position={[0, 2.0, 0]}>
              <cylinderGeometry args={[0.18, 0.18, 1.5, 16]} />
              <meshStandardMaterial color="#64748B" metalness={0.6} roughness={0.3} />
            </mesh>
            {isWaterIn &&
              waterSeeds.map((p, i) => {
                const c = (progress * 7.0 * p.speed + p.phase) % 1;
                return (
                  <mesh key={i} position={[p.driftX * 0.12, lerp(2.4, 0.1, c), p.driftZ * 0.12]}>
                    <sphereGeometry args={[0.08, 8, 8]} />
                    <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.4} />
                  </mesh>
                );
              })}

            {/* Physical 3D Sign & Pressure Gauge on Console */}
            <mesh position={[-1.0, 2.45, -0.6]}>
              <boxGeometry args={[2.5, 1.1, 0.12]} />
              <meshStandardMaterial map={tankSignTex} roughness={0.4} />
            </mesh>
            <group position={[1.7, 2.35, 0.4]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.75, 0.78, 0.2, 32]} />
                <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0, 0.12]}>
                <circleGeometry args={[0.68, 32]} />
                <meshStandardMaterial map={dialTex} roughness={0.4} />
              </mesh>
              <group position={[0, 0, 0.15]} rotation={[0, 0, needleRotZ]}>
                <mesh position={[0.24, 0, 0]}>
                  <boxGeometry args={[0.5, 0.04, 0.02]} />
                  <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.8} />
                </mesh>
              </group>
            </group>

            {/* Panicked Worker Character watching the tank */}
            <StickCharacter position={[-2.5, 0.3, 1.3]} scale={0.95} role="worker" mood={isWaterIn ? 'panicked' : 'worried'} wavePhase={frame * 0.6} />
          </group>
        ) : (
          <group>
            {/* Concrete floor splitting apart */}
            <mesh position={[-1.6 - crackT * 0.4, -0.2, 0]} rotation={[0, 0, crackT * 0.09]}>
              <boxGeometry args={[3.1, 0.9, 5.2]} />
              <meshStandardMaterial map={concreteTex} roughness={0.9} />
            </mesh>
            <mesh position={[1.6 + crackT * 0.4, -0.2, 0]} rotation={[0, 0, -crackT * 0.09]}>
              <boxGeometry args={[3.1, 0.9, 5.2]} />
              <meshStandardMaterial map={concreteTex} roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.3, 0]}>
              <boxGeometry args={[0.5 + crackT * 0.95, 0.65, 5.0]} />
              <meshStandardMaterial color="#F59E0B" emissive="#DC2626" emissiveIntensity={1.3 + crackT} />
            </mesh>
            <mesh position={[0, 1.9, -1.0]}>
              <boxGeometry args={[2.5, 1.15, 0.12]} />
              <meshStandardMaterial map={crackSignTex} roughness={0.4} />
            </mesh>
            <StickCharacter position={[-1.7, 1.3, 1.2]} scale={0.95} role="worker" mood="panicked" wavePhase={frame * 0.8} />
            {dustSeeds.map((p, i) => {
              const c = (crackT * 2.5 * p.speed + p.y) % 1;
              return (
                <mesh key={i} position={[p.x * 1.4, c * 1.8, p.z * 2.0]} scale={[0.08, 0.08, 0.08]}>
                  <dodecahedronGeometry args={[1, 0]} />
                  <meshStandardMaterial color="#94A3B8" roughness={0.9} />
                </mesh>
              );
            })}
          </group>
        )}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
