// Backdrops built on the Code Frames anime engine: the windy hillside (meadow), the same with a painted Alpine
// range behind it, an outback grade of it, and a painted Uruguayan beach. Each is rendered at 1920 x 1080 and a
// vertical window of it is laid onto the 1080 x 1920 frame.
import {paintHillside, compositeHill, HILL_DEFAULT} from './anime/hillside/paintHillside';
import {W, H, HOR} from './anime/hillside/wind';
import {cloudDeck} from './anime/hillside/clouds';
import {rng} from './anime/hillside/grass';

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let S = null, HILLS = null, ALPS = null, BEACH = null, OFF = null;

// An Alpine range in the same soft painted light: hazy far peaks, nearer snow-capped ones, sun from the upper left.
function alpsCanvas(hills) {
  const c = mk(hills.width, H), g = c.getContext('2d'), r = rng(9090);
  const range = (y0, amp, n, body, shadeCol, snowCol, snowShade, haze) => {
    const pk = [];
    for (let i = 0; i <= n; i++) pk.push([i * c.width / n + (r() - .5) * 80, y0 - amp * (0.55 + r() * 0.45)]);
    for (let i = 0; i < n; i++) {
      const [ax, ay] = pk[i], half = c.width / n * (0.75 + r() * 0.3), base = y0 + 140;
      // jagged ridge lines down each side
      const side = (dir) => { const pts = [[ax, ay]]; let x = ax, y = ay;
        for (let k = 1; k <= 6; k++) { x = ax + dir * half * k / 6 + (r() - .5) * 18; y = ay + (base - ay) * (k / 6) + (r() - .5) * 22; pts.push([x, y]); } return pts; };
      const L = side(-1), R = side(1);
      const shape = () => { g.beginPath(); g.moveTo(...L[L.length - 1]); for (let k = L.length - 1; k >= 0; k--) g.lineTo(...L[k]); for (const p of R) g.lineTo(...p); g.closePath(); };
      g.fillStyle = body; shape(); g.fill();
      g.save(); shape(); g.clip();
      g.fillStyle = shadeCol; g.beginPath(); g.moveTo(ax, ay); for (const p of R) g.lineTo(...p); g.lineTo(ax + half * .15, base); g.closePath(); g.fill();
      // snow cap with a ragged snowline
      const sl = ay + (base - ay) * (0.34 + r() * 0.12);
      g.fillStyle = snowCol; g.beginPath(); g.moveTo(ax - half, sl);
      for (let k = 0; k <= 16; k++) { const x = ax - half + 2 * half * k / 16; g.lineTo(x, sl + (k % 2 ? 26 : -8) * (0.6 + r() * 0.8)); }
      g.lineTo(ax + half, ay - 40); g.lineTo(ax - half, ay - 40); g.closePath(); g.fill();
      g.fillStyle = snowShade; g.beginPath(); g.moveTo(ax, ay); for (const p of R.slice(0, 4)) g.lineTo(p[0], Math.min(p[1], sl + 30)); g.lineTo(ax + 10, sl + 40); g.closePath(); g.fill();
      g.restore();
    }
    if (haze) { g.fillStyle = haze; g.fillRect(0, y0 - amp - 40, c.width, H); }
  };
  g.filter = 'blur(1.2px)';
  range(HOR - 110, 470, 5, '#8ea7c4', '#7690b0', '#eef3fa', '#c3d0e6', null);
  g.filter = 'none';
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(190,214,232,0.22)'; g.fillRect(0, 0, c.width, H); g.globalCompositeOperation = 'source-over';
  range(HOR - 60, 360, 4, '#6f8aa6', '#58718f', '#f6f9fd', '#b9c8e0', null);
  // valley mist where the range meets the hills
  const mg = g.createLinearGradient(0, HOR - 160, 0, HOR - 40); mg.addColorStop(0, 'rgba(214,232,236,0)'); mg.addColorStop(1, 'rgba(214,232,236,0.85)');
  g.fillStyle = mg; g.fillRect(0, HOR - 160, c.width, 160);
  g.drawImage(hills, 0, 0);
  return c;
}

