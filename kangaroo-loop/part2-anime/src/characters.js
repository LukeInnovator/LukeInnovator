// Flat 2D characters drawn on canvas, used as textures on billboards in the 3D scenes.
// Every figure is drawn in a 400 x 800 box with its feet at (200, 780).

const INK = '#2b2421';

function line(c, pts, w = 9) {
  c.beginPath(); c.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 4) c.quadraticCurveTo(p[0], p[1], p[2], p[3]); else c.lineTo(...p);
  }
  c.lineWidth = w; c.strokeStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
function dot(c, x, y, r, fill = INK) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
function shape(c, draw, fill, w = 7) {
  c.beginPath(); draw(c); c.closePath();
  c.fillStyle = fill; c.fill(); c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
}
function shade(c, draw, clip, fill) {
  c.save(); c.beginPath(); clip(c); c.closePath(); c.clip();
  c.beginPath(); draw(c); c.fillStyle = fill; c.fill(); c.restore();
}
const darker = (hex, k = 0.78) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = s => Math.round(((n >> s) & 255) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

// ---- faces -------------------------------------------------------------
// Bored, half-lidded eyes are the signature look; the other moods bend the lids and mouth.
function face(c, cx, cy, r, mood = 'bored', look = 1) {
  const ex = cx + r * 0.12 * look, ey = cy - r * 0.05, gap = r * 0.36;
  for (const s of [-1, 1]) {
    const x = ex + s * gap;
    if (mood === 'shock') {
      c.beginPath(); c.ellipse(x, ey, r * .13, r * .17, 0, 0, Math.PI * 2);
      c.fillStyle = '#fff'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      dot(c, x + look * 3, ey + 2, r * .055);
      line(c, [[x - r * .14, ey - r * .3], [x + r * .14, ey - r * .34]], 5);
      continue;
    }
    // pupil sits low, the lid cuts across it
    dot(c, x + look * 2, ey + r * .03, r * .06);
    const tilt = mood === 'angry' ? s * -0.1 : mood === 'happy' ? 0 : s * 0.02;
    c.save(); c.translate(x, ey - r * .02); c.rotate(tilt);
    if (mood === 'happy') line(c, [[-r * .13, r * .03], [0, -r * .1, r * .13, r * .03]], 5);
    else line(c, [[-r * .15, 0], [r * .15, 0]], 5);
    c.restore();
    // brows
    const by = ey - r * (mood === 'angry' ? .2 : .26);
    const bt = mood === 'angry' ? s * -0.35 : mood === 'smug' ? s * 0.12 : 0.05 * s;
    c.save(); c.translate(x, by); c.rotate(bt); line(c, [[-r * .12, 0], [r * .12, 0]], 4.5); c.restore();
  }
  const mx = cx + r * 0.16 * look, my = cy + r * 0.38;
  if (mood === 'shock') { c.beginPath(); c.ellipse(mx, my, r * .09, r * .12, 0, 0, Math.PI * 2); c.fillStyle = INK; c.fill(); }
  else if (mood === 'happy') line(c, [[mx - r * .2, my - r * .04], [mx, my + r * .14, mx + r * .2, my - r * .06]], 5);
  else if (mood === 'angry') line(c, [[mx - r * .14, my + r * .04], [mx, my - r * .05, mx + r * .14, my + r * .04]], 5);
  else line(c, [[mx - r * .12, my], [mx + r * .02, my + r * .05, mx + r * .14, my - r * .04]], 4.5); // smirk
}

// ---- hats --------------------------------------------------------------
function hat(c, type, cx, top, r) {
  if (type === 'beret') { // gaucho boina, as in Part 1
    shape(c, c => { c.ellipse(cx + r * .08, top + r * .12, r * .92, r * .3, -0.08, 0, Math.PI * 2); }, '#23262c');
    dot(c, cx + r * .1, top - r * .2, r * .07, '#23262c');
    return;
  }
  if (type === 'alpine') { // Tyrolean felt hat with a red band and feather
    shape(c, c => { c.moveTo(cx - r * .62, top + r * .32); c.quadraticCurveTo(cx - r * .55, top - r * .38, cx, top - r * .42);
      c.quadraticCurveTo(cx + r * .55, top - r * .38, cx + r * .62, top + r * .32); }, '#3d5a3f');
    c.fillStyle = '#b8322b'; c.fillRect(cx - r * .6, top + r * .1, r * 1.2, r * .16);
    shape(c, c => c.ellipse(cx, top + r * .34, r * 1.05, r * .15, 0, 0, Math.PI * 2), '#34503a', 6);
    line(c, [[cx + r * .35, top + r * .1], [cx + r * .75, top - r * .55, cx + r * .62, top - r * .7]], 6);
  } else if (type === 'helmet') { // army helmet
    shape(c, c => { c.moveTo(cx - r * 1.02, top + r * .52); c.quadraticCurveTo(cx - r * .95, top - r * .42, cx, top - r * .45);
      c.quadraticCurveTo(cx + r * .95, top - r * .42, cx + r * 1.02, top + r * .52); }, '#5d6b45');
    line(c, [[cx - r * 1.1, top + r * .52], [cx + r * 1.1, top + r * .52]], 9);
  } else if (type === 'cap') { // baseball cap
    shape(c, c => { c.moveTo(cx - r * .85, top + r * .35); c.quadraticCurveTo(cx - r * .8, top - r * .45, cx, top - r * .45);
      c.quadraticCurveTo(cx + r * .8, top - r * .45, cx + r * .85, top + r * .35); }, '#f2f2ee');
    c.fillStyle = '#b8322b'; c.fillRect(cx - r * .82, top + r * .12, r * 1.64, r * .22);
    shape(c, c => c.ellipse(cx + r * .7, top + r * .36, r * .5, r * .11, 0, 0, Math.PI * 2), '#b8322b', 6);
  } else if (type === 'official') { // peaked officer cap for German bureaucrats
    shape(c, c => { c.moveTo(cx - r * .9, top + r * .3); c.lineTo(cx - r * 1.05, top - r * .18); c.lineTo(cx + r * 1.05, top - r * .18); c.lineTo(cx + r * .9, top + r * .3); }, '#454c57');
    shape(c, c => c.ellipse(cx + r * .1, top + r * .36, r * .8, r * .12, 0, 0, Math.PI * 2), '#22262d', 6);
    dot(c, cx, top + r * .06, r * .1, '#e2b33c');
  }
}

// ---- stickman ----------------------------------------------------------
// opts: shirt, hat, pose (stand|fight|cheer|point|shrug|walk|carry|sign), mood, look (1 right / -1 left),
//       extras: { gloves, glasses, mustache, papers, tie, step }
export function drawPerson(c, opts = {}) {
  const { shirt = '#2c9c8f', hat: hatType = 'none', pose = 'stand', mood = 'bored', look = 1, extras = {} } = opts;
  const step = extras.step || 0;
  const hipY = 520, shoulderY = 380, cx = 200;
  // legs
  const lx = [cx - 26, cx + 26];
  const legSwing = pose === 'walk' ? 26 * Math.sin(step) : 0;
  line(c, [[lx[0], hipY - 6], [lx[0] - 6 - legSwing, 650], [lx[0] - 4 - legSwing * 1.4, 772]], 10);
  line(c, [[lx[1], hipY - 6], [lx[1] + 6 + legSwing, 650], [lx[1] + 4 + legSwing * 1.4, 772]], 10);
  // shoes
  for (const [x, s] of [[lx[0] - 4 - legSwing * 1.4, -1], [lx[1] + 4 + legSwing * 1.4, 1]])
    shape(c, c => c.ellipse(x + s * 4 + look * 8, 774, 24, 10, 0, 0, Math.PI * 2), INK, 2);

  // arms (behind torso for some poses)
  const sh = [[cx - 58, shoulderY + 22], [cx + 58, shoulderY + 22]];
  const arm = {
    stand: [[[cx - 92, 470], [cx - 86, 548]], [[cx + 92, 470], [cx + 86, 548]]],
    walk: [[[cx - 86 + legSwing * .6, 468], [cx - 70 + legSwing, 540]], [[cx + 86 - legSwing * .6, 468], [cx + 70 - legSwing, 540]]],
    cheer: [[[cx - 112, 300], [cx - 120, 205]], [[cx + 112, 300], [cx + 120, 205]]],
    fight: [[[cx - 50, 470], [cx + 10, 430]], [[cx + 120, 420], [cx + 175, 360]]],
    point: [[[cx - 92, 470], [cx - 86, 548]], [[cx + 130, 380], [cx + 190, 350]]],
    shrug: [[[cx - 120, 420], [cx - 140, 360]], [[cx + 120, 420], [cx + 140, 360]]],
    carry: [[[cx - 70, 470], [cx - 10, 455]], [[cx + 70, 470], [cx + 10, 455]]],
    sign: [[[cx - 92, 470], [cx - 86, 548]], [[cx + 70, 470], [cx + 120, 500]]],
  }[pose] || [[[cx - 92, 470], [cx - 86, 548]], [[cx + 92, 470], [cx + 86, 548]]];
  const hands = [];
  arm.forEach(([el, hd], i) => { line(c, [sh[i], el, hd], 9); hands.push(hd); });

  // torso: rounded tunic, darker side for volume
  const torso = c => {
    c.moveTo(cx - 52, shoulderY + 4); c.quadraticCurveTo(cx, shoulderY - 14, cx + 52, shoulderY + 4);
    c.quadraticCurveTo(cx + 66, 455, cx + 56, hipY + 10); c.quadraticCurveTo(cx, hipY + 26, cx - 56, hipY + 10);
    c.quadraticCurveTo(cx - 66, 455, cx - 52, shoulderY + 4);
  };
  shape(c, torso, shirt, 7);
  shade(c, c => c.rect(cx + 22 * look, shoulderY - 20, 60 * look, 200), torso, darker(shirt));
  c.beginPath(); torso(c); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
  // collar + buttons
  line(c, [[cx - 20, shoulderY + 4], [cx, shoulderY + 30], [cx + 20, shoulderY + 4]], 5);
  if (extras.tie) shape(c, c => { c.moveTo(cx, shoulderY + 28); c.lineTo(cx - 9, shoulderY + 90); c.lineTo(cx, shoulderY + 104); c.lineTo(cx + 9, shoulderY + 90); }, '#7a1f24', 3);
  else for (let i = 0; i < 3; i++) dot(c, cx + 2, shoulderY + 52 + i * 30, 4.5, darker(shirt, .5));
  line(c, [[cx - 54, hipY - 22], [cx + 54, hipY - 22]], 5); // belt line

  // hands: little round fists, or boxing gloves
  for (const [x, y] of hands) {
    if (extras.gloves) shape(c, c => c.ellipse(x, y, 30, 26, 0, 0, Math.PI * 2), '#d23a33', 6);
    else dot(c, x, y, 11);
  }
  if (pose === 'carry' && extras.papers) { // stack of forms held in front
    for (let i = 0; i < 6; i++) shape(c, c => c.rect(cx - 50 + (i % 2) * 4, 440 - i * 14, 100, 14), '#fbfaf3', 3);
  }
  if (pose === 'sign') { // pen in hand
    line(c, [[cx + 120, 500], [cx + 150, 470]], 6);
  }

  // head
  const hy = 245, r = 112;
  shape(c, c => c.arc(cx, hy, r, 0, Math.PI * 2), '#fdfdfb', 7);
  shade(c, c => c.arc(cx - 40 * look, hy - 30, r * 1.02, 0, Math.PI * 2), c => c.arc(cx, hy, r - 3, 0, Math.PI * 2), 'rgba(0,0,0,0)');
  // soft shading crescent on the far side
  c.save(); c.beginPath(); c.arc(cx, hy, r - 3.5, 0, Math.PI * 2); c.clip();
  const g = c.createRadialGradient(cx - 30 * look, hy - 40, r * .55, cx - 10 * look, hy - 10, r * 1.15);
  g.addColorStop(0, 'rgba(220,214,206,0)'); g.addColorStop(1, 'rgba(160,150,140,.55)');
  c.fillStyle = g; c.fillRect(cx - r, hy - r, r * 2, r * 2); c.restore();
  face(c, cx, hy, r, mood, look);
  if (extras.mustache) shape(c, c => { const mx = cx + 18 * look, my = hy + 30;
    c.moveTo(mx - 34, my + 6); c.quadraticCurveTo(mx, my - 14, mx + 34, my + 6); c.quadraticCurveTo(mx, my + 2, mx - 34, my + 6); }, '#5a3b2a', 3);
  if (extras.glasses) for (const s of [-1, 1]) { c.beginPath(); c.arc(cx + 13 * look + s * 40, hy - 4, 24, 0, Math.PI * 2); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); }
  hat(c, hatType, cx, hy - r * .78, r);
}

