// Kangaroo Loop Part 2: "You Survived Uruguay — Then Kangaroos Booked the Wrong Flight".
// Painted anime backdrops (Code Frames engine) + flat ink characters + word-timed captions, on the voiceover's clock.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {UY} from './uruguay';
import {drawBackdrop} from './backdrops';
import {drawPerson, drawRoo} from './characters';
import * as P from './props';
import WORDS from './words.json';

export const FPS = 30, END = 60.0;
const LINES = [
  "You survived Uruguay because kangaroos couldn't cross the ocean.",
  'Bad news: they just learned how to book flights.',
  "Plot twist— this time, you're one of 50 million kangaroos.",
  "You still can't read a map, so you see Austria, read Australia, and invade the wrong country.",
  'Mountains, Mozart, 9 million confused people.',
  'Five of you for every Austrian. You grab boxing gloves for an easy win—',
  'until Austrians retreat up the Alps and trigger tactical yodeling avalanches.',
  'Austria wins, so you hop to Switzerland.',
  "You expect a fight, but the entire population vanishes into Switzerland's 370,000 nuclear bunkers.",
  "Nobody's home, so you kick open the National Bank and find billions in gold.",
  "You don't buy carrots; you buy free healthcare for Europe.",
  'Word spreads. Every zoo kangaroo breaks out, turning Switzerland into New Outback.',
  'Next stop: Denmark— until 84 million Germans block the road with pure bureaucracy.',
  'So you offer one deal: delete der, die, and das. Germany signs.',
  'Then Australia hears the news, and the rest of the mob books a ticket to...',
];
const W_ = WORDS as [string, number, number][][];
const L0 = W_.map((l) => l[0][1]);
const LS = (i: number) => L0[i], LE = (i: number) => (i + 1 < L0.length ? L0[i + 1] : END);
// time of a spoken word in line i (n-th occurrence)
const wt = (i: number, w: string, n = 0) => { const hits = W_[i].filter((x) => x[0] === w); return (hits[n] || hits[0] || W_[i][0])[1]; };

