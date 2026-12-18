# VO: English narration with Kokoro; Danish, Swedish and Norwegian pieces with native Piper voices (rhasspy/piper-voices).
# Usage: python tools/vo.py <kokoro-model-dir> <piper-voice-dir>
# Each beat is a list of (text, language); beats are joined with short pauses.
# Writes public/vo.wav and src/beats.json (start/end of every beat and of each piece inside it).
import json, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from piper import PiperVoice
M, P = sys.argv[1], sys.argv[2]; k = Kokoro(f'{M}/kokoro-v1.0.onnx', f'{M}/voices-v1.0.bin')
NATIVE = {'da': 'da_DK-talesyntese-medium', 'sv': 'sv_SE-alma-medium', 'nb': 'no_NO-talesyntese-medium'}
PV = {l: PiperVoice.load(f'{P}/{n}.onnx') for l, n in NATIVE.items()}
# Recorded overrides: drop a WAV at public/voice/<key>.wav and it replaces that native piece (e.g. ElevenLabs takes).
import os
OVERRIDE = {"Jeg vil gerne have en kaffe.": 'da_kaffe', "Jag vill gärna ha en kaffe.": 'sv_kaffe', "halvtreds kroner.": 'da_halvtreds',
            "Hei! Jeg vil gjerne ha en kaffe.": 'no_kaffe', "rolig": 'sv_rolig', "frokost": 'da_frokost'}
def load24(f):
  a, sr = sf.read(f, dtype='float32'); a = a.mean(1) if a.ndim > 1 else a; n = int(len(a) * 24000 / sr)
  return np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)
def speak(txt, lang):
  f = f'public/voice/{OVERRIDE.get(txt, "-")}.wav'
  if os.path.exists(f): print('override', f); return load24(f), True
  if lang in PV:
    v = PV[lang]; a = np.concatenate([c.audio_float_array for c in v.synthesize(txt)]).astype(np.float32)
    sr = v.config.sample_rate; n = int(len(a) * 24000 / sr)
    a = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)
    return a, True
  a, _ = k.create(txt, voice=VOICE, speed=SPEED, lang=lang); return a.astype(np.float32), False
VOICE, SPEED = 'am_michael', 1.12
BEATS = [
  [("A Dane and a Swede walk into a café in Copenhagen.", 'en-us')],
  [("Same language family. No translator needed. Right?", 'en-us')],
  [("On paper, it is easy.", 'en-us')],
  [("Danish:", 'en-us'), ("Jeg vil gerne have en kaffe.", 'da')],
  [("Swedish:", 'en-us'), ("Jag vill gärna ha en kaffe.", 'sv')],
  [("Basically twins.", 'en-us')],
  [("Then the Dane actually speaks, the consonants go soft, and the Swede is just smiling and nodding.", 'en-us')],
  [("The bill arrives:", 'en-us'), ("halvtreds kroner.", 'da'), ("Fifty.", 'en-us')],
  [("Danish counts in twenties, because Scandinavia was not complicated enough.", 'en-us')],
  [("Then a Norwegian sits down.", 'en-us'), ("Hei! Jeg vil gjerne ha en kaffe.", 'nb')],
  [("Written Norwegian looks close to Danish, spoken Norwegian sounds closer to Swedish, and suddenly he is subtitles with legs.", 'en-us')],
  [("Almost.", 'en-us')],
  [("The Swede calls it a", 'en-us'), ("rolig", 'sv'), ("lunch, meaning fun. The Dane hears a calm lunch.", 'en-us')],
  [("Then the Dane invites them to", 'en-us'), ("frokost", 'da'), ("tomorrow. The Norwegian arrives at eight for breakfast. The Dane meant lunch.", 'en-us')],
  [("Three neighbours, one language family, and Norway doing customer support.", 'en-us')],
  [("Who is the translator in your family?", 'en-us')],
  [("Follow congrats I know this, for more Nordic chaos.", 'en-us')],
]
SR = 24000; out = [np.zeros(int(0.15 * SR), np.float32)]; t = 0.15; meta = []
def trim(a, th=0.008):
  idx = np.where(np.abs(a) > th)[0]
  return a[max(0, idx[0] - 240): idx[-1] + 480] if len(idx) else a
for bi, beat in enumerate(BEATS):
  b = {'start': t, 'pieces': []}
  for pi, (txt, lang) in enumerate(beat):
    a, nat = speak(txt, lang); a = trim(a)
    if nat: a = a * (0.085 / max(1e-6, np.sqrt(np.mean(a ** 2))))  # match the narrator's loudness
    b['pieces'].append({'text': txt, 'lang': lang, 'start': round(t, 3), 'end': round(t + len(a) / SR, 3)})
    out.append(a); t += len(a) / SR
    gap = 0.22 if pi < len(beat) - 1 else 0.0
    out.append(np.zeros(int(gap * SR), np.float32)); t += gap
  b['end'] = round(t, 3); meta.append(b)
  gap = 0.32 if bi < len(BEATS) - 1 else 0.6
  out.append(np.zeros(int(gap * SR), np.float32)); t += gap
a = np.concatenate(out); a = a / max(1e-6, np.abs(a).max()) * 0.89
sf.write('public/vo.wav', a, SR); json.dump({'duration': round(t, 3), 'beats': meta}, open('src/beats.json', 'w'), indent=1)
print('duration', round(t, 2))
