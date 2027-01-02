#!/bin/sh
# welds src/ into one playable index.html. The game comes first and starts at once; the recorded sound follows it and is picked up when it arrives
cd "$(dirname "$0")" && { sed '$d' src/0_head.html; printf '<script type="module" async>\n'; cat $(LC_ALL=C ls src/[1-8]*_*.js); printf '</script>\n'
for set in "DW_VOICE voice" "DW_BANK bank"; do set -- $set; printf '<script>window.%s={' $1; for f in $2/*.ogg; do printf '"%s":"%s",' "$(basename $f .ogg)" "$(base64 -w0 $f)"; done; printf '}</script>\n'; done
printf '</body>\n</html>\n'; } > index.html && wc -c index.html