// ---- easing ----
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
const back = (x: number) => { x = clamp(x); const s = 1.7; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const pop = (t: number, t0: number, d = 0.32) => (t < t0 ? 0 : back((t - t0) / d));

// ---- characters on the frame ----
type C2 = CanvasRenderingContext2D;
function fig(c: C2, kind: 'man' | 'roo', opts: any, x: number, foot: number, h: number, o: {flip?: boolean; k?: number; bob?: number; t?: number} = {}) {
  const k = o.k ?? 1; if (k <= 0) return;
  const s = (h / 800) * k, bob = o.bob ?? 0;
  P.shadow(c, x, foot + 4, h * 0.2 * k);
  c.save(); c.translate(x, foot - bob); c.scale(o.flip ? -s : s, s); c.translate(-200, -780);
  if (kind === 'roo') drawRoo(c, opts); else drawPerson(c, opts);
  c.restore();
}
const breathe = (t: number, ph = 0) => 4 * Math.sin(t * 2.2 + ph);
const hop = (t: number, ph = 0, a = 60) => a * Math.abs(Math.sin(t * 5 + ph));

function counter(c: C2, t: number, t0: number, value: number, label: string) {
  if (t < t0) return;
  const p = clamp((t - t0) / 0.9), v = Math.round(value * (1 - Math.pow(1 - p, 3)));
  const k = pop(t, t0, 0.3);
  c.save(); c.translate(540, 450); c.scale(k, k);
  P.text(c, v.toLocaleString('en-US'), 0, 0, 112, '#ffffff', '#1d1b1a', 20);
  if (label) P.text(c, label, 0, 84, 44, '#ffe27a', '#1d1b1a', 11);
  c.restore();
}

// ---- captions: 1-2 words, white with a dark outline, like the reference Shorts ----
type Chunk = {s: number; e: number; text: string};
const CHUNKS: Chunk[] = [];
LINES.forEach((line, li) => {
  const ws = line.split(/\s+/), al = W_[li], n = ws.length;
  const times = ws.map((_, i) => al[Math.floor((i * al.length) / n)][1]);
  for (let i = 0; i < n; ) {
    let txt = ws[i]; const s = times[i]; let j = i + 1;
    if (j < n && !/[.,:;—…?!]$/.test(ws[i]) && (txt + ws[j]).length <= 11) { txt += ' ' + ws[j]; j++; }
    CHUNKS.push({s, e: j < n ? times[j] : LE(li), text: txt});
    i = j;
  }
});
CHUNKS.forEach((c, i) => { if (CHUNKS[i + 1] && CHUNKS[i + 1].s < c.e) c.e = CHUNKS[i + 1].s; c.e = Math.min(c.e, c.s + 1.6); });
function captions(c: C2, t: number, y = 735) {
  const ch = CHUNKS.find((x) => t >= x.s && t < x.e); if (!ch) return;
  const k = 1 + 0.08 * Math.sin(Math.PI * clamp((t - ch.s) / 0.14));
  c.save(); c.translate(540, y); c.scale(k, k);
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 5;
  P.text(c, ch.text.replace(/—$/, ''), 0, 0, 60, '#ffffff', '#141210', 12);
  c.restore();
}

// ---- the scenes ----
type Scene = {bg: string; cx: number; dx?: number; zoom?: number; draw: (c: C2, t: number, u: number, d: number) => void};
const GROUND = 1765, MID = 1590;
const AUS = {hat: 'alpine', shirt: '#2f7d5b'}, SWISS = {shirt: '#c9372c'}, GER = {hat: 'official', shirt: '#4a5568', extras: {glasses: true, tie: true}};

const SCENES: Scene[] = [
  { // 1 Uruguay beach: the gaucho from Part 1 is safe, a kangaroo fails to swim the ocean
    bg: 'beach', cx: 1180, dx: -40, draw(c, t) {
      P.flag(c, 'uy', 90, 1180, 1.05, t * 3);
      // kangaroo out in the waves, sinking on "ocean"
      const sink = ease((t - wt(0, 'ocean')) / 0.8), wy = 1395;
      c.save(); c.beginPath(); c.rect(0, 0, 1080, wy + 6 * Math.sin(t * 3)); c.clip();
      fig(c, 'roo', {mood: sink > 0.3 ? 'shock' : 'bored', pose: 'cheer'}, 840, wy + 160 + 230 * sink + 10 * Math.sin(t * 2.6), 330);
      c.restore();
      fig(c, 'man', {hat: 'beret', shirt: '#cfd8e3', mood: 'smug', look: 1, extras: {mustache: true}}, 400, GROUND, 560, {bob: breathe(t)});
    }},
  { // 2 the bad news: a kangaroo books a flight online
    bg: 'outback', cx: 1350, dx: 30, draw(c, t) {
      const hi = t > wt(1, 'flights') ? 1 : -1;
      fig(c, 'roo', {pose: 'type', mood: 'smug'}, 360, GROUND, 760, {bob: breathe(t)});
      P.laptop(c, 720, 1780, 1.25 * pop(t, LS(1) + 0.15), ['BOOK A FLIGHT', 'FROM  Sydney', 'TO  ???'], hi > 0 ? 2 : -1);
    }},
  { // 3 plot twist: you are one of 50 million kangaroos
    bg: 'outback', cx: 760, dx: 40, draw(c, t) {
      const t0 = wt(2, 'fifty');
      for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {
        const k = pop(t, t0 - 0.6 + (row * 7 + i) * 0.03), x = 60 + i * 160 + (row % 2) * 80, y = 1330 + row * 70;
        fig(c, 'roo', {mood: 'bored'}, x, y, 200 + row * 60, {k, bob: hop(t, i + row * 3, 18)});
      }
      fig(c, 'roo', {mood: 'shock', pose: 'stand'}, 540, GROUND, 720, {bob: breathe(t)});
      if (t > LS(2) + 1.1) { P.text(c, 'YOU', 540, 940, 72, '#ffe27a', '#141210', 14); P.poly(c, [[520, 990], [560, 990], [540, 1030]], '#ffe27a', 5); }
      counter(c, t, t0, 50000000, 'KANGAROOS');
    }},
  { // 4 can't read a map: Austria, Australia, wrong country
    bg: 'alps', cx: 1060, dx: 40, draw(c, t) {
      P.signpost(c, 820, 1720, [
        {label: 'AUSTRALIA', color: '#f2c14e', dir: -1, tilt: -0.05},
        {label: 'AUSTRIA', color: '#e8eef5', dir: 1, tilt: 0.04},
      ], 0.95);
      const flyT = wt(3, 'invade');
      if (t > flyT - 0.3) P.plane(c, -300 + (t - flyT + 0.3) * 760, 520 - (t - flyT) * 40, 0.9);
      fig(c, 'roo', {mood: t > wt(3, 'australia') ? 'smug' : 'bored', pose: 'point'}, 330, GROUND, 740, {bob: breathe(t)});
      P.mapPaper(c, 520, 1430, 0.9, Math.PI + 0.15 * Math.sin(t * 2));
    }},
  { // 5 Austria: mountains, Mozart, 9 million confused people
    bg: 'alps', cx: 1040, dx: -30, draw(c, t) {
      P.flag(c, 'at', 880, 1240, 0.95, t * 3);
      const x = [210, 540, 860], h = [600, 700, 600];
      x.forEach((xx, i) => fig(c, 'man', {...AUS, mood: t > wt(4, 'confused') ? 'shock' : 'bored', look: i === 2 ? -1 : 1, pose: i === 1 ? 'shrug' : 'stand'}, xx, GROUND - (i === 1 ? 0 : 60), h[i], {k: pop(t, LS(4) + i * 0.12), bob: breathe(t, i)}));
      if (t > wt(4, 'confused')) for (let i = 0; i < 3; i++) P.text(c, '?', x[i] + 70, 1030 + (i === 1 ? -60 : 0) - 10 * Math.sin(t * 4 + i), 110, '#ffffff', '#141210', 16);
      counter(c, t, wt(4, 'nine'), 9000000, 'CONFUSED AUSTRIANS');
    }},
  { // 6 five of you for every Austrian; boxing gloves
    bg: 'alps', cx: 1120, dx: -30, draw(c, t) {
      const gl = t > wt(5, 'grab');
      fig(c, 'man', {...AUS, mood: gl ? 'shock' : 'bored', look: 1}, 190, GROUND, 640, {bob: breathe(t)});
      for (let i = 0; i < 5; i++) fig(c, 'roo', {mood: 'angry', pose: gl ? 'fight' : 'stand', extras: {gloves: gl}}, 500 + (i % 3) * 200 + (i > 2 ? 100 : 0), (i > 2 ? GROUND : MID + 20), i > 2 ? 520 : 400,
        {flip: true, k: pop(t, LS(5) + i * 0.1), bob: gl ? hop(t, i, 22) : 0});
      P.text(c, '5 VS 1', 540, 450, 120, '#ffffff', '#141210', 22);
    }},
  { // 7 the Austrians retreat up the Alps and yodel down an avalanche
    bg: 'alps', cx: 980, dx: 0, draw(c, t) {
      const av = wt(6, 'avalanches'), up = ease((t - LS(6)) / 1.4);
      fig(c, 'man', {...AUS, mood: 'smug', pose: 'cheer'}, 300 + 100 * up, 1360 - 140 * up, 300 - 100 * up);
      if (t > wt(6, 'yodeling') - 0.4) P.notes(c, 360, 1150, t);
      fig(c, 'roo', {mood: t > av ? 'shock' : 'angry', extras: {gloves: true}}, 700, GROUND, 600, {flip: true, bob: breathe(t)});
      // avalanche: a churning white wall pouring down from the upper left
      const p = ease((t - av + 0.2) / 1.6);
      if (p > 0) {
        c.save(); c.filter = 'blur(2px)';
        for (let i = 0; i < 70; i++) {
          const a = i * 2.4, rr = 90 + (i % 7) * 26, fx = -400 + p * 1700 + Math.cos(a) * 260 - i * 6, fy = 900 + p * 900 + Math.sin(a) * 200 - i * 4;
          c.fillStyle = i % 3 ? '#ffffff' : '#e3ecf6'; c.beginPath(); c.arc(fx, fy, rr, 0, 7); c.fill();
        }
        c.restore();
      }
    }},
  { // 8 Austria wins, hop to Switzerland
    bg: 'alps', cx: 1100, dx: 60, draw(c, t) {
      P.signpost(c, 700, 1700, [{label: 'SWITZERLAND', color: '#e8eef5', dir: 1}], 0.8);
      P.flag(c, 'ch', 920, 1060, 0.7, t * 3);
      const u = (t - LS(7)) / (LE(7) - LS(7));
      fig(c, 'roo', {mood: 'smug'}, 120 + 520 * u, GROUND, 620, {bob: hop(t, 0, 90)});
      fig(c, 'man', {...AUS, mood: 'happy', pose: 'cheer'}, 160, MID - 40, 380);
    }},
  { // 9 the Swiss vanish into 370,000 nuclear bunkers
    bg: 'alps', cx: 1060, dx: 30, draw(c, t) {
      const shut = ease((t - wt(8, 'bunkers')) / 0.6);
      P.bunker(c, 620, 1500, 0.95, 1 - shut);
      for (let i = 0; i < 4; i++) {
        const run = clamp((t - wt(8, 'vanishes') - i * 0.25) / 1.2);
        if (run < 1) fig(c, 'man', {...SWISS, mood: 'shock', pose: 'walk', look: -1, extras: {step: t * 9 + i}}, 1100 - 480 * run, 1500, 380 - 120 * run, {k: 1 - ease((run - 0.85) / 0.15)});
      }
      fig(c, 'roo', {mood: t > wt(8, 'but') ? 'bored' : 'angry', pose: t > wt(8, 'but') ? 'stand' : 'fight', extras: {gloves: true}}, 220, GROUND, 640, {bob: breathe(t)});
      counter(c, t, wt(8, 'three'), 370000, 'NUCLEAR BUNKERS');
    }},
  { // 10 nobody's home: kick open the National Bank, billions in gold
    bg: 'alps', cx: 1420, dx: -30, draw(c, t) {
      const kick = clamp((t - wt(9, 'kick')) / 0.5), g = wt(9, 'gold');
      P.bank(c, 600, 1560, 0.92, kick);
      if (t > g - 0.2) { P.goldPile(c, 690, 1770, 0.95 * pop(t, g - 0.2), 4); for (let i = 0; i < 8; i++) { const a = t * 3 + i; P.text(c, '✦', 690 + Math.cos(a * 1.3 + i) * 240, 1560 + Math.sin(a + i * 2) * 120, 50, '#fff7c2', null, 0); } }
      fig(c, 'roo', {mood: t > g ? 'happy' : 'angry', pose: t > wt(9, 'kick') && t < wt(9, 'kick') + 0.6 ? 'fight' : 'stand'}, 230, GROUND, 680, {bob: breathe(t)});
    }},
  { // 11 no carrots: free healthcare for Europe
    bg: 'meadow', cx: 700, dx: 40, draw(c, t) {
      const hc = wt(10, 'healthcare');
      if (t < hc) { P.carrot(c, 640, 1250, 2.2 * pop(t, wt(10, 'carrots') - 0.2)); P.crossOut(c, 640, 1250, 170, clamp((t - wt(10, 'carrots') - 0.2) / 0.4)); }
      else P.clinic(c, 640, 1600, 0.95 * pop(t, hc));
      fig(c, 'roo', {mood: 'happy', pose: t > hc ? 'cheer' : 'stand'}, 230, GROUND, 660, {bob: breathe(t)});
      if (t > hc + 0.3) [700, 900].forEach((x, i) => fig(c, 'man', {shirt: ['#e4a83c', '#3b7dd8'][i], mood: 'happy', pose: 'cheer', look: -1}, x, GROUND, 520, {k: pop(t, hc + 0.3 + i * 0.12), bob: hop(t, i, 24)}));
    }},
  { // 12 every zoo kangaroo breaks out: Switzerland becomes New Outback
    bg: 'alps', cx: 980, dx: 20, draw(c, t) {
      const open = ease((t - wt(11, 'breaks')) / 0.5);
      P.zooGate(c, 560, 1620, 0.85, open);
      for (let i = 0; i < 6; i++) {
        const go = clamp((t - wt(11, 'breaks') - i * 0.22) / 1.6);
        if (go > 0) fig(c, 'roo', {mood: 'happy'}, 560 + (i % 2 ? 1 : -1) * 520 * go, 1640 + 120 * go, 260 + 300 * go, {bob: hop(t, i, 50), flip: i % 2 === 0});
      }
      const no = wt(11, 'new');
      if (t > no - 0.2) { const k = pop(t, no - 0.2); c.save(); c.translate(540, 470); c.rotate(-0.06); c.scale(k, k);
        P.rrect(c, -380, -90, 760, 180, 26, '#c9532a', 8); P.text(c, 'NEW OUTBACK', 0, 4, 100, '#fff4dd', null, 0); c.restore(); }
    }},
  { // 13 next stop Denmark, until 84 million Germans block the road with bureaucracy
    bg: 'meadow', cx: 560, dx: 40, draw(c, t) {
      const br = wt(12, 'bureaucracy');
      P.barrier(c, 420, 1700, 0.95 * pop(t, wt(12, 'block') - 0.3));
      for (let i = 0; i < 3; i++) fig(c, 'man', {...GER, mood: 'bored', pose: 'carry', look: -1, extras: {...GER.extras, papers: true}}, 690 + i * 150, i === 1 ? GROUND : MID + 40, i === 1 ? 600 : 470, {k: pop(t, wt(12, 'germans') - 0.3 + i * 0.12)});
      for (let i = 0; i < 2; i++) P.paperStack(c, 960 + i * 90, 1900, 0.9, 8 + i * 4);
      fig(c, 'roo', {mood: t > br ? 'shock' : 'smug'}, 170, GROUND, 600, {bob: t < wt(12, 'until') ? hop(t, 0, 60) : breathe(t)});
      counter(c, t, wt(12, 'eighty'), 84000000, 'GERMANS');
      P.stamp(c, 540, 860, 1, 'DENIED', clamp((t - br - 0.25) / 0.6));
    }},
  { // 14 one deal: delete der, die and das. Germany signs.
    bg: 'meadow', cx: 1140, dx: -30, draw(c, t) {
      P.flag(c, 'de', 930, 1230, 0.8, t * 3);
      const s0 = wt(13, 'dare') - 0.1, s1 = wt(13, 'das') + 0.3, sg = wt(13, 'signs');
      fig(c, 'man', {...GER, mood: t > sg ? 'happy' : 'bored', pose: t > sg - 0.4 ? 'sign' : 'stand', look: 1}, 250, GROUND, 640);
      fig(c, 'roo', {mood: 'smug', pose: 'point'}, 860, GROUND, 640, {flip: true});
      P.table(c, 560, 1790, 0.75);
      P.treaty(c, 560, 1610, 1.0, clamp((t - s0) / (s1 - s0)), clamp((t - sg) / 0.5));
      if (t > sg + 0.3) { const k = pop(t, sg + 0.3); c.save(); c.translate(540, 520); c.scale(k, k); P.text(c, 'JA!', 0, 0, 170, '#ffce00', '#141210', 24); c.restore(); }
    }},
  { // 15 Australia hears the news; the rest of the mob books a ticket to... (Part 3 card)
    bg: 'outback', cx: 1000, dx: 40, draw(c, t) {
      for (let i = 0; i < 6; i++) fig(c, 'roo', {mood: 'smug'}, 120 + i * 170, 1430, 230, {bob: hop(t, i * 1.7, 16)});
      fig(c, 'roo', {mood: t > wt(14, 'news') ? 'shock' : 'bored', pose: 'type'}, 330, GROUND, 680, {bob: breathe(t)});
      P.phone(c, 560, 1500, 1.6 * pop(t, wt(14, 'books') - 0.2));
      const pl = wt(14, 'ticket');
      if (t > pl) P.plane(c, 1250 - (t - pl) * 520, 640 - (t - pl) * 70, 0.85, -1);
      P.ctaCard(c, 540, 560, clamp((t - (LE(14) - 3.1)) / 0.5));
    }},
];


// ---- geography: where each line happens. Europe scenes get the inset map with the route so far. ----
const CITY = {AT: [14.2, 47.6], CH: [8.2, 46.8], DE: [10.2, 51.2], DK: [9.5, 56.2]};
const lerp2 = (a: number[], b: number[], u: number) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
function geography(c: C2, i: number, t: number, u: number, d: number) {
  const tag = ({0: 'URUGUAY', 1: 'AUSTRALIA', 2: 'AUSTRALIA', 14: 'AUSTRALIA'} as any)[i];
  if (tag) { P.placeTag(c, tag, 1040, 70); return; }
  let lit = 'AT', roo = CITY.AT, trail = [CITY.AT];
  const v = ease(u / Math.max(0.5, d * 0.8));
  if (i === 3) { roo = CITY.AT; trail = [CITY.AT]; }
  else if (i === 7) { const p = lerp2(CITY.AT, CITY.CH, v); lit = v > 0.6 ? 'CH' : 'AT'; roo = p; trail = [CITY.AT, p]; }
  else if (i >= 8 && i <= 11) { lit = 'CH'; roo = CITY.CH; trail = [CITY.AT, CITY.CH]; }
  else if (i === 12) { // heading north for Denmark, stopped in Germany
    const p = lerp2(CITY.CH, CITY.DE, v); lit = v > 0.5 ? 'DE' : 'CH'; roo = p; trail = [CITY.AT, CITY.CH, p];
    if (u < 1.2) { lit = 'DK'; }
  } else if (i === 13) { lit = 'DE'; roo = CITY.DE; trail = [CITY.AT, CITY.CH, CITY.DE]; }
  P.europeMap(c, 790, 70, 250, 172, lit, roo, trail, t, clamp(u / 0.25));
}


// ---- opening split screen: big top panel = Part 1 chaos in Uruguay, small bottom panel = the survivor now ----
export const SPLIT_Y = 1240;
let off: HTMLCanvasElement | null = null;
function uruguayChaos(c: C2, t: number) { // stand-in for the Part 1 footage when no clip is set
  const sh = 9 * Math.sin(t * 37) * Math.sin(t * 11);
  c.save(); c.beginPath(); c.rect(0, 0, 1080, SPLIT_Y); c.clip(); c.translate(sh, -560 + sh * 0.6);
  drawBackdrop(c, 'beach', 4.3 + t * 0.95, 1180 - 40 * t, 1.06);
  const G = 1760;
  [[150, 0], [760, 1.7], [470, 3.1]].forEach(([x, ph], k) => {
    const hit = Math.sin(t * 7 + ph) > 0.4;
    fig(c, 'man', {hat: k === 1 ? 'cap' : 'beret', shirt: ['#cfd8e3', '#7fb3e6', '#e8e2d4'][k], mood: 'shock', pose: hit ? 'fight' : 'shrug'}, x + 70 * Math.sin(t * 2 + ph), G - (k === 2 ? 90 : 0), 430, {flip: k === 1});
    fig(c, 'roo', {pose: 'fight', mood: 'angry', extras: {gloves: true}}, x + 210 + 50 * Math.sin(t * 4 + ph), G + 20 - (k === 2 ? 90 : 0), 520, {bob: hop(t, ph, 70), flip: true});
    if (hit) { c.save(); c.translate(x + 120, G - 330); c.rotate(t * 3 + k); P.poly(c, Array.from({length: 16}, (_, j) => { const r = j % 2 ? 26 : 62; const a = (j / 16) * 6.283; return [r * Math.cos(a), r * Math.sin(a)]; }), '#ffd23f', 5); c.restore(); }
  });
  for (let j = 0; j < 9; j++) { const a = (t * 0.7 + j * 0.37) % 1; c.globalAlpha = 0.5 * (1 - a); c.beginPath(); c.arc(80 + j * 115, G - 20 - a * 160, 30 + a * 90, 0, 7); c.fillStyle = '#e9d9b6'; c.fill(); }
  c.restore();
}
function splitOpening(c: C2, t: number) {
  if (!off) { off = document.createElement('canvas'); off.width = 1080; off.height = 1920; }
  const o = off.getContext('2d')!; o.setTransform(1, 0, 0, 1, 0, 0);
  drawBackdrop(o, 'beach', 4.3 + t * 0.95, 1180 - 40 * t / 3, 1 + 0.045 * ease(t / 3));
  o.save(); SCENES[0].draw(o, t, t, 3); o.restore();
  c.clearRect(0, 0, 1080, 1920);
  if (!UY.file) uruguayChaos(c, t);
  else { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, 1080, SPLIT_Y); } // keep footage readable under the labels
  c.drawImage(off, 0, 1110, 1080, 1920 - SPLIT_Y, 0, SPLIT_Y, 1080, 1920 - SPLIT_Y);
  // seam + labels
  c.fillStyle = '#ffffff'; c.fillRect(0, SPLIT_Y - 6, 1080, 12);
  const k = pop(t, 0.05, 0.3);
  c.save(); c.translate(940, 175); c.scale(k, k); c.rotate(-0.05);
  P.rrect(c, -110, -38, 220, 76, 14, '#e0302b', 0); P.text(c, 'PART 1', 0, 2, 42, '#fff', null, 0); c.restore();
  if (Math.floor(t * 2) % 2 === 0) { c.beginPath(); c.arc(70, 190, 14, 0, 7); c.fillStyle = '#e0302b'; c.fill(); }
  P.text(c, 'URUGUAY', 98, 192, 38, '#ffffff', '#1d1b1a', 8, 900, 'left');
  P.text(c, 'NOW', 1010, SPLIT_Y + 60, 34, '#ffe27a', '#1d1b1a', 8, 900, 'right');
}

