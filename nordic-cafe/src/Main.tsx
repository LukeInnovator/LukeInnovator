import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {EffectComposer, Bloom, DepthOfField, Vignette, ToneMapping, HueSaturation, BrightnessContrast, SMAA} from '@react-three/postprocessing';
import {ToneMappingMode, Effect} from 'postprocessing';
import {useMemo} from 'react';

// cinematic grade: lift-gamma-gain style split tone (teal shadows, amber highlights), soft highlight roll-off
class GradeEffect extends Effect {
  constructor() {
    super('Grade', `
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c += vec3(-0.018, 0.006, 0.03) * (1.0 - smoothstep(0.0, 0.45, l));
        c += vec3(0.035, 0.012, -0.03) * smoothstep(0.35, 1.0, l);
        c = mix(c, c * 0.86 + 0.08, smoothstep(0.7, 1.0, l));
        float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(g), c, 1.08);
        outputColor = vec4(clamp(c, 0.0, 1.0), inputColor.a);
      }`);
  }
}
import {World, camAt} from './World';
import {beatAt, isMorning} from './timeline';
import {drawOverlay} from './Overlay';

const GL_SCALE = 0.75;
// film look: glow on the lights, focus where the camera looks (soft background), warm grade, vignette
const Look: React.FC<{t: number}> = ({t}) => {
  const {l} = camAt(t), street = beatAt(t) === 0 || isMorning(t);
  const grade = useMemo(() => new GradeEffect(), []);
  return (
    <EffectComposer multisampling={0}>
      {street ? <DepthOfField target={l} focalLength={0.02} bokehScale={1.6} /> : <></>}
      <Bloom intensity={street ? 0.8 : 0.35} luminanceThreshold={street ? 0.85 : 0.92} luminanceSmoothing={0.2} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <primitive object={grade} dispose={null} />
      <HueSaturation saturation={street ? 0.1 : 0.06} />
      <BrightnessContrast brightness={street ? -0.02 : -0.05} contrast={street ? 0.1 : 0.16} />
      <Vignette offset={0.3} darkness={street ? 0.45 : 0.62} />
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
