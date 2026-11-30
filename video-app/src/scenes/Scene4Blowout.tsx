import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { createSignTexture, StickCharacter } from '../components/StickCharacter';
import { createBhopalGridTexture } from '../utils/textures';
import { generateParticleSeeds, mulberry32 } from '../utils/prng';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Scene4Blowout: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('scene4');
  const progress = frame / Math.max(1, act.durationInFrames);

  const gridTex = useMemo(() => createBhopalGridTexture(), []);
  const cloudSeeds = useMemo(() => generateParticleSeeds(80, 401), []);
  const clockSignTex = useMemo(() => createSignTexture('12:00 AM', 'VALVE BLEW OPEN', '#991B1B', '#FACC15'), []);

  const blocks = useMemo(() => {
    const rand = mulberry32(402);
    const out: Array<{ x: number; z: number; h: number; w: number; d: number; dist: number }> = [];
    for (let i = 0; i < 110; i++) {
      const x = (rand() - 0.5) * 16;
      const z = (rand() - 0.5) * 16;
      const dist = Math.hypot(x, z);
      if (dist < 2.2) continue;
      out.push({ x, z, h: 0.35 + rand() * 0.65, w: 0.5 + rand() * 0.45, d: 0.5 + rand() * 0.45, dist });
    }
    return out;
  }, []);

  const blewFrame = getLocalWordFrame('scene4', 'blew', 0.25);
  const isBlown = frame >= blewFrame;
  const plumeRadius = smoothstep(blewFrame / act.durationInFrames, 0.98, progress) * 8.5;
  const camPos: [number, number, number] = [lerp(-1.2, 1.4, progress), lerp(5.8, 4.6, progress), lerp(7.6, 6.2, progress)];

  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} camera={{ fov: 44, near: 0.1, far: 140 }} gl={{ preserveDrawingBuffer: true, antialias: true }}>
        <color attach="background" args={['#111827']} />
        <StudioLighting keyIntensity={2.8} rimColor="#F59E0B" rimIntensity={2.4} fogDensity={0.022} />
        <CameraRig position={camPos} lookAt={[0, 0.5, 0]} />

        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[24, 24]} />
          <meshStandardMaterial map={gridTex} roughness={0.88} />
        </mesh>

        {/* Factory & Valve Stack + Diegetic 12:00 AM Sign */}
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[2.3, 0.9, 2.3]} />
          <meshStandardMaterial color="#3B4656" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.4, 0]}>
          <cylinderGeometry args={[0.18, 0.22, 1.3, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 2.7, 0]}>
          <boxGeometry args={[2.7, 1.2, 0.12]} />
          <meshStandardMaterial map={clockSignTex} roughness={0.4} />
        </mesh>

        {/* Residential blocks whose warm window lights extinguish */}
        {blocks.map((b, i) => {
          const swallowed = isBlown && b.dist < plumeRadius;
          return (
            <mesh key={i} position={[b.x, b.h / 2, b.z]}>
              <boxGeometry args={[b.w, b.h, b.d]} />
              <meshStandardMaterial
                color={swallowed ? '#141922' : '#1E293B'}
                emissive={swallowed ? '#000000' : '#F59E0B'}
                emissiveIntensity={swallowed ? 0 : 0.75}
                roughness={0.7}
              />
            </mesh>
          );
        })}

        {/* Frightened residents in foreground */}
        <StickCharacter position={[-1.8, 0.85, 3.2]} scale={0.85} role="resident" mood="panicked" wavePhase={frame * 0.7} />
        <StickCharacter position={[1.9, 0.85, 3.0]} scale={0.85} role="resident" mood="worried" wavePhase={frame * 0.5} />

        {/* Volumetric toxic cloud */}
        {isBlown &&
          cloudSeeds.map((p, i) => {
            const r = (0.35 + plumeRadius) * (0.35 + p.y * 0.72);
            const px = Math.cos(p.phase) * r + p.driftX * 0.35;
            const pz = Math.sin(p.phase) * r + p.driftZ * 0.35;
            const py = 0.25 + (1 - p.y) * 0.55;
            const s = 0.45 + p.scale * 0.6;
            return (
              <mesh key={i} position={[px, py, pz]} scale={[s, s * 0.45, s]}>
                <sphereGeometry args={[1, 10, 10]} />
                <meshStandardMaterial
                  color={i % 3 === 0 ? '#92400E' : '#64748B'}
                  emissive="#451A03"
                  emissiveIntensity={0.35}
                  transparent
                  opacity={0.48}
                  roughness={0.95}
                />
              </mesh>
            );
          })}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
