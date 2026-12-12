import React from 'react';
import {Composition} from 'remotion';
import {Part2, FPS, END} from './Part2';
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Part2" component={Part2} defaultProps={{}} durationInFrames={Math.round(END * FPS)} fps={FPS} width={1080} height={1920} />
    <Composition id="Part2-still" component={Part2} defaultProps={{at: 1.5}} durationInFrames={1} fps={FPS} width={1080} height={1920} />
  </>
);
