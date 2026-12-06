# -*- coding: utf-8 -*-
"""下载天体纹理并校验。所有素材均为 NASA/公开来源，落地到 assets/textures。

每个条目: (本地文件名, 远程 URL, 说明)
"""
import io
import os
import urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "textures")
os.makedirs(OUT, exist_ok=True)
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"

GH = "https://raw.githubusercontent.com"
N3D = GH + "/nasa/NASA-3D-Resources/master/Images%20and%20Textures/"

ITEMS = [
    # 行星表面（Solar System Scope 贴图包，CC BY 4.0，源自 NASA 影像）
    ("mercury.jpg", GH + "/naimurhamim/OpenGL-3D-Solar-System/master/textures/mercury.jpg", "水星"),
    ("venus.jpg", GH + "/naimurhamim/OpenGL-3D-Solar-System/master/textures/venus.jpg", "金星"),
    ("earth_day.jpg", GH + "/mrdoob/three.js/master/examples/textures/planets/earth_day_4096.jpg", "地球昼面"),
    ("earth_night.jpg", GH + "/mrdoob/three.js/master/examples/textures/planets/earth_night_4096.jpg", "地球夜面灯光"),
    ("earth_clouds.png", GH + "/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png", "地球云层"),
    ("earth_normal.jpg", GH + "/mrdoob/three.js/master/examples/textures/planets/earth_normal_2048.jpg", "地球法线"),
    ("moon_color.jpg", "https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_2k.jpg", "月球 LROC 彩色"),
    ("moon_dem.jpg", "https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/ldem_3_8bit.jpg", "月球 LOLA 高程"),
    ("mars.jpg", GH + "/naimurhamim/OpenGL-3D-Solar-System/master/textures/mars.jpg", "火星"),
    ("jupiter.jpg", GH + "/naimurhamim/OpenGL-3D-Solar-System/master/textures/jupiter.jpg", "木星"),
    ("saturn.jpg", GH + "/naimurhamim/OpenGL-3D-Solar-System/master/textures/saturn.jpg", "土星"),
    ("saturn_ring.png", GH + "/naimurhamim/OpenGL-3D-Solar-System/master/textures/saturn_ring.png", "土星环"),
    ("uranus.jpg", GH + "/naimurhamim/OpenGL-3D-Solar-System/master/textures/uranus.jpg", "天王星"),
    ("neptune.jpg", GH + "/naimurhamim/OpenGL-3D-Solar-System/master/textures/neptune.jpg", "海王星"),
    ("sun.jpg", GH + "/naimurhamim/OpenGL-3D-Solar-System/master/textures/sun.jpg", "太阳"),
    ("stars.jpg", GH + "/naimurhamim/OpenGL-3D-Solar-System/master/textures/stars.jpg", "银河背景"),
    # NASA 3D Resources（官方，公有领域）
    ("pluto.jpg", N3D + "Pluto/Pluto.jpg", "冥王星"),
    ("charon.jpg", N3D + "Pluto%20-%20Charon/Charon.jpg", "冥卫一"),
    ("io.jpg", N3D + "Jupiter%20-%20Io%20(A)/Io.jpg", "木卫一"),
    ("europa.jpg", N3D + "Jupiter%20-%20Europa/Europa.jpg", "木卫二"),
    ("ganymede.jpg", N3D + "Jupiter%20-%20Ganymede/Ganymede.jpg", "木卫三"),
    ("callisto.jpg", N3D + "Jupiter%20-%20Callisto/Callisto.jpg", "木卫四"),
    ("titan.jpg", N3D + "Saturn%20-%20Titan/Titan.jpg", "土卫六"),
    ("enceladus.jpg", N3D + "Saturn%20-%20Enceladus/Enceladus.jpg", "土卫二"),
    ("triton.jpg", N3D + "Neptune%20-%20Triton/Triton.jpg", "海卫一"),
    ("phobos.jpg", N3D + "Mars%20-%20Phobos/Phobos.jpg", "火卫一"),
    ("deimos.jpg", N3D + "Mars%20-%20Deimos/Deimos.jpg", "火卫二"),
]


def main():
    rows = []
    for name, url, note in ITEMS:
        dest = os.path.join(OUT, name)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            img = Image.open(io.BytesIO(data))
            mode = "RGBA" if img.mode in ("RGBA", "LA", "P") else "RGB"
            img = img.convert(mode)
            # 统一压成不超过 4096 宽，JPEG 存成高质量；带 alpha 的保持 PNG
            if img.width > 4096:
                h = round(img.height * 4096 / img.width)
                img = img.resize((4096, h), Image.LANCZOS)
            if name.endswith(".png"):
                img.save(dest, "PNG", optimize=True)
            else:
                img.save(dest, "JPEG", quality=90, optimize=True)
            rows.append((name, img.size, os.path.getsize(dest), "OK", note))
        except Exception as e:  # noqa: BLE001
            rows.append((name, None, 0, "FAIL " + str(e)[:80], note))
    print(f"{'file':22s} {'size':12s} {'bytes':>9s}  status  note")
    for r in rows:
        print(f"{r[0]:22s} {str(r[1]):12s} {r[2]:9d}  {r[3]}  {r[4]}")


if __name__ == "__main__":
    main()
