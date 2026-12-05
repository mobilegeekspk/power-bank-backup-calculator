"""Builds src/pbbc-phones.js from the Mobile Geeks Manager phone list (checked against GSMArena / maker pages, 7 Nov 2026)."""
import json, re, sys
src = sys.argv[1]
rows = re.findall(r"array\(\s*'([^']+)',\s*'([^']+)',\s*(\d+)\s*\)", open(src, encoding='utf-8').read())
phones = [[b, m, int(mah)] for b, m, mah in rows]
js = ("/*! Phone battery capacities (mAh). Source: GSMArena and the makers' spec pages, checked 7 Nov 2026 by Mobile Geeks.\n"
      " * Global / Pakistan variants. Voltage is not listed by most makers, so the calculator applies the editable 3.85 V assumption. */\n"
      "(function (root) {\n\t'use strict';\n\tvar P = " + json.dumps(phones, ensure_ascii=False) + ";\n"
      "\tif (typeof module === 'object' && module.exports) { module.exports = P; } else { root.PBBC_PHONES = P; }\n"
      "}(typeof self !== 'undefined' ? self : this));\n")
open('src/pbbc-phones.js', 'w', encoding='utf-8').write(js)
print(len(phones), 'phones')
