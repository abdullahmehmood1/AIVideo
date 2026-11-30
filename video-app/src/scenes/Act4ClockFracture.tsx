import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { DataCallout } from '../components/DataCallout';
import { createConcreteTexture, createPressureDialTexture } from '../utils/textures';
import { generateParticleSeeds } from '../utils/prng';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Act4ClockFracture: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('act4');
  const progress = frame / Math.max(1, act.durationInFrames);

  const dialTex = useMemo(() => createPressureDialTexture(), []);
  const concreteTex = useMemo(() => createConcreteTexture(), []);
  const dustSeeds = useMemo(() => generateParticleSeeds(35, 19844), []);

  // Phase A (0..0.64): Pressure gauge (2->10 PSI, then smash to 55+ PSI)
  // Phase B (0.64..1.0): Outside concrete slab swelling & fracturing
  const isFractureShot = progress >= 0.64;

  // PSI value: 2 -> 10 (0..0.38), smash to 58 (0.44..0.64)
  const psi =
    progress < 0.38
      ? lerp(2, 10, smoothstep(0.05, 0.35, progress))
      : lerp(10, 62, smoothstep(0.42, 0.56, progress));

  // Dial angle: 0 PSI = +135 deg (+2.356 rad) -> 80 PSI = -135 deg (-2.356 rad)
  const needleRotZ = Math.PI * 0.75 - (psi / 80) * (Math.PI * 1.5);

  const fractureT = smoothstep(0.66, 0.92, progress);
  const camPos: [number, number, number] = isFractureShot
    ? [lerp(-1.2, 1.4, fractureT), lerp(2.2, 1.7, fractureT), lerp(6.2, 4.9, fractureT)]
    : [Math.sin(progress * 1.8) * 0.35, 0.25, lerp(5.2, 4.3, progress)];

  const elevenFrame = getLocalWordFrame('act4', 'eleven', 0.04);
  const fiftyFiveFrame = getLocalWordFrame('act4', 'fifty', 0.45);

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0E14' }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 42, near: 0.1, far: 120 }}>
        <StudioLighting
          keyIntensity={2.5}
          rimColor={psi > 40 ? '#B91C1C' : '#E07A16'}
          rimIntensity={2.3}
          fogDensity={0.028}
        />
        <CameraRig position={camPos} lookAt={[0, 0.1, 0]} />

        {!isFractureShot ? (
          <group position={[0, 0.1, 0]}>
            {/* Control room steel bezel */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[1.65, 1.75, 0.35, 48]} />
              <meshStandardMaterial color="#2A323D" metalness={0.82} roughness={0.32} />
            </mesh>
            {/* Dial face */}
            <mesh position={[0, 0, 0.19]}>
              <circleGeometry args={[1.52, 48]} />
              <meshStandardMaterial map={dialTex} roughness={0.4} metalness={0.1} />
            </mesh>
            {/* Needle pivot */}
            <group position={[0, 0, 0.24]} rotation={[0, 0, needleRotZ]}>
              <mesh position={[0.52, 0, 0]}>
                <boxGeometry args={[1.08, 0.06, 0.03]} />
                <meshStandardMaterial
                  color={psi > 40 ? '#EF4444' : '#F4F6F8'}
                  emissive={psi > 40 ? '#B91C1C' : '#000000'}
                  emissiveIntensity={0.8}
                />
              </mesh>
            </group>
            <mesh position={[0, 0, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.14, 0.14, 0.08, 20]} />
              <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        ) : (
          <group position={[0, -0.3, 0]}>
            {/* Left half of swelling concrete slab */}
            <mesh position={[-1.45 - fractureT * 0.28, fractureT * 0.22, 0]} rotation={[0, 0, fractureT * 0.12]}>
              <boxGeometry args={[2.8, 1.0, 3.6]} />
              <meshStandardMaterial map={concreteTex} roughness={0.92} metalness={0.08} />
            </mesh>
            {/* Right half of swelling concrete slab */}
            <mesh position={[1.45 + fractureT * 0.28, fractureT * 0.22, 0]} rotation={[0, 0, -fractureT * 0.12]}>
              <boxGeometry args={[2.8, 1.0, 3.6]} />
              <meshStandardMaterial map={concreteTex} roughness={0.92} metalness={0.08} />
            </mesh>
            {/* Glowing jagged fracture core beneath slab */}
            <mesh position={[0, -0.25, 0]}>
              <boxGeometry args={[0.6 + fractureT * 0.8, 0.7, 3.3]} />
              <meshStandardMaterial
                color="#E07A16"
                emissive="#B91C1C"
                emissiveIntensity={0.9 + fractureT * 1.1}
              />
            </mesh>
            {/* Falling dust & debris particles */}
            {dustSeeds.map((p, i) => {
              const py = 0.4 - ((fractureT * 2.2 * p.speed + p.y) % 1) * 1.5;
              return (
                <mesh key={i} position={[p.x * 1.2, py, p.z * 1.5]} scale={[0.05 * p.scale, 0.05 * p.scale, 0.05 * p.scale]}>
                  <dodecahedronGeometry args={[1, 0]} />
                  <meshStandardMaterial color="#64748B" roughness={0.9} />
                </mesh>
              );
            })}
          </group>
        )}
      </ThreeCanvas>

      <DataCallout
        label="11:00 PM"
        sublabel="2 PSI -> 10 PSI"
        startFrame={elevenFrame}
        durationInFrames={70}
        accentColor="#E07A16"
        topPercent={24}
      />
      <DataCallout
        label="55 PSI"
        sublabel="12:30 AM  •  CONCRETE FRACTURE"
        startFrame={fiftyFiveFrame}
        durationInFrames={80}
        accentColor="#B91C1C"
        topPercent={24}
      />
    </AbsoluteFill>
  );
};
