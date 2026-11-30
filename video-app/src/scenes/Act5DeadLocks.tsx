import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { DataCallout } from '../components/DataCallout';
import { generateParticleSeeds } from '../utils/prng';
import { getAct, getLocalWordFrame } from '../utils/sync';

const BARRIERS = [
  { id: 1, label: 'CHILLER UNIT', word: 'first', fallback: 0.14 },
  { id: 2, label: 'DUMP TANK', word: 'second', fallback: 0.30 },
  { id: 3, label: 'GAS SCRUBBER', word: 'third', fallback: 0.48 },
  { id: 4, label: 'FLARE TOWER', word: 'fourth', fallback: 0.65 },
  { id: 5, label: 'WATER CURTAIN', word: 'fifth', fallback: 0.82 },
];

export const Act5DeadLocks: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('act5');
  const progress = frame / Math.max(1, act.durationInFrames);

  const spraySeeds = useMemo(() => generateParticleSeeds(32, 198451), []);
  const gasSeeds = useMemo(() => generateParticleSeeds(36, 198452), []);

  // Compute exact trigger frame for each of the 5 barriers
  const triggerFrames = useMemo(() => {
    let cursor = 0;
    return BARRIERS.map((b) => {
      const f = getLocalWordFrame('act5', b.word, b.fallback, cursor);
      cursor = f + 10;
      return f;
    });
  }, []);

  const activeIdx = triggerFrames.reduce((acc, f, idx) => (frame >= f ? idx : acc), -1);
  const dioramaRotY = progress * Math.PI * 0.75 - 0.3;

  // Camera gently orbits and shifts slightly up so plant sits cleanly in upper-center
  const camPos: [number, number, number] = [
    Math.sin(progress * 1.4) * 1.1,
    3.6,
    8.4 - progress * 0.8,
  ];

  const fiveFrame = getLocalWordFrame('act5', 'five', 0.02);

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0E14' }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 42, near: 0.1, far: 120 }}>
        <StudioLighting keyIntensity={2.6} rimColor="#E07A16" rimIntensity={2.2} fogDensity={0.025} />
        <CameraRig position={camPos} lookAt={[0.3, 0.3, 0]} />

        <group position={[0.45, -0.35, 0]} rotation={[0, dioramaRotY, 0]}>
          {/* Plant base plinth */}
          <mesh position={[0, -0.15, 0]}>
            <boxGeometry args={[6.4, 0.3, 5.2]} />
            <meshStandardMaterial color="#2C3545" metalness={0.35} roughness={0.65} />
          </mesh>

          {/* 1. CHILLER UNIT (cooling coils turning dark/empty) */}
          <group position={[-2.1, 0.55, 1.3]}>
            <mesh>
              <boxGeometry args={[1.1, 1.1, 0.9]} />
              <meshStandardMaterial
                color={activeIdx >= 0 ? '#3B4656' : '#38BDF8'}
                emissive={activeIdx === 0 ? '#B91C1C' : '#000000'}
                emissiveIntensity={activeIdx === 0 ? 0.5 : 0}
                metalness={0.48}
                roughness={0.42}
              />
            </mesh>
            {[-0.25, 0, 0.25].map((cx, i) => (
              <mesh key={i} position={[cx, 0.7, 0]} rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.16, 0.04, 8, 16]} />
                <meshStandardMaterial color={activeIdx >= 0 ? '#64748B' : '#38BDF8'} metalness={0.55} roughness={0.35} />
              </mesh>
            ))}
          </group>

          {/* 2. DUMP TANK (overflow tank already half-filled) */}
          <group position={[-0.7, 0.5, -1.4]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.55, 0.55, 1.6, 20]} />
              <meshStandardMaterial
                color="#3B4656"
                emissive={activeIdx === 1 ? '#E07A16' : '#000000'}
                emissiveIntensity={activeIdx === 1 ? 0.45 : 0}
                metalness={0.48}
                roughness={0.4}
              />
            </mesh>
            <mesh position={[0, -0.15, 0.2]}>
              <boxGeometry args={[1.4, 0.45, 0.7]} />
              <meshStandardMaterial color="#E07A16" emissive="#B91C1C" emissiveIntensity={0.45} />
            </mesh>
          </group>

          {/* 3. GAS SCRUBBER (vertical tower bypassed by orange gas) */}
          <group position={[0.7, 1.15, 1.1]}>
            <mesh>
              <cylinderGeometry args={[0.42, 0.48, 2.3, 20]} />
              <meshStandardMaterial
                color="#3B4656"
                emissive={activeIdx === 2 ? '#B91C1C' : '#000000'}
                emissiveIntensity={activeIdx === 2 ? 0.5 : 0}
                metalness={0.48}
                roughness={0.4}
              />
            </mesh>
            {/* Bypass pipe */}
            <mesh position={[0.65, 0.2, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 1.8, 12]} />
              <meshStandardMaterial color="#E07A16" emissive="#E07A16" emissiveIntensity={activeIdx >= 2 ? 0.85 : 0.2} />
            </mesh>
          </group>

          {/* 4. FLARE TOWER (tall stack with missing pipe section & dead pilot tip) */}
          <group position={[1.9, 1.5, -1.0]}>
            <mesh position={[0, -0.6, 0]}>
              <cylinderGeometry args={[0.16, 0.24, 1.8, 14]} />
              <meshStandardMaterial color="#3B4656" metalness={0.48} roughness={0.38} />
            </mesh>
            {/* Gap where corroded pipe is missing (y = 0.3..0.85) */}
            <mesh position={[0, 1.3, 0]}>
              <cylinderGeometry args={[0.14, 0.16, 1.0, 14]} />
              <meshStandardMaterial
                color="#475569"
                emissive={activeIdx === 3 ? '#B91C1C' : '#000000'}
                emissiveIntensity={0.6}
                metalness={0.48}
                roughness={0.4}
              />
            </mesh>
            {/* Dead pilot tip */}
            <mesh position={[0, 1.9, 0]}>
              <coneGeometry args={[0.18, 0.25, 12]} />
              <meshStandardMaterial color="#334155" metalness={0.45} roughness={0.5} />
            </mesh>
          </group>

          {/* 5. WATER CURTAIN (10M cyan spray vs 30M amber gas plume) */}
          <group position={[0.1, 0.1, 0.0]}>
            {/* Cyan water spray peaking at 10m (height ~1.0) */}
            {spraySeeds.map((p, i) => {
              const c = (progress * 4.0 * p.speed + p.phase) % 1;
              const py = 0.15 + Math.sin(c * Math.PI) * 1.05;
              return (
                <mesh key={`w-${i}`} position={[-0.6 + p.x * 0.7, py, p.z * 0.5]}>
                  <sphereGeometry args={[0.055, 8, 8]} />
                  <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.85} />
                </mesh>
              );
            })}
            {/* 30m toxic amber gas pouring high above (height ~3.0) */}
            {gasSeeds.map((p, i) => {
              const c = (progress * 3.0 * p.speed + p.phase) % 1;
              const py = 0.5 + c * 2.9;
              return (
                <mesh key={`g-${i}`} position={[0.4 + p.x * 0.6 + c * 0.4, py, p.z * 0.5]}>
                  <sphereGeometry args={[0.08 + c * 0.08, 8, 8]} />
                  <meshStandardMaterial
                    color="#E07A16"
                    emissive="#B91C1C"
                    emissiveIntensity={0.8}
                    transparent
                    opacity={Math.max(0.15, (1 - c) * 0.75)}
                  />
                </mesh>
              );
            })}
          </group>
        </group>
      </ThreeCanvas>

      {/* Vertical 5-row tactical HUD panel (left-aligned, above caption safe zone) */}
      <div
        style={{
          position: 'absolute',
          top: '13%',
          left: '6%',
          width: 390,
          backgroundColor: 'rgba(11, 14, 20, 0.82)',
          border: '1px solid rgba(100, 116, 139, 0.45)',
          padding: '12px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div
          style={{
            fontSize: 18,
            fontWeight: 800,
            letterSpacing: 2.2,
            color: '#94A3B8',
            borderBottom: '1px solid rgba(100,116,139,0.35)',
            paddingBottom: 6,
          }}
        >
          SAFETY BARRIERS
        </div>
        {BARRIERS.map((b, idx) => {
          const failed = frame >= triggerFrames[idx];
          const isCurrent = idx === activeIdx;
          return (
            <div
              key={b.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 8px',
                backgroundColor: isCurrent ? 'rgba(185, 28, 28, 0.24)' : 'rgba(30, 41, 59, 0.4)',
                borderLeft: `4px solid ${failed ? '#B91C1C' : '#475569'}`,
              }}
            >
              <span style={{ fontSize: 17, fontWeight: 800, color: '#F4F6F8' }}>
                {b.id}. {b.label}
              </span>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  padding: '3px 7px',
                  backgroundColor: failed ? '#B91C1C' : '#334155',
                  color: '#F4F6F8',
                  letterSpacing: 1,
                }}
              >
                {failed ? 'FAILED' : 'ARMED'}
              </span>
            </div>
          );
        })}
      </div>

      {/* 10M vs 30M indicator during barrier 5 */}
      {activeIdx === 4 ? (
        <div
          style={{
            position: 'absolute',
            top: '56%',
            left: '6%',
            display: 'flex',
            gap: 12,
          }}
        >
          <div style={{ padding: '6px 12px', backgroundColor: 'rgba(11,14,20,0.86)', borderLeft: '4px solid #38BDF8', fontSize: 20, fontWeight: 800 }}>
            WATER: 10M
          </div>
          <div style={{ padding: '6px 12px', backgroundColor: 'rgba(11,14,20,0.86)', borderLeft: '4px solid #E07A16', fontSize: 20, fontWeight: 800 }}>
            GAS: 30M
          </div>
        </div>
      ) : null}

      <DataCallout
        label="5 FAILURES"
        sublabel="EVERY BARRIER OFFLINE"
        startFrame={fiveFrame}
        durationInFrames={65}
        accentColor="#B91C1C"
        topPercent={41}
      />
    </AbsoluteFill>
  );
};
