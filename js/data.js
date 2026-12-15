// 天体档案文案与展示元数据。数值本体来自 data/bodies.json（NASA NSSDC Fact Sheet）。
// 这里只写定性描述与可核查的补充信息，每条都尽量给出 NASA / ESA 出处。

export const GROUPS = [
  { id: "star", label: "恒星" },
  { id: "planet", label: "行星" },
  { id: "dwarf", label: "矮行星" },
  { id: "comet", label: "彗星" },
  { id: "moon", label: "天然卫星" },
];

export const INFO = {
  sun: {
    en: "Sun", type: "G2V 主序星", group: "star", color: "#ffc978",
    tagline: "太阳系的引力中心，占整个系统质量的 99.86%。",
    intro: "一颗约 46 亿岁的恒星。核心每秒把约 6 亿吨氢聚变成氦，能量穿过辐射区与对流区到达表面，再以光和太阳风的形式塑造整个行星系。表面并不平静：黑子、耀斑与日冕物质抛射构成平均约 11 年的活动周期。",
    bullets: [
      "光球温度约 <b>5,772 K</b>，核心约 <b>1,570 万 K</b>；日冕反而高达百万开尔文。",
      "赤道自转一周约 <b>25.4 天</b>，极区更慢，这种较差自转会扭曲磁场。",
      "日冕加热与太阳风加速，仍是帕克太阳探测器正在回答的问题。",
    ],
    missions: [
      ["帕克太阳探测器", "2018 年发射；2024 年 12 月最近距日约 610 万公里"],
      ["太阳动力学天文台 SDO", "2010 年起连续拍摄，提供本模拟器所用的太阳影像"],
      ["Solar Orbiter", "2020 年发射，首次拍摄太阳极区"],
    ],
    links: [
      ["NASA Sun Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html"],
      ["NASA Sun", "https://science.nasa.gov/sun/"],
    ],
  },

  mercury: {
    en: "Mercury", type: "类地行星", group: "planet", color: "#b9b1a6",
    tagline: "离太阳最近、最小的行星，一个太阳日比它的一年还长。",
    intro: "水星几乎没有大气来保温，向阳面可达 430°C，背阳面降到 −180°C。它与太阳形成 3:2 的自转—公转共振：两个水星年里，水星正好自转三圈。MESSENGER 在 2011–2015 年环绕探测，发现极区永久阴影的坑底藏有水冰。",
    bullets: [
      "直径 4,879 公里，只比月球大一点，却有异常大的铁核。",
      "轨道偏心率 0.206，是八大行星中最大的；近日点与远日点相差约 2,400 万公里。",
      "表面布满收缩形成的皱脊，说明这颗行星在冷却中整体缩小。",
    ],
    missions: [
      ["MESSENGER", "2011–2015 年环绕，测绘全表面并发现极区水冰"],
      ["BepiColombo", "欧日联合任务，2018 年发射，计划 2026 年进入水星轨道"],
    ],
    events: [
      ["2011-03-18", "MESSENGER 入轨"],
      ["2015-04-30", "MESSENGER 任务结束"],
    ],
    links: [
      ["NASA Mercury Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html"],
      ["NASA Mercury", "https://science.nasa.gov/mercury/"],
    ],
  },

  venus: {
    en: "Venus", type: "类地行星", group: "planet", color: "#e8c98a",
    tagline: "被硫酸云包裹的温室行星，地表 464°C、气压 92 个大气压。",
    intro: "金星大小与地球接近，却走向了完全不同的结局。厚重的二氧化碳大气造成失控温室效应，地表比水星更热。云层以约 4 天一圈的速度 super-rotate，而固体行星本体自转一周需要 243 个地球日，方向还是反的。",
    bullets: [
      "Magellan 号用雷达穿透云层，测绘了 <b>98%</b> 的地表。",
      "地表遍布火山平原与冕状构造，近十亿年内可能经历过大范围火山重铺。",
      "苏联 Venera 系列曾在表面存活最多约 2 小时，留下唯一的地表照片。",
    ],
    missions: [
      ["Magellan", "1989 年发射，1990–1994 年雷达测绘"],
      ["Akatsuki", "日本气象卫星，2015 年起从轨道观测云层动力学"],
      ["DAVINCI / VERITAS", "NASA 计划中的大气与地质探测任务"],
    ],
    events: [
      ["1990-08-10", "麦哲伦号入轨"],
      ["2015-12-07", "拂晓号入轨"],
    ],
    links: [
      ["NASA Venus Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html"],
      ["NASA Venus", "https://science.nasa.gov/venus/"],
    ],
  },

  earth: {
    en: "Earth", type: "类地行星", group: "planet", color: "#6fb3ff",
    tagline: "目前唯一已知存在生命的天体，71% 的表面被液态水覆盖。",
    intro: "地球的磁场偏转太阳风，大气层留住热量与液态水，板块运动持续改造地表。它也是目前唯一被确认拥有生命的行星。从阿波罗 17 号的「蓝色弹珠」到深空气候观测卫星的整盘影像，人类第一次从外部看清了自己的家。",
    bullets: [
      "自转轴倾斜 23.44°，四季由此而来；月球引力帮助稳定这个倾角。",
      "大气按体积约 78% 氮、21% 氧；臭氧层吸收紫外线。",
      "板块运动、水循环与碳循环共同维持了长期适宜的表面环境。",
    ],
    missions: [
      ["阿波罗计划", "1968–1972 年，24 人飞往月球，12 人登月"],
      ["国际空间站", "1998 年起持续载人，最长连续驻留纪录超过 20 年"],
      ["深空气候观测卫星 DSCOVR", "从 L1 点持续拍摄地球全盘"],
    ],
    events: [
      ["1972-12-07", "阿波罗 17 号拍下「蓝色弹珠」"],
      ["1990-02-14", "旅行者 1 号拍下「暗淡蓝点」"],
      ["1998-11-20", "国际空间站首个舱段发射"],
    ],
    links: [
      ["NASA Earth Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html"],
      ["NASA Earth", "https://science.nasa.gov/earth/"],
    ],
  },

  moon: {
    en: "Moon", type: "天然卫星", group: "moon", color: "#cfcfcf", parent: "earth",
    tagline: "地球唯一的天然卫星，也是人类唯一踏足过的地外天体。",
    intro: "月球被潮汐锁定，永远以同一面朝向地球；背面直到 1959 年才被苏联 Luna 3 拍到。它很可能诞生于约 45 亿年前一次火星大小天体与原始地球的撞击。表面暗色的月海是玄武岩熔岩平原，亮色高地则布满撞击坑。",
    bullets: [
      "平均距地 384,400 公里，正以每年约 3.8 厘米的速度远离地球。",
      "阿波罗 11 号于 1969 年 7 月 20 日着陆静海；此后共有 12 人登月。",
      "嫦娥五号（2020）与嫦娥六号（2024）分别带回正面与背面样品。",
    ],
    missions: [
      ["阿波罗 11 号", "1969-07-20 首次载人登月"],
      ["LRO", "2009 年起环绕，提供本模拟器使用的 LROC 彩色底图"],
      ["嫦娥五号 / 六号", "月球样品采样返回"],
    ],
    events: [
      ["1969-07-20", "阿波罗 11 号登月"],
      ["1972-12-14", "阿波罗 17 号离开月面"],
      ["2020-12-17", "嫦娥五号返回地球"],
    ],
    links: [
      ["NASA Moon Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html"],
      ["NASA Moon", "https://science.nasa.gov/moon/"],
    ],
  },

  mars: {
    en: "Mars", type: "类地行星", group: "planet", color: "#e08a5b",
    tagline: "拥有太阳系最高火山与最长峡谷的红色行星。",
    intro: "火星的稀薄大气（约地球的 0.6%）以二氧化碳为主，全球性沙尘暴可以持续数月。奥林帕斯山高约 21.9 公里，是地球珠峰的两倍多；水手号峡谷绵延约 4,000 公里。轨道器与漫游车找到了古代河流、湖泊与地下冰的证据。",
    bullets: [
      "一天 24 小时 37 分，自转轴倾角 25.19°，也有四季。",
      "毅力号在杰泽罗陨石坑采集岩芯样品，等待未来的取样返回任务。",
      "两颗小卫星火卫一、火卫二可能是被俘获的小行星，也可能是撞击溅射物。",
    ],
    missions: [
      ["毅力号 + 机智号", "2021 年着陆；机智号完成首次地外动力飞行"],
      ["好奇号", "2012 年着陆盖尔陨石坑，发现古代湖泊沉积"],
      ["天问一号 / 祝融号", "2021 年中国首次火星着陆与巡视"],
    ],
    events: [
      ["2021-02-18", "毅力号着陆"],
      ["2021-04-19", "机智号首飞"],
      ["2021-05-15", "祝融号着陆"],
    ],
    links: [
      ["NASA Mars Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html"],
      ["NASA Mars", "https://science.nasa.gov/mars/"],
    ],
  },

  jupiter: {
    en: "Jupiter", type: "气态巨行星", group: "planet", color: "#d9b48a",
    tagline: "质量是其余七颗行星总和的两倍多，拥有 95 颗已确认卫星。",
    intro: "木星没有固体表面，可见的云顶只是氢氦大气的上层。大红斑是一场持续了至少 190 年、比地球还宽的反气旋风暴。伽利略在 1610 年发现的四颗大卫星，至今仍是研究冰下海洋与潮汐加热的天然实验室。",
    bullets: [
      "自转一周仅 9.9 小时，是太阳系转得最快的行星，因此明显扁圆。",
      "强大的磁场是地球的约 2 万倍，辐射带对探测器极为危险。",
      "木卫二冰壳下的海洋含水量可能超过地球全部海洋之和。",
    ],
    missions: [
      ["伽利略号", "1995–2003 年环绕，首次投放木星大气探测器"],
      ["朱诺号", "2016 年起环绕，测量内部结构与极区风暴"],
      ["欧罗巴快船", "2024 年发射，预计 2030 年抵达木星系统"],
      ["JUICE", "ESA 2023 年发射，2031 年抵达，重点探测冰卫星"],
    ],
    events: [
      ["1995-12-07", "伽利略号入轨"],
      ["2016-07-04", "朱诺号入轨"],
    ],
    links: [
      ["NASA Jupiter Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html"],
      ["NASA Jupiter", "https://science.nasa.gov/jupiter/"],
    ],
  },

  saturn: {
    en: "Saturn", type: "气态巨行星", group: "planet", color: "#e6d3a3",
    tagline: "环系横跨约 7 万公里，平均厚度却可能不足百米。",
    intro: "土星环主要由水冰颗粒组成，从微米级尘埃到房屋大小的块体都有。卡西尼号用 13 年时间揭示了环的动态、北极六边形急流，以及土卫二南极喷出的水汽羽流。土卫六是唯一拥有浓密大气的卫星，表面有甲烷湖泊与河流。",
    bullets: [
      "平均密度 687 kg/m³，比水还低，理论上可以浮在水面。",
      "已确认卫星 274 颗，是太阳系卫星最多的行星。",
      "土卫二羽流中含有盐、有机分子与氢气，暗示海底热液活动。",
    ],
    missions: [
      ["卡西尼—惠更斯", "2004–2017 年环绕；惠更斯 2005 年降落土卫六"],
      ["蜻蜓号 Dragonfly", "NASA 计划 2028 年发射，在土卫六表面飞行探测"],
    ],
    events: [
      ["2004-07-01", "卡西尼号入轨"],
      ["2005-01-14", "惠更斯号着陆土卫六"],
      ["2017-09-15", "卡西尼号任务结束"],
    ],
    links: [
      ["NASA Saturn Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html"],
      ["NASA Saturn", "https://science.nasa.gov/saturn/"],
    ],
  },

  uranus: {
    en: "Uranus", type: "冰巨星", group: "planet", color: "#a8e6e0",
    tagline: "自转轴倾斜 98°，几乎躺着绕太阳滚动。",
    intro: "天王星的自转轴几乎躺在轨道平面上，可能源于早期一次巨大撞击。这使它每个极点会连续约 42 年朝向太阳，再进入 42 年的极夜。大气中的甲烷吸收红光，让行星呈现淡青色。至今只有旅行者 2 号在 1986 年近距离飞掠过它。",
    bullets: [
      "1781 年由威廉·赫歇尔发现，是第一颗用望远镜发现的行星。",
      "已知 28 颗卫星，名字多取自莎士比亚与蒲柏的作品。",
      "13 道暗淡的环，直到 1977 年掩星观测才被发现。",
    ],
    missions: [
      ["旅行者 2 号", "1986 年飞掠，唯一一次近距离观测"],
      ["天王星轨道器与探测器", "美国行星科学十年调查列为旗舰级优先任务，尚未立项"],
    ],
    events: [
      ["1986-01-24", "旅行者 2 号飞掠"],
    ],
    links: [
      ["NASA Uranus Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html"],
      ["NASA Uranus", "https://science.nasa.gov/uranus/"],
    ],
  },

  neptune: {
    en: "Neptune", type: "冰巨星", group: "planet", color: "#7fa8ff",
    tagline: "风速可达 2,100 km/h，是太阳系风暴最猛烈的行星。",
    intro: "海王星是唯一先被数学预测、再被望远镜找到的行星：1846 年，勒维耶根据天王星轨道的异常算出了它的位置。它接收的阳光只有地球的千分之一，却拥有太阳系最快的风。旅行者 2 号在 1989 年飞掠，拍到了大暗斑与卷云。",
    bullets: [
      "公转一周约 165 年；自 1846 年发现以来，它才刚刚走完一圈多一点。",
      "已知 16 颗卫星；海卫一轨道逆行，很可能是被俘获的柯伊伯带天体。",
      "内部热量让大气活跃，尽管外部能量输入极低。",
    ],
    missions: [
      ["旅行者 2 号", "1989 年飞掠，唯一一次近距离观测"],
    ],
    events: [
      ["1989-08-25", "旅行者 2 号飞掠"],
    ],
    links: [
      ["NASA Neptune Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html"],
      ["NASA Neptune", "https://science.nasa.gov/neptune/"],
    ],
  },

  pluto: {
    en: "Pluto", type: "矮行星", group: "dwarf", color: "#d8c2a8",
    tagline: "柯伊伯带中最著名的矮行星，冰原与山脉挤在一个比月球还小的世界上。",
    intro: "冥王星与最大的卫星冥卫一互相潮汐锁定，像一对绕共同质心旋转的双星。新视野号 2015 年飞掠时发现了「史普尼克平原」——一片由氮冰构成、仍在缓慢对流的平原，以及高达数公里的水冰山脉。2006 年，国际天文联合会把它重新归类为矮行星。",
    bullets: [
      "公转一周 248 年，轨道偏心率 0.244，近日点比海王星更靠近太阳。",
      "表面温度约 −230°C，稀薄大气随季节升华与凝结。",
      "五颗卫星：冥卫一、冥卫二至冥卫五。",
    ],
    missions: [
      ["新视野号", "2015-07-14 飞掠，人类唯一的冥王星近距离影像"],
    ],
    events: [
      ["2015-07-14", "新视野号飞掠"],
    ],
    links: [
      ["NASA Pluto Fact Sheet", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html"],
      ["NASA Pluto", "https://science.nasa.gov/dwarf-planets/pluto/"],
    ],
  },

  ceres: {
    en: "Ceres", type: "矮行星", group: "dwarf", color: "#a8a29a",
    tagline: "小行星带中最大的天体，也是唯一位于内太阳系的矮行星。",
    intro: "谷神星直径约 940 公里，占小行星带总质量的三分之一。黎明号在 2015–2018 年环绕探测，发现欧卡托撞击坑内的亮斑是碳酸钠盐沉积，说明地下曾存在含盐液体。它的地壳富含水冰，可能保留着太阳系早期的水。",
    bullets: [
      "1801 年由皮亚齐发现，曾被当作第八颗行星。",
      "自转一周 9.07 小时，表面重力只有地球的 3%。",
      "黎明号是首个环绕两颗地外天体（灶神星、谷神星）的探测器。",
    ],
    missions: [
      ["黎明号 Dawn", "2015–2018 年环绕，拍摄全表面并测定重力场"],
    ],
    events: [
      ["2015-03-06", "黎明号入轨"],
    ],
    links: [
      ["NASA Ceres", "https://science.nasa.gov/dwarf-planets/ceres/"],
      ["NASA Dawn", "https://science.nasa.gov/mission/dawn/"],
    ],
  },

  comet67p: {
    en: "67P / Churyumov–Gerasimenko", type: "短周期彗星", group: "comet", color: "#8fd3c7",
    tagline: "罗塞塔号追了十年才追上的双瓣彗星，人类第一次着陆在彗核上。",
    intro: "67P 由两团冰与尘埃并合而成，形状像一只橡皮鸭。它属于木星族短周期彗星，轨道周期约 6.44 年，近日点 1.24 AU。2014 年 8 月，罗塞塔号成为首个环绕彗核的探测器；同年 11 月，菲莱着陆器降落在彗核表面。",
    storyTitle: "罗塞塔任务：十年追逐",
    story: "2004 年 3 月发射后，罗塞塔号四次借力行星（地球三次、火星一次）调整轨道，飞行约 64 亿公里，于 2014 年 8 月 6 日抵达 67P。它测绘了彗核形状、跟踪彗发与喷流随日距的变化，并跟随彗星穿过近日点。2016 年 9 月 30 日，任务以探测器受控撞向彗核结束。菲莱着陆时曾弹跳两次，最终落在阴影区，仍完成了 80% 的预定实验。",
    bullets: [
      "彗核最长 5.07 公里，体积 18.6 km³，平均密度仅 533 kg/m³（ESA SHAP7 形状模型）。",
      "自转周期 12.4 小时；表面反照率约 6%，比沥青还暗。",
      "罗塞塔测得的氘氢比更接近地球海水，支持彗星向早期地球输水的假说。",
    ],
    missions: [
      ["罗塞塔号", "2004 年发射，2014-08-06 抵达，2016-09-30 任务结束"],
      ["菲莱 Philae", "2014-11-12 着陆，首次在彗核表面开展原位测量"],
    ],
    events: [
      ["2014-08-06", "罗塞塔抵达"],
      ["2014-11-12", "菲莱着陆"],
      ["2015-08-13", "过近日点"],
      ["2016-09-30", "任务结束"],
    ],
    links: [
      ["NASA Rosetta", "https://science.nasa.gov/mission/rosetta/"],
      ["ESA Rosetta", "https://www.esa.int/Science_Exploration/Space_Science/Rosetta"],
    ],
  },

  // ---------- 卫星 ----------
  charon: {
    en: "Charon", type: "天然卫星", group: "moon", color: "#c9c4bd", parent: "pluto",
    tagline: "直径约为冥王星一半，两者互相潮汐锁定，像一对双星。",
    intro: "冥卫一是已知卫星中相对母星最大的之一，两者绕共同质心旋转，质心位于冥王星之外。新视野号发现它有一片暗红色的极区，可能是从冥王星大气逃逸的甲烷在极区低温下凝结、再被紫外线改造而成。",
    bullets: [
      "直径 1,212 公里，轨道半长轴仅 19,591 公里。",
      "公转与自转周期同为 6.387 天。",
      "北极的红色斑块被非正式称为「魔多」。",
    ],
    missions: [["新视野号", "2015 年飞掠，获得唯一近距离影像"]],
    links: [["NASA Charon", "https://science.nasa.gov/dwarf-planets/pluto/moons/charon/"]],
  },
  phobos: {
    en: "Phobos", type: "天然卫星", group: "moon", color: "#9a8f84", parent: "mars",
    tagline: "火卫一正缓慢坠向火星，约 5,000 万年后可能解体成环。",
    intro: "火卫一形状不规则，平均直径约 22 公里，表面布满沟槽与撞击坑。它绕火星公转一圈只要 7 小时 39 分，比火星自转还快，因此在火星天空中从西边升起、东边落下。",
    bullets: [
      "轨道高度仅 9,376 公里，是太阳系中离母星最近的卫星。",
      "潮汐力正在降低它的轨道，未来可能撞上火星或碎成环。",
      "苏联 Phobos 2 与欧洲火星快车曾近距离观测。",
    ],
    missions: [["火星快车", "2004 年起多次近距离飞掠"]],
    links: [["NASA Phobos", "https://science.nasa.gov/mars/moons/phobos/"]],
  },
  deimos: {
    en: "Deimos", type: "天然卫星", group: "moon", color: "#8f877d", parent: "mars",
    tagline: "火卫二更小、更远，表面被细尘覆盖，看起来相对平滑。",
    intro: "火卫二平均直径约 12 公里，绕火星一周需 30.3 小时。它的反照率很低，表面覆盖着厚厚的风化层，没有火卫一那样明显的沟槽。",
    bullets: [
      "轨道半长轴 23,463 公里，是火卫一的 2.5 倍。",
      "可能是被俘获的小行星，也可能由撞击溅射物吸积而成。",
      "从火星表面看，它只是一颗缓慢移动的亮点。",
    ],
    missions: [["火星快车", "2004 年起多次观测"]],
    links: [["NASA Deimos", "https://science.nasa.gov/mars/moons/deimos/"]],
  },
  io: {
    en: "Io", type: "天然卫星", group: "moon", color: "#e8d27a", parent: "jupiter",
    tagline: "太阳系火山活动最剧烈的天体，表面被硫磺染成黄橙色。",
    intro: "木卫一被木星与相邻卫星的潮汐反复揉搓，内部持续加热，拥有 400 多座活火山。喷发物可达数百公里高，形成等离子体环，并深刻影响木星磁层。表面几乎没有撞击坑，说明地质年龄极年轻。",
    bullets: [
      "直径 3,643 公里，略大于月球。",
      "潮汐加热来自轨道偏心率造成的周期性形变。",
      "旅行者号与伽利略号都拍到过正在喷发的火山羽流。",
    ],
    missions: [["伽利略号", "1995–2003 年多次近距离飞掠"], ["朱诺号", "2023–2024 年多次飞掠木卫一"]],
    links: [["NASA Io", "https://science.nasa.gov/jupiter/moons/io/"]],
  },
  europa: {
    en: "Europa", type: "天然卫星", group: "moon", color: "#d9d2c4", parent: "jupiter",
    tagline: "冰壳之下可能藏着一片比地球海洋更深的液态水海洋。",
    intro: "木卫二表面是年轻的冰壳，纵横交错的裂纹记录着潮汐应力。冰下海洋与岩石海底的接触，可能提供化学反应所需的能量与营养，是寻找地外生命的重要目标。",
    bullets: [
      "直径 3,122 公里，比月球略小。",
      "冰壳厚度估计 15–25 公里，下方海洋可能深达 60–150 公里。",
      "表面反照率高，是太阳系中最亮的天体之一。",
    ],
    missions: [["伽利略号", "1995–2003 年环绕木星并多次飞掠"], ["欧罗巴快船", "2024 年发射，预计 2030 年抵达"]],
    links: [["NASA Europa", "https://science.nasa.gov/jupiter/moons/europa/"]],
  },
  ganymede: {
    en: "Ganymede", type: "天然卫星", group: "moon", color: "#b9b2a6", parent: "jupiter",
    tagline: "太阳系最大的卫星，也是唯一拥有自身磁场的卫星。",
    intro: "木卫三直径 5,268 公里，比水星还大。它由岩石核心、冰质地幔与可能的盐水海洋组成，表面是古老暗区与年轻亮沟槽地形的拼合。它的磁场在木星极光中留下明显的足迹。",
    bullets: [
      "比水星大，但质量只有水星的一半左右。",
      "轨道半长轴 107 万公里，公转 7.15 天。",
      "ESA 的 JUICE 将在 2031 年后进入环木卫三轨道。",
    ],
    missions: [["伽利略号", "首次发现其磁场"], ["JUICE", "计划 2031 年抵达木星系统"]],
    links: [["NASA Ganymede", "https://science.nasa.gov/jupiter/moons/ganymede/"]],
  },
  callisto: {
    en: "Callisto", type: "天然卫星", group: "moon", color: "#8e857a", parent: "jupiter",
    tagline: "太阳系撞击坑最密集的已知天体之一，表面数十亿年未被改造。",
    intro: "木卫四位于木星强辐射带之外，是未来载人任务可能的中转站。它没有明显的地质活动，古老的表面完整记录了撞击历史。磁场测量暗示冰壳下可能存在咸水层。",
    bullets: [
      "直径 4,821 公里，接近水星大小。",
      "轨道半长轴 188 万公里，公转 16.69 天。",
      "表面几乎找不到火山或构造活动的痕迹。",
    ],
    missions: [["伽利略号", "1996–2001 年多次飞掠"]],
    links: [["NASA Callisto", "https://science.nasa.gov/jupiter/moons/callisto/"]],
  },
  titan: {
    en: "Titan", type: "天然卫星", group: "moon", color: "#d9a85f", parent: "saturn",
    tagline: "唯一拥有浓密大气与地表液体循环的卫星，下的是甲烷雨。",
    intro: "土卫六大气以氮气为主，地表气压约 1.5 个地球大气压。在 −179°C 的表面，甲烷与乙烷可以形成液体，构成湖泊、河流与降雨。惠更斯号 2005 年降落，拍到河谷与湿沙；卡西尼号的雷达揭示了北极的液体湖群。",
    bullets: [
      "直径 5,150 公里，比水星还大。",
      "橙色雾霾来自大气中的有机分子，遮蔽了可见光下的表面。",
      "蜻蜓号计划在 2028 年发射，用旋翼机在表面多点采样。",
    ],
    missions: [["卡西尼—惠更斯", "2005 年惠更斯降落"], ["蜻蜓号", "计划 2028 年发射"]],
    links: [["NASA Titan", "https://science.nasa.gov/saturn/moons/titan/"]],
  },
  enceladus: {
    en: "Enceladus", type: "天然卫星", group: "moon", color: "#e8f0f2", parent: "saturn",
    tagline: "南极喷出含盐水汽羽流，是太阳系中最容易采样到的地下海洋。",
    intro: "土卫二直径仅 504 公里，却拥有活跃的冰火山。卡西尼号穿过羽流，检测到水、盐、二氧化硅颗粒、甲烷与氢气。这些物质指向冰下海洋与岩石海底的热液反应，使它成为天体生物学重点目标。",
    bullets: [
      "反照率接近 1，是太阳系中最白的表面。",
      "南极「虎纹」裂缝温度异常，是羽流的出口。",
      "羽流物质补充了土星 E 环。",
    ],
    missions: [["卡西尼号", "2005–2015 年多次穿越羽流"]],
    links: [["NASA Enceladus", "https://science.nasa.gov/saturn/moons/enceladus/"]],
  },
  triton: {
    en: "Triton", type: "天然卫星", group: "moon", color: "#cfd8d6", parent: "neptune",
    tagline: "轨道逆行的海卫一，很可能是被海王星俘获的柯伊伯带天体。",
    intro: "海卫一直径 2,707 公里，表面温度约 −235°C，是太阳系中最冷的天体之一。旅行者 2 号拍到深色的氮气间歇泉喷向高空，以及「哈密瓜地形」的褶皱表面。它的逆行轨道意味着潮汐正在让它缓慢向内螺旋。",
    bullets: [
      "轨道倾角 157°，与海王星自转方向相反。",
      "表面以氮冰为主，夹杂水冰与甲烷冰。",
      "可能是被俘获的冥王星类天体，后被潮汐圆化轨道。",
    ],
    missions: [["旅行者 2 号", "1989 年飞掠，唯一一次近距离影像"]],
    links: [["NASA Triton", "https://science.nasa.gov/neptune/moons/triton/"]],
  },
};

// 卫星轨道与物理参数（NASA 公布值）。a 单位 km，P 单位天。
export const MOONS = [
  { id: "moon", nameZh: "月球", parent: "earth", aKm: 384400, e: 0.0549, iDeg: 5.145, periodDays: 27.3217, radiusKm: 1737.4, massKg: 7.346e22, rotationHours: 655.72, color: "#cfcfcf" },
  { id: "phobos", nameZh: "火卫一", parent: "mars", aKm: 9376, e: 0.0151, iDeg: 1.08, periodDays: 0.31891, radiusKm: 11.27, massKg: 1.0659e16, rotationHours: 7.653, color: "#9a8f84" },
  { id: "deimos", nameZh: "火卫二", parent: "mars", aKm: 23463, e: 0.00033, iDeg: 1.79, periodDays: 1.2624, radiusKm: 6.2, massKg: 1.4762e15, rotationHours: 30.312, color: "#8f877d" },
  { id: "io", nameZh: "木卫一", parent: "jupiter", aKm: 421700, e: 0.0041, iDeg: 0.036, periodDays: 1.769, radiusKm: 1821.6, massKg: 8.9319e22, rotationHours: 42.459, color: "#e8d27a" },
  { id: "europa", nameZh: "木卫二", parent: "jupiter", aKm: 671034, e: 0.0094, iDeg: 0.466, periodDays: 3.551, radiusKm: 1560.8, massKg: 4.7998e22, rotationHours: 85.228, color: "#d9d2c4" },
  { id: "ganymede", nameZh: "木卫三", parent: "jupiter", aKm: 1070412, e: 0.0013, iDeg: 0.177, periodDays: 7.155, radiusKm: 2634.1, massKg: 1.4819e23, rotationHours: 171.709, color: "#b9b2a6" },
  { id: "callisto", nameZh: "木卫四", parent: "jupiter", aKm: 1882709, e: 0.0074, iDeg: 0.192, periodDays: 16.689, radiusKm: 2410.3, massKg: 1.0759e23, rotationHours: 400.536, color: "#8e857a" },
  { id: "titan", nameZh: "土卫六", parent: "saturn", aKm: 1221870, e: 0.0288, iDeg: 0.34854, periodDays: 15.945, radiusKm: 2574.7, massKg: 1.3452e23, rotationHours: 382.68, color: "#d9a85f" },
  { id: "enceladus", nameZh: "土卫二", parent: "saturn", aKm: 237948, e: 0.0047, iDeg: 0.009, periodDays: 1.370, radiusKm: 252.1, massKg: 1.0802e20, rotationHours: 32.9, color: "#e8f0f2" },
  { id: "triton", nameZh: "海卫一", parent: "neptune", aKm: 354759, e: 0.000016, iDeg: 156.885, periodDays: 5.877, radiusKm: 1353.4, massKg: 2.1389e22, rotationHours: -141.27, color: "#cfd8d6" },
  { id: "charon", nameZh: "冥卫一", parent: "pluto", aKm: 19591, e: 0.0002, iDeg: 0.08, periodDays: 6.387, radiusKm: 606.0, massKg: 1.586e21, rotationHours: 153.29, color: "#c9c4bd" },
];

export const TOP_LEVEL = [
  "sun", "mercury", "venus", "earth", "mars", "ceres", "jupiter", "saturn",
  "uranus", "neptune", "pluto", "comet67p",
];

// 天问二号 / 2016 HO3 任务页。事实与时间线来自国家航天局、新华社与公开论文。
export const MISSION_TW2 = {
  kicker: "TIANWEN-2 · ASTEROID SAMPLE RETURN",
  title: "天问二号",
  subtitle: "追上地球的「小跟班」，从一颗 30–40 米的小行星上取回样品。",
  status: "2026-12-05 11:59 · 首次采样成功",
  hero: {
    file: "assets/photos/missions/tianwen2/asteroid-262m.jpg",
    alt: "天问二号在 262 米处拍摄的 2016 HO3",
    caption: "天问二号监视相机在距表面 262 米处拍摄的 2016 HO3 · 国家航天局",
  },
  lead: [
    "天问二号于 <b>2025 年 5 月 29 日</b>从西昌卫星发射中心发射，飞行约 <b>400 天、10 亿公里</b>，于 2026 年 7 月与近地小行星 <b>2016 HO3（Kamoʻoalewa）</b>交会。它先在不同高度测绘形状、转动与表面特性，再寻找采样窗口。",
    "2026 年 12 月 5 日，探测器在距表面 <b>30 米</b>处悬停，用自主导航匹配这颗小行星 <b>约 28 分钟一圈</b>的自转，垂直下降，于 <b>11:59</b> 触地，用激励采样装置获取样品后复飞。这是人类第一次抵近这颗准卫星，也是国际上有史以来实施采样的最小天体。",
  ],
  stats: [
    ["30–40", "米", "小行星直径（抵近测定）"],
    ["28", "分钟", "自转一周，采样窗口极短"],
    ["262", "米", "2026-11-20 最近拍摄距离"],
    ["30", "米", "采样前的悬停高度"],
  ],
  timeline: [
    ["2025-05-29", "发射", "西昌卫星发射中心，长征三号乙运载火箭。"],
    ["2026-06-06", "首次捕获目标", "在约 3 万公里外第一次拍到 2016 HO3。"],
    ["2026-06-19", "抵达 2,000 公里", "进入近距离测绘阶段，开始修正小行星星历。"],
    ["2026-07-01", "交会", "7 月 2 日在约 20 公里处拍下整颗小行星。"],
    ["2026-11-20", "抵近 262 米", "高分辨率影像显示不规则岩块与粗糙表面。"],
    ["2026-12-05", "首次采样成功", "30 米悬停，11:59 触地，获取样品后复飞。", true],
    ["2027-04", "启程返回", "继续择机采样与科学探测，然后离开小行星。"],
    ["2027 年底", "返回舱着陆", "计划把样品送回地球（计划）。"],
    ["2034", "抵达 311P", "探测器继续飞往主带彗星 311P/PANSTARRS（计划）。"],
  ],
  steps: [
    ["01", "悬停", "在 30 米高度悬停，自主导航匹配小行星的自转速度与姿态。"],
    ["02", "对准", "识别采样区，垂直下降，避免碰到不规则表面。"],
    ["03", "触地", "11:59 接触表面，激励采样装置用刷式结构与高速气体收集表面物质。"],
    ["04", "复飞", "监视相机确认样品进入容器，探测器拉起，等待下一次采样窗口。"],
  ],
  why: [
    "<b>最小的采样天体</b>：引力极弱、28 分钟自转一圈，探测器几乎是在「追着地面」采样。",
    "<b>原始物质</b>：这颗小行星可能保留太阳系形成初期（约 45 亿年前）的物质。",
    "<b>起源之争</b>：光谱与月岩相似，可能是月球撞击溅射的碎片（如 Giordano Bruno 坑），也可能来自主小行星带；样品能给出答案。",
    "<b>一次任务、两类天体</b>：返回舱送回样品后，探测器继续飞往主带彗星 311P，任务周期约十年。",
  ],
  images: [
    {
      file: "assets/photos/missions/tianwen2/asteroid-262m.jpg",
      thumb: "assets/photos/thumbs/missions/asteroid-262m.jpg",
      title: "2016 HO3 抵近影像（262 米）",
      dateCreated: "2026-11-20 10:02:53",
      center: "国家航天局 / CNSA",
      descriptionZh: "监视相机在距表面 262 米处拍摄。画面右上角标注曝光 1.499 ms、帧号 068。",
      pageUrl: "https://www.cnsa.gov.cn/n6758823/n6758838/c10820602/content.html",
      agency: "CNSA",
    },
    {
      file: "assets/photos/missions/tianwen2/spacecraft-flag.jpg",
      thumb: "assets/photos/thumbs/missions/spacecraft-flag.jpg",
      title: "小行星与天问二号探测器合影",
      dateCreated: "2026-12-05",
      center: "国家航天局 / 新华社",
      descriptionZh: "探测器国旗与远处的小行星同框。新华社发（国家航天局供图）。",
      pageUrl: "http://imgs.xinhuanet.com/photo/20261205/d185107c11894294a97021c392f2e3f6/c.html",
      agency: "CNSA",
    },
    {
      file: "assets/photos/missions/tianwen2/sampling-arm.jpg",
      thumb: "assets/photos/thumbs/missions/sampling-arm.jpg",
      title: "采样过程监视相机画面",
      dateCreated: "2026-12-05",
      center: "国家航天局 / CNSA",
      descriptionZh: "采样装置接触小行星表面，扬起表面物质。探测器在 11:59 触地后顺利复飞。",
      pageUrl: "https://www.cnsa.gov.cn/n6758823/n6758838/c10820602/content.html",
      agency: "CNSA",
    },
    {
      file: "assets/photos/missions/tianwen2/approach-20km.jpg",
      thumb: "assets/photos/thumbs/missions/approach-20km.jpg",
      title: "2026-07-02，20 千米外的 2016 HO3",
      dateCreated: "2026-07-02",
      center: "国家航天局 / 科普时报",
      descriptionZh: "抵达初期在约 20 公里处拍摄，画面右下角标尺为 10 米。",
      pageUrl: "https://www.zgkpw.org.cn/news/content_545434.html",
      agency: "CNSA",
    },
  ],
  sources: [
    ["国家航天局：天问二号首次成功开展小行星采样", "2026-12-05", "https://www.cnsa.gov.cn/n6758823/n6758838/c10820602/content.html"],
    ["新华网图片报道：采样过程与合影", "2026-12-05", "http://imgs.xinhuanet.com/photo/20261205/d185107c11894294a97021c392f2e3f6/c.html"],
    ["中国政府网英文稿：Tianwen-2 conducts first sampling", "2026-12-05", "https://english.www.gov.cn/news/202612/05/content_WS6b13e000c6d00ca5f9a0ec50.html"],
    ["科普时报：天问二号抵达地球「小跟班」", "2026-07-10", "https://www.zgkpw.org.cn/news/content_545434.html"],
    ["A&A 2026：Kamoʻoalewa 表面薄风化层预期", "2026", "https://www.aanda.org/articles/aa/pdf/2026/04/aa58588-25.pdf"],
    ["A&A 2026：Kamoʻoalewa 起源于主带还是月球", "2026", "https://www.aanda.org/articles/aa/pdf/2026/02/aa58680-25.pdf"],
    ["月球与行星数据发布系统（改进后的小行星星历）", "—", "https://clpds.bao.ac.cn/"],
  ],
  note: "天问二号于 2026-07-01 交会；此后继续采样与探测，2027 年 4 月启程返回。时间线中标注「计划」的节点尚未发生。",
};
