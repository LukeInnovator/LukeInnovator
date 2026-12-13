// Part 1 footage for the opening split screen (0–3 s).
// Put the clip in public/ (e.g. public/uruguay.mp4) and set file; start = second in that clip where the action begins,
// focusY = vertical crop focus in % (the clip is cropped to fill the top 1080x1240 panel).
// With file: null, a drawn stand-in (kangaroos brawling on the Uruguayan beach) fills the panel.
export const UY: {file: string | null; start: number; focusY: number} = {file: null, start: 0, focusY: 50};
