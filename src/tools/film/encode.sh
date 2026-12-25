# encode.sh <pictures root> <out>: a film from its 1620 pictures, for each of the four: av1 (10 bit) and hevc in full size, h264 smaller for everything else, and the first picture
# top: the most a second may weigh (kbit). The first seconds, with the Tower and the wheel, weighed half as much again as the rest, and the film had to wait for them
IN=$1; OUT=$2; mkdir -p "$OUT"
# four films, about six minutes each
for j in wide-street:38:24 wide-outrun:38:24 tall-street:40:25 tall-outrun:40:25; do IFS=: read n a v <<< "$j"; until [ "$(ls $IN/$n 2>/dev/null | wc -l)" = 1620 ]; do sleep 3; done
I="-framerate 60 -i $IN/$n/%05d.jpg"; O=$OUT/$n; C="flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709" P="setsar=1,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709"; top=$([ ${n%-*} = wide ] && echo 9000 || echo 6500) small=$([ ${n%-*} = wide ] && echo 1920:1080 || echo 1260:900)
ffmpeg -v error -y $I -filter_complex "[0:v]split=3[a][b][c];[a]scale=iw:ih:$C,format=yuv420p10le,$P[A];[b]scale=iw:ih:$C,format=yuv420p,$P[B];[c]scale=$small:$C,format=yuv420p,$P[D]" \
 -map "[A]" -c:v libsvtav1 -preset 7 -crf $a -g 240 -svtav1-params tune=0:enable-variance-boost=1:mbr=$top -movflags +faststart -an $O.av1.mp4 \
 -map "[B]" -c:v libx265 -preset fast -crf $v -tag:v hvc1 -g 120 -x265-params log-level=error:aq-mode=3:vbv-maxrate=$((top*4/3)):vbv-bufsize=$((top*8/3)) -movflags +faststart -an $O.hevc.mp4 \
 -map "[D]" -c:v libx264 -preset medium -crf 25 -aq-mode 3 -maxrate 6000k -bufsize 12000k -profile:v high -g 120 -movflags +faststart -an $O.h264.mp4 2>&1 | grep -v Svt
python3 -c "from PIL import Image; Image.open('$IN/$n/00000.jpg').save('$O.webp',quality=80,method=6)"; ls -l $O.* | awk '{print $5,$9}'; echo "$n finished $(TZ=Asia/Kolkata date +%H:%M)"; done
