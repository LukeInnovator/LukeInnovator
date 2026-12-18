# Task for Codex: ElevenLabs voices and sound effects for the Nordic café short

## Goal
The video `nordic-cafe/` (Remotion + three.js, 1080×1920, about 62 s) needs:
- native-sounding Danish, Swedish and Norwegian lines;
- better sound effects.

Use the ElevenLabs account that is signed in as **Samuel** in Chrome on this PC. Then rebuild the audio and re-render the video.

The animation is finished. **Do not change anything in `src/`.** Your job is only to:
1. make audio files;
2. drop them into two folders;
3. run the build commands below.

## Setup
If you already cloned it, run `git pull` first: the scenes and audio scripts changed.
```bash
git clone -b claude/inspiring-volta-dokiqs https://github.com/lukeinnovator/lukeinnovator.git
cd lukeinnovator/nordic-cafe
npm install
pip install kokoro-onnx soundfile numpy piper-tts
```
You also need `ffmpeg` on the PATH.

### ElevenLabs API key
- Samuel creates the key himself: elevenlabs.io → **MCP and API** (bottom left) → API keys.
- Read it from an environment variable `ELEVENLABS_API_KEY`.
- **Never** write the key into a file, a commit or the chat.

## 1. Native voice lines → `public/voice/<key>.wav`

Use **eleven_multilingual_v2**, or `eleven_v3` if the account has it.

For each language, pick a voice from the Voice Library: filter on the language and accent (Danish / Swedish / Norwegian), **male**, and **native** in that language. Listen before choosing.

Character colours, so the voices fit the characters:
- the Dane is relaxed and mumbly;
- the Swede is friendly and smiling;
- the Norwegian is calm and dry.

Generate each line, then convert it to WAV:
```bash
ffmpeg -i in.mp3 -ac 1 -ar 24000 out.wav
```
Trim the silence at the start and the end.

| file (`public/voice/…`) | text to speak (exactly) | voice |
|---|---|---|
| `da_kaffe.wav` | Jeg vil gerne have en kaffe. | Danish male |
| `da_halvtreds.wav` | halvtreds kroner. | same Danish voice |
| `da_frokost.wav` | frokost | same Danish voice, one word, slightly inviting |
| `sv_kaffe.wav` | Jag vill gärna ha en kaffe. | Swedish male |
| `sv_rolig.wav` | rolig | same Swedish voice, one word, cheerful |
| `no_kaffe.wav` | Hei! Jeg vil gjerne ha en kaffe. | Norwegian (Bokmål) male |

**Checks:**
- Each file is a single clean take, under 2.5 s (one-word files under 1 s).
- No English accent.
- Optionally run ElevenLabs **Speech to Text** on each file and confirm it comes back in the right language with the right words.

## 2. Sound effects → `public/sfx/<name>.wav`

Use **Sound Effects** (`/v1/sound-generation`):
- one short take each;
- `prompt_influence` about 0.5;
- set the duration as given in the table.

Convert each one:
```bash
ffmpeg -i in.mp3 -ac 1 -ar 48000 out.wav
```
Trim leading silence so the sound starts on the first sample. Any file you skip falls back to the current synthesised sound.

| name | prompt | duration |
|---|---|---|
| `thump` | deep cinematic bass hit, punchy, short | 0.5 s |
| `boing` | cartoon spring boing, light and bouncy | 0.5 s |
| `pop` | soft UI pop, bubbly, very short | 0.3 s |
| `whoosh` | quick air whoosh transition, clean | 0.5 s |
| `clink` | two coffee cups clinking, porcelain | 0.6 s |
| `hiss` | espresso machine steam hiss | 1.2 s |
| `rustle` | paper sheet being placed on a table, rustle | 0.6 s |
| `bell` | small café door bell jingle | 1.4 s |
| `register` | old cash register ka-ching | 0.8 s |
| `coin` | single coin dropping on a wooden table | 0.6 s |
| `riser` | short tension riser whoosh building up | 1.0 s |
| `scratch` | vinyl record scratch, comedic stop | 0.6 s |
| `tick` | single clock tick | 0.2 s |
| `step` | single footstep on wooden floor, soft shoe | 0.3 s |
| `ding` | bright notification ding, cheerful | 1.0 s |
| `snore` | cartoon snore, one breath | 1.2 s |
| `ambience` | quiet Scandinavian café ambience, murmur, cups, no music, loopable | 20 s |
| `rain` | steady rain on a cobbled harbour street, drops on water, no thunder, loopable | 15 s |
| `birds` | morning birdsong after rain, a few sparrows, light dripping | 4 s |
| `wetstep` | single footstep on a wet cobblestone street, light splash | 0.4 s |
| `jingle` | single soft shake of Christmas sleigh bells | 0.4 s |

## 3. Rebuild audio and render
```bash
python tools/vo.py <kokoro-dir> <piper-dir>   # prints "override public/voice/..." for every file it uses
python tools/mix.py                            # prints "sfx override public/sfx/..." for every file it uses
npx remotion render src/index.ts Nordic out/nordic.mp4 --concurrency=1 --crf=20
```

`vo.py` needs the two model folders it already uses. It falls back to them for any line without a file.

**Kokoro folder** (`<kokoro-dir>`): `kokoro-v1.0.onnx` and `voices-v1.0.bin` from GitHub, release `thewh1teagle/kokoro-onnx` **model-files-v1.0**.

**Piper folder** (`<piper-dir>`): from huggingface.co/rhasspy/piper-voices, each `.onnx` plus its `.onnx.json`:
- `da_DK-talesyntese-medium`
- `sv_SE-alma-medium`
- `no_NO-talesyntese-medium`

**Keep `--concurrency=1`.** More than one worker makes the 3D frames come out tiled and garbled.

## 4. Mobile encode and deliver
```bash
ffmpeg -i out/nordic.mp4 -c:v libx264 -profile:v main -level 4.0 -crf 21 -preset slow -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 160k -ar 44100 -ac 2 -movflags +faststart -tag:v avc1 nordic-cafe-mobile.mp4
```

Before delivering:
- Watch it once on a phone.
- Check that the Danish, Swedish and Norwegian lines sound native.
- Check that no sound effect drowns out the voice. If one does, lower its gain in `tools/mix.py`: the number after `put(<name>() *`.

Then commit `public/voice/`, `public/sfx/`, `public/vo.wav`, `public/mix.wav`, `src/beats.json` and `nordic-cafe-mobile.mp4`, and push to `claude/inspiring-volta-dokiqs`. **Never commit the API key.**
