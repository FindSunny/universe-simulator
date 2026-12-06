# -*- coding: utf-8 -*-
"""抓取 NASA NSSDC Planetary Fact Sheet 并解析成 JSON（兼容新旧两种页面版式）。

来源: https://nssdc.gsfc.nasa.gov/planetary/factsheet/
- 新版页面(如 earth)用 <pre> 排参数;
- 旧版页面(如 sun/mercury)用 <table> 排参数, 第二列起为对比列。
脚本保留原始 HTML(tools/facts_raw/)以便溯源, 解析结果写入 data/facts_raw.json。
"""
import html
import json
import os
import re
import time
import urllib.request

BASE = "https://nssdc.gsfc.nasa.gov/planetary/factsheet/"
BODIES = {
    "sun": "sunfact.html",
    "mercury": "mercuryfact.html",
    "venus": "venusfact.html",
    "earth": "earthfact.html",
    "moon": "moonfact.html",
    "mars": "marsfact.html",
    "jupiter": "jupiterfact.html",
    "saturn": "saturnfact.html",
    "uranus": "uranusfact.html",
    "neptune": "neptunefact.html",
    "pluto": "plutofact.html",
}
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "tools", "facts_raw")
os.makedirs(RAW, exist_ok=True)

NUM = r"[-+]?[\d.,]+"


def strip_tags(s):
    s = re.sub(r"<br\s*/?>", " ", s, flags=re.I)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


def strip_tags_lines(s):
    """保留换行的去标签, 供 <pre> 解析使用。"""
    return html.unescape(re.sub(r"<[^>]+>", "", s)).replace("\u00a0", " ")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=45) as r:
        return r.read().decode("utf-8", "replace")


def norm_num(v):
    return v.replace(",", "").strip()


def parse_pre(text):
    out = {}
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        m = re.match(rf"^(.*?)\s{{2,}}({NUM})\s*$", line)
        if m:
            out[re.sub(r"\s+", " ", m.group(1)).strip()] = norm_num(m.group(2))
    return out


def parse_table(block):
    out = {}
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", block, re.S | re.I):
        th = re.search(r"<th[^>]*>(.*?)</th>", row, re.S | re.I)
        tds = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S | re.I)
        if not th or not tds:
            continue
        label = strip_tags(th.group(1))
        val = strip_tags(tds[0]).rstrip("*").strip()
        if re.fullmatch(NUM, val):
            out[re.sub(r"\s+", " ", label).strip()] = norm_num(val)
    return out


def parse_page(doc):
    sections = {}
    parts = re.split(r"<h3[^>]*>(.*?)</h3>", doc, flags=re.S | re.I)
    for i in range(1, len(parts), 2):
        title = strip_tags(parts[i])
        body = parts[i + 1] if i + 1 < len(parts) else ""
        fields = {}
        for pre in re.findall(r"<pre[^>]*>(.*?)</pre>", body, re.S | re.I):
            fields.update(parse_pre(strip_tags_lines(pre)))
        fields.update(parse_table(body))
        if fields:
            sections[title] = fields
    return sections


def main():
    result = {}
    for key, page in BODIES.items():
        url = BASE + page
        try:
            doc = fetch(url)
        except Exception as e:  # noqa: BLE001
            print("FAIL", key, e)
            continue
        with open(os.path.join(RAW, page), "w", encoding="utf-8") as f:
            f.write(doc)
        sections = parse_page(doc)
        result[key] = {"url": url, "sections": sections}
        print("OK", key, {k: len(v) for k, v in sections.items()})
        time.sleep(0.5)

    with open(os.path.join(ROOT, "data", "facts_raw.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    print("saved data/facts_raw.json")


if __name__ == "__main__":
    main()
