import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { DataCallout } from '../components/DataCallout';
import { createBhopalGridTexture, createNewspaperTexture } from '../utils/textures';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';
import { mulberry32 } from '../utils/prng';

export const Act1Warning: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('act1');
  const progress = frame / Math.max(1, act.durationInFrames);

  const newsTex = useMemo(() => createNewspaperTexture(), []);
  const gridTex = useMemo(() => createBhopalGridTexture(), []);

  // Deterministic city block clusters around the compound
  const cityBlocks = useMemo(() => {
    const rand = mulberry32(19841);
    const items: Array<{ x: number; z: number; h: number; w: number; d: number; lit: boolean }> = [];
    for (let i = 0; i < 85; i++) {
      const x = (rand() - 0.5) * 18;
      const z = (rand() - 0.5) * 18;
      if (Math.hypot(x, z) < 2.6) continue;
      items.push({
        x,
        z,
        h: 0.25 + rand() * 0.75,
        w: 0.4 + rand() * 0.5,
        d: 0.4 + rand() * 0.5,
        lit: rand() > 0.4,
      });
    }
    return items;
  }, []);

  // Dive past newspaper (0..0.52) onto Bhopal night-grid (0.45..1.0)
  const diveT = smoothstep(0.32, 0.72, progress);
  const camPos: [number, number, number] = [
    lerp(0.4, -1.2 + Math.sin(progress * 2.2) * 0.6, diveT),
    lerp(2.0, 5.4, diveT),
    lerp(7.6, 6.2 - progress * 1.4, diveT),
  ];
  const lookAt: [number, number, number] = [0, lerp(1.7, -0.4, diveT), lerp(0.5, -1.2, diveT)];

  const paperRotY = -0.18 + Math.sin(progress * Math.PI) * 0.16;
  const paperY = 1.7 + Math.sin(progress * 4.0) * 0.06;
  const volFrame = getLocalWordFrame('act1', 'volcano', 0.58);

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0E14' }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 42, near: 0.1, far: 120 }}>
        <StudioLighting keyIntensity={2.5} rimColor="#E07A16" rimIntensity={2.2} fogDensity={0.036} />
        <CameraRig position={camPos} lookAt={lookAt} />

        {/* Floating distressed newspaper front-page card */}
        <group position={[0, paperY, 1.4]} rotation={[0.06, paperRotY, -0.03]}>
          <mesh>
            <boxGeometry args={[2.5, 3.3, 0.04]} />
            <meshStandardMaterial map={newsTex} roughness={0.85} metalness={0.05} />
          </mesh>
        </group>

        {/* Dark 3D topographic night-grid of Bhopal */}
        <group position={[0, -1.4, -1.8]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[24, 24]} />
            <meshStandardMaterial map={gridTex} roughness={0.9} metalness={0.1} />
          </mesh>

          {/* Isolated Union Carbide compound */}
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[2.4, 0.5, 2.4]} />
            <meshStandardMaterial color="#2A323D" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[-0.4, 0.75, 0]}>
            <cylinderGeometry args={[0.18, 0.22, 1.1, 16]} />
            <meshStandardMaterial color="#3A3D42" metalness={0.75} roughness={0.38} />
          </mesh>

          {/* Residential clusters */}
          {cityBlocks.map((b, i) => (
            <mesh key={i} position={[b.x, b.h / 2, b.z]}>
              <boxGeometry args={[b.w, b.h, b.d]} />
              <meshStandardMaterial
                color="#1E2530"
                emissive={b.lit ? '#E07A16' : '#000000'}
                emissiveIntensity={b.lit ? 0.35 : 0}
                roughness={0.75}
                metalness={0.2}
              />
            </mesh>
          ))}
        </group>
      </ThreeCanvas>

      <DataCallout
        label="BHOPAL, 1984"
        sublabel="WARNING IGNORED"
        startFrame={volFrame}
        durationInFrames={70}
        accentColor="#E07A16"
        topPercent={24}
      />
    </AbsoluteFill>
  );
};
