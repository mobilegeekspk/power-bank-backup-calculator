#!/bin/bash
# Builds the WordPress ZIP and the one-file standalone demo from src/.  Usage: bash tools/build.sh
set -euo pipefail
cd "$(dirname "$0")/.."
VER=$(sed -n "s/.*var VERSION = '\([0-9.]*\)'.*/\1/p" src/pbbc-core.js)
PLUG=wordpress/power-bank-backup-calculator
grep -q "Version:           $VER" "$PLUG/power-bank-backup-calculator.php" || { echo "Plugin header version is not $VER"; exit 1; }

# 1. Same source files go into the plugin.
mkdir -p "$PLUG/assets"
cp src/pbbc-core.js src/pbbc-i18n.js src/pbbc-config.js src/pbbc-phones.js src/pbbc-ui.js src/pbbc.css "$PLUG/assets/"

# 2. ZIP
mkdir -p dist
rm -f "dist/power-bank-backup-calculator-$VER.zip"
(cd wordpress && zip -qrX "../dist/power-bank-backup-calculator-$VER.zip" power-bank-backup-calculator -x '*.DS_Store')

# 3. One-file standalone demo (everything inlined, works offline).
python3 -I - "$VER" <<'PY'
import sys, re, pathlib
ver = sys.argv[1]
src = pathlib.Path('src')
html = pathlib.Path('demo/index.html').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="../src/pbbc.css">', '<style>\n' + (src / 'pbbc.css').read_text(encoding='utf-8') + '\n</style>')
def inline(m):
    return '<script>\n' + (src / m.group(1)).read_text(encoding='utf-8') + '\n</script>'
html = re.sub(r'<script src="\.\./src/([a-z0-9-]+\.js)"></script>', inline, html)
assert '../src/' not in html
out = pathlib.Path('dist') / f'power-bank-backup-calculator-standalone-{ver}.html'
out.write_text(html, encoding='utf-8')
print('standalone', out, len(html), 'bytes')
PY

# 4. Checksums
(cd dist && shasum -a 256 "power-bank-backup-calculator-$VER.zip" "power-bank-backup-calculator-standalone-$VER.html" > SHA256SUMS.txt && cat SHA256SUMS.txt)
unzip -l "dist/power-bank-backup-calculator-$VER.zip"
