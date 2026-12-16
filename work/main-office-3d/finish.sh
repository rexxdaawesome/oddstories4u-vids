#!/usr/bin/env bash
# Encode frames + mix -> mp4, then QA.   bash finish.sh "Title Of Short" [watermark]
# Loudness: ONE linear gain to about -14 LUFS, then a -1 dBFS peak limiter (no dynamic loudnorm,
# so the voice/music/SFX ratio set by mix.py is kept).
set -e; T="${1:-short}"; WM="${2:-}"; F="out/${T// /-}.mp4"; mkdir -p out
I=$(ffmpeg -nostats -i mix_raw.wav -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
G=$(python3 -c "print(round(-14 - float('$I'), 2))")
echo "measured $I LUFS -> gain $G dB"
ffmpeg -v error -y -i mix_raw.wav -af "volume=${G}dB,alimiter=limit=0.891:level=disabled" -ar 48000 -ac 2 mix.wav
VF="null"
if [ -n "$WM" ]; then
  FONT=$(fc-match -f '%{file}' "Archivo Black" 2>/dev/null || true)
  VF="drawtext=text='${WM}':fontfile='${FONT}':fontsize=44:fontcolor=white@0.5:x=(w-text_w)/2:y=96-text_h/2"
fi
ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -map 0:v:0 -map 1:a:0 -vf "$VF" -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$F"
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate -of compact "$F"
echo "--- QA (empty = no black/frozen spans)"; ffmpeg -i "$F" -vf "freezedetect=n=0.0005:d=0.4,blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "freeze_start|black_start" || true
ffmpeg -i "$F" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
ffmpeg -v error -y -i "$F" -vf "fps=2,scale=180:-1,tile=10x4" -frames:v 1 out/qa_sheet.jpg; echo "$F"
