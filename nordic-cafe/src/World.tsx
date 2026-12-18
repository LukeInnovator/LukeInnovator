// The 3D world, built with three.js through react-three-fiber: Nyhavn (Copenhagen's harbour street) and the café inside.
// Everything is driven by the time t (seconds), so every frame renders the same way every time.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {B, BS, BE, beatAt, clamp, ease, back, wt, isMorning, MORNING_END} from './timeline';

type V3 = [number, number, number];
type Weather = 'rain' | 'sun';
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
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
// grime/plaster detail: a light grey noise used as a colour map, tinted by each material's colour
let _plaster: THREE.CanvasTexture | null = null;
const plaster = () => _plaster ??= (() => { const tx = canvasTex(512, 512, (c) => {
  c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 14000; k++) { const v = 222 + Math.floor(hash(k) * 33); c.fillStyle = `rgba(${v},${v},${v},.35)`; c.fillRect(hash(k + 1) * 512, hash(k + 2) * 512, 1 + hash(k + 3) * 2, 1 + hash(k + 4) * 2); }
  for (let k = 0; k < 40; k++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, 'rgba(120,110,100,.08)'); g.addColorStop(1, 'rgba(120,110,100,0)');
    c.save(); c.translate(hash(k + 7) * 512, hash(k + 8) * 512); c.scale(1, 2.5); c.fillStyle = g; c.fillRect(-60, -60, 120, 120); c.restore(); }
}); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx; })();
let _cobble: THREE.CanvasTexture | null = null;
const cobble = () => _cobble ??= (() => { const tx = canvasTex(512, 512, (c) => {
  c.fillStyle = '#5d574f'; c.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) for (let q = 0; q < 10; q++) { const x = q * 52 + (r % 2) * 26 + hash(r * 31 + q) * 6, y = r * 32 + hash(r * 17 + q) * 4, v = 150 + Math.floor(hash(r * 7 + q * 3) * 60);
    c.fillStyle = `rgb(${v},${v - 6},${v - 14})`; c.beginPath(); c.roundRect(x + 3, y + 3, 46, 26, 9); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.roundRect(x + 7, y + 5, 30, 8, 4); c.fill(); }
}); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 120); return tx; })();
// gentle ripples for the canal, as a normal map
let _ripple: THREE.CanvasTexture | null = null;
const ripple = () => _ripple ??= (() => { const N = 256; const cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d')!; const img = c.createImageData(N, N);
  const h = (x: number, y: number) => Math.sin(x * 0.11 + Math.sin(y * 0.05) * 2) + 0.6 * Math.sin(y * 0.17 + x * 0.03) + 0.4 * Math.sin((x + y) * 0.23);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), i = (y * N + x) * 4;
    img.data[i] = 128 + dx * 40; img.data[i + 1] = 128 + dy * 40; img.data[i + 2] = 255; img.data[i + 3] = 255; }
  c.putImageData(img, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 30); return tx; })();
// sky dome: overcast for the rain, blue with soft clouds after it
function Sky({mode}: {mode: Weather}) {
  const tex = useMemo(() => canvasTex(1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    if (mode === 'rain') { g.addColorStop(0, '#5f6b76'); g.addColorStop(0.55, '#8995a0'); g.addColorStop(1, '#a3adb6'); }
    else { g.addColorStop(0, '#3f8fd6'); g.addColorStop(0.55, '#8fc9ef'); g.addColorStop(1, '#e6f3f8'); }
    c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    for (let k = 0; k < (mode === 'rain' ? 70 : 26); k++) { const x = hash(k) * 1024, y = 60 + hash(k + 50) * (mode === 'rain' ? 230 : 180), r = 40 + hash(k + 90) * 90;
      for (let j = 0; j < 7; j++) { const cg = c.createRadialGradient(x + j * r * 0.35, y - Math.sin(j) * r * 0.2, 0, x + j * r * 0.35, y - Math.sin(j) * r * 0.2, r * 0.6);
        const col = mode === 'rain' ? `rgba(${70 + j * 4},${78 + j * 4},${88 + j * 4},.55)` : 'rgba(255,255,255,.75)'; cg.addColorStop(0, col); cg.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
        c.fillStyle = cg; c.fillRect(x + j * r * 0.35 - r, y - r, r * 2, r * 2); } }
  }), [mode]);
  return <mesh><sphereGeometry args={[150, 48, 24, 0, Math.PI * 2, 0, Math.PI / 1.8]} /><meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} toneMapped={false} /></mesh>;
}
const font = (px: number, wgt = 900) => `${wgt} ${px}px Inter, "DejaVu Sans", Arial, sans-serif`;