export function drawFrame(c: C2, t: number) {
  let i = L0.findLastIndex((s) => s <= t); if (i < 0) i = 0;
  const sc = SCENES[i], u = t - LS(i), d = LE(i) - LS(i);
  // backdrop: engine time stays inside the gust arc (no truck); window drifts for a slow 2.5D camera move
  const th = 4.3 + (u % 7) * 0.95;
  let kind = sc.bg;
  if (i === 11 && t > wt(11, 'turning')) kind = 'outback';  // Switzerland turns into New Outback
  if (i === 0) splitOpening(c, t);
  else {
    drawBackdrop(c, kind, th, sc.cx + (sc.dx ?? 0) * (u / d) * 2, 1 + 0.045 * ease(u / d));
    c.save(); sc.draw(c, t, u, d); c.restore();
  }
  // cut flash: a quick white blink on each new line
  if (u < 0.08 && i > 0) { c.fillStyle = `rgba(255,255,255,${0.35 * (1 - u / 0.08)})`; c.fillRect(0, 0, 1080, 1920); }
  // part badge
  P.rrect(c, 44, 70, 210, 76, 38, 'rgba(18,18,20,.85)', 0); P.text(c, 'PART 2', 149, 109, 40, '#ffffff', null, 0);
  if (i > 0) geography(c, i, t, u, d);
  captions(c, t, i === 0 ? SPLIT_Y : 735);
}

export const Part2: React.FC<{at?: number}> = ({at}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame(), {fps} = useVideoConfig();
  useLayoutEffect(() => { const c = ref.current?.getContext('2d'); if (c) { c.setTransform(1, 0, 0, 1, 0, 0); drawFrame(c, at ?? frame / fps); } }, [frame, fps, at]);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {UY.file && at === undefined && (
        <Sequence durationInFrames={Math.round(L0[1] * 30)}>
          <OffthreadVideo src={staticFile(UY.file)} startFrom={Math.round(UY.start * 30)} muted
            style={{position: 'absolute', left: 0, top: 0, width: 1080, height: SPLIT_Y, objectFit: 'cover', objectPosition: `50% ${UY.focusY}%`}} />
        </Sequence>
      )}
      <canvas ref={ref} width={1080} height={1920} style={{position: 'absolute', width: 1080, height: 1920}} />
      {at === undefined && <Audio src={staticFile('part2-mix.wav')} />}
    </AbsoluteFill>
  );
};
