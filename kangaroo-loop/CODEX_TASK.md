# Task: restyle the Kangaroo Loop Short and add a voiceover

## What exists

`kangaroo-loop/index.html` is a self-contained 9:16 HTML/CSS/JS motion-graphics animation of a 55-second YouTube Short. Open it in a browser, press F for fullscreen, then click or press Space to play. R replays, M mutes, L loops and C toggles captions. Append `?t=12` to the URL to start at 12 seconds; `window.__seek(t)` does the same from the console.

How it is built:
- A time-driven engine in `render(t)`, called each frame from `requestAnimationFrame`.
- 13 scenes are `.sc` elements with `data-s` and `data-e` start and end times in seconds. Each gets the class `.on` while it is active, and CSS transitions and animations with `--d` delays handle the entries.
- Look: stickman ink on paper. The SVG symbols are `#man`, `#fight`, `#cheer`, `#roo` (stick kangaroo), `#hat`, `#helmet` and `#plane`.
- Europe map: hand-built polygons in the `C` object, projected by `P(lon,lat)`. Camera keyframes in `KEYS` animate the SVG viewBox.
- Map kangaroos (`MR`) and the arrow are driven per frame.
- PROBLEM/SOLUTION tag pill: `#tag`.
- Captions: `#cap` shows 3-word chunks with the active word highlighted. Their timing is estimated evenly across each beat's duration in `CHUNKS`.
- Sound effects are synthesized with WebAudio in `SFX` and scheduled in `Q` as `[time, name]`.

## Script (voiceover, 130 words)

| # | Time | Voiceover |
|---|------|-----------|
| 1 | 0:00–0:03 | Austria. 9.2 million people. |
| 2 | 0:03–0:08 | Problem: 46 million kangaroos can't tell Austria from Australia. They book the wrong flight. |
| 3 | 0:08–0:12 | Solution: every Austrian fights five kangaroos. |
| 4 | 0:12–0:16 | Problem: Austria wins. The kangaroos flee into Switzerland. |
| 5 | 0:16–0:20 | Solution: 9 million Swiss lock themselves in Alpine bunkers. |
| 6 | 0:20–0:25 | Problem: the kangaroos kick open the Swiss National Bank. Billions in gold. |
| 7 | 0:25–0:29 | Solution: they spend it on free healthcare for all of Europe. |
| 8 | 0:29–0:33 | Problem: every zoo kangaroo in Europe breaks out to join them. |
| 9 | 0:33–0:37 | Solution: Switzerland is renamed New Outback. The army marches north. |
| 10 | 0:37–0:42 | Problem: the road to Denmark runs through Germany. 84 million Germans prepare for war. |
| 11 | 0:42–0:48 | Solution: the kangaroos offer peace. One condition: delete der, die and das. |
| 12 | 0:48–0:52 | Germany agrees on the spot. |
| 13 | 0:52–0:55 | Problem: the news reaches Australia. The next 46 million kangaroos book a flight to… |

The last line cuts off mid-word and hard-cuts to frame 1, so the Short loops seamlessly.

## Job 1: match the editing style of these reference Shorts

- https://www.youtube.com/shorts/fRiuArwaa5E
- https://www.youtube.com/shorts/i4hYq1oSXTg
- https://www.youtube.com/shorts/aD73kaL_PtY

Watch them and match the following. Note them down before editing.
- **Graphics:** map style, character style, palette, textures, labels, flags, counters.
- **Camera:** zooms, pans, whip transitions, shake, speed ramps, shot length.
- **Hooks:** what happens in the first 1–2 seconds to stop the scroll, and the pattern interrupts through the video.
- **Captions:** font, colour, outline, position, word-by-word animation.

Keep the stickman characters unless the references clearly use another character style; the owner asked for stickman visuals. Keep the 13 beats, the PROBLEM/SOLUTION rhythm and the loop ending.

## Job 2: voiceover

The owner wants a Gemini voice (Google AI Studio "Generate speech", or the Gemini TTS API). A fast, energetic Shorts-narrator read of about 55 seconds suits it; the voices Puck and Fenrir fit.

Once the audio file exists:
1. Save it as `kangaroo-loop/vo.mp3`. Play it in sync with the timeline: start it in `play()`, seek it on replay and pause it on pause.
2. Get word timestamps by forced alignment or speech-to-text. Replace the even-spacing estimate in `CHUNKS` with the real word times, and shift each beat's `data-s`/`data-e`, `KEYS`, the SFX `Q` times and the counter `data-cs` values to the real read.
3. Lower the synthesized SFX gain (`master.gain`) so the voice sits on top.

## Constraints

- The animation stays one self-contained `index.html`, plus `vo.mp3` once the voiceover exists. No build step.
- Scale with container query units (`cqw`/`cqh`) inside the 9:16 `#stage`.
- Keep the R, F, Space, M, L and C controls, the cursor hiding after 3 seconds and the hint fade.
- Before committing, check frames across the timeline with Playwright (`?t=` / `window.__seek`).
