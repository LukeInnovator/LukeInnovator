import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {World} from './World';
import {drawOverlay} from './Overlay';

const GL_SCALE = 0.75;
export const Main: React.FC<{at?: number}> = ({at}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  const t = at ?? frame / fps;
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current?.getContext('2d'); if (c) drawOverlay(c, t); }, [t]);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {/* 3D layer at 75% size, scaled up: the software GL renderer is the bottleneck; captions/cards stay full-res */}
      <div style={{position: 'absolute', left: 0, top: 0, width: width * GL_SCALE, height: height * GL_SCALE, transform: `scale(${1 / GL_SCALE})`, transformOrigin: '0 0'}}>
        <ThreeCanvas width={width * GL_SCALE} height={height * GL_SCALE} shadows camera={{fov: 50, near: 0.05, far: 200}} gl={{antialias: true}}>
          <World t={t} />
        </ThreeCanvas>
      </div>
      <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute', inset: 0, width: 1080, height: 1920}} />
      {at === undefined && <Audio src={staticFile('mix.wav')} />}
    </AbsoluteFill>
  );
};
