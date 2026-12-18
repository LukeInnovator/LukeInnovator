// The 3D world, built with three.js through react-three-fiber: Nyhavn (Copenhagen's harbour street) and the café inside.
// Everything is driven by the time t (seconds), so every frame renders the same way every time.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {B, BS, BE, beatAt, clamp, ease, back, wt} from './timeline';

type V3 = [number, number, number];
const NV: V3 = [0, 0, -80]; // Nyhavn sits away from the café set
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

// ---------- textures painted on a 2D canvas ----------
function canvasTex(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; paint(cv.getContext('2d')!);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
}
export function nordicFlag(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, kind: 'dk' | 'se' | 'no') {
  const col = {dk: ['#c8102e', '#ffffff', null], se: ['#006aa7', '#fecc00', null], no: ['#ba0c2f', '#ffffff', '#00205b']}[kind];
  const cx = x + w * 0.36, cw = h * (kind === 'no' ? 0.25 : 0.2);
  c.fillStyle = col[0]!; c.fillRect(x, y, w, h);
  c.fillStyle = col[1]!; c.fillRect(cx - cw / 2, y, cw, h); c.fillRect(x, y + h / 2 - cw / 2, w, cw);
  if (col[2]) { const iw = cw * 0.5; c.fillStyle = col[2]; c.fillRect(cx - iw / 2, y, iw, h); c.fillRect(x, y + h / 2 - iw / 2, w, iw); }
}
const font = (px: number, wgt = 900) => `${wgt} ${px}px Inter, "DejaVu Sans", Arial, sans-serif`;

// ---------- small building blocks ----------
const Box: React.FC<{p: V3; s: V3; c: string; r?: V3; cast?: boolean; e?: number}> = ({p, s, c, r = [0, 0, 0], cast = true, e = 0}) => (
  <mesh position={p} rotation={r} castShadow={cast} receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={0.8} emissive={c} emissiveIntensity={e} />
  </mesh>
);
const Cyl: React.FC<{p: V3; r: number; r2?: number; h: number; c: string; rot?: V3; seg?: number}> = ({p, r, r2, h, c, rot = [0, 0, 0], seg = 32}) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
    <meshStandardMaterial color={c} roughness={0.6} />
  </mesh>
);
const Ball: React.FC<{p: V3; r: number; c: string; s?: V3; rough?: number}> = ({p, r, c, s = [1, 1, 1], rough = 0.55}) => (
  <mesh position={p} scale={s} castShadow>
    <sphereGeometry args={[r, 32, 24]} />
    <meshStandardMaterial color={c} roughness={rough} />
  </mesh>
);

