# cut.sh <folder with <shape>-<mood>/ pictures> <shape>-<mood> <crf h264> <crf av1> [build] [w:h]: the 1,620 pictures of one unbroken drive, as the home page's film.
# No cut and no fade: the last picture runs on into the first (film.js). Then the first picture as a still, and the speedometer, ten numbers a second.
set -e; D=$1; N=$2; HERE=$(cd "$(dirname "$0")" && pwd); O=${OUT:-$(cd "$HERE/../../../media/drive" && pwd)}
[ "$(ls "$D/$N" | wc -l)" = 1620 ] || { echo "$N: $(ls "$D/$N" | wc -l) of 1620 pictures"; exit 1; }
IN="-framerate 60 -i $D/$N/%05d.jpg" V="scale=${6:-iw:ih}:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709"
ffmpeg -v error -y $IN -vf "$V" -r 60 -c:v libx264 -preset slower -crf $3 -profile:v high -g 120 -threads 2 -movflags +faststart -an "$O/$N.h264.mp4" &
ffmpeg -v error -y $IN -vf "$V" -r 60 -c:v libsvtav1 -preset 5 -crf $4 -g 240 -svtav1-params lp=2 -movflags +faststart -an "$O/$N.av1.mp4" &
wait
ffmpeg -v error -y -i "$O/$N.h264.mp4" -frames:v 1 "$D/$N.png"; python3 -c "from PIL import Image; Image.open('$D/$N.png').save('$O/$N.webp',quality=80,method=6)"
[ -z "$5" ] || EVAL='Array.from({length:270},(_,k)=>film.speed(k*6))' node "$HERE/shoot.cjs" "$5" "$D/none" "${N#*-}" "${N%-*}" 1 0 | tail -1 | tr -d ' ' > "$O/$N.json"
ls -l "$O/$N".* | awk '{print $5,$9}'
