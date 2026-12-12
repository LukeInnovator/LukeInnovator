# Kangaroo Loop Part 2 (anime 2.5D)

Painted backdrops from the Code Frames anime-scenes engine (`src/anime/`, MIT), flat ink characters
(`src/characters.js`), props (`src/props.js`) and word-timed captions, on the voiceover's clock (`src/Part2.tsx`).

    npm install
    python3 tools/mix.py                    # voiceover + sound effects -> public/part2-mix.wav
    npx remotion still src/index.ts Part2-still out/s.png --props='{"at":12}'
    npx remotion render src/index.ts Part2 out/part2.mp4 --concurrency=2

Chromium comes from `remotion.config.ts` (`/opt/pw-browsers/chromium`); change it for another machine.
