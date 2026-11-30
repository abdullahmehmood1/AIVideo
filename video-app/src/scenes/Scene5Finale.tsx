import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { createSignTexture, StickCharacter } from '../components/StickCharacter';
import { mulberry32 } from '../utils/prng';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Scene5Finale: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('scene5');
  const progress = frame / Math.max(1, act.durationInFrames);

  const execFrame = getLocalWordFrame('scene5', 'executives', 0.34);
  const hourFrame = getLocalWordFrame('scene5', 'one', 0.62);

  const deadSignTex = useMemo(() => createSignTexture('15,000+ DEAD', 'BHOPAL 1984', '#991B1B', '#F8FAFC'), []);
  const mathSignTex = useMemo(() => createSignTexture('~1 HOUR', 'IN PRISON PER LIFE LOST', '#0F172A', '#DC2626'), []);

  const candles = useMemo(() => {
    const rand = mulberry32(501);
    const out: Array<{ x: number; z: number; h: number }> = [];
    for (let i = 0; i < 140; i++) {
      out.push({ x: (rand() - 0.5) * 14, z: -1 - rand() * 14, h: 0.18 + rand() * 0.2 });
    }
    return out;
  }, []);

  const showMath = frame >= execFrame;
  const hourT = smoothstep(hourFrame / act.durationInFrames, 0.92, progress);
  const fadeOut = smoothstep(0.93, 1.0, progress);
  const camPos: [number, number, number] = [0, lerp(2.4, 2.8, progress), lerp(8.2, 7.2, progress)];

  return (
    <AbsoluteFill style={{ opacity: 1 - fadeOut }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 44, near: 0.1, far: 140 }} gl={{ preserveDrawingBuffer: true, antialias: true }}>
        <color attach="background" args={['#0F172A']} />
        <StudioLighting keyIntensity={2.8} rimColor="#F59E0B" rimIntensity={2.4} fogDensity={0.024} />
        <CameraRig position={camPos} lookAt={[0, 1.3, -1]} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]}>
          <planeGeometry args={[28, 28]} />
          <meshStandardMaterial color="#1E293B" roughness={0.9} />
        </mesh>

        {/* Glowing memorial markers */}
        {candles.map((c, i) => (
          <mesh key={i} position={[c.x, c.h / 2, c.z]}>
            <cylinderGeometry args={[0.04, 0.05, c.h, 8]} />
            <meshStandardMaterial color="#F8FAFC" emissive="#F59E0B" emissiveIntensity={0.85} />
          </mesh>
        ))}

        {/* 3D Courthouse / Memorial Sign */}
        <mesh position={[0, 2.35, -1.2]}>
          <boxGeometry args={[3.2, 1.5, 0.14]} />
          <meshStandardMaterial map={showMath ? mathSignTex : deadSignTex} roughness={0.4} />
        </mesh>

        {/* Analog 1-hour clock dial above sign */}
        {frame >= hourFrame && (
          <group position={[0, 3.65, -1.1]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.7, 0.7, 0.12, 32]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
            <mesh position={[0, 0, 0.08]} rotation={[0, 0, -hourT * Math.PI * 2]}>
              <boxGeometry args={[0.06, 0.55, 0.02]} />
              <meshStandardMaterial color="#DC2626" emissive="#DC2626" emissiveIntensity={0.9} />
            </mesh>
          </group>
        )}

        <StickCharacter position={[-1.4, 1.0, 0.6]} scale={0.95} role="resident" mood="sad" wavePhase={frame * 0.2} />
        <StickCharacter position={[1.4, 1.0, 0.6]} scale={0.95} role="exec" mood="worried" wavePhase={frame * 0.2} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
