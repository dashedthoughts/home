# FILM=<folder with f/> film-drive.sh <shape t|w> <mood t=street|o=outrun letter n|o> <name> <w> <h> : two shots, dissolved into each other and back, so it loops without a seam
set -e; D=${FILM:-.}; O=$(cd "$(dirname "$0")/../../media/drive" && pwd); cd "$D"; D=$PWD; A=f/$1-a B=f/$1-b N=$2 SC="crop=$3:$4,format=yuv420p,setsar=1,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709"
G="[0:v]split[x][y];[x]trim=0.8:7.8,setpts=PTS-STARTPTS[a];[y]trim=0:0.8,setpts=PTS-STARTPTS[a0];[1:v]setpts=PTS-STARTPTS[b];[a][b]xfade=transition=fade:duration=0.8:offset=6.2[c];[c][a0]xfade=transition=fade:duration=0.8:offset=14.4,scale=out_color_matrix=bt709:out_range=tv,$SC[v]"
IN="-framerate 60 -i $A/%05d.jpg -framerate 60 -i $B/%05d.jpg"
ffmpeg -v error -y $IN -filter_complex "$G" -map "[v]" -r 60 -c:v libx264 -preset slower -crf $5 -profile:v high -g 120 -movflags +faststart -an $O/$N.h264.mp4
ffmpeg -v error -y $IN -filter_complex "$G" -map "[v]" -r 60 -c:v libsvtav1 -preset 5 -crf $6 -g 240 -movflags +faststart -an $O/$N.av1.mp4
ffmpeg -v error -y -i $O/$N.h264.mp4 -frames:v 1 $D/$N.png; python3 - <<P
from PIL import Image; import json
Image.open('$D/$N.png').save('$O/$N.webp',quality=80,method=6)
a=json.load(open('$A.json')); b=json.load(open('$B.json')); s=[]
for k in range(152):
    t=k/10; s.append(a[int((t+.8)*60)] if t<6.6 else b[min(len(b)-1,int((t-6.2)*60))] if t<14.8 else a[int((t-14.4)*60)])
json.dump(s,open('$O/$N.json','w'),separators=(',',':'))
P
ls -l $O/$N.* | awk '{print $5,$9}'; ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of csv=p=0 $O/$N.h264.mp4
