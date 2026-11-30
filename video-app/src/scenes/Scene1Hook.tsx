import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { StudioLighting, CameraRig } from '../components/StudioLighting';
import { createBhopalGridTexture } from '../utils/textures';
import { getAct, getLocalWordFrame, lerp, smoothstep } from '../utils/sync';

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const act = getAct('scene1');
  const progress = frame / Math.max(1, act.durationInFrames);

  const gridTex = useMemo(() => createBhopalGridTexture(), []);
  const shutOffFrame = getLocalWordFrame('scene1', 'shut', 0.22);
  const halfMilFrame = getLocalWordFrame('scene1', 'half', 0.62);

  const isSilenced = frame >= shutOffFrame;
  const switchSpring = spring({
    frame: Math.max(0, frame - shutOffFrame),
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.8 },
  });
  const headerSpring = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.8 },
  });
  const whipT = smoothstep(0.55, 0.72, progress);
  const counterProgress = smoothstep(0.62, 0.94, progress);
  const exposedCount = Math.round(counterProgress * 500000);

  // Camera: spinning industrial beacon -> whip-zoom down to Bhopal night grid
  const camPos: [number, number, number] = [
    lerp(Math.sin(progress * 4) * 0.8, 0.4, whipT),
    lerp(1.8, 5.2, whipT),
    lerp(5.0, 5.8 - progress * 1.2, whipT),
  ];

  // Waveform points (flattens to 0 when silenced)
  const waveAmp = isSilenced ? Math.max(0, 1 - switchSpring) * 34 : 34;
  const wavePoints = useMemo(() => {
    const pts: string[] = [];
    for (let x = 0; x <= 420; x += 12) {
      const y = 35 + Math.sin(x * 0.08 + frame * 0.6) * waveAmp * Math.sin((x / 420) * Math.PI);
      pts.push(`${x},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [frame, waveAmp]);

  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} camera={{ fov: 44, near: 0.1, far: 120 }} gl={{ preserveDrawingBuffer: true, antialias: true }}>
        <StudioLighting keyIntensity={3.2} rimColor={isSilenced ? '#DC2626' : '#F59E0B'} rimIntensity={2.8} fogDensity={0.025} />
        <CameraRig position={camPos} lookAt={[0, lerp(0.8, -0.8, whipT), 0]} />

        {/* 3D Industrial Warning Beacon */}
        <group position={[0, 0.8, 0]} visible={whipT < 0.85}>
          <mesh position={[0, -0.5, 0]}>
            <cylinderGeometry args={[0.75, 0.9, 0.6, 24]} />
            <meshStandardMaterial color="#1E293B" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.52, 0.52, 0.95, 24]} />
            <meshPhysicalMaterial
              color={isSilenced ? '#450A0A' : '#DC2626'}
              emissive={isSilenced ? '#7F1D1D' : '#DC2626'}
              emissiveIntensity={isSilenced ? 0.2 : 1.6 + Math.sin(frame * 0.5) * 0.6}
              roughness={0.15}
              metalness={0.1}
              transparent
              opacity={0.9}
            />
          </mesh>
          {/* Rotating reflector inside beacon */}
          <mesh position={[0, 0.25, 0]} rotation={[0, frame * 0.35, 0]}>
            <boxGeometry args={[0.7, 0.55, 0.18]} />
            <meshStandardMaterial color="#F8FAFC" metalness={0.95} roughness={0.1} />
          </mesh>
        </group>

        {/* Bhopal Tactical Night Grid */}
        <group position={[0, -1.6, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[20, 20]} />
            <meshStandardMaterial map={gridTex} roughness={0.85} metalness={0.15} />
          </mesh>
          {/* Pulsing radar rings */}
          {[0, 1, 2].map((ring) => {
            const r = ((progress * 2.5 + ring * 0.33) % 1) * 5.5 + 0.5;
            return (
              <mesh key={ring} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[r, r + 0.08, 48]} />
                <meshBasicMaterial color="#DC2626" transparent opacity={Math.max(0, 0.65 * (1 - r / 6))} />
              </mesh>
            );
          })}
        </group>
      </ThreeCanvas>

      {/* Top Editorial Timestamp Badge */}
      <div
        style={{
          position: 'absolute',
          top: '13%',
          left: '7%',
          transform: `scale(${interpolate(headerSpring, [0, 1], [0.85, 1])})`,
          padding: '8px 18px',
          backgroundColor: 'rgba(10, 13, 18, 0.88)',
          borderLeft: '5px solid #F59E0B',
          fontSize: 26,
          fontWeight: 800,
          letterSpacing: 2.5,
          color: '#F8FAFC',
        }}
      >
        DEC 2, 1984 // BHOPAL
      </div>

      {/* Siren Waveform + Mechanical Switch HUD */}
      {frame < halfMilFrame + 8 ? (
        <div
          style={{
            position: 'absolute',
            top: '23%',
            left: '7%',
            right: '14%',
            padding: '16px 20px',
            backgroundColor: 'rgba(10, 13, 18, 0.86)',
            border: `2px solid ${isSilenced ? '#DC2626' : '#F59E0B'}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <svg width="100%" height="70" viewBox="0 0 420 70">
            <polyline fill="none" stroke={isSilenced ? '#DC2626' : '#F59E0B'} strokeWidth="4" points={wavePoints} />
          </svg>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 22, fontWeight: 800, color: '#94A3B8', letterSpacing: 1.5 }}>
              PLANT SIREN
            </span>
            <span
              style={{
                padding: '6px 14px',
                backgroundColor: isSilenced ? '#DC2626' : '#F59E0B',
                color: isSilenced ? '#F8FAFC' : '#0A0D12',
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: 1.5,
                transform: `scale(${isSilenced ? interpolate(switchSpring, [0, 1], [1.18, 1]) : 1})`,
              }}
            >
              {isSilenced ? 'ALARM: SILENCED' : 'ACTIVE'}
            </span>
          </div>
        </div>
      ) : null}

      {/* 500,000 Exposed Kinetic Counter */}
      {frame >= halfMilFrame - 4 ? (
        <div
          style={{
            position: 'absolute',
            top: '26%',
            left: '6%',
            right: '14%',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 88, fontWeight: 800, color: '#F8FAFC', lineHeight: 1, textShadow: '0 8px 28px rgba(0,0,0,0.9)' }}>
            {exposedCount.toLocaleString()}+
          </div>
          <div
            style={{
              display: 'inline-block',
              marginTop: 10,
              padding: '6px 16px',
              backgroundColor: 'rgba(220, 38, 38, 0.9)',
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: 2.5,
              color: '#F8FAFC',
            }}
          >
            UNABLE TO BREATHE
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