// ---------- Nyhavn ----------
const HOUSE_COLS = ['#e7a33e', '#c9473a', '#2f6f9f', '#f2d16b', '#78a86f', '#d9774a', '#f0e6cf', '#b8463c', '#4d8fb5', '#e9c46a'];
function House({x, z, w, h, col, face, sign}: {x: number; z: number; w: number; h: number; col: string; face: 1 | -1; sign?: boolean}) {
  const d = 3;
  const roof = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, 1.4); s.lineTo(d / 2, 0); s.closePath(); return s; }, []);
  const wins: V3[] = [];
  const rows = Math.floor((h - 1.6) / 1.15), cols = Math.max(2, Math.floor(w / 0.75));
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) wins.push([face * (d / 2 + 0.01), 1.9 + r * 1.15, -w / 2 + (k + 0.5) * (w / cols)]);
  return (
    <group position={[x, 0, z]}>
      <Box p={[0, h / 2, 0]} s={[d, h, w]} c={col} />
      <mesh position={[-0, h, w / 2 + 0.02]} rotation={[0, 0, 0]} castShadow>
        <extrudeGeometry args={[roof, {depth: w + 0.04, bevelEnabled: false}]} />
        <meshStandardMaterial color="#8c3b2a" roughness={0.9} />
      </mesh>
      {wins.map((p, i) => (
        <group key={i} position={p} rotation={[0, (face * Math.PI) / 2, 0]}>
          <mesh position={[0, 0, 0.005]}><planeGeometry args={[0.46, 0.66]} /><meshStandardMaterial color="#f7f3ea" /></mesh>
          <mesh position={[0, 0, 0.012]}><planeGeometry args={[0.36, 0.54]} /><meshStandardMaterial color="#27333d" roughness={0.2} metalness={0.3} /></mesh>
        </group>
      ))}
      <group position={[face * (d / 2 + 0.01), 0, 0]} rotation={[0, (face * Math.PI) / 2, 0]}>
        <mesh position={[0, 0.65, 0.01]}><planeGeometry args={[0.7, 1.3]} /><meshStandardMaterial color={sign ? '#3b2a1f' : '#5a4636'} /></mesh>
        {sign && <SignBoard />}
      </group>
    </group>
  );
}
function SignBoard() {
  const tex = useMemo(() => canvasTex(512, 160, (c) => {
    c.fillStyle = '#1f3b2d'; c.fillRect(0, 0, 512, 160); c.strokeStyle = '#e9c46a'; c.lineWidth = 10; c.strokeRect(8, 8, 496, 144);
    c.fillStyle = '#f7efd8'; c.font = font(86); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KAFFE', 256, 84);
  }), []);
  return <mesh position={[0, 1.75, 0.06]}><planeGeometry args={[1.5, 0.47]} /><meshStandardMaterial map={tex} /></mesh>;
}
function Boat({p, col, t, ph}: {p: V3; col: string; t: number; ph: number}) {
  const bob = 0.05 * Math.sin(t * 1.6 + ph), roll = 0.04 * Math.sin(t * 1.2 + ph);
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, 0, roll]}>
      <Box p={[0, 0.2, 0]} s={[1.1, 0.4, 3.2]} c={col} />
      <Box p={[0, 0.43, 0]} s={[0.9, 0.08, 2.9]} c="#c89b6a" />
      <Cyl p={[0, 2.0, 0.3]} r={0.05} h={3.2} c="#7a5a3c" />
    </group>
  );
}
function Nyhavn({t}: {t: number}) {
  const houses = useMemo(() => {
    const out: {x: number; z: number; w: number; h: number; col: string; face: 1 | -1; sign?: boolean}[] = [];
    [-1, 1].forEach((side) => { let z = 26; let k = side > 0 ? 3 : 0;
      while (z > -40) { const w = 1.7 + ((k * 7) % 5) * 0.22, h = 4.3 + ((k * 3) % 4) * 0.7;
        out.push({x: side * 5, z: z - w / 2, w, h, col: HOUSE_COLS[k % HOUSE_COLS.length], face: (-side) as 1 | -1, sign: side < 0 && Math.abs(z - w / 2 - 2) < 1.2});
        z -= w + 0.02; k++; } });
    return out;
  }, []);
  return (
    <group position={NV}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, -5]} receiveShadow><planeGeometry args={[6.4, 80]} /><meshStandardMaterial color="#2f6f86" roughness={0.15} metalness={0.2} /></mesh>
      {[-1, 1].map((s) => <Box key={s} p={[s * 3.7, -0.05, -5]} s={[1.6, 0.5, 80]} c="#b9b1a3" cast={false} />)}
      {houses.map((h, i) => <House key={i} {...h} />)}
      {[[-1.9, -0.15, 8], [1.8, -0.15, 1], [-1.8, -0.15, -7], [1.9, -0.15, -14], [-1.9, -0.15, -22]].map((p, i) => <Boat key={i} p={p as V3} col={['#f4f1ea', '#2b4c7e', '#c33c2f', '#f2d16b', '#ffffff'][i]} t={t} ph={i} />)}
    </group>
  );
}

