// Flat props in the same ink-outline language as the characters. All take output-space coordinates.
const INK = '#2b2421';

export function poly(c, pts, fill, w = 6) {
  c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (w) { c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
}
export function rrect(c, x, y, w, h, r, fill, lw = 6) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
export function text(c, s, x, y, size, fill = '#fff', stroke = INK, sw = size * 0.16, weight = 900, align = 'center') {
  c.font = `${weight} ${size}px Inter, "DejaVu Sans", Arial, sans-serif`; c.textAlign = align; c.textBaseline = 'middle';
  if (sw) { c.lineWidth = sw; c.strokeStyle = stroke; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = fill; c.fillText(s, x, y);
}
export function shadow(c, x, y, rx, a = 0.32) {
  c.save(); c.filter = 'blur(10px)'; c.fillStyle = `rgba(20,30,20,${a})`;
  c.beginPath(); c.ellipse(x, y, rx, rx * 0.2, 0, 0, Math.PI * 2); c.fill(); c.restore();
}

export function flag(c, kind, x, y, s = 1, wave = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rrect(c, -6, 0, 12, 330, 4, '#d9d4cc', 5);
  const W = 170, H = 112, cols = {
    at: [['#c8102e', 0, 1 / 3], ['#fff', 1 / 3, 2 / 3], ['#c8102e', 2 / 3, 1]],
    de: [['#1d1d1b', 0, 1 / 3], ['#dd0000', 1 / 3, 2 / 3], ['#ffce00', 2 / 3, 1]],
  }[kind];
  c.save(); c.translate(6, 8);
  const wv = (u) => Math.sin(u * 5 + wave) * 6 * u;
  const band = (y0, y1, fill) => { c.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12; c.lineTo(u * W, y0 * H + wv(u)); }
    for (let i = 12; i >= 0; i--) { const u = i / 12; c.lineTo(u * W, y1 * H + wv(u)); } c.closePath(); c.fillStyle = fill; c.fill(); };
  if (cols) cols.forEach(([f, a, b]) => band(a, b, f));
  else if (kind === 'ch') { band(0, 1, '#da291c'); c.fillStyle = '#fff'; c.fillRect(W / 2 - 14, 22 + wv(.5), 28, 68); c.fillRect(W / 2 - 34, 42 + wv(.5), 68, 28); }
  else if (kind === 'uy') { for (let i = 0; i < 9; i++) band(i / 9, (i + 1) / 9, i % 2 ? '#0038a8' : '#fff');
    c.fillStyle = '#fff'; c.fillRect(0, 0, W * 0.4, H * 5 / 9); c.fillStyle = '#fcd116'; c.beginPath(); c.arc(W * 0.2, H * 0.28, 22, 0, 7); c.fill(); }
  c.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12; c.lineTo(u * W, wv(u)); } for (let i = 12; i >= 0; i--) { const u = i / 12; c.lineTo(u * W, H + wv(u)); }
  c.closePath(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
  c.restore(); c.restore();
}

export function signpost(c, x, y, boards, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rrect(c, -12, -520, 24, 520, 6, '#8a6440', 6);
  boards.forEach(({label, color = '#f4efe2', ink = INK, dir = 1, tilt = 0}, i) => {
    c.save(); c.translate(0, -470 + i * 120); c.rotate(tilt);
    const w = 360, h = 92, x0 = dir > 0 ? -30 : -w + 30;
    poly(c, dir > 0 ? [[x0, -h / 2], [x0 + w, -h / 2], [x0 + w + 44, 0], [x0 + w, h / 2], [x0, h / 2]]
      : [[x0 + w, -h / 2], [x0, -h / 2], [x0 - 44, 0], [x0, h / 2], [x0 + w, h / 2]], color, 6);
    text(c, label, x0 + w / 2, 3, 50, ink, null, 0);
    c.restore();
  });
  c.restore();
}

export function laptop(c, x, y, s, lines = ['BOOK A FLIGHT'], highlight = -1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rrect(c, -170, -230, 340, 220, 14, '#3c4250', 6);
  rrect(c, -152, -212, 304, 184, 6, '#f6f7fb', 0);
  lines.forEach((l, i) => { if (i === highlight) { c.fillStyle = '#ffe28a'; c.fillRect(-146, -196 + i * 46, 292, 40); }
    text(c, l, 0, -176 + i * 46, i ? 26 : 30, i ? '#2b2421' : '#2f6fe0', null, 0, i ? 700 : 900); });
  poly(c, [[-200, -10], [200, -10], [230, 18], [-230, 18]], '#9aa1ad', 6);
  c.restore();
}

export function plane(c, x, y, s, flip = 1) {
  c.save(); c.translate(x, y); c.scale(s * flip, s);
  poly(c, [[-200, -10], [150, -24], [210, -6], [215, 10], [150, 26], [-200, 20], [-235, 0]], '#f4f6f8', 6); // fuselage
  poly(c, [[-170, -10], [-215, -95], [-180, -95], [-120, -14]], '#2f6fe0', 6);                         // tail
  poly(c, [[-10, 8], [-90, 95], [-45, 95], [70, 10]], '#d9dee6', 6);                                    // wing
  for (let i = 0; i < 7; i++) { c.fillStyle = '#5b8fd8'; c.beginPath(); c.arc(-120 + i * 36, -2, 7, 0, 7); c.fill(); }
  poly(c, [[160, -18], [200, -8], [160, -4]], '#5b8fd8', 3);
  c.restore();
}

export function mapPaper(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  poly(c, [[-130, -90], [-45, -100], [45, -86], [130, -98], [130, 90], [45, 100], [-45, 86], [-130, 98]], '#f3e7c4', 6);
  c.strokeStyle = 'rgba(43,36,33,.35)'; c.lineWidth = 3; for (const xx of [-45, 45]) { c.beginPath(); c.moveTo(xx, -95); c.lineTo(xx, 95); c.stroke(); }
  c.fillStyle = '#9cc58a'; c.beginPath(); c.ellipse(-50, -10, 50, 34, .3, 0, 7); c.fill(); c.beginPath(); c.ellipse(60, 30, 40, 26, -.2, 0, 7); c.fill();
  text(c, 'AUS?', 10, 0, 44, '#c8102e', null, 0);
  c.restore();
}

export function goldBar(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  poly(c, [[-60, 0], [60, 0], [44, -36], [-44, -36]], '#f2b630', 5);
  poly(c, [[-44, -36], [44, -36], [36, -46], [-36, -46]], '#ffe07a', 5);
  c.restore();
}
export function goldPile(c, x, y, s = 1, n = 5) {
  for (let row = 0; row < n; row++) for (let i = 0; i <= n - 1 - row; i++)
    goldBar(c, x + (i - (n - 1 - row) / 2) * 112 * s, y - row * 44 * s, s);
}

export function carrot(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  poly(c, [[-26, -70], [26, -70], [0, 90]], '#f08a24', 6);
  for (const a of [-0.5, 0, 0.5]) { c.save(); c.translate(0, -70); c.rotate(a); poly(c, [[-9, 0], [9, 0], [0, -60]], '#4f9a3a', 5); c.restore(); }
  c.restore();
}
export function crossOut(c, x, y, r, p = 1) {
  c.save(); c.lineCap = 'round'; c.lineWidth = 22; c.strokeStyle = '#e0302b';
  const a = Math.min(1, p * 2), b = Math.max(0, p * 2 - 1);
  c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x - r + 2 * r * a, y - r + 2 * r * a); c.stroke();
  if (b > 0) { c.beginPath(); c.moveTo(x + r, y - r); c.lineTo(x + r - 2 * r * b, y - r + 2 * r * b); c.stroke(); }
  c.restore();
}

