import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { DataCallout } from '../components/DataCallout';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Act8Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('act8');
  const progress = frame / Math.max(1, act.durationInFrames);

  // 0..0.52: Monolithic timeline blocks (1989 -> 2010)
  // 0.52..1.0: Pull-back silhouette of abandoned rusted factory fading into fog
  const isOutroFactory = progress >= 0.52;
  const pullBack = smoothstep(0.52, 1.0, progress);

  const camPos: [number, number, number] = isOutroFactory
    ? [Math.sin(pullBack * 1.2) * 0.8, lerp(1.5, 2.8, pullBack), lerp(6.0, 14.5, pullBack)]
    : [lerp(-1.4, 1.4, progress / 0.52), 1.1, lerp(6.4, 5.2, progress / 0.52)];

  const f1989 = getLocalWordFrame('act8', 'five', 0.03);
  const f2010 = getLocalWordFrame('act8', 'twenty', 0.22);
  const fHour = getLocalWordFrame('act8', 'roughly', 0.36);

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0E14' }}>
      <ThreeCanvas width={width} height={height} camera={{ fov: 42, near: 0.1, far: 140 }}>
        <StudioLighting
          keyIntensity={isOutroFactory ? 1.8 : 2.5}
          rimColor="#E07A16"
          rimIntensity={isOutroFactory ? 1.6 * (1 - pullBack * 0.65) : 2.1}
          fogDensity={isOutroFactory ? lerp(0.035, 0.085, pullBack) : 0.026}
        />
        <CameraRig position={camPos} lookAt={[0, 0.6, 0]} />

        {!isOutroFactory ? (
          <group>
            {/* Monolithic slate timeline blocks */}
            <mesh position={[-1.3, 0.2, 0.3]}>
              <boxGeometry args={[1.6, 2.6, 0.9]} />
              <meshStandardMaterial color="#3B4656" metalness={0.45} roughness={0.42} />
            </mesh>
            <mesh position={[1.3, 0.6, -1.2]}>
              <boxGeometry args={[1.6, 3.4, 0.9]} />
              <meshStandardMaterial color="#475569" metalness={0.48} roughness={0.38} />
            </mesh>
            <mesh position={[0, -1.15, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[14, 14]} />
              <meshStandardMaterial color="#18202C" roughness={0.9} />
            </mesh>
          </group>
        ) : (
          <group position={[0, -0.5, 0]}>
            {/* Abandoned rusted factory silhouette */}
            <mesh position={[-1.4, 1.0, 0]}>
              <boxGeometry args={[1.8, 2.0, 1.4]} />
              <meshStandardMaterial color="#2A323D" metalness={0.65} roughness={0.55} />
            </mesh>
            <mesh position={[0.9, 0.7, -0.4]}>
              <boxGeometry args={[2.2, 1.4, 1.6]} />
              <meshStandardMaterial color="#2A323D" metalness={0.65} roughness={0.55} />
            </mesh>
            {/* Towers */}
            <mesh position={[-0.4, 2.3, -0.2]}>
              <cylinderGeometry args={[0.25, 0.32, 4.6, 16]} />
              <meshStandardMaterial color="#3A3D42" metalness={0.7} roughness={0.5} />
            </mesh>
            <mesh position={[1.6, 2.0, 0.3]}>
              <cylinderGeometry args={[0.18, 0.24, 4.0, 16]} />
              <meshStandardMaterial color="#3A3D42" metalness={0.7} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[28, 28]} />
              <meshStandardMaterial color="#11151D" roughness={0.95} />
            </mesh>
          </group>
        )}
      </ThreeCanvas>

      <DataCallout label="1989" sublabel="$470M SETTLEMENT" startFrame={f1989} durationInFrames={55} accentColor="#E07A16" topPercent={24} />
      <DataCallout label="2010" sublabel="2-YEAR SENTENCES" startFrame={f2010} durationInFrames={48} accentColor="#B91C1C" topPercent={24} />
      <DataCallout label="~1 HOUR" sublabel="BEHIND BARS PER LIFE LOST" startFrame={fHour} durationInFrames={85} accentColor="#B91C1C" topPercent={25} />
    </AbsoluteFill>
  );
};