// ---------- the café ----------
function Cafe({t}: {t: number}) {
  const floor = useMemo(() => canvasTex(1024, 1024, (c) => {
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#a8774e' : '#b5845a'; c.fillRect(0, i * 64, 1024, 64); c.fillStyle = 'rgba(60,35,20,.35)'; c.fillRect(0, i * 64, 1024, 3);
      for (let k = 0; k < 3; k++) c.fillRect(((i * 397 + k * 331) % 1024), i * 64, 3, 64); }
  }), []);
  const view = useMemo(() => canvasTex(1024, 512, (c) => { // Nyhavn through the window
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#9fd0ef'); g.addColorStop(1, '#e8f3f7'); c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    let x = -20; let k = 0; while (x < 1024) { const w = 90 + (k * 37) % 50, h = 250 + (k * 53) % 120; c.fillStyle = HOUSE_COLS[k % HOUSE_COLS.length]; c.fillRect(x, 512 - h, w, h);
      c.fillStyle = '#8c3b2a'; c.beginPath(); c.moveTo(x, 512 - h); c.lineTo(x + w / 2, 512 - h - 50); c.lineTo(x + w, 512 - h); c.fill();
      c.fillStyle = '#f7f3ea'; for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) c.fillRect(x + 18 + q * (w - 50), 512 - h + 30 + r * 70, 22, 34);
      x += w; k++; }
    c.fillStyle = '#2f6f86'; c.fillRect(0, 470, 1024, 42);
  }), []);
  const lampOn = 1;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[9, 9]} /><meshStandardMaterial map={floor} roughness={0.7} /></mesh>
      {/* back wall with a big window onto Nyhavn */}
      <Box p={[0, 2, -2.4]} s={[9, 4, 0.1]} c="#e9e2d3" cast={false} />
      <mesh position={[0.8, 1.75, -2.34]}><planeGeometry args={[2.8, 1.5]} /><meshBasicMaterial map={view} toneMapped={false} /></mesh>
      {[[0.8, 2.52, 3, 0.08], [0.8, 0.98, 3, 0.08], [-0.62, 1.75, 0.08, 1.6], [2.22, 1.75, 0.08, 1.6], [0.8, 1.75, 0.06, 1.5]].map(([x, y, w, h], i) => <Box key={i} p={[x, y, -2.32]} s={[w, h, 0.06]} c="#f7f3ea" cast={false} />)}
      <Box p={[-4.4, 2, 0]} s={[0.1, 4, 9]} c="#d8cdb8" cast={false} />
      <Box p={[4.4, 2, 0]} s={[0.1, 4, 9]} c="#d8cdb8" cast={false} />
      {/* wainscot */}
      <Box p={[0, 0.45, -2.33]} s={[9, 0.9, 0.04]} c="#2e5a46" cast={false} />
      {/* counter with an espresso machine */}
      <group position={[-2.6, 0, -1.8]}>
        <Box p={[0, 0.5, 0]} s={[1.8, 1, 0.7]} c="#6b4430" />
        <Box p={[0, 1.02, 0]} s={[1.9, 0.06, 0.78]} c="#efe9df" />
        <Box p={[-0.3, 1.3, -0.05]} s={[0.55, 0.5, 0.4]} c="#b7bcc2" />
        <Cyl p={[0.4, 1.17, 0]} r={0.06} h={0.24} c="#f4f1ea" />
      </group>
      {/* plant */}
      <group position={[3.4, 0, -1.7]}>
        <Cyl p={[0, 0.25, 0]} r={0.22} r2={0.17} h={0.5} c="#c56b3f" />
        {[0, 1, 2, 3, 4].map((k) => <Ball key={k} p={[0.18 * Math.cos(k * 1.3), 0.75 + 0.08 * k, 0.18 * Math.sin(k * 1.3)]} r={0.26} c="#4f8a4b" />)}
      </group>
      {/* pendant lamp */}
      <Cyl p={[0, 3.2, 0]} r={0.01} h={1.2} c="#222" />
      <mesh position={[0, 2.55, 0]}><coneGeometry args={[0.35, 0.3, 32, 1, true]} /><meshStandardMaterial color="#e2b13c" side={THREE.DoubleSide} emissive="#e2b13c" emissiveIntensity={0.15} /></mesh>
      <pointLight position={[0, 2.35, 0]} intensity={4 * lampOn} distance={6} color="#ffd9a0" />
      {/* table */}
      <Cyl p={[0, 0.74, 0]} r={0.85} h={0.05} c="#f3efe6" seg={48} />
      <Cyl p={[0, 0.37, 0]} r={0.06} h={0.72} c="#2a2a2a" />
      <Cyl p={[0, 0.02, 0]} r={0.35} h={0.04} c="#2a2a2a" />
    </group>
  );
}
function Chair({p, ry}: {p: V3; ry: number}) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Box p={[0, 0.46, 0]} s={[0.5, 0.05, 0.5]} c="#3a2a1e" />
      <Box p={[0, 0.8, -0.23]} s={[0.5, 0.6, 0.05]} c="#3a2a1e" />
      {[[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]].map(([x, z], i) => <Cyl key={i} p={[x, 0.22, z]} r={0.02} h={0.44} c="#2a1e15" />)}
    </group>
  );
}