export function bunker(c, x, y, s, doorOpen) {  // a concrete portal set into the hill, round vault door swings shut
  c.save(); c.translate(x, y); c.scale(s, s);
  poly(c, [[-260, 0], [-230, -330], [230, -330], [260, 0]], '#8f969c', 6);
  rrect(c, -170, -290, 340, 290, 20, '#2e3236', 6);
  c.save(); c.translate(-150, -145); c.scale(Math.cos(doorOpen * 1.35), 1);
  c.beginPath(); c.arc(150, 0, 142, 0, 7); c.fillStyle = '#b9c0c6'; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.arc(150, 0, 92, 0, 7); c.lineWidth = 5; c.stroke();
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.beginPath(); c.moveTo(150, 0); c.lineTo(150 + Math.cos(a) * 70, Math.sin(a) * 70); c.lineWidth = 10; c.stroke(); }
  c.restore();
  rrect(c, -90, -390, 180, 70, 10, '#da291c', 5);
  c.fillStyle = '#fff'; c.fillRect(-10, -378, 20, 46); c.fillRect(-30, -365, 60, 20);
  c.restore();
}

export function bank(c, x, y, s, kick) {
  c.save(); c.translate(x, y); c.scale(s, s);
  poly(c, [[-330, -470], [0, -620], [330, -470]], '#ece6d8', 6);
  rrect(c, -330, -470, 660, 50, 0, '#e2dccd', 6);
  text(c, 'SWISS NATIONAL BANK', 0, -444, 36, '#2b2421', null, 0);
  rrect(c, -330, -420, 660, 420, 0, '#f2ede1', 6);
  for (const xx of [-260, -160, 160, 260]) rrect(c, xx - 24, -420, 48, 420, 4, '#fbf8f0', 5);
  rrect(c, -100, -300, 200, 300, 6, '#2b2421', 5);            // dark doorway
  const k = Math.min(1, kick * 1.6);
  if (k < 1) { c.save(); c.translate(-100 + 400 * k, -300 - 260 * k); c.rotate(k * 2.2);
    rrect(c, 0, 0, 200, 300, 6, '#7a5634', 6); c.restore(); }
  c.restore();
}

