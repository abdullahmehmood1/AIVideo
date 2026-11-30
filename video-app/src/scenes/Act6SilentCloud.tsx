import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { createBhopalGridTexture } from '../utils/textures';
import { generateParticleSeeds, mulberry32 } from '../utils/prng';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Act6SilentCloud: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('act6');
  const progress = frame / Math.max(1, act.durationInFrames);

  const gridTex = useMemo(() => createBhopalGridTexture(), []);
  const cloudSeeds = useMemo(() => generateParticleSeeds(90, 19846), []);

  const houses = useMemo(() => {
    const rand = mulberry32(198462);
    const arr: Array<{ x: number; z: number; h: number; w: number; d: number }> = [];
    for (let i = 0; i < 110; i++) {
      const x = (rand() - 0.5) * 16;
      const z = (rand() - 0.5) * 16;
      if (Math.hypot(x, z) < 2.2) continue;
      arr.push({ x, z, h: 0.25 + rand() * 0.55, w: 0.45 + rand() * 0.5, d: 0.45 + rand() * 0.5 });
    }
    return arr;
  }, []);

  const cloudSpread = smoothstep(0.12, 0.92, progress);
  const camPos: [number, number, number] = [
    lerp(-1.5, 1.8, progress),
    lerp(6.5, 5.2, progress),
    lerp(7.5, 6.2, progress),
  ];

  // Siren icon flashes twice then locks to crimson MUTED
  const sirenStart = getLocalWordFrame('act6', 'siren', 0.58);
  const sirenRel = frame - sirenStart;
  const showSiren = sirenRel >= 0;
  const isMuted = sirenRel > 36;
  const flashOn = !isMuted && Math.floor(Math.max(0, sirenRel) / 9) % 2 === 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0E14' }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 44, near: 0.1, far: 120 }}>
        <StudioLighting keyIntensity={2.2} rimColor="#94A3B8" rimIntensity={1.8} fogDensity={0.03} />
        <CameraRig position={camPos} lookAt={[0, 0.1, 0]} />

        {/* Ground plane */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial map={gridTex} roughness={0.92} metalness={0.08} />
        </mesh>

        {/* Factory compound & relief valve stack */}
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[2.3, 0.7, 2.3]} />
          <meshStandardMaterial color="#3B4656" metalness={0.45} roughness={0.42} />
        </mesh>
        <mesh position={[0, 1.2, 0]}>
          <cylinderGeometry args={[0.16, 0.2, 1.2, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.48} roughness={0.38} />
        </mesh>

        {/* Dense neighborhood blocks */}
        {houses.map((h, i) => (
          <mesh key={i} position={[h.x, h.h / 2, h.z]}>
            <boxGeometry args={[h.w, h.h, h.d]} />
            <meshStandardMaterial color="#1E2530" roughness={0.8} metalness={0.15} />
          </mesh>
        ))}

        {/* Heavy, low-lying ash-grey volumetric particle cloud hugging ground */}
        {cloudSeeds.map((p, i) => {
          const dist = (0.3 + cloudSpread * 7.2) * (0.4 + p.y * 0.7);
          const ang = p.phase;
          const px = Math.cos(ang) * dist + p.driftX * 0.4;
          const pz = Math.sin(ang) * dist + p.driftZ * 0.4;
          const py = 0.22 + (1 - p.y) * 0.42;
          const s = 0.42 + p.scale * 0.55 * (0.4 + cloudSpread * 0.8);
          return (
            <mesh key={i} position={[px, py, pz]} scale={[s, s * 0.45, s]}>
              <sphereGeometry args={[1, 10, 10]} />
              <meshStandardMaterial
                color="#94A3B8"
                emissive="#334155"
                emissiveIntensity={0.25}
                transparent
                opacity={0.46}
                roughness={0.95}
              />
            </mesh>
          );
        })}
      </ThreeCanvas>

      {/* Siren status badge */}
      {showSiren ? (
        <div
          style={{
            position: 'absolute',
            top: '25%',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '14px 28px',
            backgroundColor: isMuted ? 'rgba(185, 28, 28, 0.92)' : flashOn ? 'rgba(224, 122, 22, 0.9)' : 'rgba(11, 14, 20, 0.85)',
            border: '2px solid #F4F6F8',
            fontFamily: "'Montserrat ExtraBold', sans-serif",
            fontSize: 34,
            fontWeight: 800,
            letterSpacing: 3,
            color: '#F4F6F8',
          }}
        >
          {isMuted ? 'SIREN: MUTED' : 'WARNING SIREN'}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
