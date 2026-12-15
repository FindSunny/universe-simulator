# 轨道图谱 · ORBITAL ATLAS

一个运行在浏览器里的太阳系与深空模拟器。天体位置由 NASA 公布的 J2000 平均轨道根数解算，表面纹理与照片来自 NASA / ESA 的公开影像；点开任何一个天体，都能看到它的实测数据、真实照片和原始出处。

![太阳系视图](shots/preview-solar-system.png)

![67P 近日点](shots/preview-67p-perihelion.png)

![深空档案](shots/preview-deepsky.png)

## 打开方式

- Windows：双击 `start.cmd`，浏览器会打开 `http://127.0.0.1:8788/`。
- 其他方式：在本目录运行 `python -m http.server 8788`，再访问同一地址。
- 全部素材已本地化，断网也能看。不要直接双击 `index.html`：浏览器会拦截 ES module 与本地文件请求。

## 能做什么

**太阳系**
- 太阳、8 颗行星、冥王星、谷神星、11 颗主要卫星、67P 彗星。
- 时间可拨到任意日期，速度从 0.01 天/秒到 120 天/秒；空格暂停，一键回到今天。
- 真实轨道根数（半长轴、偏心率、倾角、升交点、近日点、平黄经）+ 开普勒方程解算。
- 土星环按真实内外径绘制；地球有昼夜、云层与大气边缘；月球使用 LROC 彩色底图 + LOLA 高程做起伏。
- 67P 使用 ESA Rosetta / OSIRIS 的 **SHAP7 真实形状模型**（62,471 顶点），彗发与彗尾强度随日心距衰减——在 2015 年近日点附近才明显。
- 小行星带、柯伊伯带、星空背景。

**天体档案**
- 每个天体一页：直径、质量、轨道、自转、重力、任务节点、中文导览。
- 「真实影像」区展示 NASA 图库中的实拍照片；点开可见 NASA ID、拍摄/发布日期、来源中心以及官方详情页链接。
- **光行时**：每页实时显示「此刻距地球多远、光要走多久」——太阳约 8 分 20 秒，木星约 35–50 分钟，海王星要几小时。你看到的是它们过去的样子。
- 「把时钟拨到现场」：一键跳到罗塞塔抵达/菲莱着陆/近日点、阿波罗登月、卡西尼入轨、新视野飞掠、天问二号采样等时刻。

**尺度实验室**
- 从左侧栏底部或太阳档案进入。第一张图把行星按真实直径放在同一比例尺上；第二张图把太阳和行星放在同一比例尺上——地球只有约 5 像素宽。
- 手机端会自动折行；所有尺寸取自 NASA 公布的平均半径。

![尺度实验室](shots/preview-scale-lab.png)

**深空档案**
- 12 个真实天体/环境：猎户座大星云、创生之柱、船底座星云、蟹状星云、螺旋星云、仙女座、草帽、涡状、昴星团、M87 区域、银河系中心、木星大红斑。
- 每张照片都保留 NASA 图库的原始编号、英文说明和官方链接。

**任务：天问二号**
- 2026-12-05 首次采样成功后的完整任务页：时间线（2025 发射 → 2026 交会 → 12-05 采样 → 2027 返回 → 2034 飞往 311P）、采样过程、目标数据、为什么重要。
- 4 张国家航天局 / 新华社官方影像：262 米抵近照、探测器与国旗合影、采样臂触地画面、20 公里外的整颗小行星。
- 目标是地球准卫星 **2016 HO3（Kamoʻoalewa）**，直径约 30–40 米，自转约 28 分钟，是人类采样过的最小天体。

![天问二号任务页](shots/preview-tianwen2.png)

## 操作

| 操作 | 效果 |
| --- | --- |
| 拖拽 / 滚轮 | 旋转、缩放 |
| 点击天体或左侧列表 | 聚焦并打开档案 |
| 空格 | 暂停 / 继续 |
| 底部滑杆 | 时间流速 |
| 真实间距 | 在压缩间距与线性距离之间切换 |
| 回到今天 | 时间回到当前时刻 |

也可以用 URL 参数直接落到某个场景：

- `?focus=comet67p&date=2015-08-13`：2015 年近日点的 67P
- `?focus=saturn`：土星
- `?view=deepsky`：深空档案
- `?view=sources`：资料来源
- `?noboot=1`：跳过开场（做截图时用）

## 性能与流畅度

- 打开「深空」「任务」或任何弹窗时，3D 场景**停止渲染**，GPU 留给页面滚动与图片解码；回到太阳系自动恢复。
- 卡片、头像、图片墙使用 720 / 800 像素缩略图，点开弹窗仍加载原图。
- 去掉了持续重算的背景模糊（backdrop-filter），面板改为纯色深底；滚动容器加 `overscroll-behavior: contain`。
- 时钟与标签只在文字/位置变化时才写 DOM；暂停且相机没有变化时跳过整帧。
- 高分屏像素比上限 1.5；连续 90 帧平均低于约 33 fps 时自动降到 1.0，不会反复升降。