// ---------- small building blocks ----------
const Box: React.FC<{p: V3; s: V3; c: string; r?: V3; cast?: boolean; e?: number}> = ({p, s, c, r = [0, 0, 0], cast = true, e = 0}) => (
  <mesh position={p} rotation={r} castShadow={cast} receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={0.8} emissive={c} emissiveIntensity={e} />
  </mesh>
);
const Cyl: React.FC<{p: V3; r: number; r2?: number; h: number; c: string; rot?: V3; seg?: number; rough?: number}> = ({p, r, r2, h, c, rot = [0, 0, 0], seg = 32, rough = 0.6}) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
    <meshStandardMaterial color={c} roughness={rough} />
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
function House({x, z, w, h, col, face, sign, lit, seed}: {x: number; z: number; w: number; h: number; col: string; face: 1 | -1; sign?: boolean; lit: boolean; seed: number}) {
  const d = 3;
  const roof = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, 1.4); s.lineTo(d / 2, 0); s.closePath(); return s; }, []);
  const wins: V3[] = [];
  const rows = Math.floor((h - 1.6) / 1.15), cols = Math.max(2, Math.floor(w / 0.75));
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) wins.push([face * (d / 2 + 0.01), 1.9 + r * 1.15, -w / 2 + (k + 0.5) * (w / cols)]);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[d, h, w]} /><meshStandardMaterial color={col} map={plaster()} roughness={0.85} /></mesh>
      <mesh position={[-0, h, w / 2 + 0.02]} rotation={[0, 0, 0]} castShadow>
        <extrudeGeometry args={[roof, {depth: w + 0.04, bevelEnabled: false}]} />
        <meshStandardMaterial color="#8c3b2a" roughness={0.9} />
      </mesh>
      {wins.map((p, i) => (
        <group key={i} position={p} rotation={[0, (face * Math.PI) / 2, 0]}>
          <mesh position={[0, 0, 0.005]}><planeGeometry args={[0.46, 0.66]} /><meshStandardMaterial color="#f7f3ea" /></mesh>
          <mesh position={[0, 0, 0.012]}><planeGeometry args={[0.36, 0.54]} />{lit && hash(seed * 31 + i) > 0.35
            ? <meshStandardMaterial color="#ffcf80" emissive="#ffb54d" emissiveIntensity={1.4} />
            : <meshStandardMaterial color="#27333d" roughness={0.08} metalness={0.6} />}</mesh>
        </group>
      ))}
      <group position={[face * (d / 2 + 0.01), 0, 0]} rotation={[0, (face * Math.PI) / 2, 0]}>
        <mesh position={[0, 0.65, 0.01]}><planeGeometry args={[0.7, 1.3]} /><meshStandardMaterial color={sign ? '#3b2a1f' : '#5a4636'} /></mesh>
        {sign && <SignBoard />}
        {sign && <group position={[0, 1.02, 0.07]}>{/* Christmas wreath on the café door */}
          <mesh><torusGeometry args={[0.2, 0.06, 12, 32]} /><meshStandardMaterial color="#1e5a32" roughness={0.9} /></mesh>
          {[0, 1, 2, 3, 4, 5].map((k) => <Ball key={k} p={[0.2 * Math.cos(k * 1.05), 0.2 * Math.sin(k * 1.05), 0.05]} r={0.025} c="#d62828" />)}
          <Ball p={[0, -0.21, 0.06]} r={0.05} c="#c1121f" s={[1.6, 1, 0.6]} />
        </group>}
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
// z of the KAFFE door (centre of the sign house on the left quay), for the morning walk
const DOOR_Z = (() => { let z = 26, k = 0; while (z > -40) { const w = 1.7 + ((k * 7) % 5) * 0.22; if (Math.abs(z - w / 2 - 2) < 1.2) return z - w / 2; z -= w + 0.02; k++; } return 2; })();
function Nyhavn({t, mode}: {t: number; mode: Weather}) {
  const houses = useMemo(() => {
    const out: {x: number; z: number; w: number; h: number; col: string; face: 1 | -1; sign?: boolean}[] = [];
    [-1, 1].forEach((side) => { let z = 26; let k = side > 0 ? 3 : 0;
      while (z > -40) { const w = 1.7 + ((k * 7) % 5) * 0.22, h = 4.3 + ((k * 3) % 4) * 0.7;
        out.push({x: side * 6, z: z - w / 2, w, h, col: HOUSE_COLS[k % HOUSE_COLS.length], face: (-side) as 1 | -1, sign: side < 0 && Math.abs(z - w / 2 - 2) < 1.2});
        z -= w + 0.02; k++; } });
    return out;
  }, []);
  const rain = mode === 'rain';
  return (
    <group position={NV}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, -5]} receiveShadow><planeGeometry args={[6.4, 80]} />
        <meshStandardMaterial color={rain ? '#22404c' : '#2f6f86'} roughness={rain ? 0.05 : 0.1} metalness={0.5} normalMap={ripple()} normalScale={new THREE.Vector2(0.35, 0.35)} /></mesh>
      {/* wet cobbled quays: dark and glossy in the rain, still shiny in the morning sun */}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 4.45, -0.05, -5]} receiveShadow castShadow={false}><boxGeometry args={[2.6, 0.5, 80]} />
        <meshStandardMaterial color={rain ? '#9a958c' : '#d6d0c4'} map={cobble()} roughness={rain ? 0.2 : 0.35} metalness={rain ? 0.4 : 0.2} /></mesh>)}
      {[[-3.4, 4], [-3.9, -1.5], [3.5, 7], [3.8, -6], [-3.6, -9], [3.4, 13], [-3.8, 11]].map(([x, z], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.205, z]} scale={[1, 0.6 + hash(i) * 0.5, 1]}><circleGeometry args={[0.3 + hash(i + 9) * 0.2, 32]} />
          <meshStandardMaterial color={rain ? '#5d5a55' : '#7f949e'} roughness={0.04} metalness={rain ? 0.6 : 0.3} transparent opacity={rain ? 0.75 : 0.5} /></mesh>))}
      {houses.map((h, i) => <House key={i} {...h} lit={rain} seed={i} />)}
      <XmasLights houses={houses} />
      <XmasTree p={[3.6, 0.2, -2.5]} s={1} />
      <Sky mode={mode} />
      {rain ? <Rain t={t} /> : <SunSky />}
      {[[-1.9, -0.15, 8], [1.8, -0.15, 1], [-1.8, -0.15, -7], [1.9, -0.15, -14], [-1.9, -0.15, -22]].map((p, i) => <Boat key={i} p={p as V3} col={['#f4f1ea', '#2b4c7e', '#c33c2f', '#f2d16b', '#ffffff'][i]} t={t} ph={i} />)}
    </group>
  );
}


