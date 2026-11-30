import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { createSignTexture, StickCharacter } from '../components/StickCharacter';
import { createBhopalGridTexture } from '../utils/textures';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';
import { mulberry32 } from '../utils/prng';

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const act = getAct('scene1');
  const progress = frame / Math.max(1, act.durationInFrames);

  const gridTex = useMemo(() => createBhopalGridTexture(), []);
  const shutOffFrame = getLocalWordFrame('scene1', 'shut', 0.22);
  const halfMilFrame = getLocalWordFrame('scene1', 'half', 0.62);

  const isSilenced = frame >= shutOffFrame;
  const signTex = useMemo(
    () => createSignTexture(isSilenced ? 'SIREN: OFF' : 'WARNING SIREN', isSilenced ? 'ALARM SILENCED' : 'ACTIVE', isSilenced ? '#991B1B' : '#B45309', '#FACC15'),
    [isSilenced]
  );

  const houses = useMemo(() => {
    const rand = mulberry32(198401);
    const out: Array<{ x: number; z: number; h: number }> = [];
    for (let i = 0; i < 65; i++) {
      const x = (rand() - 0.5) * 18;
      const z = (rand() - 0.5) * 18 - 4;
      if (Math.hypot(x, z) < 3.5) continue;
      out.push({ x, z, h: 0.4 + rand() * 0.8 });
    }
    return out;
  }, []);

  const whipT = smoothstep(0.55, 0.78, progress);
  const camPos: [number, number, number] = [
    lerp(-0.2, 0.8, whipT),
    lerp(2.2, 4.8, whipT),
    lerp(8.2, 9.2, whipT),
  ];

  const exposedCount = Math.round(smoothstep(0.60, 0.95, progress) * 500000);

  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} camera={{ fov: 44, near: 0.1, far: 140 }} gl={{ preserveDrawingBuffer: true, antialias: true }}>
        <color attach="background" args={['#131C2E']} />
        <StudioLighting keyIntensity={3.2} rimColor="#F59E0B" rimIntensity={2.6} fogDensity={0.018} />
        <CameraRig position={camPos} lookAt={[0, lerp(1.2, 0.2, whipT), lerp(0, -2, whipT)]} />

        {/* Ground & night horizon */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]}>
          <planeGeometry args={[32, 32]} />
          <meshStandardMaterial map={gridTex} roughness={0.85} metalness={0.1} />
        </mesh>

        {/* Factory building & fence */}
        <mesh position={[-1.4, 1.3, -1.5]}>
          <boxGeometry args={[3.2, 2.6, 2.4]} />
          <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.35} />
        </mesh>
        {/* Siren Tower */}
        <mesh position={[1.4, 1.8, -0.6]}>
          <cylinderGeometry args={[0.14, 0.22, 3.6, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.35} />
        </mesh>
        {/* Red Beacon */}
        <mesh position={[1.4, 3.7, -0.6]}>
          <sphereGeometry args={[0.28, 16, 16]} />
          <meshStandardMaterial
            color={isSilenced ? '#450A0A' : '#EF4444'}
            emissive={isSilenced ? '#000000' : '#DC2626'}
            emissiveIntensity={isSilenced ? 0 : 1.5}
          />
        </mesh>
        {/* Diegetic 3D Warning Sign strapped to pole */}
        <mesh position={[1.4, 2.55, -0.35]}>
          <boxGeometry args={[2.1, 1.05, 0.12]} />
          <meshStandardMaterial map={signTex} roughness={0.4} />
        </mesh>

        {/* 3D Breaker Switch Box */}
        <mesh position={[0.45, 1.2, 0.6]}>
          <boxGeometry args={[0.55, 0.85, 0.3]} />
          <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
        </mesh>
        {/* Lever */}
        <mesh position={[0.45, isSilenced ? 0.95 : 1.45, 0.82]} rotation={[isSilenced ? 0.6 : -0.6, 0, 0]}>
          <boxGeometry args={[0.1, 0.55, 0.1]} />
          <meshStandardMaterial color="#DC2626" />
        </mesh>

        {/* 2D Cartoon Executive Character flipping the switch */}
        <StickCharacter
          position={[-0.65, 1.15, 0.9]}
          scale={1.05}
          role="exec"
          mood={isSilenced ? 'smug' : 'worried'}
          wavePhase={frame * 0.4}
        />

        {/* Neighborhood houses in background */}
        {houses.map((h, i) => (
          <mesh key={i} position={[h.x, h.h / 2, h.z]}>
            <boxGeometry args={[0.6, h.h, 0.6]} />
            <meshStandardMaterial color="#1E293B" emissive="#F59E0B" emissiveIntensity={0.45} roughness={0.7} />
          </mesh>
        ))}
      </ThreeCanvas>

      {/* Clean upper diegetic counter only when half a million hits */}
      {frame >= halfMilFrame - 4 ? (
        <div
          style={{
            position: 'absolute',
            top: '14%',
            left: '8%',
            right: '14%',
            textAlign: 'center',
            padding: '10px 16px',
            backgroundColor: 'rgba(10, 13, 18, 0.82)',
            borderBottom: '4px solid #DC2626',
          }}
        >
          <div style={{ fontSize: 66, fontWeight: 800, color: '#F8FAFC', lineHeight: 1 }}>
            {exposedCount.toLocaleString()}+
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#F59E0B', letterSpacing: 2, marginTop: 4 }}>
            COULDN&apos;T BREATHE
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
