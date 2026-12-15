# -*- coding: utf-8 -*-
"""把 NASA Fact Sheet 原始数据整理成前端可用的 data/bodies.json。

只做字段提取与单位换算，不改写数值；所有条目保留 source URL 供界面溯源。
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "facts_raw.json")
OUT = os.path.join(ROOT, "data", "bodies.json")

NAME_ZH = {
    "sun": "太阳",
    "mercury": "水星",
    "venus": "金星",
    "earth": "地球",
    "moon": "月球",
    "mars": "火星",
    "jupiter": "木星",
    "saturn": "土星",
    "uranus": "天王星",
    "neptune": "海王星",
    "pluto": "冥王星",
}


def find(fields, *keys):
    for k in keys:
        if k in fields:
            return fields[k]
    # 宽松匹配
    for k, v in fields.items():
        for want in keys:
            if want.lower() in k.lower():
                return v
    return None


def num(v):
    if v is None:
        return None
    s = str(v).strip().rstrip("*").strip()
    try:
        return float(s)
    except ValueError:
        return None


def pick(d, *keys):
    for k in keys:
        if d.get(k) is not None:
            return d[k]
    return None


def build(key, rec):
    secs = rec["sections"]
    bulk = {}
    orbital = {}
    j2000 = {}
    for title, fields in secs.items():
        t = title.lower()
        if "j2000" in t:
            j2000.update(fields)
        elif "bulk" in t:
            bulk.update(fields)
        elif t.startswith("orbital parameters") or "rotational and orbital" in t:
            orbital.update(fields)

    mass = num(find(bulk, "Mass (1024 kg)"))
    radius = num(find(
        bulk,
        "Volumetric mean radius (km)",
        "Equatorial radius (km)",
        "Equatorial radius (1 bar level) (km)",
        "Volumetric mean radius (1 bar level) (km)",
    ))
    a_km = num(find(orbital, "Semimajor axis (106 km)"))
    a_au = (a_km * 1e6 / 149597870.7) if a_km else None

    orbit = None
    if a_au is not None:
        orbit = {
            "aAu": round(a_au, 6),
            "e": num(find(orbital, "Orbit eccentricity")),
            "iDeg": num(find(orbital, "Orbit inclination (deg)")),
            "periodDays": num(find(orbital, "Sidereal orbit period (days)")),
            "perihelionAu": (num(find(orbital, "Perihelion (106 km)")) or 0) * 1e6 / 149597870.7 or None,
            "aphelionAu": (num(find(orbital, "Aphelion (106 km)")) or 0) * 1e6 / 149597870.7 or None,
        }

    j = None
    if j2000:
        j = {
            "aAu": num(find(j2000, "Semimajor axis (AU)")),
            "e": num(find(j2000, "Orbital eccentricity")),
            "iDeg": num(find(j2000, "Orbital inclination (deg)")),
            "nodeDeg": num(find(j2000, "Longitude of ascending node (deg)")),
            "periDeg": num(find(j2000, "Longitude of perihelion (deg)")),
            "meanLongDeg": num(find(j2000, "Mean Longitude (deg)", "Mean longitude (deg)")),
        }

    physical = {
        "radiusKm": radius,
        "massKg": mass * 1e24 if mass else None,
        "densityKgM3": num(find(bulk, "Mean density (kg/m3)")),
        "gravityMs2": num(find(bulk, "Surface gravity (mean) (m/s2)", "Gravity (mean, 1 bar) (m/s2)", "Surface gravity (eq.) (m/s2)", "Surface Gravity (mean) (m/s2)")),
        "escapeKms": num(find(bulk, "Escape velocity (km/s)")),
        "rotationHours": num(find(orbital, "Sidereal rotation period (hrs)")),
        "obliquityDeg": num(find(orbital, "Obliquity to orbit (deg)", "Obliquity to ecliptic (deg.)")),
        "bondAlbedo": num(find(bulk, "Bond albedo")),
        "geometricAlbedo": num(find(bulk, "Geometric albedo")),
        "blackbodyK": num(find(bulk, "Black-body temperature (K)")),
        "meanTempK": num(find(bulk, "Mean temperature (K)")),
        "satellites": find(bulk, "Number of natural satellites"),
        "rings": find(bulk, "Planetary ring system"),
        "solarIrradiance": num(find(bulk, "Solar irradiance (W/m2)")),
    }

    return {
        "id": key,
        "nameZh": NAME_ZH[key],
        "source": rec["url"],
        "physical": physical,
        "orbit": orbit,
        "j2000": j,
        "raw": {"bulk": bulk, "orbital": orbital, "j2000": j2000},
    }


def main():
    with open(RAW, encoding="utf-8") as f:
        raw = json.load(f)

    out = {}
    for key, rec in raw.items():
        if key == "moon":
            continue
        out[key] = build(key, rec)

    # 月球：fact sheet 是「月球/地球」对照表，单独补齐（数值同页）
    moon = raw["moon"]["sections"]
    mb = moon["Bulk parameters"]
    mo = moon["Orbital parameters (for orbit about the Earth)"]
    out["moon"] = {
        "id": "moon",
        "nameZh": "月球",
        "source": raw["moon"]["url"],
        "physical": {
            "radiusKm": num(mb.get("Volumetric mean radius (km)")),
            "massKg": num(mb.get("Mass (1024 kg)")) * 1e24 if mb.get("Mass (1024 kg)") else None,
            "densityKgM3": num(mb.get("Mean density (kg/m3)")),
            "gravityMs2": num(mb.get("Surface gravity (m/s2)")),
            "escapeKms": num(mb.get("Escape velocity (km/s)")),
            "rotationHours": num(mo.get("Sidereal rotation period (hrs)")),
            "obliquityDeg": num(mo.get("Obliquity to orbit (deg)")),
            "bondAlbedo": num(mb.get("Bond albedo")),
            "geometricAlbedo": num(mb.get("Geometric albedo")),
            "blackbodyK": num(mb.get("Black-body temperature (K)")),
            "satellites": 0,
            "rings": "No",
        },
        "orbit": {
            "aAu": None,
            "aKm": num(mo.get("Semimajor axis (106 km)")) * 1e6,
            "e": num(mo.get("Orbit eccentricity")),
            "iDeg": num(mo.get("Inclination to ecliptic (deg)")),
            "periodDays": num(mo.get("Revolution period (days)")),
            "parent": "earth",
        },
        "j2000": None,
    }

    # 谷神星 / 67P：NASA 页面无数值表，使用 NASA/ESA 公开的测定值，单独标注来源。
    out["ceres"] = {
        "id": "ceres",
        "nameZh": "谷神星",
        "source": "https://science.nasa.gov/dwarf-planets/ceres/facts/",
        "physical": {
            "radiusKm": 469.7, "massKg": 9.3835e20, "densityKgM3": 2162,
            "gravityMs2": 0.28, "escapeKms": 0.51, "rotationHours": 9.074,
            "obliquityDeg": 4.0, "bondAlbedo": 0.09, "geometricAlbedo": 0.09,
            "blackbodyK": None, "satellites": 0, "rings": "No",
        },
        "orbit": {"aAu": 2.7658, "e": 0.0785, "iDeg": 10.594, "periodDays": 1681.6},
        "j2000": {"aAu": 2.7658, "e": 0.0785, "iDeg": 10.594, "nodeDeg": 80.305, "periDeg": 153.902, "meanLongDeg": 249.891},
    }
    out["comet67p"] = {
        "id": "comet67p",
        "nameZh": "67P/丘留莫夫-格拉西缅科",
        "source": "https://science.nasa.gov/mission/rosetta/",
        "physical": {
            "radiusKm": 1.6424, "massKg": 9.982e12, "densityKgM3": 533,
            "gravityMs2": 0.0002, "escapeKms": 0.0009, "rotationHours": 12.4043,
            "obliquityDeg": 52.0, "bondAlbedo": 0.06, "geometricAlbedo": 0.06,
            "blackbodyK": None, "satellites": 0, "rings": "No",
        },
        "orbit": {"aAu": 3.4637, "e": 0.6414, "iDeg": 7.0405, "periodDays": 2353.6},
        # 以 2015-08-13 过近日点反推 J2000 平黄经：L = M + ϖ，M = 207.7°，ϖ = 62.94°
        "j2000": {"aAu": 3.4637, "e": 0.6414, "iDeg": 7.0405, "nodeDeg": 50.147, "periDeg": 62.937, "meanLongDeg": 270.63},
    }

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    for k, v in out.items():
        p, o = v["physical"], v["orbit"] or {}
        print(f"{k:10s} R={p['radiusKm']} km  a={o.get('aAu')} AU  e={o.get('e')}  i={o.get('iDeg')}  P={o.get('periodDays')} d")
    print("saved", OUT)


if __name__ == "__main__":
    main()
