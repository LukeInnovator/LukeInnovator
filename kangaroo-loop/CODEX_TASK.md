# Task: restyle the Kangaroo Loop Short and add a voiceover

## What exists

`kangaroo-loop/index.html` is a self-contained 9:16 HTML/CSS/JS motion-graphics animation of a 55-second YouTube Short. Open it in a browser, press F for fullscreen, then click or press Space to play. R replays, M mutes, L loops and C toggles captions. Append `?t=12` to the URL to start at 12 seconds; `window.__seek(t)` does the same from the console.

How it is built:
- A time-driven engine in `render(t)`, called each frame from `requestAnimationFrame`.
- 13 scenes are `.sc` elements with `data-s` and `data-e` start and end times in seconds. Each gets the class `.on` while it is active, and CSS transitions and animations with `--d` delays handle the entries.
- Look: stickman ink on paper. The SVG symbols are `#man`, `#fight`, `#cheer`, `#roo` (stick kangaroo), `#hat`, `#helmet` and `#plane`.
- Europe map: hand-built polygons in the `C` object, projected by `P(lon,lat)`. Camera keyframes in `KEYS` animate the SVG viewBox.
- Map kangaroos (`MR`) and the arrow are driven per frame.
- `#tag` (a PROBLEM/SOLUTION pill) is switched off: every beat in `BEATS` has `null` for its tag.
- Captions: `#cap` shows 3-word chunks with the active word highlighted. Their timing is estimated evenly across each beat's duration in `CHUNKS`.
- Sound effects are synthesized with WebAudio in `SFX` and scheduled in `Q` as `[time, name]`.

## Script (voiceover, 142 words)

| # | Time | Voiceover |
|---|------|-----------|
| 1 | 0:00–0:04 | Austria. Mountains, Mozart, 9 million chill people… and no idea what's coming. |
| 2 | 0:04–0:08 | Because 46 million kangaroos can't tell Austria from Australia. |
| 3 | 0:08–0:12 | That's five kangaroos for every Austrian. Everyone grabs boxing gloves. |
| 4 | 0:12–0:16 | And Austria actually wins. The kangaroos hop straight into Switzerland. |
| 5 | 0:16–0:20 | The Swiss do what they do best: 9 million vanish into Alpine bunkers. |
| 6 | 0:20–0:25 | Which leaves the Swiss National Bank wide open. One kick. Billions in gold. |
| 7 | 0:25–0:29 | Weirdly, they spend it on free healthcare for all of Europe. |
| 8 | 0:29–0:33 | Word spreads. Every zoo kangaroo in Europe breaks out. |
| 9 | 0:33–0:37 | Switzerland is now New Outback, and its army is marching north. |
| 10 | 0:37–0:42 | Except the road to Denmark runs through Germany. 84 million Germans get ready. |
| 11 | 0:42–0:48 | So the kangaroos offer a deal. One condition: delete der, die and das. |
| 12 | 0:48–0:52 | Germany signs on the spot. |
| 13 | 0:52–0:55 | Then the news reaches Australia. The next 46 million book a flight to… |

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

Keep the stickman characters unless the references clearly use another character style; the owner asked for stickman visuals. Keep the 13 beats and the loop ending. Never label beats as problem or solution, on screen or in the voiceover: the beats chain with varied connectors so viewers don't spot the storytelling formula.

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
