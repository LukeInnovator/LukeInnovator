import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {World} from './World';
import {drawOverlay} from './Overlay';

export const Main: React.FC<{at?: number}> = ({at}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  const t = at ?? frame / fps;
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current?.getContext('2d'); if (c) drawOverlay(c, t); }, [t]);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <ThreeCanvas width={width} height={height} shadows camera={{fov: 50, near: 0.05, far: 200}} gl={{antialias: true}}>
        <World t={t} />
      </ThreeCanvas>
      <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute', inset: 0, width: 1080, height: 1920}} />
      {at === undefined && <Audio src={staticFile('mix.wav')} />}
    </AbsoluteFill>
  );
};