export function clinic(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rrect(c, -300, -380, 600, 380, 10, '#f7f8fa', 6);
  rrect(c, -300, -440, 600, 70, 10, '#d8e7f1', 6);
  text(c, 'FREE HEALTHCARE', 0, -405, 42, '#2b2421', null, 0);
  c.fillStyle = '#e0302b'; c.fillRect(-30, -320, 60, 170); c.fillRect(-85, -265, 170, 60);
  rrect(c, -230, -150, 130, 150, 6, '#9cc1db', 5); rrect(c, 100, -150, 130, 150, 6, '#9cc1db', 5);
  c.restore();
}

export function zooGate(c, x, y, s, open) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rrect(c, -330, -520, 60, 520, 6, '#7c5a3b', 6); rrect(c, 270, -520, 60, 520, 6, '#7c5a3b', 6);
  rrect(c, -360, -600, 720, 100, 14, '#f0c24a', 6);
  text(c, 'EUROPEAN ZOO', 0, -548, 52, '#2b2421', null, 0);
  for (const side of [-1, 1]) {
    c.save(); c.translate(side * 270, -40); c.scale(side * Math.cos(open * 1.3), 1);
    for (let i = 0; i < 6; i++) rrect(c, -10 - i * 44, -420, 14, 420, 4, '#5f6670', 4);
    rrect(c, -270, -420, 270, 18, 4, '#5f6670', 4); rrect(c, -270, -40, 270, 18, 4, '#5f6670', 4);
    c.restore();
  }
  c.restore();
}

export function barrier(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rrect(c, -20, -200, 40, 200, 6, '#d6d0c4', 6);
  c.save(); c.translate(0, -170);
  for (let i = 0; i < 6; i++) rrect(c, 20 + i * 80, -18, 80, 36, 0, i % 2 ? '#fff' : '#e0302b', 4);
  c.restore();
  rrect(c, -110, -330, 220, 110, 12, '#fff', 6); text(c, 'HALT', 0, -275, 62, '#e0302b', null, 0);
  c.restore();
}

export function paperStack(c, x, y, s, n = 8) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (let i = 0; i < n; i++) rrect(c, -60 + ((i * 37) % 9) - 4, -18 - i * 16, 120, 16, 2, '#fbfaf3', 3);
  c.restore();
}

export function stamp(c, x, y, s, label, p) { // slams down: big -> normal, slight rotation
  if (p <= 0) return;
  const k = 1 + 1.8 * Math.max(0, 1 - p * 4);
  c.save(); c.translate(x, y); c.rotate(-0.18); c.scale(s * k, s * k); c.globalAlpha = Math.min(1, p * 4);
  c.lineWidth = 12; c.strokeStyle = '#d4262c'; c.strokeRect(-230, -70, 460, 140);
  text(c, label, 0, 4, 96, '#d4262c', null, 0);
  c.restore();
}

