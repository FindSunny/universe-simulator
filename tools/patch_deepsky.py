# -*- coding: utf-8 -*-
"""给深空条目补充中文导语，并纠正两份「黑洞」图片的表述。"""
import json

PATH = "data/deepsky.json"

NOTES = {
    "orion-nebula": "斯皮策与哈勃联合拍摄的猎户座大星云，距地球约 1,500 光年。新生恒星正在雕刻周围的气体与尘埃。",
    "pillars-of-creation": "哈勃近红外影像。红外光穿透尘埃，把鹰状星云的「创生之柱」拍成半透明剪影，也露出柱内正在形成的恒星。",
    "carina-nebula": "韦布空间望远镜 NIRCam 拍摄的船底座星云「宇宙悬崖」。这里是一处年轻恒星形成区的边缘，紫外线与星风正在侵蚀气体。",
    "crab-nebula": "哈勃用 24 次曝光合成的蟹状星云，是公元 1054 年超新星爆发留下的遗迹，距地球约 6,500 光年。",
    "helix-nebula": "哈勃与基特峰 0.9 米望远镜影像拼接成的螺旋星云，是距离地球最近的 planetary nebula 之一。",
    "andromeda-galaxy": "GALEX 紫外望远镜拍摄的仙女座星系。紫外光突出了其中炽热的年轻恒星与正在形成恒星的区域。",
    "sombrero-galaxy": "哈勃拍摄的草帽星系，位于室女座星系团南缘，暗色尘埃带横切过明亮的核球。",
    "whirlpool-galaxy": "多台 NASA 望远镜数据合成的涡状星系，蓝色与红色分别对应不同波段下的恒星与尘埃结构。",
    "pleiades": "斯皮策红外望远镜拍摄的昴星团。星光照亮周围尘埃，形成层层包裹的「羽毛状」结构。",
    "m87-black-hole": "斯皮策红外影像中的 M87 星系，右侧可见相对论喷流的痕迹。人类首张黑洞阴影照片由事件视界望远镜在 2019 年发布，不在 NASA 图库内；这里展示的是黑洞所在的星系。",
    "sagittarius-a": "斯皮策红外影像中的银河系中心尘埃带，超大质量黑洞人马座 A* 就位于这一区域。它不是黑洞阴影照片。",
    "jupiter-great-red-spot": "朱诺号 2017 年 7 月第 7 次近木点飞掠时拍摄，经公民科学家处理的增强色影像，距云顶约 13,900 公里。",
}
NAMES = {
    "m87-black-hole": ("M87 与喷流", "M87 / Virgo A", "黑洞所在星系"),
    "sagittarius-a": ("银河系中心", "Galactic Center (Sgr A* region)", "黑洞所在区域"),
}

d = json.load(open(PATH, encoding="utf-8"))
for item in d:
    item["introZh"] = NOTES.get(item["id"], "")
    if item["id"] in NAMES:
        zh, en, typ = NAMES[item["id"]]
        item["nameZh"], item["nameEn"], item["type"] = zh, en, typ
        item["noteZh"] = NOTES[item["id"]]

json.dump(d, open(PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("updated", len(d))
