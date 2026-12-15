# -*- coding: utf-8 -*-
"""为卡片/头像生成缩略图，降低滚动时的解码与内存开销。

- 天体照片：最长边 800
- 深空卡片：最长边 720
- 天问二号任务影像：最长边 720
原图保持不变，弹窗里仍然打开原图；JSON 中新增 thumb 字段。
"""
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "photos", "thumbs")


def make(src, dst, max_side, quality=82):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im = Image.open(src).convert("RGB")
    im.thumbnail((max_side, max_side), Image.LANCZOS)
    im.save(dst, "JPEG", quality=quality, optimize=True, progressive=True)
    return im.size


def rel(p):
    return os.path.relpath(p, ROOT).replace("\\", "/")


def main():
    total = 0
    bytes_before = 0
    bytes_after = 0

    # 天体照片
    bp = os.path.join(ROOT, "data", "body_photos.json")
    data = json.load(open(bp, encoding="utf-8"))
    for arr in data.values():
        for p in arr:
            src = os.path.join(ROOT, p["file"])
            name = os.path.basename(p["file"])
            dst = os.path.join(OUT, "bodies", name)
            make(src, dst, 800)
            p["thumb"] = rel(dst)
            bytes_before += os.path.getsize(src)
            bytes_after += os.path.getsize(dst)
            total += 1
    json.dump(data, open(bp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    # 深空
    dp = os.path.join(ROOT, "data", "deepsky.json")
    deep = json.load(open(dp, encoding="utf-8"))
    for d in deep:
        src = os.path.join(ROOT, d["image"])
        name = os.path.basename(d["image"])
        dst = os.path.join(OUT, "deepsky", name)
        make(src, dst, 720)
        d["thumb"] = rel(dst)
        bytes_before += os.path.getsize(src)
        bytes_after += os.path.getsize(dst)
        total += 1
    json.dump(deep, open(dp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    # 任务影像（目录内所有 jpg）
    mdir = os.path.join(ROOT, "assets", "photos", "missions", "tianwen2")
    for name in sorted(os.listdir(mdir)):
        if not name.lower().endswith((".jpg", ".jpeg", ".png")):
            continue
        src = os.path.join(mdir, name)
        dst = os.path.join(OUT, "missions", name)
        make(src, dst, 720)
        bytes_before += os.path.getsize(src)
        bytes_after += os.path.getsize(dst)
        total += 1

    print(f"thumbs: {total} files, {bytes_before/1e6:.1f} MB -> {bytes_after/1e6:.1f} MB")


if __name__ == "__main__":
    main()
