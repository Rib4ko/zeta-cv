#!/bin/bash
# contact sheet: sheet.sh out height files...
o=$1; h=$2; shift 2; a=(); f=""; i=0
for x in "$@"; do a+=(-i "$x"); f+="[$i]scale=-1:$h,format=rgba[v$i];"; i=$((i+1)); done
for ((j=0;j<i;j++)); do f+="[v$j]"; done
[ $i -gt 1 ] && f+="hstack=$i[s];" || f+="copy[s];"
ffmpeg -v error -y "${a[@]}" -filter_complex "${f}[s]split[p][q];[p]drawbox=c=0xB5452F:t=fill:replace=1[bg];[bg][q]overlay" -frames:v 1 "$o"