// ---------- a seated Scandinavian ----------
type Mood = 'bored' | 'smile' | 'shock' | 'sleep';
type PersonP = {p: V3; ry: number; sweater: string; trim: string; hat?: string; scarf?: string; mood: Mood; talk?: number; nod?: number; spin?: number; headset?: boolean; slump?: number; hidden?: boolean};
const SKIN = '#f6f2ea', INK = '#1d1b1a';
function Person(o: PersonP) {
  if (o.hidden) return null;
  const lid = o.mood === 'bored' ? 0.55 : o.mood === 'sleep' ? 1 : 0;
  return (
    <group position={o.p} rotation={[0, o.ry, 0]}>
      {/* legs + torso */}
      <Cyl p={[-0.1, 0.48, 0.18]} r={0.07} h={0.42} c="#2d3440" rot={[Math.PI / 2, 0, 0]} />
      <Cyl p={[0.1, 0.48, 0.18]} r={0.07} h={0.42} c="#2d3440" rot={[Math.PI / 2, 0, 0]} />
      <Cyl p={[-0.1, 0.24, 0.38]} r={0.06} h={0.46} c="#2d3440" />
      <Cyl p={[0.1, 0.24, 0.38]} r={0.06} h={0.46} c="#2d3440" />
      <group rotation={[(o.slump ?? 0) * 0.5, 0, 0]} position={[0, 0.5, 0]}>
        <mesh position={[0, 0.36, 0]} castShadow><capsuleGeometry args={[0.22, 0.34, 8, 24]} /><meshStandardMaterial color={o.sweater} roughness={0.9} /></mesh>
        <mesh position={[0, 0.34, 0.005]} castShadow scale={[1.01, 0.18, 1.01]}><capsuleGeometry args={[0.22, 0.34, 8, 24]} /><meshStandardMaterial color={o.trim} roughness={0.9} /></mesh>
        {o.scarf && <mesh position={[0, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.15, 0.06, 12, 24]} /><meshStandardMaterial color={o.scarf} /></mesh>}
        {/* arms resting toward the table */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.24, 0.58, 0]} rotation={[-1.05, 0, s * 0.12]}>
            <Cyl p={[0, -0.22, 0]} r={0.055} h={0.44} c={o.sweater} />
            <Ball p={[0, -0.46, 0]} r={0.065} c={SKIN} />
          </group>
        ))}
        {/* head: nods around the neck, can spin */}
        <group position={[0, 0.72, 0]} rotation={[(o.nod ?? 0) + (o.slump ?? 0) * 0.9, o.spin ?? 0, 0]}>
          <Ball p={[0, 0.3, 0]} r={0.3} c={SKIN} rough={0.5} />
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.105, 0.34, 0.265]}>
              <Ball p={[0, 0, 0]} r={o.mood === 'shock' ? 0.06 : 0.048} c="#ffffff" />
              <Ball p={[0, 0, 0.03]} r={o.mood === 'shock' ? 0.03 : 0.026} c={INK} />
              {lid > 0 && <mesh position={[0, 0.06 - 0.06 * lid, 0.01]} scale={[1.15, 0.55 * lid + 0.1, 1]}><sphereGeometry args={[0.055, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={SKIN} /></mesh>}
              <Box p={[0, o.mood === 'shock' ? 0.1 : 0.07, 0.02]} s={[0.09, 0.018, 0.01]} c={INK} r={[0, 0, s * (o.mood === 'smile' ? -0.15 : o.mood === 'shock' ? 0.25 : 0.05)]} />
            </group>
          ))}
          {/* mouth: smile arc, or opening while talking */}
          {o.mood === 'smile' && !(o.talk && o.talk > 0.05)
            ? <mesh position={[0, 0.2, 0.28]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.07, 0.014, 8, 24, Math.PI]} /><meshStandardMaterial color={INK} /></mesh>
            : <Ball p={[0, 0.19, 0.285]} r={0.045} c="#5a2320" s={[1.2, 0.25 + 0.9 * (o.talk ?? (o.mood === 'shock' ? 0.8 : 0)), 0.4]} />}
          {o.hat && <group position={[0, 0.48, 0]}>
            <mesh castShadow><sphereGeometry args={[0.29, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={o.hat} roughness={0.95} /></mesh>
            <Cyl p={[0, 0.01, 0]} r={0.3} h={0.07} c={o.trim} />
            <Ball p={[0, 0.3, 0]} r={0.07} c={o.trim} />
          </group>}
          {o.headset && <group>
            <mesh position={[0, 0.33, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.31, 0.02, 8, 32, Math.PI]} /><meshStandardMaterial color="#222" /></mesh>
            {[-1, 1].map((s) => <Cyl key={s} p={[s * 0.3, 0.3, 0]} r={0.07} h={0.06} c="#222" rot={[0, 0, Math.PI / 2]} />)}
            <Cyl p={[-0.2, 0.18, 0.2]} r={0.012} h={0.3} c="#222" rot={[0.9, 0.6, 0]} />
            <Ball p={[-0.1, 0.17, 0.3]} r={0.03} c="#e0302b" />
          </group>}
        </group>
      </group>
    </group>
  );
}

