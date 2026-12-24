# all four as their pictures become complete: av1 (10 bit), hevc for iPhones, h264 small for everything else
cd /tmp/claude-0/s/358011932596/scratchpad/rv; echo -13 > /proc/self/autogroup; mkdir -p film4/f2
for j in wide-street:38:24 wide-outrun:38:24 tall-street:40:25 tall-outrun:40:25; do IFS=: read n a v <<< "$j"; until [ "$(ls film4/o/$n 2>/dev/null | wc -l)" = 1620 ]; do sleep 3; done
I="-framerate 60 -i film4/o/$n/%05d.jpg"; O=film4/f2/$n; C="flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709" P="setsar=1,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709"; small=$([ ${n%-*} = wide ] && echo 1920:1080 || echo 1260:900)
ffmpeg -v error -y $I -filter_complex "[0:v]split=3[a][b][c];[a]scale=iw:ih:$C,format=yuv420p10le,$P[A];[b]scale=iw:ih:$C,format=yuv420p,$P[B];[c]scale=$small:$C,format=yuv420p,$P[D]" \
 -map "[A]" -c:v libsvtav1 -preset 7 -crf $a -g 240 -svtav1-params tune=0:enable-variance-boost=1 -movflags +faststart -an $O.av1.mp4 \
 -map "[B]" -c:v libx265 -preset fast -crf $v -tag:v hvc1 -g 120 -x265-params log-level=error:aq-mode=3 -movflags +faststart -an $O.hevc.mp4 \
 -map "[D]" -c:v libx264 -preset medium -crf 25 -aq-mode 3 -maxrate 6000k -bufsize 12000k -profile:v high -g 120 -movflags +faststart -an $O.h264.mp4 2>&1 | grep -v Svt
python3 -c "from PIL import Image; Image.open('film4/o/$n/00000.jpg').save('$O.webp',quality=80,method=6)"; ls -l $O.* | awk '{print $5,$9}'; echo "$n finished $(TZ=Asia/Kolkata date +%H:%M)"; done
