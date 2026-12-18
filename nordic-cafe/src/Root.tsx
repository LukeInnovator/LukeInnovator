import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import {DUR, FPS} from './timeline';
export const Root: React.FC = () => (
  <>
    <Composition id="Nordic" component={Main} durationInFrames={Math.ceil(DUR * FPS)} fps={FPS} width={1080} height={1920} defaultProps={{}} />
    <Composition id="Nordic-still" component={Main} durationInFrames={1} fps={FPS} width={1080} height={1920} defaultProps={{at: 1}} />
  </>
);
