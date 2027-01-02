#!/bin/sh
# welds src/ into one playable index.html
cd "$(dirname "$0")" && { { sed '$d' src/0_head.html; printf '<script>window.DW_VOICE={'; for f in voice/*.ogg; do printf '"%s":"%s",' "$(basename $f .ogg)" "$(base64 -w0 $f)"; done; printf '}</script>\n<script type="module">\n'; cat $(LC_ALL=C ls src/[1-8]*_*.js); }; printf '</script>\n</body>\n</html>\n'; } > index.html && wc -c index.html
