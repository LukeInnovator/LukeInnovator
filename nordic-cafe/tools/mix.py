# Sound bed for the Nordic café short: café ambience, a soft plucked loop, and SFX on the beats. Synthesised with numpy.
import json, os, re, numpy as np, soundfile as sf
SR = 48000
vo, vsr = sf.read('public/vo.wav'); vo = np.interp(np.arange(int(len(vo) * SR / vsr)) / SR, np.arange(len(vo)) / vsr, vo)
D = json.load(open('src/beats.json')); DUR = D['duration'] + 0.4; N = int(DUR * SR); rng = np.random.default_rng(7)
mix = np.zeros(N); mix[:len(vo)] += vo[:N]
def W():  # word times, same weighting as timeline.ts
  out = []
  for bi, b in enumerate(D['beats']):
    for p in b['pieces']:
      ws = p['text'].split(); wt = [len(re.sub(r'[^\w]', '', w)) + 1.5 + (2.5 if re.search(r'[.,:?!]$', w) else 0) for w in ws]
      s = p['start']
      for w, x in zip(ws, wt): d = (p['end'] - p['start']) * x / sum(wt); out.append((bi, re.sub(r'[^\w]', '', w).lower(), s)); s += d
  return out
WORDS = W()
def wt(bi, w, n=0):
  h = [s for b, x, s in WORDS if b == bi and x == w]; return h[min(n, len(h) - 1)] if h else D['beats'][bi]['start']
BS = [b['start'] for b in D['beats']]
def put(sig, t, g=1.0):
  i = int(t * SR); j = min(N, i + len(sig))
  if i < N: mix[i:j] += g * sig[: j - i]
def env(n, a=0.005, r=0.2): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / r)
def tone(f, d, r=0.2, kind='sine'):
  n = int(d * SR); t = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(np.full(n, f) if np.isscalar(f) else f) / SR
  s = np.sin(ph) if kind == 'sine' else np.sign(np.sin(ph)) * 0.5; return s * env(n, 0.004, r)
def noise(d, lo=None, hi=None):
  n = int(d * SR); x = rng.standard_normal(n); X = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR)
  if lo: X[fr < lo] = 0
  if hi: X[fr > hi] = 0
  return np.fft.irfft(X, n) / 3
pop = lambda: tone(np.linspace(500, 900, int(0.12 * SR)), 0.12, 0.05)
whoosh = lambda: noise(0.4, 300, 4000) * np.sin(np.linspace(0, np.pi, int(0.4 * SR))) ** 2
def clink(): return sum(tone(f, 0.6, 0.18) * a for f, a in [(2400, 0.5), (3150, 0.35), (4700, 0.2)])
def ding(): return sum(tone(f, 1.2, 0.5) * a for f, a in [(1320, 0.6), (2640, 0.25)])
def register(): return np.concatenate([noise(0.08, 1500, 6000) * env(int(0.08 * SR), 0.001, 0.03), tone(2093, 0.5, 0.25) * 0.8 + tone(2637, 0.5, 0.25) * 0.6])
def scratch():
  n = int(0.5 * SR); t = np.arange(n) / SR; f = 600 + 500 * np.sin(2 * np.pi * 9 * t); return noise(0.5, 400, 3000) * 0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.3)
def tick(): return noise(0.03, 2000, 8000) * env(int(0.03 * SR), 0.0005, 0.006) * 2
def step(): return noise(0.09, 80, 900) * env(int(0.09 * SR), 0.001, 0.03) * 2
# Recorded overrides: public/sfx/<name>.wav replaces the synthesised sound of that name (e.g. ElevenLabs sound effects).
def use_files(*names):
  for n in names:
    f = f'public/sfx/{n}.wav'
    if os.path.exists(f):
      a, sr = sf.read(f, dtype='float64'); a = a.mean(1) if a.ndim > 1 else a
      a = np.interp(np.arange(int(len(a) * SR / sr)) / SR, np.arange(len(a)) / sr, a); a = a / max(1e-6, np.abs(a).max()) * 0.8
      globals()[n] = (lambda a=a: a); print('sfx override', f)
use_files('pop', 'whoosh', 'clink', 'ding', 'register', 'scratch', 'tick', 'step')
# café ambience: low murmur + distant cups
amb = noise(DUR, 120, 900) * 0.05
if os.path.exists('public/sfx/ambience.wav'):
  x, r = sf.read('public/sfx/ambience.wav', dtype='float64'); x = x.mean(1) if x.ndim > 1 else x
  x = np.interp(np.arange(int(len(x) * SR / r)) / SR, np.arange(len(x)) / r, x); amb = np.resize(x / max(1e-6, np.abs(x).max()) * 0.08, N)