export function table(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rrect(c, -330, -230, 660, 40, 8, '#8a6440', 6);
  rrect(c, -300, -190, 26, 190, 4, '#7a5634', 5); rrect(c, 274, -190, 26, 190, 4, '#7a5634', 5);
  c.restore();
}
export function treaty(c, x, y, s, strike, signed) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rrect(c, -170, -230, 340, 230, 6, '#fbf7ea', 6);
  text(c, 'DEAL', 0, -200, 34, '#2b2421', null, 0);
  ['DER', 'DIE', 'DAS'].forEach((w, i) => { text(c, w, 0, -150 + i * 46, 40, '#2b2421', null, 0);
    const p = Math.max(0, Math.min(1, strike * 3 - i));
    if (p > 0) { c.lineWidth = 9; c.strokeStyle = '#e0302b'; c.lineCap = 'round'; c.beginPath(); c.moveTo(-70, -150 + i * 46); c.lineTo(-70 + 140 * p, -150 + i * 46); c.stroke(); } });
  if (signed > 0) { c.save(); c.beginPath(); c.rect(-150, -30, 300 * Math.min(1, signed), 30); c.clip();
    c.lineWidth = 5; c.strokeStyle = '#1f4fa8'; c.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30; c.lineTo(-130 + 260 * u, -16 + 9 * Math.sin(u * 19)); } c.stroke(); c.restore(); }
  c.restore();
}

export function phone(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rrect(c, -34, -64, 68, 128, 12, '#2b2f38', 5); rrect(c, -26, -54, 52, 104, 6, '#8fc3ff', 0);
  text(c, '✈', 0, -4, 36, '#fff', null, 0);
  c.restore();
}

export function notes(c, x, y, t) {
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.8 + i * 0.25) % 1, nx = x + i * 40 + Math.sin(u * 6 + i) * 30, ny = y - u * 260;
    c.save(); c.globalAlpha = Math.sin(u * Math.PI); text(c, i % 2 ? '♪' : '♫', nx, ny, 70, '#fff', INK, 8); c.restore();
  }
}

export function ctaCard(c, x, y, p) {
  if (p <= 0) return;
  const k = 1 + 0.25 * Math.max(0, 1 - p * 3) - 0.25 * Math.max(0, 1 - p * 3) * (p < .15 ? 3 : 0);
  c.save(); c.translate(x, y); c.scale(k, k); c.globalAlpha = Math.min(1, p * 4);
  c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 30; c.shadowOffsetY = 12;
  rrect(c, -430, -150, 860, 300, 40, '#17171a', 0); c.restore();
  rrect(c, -430, -150, 860, 300, 40, null, 0);
  text(c, 'PART 3', 0, -62, 110, '#f2a541', null, 0);
  text(c, 'follow @congrats_iknowthis', 0, 62, 54, '#fff', null, 0, 800);
  c.restore();
}

