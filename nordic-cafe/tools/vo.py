# Draft VO with Kokoro (open TTS). Each beat is a list of (text, espeak language); beats are joined with short pauses.
# Writes public/vo.wav and src/beats.json (start/end of every beat and of each piece inside it).
import json, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
M = sys.argv[1]; k = Kokoro(f'{M}/kokoro-v1.0.onnx', f'{M}/voices-v1.0.bin')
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
  [("Then a Norwegian sits down.", 'en-us')],
  [("Written Norwegian looks close to Danish, spoken Norwegian sounds closer to Swedish, and suddenly he is subtitles with legs.", 'en-us')],
  [("Almost.", 'en-us')],
  [("The Swede calls it a", 'en-us'), ("rolig", 'sv'), ("lunch, meaning fun. The Dane hears a calm lunch.", 'en-us')],
  [("Then the Dane invites them to", 'en-us'), ("frokost", 'da'), ("tomorrow. The Norwegian arrives at eight for breakfast. The Dane meant lunch.", 'en-us')],
  [("Three neighbours, one language family, and Norway doing customer support.", 'en-us')],
  [("Who is the translator in your family?", 'en-us')],
]
SR = 24000; out = [np.zeros(int(0.15 * SR), np.float32)]; t = 0.15; meta = []
def trim(a, th=0.008):
  idx = np.where(np.abs(a) > th)[0]
  return a[max(0, idx[0] - 240): idx[-1] + 480] if len(idx) else a
for bi, beat in enumerate(BEATS):
  b = {'start': t, 'pieces': []}
  for pi, (txt, lang) in enumerate(beat):
    a, sr = k.create(txt, voice=VOICE, speed=SPEED, lang=lang); a = trim(a.astype(np.float32))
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