// ---------- weather + Christmas ----------
const BULB_COLS = ['#ffd98a', '#ff4d4d', '#ffd98a', '#4dd27a', '#ffd98a', '#ffb347'].map((c) => new THREE.Color(c));
function Bulbs({pts, r = 0.045}: {pts: V3[]; r?: number}) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({toneMapped: false}), pts.length);
    const o = new THREE.Object3D();
    pts.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, BULB_COLS[i % BULB_COLS.length].clone().multiplyScalar(1.6)); });
    m.instanceMatrix.needsUpdate = true; return m;
  }, [pts, r]);
  return <primitive object={mesh} />;
}
function XmasLights({houses}: {houses: {x: number; z: number; w: number; h: number; face: 1 | -1}[]}) {
  const pts = useMemo(() => {
    const out: V3[] = [];
    houses.forEach((h) => { for (let z = -h.w / 2 + 0.1; z < h.w / 2; z += 0.22) out.push([h.x + h.face * 1.56, h.h - 0.12 + 0.05 * Math.sin(z * 9), h.z + z]); });
    [16, 8, 0, -8, -16].forEach((z) => { for (let k = 0; k <= 30; k++) { const x = -5 + (10 * k) / 30; out.push([x, 4.4 - 1.0 * (1 - (x / 5) ** 2), z]); } }); // strands over the canal
    return out;
  }, [houses]);
  return <Bulbs pts={pts} />;
}
function XmasTree({p, s}: {p: V3; s: number}) {
  const pts = useMemo(() => { const out: V3[] = []; for (let k = 0; k < 90; k++) { const y = 0.5 + (k / 90) * 3.1, rr = 1.25 * (1 - (y - 0.4) / 3.5) + 0.06, a = k * 2.4;
    out.push([rr * Math.cos(a), y, rr * Math.sin(a)]); } return out; }, []);
  return (
    <group position={p} scale={s}>
      <Cyl p={[0, 0.25, 0]} r={0.12} h={0.5} c="#5a3a22" />
      {[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, 1.0 + k * 0.75, 0]} castShadow><coneGeometry args={[1.3 - k * 0.27, 1.3, 24]} /><meshStandardMaterial color={k % 2 ? '#1b5e3b' : '#17502f'} roughness={0.9} /></mesh>)}
      <mesh position={[0, 3.95, 0]} rotation={[0, 0, Math.PI / 10]}><octahedronGeometry args={[0.2, 0]} /><meshBasicMaterial color="#ffd23f" toneMapped={false} /></mesh>
      <Bulbs pts={pts} r={0.05} />
    </group>
  );
}
// rain: thin streaks falling through the street, and rings where drops hit the canal
function Rain({t}: {t: number}) {
  const N = 2200, R = 260;
  const seeds = useMemo(() => Array.from({length: N}, (_, i) => [hash(i) * 14 - 7, hash(i + 1e4) * 13, hash(i + 2e4) * 44 - 14] as V3), []);
  const drops = useMemo(() => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.42, 0.012),
    new THREE.MeshBasicMaterial({color: '#dfe7ee', transparent: true, opacity: 0.42, depthWrite: false}), N); m.frustumCulled = false; return m; }, []);
  const rings = useMemo(() => { const m = new THREE.InstancedMesh(new THREE.RingGeometry(0.85, 1, 24),
    new THREE.MeshBasicMaterial({color: '#cfe0ea', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide}), R); m.frustumCulled = false; return m; }, []);
  const o = new THREE.Object3D();
  seeds.forEach(([x, y, z], i) => { const yy = 13 - ((13 - y + t * 11) % 13); o.position.set(x + (13 - yy) * 0.06, yy, z); o.rotation.set(0, 0, 0.06); o.scale.set(1, 1, 1); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); });
  drops.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < R; i++) { const ph = (t * 1.7 + hash(i + 5e4)) % 1, rs = 0.03 + 0.13 * ph;
    o.position.set(hash(i + 6e4) * 6 - 3, -0.29, hash(i + 7e4) * 44 - 14); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.set(ph < 0.85 ? rs : 0.0001, ph < 0.85 ? rs : 0.0001, 1); o.updateMatrix(); rings.setMatrixAt(i, o.matrix); }
  rings.instanceMatrix.needsUpdate = true;
  return <><primitive object={drops} /><primitive object={rings} /></>;
}
// after the rain: low sun and a rainbow over the harbour
function SunSky() {
  const cols = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#32ade6', '#5856d6', '#af52de'];
  return (
    <group>
      <mesh position={[-14, 16, -58]}><circleGeometry args={[3.2, 48]} /><meshBasicMaterial color="#fff4cf" toneMapped={false} fog={false} /></mesh>
      <mesh position={[-14, 16, -58.1]}><circleGeometry args={[8, 48]} /><meshBasicMaterial color="#fff0b8" transparent opacity={0.25} toneMapped={false} fog={false} depthWrite={false} /></mesh>
      {cols.map((c, k) => <mesh key={k} position={[6, -4, -62]}><torusGeometry args={[30 - k * 0.7, 0.36, 8, 96, Math.PI]} />
        <meshBasicMaterial color={c} transparent opacity={0.28} fog={false} depthWrite={false} /></mesh>)}
    </group>
  );
}
// café Christmas bits: a small tree, lights along the window, an advent candle
function CafeXmas({t}: {t: number}) {
  const win = useMemo(() => { const out: V3[] = []; for (let k = 0; k <= 26; k++) { const x = -0.62 + (2.84 * k) / 26; out.push([x, 2.6 - 0.12 * Math.sin((Math.PI * k) / 26), -2.28]); } return out; }, []);
  const flick = 1 + 0.12 * Math.sin(t * 23) + 0.08 * Math.sin(t * 37);
  return (
    <group>
      <XmasTree p={[3.3, 0, -1.6]} s={0.42} />
      <Bulbs pts={win} r={0.035} />
      <group position={[0.32, 0.77, -0.25]}>
        <Cyl p={[0, 0.02, 0]} r={0.09} h={0.04} c="#1e5a32" />
        <Cyl p={[0, 0.12, 0]} r={0.035} h={0.18} c="#c1121f" />
        <mesh position={[0, 0.235, 0]} scale={[1, flick, 1]}><sphereGeometry args={[0.018, 12, 10]} /><meshBasicMaterial color="#ffcc55" toneMapped={false} /></mesh>
        <pointLight position={[0, 0.3, 0]} intensity={0.25 * flick} distance={1.5} color="#ffb347" />
      </group>
    </group>
  );
}