// ---------- props on the table ----------
function FlagPick({p, kind, ry = 0}: {p: V3; kind: 'dk' | 'se' | 'no'; ry?: number}) {
  const tex = useMemo(() => canvasTex(128, 96, (c) => nordicFlag(c, 0, 0, 128, 96, kind)), [kind]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Cyl p={[0, 0.12, 0]} r={0.006} h={0.24} c="#d9c7a3" />
      <mesh position={[0.055, 0.205, 0]}><planeGeometry args={[0.11, 0.08]} /><meshStandardMaterial map={tex} side={THREE.DoubleSide} /></mesh>
      <Cyl p={[0, 0.005, 0]} r={0.025} h={0.01} c="#d9c7a3" />
    </group>
  );
}
function Cup({p}: {p: V3}) {
  return (
    <group position={p}>
      <Cyl p={[0, 0.005, 0]} r={0.1} h={0.01} c="#f7f5f0" />
      <Cyl p={[0, 0.055, 0]} r={0.055} r2={0.045} h={0.09} c="#f7f5f0" />
      <Cyl p={[0, 0.098, 0]} r={0.05} h={0.004} c="#5b3a22" />
      <mesh position={[0.06, 0.06, 0]}><torusGeometry args={[0.024, 0.008, 8, 16]} /><meshStandardMaterial color="#f7f5f0" /></mesh>
    </group>
  );
}
function Paper({t, k}: {t: number; k: number}) {
  const tex = useMemo(() => canvasTex(512, 680, (c) => {
    c.fillStyle = '#fbf8f1'; c.fillRect(0, 0, 512, 680); c.strokeStyle = '#c9d6e3'; c.lineWidth = 3;
    for (let y = 120; y < 660; y += 46) { c.beginPath(); c.moveTo(30, y); c.lineTo(482, y); c.stroke(); }
    c.fillStyle = INK; c.font = font(44); c.fillText('ON PAPER', 40, 80);
  }), []);
  if (k <= 0) return null;
  return <mesh position={[0, 0.771 + 0.4 * (1 - k), 0.25 + 1.2 * (1 - k)]} rotation={[-Math.PI / 2, 0, 0.08 * (1 - k)]} receiveShadow><planeGeometry args={[0.55, 0.73]} /><meshStandardMaterial map={tex} /></mesh>;
}
function Receipt({k}: {k: number}) {
  const tex = useMemo(() => canvasTex(360, 640, (c) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 360, 640); c.fillStyle = INK; c.textAlign = 'center';
    c.font = font(40); c.fillText('NYHAVN KAFFE', 180, 70); c.font = font(26, 600); c.fillText('Copenhagen', 180, 108);
    c.fillRect(30, 130, 300, 3); c.textAlign = 'left'; c.font = font(28, 600);
    [['2 x kaffe', ''], ['1 x kanelsnegl', '']].forEach(([a], i) => c.fillText(a, 34, 185 + i * 44));
    c.fillRect(30, 290, 300, 3); c.font = font(30); c.fillText('TOTAL:', 34, 345);
    c.textAlign = 'center'; c.font = font(44); c.fillStyle = '#c8102e'; c.fillText('halvtreds', 180, 420); c.fillText('kroner', 180, 472);
    c.fillStyle = INK; c.font = font(24, 600); c.fillText('tak for i dag!', 180, 590);
  }), []);
  if (k <= 0) return null;
  return <mesh position={[0.15, 0.772 + 0.3 * (1 - k), 0.32 + 0.8 * (1 - k)]} rotation={[-Math.PI / 2, 0, -0.12]}><planeGeometry args={[0.32, 0.57]} /><meshStandardMaterial map={tex} /></mesh>;
}
function Breakfast({k}: {k: number}) {
  if (k <= 0) return null;
  return (
    <group position={[0, 0.77, -0.45]} scale={k}>
      <Cyl p={[0, 0.01, 0]} r={0.18} h={0.02} c="#ffffff" />
      <Ball p={[0.04, 0.03, 0]} r={0.06} c="#ffffff" s={[1.3, 0.3, 1]} />
      <Ball p={[0.06, 0.04, 0]} r={0.028} c="#f2b52b" s={[1, 0.5, 1]} />
      <Box p={[-0.07, 0.03, 0.02]} s={[0.12, 0.03, 0.09]} c="#c98d4b" />
    </group>
  );
}
function WallClock({t, hour}: {t: number; hour: number}) {
  const face = useMemo(() => canvasTex(256, 256, (c) => {
    c.fillStyle = '#fffdf7'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.lineWidth = 10; c.strokeStyle = INK; c.stroke();
    c.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.fillRect(128 + 100 * Math.sin(a) - 4, 128 - 100 * Math.cos(a) - 4, 8, 8); }
  }), []);
  const hA = -((hour % 12) / 12) * Math.PI * 2, mA = -((hour % 1) * Math.PI * 2);
  return (
    <group position={[-1.6, 2.6, -2.33]}>
      <mesh><circleGeometry args={[0.3, 48]} /><meshStandardMaterial map={face} /></mesh>
      <mesh position={[0, 0, 0.01]} rotation={[0, 0, hA]}><planeGeometry args={[0.03, 0.32]} /><meshBasicMaterial color={INK} /></mesh>
      <mesh position={[0, 0, 0.015]} rotation={[0, 0, mA]}><planeGeometry args={[0.02, 0.48]} /><meshBasicMaterial color="#c8102e" /></mesh>
    </group>
  );
}
function TentCard({k}: {k: number}) {
  const tex = useMemo(() => canvasTex(512, 200, (c) => {
    c.fillStyle = '#00205b'; c.fillRect(0, 0, 512, 200); nordicFlag(c, 24, 54, 120, 90, 'no');
    c.fillStyle = '#fff'; c.font = font(44); c.fillText('CUSTOMER', 165, 92); c.fillText('SUPPORT', 165, 146);
  }), []);
  if (k <= 0) return null;
  return <mesh position={[0, 0.85, -0.42]} rotation={[-0.25, 0, 0]} scale={k}><planeGeometry args={[0.4, 0.16]} /><meshStandardMaterial map={tex} /></mesh>;
}

