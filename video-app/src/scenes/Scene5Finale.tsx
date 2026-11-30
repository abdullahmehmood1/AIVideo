import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { mulberry32 } from '../utils/prng';
import { getAct, getLocalWordFrame, smoothstep } from '../utils/sync';

export const Scene5Finale: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const act = getAct('scene5');
  const progress = frame / Math.max(1, act.durationInFrames);

  const execFrame = getLocalWordFrame('scene5', 'executives', 0.34);
  const hourFrame = getLocalWordFrame('scene5', 'one', 0.62);

  // Background grid of dim white dots representing lives
  const dots = useMemo(() => {
    const rand = mulberry32(501);
    const arr: Array<{ x: number; y: number; delay: number }> = [];
    for (let i = 0; i < 220; i++) {
      arr.push({ x: 8 + rand() * 84, y: 12 + rand() * 58, delay: rand() * 0.28 });
    }
    return arr;
  }, []);

  const countT = smoothstep(0.02, 0.30, progress);
  const deadCount = Math.round(countT * 15000);

  const splitSpring = spring({
    frame: Math.max(0, frame - execFrame),
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.8 },
  });
  const punchSpring = spring({
    frame: Math.max(0, frame - hourFrame),
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.8 },
  });

  // Sweeping 1-hour analog clock hand
  const hourSweep = interpolate(punchSpring, [0, 1], [0, 30]); // 30 degrees = 1 hour on clock face
  const minSweep = interpolate(punchSpring, [0, 1], [0, 360]);

  const fadeOut = smoothstep(0.93, 1.0, progress);

  return (
    <AbsoluteFill style={{ opacity: 1 - fadeOut }}>
      {/* Dim white casualty dots */}
      {dots.map((d, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: 5,
            height: 5,
            borderRadius: '50%',
            backgroundColor: '#F8FAFC',
            opacity: progress > d.delay ? (frame >= hourFrame ? 0.14 : 0.35) : 0,
          }}
        />
      ))}

      {/* Phase 1: 15,000+ DEAD */}
      {frame < execFrame ? (
        <div style={{ position: 'absolute', top: '28%', left: '6%', right: '14%', textAlign: 'center' }}>
          <div style={{ fontSize: 92, fontWeight: 800, color: '#F8FAFC', lineHeight: 1 }}>
            {deadCount.toLocaleString()}+
          </div>
          <div
            style={{
              display: 'inline-block',
              marginTop: 12,
              padding: '6px 18px',
              backgroundColor: '#DC2626',
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: 2.5,
              color: '#F8FAFC',
            }}
          >
            DEAD
          </div>
        </div>
      ) : null}

      {/* Phase 2: Split comparison card */}
      {frame >= execFrame && frame < hourFrame ? (
        <div
          style={{
            position: 'absolute',
            top: '25%',
            left: '7%',
            right: '14%',
            display: 'flex',
            gap: 16,
            transform: `scale(${interpolate(splitSpring, [0, 1], [0.88, 1])})`,
          }}
        >
          <div style={{ flex: 1, padding: '24px 14px', backgroundColor: 'rgba(30,41,59,0.85)', borderTop: '5px solid #DC2626', textAlign: 'center' }}>
            <div style={{ fontSize: 46, fontWeight: 800, color: '#F8FAFC' }}>15,000+</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#94A3B8', marginTop: 6 }}>LIVES LOST</div>
          </div>
          <div style={{ flex: 1, padding: '24px 14px', backgroundColor: 'rgba(30,41,59,0.85)', borderTop: '5px solid #F59E0B', textAlign: 'center' }}>
            <div style={{ fontSize: 46, fontWeight: 800, color: '#F59E0B' }}>2 YEARS</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#94A3B8', marginTop: 6 }}>PRISON</div>
          </div>
        </div>
      ) : null}

      {/* Phase 3: Analog 1-hour sweep + ~1 HOUR PER LIFE LOST */}
      {frame >= hourFrame ? (
        <div
          style={{
            position: 'absolute',
            top: '18%',
            left: '6%',
            right: '14%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transform: `scale(${interpolate(punchSpring, [0, 1], [0.85, 1])})`,
          }}
        >
          <svg width="230" height="230" viewBox="0 0 230 230">
            <circle cx="115" cy="115" r="104" fill="rgba(10,13,18,0.85)" stroke="#334155" strokeWidth="6" />
            <path d="M 115 115 L 115 24 A 91 91 0 0 1 160.5 36.2 Z" fill="rgba(220, 38, 38, 0.32)" />
            {/* Minute hand */}
            <line
              x1="115"
              y1="115"
              x2="115"
              y2="34"
              stroke="#94A3B8"
              strokeWidth="4"
              strokeLinecap="round"
              transform={`rotate(${minSweep} 115 115)`}
            />
            {/* Hour hand */}
            <line
              x1="115"
              y1="115"
              x2="115"
              y2="56"
              stroke="#DC2626"
              strokeWidth="7"
              strokeLinecap="round"
              transform={`rotate(${hourSweep} 115 115)`}
            />
            <circle cx="115" cy="115" r="7" fill="#F8FAFC" />
          </svg>

          <div style={{ marginTop: 18, fontSize: 82, fontWeight: 800, color: '#F8FAFC', lineHeight: 0.98, textAlign: 'center' }}>
            ~1 HOUR
          </div>
          <div
            style={{
              marginTop: 10,
              padding: '6px 18px',
              backgroundColor: '#DC2626',
              fontSize: 25,
              fontWeight: 800,
              letterSpacing: 2.5,
              color: '#F8FAFC',
            }}
          >
            PER LIFE LOST
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