// ---------- the café ----------
function Cafe({t, mode}: {t: number; mode: Weather}) {
  const floor = useMemo(() => canvasTex(1024, 1024, (c) => {
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#a8774e' : '#b5845a'; c.fillRect(0, i * 64, 1024, 64); c.fillStyle = 'rgba(60,35,20,.35)'; c.fillRect(0, i * 64, 1024, 3);
      for (let k = 0; k < 3; k++) c.fillRect(((i * 397 + k * 331) % 1024), i * 64, 3, 64); }
  }), []);
  const view = useMemo(() => canvasTex(1024, 512, (c) => { // Nyhavn through the window
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, mode === 'rain' ? '#7d8a96' : '#9fd0ef'); g.addColorStop(1, mode === 'rain' ? '#b4bec7' : '#e8f3f7'); c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    let x = -20; let k = 0; while (x < 1024) { const w = 90 + (k * 37) % 50, h = 250 + (k * 53) % 120; c.fillStyle = HOUSE_COLS[k % HOUSE_COLS.length]; c.fillRect(x, 512 - h, w, h);
      c.fillStyle = '#8c3b2a'; c.beginPath(); c.moveTo(x, 512 - h); c.lineTo(x + w / 2, 512 - h - 50); c.lineTo(x + w, 512 - h); c.fill();
      c.fillStyle = '#f7f3ea'; for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) c.fillRect(x + 18 + q * (w - 50), 512 - h + 30 + r * 70, 22, 34);
      x += w; k++; }
    c.fillStyle = mode === 'rain' ? '#294a57' : '#2f6f86'; c.fillRect(0, 470, 1024, 42);
    for (let k = 0; k < 90; k++) { c.fillStyle = ['#ffd98a', '#ff4d4d', '#4dd27a'][k % 3]; c.beginPath(); c.arc(k * 11.6, 150 + 30 * Math.sin(k * 0.27), 4, 0, 7); c.fill(); }
    if (mode === 'rain') { c.strokeStyle = 'rgba(235,242,248,.45)'; c.lineWidth = 2; for (let k = 0; k < 260; k++) { const x = hash(k) * 1024, y = hash(k + 99) * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y + 26); c.stroke(); } }
    else { c.fillStyle = 'rgba(255,244,200,.85)'; c.beginPath(); c.arc(140, 80, 46, 0, 7); c.fill(); }
  }), [mode]);
  const lampOn = 1;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[9, 9]} /><meshStandardMaterial map={floor} roughness={0.7} /></mesh>
      {/* back wall with a big window onto Nyhavn */}
      <mesh position={[0, 2, -2.4]} receiveShadow><boxGeometry args={[9, 4, 0.1]} /><meshStandardMaterial color="#c9b08c" map={plaster()} roughness={0.9} /></mesh>
      <mesh position={[0.8, 1.75, -2.34]}><planeGeometry args={[2.8, 1.5]} /><meshBasicMaterial map={view} toneMapped={false} /></mesh>
      {[[0.8, 2.52, 3, 0.08], [0.8, 0.98, 3, 0.08], [-0.62, 1.75, 0.08, 1.6], [2.22, 1.75, 0.08, 1.6], [0.8, 1.75, 0.06, 1.5]].map(([x, y, w, h], i) => <Box key={i} p={[x, y, -2.32]} s={[w, h, 0.06]} c="#f7f3ea" cast={false} />)}
      <Box p={[-4.4, 2, 0]} s={[0.1, 4, 9]} c="#9c8366" cast={false} />
      <Box p={[4.4, 2, 0]} s={[0.1, 4, 9]} c="#9c8366" cast={false} />
      {/* wainscot */}
      <Box p={[0, 0.45, -2.33]} s={[9, 0.9, 0.04]} c="#2e5a46" cast={false} />
      {/* counter with an espresso machine */}
      <group position={[-2.6, 0, -1.8]}>
        <Box p={[0, 0.5, 0]} s={[1.8, 1, 0.7]} c="#6b4430" />
        <Box p={[0, 1.02, 0]} s={[1.9, 0.06, 0.78]} c="#efe9df" />
        <Box p={[-0.3, 1.3, -0.05]} s={[0.55, 0.5, 0.4]} c="#b7bcc2" />
        <Cyl p={[0.4, 1.17, 0]} r={0.06} h={0.24} c="#f4f1ea" />
      </group>
      <CafeXmas t={t} />
      {/* pendant lamp */}
      <Cyl p={[0, 3.2, 0]} r={0.01} h={1.2} c="#222" />
      <mesh position={[0, 2.55, 0]}><coneGeometry args={[0.35, 0.3, 32, 1, true]} /><meshStandardMaterial color="#e2b13c" side={THREE.DoubleSide} emissive="#e2b13c" emissiveIntensity={0.15} /></mesh>
      <pointLight position={[0, 2.35, 0]} intensity={3.2 * lampOn} distance={5} color="#ffc98a" />
      {/* table */}
      <Cyl p={[0, 0.74, 0]} r={0.85} h={0.05} c="#6b4630" seg={48} />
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
type PersonP = {p: V3; ry: number; sweater: string; trim: string; hat?: string; scarf?: string; mood: Mood; talk?: number; nod?: number; spin?: number; headset?: boolean; slump?: number; hidden?: boolean; walk?: number; fit?: Fit; pants?: string; shoe?: string};
type Fit = 'puffer' | 'bomber' | 'knit';
const SKIN = '#e6d3bd', INK = '#1d1b1a';
function Person(o: PersonP) {
  if (o.hidden) return null;
  const lid = o.mood === 'bored' ? 0.55 : o.mood === 'sleep' ? 1 : 0;
  return (
    <group position={o.p} rotation={[0, o.ry, 0]}>
      {/* legs: seated, or swinging while walking */}
      {o.walk !== undefined ? [-1, 1].map((s) => (
        <group key={s} position={[s * 0.1, 0.52, 0]} rotation={[s * 0.55 * Math.sin(o.walk!), 0, 0]}>
          <Cyl p={[0, -0.25, 0]} r={0.068} h={0.5} c={o.pants ?? '#2d3440'} /><Sneaker p={[0, -0.5, 0.05]} c={o.shoe ?? '#f2efe8'} />
        </group>)) : <>
      {[-0.1, 0.1].map((x) => <group key={x}>
        <Cyl p={[x, 0.48, 0.18]} r={0.072} h={0.42} c={o.pants ?? '#2d3440'} rot={[Math.PI / 2, 0, 0]} />
        <Cyl p={[x, 0.27, 0.38]} r={0.064} h={0.42} c={o.pants ?? '#2d3440'} />
        <Sneaker p={[x, 0.045, 0.42]} c={o.shoe ?? '#f2efe8'} />
      </group>)}</>}
      <group rotation={[(o.slump ?? 0) * 0.5, 0, 0]} position={[0, 0.5, 0]}>
        <Outfit fit={o.fit ?? 'knit'} c={o.sweater} trim={o.trim} scarf={o.scarf} />
        {/* arms resting toward the table */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.24, 0.58, 0]} rotation={[o.walk !== undefined ? -s * 0.5 * Math.sin(o.walk) : -1.05, 0, s * 0.12]}>
            <Cyl p={[0, -0.2, 0]} r={o.fit === 'puffer' ? 0.075 : 0.062} r2={o.fit === 'puffer' ? 0.068 : 0.056} h={0.42} c={o.sweater} rough={o.fit === 'puffer' ? 0.35 : o.fit === 'bomber' ? 0.3 : 0.95} />
            {o.fit === 'puffer' && [-0.08, -0.22].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.072, 0.014, 8, 20]} /><meshStandardMaterial color={o.sweater} roughness={0.35} /></mesh>)}
            <Cyl p={[0, -0.41, 0]} r={0.06} h={0.05} c={o.fit === 'knit' ? '#f4f1ea' : o.fit === 'bomber' ? o.trim : '#1d1b1a'} />
            <Ball p={[0, -0.47, 0]} r={0.062} c={SKIN} />
          </group>
        ))}
        {/* head: nods around the neck, can spin */}
        <group position={[0, 0.72, 0]} rotation={[(o.nod ?? 0) + (o.slump ?? 0) * 0.9, o.spin ?? 0, 0]}>
          <Ball p={[0, 0.3, 0]} r={0.3} c={SKIN} rough={0.85} />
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

