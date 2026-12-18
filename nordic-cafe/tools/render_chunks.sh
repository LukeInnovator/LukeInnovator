#!/usr/bin/env bash
# Render the video in 200-frame chunks (muted), skipping chunks already done, then join them and add the mix.
# Safe to re-run after an interruption: it resumes where it stopped.
set -e
cd "$(dirname "$0")/.."
N=$(node -e "const b=require('./src/beats.json'); console.log(Math.ceil((b.duration+0.4)*30))")
mkdir -p out/chunks
for ((s=0; s<N; s+=200)); do
  e=$((s+199)); [ $e -ge $N ] && e=$((N-1))
  f=out/chunks/$(printf %05d $s).mp4
  [ -s "$f" ] && continue
  npx remotion render src/index.ts Nordic "$f.tmp.mp4" --frames=$s-$e --concurrency=1 --timeout=300000 --crf=18 --muted
  mv "$f.tmp.mp4" "$f"; echo "chunk $s-$e done"
done
(cd out/chunks && ls [0-9]*.mp4 | grep -v tmp | sed "s/.*/file '&'/") > out/chunks/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/chunks/list.txt -i public/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest out/nordic.mp4
echo "joined out/nordic.mp4"
