# -*- coding: utf-8 -*-
"""静态自检：文中所引用的本地图片/模型是否都存在，路径是否相对。"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
missing = []
count = 0


def check(p, base=ROOT):
    global count
    p = str(p).replace("\\", "/")
    if os.path.isabs(p) or ":" in p:
        missing.append(("ABSOLUTE", p))
        return
    count += 1
    if not os.path.exists(os.path.join(base, p)):
        missing.append(("MISSING", p))


photos = json.load(open(os.path.join(ROOT, "data/body_photos.json"), encoding="utf-8"))
for arr in photos.values():
    for p in arr:
        check(p["file"])
        if p.get("thumb"):
            check(p["thumb"])

deep = json.load(open(os.path.join(ROOT, "data/deepsky.json"), encoding="utf-8"))
for d in deep:
    check(d["image"])
    if d.get("thumb"):
        check(d["thumb"])

model = json.load(open(os.path.join(ROOT, "data/model67p.json"), encoding="utf-8"))
check(model["file"])
if model.get("glb"):
    check(model["glb"])
if model.get("photo"):
    check(model["photo"])

src = open(os.path.join(ROOT, "js/app.js"), encoding="utf-8").read()
for p in re.findall(r'"(assets/textures/[^"]+)"', src):
    check(p)

data_src = open(os.path.join(ROOT, "js/data.js"), encoding="utf-8").read()
for p in re.findall(r'"(assets/photos/[^"]+)"', data_src):
    check(p)

print(f"checked {count} local assets; problems {len(missing)}")
for kind, p in missing:
    print(" ", kind, p)
