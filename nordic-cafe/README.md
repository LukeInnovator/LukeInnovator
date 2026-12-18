# A Dane, a Swede and a Norwegian walk into a café — short (1080×1920, ~61 s)

3D scenes in three.js (react-three-fiber inside Remotion), with a 2D overlay for captions and explainer cards.

- `tools/vo.py <kokoro-model-dir>`: draft voiceover with Kokoro (open TTS; model files from the kokoro-onnx GitHub release). Writes `public/vo.wav` and `src/beats.json` with the timing of every beat. To use your own recording, replace `public/vo.wav` and update the beat times in `src/beats.json`.
- `tools/mix.py`: café ambience, music loop and sound effects synced to the words. Writes `public/mix.wav`.
- `src/World.tsx`: Nyhavn, the café, the three characters, props, and one camera move per beat.
- `src/Overlay.ts`: captions, Copenhagen tag + Scandinavia map, word-for-word card, halvtreds maths, rolig/frokost cards, end card.

Render: `npm install`, then `npx remotion render src/index.ts Nordic out/nordic.mp4 --concurrency=1 --timeout=300000` (keep concurrency at 1: with 2+ workers the WebGL frame capture comes out tiled and garbled).
