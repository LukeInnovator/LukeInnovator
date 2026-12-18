// 2D layer drawn over the 3D render: captions, place tag + Scandinavia map, explainer cards, end card.
import {B, BS, BE, CHUNKS, beatAt, clamp, ease, pop, wt, MORNING_END, isMorning} from './timeline';
import {nordicFlag} from './World';

type C = CanvasRenderingContext2D;
const INK = '#1d1b1a';
const F = (px: number, w = 900) => `${w} ${px}px Inter, "DejaVu Sans", Arial, sans-serif`;
function text(c: C, s: string, x: number, y: number, px: number, fill = '#fff', stroke: string | null = INK, sw = px * 0.18, align: CanvasTextAlign = 'center', w = 900) {
  c.font = F(px, w); c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (stroke) { c.lineWidth = sw; c.strokeStyle = stroke; c.strokeText(s, x, y); }
  c.fillStyle = fill; c.fillText(s, x, y);
}
function rrect(c: C, x: number, y: number, w: number, h: number, r: number, fill: string | null, lw = 0, stroke = INK) {
  c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); }
}
function card(c: C, cx: number, cy: number, w: number, h: number, k: number, body: () => void, fill = '#fffdf7') {
  if (k <= 0.001) return;
  c.save(); c.translate(cx, cy); c.scale(k, k);
  c.save(); c.shadowColor = 'rgba(0,0,0,.28)'; c.shadowBlur = 30; c.shadowOffsetY = 10; rrect(c, -w / 2, -h / 2, w, h, 34, fill); c.restore();
  rrect(c, -w / 2, -h / 2, w, h, 34, null, 6); body(); c.restore();
}
const flag = (c: C, kind: 'dk' | 'se' | 'no', x: number, y: number, w = 84) => { nordicFlag(c, x, y, w, w * 0.72, kind); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(x, y, w, w * 0.72); };
const out = (t: number, t1: number, d = 0.25) => 1 - ease((t - t1) / d);

// ---- Scandinavia locator (simplified outlines, lon/lat) ----
const LAND: Record<string, string> = {
  NO: '5,59 5.5,61.5 7,63 10,64.5 13,66.5 15,68.5 18,69.8 22,70.5 28,71 30.5,70 28.5,69 25,68.6 20,69 17,68 15,66.3 14,65 12.5,64 12,62 12.5,61 12,59.5 11,59 10,59.3 8,58 6,58.2',
  SE: '11,59 12,59.5 12.5,61 12,62 12.5,64 14,65 15,66.3 17,68 20,69 24,65.8 22,65.5 21,64.5 19,63.5 18,62.5 17.5,61 18.5,60 18,59 16.8,58.6 16.5,57 15.8,56.1 14.2,55.4 12.9,55.4 12.6,56.2 11.9,57.6',
  DK: '8.1,55.5 8.6,57.1 10.6,57.7 10.6,56.2 12.6,55.6 12.1,54.6 9.9,54.8 8.9,54.9',
  FI: '24,65.8 20,69 21,69.3 25,68.6 28.5,69 29.3,66 30,64 31.5,62.6 28,60.5 23,59.9 21.4,60.6 21.5,62.5 23,63.5 25.5,64.9',
};
function scandiMap(c: C, x: number, y: number, w: number, h: number, lit: string[], dot: [number, number] | null, t: number, a: number) {
  const pr = (lon: number, lat: number) => [x + ((lon - 3) / 30) * w, y + ((72 - lat) / 18) * h];
  c.save(); c.globalAlpha = a;
  c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 18; c.shadowOffsetY = 6; rrect(c, x - 10, y - 10, w + 20, h + 20, 22, '#7fb6d8'); c.restore();
  c.save(); c.beginPath(); c.roundRect(x - 10, y - 10, w + 20, h + 20, 22); c.clip();
  for (const [id, pts] of Object.entries(LAND)) {
    c.beginPath(); pts.split(' ').forEach((p, i) => { const [a, b] = p.split(',').map(Number); const [px, py] = pr(a, b); i ? c.lineTo(px, py) : c.moveTo(px, py); });
    c.closePath(); c.fillStyle = lit.includes(id) ? ({DK: '#e0485a', SE: '#3d8fd1', NO: '#2a4a8f'} as any)[id] : '#eef0e2'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(29,27,26,.6)'; c.stroke();
  }
  c.restore();
  if (dot) { const [px, py] = pr(...dot); const r = 9 + 4 * Math.abs(Math.sin(t * 5)); c.beginPath(); c.arc(px, py, r, 0, 7); c.fillStyle = '#ffd23f'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); }
  rrect(c, x - 10, y - 10, w + 20, h + 20, 22, null, 5);
  c.restore();
}
function placeTag(c: C, label: string, rx: number, y: number, k: number) {
  if (k <= 0) return;
  c.save(); c.translate(rx, y); c.scale(k, k);
  c.font = F(34); const w = c.measureText(label).width + 92;
  rrect(c, -w, 0, w, 64, 32, '#17171a');
  c.beginPath(); c.arc(-w + 34, 26, 11, Math.PI, 0); c.lineTo(-w + 34, 48); c.closePath(); c.fillStyle = '#e0302b'; c.fill();
  text(c, label, -w / 2 + 22, 33, 34, '#fff', null); c.restore();
}

