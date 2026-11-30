import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { DataCallout } from '../components/DataCallout';
import { generateParticleSeeds } from '../utils/prng';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Act3WaterIngress: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('act3');
  const progress = frame / Math.max(1, act.durationInFrames);

  const vaporSeeds = useMemo(() => generateParticleSeeds(42, 19843), []);
  const waterSeeds = useMemo(() => generateParticleSeeds(28, 198431), []);

  // Orbit around overhead pipe header -> down to tank top
  const camAngle = -0.45 + progress * 0.8;
  const camY = lerp(2.8, 1.6, smoothstep(0.15, 0.85, progress));
  const camPos: [number, number, number] = [Math.sin(camAngle) * 7.8, camY, Math.cos(camAngle) * 7.8];

  const reactionT = smoothstep(0.55, 0.92, progress);
  const splitStart = getLocalWordFrame('act3', 'sabotage', 0.48);
  const splitRel = frame - splitStart;
  const showSplit = splitRel >= 0 && splitRel <= 58;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0E14' }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 42, near: 0.1, far: 120 }}>
        <StudioLighting
          keyIntensity={2.5}
          rimColor={reactionT > 0.3 ? '#B91C1C' : '#38BDF8'}
          rimIntensity={2.2}
          fogDensity={0.03}
        />
        <CameraRig position={camPos} lookAt={[0, 0.8, 0]} />

        {/* Overhead pipe header with open flange gap */}
        <mesh position={[-1.4, 2.3, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 2.4, 20]} />
          <meshStandardMaterial color="#2A323D" metalness={0.78} roughness={0.35} />
        </mesh>
        {/* Left flange */}
        <mesh position={[-0.22, 2.3, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.38, 0.38, 0.08, 24]} />
          <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.3} />
        </mesh>
        {/* Open flange gap where isolation plate is missing */}
        <mesh position={[0.22, 2.3, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.38, 0.38, 0.08, 24]} />
          <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.3} />
        </mesh>
        {/* Right pipe elbow down into tank */}
        <mesh position={[1.1, 2.3, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 1.7, 20]} />
          <meshStandardMaterial color="#2A323D" metalness={0.78} roughness={0.35} />
        </mesh>
        <mesh position={[1.85, 1.0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 2.7, 20]} />
          <meshStandardMaterial color="#2A323D" metalness={0.78} roughness={0.35} />
        </mesh>

        {/* Animated muted-cyan water stream pouring across gap and down pipe */}
        {waterSeeds.map((p, idx) => {
          const cycle = (progress * 4.5 * p.speed + p.phase) % 1;
          const isVertical = cycle > 0.45;
          const px = isVertical ? 1.85 + p.driftX * 0.1 : lerp(-0.3, 1.85, cycle / 0.45);
          const py = isVertical ? lerp(2.3, -0.3, (cycle - 0.45) / 0.55) : 2.3 + p.driftZ * 0.08;
          return (
            <mesh key={idx} position={[px, py, p.driftZ * 0.08]}>
              <sphereGeometry args={[0.07 * p.scale, 10, 10]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={1.1}
                roughness={0.2}
              />
            </mesh>
          );
        })}

        {/* Tank E-610 upper shell & boiling exothermic core */}
        <mesh position={[0.4, -0.95, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.35, 1.35, 4.2, 32]} />
          <meshStandardMaterial
            color={reactionT > 0.4 ? '#522929' : '#3B4656'}
            emissive="#B91C1C"
            emissiveIntensity={reactionT * 0.75}
            metalness={0.48}
            roughness={0.42}
          />
        </mesh>

        {/* Rising incandescent vapor particles */}
        {vaporSeeds.map((p, idx) => {
          const cycle = (progress * 2.4 * p.speed + p.phase) % 1;
          const py = -0.1 + cycle * 2.8 * (0.25 + reactionT);
          const px = 0.4 + p.x * 1.4 + Math.sin(cycle * 6 + p.phase) * 0.15;
          const pz = p.z * 0.9;
          const s = 0.06 + cycle * 0.12 * reactionT;
          return (
            <mesh key={idx} position={[px, py, pz]} scale={[s, s, s]}>
              <sphereGeometry args={[1, 8, 8]} />
              <meshStandardMaterial
                color={reactionT > 0.5 ? '#E07A16' : '#64748B'}
                emissive={reactionT > 0.5 ? '#B91C1C' : '#334155'}
                emissiveIntensity={0.8 * reactionT}
                transparent
                opacity={Math.max(0, 0.75 * (1 - cycle) * reactionT)}
              />
            </mesh>
          );
        })}
      </ThreeCanvas>

      {/* Flange status badge */}
      <div
        style={{
          position: 'absolute',
          top: '16%',
          left: '8%',
          padding: '6px 14px',
          backgroundColor: 'rgba(11, 14, 20, 0.84)',
          borderLeft: '4px solid #38BDF8',
          fontFamily: "'Montserrat ExtraBold', sans-serif",
          fontSize: 22,
          letterSpacing: 1.5,
          color: '#F4F6F8',
        }}
      >
        ISOLATION PLATE: MISSING
      </div>

      {/* Split typographic overlay: NEGLIGENCE vs SABOTAGE */}
      {showSplit ? (
        <div
          style={{
            position: 'absolute',
            top: '27%',
            left: '6%',
            right: '14%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              flex: 1,
              textAlign: 'center',
              padding: '14px 8px',
              backgroundColor: 'rgba(11, 14, 20, 0.85)',
              borderTop: '4px solid #38BDF8',
              fontSize: 34,
              fontWeight: 800,
              color: '#F4F6F8',
            }}
          >
            NEGLIGENCE
          </div>
          <div style={{ fontSize: 24, color: '#94A3B8', fontWeight: 800 }}>VS</div>
          <div
            style={{
              flex: 1,
              textAlign: 'center',
              padding: '14px 8px',
              backgroundColor: 'rgba(11, 14, 20, 0.85)',
              borderTop: '4px solid #B91C1C',
              fontSize: 34,
              fontWeight: 800,
              color: '#F4F6F8',
            }}
          >
            SABOTAGE
          </div>
        </div>
      ) : null}

      <DataCallout
        label="RUNAWAY"
        sublabel="EXOTHERMIC REACTION"
        startFrame={getLocalWordFrame('act3', 'runaway', 0.78)}
        durationInFrames={60}
        accentColor="#B91C1C"
        topPercent={24}
      />
    </AbsoluteFill>
  );
};