mix[:len(amb)] += amb[:N]
for k in range(14): put(clink() * 0.22, 2.5 + k * 4.1 + rng.random())
# soft plucked loop (C – Am – F – G), quiet under the voice, from the café shot on
bpm = 96; eighth = 60 / bpm / 2; chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
t = BS[1]; k = 0
while t < DUR - 0.5:
  ch = chords[(k // 8) % 4]; m = ch[k % 3] + (12 if k % 8 >= 6 else 0); f = 440 * 2 ** ((m - 69) / 12)
  put((tone(f, 0.5, 0.18) + 0.3 * tone(2 * f, 0.5, 0.1)) * 0.05, t)
  if k % 8 == 0: put(tone(440 * 2 ** ((ch[0] - 24 - 69) / 12), 1.4, 0.6) * 0.07, t)
  t += eighth; k += 1
# whoosh on every cut, pops on cards
for i, s in enumerate(BS[1:], 1): put(whoosh() * 0.25, s - 0.15)
for tt in [BS[0] + 0.3, BS[0] + 0.5, wt(1, 'language'), wt(1, 'family'), wt(1, 'family') + 0.12, wt(1, 'family') + 0.24, BS[3], wt(5, 'twins'), BS[6] + 0.2,
           wt(6, 'smiling'), wt(7, 'fifty'), BS[8], BS[8] + 0.5, BS[8] + 1.4, BS[8] + 2.3, BS[9] + 0.2, BS[10] + 0.1, wt(10, 'written'), wt(10, 'spoken'),
           wt(12, 'rolig'), wt(12, 'dane'), wt(13, 'frokost'), wt(13, 'eight'), BS[14] + 0.15, BS[14] + 0.4, BS[14] + 0.65, wt(14, 'norway'), BS[15], BS[15] + 0.6]:
  put(pop() * 0.3, tt)
put(clink() * 0.95, wt(5, "twins") + 0.1)
put(register() * 0.35, BS[7] + 0.15)
put(scratch() * 0.5, BS[11] - 0.05)
for k in range(10): put(step() * 0.5, BS[9] + k * 0.13)
for k in range(int((wt(13, 'dane', 1) - wt(13, 'breakfast')) / 0.25)): put(tick() * 0.6, wt(13, 'breakfast') + k * 0.25)
put(ding() * 0.25, wt(13, 'dane', 1)); put(ding() * 0.3, BS[16] + 0.35); put(pop() * 0.5, BS[16]); put(pop() * 0.4, BS[16] + 0.6)
# extra SFX: punch-in thumps, boings on hops, espresso hiss, paper rustle, door bell, coin, riser into ALMOST, snore
def thump(): n = int(0.35 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(np.linspace(110, 45, n)) / SR) * np.exp(-t / 0.12)
def boing(): n = int(0.35 * SR); t = np.arange(n) / SR; f = 300 + 250 * np.sin(2 * np.pi * 6 * t) * np.exp(-t / 0.2) + 200 * t; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.15)
def hiss(d=1.2): n = int(d * SR); return noise(d, 3000, 9000) * np.minimum(1, np.arange(n) / (0.1 * SR)) * np.exp(-np.arange(n) / (0.7 * SR)) * 1.5
def rustle(): return np.concatenate([noise(0.07, 1500, 7000) * env(int(0.07 * SR), 0.002, 0.03) * (1.5 + rng.random()) for _ in range(6)])
def bell(): return sum(tone(f, 1.4, 0.45) * a for f, a in [(1568, 0.5), (2093, 0.35)]) + np.pad(sum(tone(f, 1.2, 0.4) * a for f, a in [(1319, 0.5), (1760, 0.3)]), (int(0.2 * SR), 0))[:int(1.4 * SR)]
def coin(): return sum(tone(f, 0.5, 0.12) * a for f, a in [(3500, 0.5), (5200, 0.3), (6100, 0.2)])
def riser(d=0.9): n = int(d * SR); t = np.arange(n) / SR; return noise(d, 400, 6000) * (t / d) ** 2 + 0.3 * np.sin(2 * np.pi * np.cumsum(np.linspace(200, 900, n)) / SR) * (t / d) ** 2
def snore(): n = int(1.0 * SR); t = np.arange(n) / SR; return noise(1.0, 80, 600) * np.sin(np.pi * t) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * t)) * 2
use_files('thump', 'boing', 'hiss', 'rustle', 'bell', 'coin', 'riser', 'snore', 'ambience')
for h in [wt(5, 'twins'), wt(7, 'fifty'), wt(8, 'twenties'), wt(10, 'legs'), BS[11] + 0.05, wt(12, 'calm'), wt(13, 'lunch'), wt(14, 'support')]: put(thump() * 0.45, h)
for h in [wt(5, 'twins'), wt(12, 'fun'), wt(14, 'family'), wt(14, 'support')]: put(boing() * 0.18, h)
put(hiss() * 0.18, BS[1] + 0.4); put(rustle() * 0.35, BS[2] + 0.05); put(bell() * 0.3, BS[9] - 0.1)
put(coin() * 0.4, wt(7, 'fifty') + 0.05); put(riser() * 0.25, BS[11] - 0.9)
put(snore() * 0.3, wt(13, 'breakfast') + 0.6)
# weather + Christmas: rain on the street (beat 0), muffled rain heard in the café, birds and wet footsteps next morning, sleigh bells
MS, ME = BS[13], wt(13, 'norwegian')
def lowpass(x, hz): X = np.fft.rfft(x); X[np.fft.rfftfreq(len(x), 1 / SR) > hz] = 0; return np.fft.irfft(X, len(x))
def loadfile(n):
  a, sr = sf.read(f'public/sfx/{n}.wav', dtype='float64'); a = a.mean(1) if a.ndim > 1 else a
  a = np.interp(np.arange(int(len(a) * SR / sr)) / SR, np.arange(len(a)) / sr, a); return a / max(1e-6, np.abs(a).max()) * 0.8