// ---- captions: small, white, black outline, kept on the empty wall/sky ----
const NO_CAP = new Set([3, 4, 11]); // the comparison card carries those lines
function captions(c: C, t: number, i: number) {
  if (NO_CAP.has(i)) return;
  const ch = CHUNKS.find((x) => t >= x.s && t < x.e); if (!ch) return;
  const k = 1 + 0.08 * Math.sin(Math.PI * clamp((t - ch.s) / 0.14));
  const y = i === 0 ? 760 : i === 2 ? 1300 : 1480;
  c.save(); c.translate(540, y); c.scale(k, k); text(c, ch.text, 0, 0, 62, '#fff', INK, 13); c.restore();
}

// ---- the explainer cards, one per idea ----
function beatCards(c: C, t: number, i: number) {
  const s = BS(i), e = BE(i);
  if (i === 0) {
    placeTag(c, 'COPENHAGEN', 1040, 70, pop(t, s + 0.3));
    scandiMap(c, 790, 160, 250, 250, ['DK'], [12.57, 55.68], t, clamp((t - s - 0.5) / 0.3));
  }
  if (i === 1) { // language family tree
    const k = pop(t, wt(1, 'language')) * out(t, e - 0.2);
    card(c, 540, 360, 860, 430, k, () => {
      text(c, 'NORTH GERMANIC', 0, -150, 50, INK, null);
      c.translate(0, -30);
      c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, -88); c.lineTo(0, -50); c.moveTo(-270, -50); c.lineTo(270, -50);
      [-270, 0, 270].forEach((x) => { c.moveTo(x, -50); c.lineTo(x, -10); }); c.stroke();
      (['dk', 'se', 'no'] as const).forEach((f, j) => { const x = -270 + j * 270, kk = pop(t, wt(1, 'family') + j * 0.12);
        c.save(); c.translate(x, 40); c.scale(kk, kk); flag(c, f, -50, -36, 100); c.restore();
        text(c, ['DANISH', 'SWEDISH', 'NORWEGIAN'][j], x, 118, 34, INK, null); });
      if (t > wt(1, 'translator')) text(c, '✓ NO TRANSLATOR NEEDED', 0, 182, 38, '#2e9e57', null);
    });
  }
  if (i >= 3 && i <= 5) { // the two sentences, word for word
    const k = pop(t, BS(3)) * (i === 5 ? out(t, e - 0.25) : 1);
    card(c, 540, 420, 960, 560, k, () => {
      const da = ['Jeg', 'vil', 'gerne', 'have', 'en', 'kaffe.'], sv = ['Jag', 'vill', 'gärna', 'ha', 'en', 'kaffe.'];
      const xs = [-380, -250, -95, 75, 200, 330];
      flag(c, 'dk', -440, -230, 90); text(c, 'DANISH', -330, -197, 40, INK, null, 0, 'left');
      flag(c, 'se', -440, 40, 90); text(c, 'SWEDISH', -330, 73, 40, INK, null, 0, 'left');
      const pd = B[3].pieces[1], ps = B[4].pieces[1];
      da.forEach((w, j) => { if (t >= pd.start + (j * (pd.end - pd.start)) / 6 - 0.05) text(c, w, xs[j], -95, 50, '#c8102e', null); });
      sv.forEach((w, j) => { if (t >= ps.start + (j * (ps.end - ps.start)) / 6 - 0.05) text(c, w, xs[j], 175, 50, '#006aa7', null); });
      if (t > ps.end - 0.2) { c.setLineDash([8, 8]); c.lineWidth = 4; c.strokeStyle = '#8a8a8a'; xs.forEach((x) => { c.beginPath(); c.moveTo(x, -55); c.lineTo(x, 135); c.stroke(); }); c.setLineDash([]); }
    });
    if (i === 5) { const kk = pop(t, wt(5, 'twins'), 0.25); c.save(); c.translate(540, 760); c.rotate(-0.12); c.scale(kk, kk);
      rrect(c, -230, -70, 460, 140, 20, null, 12, '#c8102e'); text(c, '≈ TWINS', 0, 4, 90, '#c8102e', null); c.restore(); }
  }
  if (i === 6) { // soft consonants: the Dane's words melt into mush
    const k = pop(t, BS(6) + 0.2) * out(t, e - 0.2);
    card(c, 540, 330, 820, 250, k, () => {
      const melt = clamp((t - wt(6, 'soft')) / 1.2);
      c.save(); c.filter = `blur(${(melt * 6).toFixed(1)}px)`;
      const word = 'hvad siger du?';
      [...word].forEach((ch, j) => { const dy = melt * (20 + ((j * 37) % 40)) * Math.sin(j + t * 2); text(c, ch, -300 + j * 46, -10 + dy, 64, '#c8102e', null); });
      c.restore();
      text(c, melt > 0.5 ? '“…ha’ sie’ u?”' : '', 0, 80, 34, '#7a7a7a', null, 0, 'center', 700);
    });
    if (t > wt(6, 'smiling')) { const k2 = pop(t, wt(6, 'smiling')); c.save(); c.translate(820, 610); c.scale(k2, k2); rrect(c, -150, -46, 300, 92, 46, '#006aa7'); text(c, '😊 ja ja ja', 0, 2, 40, '#fff', null); c.restore(); }
  }
  if (i === 7 || i === 8) { // counting in twenties
    if (i === 7 && t > wt(7, 'fifty')) { const k = pop(t, wt(7, 'fifty')); c.save(); c.translate(540, 330); c.scale(k, k); text(c, '= 50 kr', 0, 0, 120, '#ffd23f', INK, 20); c.restore(); }
    if (i === 8) {
      const k = pop(t, BS(8)) * out(t, e - 0.2);
      card(c, 540, 350, 940, 470, k, () => {
        text(c, 'halvtreds', 0, -170, 64, '#c8102e', null);
        const st = (j: number) => clamp((t - (BS(8) + 0.5 + j * 0.9)) / 0.25);
        const rows = ['= halv-tredje-sinds-tyve', '= (3 − ½) × 20', '= 50'];
        rows.forEach((r, j) => { c.globalAlpha = st(j); text(c, r, 0, -70 + j * 95, j === 2 ? 80 : 52, j === 2 ? '#2e9e57' : INK, null); }); c.globalAlpha = 1;
      });
    }
  }
  if (i === 9) { placeTag(c, 'NORWAY JOINS', 1040, 70, pop(t, BS(9) + 0.2)); scandiMap(c, 790, 160, 250, 250, ['DK', 'SE', 'NO'], [12.57, 55.68], t, clamp((t - BS(9) - 0.4) / 0.3)); }
  if (i === 10) { // written ≈ Danish, spoken ≈ Swedish
    const k = pop(t, BS(10) + 0.1) * out(t, e - 0.15);
    card(c, 540, 330, 900, 380, k, () => {
      const r1 = clamp((t - wt(10, 'written')) / 0.25), r2 = clamp((t - wt(10, 'spoken')) / 0.25);
      c.globalAlpha = r1; text(c, '✍️ WRITTEN', -200, -90, 50, INK, null); text(c, '≈', 60, -90, 60, INK, null); flag(c, 'dk', 120, -125, 100); text(c, 'Danish', 300, -90, 40, '#c8102e', null);
      c.globalAlpha = r2; text(c, '🗣️ SPOKEN', -200, 70, 50, INK, null); text(c, '≈', 60, 70, 60, INK, null); flag(c, 'se', 120, 35, 100); text(c, 'Swedish', 305, 70, 40, '#006aa7', null);
      c.globalAlpha = 1;
    });
    if (t > wt(10, 'subtitles')) { // a subtitle bar with legs walks across
      const u = clamp((t - wt(10, 'subtitles')) / 1.8), x = 180 + 720 * u, y = 1560 + 8 * Math.abs(Math.sin(t * 12));
      c.lineWidth = 10; c.strokeStyle = INK; c.lineCap = 'round';
      [-1, 1].forEach((s) => { const sw = 30 * Math.sin(t * 12) * s; c.beginPath(); c.moveTo(x + s * 60, y + 40); c.lineTo(x + s * 60 + sw, y + 140); c.lineTo(x + s * 60 + sw + 30, y + 140); c.stroke(); });
      rrect(c, x - 220, y - 40, 440, 84, 12, 'rgba(0,0,0,.85)'); text(c, '[subtitles]', x, y + 2, 44, '#ffe14d', null);
    }
  }
  if (i === 11) { c.fillStyle = 'rgba(20,20,20,.25)'; c.fillRect(0, 0, 1080, 1920); const k = pop(t, BS(11), 0.18); c.save(); c.translate(540, 420); c.rotate(-0.08); c.scale(k, k); text(c, 'ALMOST.', 0, 0, 150, '#ffd23f', INK, 24); c.restore(); }
  if (i === 12) { // rolig: fun vs calm
    const k = pop(t, wt(12, 'rolig')) * out(t, e - 0.15);
    card(c, 540, 340, 940, 420, k, () => {
      text(c, '“rolig”', 0, -140, 70, INK, null);
      flag(c, 'se', -400, -50, 90); text(c, '= FUN 🎉', -190, -16, 50, '#006aa7', null, 0, 'center');
      c.globalAlpha = clamp((t - wt(12, 'dane')) / 0.25); flag(c, 'dk', -400, 80, 90); text(c, '= CALM 😌', -170, 114, 50, '#c8102e', null, 0, 'center'); c.globalAlpha = 1;
      c.fillStyle = INK; c.fillRect(60, -60, 6, 220);
      text(c, t > wt(12, 'dane') ? '🧘' : '🥳', 270, 50, 140, '#fff', null);
    });
  }
  if (i === 13) { // frokost: 08:00 breakfast vs 12:00 lunch
    const k = pop(t, wt(13, 'frokost')) * out(t, e - 0.15);
    card(c, 540, 330, 940, 380, k, () => {
      text(c, '“frokost”', 0, -120, 64, INK, null);
      const a = clamp((t - wt(13, 'eight')) / 0.25), b2 = clamp((t - wt(13, 'dane', 1)) / 0.25);
      c.globalAlpha = Math.max(0.25, a); flag(c, 'no', -420, -30, 90); text(c, '08:00 breakfast', -40, 4, 46, '#00205b', null, 0, 'center');
      c.globalAlpha = Math.max(0.25, b2); flag(c, 'dk', -420, 90, 90); text(c, '12:00 lunch', -80, 124, 46, '#c8102e', null, 0, 'center');
      c.globalAlpha = 1;
    });
    const zz = clamp((t - wt(13, 'breakfast')) / 0.4); if (zz > 0 && t < wt(13, 'dane', 1)) text(c, 'z z z', 700 + 10 * Math.sin(t * 3), 900 - 20 * ((t * 0.8) % 1), 64, '#ffffff', INK, 10);
  }
  if (i === 14) { // the three neighbours
    const k = pop(t, BS(14) + 0.1);
    (['dk', 'se', 'no'] as const).forEach((f, j) => { const kk = pop(t, BS(14) + 0.15 + j * 0.25); c.save(); c.translate(270 + j * 270, 300); c.scale(kk, kk); flag(c, f, -70, -50, 140); c.restore(); });
    if (t > wt(14, 'one')) text(c, '1 LANGUAGE FAMILY', 540, 430, 54, '#fff', INK, 11);
    if (t > wt(14, 'norway')) { const k3 = pop(t, wt(14, 'norway')); c.save(); c.translate(540, 520); c.scale(k3, k3); rrect(c, -300, -44, 600, 88, 44, '#00205b'); text(c, '🎧 NORWAY = SUPPORT', 0, 2, 40, '#fff', null); c.restore(); }
    void k;
  }
  if (i === 15) { // question + follow
    const k = pop(t, BS(15));
    card(c, 540, 380, 900, 360, k, () => {
      text(c, 'Who is the', 0, -100, 60, INK, null); text(c, 'TRANSLATOR', 0, -10, 96, '#c8102e', null); text(c, 'in your family? 👇', 0, 85, 54, INK, null);
    });
  }
  if (i === 16) { // end CTA: follow the channel
    const k = pop(t, BS(16)), pulse = 1 + 0.04 * Math.sin((t - BS(16)) * 7);
    c.fillStyle = `rgba(12,10,9,${0.45 * clamp((t - BS(16)) / 0.3)})`; c.fillRect(0, 0, 1080, 1920);
    card(c, 540, 470, 940, 420, k, () => {
      text(c, 'FOLLOW', 0, -120, 92, '#c8102e', null);
      text(c, '@congrats_iknowthis', 0, -10, 70, INK, null);
      text(c, 'for more Nordic chaos', 0, 80, 44, '#444', null);
      (['dk', 'se', 'no'] as const).forEach((f, j) => flag(c, f, -150 + j * 110 - 35, 130, 70));
    });
    const k2 = pop(t, BS(16) + 0.35) * pulse; c.save(); c.translate(540, 1740); c.scale(k2, k2);
    rrect(c, -300, -70, 600, 140, 70, '#c8102e'); text(c, '＋ FOLLOW', 0, 4, 64, '#fff', null); c.restore();
    const k3 = pop(t, BS(16) + 0.6); c.save(); c.translate(540, 1300); c.scale(k3, k3); text(c, '💬 tell us your translator below', 0, 0, 42, '#fff', INK, 9); c.restore();
  }
}

export function drawOverlay(c: C, t: number) {
  c.clearRect(0, 0, 1080, 1920);
  const i = beatAt(t), u = t - BS(i);
  if (u < 0.08 && i > 0) { c.fillStyle = `rgba(255,255,255,${0.35 * (1 - u / 0.08)})`; c.fillRect(0, 0, 1080, 1920); }
  const um = t - MORNING_END;
  if (um >= 0 && um < 0.08) { c.fillStyle = `rgba(255,255,255,${0.35 * (1 - um / 0.08)})`; c.fillRect(0, 0, 1080, 1920); }
  if (isMorning(t)) placeTag(c, 'NEXT MORNING ☀', 1040, 70, pop(t, BS(13) + 0.25));
  beatCards(c, t, i);
  captions(c, t, i);
}
