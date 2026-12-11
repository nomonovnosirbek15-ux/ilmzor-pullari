#!/usr/bin/env python3
"""Darszor: src/ dan dist/worker.js yig'adi (app.html worker ichiga joylanadi)."""
import json, os
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, "src", "worker.src.js"), encoding="utf-8").read()
app = open(os.path.join(here, "src", "app.html"), encoding="utf-8").read()
assert "__APP_HTML__" in src
out = src.replace("__APP_HTML__", json.dumps(app, ensure_ascii=False), 1)
os.makedirs(os.path.join(here, "dist"), exist_ok=True)
open(os.path.join(here, "dist", "worker.js"), "w", encoding="utf-8").write(out)
print("dist/worker.js:", len(out), "bayt")
