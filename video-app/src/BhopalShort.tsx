import React, { useMemo } from 'react';
import { Sequence } from 'remotion';
import { CinemaLayer, ShakeTrigger } from './components/CinemaLayer';
import { getLocalWordFrame, SCENES_DATA } from './utils/sync';
import { Scene1Hook } from './scenes/Scene1Hook';
import { Scene2TankCrack } from './scenes/Scene2TankCrack';
import { Scene3Barriers } from './scenes/Scene3Barriers';
import { Scene4Blowout } from './scenes/Scene4Blowout';
import { Scene5Finale } from './scenes/Scene5Finale';

const SCENE_MAP: Record<string, React.FC> = {
  scene1: Scene1Hook,
  scene2: Scene2TankCrack,
  scene3: Scene3Barriers,
  scene4: Scene4Blowout,
  scene5: Scene5Finale,
};

export const BhopalShort: React.FC = () => {
  const shakeTriggers = useMemo<ShakeTrigger[]>(() => {
    const s1 = SCENES_DATA.acts[0];
    const s2 = SCENES_DATA.acts[1];
    const s3 = SCENES_DATA.acts[2];
    const s4 = SCENES_DATA.acts[3];
    const s5 = SCENES_DATA.acts[4];

    const triggers: ShakeTrigger[] = [
      { frame: s1.startFrame + getLocalWordFrame('scene1', 'shut', 0.22), intensity: 0.7, duration: 10 },
      { frame: s2.startFrame + getLocalWordFrame('scene2', 'cracked', 0.78), intensity: 1.0, duration: 14 },
      { frame: s4.startFrame + getLocalWordFrame('scene4', 'blew', 0.25), intensity: 0.85, duration: 12 },
      { frame: s5.startFrame + getLocalWordFrame('scene5', 'one', 0.62), intensity: 1.0, duration: 15 },
    ];

    let cursor = 0;
    for (const [kw, fb] of [
      ['cooler', 0.20],
      ['dump', 0.38],
      ['scrubber', 0.54],
      ['flare', 0.68],
      ['water', 0.84],
    ] as const) {
      const f = getLocalWordFrame('scene3', kw, fb, cursor);
      cursor = f + 8;
      triggers.push({ frame: s3.startFrame + f, intensity: 0.55, duration: 8 });
    }
    return triggers;
  }, []);

  return (
    <CinemaLayer shakeTriggers={shakeTriggers}>
      {SCENES_DATA.acts.map((act) => {
        const Comp = SCENE_MAP[act.id];
        if (!Comp) return null;
        return (
          <Sequence
            key={act.id}
            from={act.startFrame}
            durationInFrames={act.durationInFrames}
            name={`Scene ${act.actNumber}: ${act.name}`}
          >
            <Comp />
          </Sequence>
        );
      })}
    </CinemaLayer>
  );
};
