import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { createBhopalGridTexture } from '../utils/textures';
import { generateParticleSeeds, mulberry32 } from '../utils/prng';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Scene4Blowout: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const act = getAct('scene4');
  const progress = frame / Math.max(1, act.durationInFrames);

  const gridTex = useMemo(() => createBhopalGridTexture(), []);
  const cloudSeeds = useMemo(() => generateParticleSeeds(85, 401), []);
  const blocks = useMemo(() => {
    const rand = mulberry32(402);
    const out: Array<{ x: number; z: number; h: number; w: number; d: number; dist: number }> = [];
    for (let i = 0; i < 120; i++) {
      const x = (rand() - 0.5) * 16;
      const z = (rand() - 0.5) * 16;
      const dist = Math.hypot(x, z);
      if (dist < 1.9) continue;
      out.push({ x, z, h: 0.28 + rand() * 0.65, w: 0.45 + rand() * 0.45, d: 0.45 + rand() * 0.45, dist });
    }
    return out;
  }, []);

  const blewFrame = getLocalWordFrame('scene4', 'blew', 0.25);
  const isBlown = frame >= blewFrame;
  const clockSpring = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.8 },
  });

  const plumeRadius = smoothstep(blewFrame / act.durationInFrames, 0.98, progress) * 8.5;
  const camPos: [number, number, number] = [lerp(-1.2, 1.5, progress), lerp(6.8, 5.4, progress), lerp(7.4, 5.8, progress)];

  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} camera={{ fov: 44, near: 0.1, far: 120 }} gl={{ preserveDrawingBuffer: true, antialias: true }}>
        <StudioLighting keyIntensity={2.6} rimColor="#F59E0B" rimIntensity={2.2} fogDensity={0.025} />
        <CameraRig position={camPos} lookAt={[0, 0.1, 0]} />

        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[22, 22]} />
          <meshStandardMaterial map={gridTex} roughness={0.88} metalness={0.12} />
        </mesh>

        {/* Central plant & relief stack */}
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[2.1, 0.7, 2.1]} />
          <meshStandardMaterial color="#3B4656" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.15, 0]}>
          <cylinderGeometry args={[0.16, 0.2, 1.1, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
        </mesh>

        {/* Residential blocks whose warm window lights extinguish as the cloud passes */}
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
                metalness={0.2}
              />
            </mesh>
          );
        })}

        {/* Heavy multi-layered dark ash-amber volumetric plume */}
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

      {/* Split-flap digital clock snapping to 12:00 AM */}
      <div
        style={{
          position: 'absolute',
          top: '18%',
          left: '50%',
          transform: `translateX(-50%) scale(${interpolate(clockSpring, [0, 1], [0.82, 1])})`,
          padding: '14px 32px',
          backgroundColor: 'rgba(10, 13, 18, 0.9)',
          border: `3px solid ${isBlown ? '#DC2626' : '#F59E0B'}`,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 66, fontWeight: 800, color: '#F8FAFC', letterSpacing: 4, lineHeight: 1 }}>
          12:00 AM
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, color: isBlown ? '#DC2626' : '#F59E0B', letterSpacing: 2.5, marginTop: 6 }}>
          {isBlown ? 'RELIEF VALVE BLOWN' : 'PRESSURE CRITICAL'}
        </div>
      </div>
    </AbsoluteFill>
  );
};
