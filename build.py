#!/usr/bin/env python3
"""Build a file://-compatible classic script bundle from the ES module sources.

The source of truth is js/*.js (pure ES modules). index.html loads the generated
js/app.bundle.js so the editor also works when index.html is opened directly.
"""
from pathlib import Path

ROOT = Path(__file__).parent
JS = ROOT / "js"
FILES = ["ui.js", "esm-plugins.js", "plugins.js", "storage.js", "sample.js", "renderer.js", "snippets.js", "app.js"]

out = []
for name in FILES:
    src = (JS / name).read_text(encoding="utf-8")
    lines = []
    skipping_import = False
    for line in src.splitlines():
        stripped = line.strip()
        if skipping_import:
            if stripped.startswith("} from ") or stripped.endswith(";"):
                skipping_import = False
            continue
        if stripped.startswith("import "):
            if "{" in stripped and "}" not in stripped:
                skipping_import = True
            continue
        if stripped.startswith("export "):
            line = line.replace("export ", "", 1)
        lines.append(line)
    out.append(f"/* ==== {name} ==== */\n" + "\n".join(lines))

bundle = "(function () {\n'use strict';\n\n" + "\n\n".join(out) + "\n})();\n"
(JS / "app.bundle.js").write_text(bundle, encoding="utf-8")
print(f"Wrote {JS / 'app.bundle.js'} ({len(bundle)} bytes)")
