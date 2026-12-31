#!/bin/bash
# Đóng gói trang web thành một file zip để kéo thả lên Cloudflare Pages.
#   bash dong-goi.sh <thư mục đích>          bản cho khách (config.rieng.js phải có địa chỉ /exec)
#   bash dong-goi.sh <thư mục đích> --thu    kèm trang chạy thử /thu, chưa cần Google Sheet
set -euo pipefail
dich=$(mkdir -p "$1" && cd "$1" && pwd); cd "$(dirname "$0")"
tam=$(mktemp -d); trap 'rm -rf "$tam"' EXIT
[ -f config.rieng.js ] || { echo 'Thiếu config.rieng.js: tải lại từ ddhairplaza.pages.dev/config.js' >&2; exit 1; }
cp -r index.html tiem.html udaje.html bang-quay.html app.css app.js chu.js config.js qrcode.js manifest.webmanifest icon-192.png icon-512.png fonts "$tam"
cp config.rieng.js "$tam/config.js"
if [ "${2:-}" = --thu ]; then
  mkdir "$tam/google-sheet"; cp google-sheet/Code.js "$tam/google-sheet/"
  sed -e '/name="claude:/d' -e 's/window\.claude?\.hot?\.data?\.d || //' -e '/window\.claude/d' thu.html > "$tam/thu.html"
elif grep -q "api: ''" config.rieng.js; then
  echo "config.rieng.js chưa có địa chỉ /exec" >&2; exit 1
fi
# Không để lộ tên người làm hay công cụ trong file khách tải về
if grep -rniE 'claude|anthropic|duongdinhlap|github|l-?shop' "$tam" --include='*.html' --include='*.js' --include='*.css' --include='*.webmanifest'; then
  echo "Còn chữ làm lộ thông tin ở trên" >&2; exit 1
fi
rm -f "$dich/ddhairplaza.zip"; (cd "$tam" && zip -qr "$dich/ddhairplaza.zip" .)
echo "$dich/ddhairplaza.zip"