// ---------- camera: one move per beat (position, look-at), eased ----------
const SHOTS: [V3, V3, V3, V3][] = [
  /* 0 Nyhavn fly-in */ [add(NV, [0, 7, 28]), add(NV, [0, 3, -10]), add(NV, [-1.1, 1.7, 5.8]), add(NV, [-3.6, 1.3, 1.9])],
  /* 1 family table   */ [[0, 2.3, 4.6], [0, 1.0, 0], [0, 2.0, 3.8], [0, 1.05, 0]],
  /* 2 on paper       */ [[0, 2.6, 1.6], [0, 0.75, 0.1], [0, 2.3, 1.2], [0, 0.75, 0.15]],
  /* 3 danish         */ [[0, 2.3, 1.2], [0, 0.75, 0.15], [0, 2.25, 1.15], [0, 0.75, 0.15]],
  /* 4 swedish        */ [[0, 2.25, 1.15], [0, 0.75, 0.15], [0, 2.2, 1.1], [0, 0.75, 0.15]],
  /* 5 twins          */ [[0, 2.2, 1.1], [0, 0.75, 0.15], [0, 1.9, 2.6], [0, 1.1, 0]],
  /* 6 dane speaks    */ [[0.45, 1.85, 4.2], [-0.1, 1.2, 0], [-0.45, 1.85, 3.9], [0.1, 1.2, 0]],
  /* 7 the bill       */ [[0.3, 2.0, 1.5], [0.15, 0.77, 0.3], [0.25, 1.7, 1.15], [0.15, 0.77, 0.3]],
  /* 8 twenties       */ [[0, 1.7, 4.3], [0, 1.2, 0], [0, 1.75, 3.9], [0, 1.2, 0]],
  /* 9 norwegian      */ [[0, 2.0, 4.4], [0.2, 1.1, -0.4], [0, 1.9, 4.0], [0, 1.1, -0.4]],
  /* 10 subtitles     */ [[0, 1.7, 3.0], [0, 1.35, -0.9], [0, 1.6, 2.3], [0, 1.4, -0.9]],
  /* 11 almost        */ [[0, 1.6, 1.0], [0, 1.6, -0.95], [0, 1.62, 0.75], [0, 1.62, -0.95]],
  /* 12 rolig         */ [[0, 1.9, 4.3], [0, 1.2, 0], [0, 1.85, 3.95], [0, 1.2, 0]],
  /* 13 frokost       */ [[1.0, 1.9, 2.4], [-0.4, 1.3, -0.8], [0.6, 1.75, 2.1], [-0.4, 1.3, -0.8]],
  /* 14 neighbours    */ [[0, 2.7, 5.4], [0, 1.1, 0], [0, 2.2, 4.2], [0, 1.15, 0]],
  /* 15 question      */ [[0, 2.2, 4.2], [0, 1.15, 0], [0, 2.1, 3.9], [0, 1.2, 0]],
];
const PUNCH = [wt(5, 'twins'), wt(7, 'fifty'), wt(8, 'twenties'), wt(10, 'legs'), BS(11) + 0.05, wt(12, 'calm'), wt(13, 'lunch', 1), wt(14, 'support')];
const hop = (t: number, t0: number, h = 0.14, d = 0.38) => (t > t0 && t < t0 + d ? h * Math.sin((Math.PI * (t - t0)) / d) : 0);
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
function CameraRig({t}: {t: number}) {
  const {camera} = useThree();
  const i = beatAt(t), u = ease((t - BS(i)) / (BE(i) - BS(i)));
  const [p0, l0, p1, l1] = SHOTS[i];
  let p = lerp3(p0, p1, u), l = lerp3(l0, l1, u);
  // punch-in on the punchlines: quick push toward what we look at, then ease back
  const k = PUNCH.reduce((a, h) => { const x = t - h; return x < 0 || x > 0.9 ? a : Math.max(a, (1 - Math.exp(-x * 30)) * Math.exp(-x * 4)); }, 0) * (i === 0 ? 0 : 0.22);
  p = lerp3(p, l, k);
  // handheld drift so no shot sits still
  if (i > 0) p = [p[0] + 0.03 * Math.sin(t * 0.9) + 0.012 * Math.sin(t * 2.3), p[1] + 0.02 * Math.sin(t * 1.3 + 1), p[2]];
  if (i === 11) { const k = Math.sin(t * 60) * 0.01; p = [p[0] + k, p[1], p[2]]; } // record-scratch shake
  camera.position.set(...p); camera.lookAt(...l); camera.updateProjectionMatrix();
  return null;
}