// ---- kangaroo ----------------------------------------------------------
// Same flat language: outlined tan body, pale belly, deadpan half-lid eyes. Faces right.
export function drawRoo(c, opts = {}) {
  const { pose = 'stand', mood = 'bored', extras = {} } = opts;
  const fur = '#c48446', belly = '#ecd0a6';
  // tail
  shape(c, c => { c.moveTo(150, 600); c.quadraticCurveTo(40, 690, 6, 770); c.quadraticCurveTo(80, 735, 175, 680); }, fur, 7);
  // back leg + big foot
  shape(c, c => { c.moveTo(140, 560); c.quadraticCurveTo(110, 700, 190, 720); c.quadraticCurveTo(255, 700, 245, 610); }, fur, 7);
  shape(c, c => { c.moveTo(165, 745); c.quadraticCurveTo(185, 712, 230, 718); c.lineTo(330, 752); c.quadraticCurveTo(340, 778, 300, 780); c.lineTo(175, 780); c.quadraticCurveTo(150, 772, 165, 745); }, darker(fur, .92), 7);
  // body: pear shape
  const body = c => { c.moveTo(205, 300); c.quadraticCurveTo(110, 360, 120, 560); c.quadraticCurveTo(140, 690, 230, 680);
    c.quadraticCurveTo(300, 660, 285, 520); c.quadraticCurveTo(275, 380, 245, 300); };
  shape(c, body, fur, 7);
  shade(c, c => c.ellipse(240, 520, 50, 150, 0, 0, Math.PI * 2), body, belly);
  shade(c, c => c.rect(100, 280, 50, 420), body, darker(fur, .86));
  c.beginPath(); body(c); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
  // arms
  const arms = {
    stand: [[[270, 400], [300, 450], [292, 480]], [[250, 410], [270, 470], [262, 500]]],
    fight: [[[270, 400], [320, 410], [350, 370]], [[250, 410], [300, 450], [330, 440]]],
    cheer: [[[260, 380], [300, 300], [318, 230]], [[230, 390], [200, 300], [190, 230]]],
    type: [[[270, 400], [320, 440], [352, 452]], [[250, 410], [300, 455], [334, 468]]],
    point: [[[270, 400], [330, 380], [380, 360]], [[250, 410], [270, 470], [262, 500]]],
  }[pose] || [[[270, 400], [300, 450], [292, 480]], [[250, 410], [270, 470], [262, 500]]];
  for (const a of arms) {
    line(c, a, 10);
    const [x, y] = a[a.length - 1];
    if (extras.gloves) shape(c, c => c.ellipse(x, y, 26, 23, 0, 0, Math.PI * 2), '#d23a33', 6); else dot(c, x, y, 10);
  }
  // head: ears, long muzzle
  const hx = 245, hy = 215;
  for (const [x, rot] of [[-28, -0.32], [12, -0.12]]) {
    c.save(); c.translate(hx + x, hy - 70); c.rotate(rot);
    shape(c, c => c.ellipse(0, -40, 24, 66, 0, 0, Math.PI * 2), fur, 7);
    shape(c, c => c.ellipse(0, -34, 11, 44, 0, 0, Math.PI * 2), '#e3a98a', 0);
    c.restore();
  }
  const head = c => { c.moveTo(hx - 75, hy - 10); c.quadraticCurveTo(hx - 70, hy - 95, hx + 10, hy - 90);
    c.quadraticCurveTo(hx + 60, hy - 85, hx + 80, hy - 40); c.quadraticCurveTo(hx + 140, hy - 30, hx + 148, hy + 10);
    c.quadraticCurveTo(hx + 145, hy + 50, hx + 80, hy + 52); c.quadraticCurveTo(hx - 30, hy + 75, hx - 75, hy - 10); };
  shape(c, head, fur, 7);
  shade(c, c => c.ellipse(hx + 90, hy + 30, 70, 32, 0, 0, Math.PI * 2), head, belly);
  c.beginPath(); head(c); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
  shape(c, c => c.ellipse(hx + 140, hy - 2, 15, 11, 0, 0, Math.PI * 2), INK, 2); // nose
  // eye: white with half lid, like the stickmen
  shape(c, c => c.ellipse(hx + 28, hy - 30, 26, 24, 0, 0, Math.PI * 2), '#fdfdfb', 5);
  if (mood === 'shock') { dot(c, hx + 34, hy - 30, 9); }
  else {
    dot(c, hx + 34, hy - 22, 9);
    c.save(); c.beginPath(); c.ellipse(hx + 28, hy - 30, 24, 22, 0, 0, Math.PI * 2); c.clip();
    c.fillStyle = fur; c.fillRect(hx, hy - 60, 60, mood === 'happy' ? 24 : 30); c.restore();
    line(c, [[hx + 4, hy - (mood === 'happy' ? 34 : 29)], [hx + 52, hy - (mood === 'angry' ? 36 : 29)]], 5);
  }
  // mouth
  if (mood === 'happy') line(c, [[hx + 96, hy + 30], [hx + 115, hy + 42, hx + 134, hy + 28]], 5);
  else line(c, [[hx + 100, hy + 34], [hx + 132, hy + 30]], 5);
  if (extras.hat) hat(c, extras.hat, hx + 10, hy - 72, 80);
}

// Paint a character onto a fresh canvas (400 x 800 logical, `scale` x resolution).
export function charCanvas(kind, opts, scale = 1) {
  const cv = document.createElement('canvas'); cv.width = 400 * scale; cv.height = 800 * scale;
  const c = cv.getContext('2d'); c.scale(scale, scale);
  (kind === 'roo' ? drawRoo : drawPerson)(c, opts);
  return cv;
}
