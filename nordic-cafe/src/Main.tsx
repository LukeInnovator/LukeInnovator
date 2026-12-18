import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {EffectComposer, Bloom, DepthOfField, Vignette, ToneMapping, HueSaturation, BrightnessContrast, SMAA} from '@react-three/postprocessing';
import {ToneMappingMode} from 'postprocessing';
import {World, camAt} from './World';
import {beatAt, isMorning} from './timeline';
import {drawOverlay} from './Overlay';

const GL_SCALE = 0.75;
// film look: glow on the lights, focus where the camera looks (soft background), warm grade, vignette
const Look: React.FC<{t: number}> = ({t}) => {
  const {l} = camAt(t), street = beatAt(t) === 0 || isMorning(t);
  return (
    <EffectComposer multisampling={0}>
      {street ? <DepthOfField target={l} focalLength={0.02} bokehScale={1.6} /> : <></>}
      <Bloom intensity={street ? 0.9 : 0.6} luminanceThreshold={0.82} luminanceSmoothing={0.2} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <HueSaturation saturation={0.12} />
      <BrightnessContrast contrast={0.08} />
      <Vignette offset={0.32} darkness={0.42} />
      <SMAA />
    </EffectComposer>
  );
};
export const Main: React.FC<{at?: number}> = ({at}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  const t = at ?? frame / fps;
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current?.getContext('2d'); if (c) drawOverlay(c, t); }, [t]);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {/* 3D at 75% (software GL is the bottleneck) with post-processing; captions/cards at full res on a 2D canvas on top */}
      <ThreeCanvas width={width} height={height} dpr={GL_SCALE} shadows camera={{fov: 50, near: 0.05, far: 200}} gl={{antialias: true}}>
        <World t={t} />
        <Look t={t} />
      </ThreeCanvas>
      <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute', inset: 0, width: 1080, height: 1920}} />
      {at === undefined && <Audio src={staticFile('mix.wav')} />}
    </AbsoluteFill>
  );
};
