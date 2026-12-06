# -*- coding: utf-8 -*-
"""Download official NASA photos for solar-system bodies into assets/photos/bodies.

Selection is curated: every entry is a real spacecraft/HST photo or an official
mosaic of real data.  Files are the official `~large.jpg` when it fits the
1200-2000 px width window, otherwise the official `~orig.jpg` (downscaled only
when wider than 2000 px, or slightly upscaled when no larger source exists).

Run:  python tools/fetch_body_photos.py
"""
import io
import json
import os
import sys
import time
import urllib.parse
import urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "photos", "bodies")
JSON_PATH = os.path.join(ROOT, "data", "body_photos.json")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"

# body id -> ordered [(nasa_id, target_width or None)]
SELECTION = [
    ("sun", [("PIA26681", None)]),
    ("mercury", [("PIA15160", None)]),
    ("venus", [("PIA23791", 1920), ("PIA00104", None)]),
    ("earth", [("PIA18033", None)]),
    ("moon", [("as11-44-6667", None)]),
    ("mars", [("GSFC_20171208_Archive_e000332", None)]),
    ("jupiter", [("PIA04866", None)]),
    ("saturn", [("PIA06193", None)]),
    ("uranus", [("PIA18182", None)]),
    ("neptune", [("PIA01492", None)]),
    ("pluto", [("PIA19952", None)]),
    ("charon", [("PIA19968", None)]),
    ("io", [("PIA02308", None)]),
    ("europa", [("PIA24895", 1200)]),
    ("ganymede", [("PIA24681", None)]),
    ("callisto", [("PIA01055", None)]),
    ("titan", [("PIA21624", 1920)]),
    ("enceladus", [("PIA11684", None)]),
    ("triton", [("PIA00317", None)]),
    ("phobos", [("PIA10368", None)]),
    ("deimos", [("PIA11826", None)]),
    ("ceres", [("PIA21906", None)]),
    ("comet67p", [("PIA18823", None)]),
]


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def meta_for(nasa_id):
    url = "https://images-api.nasa.gov/search?" + urllib.parse.urlencode({"nasa_id": nasa_id})
    j = json.loads(fetch(url).decode("utf-8"))
    return j["collection"]["items"][0]["data"][0]


def asset_for(nasa_id):
    url = "https://images-api.nasa.gov/asset/" + nasa_id
    j = json.loads(fetch(url).decode("utf-8"))
    hrefs = [it["href"].replace("http://", "https://") for it in j["collection"]["items"]]
    large = next((h for h in hrefs if h.endswith("~large.jpg")), None)
    orig = next((h for h in hrefs if h.endswith("~orig.jpg")), None)
    return large or orig, ("large" if large else "orig")


def fix_mojibake(text):
    """Repair occasional double-encoded UTF-8 in the NASA API (e.g. 'â€“' -> en dash)."""
    if "â€" in text or "Ã" in text:
        try:
            text = text.encode("cp1252").decode("utf-8")
        except (UnicodeEncodeError, UnicodeDecodeError):
            pass
    return text


def clean(text):
    text = fix_mojibake(text or "")
    text = " ".join(text.split())
    return text[:300]


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(JSON_PATH), exist_ok=True)
    result = {}
    rows = []
    for body, items in SELECTION:
        result[body] = []
        for index, (nasa_id, target_w) in enumerate(items, start=1):
            meta = meta_for(nasa_id)
            url, variant = asset_for(nasa_id)
            raw = fetch(url)
            img = Image.open(io.BytesIO(raw))
            img.load()
            src_w, src_h = img.size
            if target_w and (img.width > 2000 or (img.width < 1200 and target_w >= 1200)):
                scale = target_w / img.width
                new_size = (target_w, round(img.height * scale))
                img = img.convert("RGB").resize(new_size, Image.LANCZOS)
                buf = io.BytesIO()
                img.save(buf, "JPEG", quality=92, optimize=True)
                data = buf.getvalue()
            else:
                data = raw
            fname = f"{body}-{index}.jpg"
            dest = os.path.join(OUT_DIR, fname)
            with open(dest, "wb") as f:
                f.write(data)
            check = Image.open(dest)
            check.load()
            w, h = check.size
            assert 1200 <= w <= 2000, (body, w)
            assert min(w, h) >= 600, (body, w, h)
            result[body].append({
                "file": f"assets/photos/bodies/{fname}",
                "width": w,
                "height": h,
                "nasaId": nasa_id,
                "title": fix_mojibake(meta.get("title", "")).strip(),
                "dateCreated": meta.get("date_created", ""),
                "center": meta.get("center", ""),
                "descriptionEn": clean(meta.get("description")),
                "pageUrl": f"https://images.nasa.gov/details/{nasa_id}",
            })
            rows.append((body, fname, w, h, os.path.getsize(dest), nasa_id, variant, src_w, src_h))
            time.sleep(0.2)

    with open(JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)

    print(f"{'id':10s} {'file':18s} {'size':12s} {'bytes':>9s} {'nasaId':38s} variant  source")
    for r in rows:
        print(f"{r[0]:10s} {r[1]:18s} {r[2]:5d}x{r[3]:<5d} {r[4]:9d} {r[5]:38s} {r[6]:7s} {r[7]}x{r[8]}")
    print("missing:", [b for b, items in SELECTION if not result.get(b)])


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