// ---- Europe locator: a small inset map, the current country lit, the kangaroo's route so far ----
const EU = {
  FR: '-4.5,48.5 -1.5,49.7 1.5,50.9 2.6,51.1 4.2,49.9 6,49.4 8.2,49 7.6,47.6 6.8,47.3 6,46.2 6.6,45.1 7.6,43.8 6.2,43.1 3.2,43.3 3,42.5 -1.8,43.4 -1.2,46.1 -2.4,47.3 -4.5,47.8',
  ES: '-1.8,43.4 3,42.5 3.2,41.9 0.5,40.5 -0.3,39.4 -2.2,36.7 -5.6,36 -7.4,37.2 -9,38.7 -9.5,42.9 -8,43.7',
  IT: '6.6,45.1 7.6,43.8 8.7,44.4 10.5,43.9 12.4,41.7 15.6,40.1 16,38.4 15.6,38 17.1,39.4 18.5,40.2 16.2,41.4 14,42.6 12.4,44.5 13.7,45.7 12.4,46.6 10.5,46.9 8.9,46.4 7,45.9',
  CH: '6,46.2 6.8,47.3 7.6,47.6 8.6,47.8 9.6,47.5 10.5,46.9 10.1,46.2 8.9,46.4 7,45.9',
  AT: '9.6,47.5 10.5,46.9 12.4,46.6 13.7,46.5 16.1,46.8 17.1,48 16.9,48.6 15,49 13.8,48.6 13,47.5 12.2,47.7 10.5,47.4',
  DE: '6,51.8 7,53.6 8.6,53.9 8.9,54.9 9.9,54.8 11,54 13.8,54.2 14.4,53.2 14.7,51.6 15,50.9 12.1,50.3 13.8,48.6 13,47.5 12.2,47.7 10.5,47.4 9.6,47.5 8.6,47.8 7.6,47.6 8.2,49 6,49.4 6.2,50.8',
  DK: '8.1,55.5 8.6,57.1 10.6,57.7 10.6,56.2 12.6,55.6 12.1,54.6 9.9,54.8 8.9,54.9',
  NL: '3.4,51.4 4.6,53 6.9,53.4 7,52.2 6,51.8 6.2,50.8 5.8,51.1 4.2,51.4',
  BE: '2.6,51.1 3.4,51.4 4.2,51.4 5.8,51.1 6.2,50.8 6,49.4 4.2,49.9',
  PL: '14.4,53.2 14.7,51.6 15,50.9 18.8,49.6 22.6,49.1 23.9,50.4 23.6,52.6 23.4,54.2 19.6,54.4 16.4,54.5 14.2,53.9',
  CZ: '12.1,50.3 15,50.9 16.9,50.4 18.8,49.6 16.9,48.6 15,49 13.8,48.6',
  HU: '16.1,46.8 17.1,48 18.8,48.1 22.1,48.4 22.6,47.9 20.4,46.2 18.8,45.9 16.6,46.5',
  GB: '-5.7,50 1.4,51.2 1.7,52.7 0.2,53.5 -1.6,55.6 -3.1,58.6 -5,58.6 -6.2,56.8 -4.8,54.8 -3,53.4 -4.7,52.8 -5.3,51.7',
};
export const EU_LABEL = {AT: 'AUSTRIA', CH: 'SWITZERLAND', DE: 'GERMANY', DK: 'DENMARK'};
export function europeMap(c, x, y, w, h, lit, roo, trail, t, alpha = 1) {
  const pr = (lon, lat) => [x + ((lon + 6) / 32) * w, y + ((58.5 - lat) / 22) * h];
  c.save(); c.globalAlpha = alpha;
  c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 18; c.shadowOffsetY = 6; rrect(c, x - 10, y - 10, w + 20, h + 20, 22, '#7fb6d8', 0); c.restore();
  c.save(); c.beginPath(); c.roundRect(x - 10, y - 10, w + 20, h + 20, 22); c.clip();
  for (const [id, pts] of Object.entries(EU)) {
    c.beginPath(); pts.split(' ').forEach((p, i) => { const [a, b] = p.split(',').map(Number); const [px, py] = pr(a, b); i ? c.lineTo(px, py) : c.moveTo(px, py); });
    c.closePath(); c.fillStyle = id === lit ? '#f2a541' : '#eef0e2'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(43,36,33,.55)'; c.stroke();
  }
  if (trail.length > 1) { c.setLineDash([10, 8]); c.lineWidth = 5; c.strokeStyle = '#c8102e'; c.beginPath(); trail.forEach(([a, b], i) => { const [px, py] = pr(a, b); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); c.setLineDash([]); }
  c.restore();
  if (roo) { const [px, py] = pr(...roo), b = 6 * Math.abs(Math.sin(t * 6));
    c.beginPath(); c.arc(px, py - b, 13, 0, 7); c.fillStyle = '#c48446'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); }
  rrect(c, x - 10, y - 10, w + 20, h + 20, 22, null, 5);
  if (lit && EU_LABEL[lit]) { rrect(c, x + w / 2 - 120, y + h + 18, 240, 52, 26, '#17171a', 0); text(c, EU_LABEL[lit], x + w / 2, y + h + 45, 30, '#fff', null, 0); }
  c.restore();
}
export function placeTag(c, label, x, y) {
  c.font = '900 34px Inter, "DejaVu Sans", Arial, sans-serif'; const w = c.measureText(label).width + 90;
  rrect(c, x - w, y, w, 64, 32, '#17171a', 0);
  c.beginPath(); c.arc(x - w + 34, y + 26, 11, Math.PI, 0); c.lineTo(x - w + 34, y + 48); c.closePath(); c.fillStyle = '#e0302b'; c.fill();
  text(c, label, x - w / 2 + 22, y + 33, 34, '#fff', null, 0);
}
