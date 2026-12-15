#!/bin/bash
# renders SuezShort to out/suez/seq/ in chunks; skips chunks already complete
cd "$(dirname "$0")"
mkdir -p out/suez/seq
for a in $(seq 0 250 3249); do
  b=$((a+249)); [ $b -gt 3249 ] && b=3249
  n=$(ls out/suez/seq 2>/dev/null | awk -F'[-.]' -v a=$a -v b=$b '$2+0>=a && $2+0<=b' | wc -l)
  [ $n -ge $((b-a+1)) ] && continue
  echo "chunk $a-$b $(date +%T)"
  bash rt.sh out/suez/seq --sequence --image-format=jpeg --jpeg-quality=95 --frames=$a-$b --scale 1 --concurrency 4 2>&1 | grep -iv "memory\|docker\|lower amount\|detected diff" | tail -2
done
echo DONE $(date +%T)
