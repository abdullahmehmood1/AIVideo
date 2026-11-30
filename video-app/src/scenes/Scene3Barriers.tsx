import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getAct, getLocalWordFrame } from '../utils/sync';

const BARRIERS = [
  { num: '01', name: 'COOLER', status: 'OFF — COST CUT', word: 'cooler', fallback: 0.20 },
  { num: '02', name: 'DUMP TANK', status: 'ALREADY FULL', word: 'dump', fallback: 0.38 },
  { num: '03', name: 'SCRUBBER', status: 'OFFLINE', word: 'scrubber', fallback: 0.54 },
  { num: '04', name: 'FLARE TOWER', status: 'PIPE MISSING', word: 'flare', fallback: 0.68 },
  { num: '05', name: 'WATER SPRAYS', status: 'OUT OF REACH', word: 'water', fallback: 0.84 },
];

export const Scene3Barriers: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const triggerFrames = useMemo(() => {
    let cursor = 0;
    return BARRIERS.map((b) => {
      const f = getLocalWordFrame('scene3', b.word, b.fallback, cursor);
      cursor = f + 8;
      return f;
    });
  }, []);

  const activeIdx = Math.max(0, triggerFrames.reduce((acc, f, i) => (frame >= f ? i : acc), -1));
  const anyTriggered = frame >= triggerFrames[0];
  const activeBarrier = BARRIERS[activeIdx];
  const beatSpring = spring({
    frame: Math.max(0, frame - triggerFrames[activeIdx]),
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.8 },
  });

  const failedCount = triggerFrames.filter((f) => frame >= f).length;

  return (
    <AbsoluteFill style={{ padding: '12% 14% 28% 7%', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid rgba(148,163,184,0.35)', paddingBottom: 10 }}>
        <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: 2, color: '#F8FAFC' }}>
          SAFETY BARRIERS
        </span>
        <span style={{ padding: '4px 12px', backgroundColor: '#DC2626', color: '#F8FAFC', fontSize: 22, fontWeight: 800 }}>
          {5 - failedCount}/5 ONLINE
        </span>
      </div>

      {/* Upper Animated Schematic Box */}
      <div
        style={{
          height: 290,
          backgroundColor: 'rgba(30, 41, 59, 0.55)',
          border: '2px solid rgba(148, 163, 184, 0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '18px 26px',
          transform: `scale(${anyTriggered ? interpolate(beatSpring, [0, 1], [0.94, 1]) : 1})`,
        }}
      >
        <svg width="240" height="220" viewBox="0 0 240 220">
          {activeIdx === 0 && (
            <g>
              <path d="M 40 60 L 200 60 M 40 110 L 200 110 M 40 160 L 200 160" stroke="#38BDF8" strokeWidth="10" strokeLinecap="round" opacity="0.35" />
              <line x1="45" y1="35" x2="195" y2="185" stroke="#DC2626" strokeWidth="12" />
            </g>
          )}
          {activeIdx === 1 && (
            <g>
              <rect x="45" y="40" width="150" height="145" rx="14" fill="none" stroke="#94A3B8" strokeWidth="6" />
              <rect x="51" y="65" width="138" height="114" rx="8" fill="#F59E0B" opacity="0.85" />
            </g>
          )}
          {activeIdx === 2 && (
            <g>
              <rect x="90" y="35" width="60" height="150" fill="#1E293B" stroke="#94A3B8" strokeWidth="5" />
              <path d="M 20 155 Q 60 155 60 110 L 60 55 Q 60 25 110 25 L 210 25" fill="none" stroke="#F59E0B" strokeWidth="10" strokeDasharray="16 8" />
            </g>
          )}
          {activeIdx === 3 && (
            <g>
              <rect x="102" y="130" width="36" height="65" fill="#475569" />
              <rect x="102" y="30" width="36" height="55" fill="#475569" />
              <rect x="94" y="88" width="52" height="38" fill="none" stroke="#DC2626" strokeWidth="5" strokeDasharray="8 6" />
            </g>
          )}
          {activeIdx === 4 && (
            <g>
              {/* 10M cyan spray vs 30M toxic plume bar chart */}
              <rect x="45" y="135" width="55" height="65" fill="#38BDF8" />
              <text x="72" y="122" textAnchor="middle" fill="#38BDF8" fontSize="22" fontWeight="800">10M</text>
              <rect x="135" y="25" width="55" height="175" fill="#DC2626" />
              <text x="162" y="18" textAnchor="middle" fill="#F59E0B" fontSize="22" fontWeight="800">30M</text>
            </g>
          )}
        </svg>

        <div style={{ flex: 1, paddingLeft: 24 }}>
          <div style={{ fontSize: 22, color: '#94A3B8', fontWeight: 800, letterSpacing: 2 }}>
            BARRIER {activeBarrier.num}
          </div>
          <div style={{ fontSize: 40, color: '#F8FAFC', fontWeight: 800, lineHeight: 1.1, marginTop: 4 }}>
            {activeBarrier.name}
          </div>
          <div
            style={{
              display: 'inline-block',
              marginTop: 12,
              padding: '6px 14px',
              backgroundColor: '#DC2626',
              color: '#F8FAFC',
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: 1.5,
            }}
          >
            FAILED: {activeBarrier.status}
          </div>
        </div>
      </div>

      {/* 5-Row Tactical Status Board */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {BARRIERS.map((b, idx) => {
          const failed = frame >= triggerFrames[idx];
          const isCurrent = idx === activeIdx && anyTriggered;
          return (
            <div
              key={b.num}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 16px',
                backgroundColor: isCurrent ? 'rgba(220, 38, 38, 0.25)' : 'rgba(30, 41, 59, 0.5)',
                borderLeft: `5px solid ${failed ? '#DC2626' : '#475569'}`,
              }}
            >
              <span style={{ fontSize: 23, fontWeight: 800, color: '#F8FAFC' }}>
                {b.num} &nbsp; {b.name}
              </span>
              <span
                style={{
                  padding: '4px 10px',
                  backgroundColor: failed ? '#DC2626' : '#334155',
                  color: '#F8FAFC',
                  fontSize: 17,
                  fontWeight: 800,
                  letterSpacing: 1.2,
                }}
              >
                {failed ? b.status : 'STANDBY'}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
