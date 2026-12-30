#!/bin/sh
# 사이트 파일 주소에 버전(?v=시각)을 붙여 브라우저가 예전 파일을 쓰지 않게 해요.
# 저장소 맨 위 폴더에서 실행: sh tools/stamp.sh
V=$(date +%Y%m%d%H%M%S)
for d in "${@:-.}"; do
  sed -i -E "s#href=\"style\.css(\?v=[0-9]+)?\"#href=\"style.css?v=$V\"#; s#src=\"app\.js(\?v=[0-9]+)?\"#src=\"app.js?v=$V\"#" "$d/index.html"
  sed -i -E "s#\b(app|store|config|order|records|roster|demo)\.js\?v=[0-9]+#\1.js?v=$V#g" "$d/index.html"
  sed -i -E "s#from '\./store\.js(\?v=[0-9]+)?'#from './store.js?v=$V'#" "$d/app.js"
  sed -i -E "s#from '\./roster\.js(\?v=[0-9]+)?'#from './roster.js?v=$V'#" "$d/app.js"
  sed -i -E "s#from '\./records\.js(\?v=[0-9]+)?'#from './records.js?v=$V'#" "$d/app.js"
  sed -i -E "s#from '\./roster\.js(\?v=[0-9]+)?'#from './roster.js?v=$V'#" "$d/records.js"
  sed -i -E "s#from '\./order\.js(\?v=[0-9]+)?'#from './order.js?v=$V'#" "$d/app.js"
  sed -i -E "s#import\('\./demo\.js(\?v=[0-9]+)?'\)#import('./demo.js?v=$V')#g" "$d/app.js"
  sed -i -E "s#from '\./config\.js(\?v=[0-9]+)?'#from './config.js?v=$V'#" "$d/store.js"
done
echo $V