// ---------- streetwear: glossy quilted puffer, satin bomber, chunky Nordic knit; chunky sneakers ----------
function Sneaker({p, c}: {p: V3; c: string}) {
  return (
    <group position={p}>
      <Ball p={[0, 0.02, 0.03]} r={0.08} c={c} s={[1, 0.62, 1.65]} rough={0.5} />
      <Box p={[0, -0.025, 0.03]} s={[0.15, 0.035, 0.26]} c="#ffffff" />
      <Box p={[0, 0.035, 0.1]} s={[0.012, 0.02, 0.08]} c={INK} />
    </group>
  );
}
function Outfit({fit, c, trim, scarf}: {fit: Fit; c: string; trim: string; scarf?: string}) {
  const body = (r: number, rough: number, metal = 0) => <mesh position={[0, 0.36, 0]} castShadow><capsuleGeometry args={[r, 0.34, 8, 24]} /><meshStandardMaterial color={c} roughness={rough} metalness={metal} /></mesh>;
  if (fit === 'puffer') return (<>
    {body(0.24, 0.32, 0.05)}
    {[0.16, 0.28, 0.4, 0.52].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.7]}><torusGeometry args={[0.238, 0.03, 10, 40]} /><meshStandardMaterial color={c} roughness={0.32} /></mesh>)}
    <Cyl p={[0, 0.67, 0]} r={0.17} r2={0.2} h={0.13} c={c} rough={0.32} />
    <Box p={[0, 0.38, 0.238]} s={[0.014, 0.5, 0.012]} c="#e6e6e6" />
    <mesh position={[0, 0.62, 0.11]} rotation={[1.15, 0, 0]}><torusGeometry args={[0.11, 0.011, 8, 32]} /><meshStandardMaterial color="#d9ad3c" metalness={0.9} roughness={0.25} /></mesh>
    <Ball p={[0, 0.52, 0.2]} r={0.025} c="#d9ad3c" />
    <Box p={[-0.12, 0.47, 0.215]} s={[0.07, 0.05, 0.01]} c={trim} r={[0, -0.4, 0]} />
  </>);
  if (fit === 'bomber') return (<>
    {body(0.23, 0.28, 0.15)}
    <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.215, 0.035, 10, 40]} /><meshStandardMaterial color={trim} roughness={0.9} /></mesh>
    <mesh position={[0, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.14, 0.04, 10, 32]} /><meshStandardMaterial color={trim} roughness={0.9} /></mesh>
    <Cyl p={[0, 0.66, 0.02]} r={0.12} h={0.06} c="#f4f1ea" />
    <Box p={[0, 0.4, 0.228]} s={[0.012, 0.46, 0.01]} c="#c9c9c9" />
    <mesh position={[0.11, 0.5, 0.205]} rotation={[0, 0.45, 0]}><circleGeometry args={[0.045, 24]} /><meshStandardMaterial color={trim} /></mesh>
    {[-1, 1].map((s) => <Box key={s} p={[s * 0.16, 0.3, 0.17]} s={[0.012, 0.12, 0.01]} c="#0d2b45" r={[0, s * 0.6, 0]} />)}
  </>);
  return (<>{/* chunky Nordic knit with a white yoke and a red pattern band */}
    {body(0.235, 0.97)}
    <mesh position={[0, 0.56, 0]} scale={[1, 0.55, 1]}><sphereGeometry args={[0.25, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#f4f1ea" roughness={0.97} /></mesh>
    {Array.from({length: 14}, (_, k) => { const a = (k / 14) * Math.PI * 2; return <Ball key={k} p={[0.245 * Math.sin(a), 0.5, 0.245 * Math.cos(a)]} r={0.022} c={trim} rough={0.95} />; })}
    {Array.from({length: 12}, (_, k) => { const a = (k / 12) * Math.PI * 2; return <Ball key={k} p={[0.2 * Math.sin(a), 0.63, 0.2 * Math.cos(a)]} r={0.016} c={c} rough={0.95} />; })}
    <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.235, 0.025, 8, 40]} /><meshStandardMaterial color="#f4f1ea" roughness={0.97} /></mesh>
    {scarf && <mesh position={[0, 0.69, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.15, 0.06, 12, 24]} /><meshStandardMaterial color={scarf} roughness={0.97} /></mesh>}
  </>);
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
    c.fillStyle = '#e9dfc9'; c.fillRect(0, 0, 512, 680); c.strokeStyle = '#a9b8c8'; c.lineWidth = 3;
    for (let y = 120; y < 660; y += 60) { c.beginPath(); c.moveTo(30, y); c.lineTo(482, y); c.stroke(); }
    c.fillStyle = INK; c.font = font(46); c.fillText('ON PAPER', 40, 80);
    c.font = font(34, 800); c.fillStyle = '#9e0c22'; c.fillText('DANISH', 40, 170); c.fillStyle = INK; c.font = font(36, 700); c.fillText('Jeg vil gerne', 40, 225); c.fillText('have en kaffe.', 40, 285);
    c.font = font(34, 800); c.fillStyle = '#004f80'; c.fillText('SWEDISH', 40, 400); c.fillStyle = INK; c.font = font(36, 700); c.fillText('Jag vill gärna', 40, 455); c.fillText('ha en kaffe.', 40, 515);
  }), []);
  if (k <= 0) return null;
  return <mesh position={[0, 0.771 + 0.4 * (1 - k), 0.25 + 1.2 * (1 - k)]} rotation={[-Math.PI / 2, 0, 0.08 * (1 - k)]} receiveShadow><planeGeometry args={[0.55, 0.73]} /><meshStandardMaterial map={tex} roughness={1} envMapIntensity={0} /></mesh>;
}
function Receipt({k}: {k: number}) {
  const tex = useMemo(() => canvasTex(360, 640, (c) => {
    c.fillStyle = '#ece4d3'; c.fillRect(0, 0, 360, 640); c.fillStyle = INK; c.textAlign = 'center';
    c.font = font(40); c.fillText('NYHAVN KAFFE', 180, 70); c.font = font(26, 600); c.fillText('Copenhagen', 180, 108);
    c.fillRect(30, 130, 300, 3); c.textAlign = 'left'; c.font = font(28, 600);
    [['2 x kaffe', ''], ['1 x kanelsnegl', '']].forEach(([a], i) => c.fillText(a, 34, 185 + i * 44));
    c.fillRect(30, 290, 300, 3); c.font = font(30); c.fillText('TOTAL:', 34, 345);
    c.textAlign = 'center'; c.font = font(44); c.fillStyle = '#c8102e'; c.fillText('halvtreds', 180, 420); c.fillText('kroner', 180, 472);
    c.fillStyle = INK; c.font = font(24, 600); c.fillText('tak for i dag!', 180, 590);
  }), []);
  if (k <= 0) return null;
  return <mesh position={[0.15, 0.772 + 0.3 * (1 - k), 0.32 + 0.8 * (1 - k)]} rotation={[-Math.PI / 2, 0, -0.12]}><planeGeometry args={[0.32, 0.57]} /><meshStandardMaterial map={tex} roughness={1} envMapIntensity={0} /></mesh>;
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
  /* 16 follow (CTA)  */ [[0, 2.1, 3.9], [0, 1.2, 0], [0, 1.9, 3.3], [0, 1.25, 0]],
];
// next morning: low on the wet quay, the Norwegian walks toward the KAFFE door in the sun
const MORNING_SHOT: [V3, V3, V3, V3] = [add(NV, [-2.2, 1.45, 8.2]), add(NV, [-4.2, 1.2, -1.5]), add(NV, [-2.0, 1.35, 6.2]), add(NV, [-4.4, 1.0, DOOR_Z])];
const PUNCH = [wt(5, 'twins'), wt(7, 'fifty'), wt(8, 'twenties'), wt(10, 'legs'), BS(11) + 0.05, wt(12, 'calm'), wt(13, 'lunch', 1), wt(14, 'support')];
const hop = (t: number, t0: number, h = 0.14, d = 0.38) => (t > t0 && t < t0 + d ? h * Math.sin((Math.PI * (t - t0)) / d) : 0);
const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
export function camAt(t: number): {p: V3; l: V3} {
  const i = beatAt(t), u = ease((t - BS(i)) / (BE(i) - BS(i)));
  const morning = isMorning(t);
  const [p0, l0, p1, l1] = morning ? MORNING_SHOT : SHOTS[i];
  const um = morning ? ease((t - BS(13)) / (MORNING_END - BS(13))) : u;
  let p = lerp3(p0, p1, um), l = lerp3(l0, l1, um);
  // punch-in on the punchlines: quick push toward what we look at, then ease back
  const k = PUNCH.reduce((a, h) => { const x = t - h; return x < 0 || x > 0.9 ? a : Math.max(a, (1 - Math.exp(-x * 30)) * Math.exp(-x * 4)); }, 0) * (i === 0 || morning ? 0 : 0.22);
  p = lerp3(p, l, k);
  // handheld drift so no shot sits still
  if (i > 0 && !morning) p = [p[0] + 0.03 * Math.sin(t * 0.9) + 0.012 * Math.sin(t * 2.3), p[1] + 0.02 * Math.sin(t * 1.3 + 1), p[2]];
  if (i === 11) { const k = Math.sin(t * 60) * 0.01; p = [p[0] + k, p[1], p[2]]; } // record-scratch shake
  return {p, l};
}
function CameraRig({t}: {t: number}) {
  const {camera} = useThree();
  const {p, l} = camAt(t);
  camera.position.set(...p); camera.lookAt(...l); camera.updateProjectionMatrix();
  return null;
}

