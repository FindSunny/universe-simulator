# -*- coding: utf-8 -*-
"""补下 NASA 3D Resources 的卫星纹理（目录名即文件名）。"""
import io
import os
import urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "textures")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
BASE = "https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/Images%20and%20Textures/"

ITEMS = [
    ("charon.jpg", "Pluto - Charon", "Charon"),
    ("io.jpg", "Jupiter - Io (A)", "Jupiter - Io (A)"),
    ("europa.jpg", "Jupiter - Europa", "Jupiter - Europa"),
    ("ganymede.jpg", "Jupiter - Ganymede", "Jupiter - Ganymede"),
    ("callisto.jpg", "Jupiter - Callisto", "Jupiter - Callisto"),
    ("titan.jpg", "Saturn - Titan", "Saturn - Titan"),
    ("enceladus.jpg", "Saturn - Enceladus", "Saturn - Enceladus"),
    ("triton.jpg", "Neptune - Triton", "Neptune - Triton"),
    ("phobos.jpg", "Mars - Phobos", "Mars - Phobos"),
    ("deimos.jpg", "Mars - Deimos", "Mars - Deimos"),
]

for name, folder, stem in ITEMS:
    url = BASE + urllib.request.quote(folder) + "/" + urllib.request.quote(stem) + ".jpg"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=90) as r:
            data = r.read()
        img = Image.open(io.BytesIO(data)).convert("RGB")
        img.save(os.path.join(OUT, name), "JPEG", quality=90, optimize=True)
        print("OK", name, img.size, os.path.getsize(os.path.join(OUT, name)))
    except Exception as e:  # noqa: BLE001
        print("FAIL", name, url, str(e)[:100])
