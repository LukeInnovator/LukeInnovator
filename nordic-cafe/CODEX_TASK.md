# Task for Codex: ElevenLabs voices and sound effects for the Nordic café short

## Goal
The video `nordic-cafe/` (Remotion + three.js, 1080×1920, about 62 s) needs:
- native-sounding Danish, Swedish and Norwegian lines;
- better sound effects.

Use the ElevenLabs account that is signed in as **Samuel** in Chrome on this PC. Then push the files: **Claude does the editing and rendering**, you only generate.

The animation is finished. Your job is only to:
1. generate audio files with ElevenLabs;
2. save them into two folders with the exact names below;
3. push them.

**Do not change any code.**

## Setup
If you already cloned it, run `git pull` first: the scenes and audio scripts changed.
```bash
git clone -b claude/inspiring-volta-dokiqs https://github.com/lukeinnovator/lukeinnovator.git
cd lukeinnovator/nordic-cafe
```
You need `ffmpeg` on the PATH, for converting to WAV. Nothing else needs installing.

### ElevenLabs access
If you are already connected to Samuel's ElevenLabs (MCP or dashboard), use that. Otherwise use an API key:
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

## 3. Hand the files over (no editing, no rendering)

Claude does all the editing, mixing and rendering. Your job ends when the files are pushed.

1. Commit **only** `public/voice/*.wav` and `public/sfx/*.wav`.
2. Push them to `claude/inspiring-volta-dokiqs`. If the push is rejected, run `git pull --no-rebase` and push again.
3. Do not touch `src/`, `tools/`, `public/vo.wav`, `public/mix.wav` or `src/beats.json`.
4. Do not render anything.
5. Reply with:
   - the list of files;
   - which voice you used for each language (name and voice ID);
   - the credits spent.

Never commit or print the API key.
