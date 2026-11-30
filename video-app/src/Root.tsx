import React from 'react';
import { Composition, staticFile } from 'remotion';
import { BhopalShort } from './BhopalShort';
import { SCENES_DATA } from './utils/sync';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <style>
        {`
          @font-face {
            font-family: 'Montserrat ExtraBold';
            src: url('${staticFile('fonts/Montserrat-ExtraBold.ttf')}') format('truetype');
            font-weight: 800;
            font-style: normal;
          }
        `}
      </style>
      <Composition
        id="BhopalShort"
        component={BhopalShort}
        durationInFrames={SCENES_DATA.totalFrames}
        fps={SCENES_DATA.fps}
        width={SCENES_DATA.width}
        height={SCENES_DATA.height}
      />
    </>
  );
};
