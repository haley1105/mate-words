#!/bin/sh
# 데모(Claude 아티팩트)용 폴더를 만들어요. Firebase 없이 기기 저장소(localStorage)로 돌아가요.
# 사용: sh tools/make-demo.sh /tmp/demo   → 그 폴더의 index.html, app.js, demo.js, store.js, roster.js, style.css, fonts/ 를 데모 아티팩트에 올려요.
OUT=${1:-/tmp/mate-demo}
rm -rf "$OUT"; mkdir -p "$OUT"
cp -r index.html app.js demo.js store.js roster.js records.js order.js style.css fonts imports "$OUT"/
cp tools/config.demo.js "$OUT/config.js"
# 데모에서는 Firebase 미리 불러오기 줄이 필요 없어요
sed -i '/firebasejs\/10.12.2/d;/preconnect" href="https:\/\/www.gstatic.com"/d' "$OUT/index.html"
echo "$OUT"