// ---------- who is where, and what they do, at time t ----------
export function World({t}: {t: number}) {
  const i = beatAt(t);
  const morning = isMorning(t);
  const inNyhavn = i === 0 || morning;
  const mode: Weather = i < 13 ? 'rain' : 'sun';
  const {scene, gl} = useThree();
  const env = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const tx = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return tx; }, [gl]);
  scene.environment = env; (scene as any).environmentIntensity = !inNyhavn ? 0.12 : mode === 'rain' ? 0.35 : 0.7;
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
  const moodSwe: Mood = i === 6 || i === 3 || i === 4 || i === 5 || i >= 15 ? 'smile' : i === 8 || (i === 12 && t > wt(12, 'dane')) ? 'shock' : 'bored';
  const moodDane: Mood = i === 12 && t < wt(12, 'dane') ? 'shock' : i === 6 || i >= 14 ? 'smile' : 'bored';
  const moodNor: Mood = i === 11 ? 'shock' : i === 13 ? (fro > 0.6 ? 'sleep' : 'bored') : i >= 14 ? 'smile' : 'bored';
  return (
    <>
      <color attach="background" args={[inNyhavn ? (mode === 'rain' ? '#7f8c98' : '#8fcbf0') : '#2a2019']} />
      {inNyhavn && <fog attach="fog" args={mode === 'rain' ? ['#87939e', 14, 55] : ['#d6ecf6', 30, 90]} />}
      <hemisphereLight args={inNyhavn ? (mode === 'rain' ? ['#c3cfdb', '#3d3a36', 0.8] : ['#fff6e8', '#6b5240', 1.25]) : ['#ffdcae', '#2e2019', 0.55]} />
      <directionalLight position={inNyhavn ? (mode === 'rain' ? [NV[0] + 12, 20, NV[2] + 10] : [NV[0] - 9, 11, NV[2] - 26]) : [3, 6, 4]} target-position={inNyhavn ? NV : [0, 0, 0]} intensity={inNyhavn ? (mode === 'rain' ? 0.7 : 3.2) : 0.55} color={inNyhavn ? (mode === 'rain' ? '#c9d6e2' : '#fff1d6') : '#ffc68f'} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0005} />
      <CameraRig t={t} />
      {inNyhavn ? <>
        <Nyhavn t={t} mode={mode} />
        {morning && (() => { // along the quay, then a left turn into the café door
          const m = clamp((t - BS(13)) / (MORNING_END - BS(13))), a = clamp(m / 0.68), b = clamp((m - 0.68) / 0.22), turn = clamp((m - 0.62) / 0.12);
          const x = -3.85 - 0.75 * ease(b), z = -2.8 + (DOOR_Z + 2.8) * ease(a), hide = m > 0.9;
          return <Person p={add(NV, [x, 0.2 + 0.03 * Math.abs(Math.sin(t * 9)), z])} ry={-turn * Math.PI / 2} sweater="#00205b" trim="#ba0c2f" hat="#ba0c2f" scarf="#ba0c2f" fit="knit" pants="#c2a77c" shoe="#3a2a1e" mood="smile" walk={t * 9} hidden={hide} />;
        })()}
      </> : (
        <group>
          <Cafe t={t} mode={mode} />
          <WallClock t={t} hour={hour} />
          <Chair p={[-1.0, 0, 0.15]} ry={Math.PI / 2 - 0.5} />
          <Chair p={[1.0, 0, 0.15]} ry={-Math.PI / 2 + 0.5} />
          <Chair p={[0, 0, -1.02]} ry={0} />
          <Person p={up(danePos, daneHop)} ry={Math.PI / 2 - 0.5} sweater="#c8102e" trim="#ffffff" fit="puffer" pants="#1f1f22" shoe="#f4f1ea" mood={moodDane} talk={daneTalk} hidden={others13} />
          <Person p={up(swePos, sweHop)} ry={-Math.PI / 2 + 0.5} sweater="#0b5e9e" trim="#fecc00" hat="#fecc00" fit="bomber" pants="#8ea3c0" shoe="#fecc00" mood={moodSwe} talk={sweTalk} nod={nod} spin={spin} hidden={others13} />
          <Person p={up(norP, norHop)} walk={i === 9 && wIn < 1 ? t * 10 : undefined} ry={i === 9 && wIn < 1 ? -Math.PI / 2 : 0} sweater="#00205b" trim="#ba0c2f" hat="#ba0c2f" scarf="#ba0c2f" fit="knit" pants="#c2a77c" shoe="#3a2a1e" mood={moodNor} talk={norTalk}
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
