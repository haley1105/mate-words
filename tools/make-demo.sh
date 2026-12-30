#!/bin/sh
# 데모(Claude 아티팩트)용 폴더를 만들어요. Firebase 없이 기기 저장소(localStorage)로 돌아가요.
# 사용: sh tools/make-demo.sh /tmp/demo   → 그 폴더의 index.html, app.js, demo.js, store.js, roster.js, style.css, fonts/ 를 데모 아티팩트에 올려요.
OUT=${1:-/tmp/mate-demo}
rm -rf "$OUT"; mkdir -p "$OUT"
cp -r index.html app.js demo.js store.js roster.js records.js order.js style.css fonts imports "$OUT"/
cp tools/config.demo.js "$OUT/config.js"
# 데모에서는 Firebase 미리 불러오기 줄이 필요 없어요
sed -i '/firebasejs\/10.12.2/d;/rel="preconnect"/d' "$OUT/index.html"
# 데모는 나눈 글꼴(fonts/split) 대신 예전처럼 통째로 된 글꼴을 써요 (올릴 파일을 줄이려고. 모양은 같아요)
rm -rf "$OUT/fonts/split"; sed -i '/^<script>$/,/^<\/script>$/d' "$OUT/index.html"
sed -i -e '/^\/\*글꼴 시작/r tools/fonts.demo.css' -e '/^\/\*글꼴 시작/,/^\/\*글꼴 끝/{/^@font-face/d}' "$OUT/style.css"
echo "$OUT"
