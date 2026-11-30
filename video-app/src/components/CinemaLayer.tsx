import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

export interface ShakeTrigger {
  frame: number;
  intensity: number;
  duration?: number;
}

/**
 * Deterministic frame-based camera trauma shake (no Math.random, no delta).
 */
export function useTraumaShake(triggers: ShakeTrigger[]): { x: number; y: number; rot: number } {
  const frame = useCurrentFrame();
  let x = 0;
  let y = 0;
  let rot = 0;

  for (const t of triggers) {
    const rel = frame - t.frame;
    const dur = t.duration ?? 12;
    if (rel >= 0 && rel < dur) {
      const decay = 1 - rel / dur;
      const trauma = decay * decay * t.intensity;
      x += Math.sin(rel * 2.7 + t.frame) * trauma * 16;
      y += Math.cos(rel * 3.4 + t.frame * 0.5) * trauma * 12;
      rot += Math.sin(rel * 4.1) * trauma * 1.1;
    }
  }
  return { x, y, rot };
}

interface CinemaLayerProps {
  children: React.ReactNode;
  shakeTriggers?: ShakeTrigger[];
}

export const CinemaLayer: React.FC<CinemaLayerProps> = ({ children, shakeTriggers = [] }) => {
  const frame = useCurrentFrame();
  const shake = useTraumaShake(shakeTriggers);
  const gridOffset = (frame * 0.4) % 80;
  const grainSeed = frame % 24;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0A0D12', overflow: 'hidden' }}>
      {/* Faint parallax blueprint coordinate grid */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56, 189, 248, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.045) 1px, transparent 1px)',
          backgroundSize: '80px 80px',
          backgroundPosition: `${-gridOffset * 0.5}px ${gridOffset}px`,
          pointerEvents: 'none',
        }}
      />

      {/* Main 3D + Motion Graphics Stage with deterministic trauma shake */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${shake.x.toFixed(2)}px, ${shake.y.toFixed(2)}px, 0) rotate(${shake.rot.toFixed(3)}deg)`,
          transformOrigin: '50% 50%',
        }}
      >
        {children}
      </AbsoluteFill>

      {/* Subtle 35mm film grain overlay */}
      <AbsoluteFill style={{ pointerEvents: 'none', opacity: 0.06, mixBlendMode: 'overlay' }}>
        <svg width="100%" height="100%">
          <filter id="film-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" seed={grainSeed} stitchTiles="stitch" />
          </filter>
          <rect width="100%" height="100%" filter="url(#film-grain)" />
        </svg>
      </AbsoluteFill>

      {/* Cinema radial vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background: 'radial-gradient(circle at 50% 45%, rgba(10,13,18,0) 48%, rgba(4,6,10,0.72) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
