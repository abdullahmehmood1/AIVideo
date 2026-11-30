import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { createBrushedSteelTexture, createConcreteTexture } from '../utils/textures';
import { generateParticleSeeds } from '../utils/prng';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Scene2TankCrack: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const act = getAct('scene2');
  const progress = frame / Math.max(1, act.durationInFrames);

  const steelTex = useMemo(() => createBrushedSteelTexture(), []);
  const concreteTex = useMemo(() => createConcreteTexture(), []);
  const waterSeeds = useMemo(() => generateParticleSeeds(24, 201), []);
  const bubbleSeeds = useMemo(() => generateParticleSeeds(26, 202), []);
  const dustSeeds = useMemo(() => generateParticleSeeds(30, 203), []);

  const waterFrame = getLocalWordFrame('scene2', 'water', 0.42);
  const crackFrame = getLocalWordFrame('scene2', 'cracked', 0.78);
  const isWaterIn = frame >= waterFrame;
  const isCrackShot = frame >= crackFrame - 6;

  const calloutSpring = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.8 },
  });
  const dashOffset = interpolate(calloutSpring, [0, 1], [160, 0]);

  const boilT = smoothstep(waterFrame / act.durationInFrames, 0.78, progress);
  const crackT = smoothstep((crackFrame - 4) / act.durationInFrames, 0.96, progress);
  const fillRatio = lerp(0.62, 0.78, smoothstep(0.15, 0.7, progress));

  const camPos: [number, number, number] = isCrackShot
    ? [Math.sin(progress * 5) * 0.25, lerp(5.2, 4.1, crackT), lerp(2.2, 1.5, crackT)]
    : [Math.sin(progress * 2.2) * 1.4, 2.2, lerp(9.4, 7.8, progress)];

  // Telemetry curve points (temp & pressure spiking into redline)
  const spikeVal = Math.round(lerp(18, 94, boilT));

  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} camera={{ fov: 42, near: 0.1, far: 120 }} gl={{ preserveDrawingBuffer: true, antialias: true }}>
        <StudioLighting keyIntensity={3.2} rimColor={isWaterIn ? '#DC2626' : '#F59E0B'} rimIntensity={2.8} fogDensity={0.02} />
        <CameraRig position={camPos} lookAt={[0, isCrackShot ? -0.3 : 0.1, 0]} />

        {!isCrackShot ? (
          <group>
            {/* Concrete mound */}
            <mesh position={[0, -1.5, 0]}>
              <boxGeometry args={[7.0, 1.3, 4.2]} />
              <meshStandardMaterial map={concreteTex} roughness={0.9} metalness={0.08} />
            </mesh>

            {/* Cutaway Steel Tank E-610 */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[1.4, 1.4, 4.4, 40, 1, true, Math.PI * 0.35, Math.PI * 1.3]} />
              <meshStandardMaterial map={steelTex} color="#475569" metalness={0.55} roughness={0.35} side={THREE.DoubleSide} />
            </mesh>
            {[-2.2, 2.2].map((x, i) => (
              <mesh key={i} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[1.4, 1.4, 0.12, 32]} />
                <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.35} />
              </mesh>
            ))}

            {/* Overhead ingress pipe */}
            <mesh position={[0, 2.0, 0]}>
              <cylinderGeometry args={[0.18, 0.18, 1.4, 16]} />
              <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
            </mesh>

            {/* Liquid core shifting to boiling tungsten-amber */}
            <mesh position={[0, -1.4 + (2.8 * fillRatio) / 2, 0]}>
              <boxGeometry args={[4.2, 2.8 * fillRatio, 2.3]} />
              <meshPhysicalMaterial
                color={isWaterIn ? '#F59E0B' : '#334155'}
                emissive={isWaterIn ? '#DC2626' : '#0F172A'}
                emissiveIntensity={0.35 + boilT * 1.1}
                transparent
                opacity={0.84}
                roughness={0.2}
              />
            </mesh>

            {/* 60% legal limit plane */}
            <mesh position={[0, -1.4 + 2.8 * 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[4.3, 2.5]} />
              <meshBasicMaterial color="#F59E0B" transparent opacity={0.45} side={THREE.DoubleSide} />
            </mesh>

            {/* Cyan water stream shooting into tank */}
            {isWaterIn &&
              waterSeeds.map((p, i) => {
                const c = (progress * 7.0 * p.speed + p.phase) % 1;
                return (
                  <mesh key={`w-${i}`} position={[p.driftX * 0.12, lerp(2.5, 0.1, c), p.driftZ * 0.12]}>
                    <sphereGeometry args={[0.08, 8, 8]} />
                    <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.4} />
                  </mesh>
                );
              })}

            {/* Boiling bubbles */}
            {isWaterIn &&
              bubbleSeeds.map((p, i) => {
                const c = (progress * 5.0 * p.speed + p.phase) % 1;
                return (
                  <mesh key={`b-${i}`} position={[p.x * 1.8, -0.6 + c * 1.6, p.z * 0.8]}>
                    <sphereGeometry args={[0.07 * p.scale, 8, 8]} />
                    <meshStandardMaterial color="#F59E0B" emissive="#DC2626" emissiveIntensity={1.0} />
                  </mesh>
                );
              })}
          </group>
        ) : (
          <group position={[0, -0.4, 0]}>
            {/* Top-down textured concrete floor splitting apart */}
            <mesh position={[-1.6 - crackT * 0.35, 0, 0]} rotation={[0, 0, crackT * 0.08]}>
              <boxGeometry args={[3.1, 0.9, 5.2]} />
              <meshStandardMaterial map={concreteTex} roughness={0.92} metalness={0.08} />
            </mesh>
            <mesh position={[1.6 + crackT * 0.35, 0, 0]} rotation={[0, 0, -crackT * 0.08]}>
              <boxGeometry args={[3.1, 0.9, 5.2]} />
              <meshStandardMaterial map={concreteTex} roughness={0.92} metalness={0.08} />
            </mesh>
            {/* Glowing jagged fracture core */}
            <mesh position={[0, -0.15, 0]}>
              <boxGeometry args={[0.45 + crackT * 0.9, 0.65, 5.0]} />
              <meshStandardMaterial color="#F59E0B" emissive="#DC2626" emissiveIntensity={1.4 + crackT} />
            </mesh>
            {dustSeeds.map((p, i) => {
              const c = (crackT * 2.5 * p.speed + p.y) % 1;
              return (
                <mesh key={i} position={[p.x * 1.4, c * 1.8, p.z * 2.0]} scale={[0.07, 0.07, 0.07]}>
                  <dodecahedronGeometry args={[1, 0]} />
                  <meshStandardMaterial color="#94A3B8" roughness={0.9} />
                </mesh>
              );
            })}
          </group>
        )}
      </ThreeCanvas>

      {/* Animated SVG Engineering Callouts */}
      {!isCrackShot ? (
        <>
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1080 1920"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <path
              d="M 110 380 L 360 380 L 460 520"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="4"
              strokeDasharray="360"
              strokeDashoffset={dashOffset}
            />
            <circle cx="460" cy="520" r="9" fill="#38BDF8" opacity={calloutSpring} />
          </svg>

          <div
            style={{
              position: 'absolute',
              top: '15%',
              left: '8%',
              padding: '10px 16px',
              backgroundColor: 'rgba(10, 13, 18, 0.88)',
              borderLeft: '4px solid #38BDF8',
              fontSize: 24,
              fontWeight: 800,
              color: '#F8FAFC',
            }}
          >
            42 TONS // MIC • LIMIT 60% → 75%+
          </div>

          {/* Live Rising Telemetry Graph */}
          <div
            style={{
              position: 'absolute',
              top: '23%',
              right: '14%',
              width: 280,
              padding: '12px 14px',
              backgroundColor: 'rgba(10, 13, 18, 0.88)',
              border: `2px solid ${isWaterIn ? '#DC2626' : '#334155'}`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 800, color: '#94A3B8' }}>
              <span>PRESSURE / TEMP</span>
              <span style={{ color: isWaterIn ? '#DC2626' : '#F59E0B' }}>{spikeVal} PSI</span>
            </div>
            <svg width="100%" height="58" viewBox="0 0 240 58" style={{ marginTop: 6 }}>
              <polyline
                fill="none"
                stroke={isWaterIn ? '#DC2626' : '#F59E0B'}
                strokeWidth="4"
                points={`0,50 60,46 120,${44 - boilT * 14} 180,${38 - boilT * 26} 240,${34 - boilT * 30}`}
              />
            </svg>
          </div>
        </>
      ) : (
        <div
          style={{
            position: 'absolute',
            top: '23%',
            left: '6%',
            right: '14%',
            textAlign: 'center',
            fontSize: 64,
            fontWeight: 800,
            color: '#F8FAFC',
            textShadow: '0 6px 24px rgba(0,0,0,0.9)',
          }}
        >
          CONCRETE FRACTURE
        </div>
      )}
    </AbsoluteFill>
  );
};