def rain(d, loud):
  if os.path.exists('public/sfx/rain.wav'): x = np.resize(loadfile('rain') * 1.4, int(d * SR)); return x if loud else lowpass(x, 900) * 1.6
  x = noise(d, 300, 9000) * 0.9
  for k in range(int(d * 140)): i = int(rng.random() * (len(x) - 600)); x[i:i + 600] += noise(0.0125, 2500, 9000) * env(600, 0.0003, 0.002) * (0.6 + rng.random())
  return x if loud else lowpass(x, 900) * 1.6
def fade(x, a=0.3, b=0.3): n = len(x); e = np.ones(n); ia, ib = int(a * SR), int(b * SR); e[:ia] = np.linspace(0, 1, ia); e[n - ib:] = np.linspace(1, 0, ib); return x * e
put(fade(rain(BS[1] + 0.1, True), 0.05, 0.12) * 0.32, 0)
put(fade(rain(MS - BS[1], False), 0.1, 0.1) * 0.12, BS[1])
put(fade(rain(DUR - ME, False), 0.1, 0.5) * 0.05, ME)   # it is dry now, just a hint of drips
def chirp():
  n = int(0.16 * SR); t = np.arange(n) / SR; f = 3200 + 1400 * np.sin(2 * np.pi * 14 * t) + 2500 * t; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / t[-1]) ** 2
if os.path.exists('public/sfx/birds.wav'): put(fade(loadfile('birds')[:int((ME - MS) * SR)], 0.2, 0.3) * 0.35, MS)
else:
  for k in range(9): put(chirp() * 0.12, MS + 0.15 + k * 0.33 + 0.1 * rng.random())
def wetstep(): a = step().copy(); a[:int(0.08 * SR)] += noise(0.08, 1500, 6000) * env(int(0.08 * SR), 0.001, 0.02) * 0.8; return a
use_files('wetstep')
for k in range(int((ME - MS) / 0.35)): put(wetstep() * 0.4, MS + 0.2 + k * 0.35)
put(whoosh() * 0.25, ME - 0.15)
def jingle(): return sum(noise(0.25, 5000, 12000) * env(int(0.25 * SR), 0.001, 0.05 + 0.03 * j) * (0.6 + 0.4 * rng.random()) for j in range(3)) + 0.3 * sum(tone(f, 0.25, 0.08) for f in [4186, 5274])
use_files('jingle')
q = 60 / 96; tt = BS[1]
while tt < DUR - 0.5: put(jingle() * (0.07 if int(round((tt - BS[1]) / q)) % 2 else 0.04), tt); tt += q
# duck the bed under the voice a little, then normalise
V = np.zeros(N); V[:len(vo)] = vo[:N]
mix = V + (mix - V) * 0.4   # keep music + SFX well under the voice
mix = mix / max(1e-6, np.abs(mix).max()) * 0.95
sf.write('public/mix.wav', mix.astype(np.float32), SR); print('ok', round(DUR, 2))
