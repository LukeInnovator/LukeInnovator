# Run from part2-anime/: python3 tools/mix.py. Mix the Part 2 voiceover with synthesized sound effects cued to spoken words -> public/part2-mix.wav
import json, subprocess, sys, wave
import numpy as np
SR = 48000; END = 60.0
rng = np.random.default_rng(7)
words = json.load(open('src/words.json'))
L = [l[0][1] for l in words] + [END]
def wt(i, w, n=0):
    hits = [x for x in words[i] if x[0] == w]; return (hits[n] if n < len(hits) else hits[0])[1]

def env(n, a, d):
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4)); return e
def tone(f0, f1, dur, kind='sine', a=.005, d=.2, amp=.5):
    n = int(dur * SR); f = np.geomspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    w = {'sine': np.sin(ph), 'tri': 2 / np.pi * np.arcsin(np.sin(ph)), 'sq': np.sign(np.sin(ph)) * .6}[kind]
    return w * env(n, a, d) * amp
def noise(dur, lo, hi, a=.01, d=.2, amp=.5):
    n = int(dur * SR); x = rng.standard_normal(n); X = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR)
    X[(fr < lo) | (fr > hi)] = 0; y = np.fft.irfft(X, n); y /= np.abs(y).max() + 1e-9; return y * env(n, a, d) * amp
def sweep(dur, f0, f1, amp=.4):  # whoosh: noise through a moving band
    n = int(dur * SR); x = rng.standard_normal(n); out = np.zeros(n); seg = 1024
    for s in range(0, n, seg):
        u = s / n; fc = f0 * (f1 / f0) ** u; X = np.fft.rfft(x[s:s + seg]); fr = np.fft.rfftfreq(len(x[s:s + seg]), 1 / SR)
        X *= np.exp(-((fr - fc) / (fc * .6)) ** 2); out[s:s + seg] = np.fft.irfft(X, len(x[s:s + seg]))
    out /= np.abs(out).max() + 1e-9; return out * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5 * amp
def M(*a):
    n = max(len(x) for x in a); return sum(np.pad(x, (0, n - len(x))) for x in a)
SFX = {
 'whoosh': lambda: sweep(.45, 300, 3000, .25),
 'pop':    lambda: tone(400, 900, .09, a=.002, d=.04, amp=.35),
 'thud':   lambda: M(tone(110, 40, .35, a=.002, d=.12, amp=.9), noise(.08, 100, 900, d=.03, amp=.4)),
 'ding':   lambda: M(tone(1320, 1320, .6, 'tri', d=.25, amp=.25), tone(1980, 1980, .5, d=.2, amp=.12)),
 'splash': lambda: noise(.7, 200, 3000, a=.01, d=.25, amp=.5),
 'tick':   lambda: tone(2200, 2200, .03, 'sq', a=.001, d=.01, amp=.12),
 'jet':    lambda: noise(1.6, 200, 2400, a=.5, d=.6, amp=.35),
 'punch':  lambda: M(noise(.12, 200, 2000, d=.04, amp=.6), tone(150, 60, .2, d=.08, amp=.6)),
 'yodel':  lambda: np.concatenate([tone(f, f * 1.02, .18, 'tri', a=.01, d=.15, amp=.22) for f in [392, 587, 392, 659, 523, 784]]),
 'rumble': lambda: noise(2.4, 30, 260, a=.3, d=1.2, amp=.9),
 'boing':  lambda: tone(180, 520, .22, a=.002, d=.12, amp=.3),
 'clang':  lambda: M(tone(95, 70, .5, 'sq', d=.2, amp=.25), noise(.25, 1200, 3000, d=.08, amp=.3), tone(420, 420, .7, 'tri', d=.4, amp=.1)),
 'crash':  lambda: noise(.6, 300, 6000, a=.003, d=.2, amp=.5),
 'coins':  lambda: M(*[np.pad(tone(2400 + 1600 * rng.random(), 2400, .12, 'tri', d=.05, amp=.12), (int(i * .06 * SR), 0)) for i in range(18)]),
 'buzz':   lambda: tone(110, 110, .45, 'sq', d=.3, amp=.2),
 'choir':  lambda: M(*[tone(f, f, 1.5, 'tri', a=.35, d=.8, amp=.08) for f in [261.6, 329.6, 392, 523.3]]),
 'cheer':  lambda: noise(2.4, 600, 2600, a=.2, d=1.0, amp=.35),
 'stamp':  lambda: M(tone(120, 50, .25, a=.002, d=.08, amp=.8), noise(.1, 200, 1500, d=.04, amp=.5)),
 'scratch':lambda: noise(.12, 2500, 6000, d=.05, amp=.25),
}
cues = []
for i in range(1, 15): cues.append((L[i] - .05, 'whoosh'))
cues += [(wt(0, 'ocean') + .2, 'splash')]
cues += [(L[1] + .2 + k * .13, 'tick') for k in range(14)] + [(wt(1, 'flights'), 'pop')]
cues += [(wt(2, 'fifty') - .6 + k * .03 * 3, 'pop') for k in range(7)] + [(wt(2, 'fifty') + .9, 'ding')]
cues += [(wt(3, 'invade') - .3, 'jet')]
cues += [(wt(4, 'confused'), 'boing'), (wt(4, 'nine') + .9, 'ding')]
cues += [(wt(5, 'grab'), 'punch'), (wt(5, 'grab') + .25, 'punch')]
cues += [(wt(6, 'yodeling') - .4, 'yodel'), (wt(6, 'avalanches') - .2, 'rumble')]
cues += [(L[7] + k * .63, 'boing') for k in range(3)]
cues += [(wt(8, 'three') + .9, 'ding'), (wt(8, 'bunkers') + .5, 'clang')]
cues += [(wt(9, 'kick'), 'thud'), (wt(9, 'kick') + .05, 'crash'), (wt(9, 'gold') - .2, 'coins')]
cues += [(wt(10, 'carrots') + .2, 'buzz'), (wt(10, 'healthcare'), 'choir'), (wt(10, 'healthcare') + .3, 'cheer')]
cues += [(wt(11, 'breaks'), 'clang')] + [(wt(11, 'breaks') + .3 + k * .22, 'boing') for k in range(4)] + [(wt(11, 'new') - .2, 'ding')]
cues += [(wt(12, 'block') - .3, 'thud'), (wt(12, 'eighty') + .9, 'ding'), (wt(12, 'bureaucracy') + .25, 'stamp')]
cues += [(wt(13, w) + .05, 'scratch') for w in ['dare', 'dee', 'das']] + [(wt(13, 'signs') + .3, 'ding'), (wt(13, 'signs') + .3, 'cheer')]
cues += [(wt(14, 'ticket'), 'jet'), (L[15] - 3.1, 'pop')]

out = np.zeros(int(END * SR))
for t, k in cues:
    s = SFX[k](); i = int(max(0, t) * SR); out[i:i + len(s)] += s[:len(out) - i]
out *= 0.42
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1] if len(sys.argv) > 1 else '../part2-vo.mp3', '-ac', '1', '-ar', '24000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
vo = np.frombuffer(raw, dtype=np.int16).astype(float) / 32768   # 24 kHz mono
vo = np.interp(np.arange(int(len(vo) * SR / 24000)) / SR, np.arange(len(vo)) / 24000, vo)
out[:len(vo)] += vo[:len(out)]
out /= max(1, np.abs(out).max() / .97)
with wave.open('public/part2-mix.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print(len(cues), 'cues', len(out) / SR, 's')
