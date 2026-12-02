#!/usr/bin/env bash
# Mixage voix + musique et assemblage avec la vidéo muette (à lancer depuis docs/motion/source).
# Prérequis : ffmpeg dans le PATH (ou npm i ffmpeg-static et adapter FFMPEG).
#   1. powershell -File tts.ps1 -Voice Julie -OutDir audio -Rate 1.15   (répliques de audio/script.txt)
#   2. python music.py audio/musique.wav                                  (musique originale)
#   3. bash mix.sh
set -e
FFMPEG=${FFMPEG:-ffmpeg}
STARTS=(0.25 4.45 8.3 12.2 16.2 20.3 24.1 26.7)   # début de chaque réplique (s)
TEMPOS=(1.1 1.25 1.0 1.0 1.0 1.0 1.0 1.2)          # accélération pour tenir dans la séquence
IN=(); FC=""; LBL=""
for i in 0 1 2 3 4 5 6 7; do
  n=$((i+1)); IN+=(-i "audio/voix_0${n}_t.wav"); ms=$(awk "BEGIN{print int(${STARTS[$i]}*1000)}")
  FC+="[$((i+2)):a]atempo=${TEMPOS[$i]},adelay=${ms}:all=1[v$n];"; LBL+="[v$n]"
done
FC+="${LBL}amix=inputs=8:normalize=0,highpass=f=90,equalizer=f=3000:t=q:w=1.2:g=3,acompressor=threshold=-22dB:ratio=3:attack=5:release=90,volume=2.6,aformat=sample_rates=48000:channel_layouts=stereo,asplit[vmix][vkey];"
FC+="[1:a]volume=0.68[mus];[mus][vkey]sidechaincompress=threshold=0.04:ratio=3.5:attack=30:release=450:makeup=1[duck];"
FC+="[duck][vmix]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=9,atrim=0:30[a]"
"$FFMPEG" -y -i ../argpk360-motion-30s.mp4 -i audio/musique.wav "${IN[@]}" -filter_complex "$FC" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart ../argpk360-motion-30s-son.mp4
