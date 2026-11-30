import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { DataCallout } from '../components/DataCallout';
import { createBrushedSteelTexture, createConcreteTexture } from '../utils/textures';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Act2TankCutaway: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('act2');
  const progress = frame / Math.max(1, act.durationInFrames);

  const steelTex = useMemo(() => createBrushedSteelTexture(), []);
  const concreteTex = useMemo(() => createConcreteTexture(), []);

  // Fill level rises from 52% past 60% limit up to 77%
  const fillRatio = lerp(0.52, 0.77, smoothstep(0.25, 0.88, progress));
  const overLimit = fillRatio > 0.6;
  const pulse = overLimit ? 0.45 + 0.35 * Math.sin(progress * Math.PI * 12) : 0.15;

  // Slow orbital push-in around cutaway tank (pulled back so full mound + cylinder fit 9:16)
  const angle = -0.35 + progress * 0.55;
  const radius = lerp(11.0, 9.2, progress);
  const camPos: [number, number, number] = [Math.sin(angle) * radius, 2.5 + Math.sin(progress * 2) * 0.25, Math.cos(angle) * radius];

  const e610Frame = getLocalWordFrame('act2', 'six', 0.28);
  const seventyFiveFrame = getLocalWordFrame('act2', 'seventy', 0.76);

  // Tank dimensions: horizontal cylinder along X, radius 1.45, length 4.8
  const tankRadius = 1.45;
  const tankLength = 4.8;
  const liquidHeight = tankRadius * 2 * fillRatio;
  const liquidY = -tankRadius + liquidHeight / 2;
  const limitY = -tankRadius + tankRadius * 2 * 0.6;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0E14' }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 40, near: 0.1, far: 120 }}>
        <StudioLighting keyIntensity={2.6} rimColor="#E07A16" rimIntensity={2.1} fogDensity={0.028} />
        <CameraRig position={camPos} lookAt={[0, 0.15, 0]} />

        {/* Half-buried concrete mound */}
        <mesh position={[0, -1.35, 0]}>
          <boxGeometry args={[7.4, 1.5, 4.4]} />
          <meshStandardMaterial map={concreteTex} roughness={0.92} metalness={0.08} />
        </mesh>

        {/* Catwalk & railing above mound */}
        <mesh position={[0, 1.85, -1.1]}>
          <boxGeometry args={[5.4, 0.08, 0.9]} />
          <meshStandardMaterial color="#2A323D" metalness={0.75} roughness={0.38} />
        </mesh>
        {[-2.4, -0.8, 0.8, 2.4].map((x, idx) => (
          <mesh key={idx} position={[x, 2.25, -0.7]}>
            <cylinderGeometry args={[0.03, 0.03, 0.8, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.35} />
          </mesh>
        ))}

        {/* Cutaway steel pressure vessel (back 220-degree shell so interior is cleanly visible) */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[tankRadius, tankRadius, tankLength, 40, 1, true, Math.PI * 0.35, Math.PI * 1.3]} />
          <meshStandardMaterial
            map={steelTex}
            color="#2A323D"
            metalness={0.75}
            roughness={0.38}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* End caps */}
        {[-tankLength / 2, tankLength / 2].map((x, idx) => (
          <mesh key={idx} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[tankRadius, tankRadius, 0.12, 32]} />
            <meshStandardMaterial color="#2A323D" metalness={0.78} roughness={0.35} />
          </mesh>
        ))}

        {/* Top valve manifold */}
        <mesh position={[0, tankRadius + 0.35, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.7, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.32} />
        </mesh>
        <mesh position={[0, tankRadius + 0.7, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 2.8, 16]} />
          <meshStandardMaterial color="#2A323D" metalness={0.75} roughness={0.38} />
        </mesh>

        {/* Translucent MIC liquid inside cutaway */}
        <mesh position={[0, liquidY, 0]}>
          <boxGeometry args={[tankLength - 0.16, liquidHeight, tankRadius * 1.75]} />
          <meshPhysicalMaterial
            color={overLimit ? '#E07A16' : '#475569'}
            emissive={overLimit ? '#B91C1C' : '#1E293B'}
            emissiveIntensity={pulse}
            transparent
            opacity={0.78}
            roughness={0.25}
            metalness={0.1}
          />
        </mesh>

        {/* Floating 60% MAX LIMIT reference plane */}
        <mesh position={[0, limitY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[tankLength - 0.1, tankRadius * 1.9]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#E07A16"
            emissiveIntensity={0.7}
            transparent
            opacity={0.42}
            side={THREE.DoubleSide}
          />
        </mesh>
      </ThreeCanvas>

      <DataCallout
        label="E-610"
        sublabel="42 TONS METHYL ISOCYANATE"
        startFrame={e610Frame}
        durationInFrames={70}
        accentColor="#E07A16"
        topPercent={24}
      />
      <DataCallout
        label="75%+"
        sublabel="60% MAX SAFETY LIMIT EXCEEDED"
        startFrame={seventyFiveFrame}
        durationInFrames={75}
        accentColor="#B91C1C"
        topPercent={24}
      />
    </AbsoluteFill>
  );
};
