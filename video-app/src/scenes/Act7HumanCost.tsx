import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { DataCallout } from '../components/DataCallout';
import { generateParticleSeeds, mulberry32 } from '../utils/prng';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Act7HumanCost: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('act7');
  const progress = frame / Math.max(1, act.durationInFrames);

  // Branching alveoli clusters (left & right lungs)
  const alveoli = useMemo(() => {
    const rand = mulberry32(19847);
    const items: Array<{ x: number; y: number; z: number; r: number }> = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 26; i++) {
        items.push({
          x: side * (0.65 + rand() * 0.95),
          y: -0.9 + rand() * 1.9,
          z: (rand() - 0.5) * 0.7,
          r: 0.14 + rand() * 0.14,
        });
      }
    }
    return items;
  }, []);

  const hazeSeeds = useMemo(() => generateParticleSeeds(40, 198472), []);

  const constrict = smoothstep(0.15, 0.65, progress);
  const fadeToCounters = smoothstep(0.55, 0.72, progress);
  const camPos: [number, number, number] = [Math.sin(progress * 1.6) * 0.5, 0.3, lerp(7.6, 6.6, progress)];

  const f4k = getLocalWordFrame('act7', 'four', 0.58);
  const f15k = getLocalWordFrame('act7', 'fifteen', 0.72);
  const f500k = getLocalWordFrame('act7', 'hundred', 0.85);

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0E14' }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 42, near: 0.1, far: 120 }}>
        <StudioLighting keyIntensity={2.4} rimColor="#E07A16" rimIntensity={2.0} fogDensity={0.032} />
        <CameraRig position={camPos} lookAt={[0, 0.1, 0]} />

        <group visible={fadeToCounters < 0.95} position={[0, 0.2, 0]}>
          {/* Trachea & primary bronchi */}
          <mesh position={[0, 1.3, 0]}>
            <cylinderGeometry args={[0.16, 0.18, 1.5, 16]} />
            <meshPhysicalMaterial color="#64748B" transparent opacity={0.45} roughness={0.3} />
          </mesh>
          <mesh position={[-0.45, 0.55, 0]} rotation={[0, 0, 0.65]}>
            <cylinderGeometry args={[0.1, 0.13, 1.1, 14]} />
            <meshPhysicalMaterial color="#64748B" transparent opacity={0.45} roughness={0.3} />
          </mesh>
          <mesh position={[0.45, 0.55, 0]} rotation={[0, 0, -0.65]}>
            <cylinderGeometry args={[0.1, 0.13, 1.1, 14]} />
            <meshPhysicalMaterial color="#64748B" transparent opacity={0.45} roughness={0.3} />
          </mesh>

          {/* Translucent lung lobes */}
          {[-1.05, 1.05].map((lx, idx) => (
            <mesh key={idx} position={[lx, 0, 0]} scale={[0.95, 1.45, 0.7]}>
              <sphereGeometry args={[1, 24, 24]} />
              <meshPhysicalMaterial
                color="#334155"
                emissive={constrict > 0.3 ? '#B91C1C' : '#38BDF8'}
                emissiveIntensity={0.22}
                transparent
                opacity={0.26 * (1 - fadeToCounters)}
                roughness={0.25}
              />
            </mesh>
          ))}

          {/* Alveoli sacs constricting as pale amber-grey haze enters */}
          {alveoli.map((a, i) => {
            const scale = (1 - constrict * 0.42) * (1 - fadeToCounters);
            return (
              <mesh key={i} position={[a.x, a.y, a.z]} scale={[scale, scale, scale]}>
                <sphereGeometry args={[a.r, 12, 12]} />
                <meshStandardMaterial
                  color={constrict > 0.4 ? '#E07A16' : '#94A3B8'}
                  emissive={constrict > 0.4 ? '#B91C1C' : '#38BDF8'}
                  emissiveIntensity={0.45}
                  transparent
                  opacity={0.75}
                />
              </mesh>
            );
          })}

          {/* Entering pale amber-grey haze */}
          {hazeSeeds.map((p, i) => {
            const c = (progress * 3.0 * p.speed + p.phase) % 1;
            const py = lerp(1.9, -0.4, c);
            const spread = smoothstep(0.35, 1.0, c);
            const px = p.x * 1.4 * spread;
            return (
              <mesh key={i} position={[px, py, p.z * 0.4]}>
                <sphereGeometry args={[0.06, 8, 8]} />
                <meshStandardMaterial color="#E07A16" transparent opacity={0.55 * (1 - fadeToCounters)} />
              </mesh>
            );
          })}
        </group>
      </ThreeCanvas>

      <DataCallout label="4,000+" sublabel="INITIAL OFFICIAL COUNT" startFrame={f4k} durationInFrames={52} accentColor="#E07A16" topPercent={26} />
      <DataCallout label="15,000+" sublabel="LONG-TERM DEATH TOLL" startFrame={f15k} durationInFrames={52} accentColor="#B91C1C" topPercent={26} />
      <DataCallout label="500,000+" sublabel="EXPOSED IN ONE NIGHT" startFrame={f500k} durationInFrames={65} accentColor="#B91C1C" topPercent={26} />
    </AbsoluteFill>
  );
};
