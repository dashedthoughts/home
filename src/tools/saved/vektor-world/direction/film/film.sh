cd "$(dirname "$0")"; rm -f /tmp/mk/fr/*.jpg
(node go.cjs /tmp/mk/fr go 0 192 0 & node go.cjs /tmp/mk/fr go 0 192 1 & node go.cjs /tmp/mk/fr go 0 192 2 & wait); ls /tmp/mk/fr | wc -l
O=/tmp/claude-0/s/358011932596/scratchpad/night/vektor-switch-sparks.mp4
ffmpeg -y -loglevel error -framerate 60 -i /tmp/mk/fr/%04d.jpg -filter_complex "[0]scale=1600:900:flags=lanczos,split[a][b];[a]tpad=stop_mode=clone:stop_duration=1.0[a1];[b]setpts=2.5*PTS,fps=60,tpad=stop_mode=clone:stop_duration=1.2[b1];[a1][b1]concat=n=2:v=1[c];[c]format=yuv420p[v]" -map "[v]" -r 60 -c:v libx264 -crf 20 -threads 3 -movflags +faststart $O && ls -la $O && ffprobe -v error -show_entries format=duration -of csv=p=0 $O