// A painted Atlantic beach for the Uruguay opener: sky and engine clouds, a deep sea, foam, wet and dry sand.
function beachStatic() {
  const c = mk(W, H), g = c.getContext('2d'), r = rng(3131), sun = {x: 1500, y: 170}, SEA = 600;
  const sk = g.createLinearGradient(0, 0, 0, SEA); sk.addColorStop(0, '#2367c4'); sk.addColorStop(.6, '#8cc8e8'); sk.addColorStop(1, '#d9eef0');
  g.fillStyle = sk; g.fillRect(0, 0, W, SEA);
  for (const [rad, a] of [[460, .25], [180, .5]]) { const sg = g.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, rad); sg.addColorStop(0, `rgba(255,244,210,${a})`); sg.addColorStop(1, 'rgba(255,244,210,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, SEA); }
  g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(sun.x, sun.y, 30, 0, 7); g.fill();
  g.drawImage(cloudDeck(W + 400, SEA, [[500, SEA - 60, 1.3, .05, .9], [1150, SEA - 45, 1.0, .06, .8], [-50, SEA - 70, 1.6, .04, 1.1]], sun, 77), -200, 0);
  const sea = g.createLinearGradient(0, SEA, 0, 860); sea.addColorStop(0, '#2a6fa3'); sea.addColorStop(.55, '#2f8fb0'); sea.addColorStop(1, '#4fc0c4');
  g.fillStyle = sea; g.fillRect(0, SEA, W, 300);
  g.lineCap = 'round';
  for (let i = 0; i < 900; i++) { const y = SEA + Math.pow(r(), 1.4) * 260, k = (y - SEA) / 260, x = r() * W;
    g.strokeStyle = r() < .5 ? `rgba(255,255,255,${.15 + .25 * r()})` : `rgba(20,60,100,${.15 + .2 * r()})`; g.lineWidth = 1 + 3 * k;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (10 + 50 * k) * (0.5 + r()), y); g.stroke(); }
  const sand = g.createLinearGradient(0, 850, 0, H); sand.addColorStop(0, '#c9b48a'); sand.addColorStop(.25, '#e6d3a6'); sand.addColorStop(1, '#d7bf8c');
  g.fillStyle = sand; g.beginPath(); g.moveTo(0, 880); for (let x = 0; x <= W; x += 20) g.lineTo(x, 870 + 14 * Math.sin(x * .004) + 6 * Math.sin(x * .017)); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  for (let i = 0; i < 2500; i++) { const y = 880 + r() * 200, x = r() * W; g.fillStyle = r() < .5 ? 'rgba(150,120,80,.25)' : 'rgba(255,248,225,.35)'; g.fillRect(x, y, 2 + r() * 2, 1.5); }
  return c;
}
function beachFrame(out, t) {
  const g = out.getContext('2d');
  g.drawImage(BEACH, 0, 0);
  // shimmering foam lines rolling in
  for (let k = 0; k < 3; k++) {
    const ph = (t * 0.35 + k / 3) % 1, y = 760 + ph * 110;
    g.save(); g.globalAlpha = Math.sin(ph * Math.PI) * .85; g.strokeStyle = '#f6fbfb'; g.lineWidth = 6 + ph * 8; g.lineCap = 'round';
    g.beginPath(); for (let x = -20; x <= W + 20; x += 24) g.lineTo(x, y + 8 * Math.sin(x * .01 + k * 2 + t)); g.stroke(); g.restore();
  }
  // grade + vignette like the engine's post
  g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,212,140,0.2)'; g.fillRect(0, 0, W, H); g.restore();
}

export function initBackdrops() {
  if (S) return;
  S = paintHillside(); HILLS = S.hills; ALPS = alpsCanvas(HILLS); BEACH = beachStatic(); OFF = mk(W, H);
}

// kind: meadow | alps | outback | beach. th: engine time (keep within 0.5-11.5 s: no camera truck).
// cx: window centre in engine px, zoom: 1 = full height window. Draws onto the 1080 x 1920 context.
export function drawBackdrop(ctx, kind, th, cx, zoom = 1, cy = 640) {
  initBackdrops();
  if (kind === 'beach') beachFrame(OFF, th);
  else { S.hills = kind === 'alps' ? ALPS : HILLS; compositeHill(OFF, S, th, HILL_DEFAULT); }
  const ch = H / zoom, cw = ch * 9 / 16;
  let x0 = Math.max(0, Math.min(W - cw, cx - cw / 2)), y0 = Math.max(0, Math.min(H - ch, cy - ch * (cy / H)));
  ctx.save();
  if (kind === 'outback') ctx.filter = 'sepia(0.55) saturate(1.75) hue-rotate(-14deg) brightness(1.04) contrast(1.04)';
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(OFF, x0, y0, cw, ch, 0, 0, 1080, 1920);
  ctx.restore();
  return {x0, y0, k: 1080 / cw}; // engine -> output mapping
}
