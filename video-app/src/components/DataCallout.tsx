import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

interface DataCalloutProps {
  label: string;
  sublabel?: string;
  startFrame: number;
  durationInFrames?: number;
  accentColor?: string;
  topPercent?: number;
}

/**
 * Giant centered kinetic white callout positioned strictly in upper-middle (Y: 24%–38%)
 * so it never collides with bottom-center captions (Y: 72%–80%) or right-side YouTube UI.
 */
export const DataCallout: React.FC<DataCalloutProps> = ({
  label,
  sublabel,
  startFrame,
  durationInFrames = 65,
  accentColor = '#E07A16',
  topPercent = 25,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rel = frame - startFrame;

  if (rel < 0 || rel > durationInFrames) {
    return null;
  }

  const enter = spring({
    frame: rel,
    fps,
    config: { damping: 14, stiffness: 190, mass: 0.7 },
  });

  const exit = interpolate(rel, [durationInFrames - 10, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const opacity = Math.min(enter, exit);
  const scale = interpolate(enter, [0, 1], [0.86, 1]);
  const translateY = interpolate(enter, [0, 1], [18, 0]);

  return (
    <div
      style={{
        position: 'absolute',
        top: `${topPercent}%`,
        left: '6%',
        right: '14%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        opacity,
        transform: `translateY(${translateY}px) scale(${scale})`,
      }}
    >
      <div
        style={{
          fontFamily: "'Montserrat ExtraBold', 'Inter', sans-serif",
          fontWeight: 800,
          fontSize: 88,
          lineHeight: 0.98,
          letterSpacing: -2,
          color: '#F4F6F8',
          textAlign: 'center',
          textShadow: '0 8px 28px rgba(0,0,0,0.85), 0 2px 6px rgba(0,0,0,0.9)',
        }}
      >
        {label}
      </div>
      {sublabel ? (
        <div
          style={{
            marginTop: 10,
            padding: '5px 16px',
            borderLeft: `4px solid ${accentColor}`,
            backgroundColor: 'rgba(11, 14, 20, 0.78)',
            fontFamily: "'Montserrat ExtraBold', 'Inter', sans-serif",
            fontWeight: 800,
            fontSize: 24,
            letterSpacing: 2.5,
            color: '#CBD5E1',
            textTransform: 'uppercase',
          }}
        >
          {sublabel}
        </div>
      ) : null}
    </div>
  );
};