## 还原口径与已知限制

**数据**
- 物理参数与 J2000 平均轨道根数：NASA NSSDC Planetary Fact Sheets（`nssdc.gsfc.nasa.gov/planetary/factsheet/`）。
- 卫星参数：NASA 各卫星页面公布的半径、质量、半长轴、偏心率、倾角与周期。
- 天问二号与 2016 HO3：国家航天局 2026-12-05 发布、新华社图片报道、科普时报、A&A 2026 论文；任务页逐条列出。
- 67P 形状：ESA Rosetta / OSIRIS SHAP7（DLR Berlin，125K 面片简化版），体积 18.56 km³、表面积 51.8 km²，与 ESA 公布值一致。

**位置解算**
- 以 J2000（2000-01-01 12:00 TT）为起点，用平均运动线性外推，解开普勒方程后做升交点/倾角/近日点旋转。
- 不含行星摄动、广义相对论修正与卫星的瞬时相位拟合。几十年尺度上的位置误差在可视范围内，但**不能用于导航或观测预报**。
- 行星自转轴只使用倾角，不含极轴指向的赤经赤纬。

**视觉比例**
- 行星间距经过非线性压缩（`26 × r^0.55`），否则内行星会挤成一个点；切到「真实间距」后为线性距离。
- 天体半径按幂函数放大（`0.9 × (R/R⊕)^0.45`），否则地球不足一个像素。所以尺寸和距离都不是等比的。
- 卫星轨道距离同样经过压缩，相位是近似值。

**67P**
- 几何是真实测量形状；SHAP7 模型没有 UV 与反照率贴图，因此表面用均匀暗灰材质，不冒充真实反照率分布。
- 彗发与彗尾是程序化粒子，强度按日心距衰减，形态不是实测喷流。

**深空影像**
- 全部来自 NASA Image and Video Library 的真实数据，保留 `nasa_id` 与官方详情页。
- 不同照片的波段与后期处理不同（可见光、红外、紫外、多台望远镜合成），不能直接按肉眼颜色理解。
- M87 与银河系中心两张是斯皮策红外影像，不是事件视界望远镜（EHT）的黑洞阴影照片，界面中已注明。

**纹理许可**
- 月球：NASA SVS CGI Moon Kit（公有领域）。
- 地球：three.js 示例贴图（NASA 衍生）。
- 行星：Solar System Scope 贴图包的公开镜像（CC BY 4.0，基于 NASA 影像）；经 `naimurhamim/OpenGL-3D-Solar-System` 仓库获取。
- 卫星：NASA 3D Resources（公有领域）。
- 67P 形状模型：ESA/Rosetta/OSIRIS，CC BY-SA 3.0 IGO。
- 照片：NASA 图库，多数为公有领域；ESA 参与作品按 CC BY-SA 3.0 IGO，逐图在详情中标注来源中心。
- 天问二号任务页影像：国家航天局 / 新华社，版权归原机构，本地仅作展示与溯源。

## 目录

```
index.html            页面骨架
css/style.css         界面样式
js/app.js             场景、轨道解算、交互
js/data.js            中文档案文案与卫星参数
data/bodies.json      NASA 参数（由 tools/build_catalog.py 生成）
data/body_photos.json 天体照片元数据
data/deepsky.json     深空影像元数据
data/model67p.json    67P 形状模型元数据
assets/textures/      天体表面纹理
assets/photos/        真实照片（含 missions/tianwen2 天问二号官方影像）
assets/photos/thumbs/ 卡片与头像用缩略图（原图不变）
assets/models/        67P SHAP7 模型（glb / obj）
tools/                抓取与生成脚本
vendor/               three.js r161 与 loader（本地化）
```

## 重新生成数据

```bash
python tools/fetch_facts.py      # 抓取 NASA Fact Sheet 原始页
python tools/build_catalog.py    # 生成 data/bodies.json
python tools/make_thumbs.py      # 重新生成缩略图并写入 JSON 的 thumb 字段
```

照片与纹理的抓取脚本分别是 `tools/fetch_textures.py`、`tools/fetch_moon_textures.py`、`tools/fetch_body_photos.py`；深空与天体照片由 NASA 图库检索得到，元数据在 `data/*.json` 中可直接查看或替换。`tools/validate_assets.py` 会检查所有被引用的本地文件是否存在。

## 致谢

NASA NSSDC、NASA Image and Video Library、NASA SVS、NASA 3D Resources、ESA Rosetta / OSIRIS 团队、DLR Berlin（SHAP7 形状模型）、Solar System Scope、three.js。
