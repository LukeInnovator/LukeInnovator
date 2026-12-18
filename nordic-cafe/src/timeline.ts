import BEATS from './beats.json';
export const FPS = 30;
export const DUR = BEATS.duration + 0.4;
export const B = BEATS.beats as {start: number; end: number; pieces: {text: string; lang: string; start: number; end: number}[]}[];
export const BS = (i: number) => B[i].start;
export const BE = (i: number) => (i + 1 < B.length ? B[i + 1].start : DUR);
export const beatAt = (t: number) => { let i = B.findIndex((b, k) => t < BE(k)); return i < 0 ? B.length - 1 : i; };
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const back = (x: number) => { x = clamp(x); const s = 1.7; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
export const pop = (t: number, t0: number, d = 0.3) => (t < t0 ? 0 : back((t - t0) / d));

// word timings inside each spoken piece, weighted by letters (+ a little for punctuation pauses)
export type Word = {w: string; s: number; e: number; beat: number; lang: string};
export const WORDS: Word[] = [];
B.forEach((b, bi) => b.pieces.forEach((p) => {
  const ws = p.text.split(/\s+/);
  const wt = ws.map((w) => w.replace(/[^\p{L}\d]/gu, '').length + 1.5 + (/[.,:?!]$/.test(w) ? 2.5 : 0));
  const tot = wt.reduce((a, b) => a + b, 0); let s = p.start;
  ws.forEach((w, i) => { const d = ((p.end - p.start) * wt[i]) / tot; WORDS.push({w, s, e: s + d, beat: bi, lang: p.lang}); s += d; });
}));
// first time a word (case-insensitive, punctuation stripped) is spoken in beat bi
export const wt = (bi: number, w: string, n = 0) => {
  const hits = WORDS.filter((x) => x.beat === bi && x.w.toLowerCase().replace(/[^\p{L}\d]/gu, '') === w.toLowerCase());
  return (hits[n] || hits[0] || {s: BS(bi)}).s;
};
// captions: 1-2 words, at most 12 letters
export type Chunk = {s: number; e: number; text: string};
export const CHUNKS: Chunk[] = [];
for (let i = 0; i < WORDS.length; ) {
  const a = WORDS[i]; let txt = a.w, j = i + 1;
  if (WORDS[j] && WORDS[j].beat === a.beat && !/[.,:;?!]$/.test(a.w) && (txt + WORDS[j].w).length <= 12) { txt += ' ' + WORDS[j].w; j++; }
  CHUNKS.push({s: a.s, e: WORDS[j - 1].e + 0.12, text: txt}); i = j;
}
CHUNKS.forEach((c, i) => { if (CHUNKS[i + 1] && CHUNKS[i + 1].s < c.e) c.e = CHUNKS[i + 1].s; });

// next-morning street shot: from the start of beat 13 until the Norwegian is in the café
export const MORNING_END = wt(13, 'norwegian');
export const isMorning = (t: number) => beatAt(t) === 13 && t < MORNING_END;
