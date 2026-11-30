import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { SCENES_DATA } from './utils/sync';
import { Act1Warning } from './scenes/Act1Warning';
import { Act2TankCutaway } from './scenes/Act2TankCutaway';
import { Act3WaterIngress } from './scenes/Act3WaterIngress';
import { Act4ClockFracture } from './scenes/Act4ClockFracture';
import { Act5DeadLocks } from './scenes/Act5DeadLocks';
import { Act6SilentCloud } from './scenes/Act6SilentCloud';
import { Act7HumanCost } from './scenes/Act7HumanCost';
import { Act8Outro } from './scenes/Act8Outro';

const ACT_COMPONENTS: Record<string, React.FC> = {
  act1: Act1Warning,
  act2: Act2TankCutaway,
  act3: Act3WaterIngress,
  act4: Act4ClockFracture,
  act5: Act5DeadLocks,
  act6: Act6SilentCloud,
  act7: Act7HumanCost,
  act8: Act8Outro,
};

export const BhopalShort: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0E14' }}>
      {SCENES_DATA.acts.map((act) => {
        const SceneComponent = ACT_COMPONENTS[act.id];
        if (!SceneComponent) return null;
        return (
          <Sequence
            key={act.id}
            from={act.startFrame}
            durationInFrames={act.durationInFrames}
            name={`Act ${act.actNumber}: ${act.name}`}
          >
            <SceneComponent />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