// ---------- who is where, and what they do, at time t ----------
export function World({t}: {t: number}) {
  const i = beatAt(t);
  const inNyhavn = i === 0;
  const danePos: V3 = [-0.95, 0, 0.15], swePos: V3 = [0.95, 0, 0.15], norSeat: V3 = [0, 0, -0.98];
  // talking mouths follow the narration while that person "speaks"
  const yap = (a: number, b: number) => (t > a && t < b ? 0.5 + 0.5 * Math.sin(t * 22) : 0);
  const daneTalk = yap(BS(3), B[3].end) + yap(BS(6), wt(6, 'and')) + yap(B[7].pieces[1].start, B[7].pieces[1].end) + yap(B[13].pieces[0].start, B[13].pieces[1].end);
  const sweTalk = yap(BS(4), B[4].end) + yap(B[12].pieces[0].start, B[12].pieces[1].end);
  const norTalk = yap(wt(14, 'and'), B[14].end) + yap(B[9].pieces[1].start, B[9].pieces[1].end);
  const daneHop = hop(t, wt(5, 'twins')) + hop(t, wt(14, 'family')) + hop(t, BS(15) + 0.4, 0.1);
  const sweHop = hop(t, wt(5, 'twins') + 0.06) + hop(t, wt(12, 'fun')) + hop(t, wt(14, 'family') + 0.08) + hop(t, BS(15) + 0.48, 0.1);
  const norHop = hop(t, wt(14, 'family') + 0.16) + hop(t, wt(14, 'support'), 0.18) + hop(t, BS(15) + 0.56, 0.1);
  // swede nods through the soft consonants; head spins on the twenties
  const nod = t > wt(6, 'swede') && t < BE(6) ? 0.18 * Math.max(0, Math.sin((t - wt(6, 'swede')) * 7)) : 0;
  const spin = i === 8 ? ease((t - BS(8) - 0.4) / 2.2) * Math.PI * 4 : 0;
  // norwegian walks in on beat 9
  const wIn = clamp((t - BS(9)) / 1.3);
  let norP: V3 = norSeat, norHidden = t < BS(9);
  if (i === 9 && wIn < 1) norP = [2.6 * (1 - ease(wIn)), 0.06 * Math.abs(Math.sin(wIn * 18)), -0.98];
  // frokost: the Norwegian is alone at breakfast, the others arrive with the clock at noon
  const fro = i === 13 ? clamp((t - wt(13, 'norwegian')) / Math.max(0.5, wt(13, 'dane', 1) - wt(13, 'norwegian'))) : 0;
  const others13 = i === 13 && t > wt(13, 'norwegian') - 0.1 && t < wt(13, 'dane', 1);
  const hour = i === 13 ? 8 + 4 * ease((t - wt(13, 'breakfast')) / Math.max(0.6, wt(13, 'dane', 1) - wt(13, 'breakfast'))) : i < 13 ? 12.5 : 12.6;
  const moodSwe: Mood = i === 6 || i === 3 || i === 4 || i === 5 || i === 15 ? 'smile' : i === 8 || (i === 12 && t > wt(12, 'dane')) ? 'shock' : 'bored';
  const moodDane: Mood = i === 12 && t < wt(12, 'dane') ? 'shock' : i === 6 || i === 14 || i === 15 ? 'smile' : 'bored';
  const moodNor: Mood = i === 11 ? 'shock' : i === 13 ? (fro > 0.6 ? 'sleep' : 'bored') : i >= 14 ? 'smile' : 'bored';
  return (
    <>
      <color attach="background" args={[inNyhavn ? '#9fd0ef' : '#e9e2d3']} />
      {inNyhavn && <fog attach="fog" args={['#cfe6f2', 25, 70]} />}
      <hemisphereLight args={['#fff6e8', '#6b5240', 1.25]} />
      <directionalLight position={inNyhavn ? [NV[0] + 12, 20, NV[2] + 10] : [3, 6, 4]} target-position={inNyhavn ? NV : [0, 0, 0]} intensity={inNyhavn ? 2.6 : 1.5} color="#fff1d6" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0005} />
      <CameraRig t={t} />
      {inNyhavn ? <Nyhavn t={t} /> : (
        <group>
          <Cafe t={t} />
          <WallClock t={t} hour={hour} />
          <Chair p={[-1.0, 0, 0.15]} ry={Math.PI / 2 - 0.5} />
          <Chair p={[1.0, 0, 0.15]} ry={-Math.PI / 2 + 0.5} />
          <Chair p={[0, 0, -1.02]} ry={0} />
          <Person p={up(danePos, daneHop)} ry={Math.PI / 2 - 0.5} sweater="#c8102e" trim="#ffffff" mood={moodDane} talk={daneTalk} hidden={others13} />
          <Person p={up(swePos, sweHop)} ry={-Math.PI / 2 + 0.5} sweater="#006aa7" trim="#fecc00" hat="#fecc00" mood={moodSwe} talk={sweTalk} nod={nod} spin={spin} hidden={others13} />
          <Person p={up(norP, norHop)} ry={i === 9 && wIn < 1 ? -Math.PI / 2 : 0} sweater="#00205b" trim="#ba0c2f" hat="#ba0c2f" scarf="#ffffff" mood={moodNor} talk={norTalk}
            hidden={norHidden} headset={i >= 14} slump={i === 13 ? ease((fro - 0.5) * 2) : 0} />
          <Cup p={[-0.5, 0.77, 0.25]} /><Cup p={[0.5, 0.77, 0.25]} />{!norHidden && i !== 13 && <Cup p={[0.05, 0.77, -0.5]} />}
          <FlagPick p={[-0.62, 0.77, -0.05]} kind="dk" /><FlagPick p={[0.62, 0.77, -0.05]} kind="se" ry={Math.PI} />
          {!norHidden && <FlagPick p={[-0.25, 0.77, -0.55]} kind="no" />}
          <Paper t={t} k={i >= 2 && i <= 5 ? back((t - BS(2)) / 0.5) * (i === 5 ? 1 - ease((t - wt(5, 'twins')) / 0.6) : 1) : 0} />
          <Receipt k={i === 7 || i === 8 ? back((t - BS(7) - 0.1) / 0.45) : 0} />
          <Breakfast k={i === 13 ? back((t - wt(13, 'norwegian')) / 0.35) : 0} />
          <TentCard k={i >= 14 ? back((t - wt(14, 'norway')) / 0.4) : 0} />
        </group>
      )}
    </>
  );
}
