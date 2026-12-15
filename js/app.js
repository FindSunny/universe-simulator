import * as THREE from "three";
import { OrbitControls } from "three/addons/OrbitControls.js";
import { OBJLoader } from "three/addons/OBJLoader.js";
import { GLTFLoader } from "three/addons/GLTFLoader.js";
import { INFO, GROUPS, MOONS, TOP_LEVEL, MISSION_TW2 } from "./data.js";

/* ------------------------------------------------------------------ *
 * 常量与状态
 * ------------------------------------------------------------------ */
const J2000 = 2451545.0;
const DEG = Math.PI / 180;
const AU_KM = 149597870.7;
const EARTH_R = 6371;

const SPEEDS = [0.01, 0.1, 0.5, 2, 5, 30, 120];
const SPEED_LABEL = ["0.01 天/秒", "0.1 天/秒", "0.5 天/秒", "2 天/秒", "5 天/秒", "30 天/秒", "120 天/秒"];

const state = {
  jd: jdFromDate(new Date()),
  playing: true,
  speedIdx: 4,
  selected: "earth",
  trueScale: false,
  showOrbits: true,
  showLabels: true,
  showBelts: true,
  view: "solar",
  follow: true,
  ready: false,
};

const bodyById = new Map();
const meshes = [];
const labels = [];
const orbitLines = new Map();
const moonAnchors = new Map();

let renderer, scene, camera, controls, raycaster, pointer;
let solarGroup, starSphere, sunGlow, asteroidBelt, kuiperBelt, cometTail, cometGroup;
let selectedOrbit = null;
let camAnim = null;
let labelLayer, toastTimer;
let needsRender = true;
let modalOpen = false;
let lightTextCache = "";
let perfFrames = 0;
let perfTime = 0;
let scrollPauseUntil = 0;
const clockCache = { date: "", sub: "", utc: "" };

const photos = {};
let deepsky = [];
let model67p = null;

// 调试辅助：把运行时错误写进 DOM，便于无头浏览器验收
window.addEventListener("error", (e) => {
  document.body.dataset.error = `${e.message} @ ${e.filename}:${e.lineno}`;
});
window.addEventListener("unhandledrejection", (e) => {
  document.body.dataset.error = String(e.reason?.stack || e.reason);
});

/* ------------------------------------------------------------------ *
 * 数学
 * ------------------------------------------------------------------ */
function jdFromDate(d) {
  return d.getTime() / 86400000 + 2440587.5;
}
function dateFromJd(jd) {
  return new Date((jd - 2440587.5) * 86400000);
}
function pad(n) { return String(n).padStart(2, "0"); }

// 解开普勒方程（弧度）
function solveKepler(M, e) {
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 8; i++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-10) break;
  }
  return E;
}

// 由 J2000 平均根数求日心黄道坐标（单位 AU），再转成 three.js 的 y-up 坐标
function orbitVector(el, jd) {
  const n = 360 / el.periodDays;
  const L = el.meanLongDeg + n * (jd - J2000);
  const M = (((L - el.periDeg) % 360) + 360) % 360 * DEG;
  const E = solveKepler(M, el.e);
  const xv = el.aAu * (Math.cos(E) - el.e);
  const yv = el.aAu * Math.sqrt(1 - el.e * el.e) * Math.sin(E);

  const w = (el.periDeg - el.nodeDeg) * DEG;
  const O = el.nodeDeg * DEG;
  const i = el.iDeg * DEG;
  const cw = Math.cos(w), sw = Math.sin(w);
  const cO = Math.cos(O), sO = Math.sin(O);
  const ci = Math.cos(i), si = Math.sin(i);

  const xe = (cO * cw - sO * sw * ci) * xv + (-cO * sw - sO * cw * ci) * yv;
  const ye = (sO * cw + cO * sw * ci) * xv + (-sO * sw + cO * cw * ci) * yv;
  const ze = (sw * si) * xv + (cw * si) * yv;

  return new THREE.Vector3(xe, ze, -ye);
}

// 距离压缩：保留方向，只改半径。默认压缩让小行星带与巨行星同屏可见。
function distScalar(au) {
  return state.trueScale ? 40 * au : 26 * Math.pow(au, 0.55);
}
function scalePosition(vec) {
  const len = vec.length();
  if (len < 1e-9) return vec.clone();
  return vec.clone().multiplyScalar(distScalar(len) / len);
}

function visualRadius(km) {
  return Math.max(0.065, 0.9 * Math.pow(km / EARTH_R, 0.45));
}

function fmtInt(n) {
  if (n == null || !isFinite(n)) return "—";
  return Math.round(n).toLocaleString("en-US");
}
function fmtSci(n) {
  if (n == null || !isFinite(n)) return "—";
  const e = Math.floor(Math.log10(Math.abs(n)));
  const m = n / Math.pow(10, e);
  return `${m.toFixed(2)} × 10^${e}`;
}
function fmtPeriod(days) {
  if (days == null) return "—";
  if (days < 1) return `${(days * 24).toFixed(2)} 小时`;
  if (days < 900) return `${days.toFixed(1)} 天`;
  return `${(days / 365.25).toFixed(2)} 年`;
}
function fmtRotation(hours) {
  if (hours == null) return "—";
  const a = Math.abs(hours);
  if (a < 48) return `${a.toFixed(2)} 小时`;
  return `${(a / 24).toFixed(1)} 天`;
}

/* ------------------------------------------------------------------ *
 * 数据加载
 * ------------------------------------------------------------------ */
async function loadJson(url, fallback) {
  try {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } catch (e) {
    console.warn("可选数据未加载：", url, e.message);
    return fallback;
  }
}

async function loadData() {
  const bodies = await loadJson("./data/bodies.json", null);
  if (!bodies) throw new Error("缺少 data/bodies.json，请通过本地服务器打开");

  for (const [id, b] of Object.entries(bodies)) {
    bodyById.set(id, { id, ...b });
  }

  // J2000 根数块本身不含周期，从轨道参数补上
  for (const b of bodyById.values()) {
    if (b.j2000 && b.orbit?.periodDays) b.j2000.periodDays = b.orbit.periodDays;
  }

  // 合并卫星参数
  for (const m of MOONS) {
    const b = bodyById.get(m.id) || { id: m.id, nameZh: m.nameZh, physical: {} };
    b.nameZh = m.nameZh;
    b.parent = m.parent;
    b.physical = {
      ...b.physical,
      radiusKm: m.radiusKm,
      massKg: m.massKg,
      rotationHours: m.rotationHours,
      obliquityDeg: m.obliquityDeg ?? 0,
    };
    b.orbit = { aKm: m.aKm, e: m.e, iDeg: m.iDeg, periodDays: m.periodDays, parent: m.parent };
    b.isMoon = true;
    bodyById.set(m.id, b);
  }

  const bp = await loadJson("./data/body_photos.json", {});
  for (const [k, arr] of Object.entries(bp)) {
    photos[k] = (arr || []).map((p) => ({ ...p, file: assetPath(p.file) }));
  }

  deepsky = (await loadJson("./data/deepsky.json", [])).map((d) => ({ ...d, image: assetPath(d.image) }));
  model67p = await loadJson("./data/model67p.json", null);
}

// 兼容子任务可能写出的反斜杠或绝对路径
function assetPath(p) {
  if (!p) return "";
  const s = String(p).replace(/\\/g, "/");
  const i = s.indexOf("assets/");
  return i >= 0 ? s.slice(i) : s;
}

/* ------------------------------------------------------------------ *
 * 纹理
 * ------------------------------------------------------------------ */
const TEX = {
  sun: "assets/textures/sun.jpg",
  mercury: "assets/textures/mercury.jpg",
  venus: "assets/textures/venus.jpg",
  earth_day: "assets/textures/earth_day.jpg",
  earth_night: "assets/textures/earth_night.jpg",
  earth_clouds: "assets/textures/earth_clouds.png",
  earth_normal: "assets/textures/earth_normal.jpg",
  moon_color: "assets/textures/moon_color.jpg",
  moon_dem: "assets/textures/moon_dem.jpg",
  mars: "assets/textures/mars.jpg",
  jupiter: "assets/textures/jupiter.jpg",
  saturn: "assets/textures/saturn.jpg",
  saturn_ring: "assets/textures/saturn_ring.png",
  uranus: "assets/textures/uranus.jpg",
  neptune: "assets/textures/neptune.jpg",
  pluto: "assets/textures/pluto.jpg",
  charon: "assets/textures/charon.jpg",
  io: "assets/textures/io.jpg",
  europa: "assets/textures/europa.jpg",
  ganymede: "assets/textures/ganymede.jpg",
  callisto: "assets/textures/callisto.jpg",
  titan: "assets/textures/titan.jpg",
  enceladus: "assets/textures/enceladus.jpg",
  triton: "assets/textures/triton.jpg",
  phobos: "assets/textures/phobos.jpg",
  deimos: "assets/textures/deimos.jpg",
  stars: "assets/textures/stars.jpg",
};

const texCache = new Map();

async function loadTextures(onProgress) {
  const entries = Object.entries(TEX);
  let done = 0;
  const loader = new THREE.TextureLoader();
  await Promise.all(entries.map(async ([key, url]) => {
    try {
      const t = await loader.loadAsync(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.wrapS = THREE.RepeatWrapping;
      texCache.set(key, t);
    } catch (e) {
      console.warn("纹理缺失：", url);
    } finally {
      done += 1;
      onProgress(done / entries.length, url);
    }
  }));
}

function tex(key) {
  return texCache.get(key) || null;
}

/* ------------------------------------------------------------------ *
 * 场景
 * ------------------------------------------------------------------ */
function initThree() {
  const canvas = document.getElementById("scene");
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  // 高分屏上限制像素比：1.5 足够清晰，又能明显减轻填充率压力
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03050a);
  scene.fog = null;

  camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.05, 60000);
  camera.position.set(0, 58, 138);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.8;
  controls.enablePan = false;
  controls.minDistance = 0.35;
  controls.maxDistance = 4000;
  controls.addEventListener("change", () => { needsRender = true; });

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();

  const ambient = new THREE.AmbientLight(0x8899bb, 0.18);
  scene.add(ambient);

  const sunLight = new THREE.PointLight(0xfff1d6, 3.4, 0, 0);
  sunLight.position.set(0, 0, 0);
  scene.add(sunLight);

  const rim = new THREE.DirectionalLight(0x2a4a7a, 0.35);
  rim.position.set(-1, 0.4, -1);
  scene.add(rim);

  solarGroup = new THREE.Group();
  scene.add(solarGroup);

  labelLayer = document.createElement("div");
  labelLayer.className = "labels";
  document.getElementById("app").appendChild(labelLayer);

  buildStarfield();
}

function buildStarfield() {
  const t = tex("stars");
  if (t) {
    const geo = new THREE.SphereGeometry(24000, 64, 32);
    const mat = new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false });
    starSphere = new THREE.Mesh(geo, mat);
    starSphere.rotation.y = Math.PI * 0.5;
    scene.add(starSphere);
  }

  // 细小星点，补充背景纹理的分辨率
  const N = 2600;
  const pos = new Float32Array(N * 3);
  const color = new Float32Array(N * 3);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const r = 20000;
    const s = Math.sqrt(1 - u * u);
    pos[i * 3] = r * s * Math.cos(th);
    pos[i * 3 + 1] = r * u;
    pos[i * 3 + 2] = r * s * Math.sin(th);
    const warm = Math.random();
    c.setHSL(warm > 0.8 ? 0.08 : warm > 0.55 ? 0.55 : 0.6, 0.25, 0.55 + Math.random() * 0.4);
    color[i * 3] = c.r; color[i * 3 + 1] = c.g; color[i * 3 + 2] = c.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  const m = new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false });
  scene.add(new THREE.Points(g, m));
}

/* ------------------------------------------------------------------ *
 * 天体构建
 * ------------------------------------------------------------------ */
function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,244,214,1)");
  g.addColorStop(0.18, "rgba(255,216,150,.85)");
  g.addColorStop(0.42, "rgba(255,160,80,.28)");
  g.addColorStop(0.72, "rgba(255,120,50,.06)");
  g.addColorStop(1, "rgba(255,120,50,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildSun() {
  const b = bodyById.get("sun");
  const r = Math.min(visualRadius(b.physical.radiusKm), 4.6);
  const group = new THREE.Group();

  const mat = new THREE.MeshBasicMaterial({ map: tex("sun"), color: 0xfff3d6 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), mat);
  mesh.userData.bodyId = "sun";
  meshes.push(mesh);
  group.add(mesh);

  // 光晕
  const glowTex = makeGlowTexture();
  sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffc178, transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, opacity: 0.72,
  }));
  sunGlow.scale.setScalar(r * 5.4);
  group.add(sunGlow);

  const glow2 = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xff8a3c, transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, opacity: 0.22,
  }));
  glow2.scale.setScalar(r * 12);
  group.add(glow2);

  group.userData.sunMesh = mesh;
  solarGroup.add(group);
  b.anchor = group;
  b.mesh = mesh;
  b.radiusVis = r;
  addLabel(b, group, false);
}

function buildPlanet(b) {
  const r = visualRadius(b.physical.radiusKm);
  const anchor = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.rotation.z = (b.physical.obliquityDeg || 0) * DEG;
  const spin = new THREE.Group();
  tilt.add(spin);
  anchor.add(tilt);

  let mesh;
  if (b.id === "earth") {
    mesh = buildEarth(r);
  } else {
    const map = tex(b.id) || tex("moon_color");
    const params = { map, roughness: 0.96, metalness: 0.0 };
    if (b.id === "moon") {
      params.bumpMap = tex("moon_dem");
      params.bumpScale = 0.035;
    }
    if (b.id === "io") params.emissive = new THREE.Color(0x2a1c05);
    const mat = new THREE.MeshStandardMaterial(params);
    mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), mat);
  }
  mesh.userData.bodyId = b.id;
  meshes.push(mesh);
  spin.add(mesh);

  if (b.id === "saturn") addSaturnRings(tilt, r);
  if (b.id === "uranus") addUranusRings(tilt, r);

  solarGroup.add(anchor);
  b.anchor = anchor;
  b.spin = spin;
  b.mesh = mesh;
  b.radiusVis = r;
  addLabel(b, anchor, b.isMoon);
}

function buildEarth(r) {
  const uniforms = {
    dayMap: { value: tex("earth_day") },
    nightMap: { value: tex("earth_night") },
    sunPos: { value: new THREE.Vector3(0, 0, 0) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vW;
      void main() {
        vUv = uv;
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D dayMap;
      uniform sampler2D nightMap;
      uniform vec3 sunPos;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vW;
      void main() {
        vec3 N = normalize(vN);
        vec3 L = normalize(sunPos - vW);
        float d = dot(N, L);
        float day = smoothstep(-0.08, 0.22, d);
        vec3 dayC = texture2D(dayMap, vUv).rgb;
        vec3 nightC = texture2D(nightMap, vUv).rgb;
        vec3 col = dayC * (0.05 + 1.05 * clamp(d, 0.0, 1.0)) * day;
        col += nightC * 0.9 * (1.0 - day);
        vec3 V = normalize(cameraPosition - vW);
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        col += vec3(0.22, 0.45, 0.95) * rim * 0.32;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 128, 80), mat);

  const cloudTex = tex("earth_clouds");
  if (cloudTex) {
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.012, 96, 64),
      new THREE.MeshStandardMaterial({
        map: cloudTex, transparent: true, opacity: 0.75, depthWrite: false,
        roughness: 1, blending: THREE.NormalBlending,
      })
    );
    clouds.userData.isClouds = true;
    mesh.add(clouds);
    mesh.userData.clouds = clouds;
  }
  return mesh;
}

function addAtmosphere(anchor, r) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { glowColor: { value: new THREE.Color(0x3f7fd8) } },
    vertexShader: `
      varying vec3 vN;
      varying vec3 vW;
      void main() {
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      varying vec3 vN;
      varying vec3 vW;
      void main() {
        vec3 V = normalize(cameraPosition - vW);
        float rim = pow(1.0 - abs(dot(normalize(vN), V)), 4.2);
        gl_FragColor = vec4(glowColor, rim * 0.4);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const atm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.055, 64, 48), mat);
  anchor.add(atm);
}

function addSaturnRings(anchor, r) {
  const inner = r * 1.24, outer = r * 2.36;
  const geo = new THREE.RingGeometry(inner, outer, 180, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const u = (v.length() - inner) / (outer - inner);
    uv.setXY(i, u, 0.5);
  }
  const ringTex = tex("saturn_ring");
  const mat = new THREE.MeshBasicMaterial({
    map: ringTex, side: THREE.DoubleSide, transparent: true,
    opacity: 0.92, depthWrite: false, color: 0xe8dcc0,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.rotation.x = -Math.PI / 2;
  ring.userData.isRing = true;
  anchor.add(ring);
  anchor.userData.rings = ring;
}

function addUranusRings(anchor, r) {
  const geo = new THREE.RingGeometry(r * 1.6, r * 1.75, 96, 1);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x8fb8c8, side: THREE.DoubleSide, transparent: true, opacity: 0.22, depthWrite: false,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.rotation.x = -Math.PI / 2;
  anchor.add(ring);
}

function buildMoons() {
  for (const m of MOONS) {
    const b = bodyById.get(m.id);
    if (!b) continue;
    const parent = bodyById.get(m.parent);
    if (!parent) continue;

    const r = visualRadius(m.radiusKm);
    const anchor = new THREE.Group();
    const spin = new THREE.Group();
    anchor.add(spin);
    const mat = new THREE.MeshStandardMaterial({
      map: tex(m.id) || tex("moon_color"), roughness: 1, metalness: 0,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), mat);
    mesh.userData.bodyId = m.id;
    spin.add(mesh);
    meshes.push(mesh);

    parent.anchor.add(anchor);
    b.anchor = anchor;
    b.spin = spin;
    b.mesh = mesh;
    b.radiusVis = r;
    b.parentVis = parent.radiusVis;
    b.orbitVisBase = parent.radiusVis * (1.55 + 2.5 * Math.sqrt(Math.min(m.aKm / parent.physical.radiusKm, 80) / 80));
    b.phase = Math.random() * Math.PI * 2;
    moonAnchors.set(m.id, anchor);
    addLabel(b, anchor, true);
  }
}

function buildComet() {
  const b = bodyById.get("comet67p");
  const group = new THREE.Group();
  b.radiusVis = 0.55;
  b.focusRadius = 1.2;

  // 双瓣轮廓：用两个椭球拼接，作为无真实形状模型时的后备几何
  const mat = new THREE.MeshStandardMaterial({ color: 0x4f4a43, roughness: 0.98, metalness: 0.02, emissive: 0x080706 });
  const lobe1 = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  lobe1.scale.set(1.35, 1.0, 0.95);
  lobe1.position.set(-0.55, 0.05, 0);
  const lobe2 = new THREE.Mesh(new THREE.SphereGeometry(0.78, 40, 28), mat);
  lobe2.scale.set(0.95, 1.15, 0.9);
  lobe2.position.set(0.95, -0.12, 0.05);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 1.7, 24), mat);
  neck.rotation.z = Math.PI / 2.35;
  neck.position.set(0.15, -0.02, 0);
  const nucleus = new THREE.Group();
  nucleus.add(lobe1, lobe2, neck);
  nucleus.scale.setScalar(0.3);
  b.mesh = lobe1;
  b.mesh.userData.bodyId = "comet67p";

  const spin = new THREE.Group();
  spin.add(nucleus);
  group.add(spin);

  // 彗发
  const glowTex = makeGlowTexture();
  const coma = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x8fded2, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false,
  }));
  coma.scale.setScalar(2.4);
  group.add(coma);

  // 彗尾：面向相机的锥形烟雾面片（程序化纹理），方向始终背离太阳
  cometTail = new THREE.Group();
  const tailGeo = new THREE.PlaneGeometry(1.8, 4.8, 1, 1);
  tailGeo.translate(0, 2.4, 0);
  const tailMat = new THREE.MeshBasicMaterial({
    map: makeTailTexture(),
    color: 0xbfe8ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  cometTail.add(new THREE.Mesh(tailGeo, tailMat));
  group.add(cometTail);

  solarGroup.add(group);
  cometGroup = group;
  b.anchor = group;
  b.spin = spin;
  b.coma = coma;
  addLabel(b, group, false);
}

/* ------------------------------------------------------------------ *
 * 轨道线
 * ------------------------------------------------------------------ */
function buildOrbitLines() {
  for (const [id, b] of bodyById) {
    if (b.isMoon || id === "sun" || !b.j2000 || !b.j2000.aAu) continue;
    const pts = [];
    const N = 420;
    for (let k = 0; k <= N; k++) {
      const jd = J2000 + (k / N) * b.j2000.periodDays;
      pts.push(scalePosition(orbitVector(b.j2000, jd)));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const col = new THREE.Color(INFO[id]?.color || "#8fb8d8");
    const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.26, depthWrite: false });
    const line = new THREE.Line(geo, mat);
    line.userData.bodyId = id;
    solarGroup.add(line);
    orbitLines.set(id, line);
  }
}

function rebuildOrbitLines() {
  for (const [id, line] of orbitLines) {
    const b = bodyById.get(id);
    if (!b || !b.j2000) continue;
    const pts = [];
    const N = 420;
    for (let k = 0; k <= N; k++) {
      const jd = J2000 + (k / N) * b.j2000.periodDays;
      pts.push(scalePosition(orbitVector(b.j2000, jd)));
    }
    line.geometry.dispose();
    line.geometry = new THREE.BufferGeometry().setFromPoints(pts);
  }
}

function updateOrbitHighlight() {
  for (const [id, line] of orbitLines) {
    const active = id === state.selected;
    line.material.opacity = active ? 0.75 : 0.24;
    line.material.color.set(active ? (INFO[id]?.color || "#7fd4ff") : new THREE.Color(INFO[id]?.color || "#8fb8d8").multiplyScalar(0.85));
  }
}

/* ------------------------------------------------------------------ *
 * 小行星带 / 柯伊伯带
 * ------------------------------------------------------------------ */
let dotTexture = null;
function makeDotTexture() {
  if (dotTexture) return dotTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,.75)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  dotTexture = new THREE.CanvasTexture(c);
  return dotTexture;
}

let tailTexture = null;
function makeTailTexture() {
  if (tailTexture) return tailTexture;
  const w = 128, h = 512;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1); // 0 = 彗核端
    const width = 0.05 + 0.48 * Math.pow(v, 0.7);
    for (let x = 0; x < w; x++) {
      const u = (x / (w - 1) - 0.5) * 2;
      const a = Math.exp(-Math.pow(u / width, 2) * 2.4) * Math.pow(1 - v, 1.6);
      const i = (y * w + x) * 4;
      img.data[i] = 190;
      img.data[i + 1] = 235;
      img.data[i + 2] = 225;
      img.data[i + 3] = Math.round(255 * Math.min(1, a) * 0.9);
    }
  }
  ctx.putImageData(img, 0, 0);
  tailTexture = new THREE.CanvasTexture(c);
  tailTexture.colorSpace = THREE.SRGBColorSpace;
  tailTexture.flipY = false;
  return tailTexture;
}

function buildBelts() {
  const group = new THREE.Group();

  // 小行星带用固定像素大小的尘埃点表示：远景清楚，近景不会出现巨大的近景岩块
  const NP = 7000;
  const pos = new Float32Array(NP * 3);
  const col = new Float32Array(NP * 3);
  const c = new THREE.Color();
  for (let i = 0; i < NP; i++) {
    const a = 2.05 + Math.random() * 1.35;
    const th = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 0.2 * a;
    const p = scalePosition(new THREE.Vector3(Math.cos(th) * a, y, Math.sin(th) * a));
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    c.setHSL(0.09, 0.2, 0.5 + Math.random() * 0.35);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const g1 = new THREE.BufferGeometry();
  g1.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g1.setAttribute("color", new THREE.BufferAttribute(col, 3));
  group.add(new THREE.Points(g1, new THREE.PointsMaterial({
    size: 1.7, sizeAttenuation: false, vertexColors: true, map: makeDotTexture(),
    transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending,
  })));

  asteroidBelt = group;
  solarGroup.add(asteroidBelt);

  const N2 = 3200;
  const pos2 = new Float32Array(N2 * 3);
  const col2 = new Float32Array(N2 * 3);
  for (let i = 0; i < N2; i++) {
    const a = 30 + Math.random() * 20;
    const th = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 0.16 * a;
    const p = scalePosition(new THREE.Vector3(Math.cos(th) * a, y, Math.sin(th) * a));
    pos2[i * 3] = p.x; pos2[i * 3 + 1] = p.y; pos2[i * 3 + 2] = p.z;
    c.setHSL(0.56 + Math.random() * 0.06, 0.2, 0.45 + Math.random() * 0.3);
    col2[i * 3] = c.r; col2[i * 3 + 1] = c.g; col2[i * 3 + 2] = c.b;
  }
  const g2 = new THREE.BufferGeometry();
  g2.setAttribute("position", new THREE.BufferAttribute(pos2, 3));
  g2.setAttribute("color", new THREE.BufferAttribute(col2, 3));
  kuiperBelt = new THREE.Points(g2, new THREE.PointsMaterial({
    size: 1.6, sizeAttenuation: false, vertexColors: true, map: makeDotTexture(),
    transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  kuiperBelt.userData.isBelt = true;
  solarGroup.add(kuiperBelt);
}

/* ------------------------------------------------------------------ *
 * 标签
 * ------------------------------------------------------------------ */
function addLabel(b, anchor, minor) {
  const el = document.createElement("div");
  el.className = "label" + (minor ? " is-minor" : "");
  el.textContent = b.nameZh;
  el.dataset.body = b.id;
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    selectBody(b.id);
  });
  labelLayer.appendChild(el);
  labels.push({ el, anchor, b, minor });
}

function updateLabels() {
  const v = new THREE.Vector3();
  const camPos = camera.position;
  for (const L of labels) {
    if (!state.showLabels) {
      if (L._shown !== false) { L.el.style.display = "none"; L._shown = false; }
      continue;
    }
    L.anchor.getWorldPosition(v);
    const dist = v.distanceTo(camPos);
    const p = v.clone().project(camera);
    const onScreen = p.z < 1 && p.z > -1 && Math.abs(p.x) < 1.15 && Math.abs(p.y) < 1.15;
    let show = onScreen;
    if (L.minor) {
      const parent = bodyById.get(L.b.parent);
      show = show && parent && parent.anchor.position.distanceTo(camPos) < 42 && dist < 260;
      show = show && !state.trueScale;
    } else if (L.b.id === "comet67p") {
      show = show && (state.selected === "comet67p" || dist < 220);
    }
    if (!show) {
      if (L._shown !== false) { L.el.style.display = "none"; L._shown = false; }
      continue;
    }
    if (L._shown !== true) { L.el.style.display = "block"; L._shown = true; }
    const px = (p.x * 0.5 + 0.5) * window.innerWidth;
    const py = (-p.y * 0.5 + 0.5) * window.innerHeight;
    const radPx = ((L.b.radiusVis || 0.1) / Math.max(dist, 0.001)) * (window.innerHeight / (2 * Math.tan(camera.fov * DEG / 2)));
    const lift = Math.min(radPx * 0.92 + 12, 360);
    const tf = `translate(-50%,-100%) translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translateY(-${lift.toFixed(1)}px)`;
    if (tf !== L._tf) { L.el.style.transform = tf; L._tf = tf; }
    const active = L.b.id === state.selected;
    if (active !== L._active) { L.el.classList.toggle("is-active", active); L._active = active; }
  }
}

/* ------------------------------------------------------------------ *
 * 位置更新
 * ------------------------------------------------------------------ */
function updateSystem() {
  const jd = state.jd;

  for (const [id, b] of bodyById) {
    if (id === "sun") continue;
    if (b.isMoon) {
      const parent = bodyById.get(b.parent);
      if (!parent) continue;
      const o = b.orbit;
      const ang = ((jd - J2000) / o.periodDays) * Math.PI * 2 + b.phase;
      const r = o.aKm * (1 - o.e * o.e) / (1 + o.e * Math.cos(ang));
      const k = r / o.aKm;
      const rr = b.orbitVisBase * k;
      const inc = (o.iDeg || 0) * DEG;
      const x = Math.cos(ang) * rr;
      const z = Math.sin(ang) * rr * Math.cos(inc);
      const y = Math.sin(ang) * rr * Math.sin(inc);
      b.anchor.position.set(x, y, z);
    } else if (b.j2000) {
      b.anchor.position.copy(scalePosition(orbitVector(b.j2000, jd)));
    }

    if (b.spin && b.physical.rotationHours) {
      const rot = (2 * Math.PI * (jd - J2000) * 24) / b.physical.rotationHours;
      b.spin.rotation.y = rot;
    }
  }

  // 地球云层
  const earth = bodyById.get("earth");
  if (earth?.mesh?.userData.clouds) {
    earth.mesh.userData.clouds.rotation.y = (2 * Math.PI * (jd - J2000) * 24) / 168;
  }

  updateCometTail();
}

function updateCometTail() {
  const b = bodyById.get("comet67p");
  if (!b || !cometGroup) return;
  // 彗星活动随日心距迅速衰减：近日点附近才有明显彗发与彗尾
  const rAu = orbitVector(b.j2000, state.jd).length();
  const activity = THREE.MathUtils.clamp(Math.pow(2.6 / Math.max(rAu, 1), 6), 0, 1);
  const t = (state.jd - J2000) / 365.25;

  cometTail.visible = activity > 0.22;
  const cometPos = new THREE.Vector3();
  cometGroup.getWorldPosition(cometPos);
  const dir = cometPos.clone().normalize();
  const camDir = camera.position.clone().sub(cometPos).normalize();
  const xAxis = new THREE.Vector3().crossVectors(dir, camDir);
  if (xAxis.lengthSq() < 1e-6) xAxis.set(1, 0, 0);
  xAxis.normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, dir).normalize();
  cometTail.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, dir, zAxis));
  const tailMesh = cometTail.children[0];
  if (tailMesh) tailMesh.material.opacity = Math.min(1, 0.95 * activity) * (0.85 + 0.15 * Math.sin(t * 0.7));
  if (b.coma) {
    b.coma.material.opacity = 0.28 * activity;
    b.coma.scale.setScalar(3.0 + 0.3 * Math.sin(t * 3));
  }
}

/* ------------------------------------------------------------------ *
 * 相机
 * ------------------------------------------------------------------ */
function bodyWorld(id) {
  const b = bodyById.get(id);
  if (!b) return new THREE.Vector3();
  const v = new THREE.Vector3();
  b.anchor.getWorldPosition(v);
  return v;
}

function focusBody(id, instant = false) {
  const b = bodyById.get(id);
  if (!b) return;
  const target = bodyWorld(id);
  const r = b.focusRadius || b.radiusVis || 0.5;
  const dist = Math.max(r * 5.0, 1.0);

  let dir;
  if (id === "sun") {
    dir = camera.position.clone().sub(target).normalize();
  } else {
    // 让太阳偏离视线约 55°，这样能看到明暗界线而不是一张全亮的圆盘
    const sunDir = target.clone().negate().normalize();
    dir = sunDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.95);
    dir.y += 0.3;
    dir.normalize();
  }
  if (!isFinite(dir.x) || dir.length() < 0.1) dir.set(0.4, 0.35, 1).normalize();

  const toPos = target.clone().add(dir.multiplyScalar(dist));
  if (instant) {
    controls.target.copy(target);
    camera.position.copy(toPos);
    controls.update();
    needsRender = true;
    return;
  }
  needsRender = true;
  camAnim = {
    t: 0, dur: 0.95,
    fromPos: camera.position.clone(), toPos,
    fromTarget: controls.target.clone(), toTarget: target.clone(),
  };
}

function updateCamera(dt) {
  if (camAnim) {
    camAnim.t += dt;
    const k = Math.min(1, camAnim.t / camAnim.dur);
    const e = 1 - Math.pow(1 - k, 3);
    camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e);
    controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, e);
    if (k >= 1) camAnim = null;
    controls.update();
    return true;
  }
  if (state.follow && state.selected) {
    const t = bodyWorld(state.selected);
    const delta = t.clone().sub(controls.target);
    let moved = false;
    if (delta.lengthSq() > 1e-10) {
      controls.target.add(delta);
      camera.position.add(delta);
      moved = true;
    }
    const changed = controls.update();
    return moved || changed;
  }
  // OrbitControls.update() 在相机确实发生变化时返回 true（阻尼、滚轮、拖拽）
  return controls.update();
}

/* ------------------------------------------------------------------ *
 * UI：天体列表
 * ------------------------------------------------------------------ */
function buildBrowser() {
  const list = document.getElementById("browserList");
  list.innerHTML = "";
  let count = 0;

  const order = (gid) => {
    if (gid === "moon") {
      const map = { moon: 0, phobos: 1, deimos: 2, io: 3, europa: 4, ganymede: 5, callisto: 6, titan: 7, enceladus: 8, triton: 9, charon: 10 };
      return (a, b) => map[a] - map[b];
    }
    return null;
  };

  for (const g of GROUPS) {
    const ids = [...bodyById.keys()].filter((id) => INFO[id]?.group === g.id);
    if (!ids.length) continue;
    ids.sort((a, b) => {
      if (g.id === "planet") return (bodyById.get(a).orbit?.aAu || 0) - (bodyById.get(b).orbit?.aAu || 0);
      if (g.id === "moon") {
        const pa = TOP_LEVEL.indexOf(bodyById.get(a).parent);
        const pb = TOP_LEVEL.indexOf(bodyById.get(b).parent);
        if (pa !== pb) return pa - pb;
        return (bodyById.get(a).orbit?.aKm || 0) - (bodyById.get(b).orbit?.aKm || 0);
      }
      if (g.id === "dwarf") return (bodyById.get(a).orbit?.aAu || 0) - (bodyById.get(b).orbit?.aAu || 0);
      return 0;
    });

    const head = document.createElement("div");
    head.className = "browser-group";
    head.textContent = g.label;
    list.appendChild(head);

    for (const id of ids) {
      const b = bodyById.get(id);
      const row = document.createElement("button");
      row.className = "body-row" + (id === state.selected ? " is-active" : "");
      row.dataset.id = id;
      row.style.setProperty("--c", INFO[id]?.color || "#9fb2c8");
      row.innerHTML = `<span class="body-swatch"></span><span class="body-name">${b.nameZh}</span><span class="body-en">${INFO[id]?.en || ""}</span>`;
      row.addEventListener("click", () => selectBody(id));
      list.appendChild(row);
      count += 1;
    }
  }
  document.getElementById("browserCount").textContent = `${count} 个天体 · J2000`;
}

/* ------------------------------------------------------------------ *
 * UI：档案
 * ------------------------------------------------------------------ */
function statCells(b) {
  const p = b.physical || {};
  const o = b.orbit || {};
  const cells = [];
  const dia = p.radiusKm ? p.radiusKm * 2 : null;
  cells.push(["直径", dia ? `${dia < 10 ? dia.toFixed(1) : fmtInt(dia)} <small>km</small>` : "—"]);
  cells.push(["质量", p.massKg ? `${fmtSci(p.massKg).replace("× 10^", "×10<sup>")}</sup> <small>kg</small>` : "—"]);
  if (b.isMoon) {
    cells.push(["轨道半长轴", o.aKm ? `${fmtInt(o.aKm)} <small>km</small>` : "—"]);
  } else if (o.aAu) {
    cells.push(["轨道半长轴", `${o.aAu.toFixed(3)} <small>AU</small>`]);
  } else if (p.obliquityDeg != null) {
    cells.push(["自转轴倾角", `${p.obliquityDeg} <small>°</small>`]);
  } else {
    cells.push(["系统质量", "1.989 ×10<sup>30</sup> <small>kg</small>"]);
  }
  cells.push(["公转周期", fmtPeriod(o.periodDays)]);
  cells.push(["自转周期", fmtRotation(p.rotationHours)]);
  cells.push(["表面重力", p.gravityMs2 ? `${p.gravityMs2} <small>m/s²</small>` : "—"]);
  return cells.map(([k, v]) => `<div class="stat"><div class="stat-label">${k}</div><div class="stat-value">${v}</div></div>`).join("");
}

function photoGrid(id) {
  const arr = photos[id] || [];
  if (!arr.length) return "";
  return `<div class="section"><div class="section-title">真实影像</div><div class="photos">${
    arr.map((p) => `<button class="photo-card" data-photo='${encodeURIComponent(JSON.stringify(p))}'><img src="${p.thumb || p.file}" alt="${p.title || ""}" loading="lazy" decoding="async" /><span>${p.title || "NASA"}</span></button>`).join("")
  }</div></div>`;
}

function renderDossier() {
  const id = state.selected;
  const b = bodyById.get(id);
  const info = INFO[id];
  if (!b || !info) return;
  const el = document.getElementById("dossierScroll");
  const hero = (photos[id] || [])[0];
  const missions = (info.missions || []).map(([n, d]) => `<li><b>${n}</b> — ${d}</li>`).join("");
  const bullets = (info.bullets || []).map((t) => `<li>${t}</li>`).join("");
  const links = (info.links || []).map(([t, u]) => `<a class="link-row" href="${u}" target="_blank" rel="noopener"><span class="lf">NASA</span>${t}<span class="lx">↗</span></a>`).join("");
  const events = (info.events || []).map(([date, label]) => `<button class="chip chip-btn" data-date="${date}">${date.slice(0, 4)} · ${label}</button>`).join("");

  el.innerHTML = `
    <div class="dossier-hero">
      ${hero ? `<img src="${hero.thumb || hero.file}" alt="${info.en}" decoding="async" />` : `<div class="dossier-hero-empty">◐</div>`}
    </div>
    <div class="dossier-head">
      <div class="dossier-kicker">${info.type}${b.parent ? ` · 环绕 ${bodyById.get(b.parent)?.nameZh}` : ""}</div>
      <h1 class="dossier-name">${b.nameZh}</h1>
      <div class="dossier-en">${info.en}</div>
      <p class="dossier-tagline">${info.tagline}</p>
      <div class="lightbox" id="lightInfo" title="按此刻日地距离与光速计算；三维场景本身不做光行时延迟"><span class="light-dot"></span><span id="lightText"></span></div>
    </div>
    <div class="stat-grid">${statCells(b)}</div>
    ${id === "sun" ? `<div class="scale-cta-wrap"><button class="scale-cta" id="openScaleLab">打开「尺度实验室」——太阳到底有多大？</button></div>` : ""}
    <div class="section">
      <div class="section-title">概览</div>
      <p class="prose">${info.intro}</p>
    </div>
    ${bullets ? `<div class="section"><div class="section-title">要点</div><ul class="bullets">${bullets}</ul></div>` : ""}
    ${info.story ? `<div class="section"><div class="section-title">${info.storyTitle || "任务"}</div><p class="prose">${info.story}</p></div>` : ""}
    ${events ? `<div class="section"><div class="section-title">把时钟拨到现场</div><div class="chips">${events}</div></div>` : ""}
    ${photoGrid(id)}
    ${missions ? `<div class="section"><div class="section-title">探测任务</div><ul class="bullets">${missions}</ul></div>` : ""}
    <div class="section"><div class="section-title">原始资料</div><div class="link-list">${links}</div></div>
    <div class="dossier-note">数值出自 NASA NSSDC Planetary Fact Sheet（${b.source ? `<a href="${b.source}" target="_blank" rel="noopener" style="color:var(--cyan)">原页</a>` : "—"}）。影像版权与拍摄信息见照片详情。</div>
  `;

  el.querySelectorAll(".photo-card").forEach((card) => {
    card.addEventListener("click", () => {
      const p = JSON.parse(decodeURIComponent(card.dataset.photo));
      openPhotoModal(p);
    });
  });

  el.querySelectorAll(".chip-btn").forEach((chip) => {
    chip.addEventListener("click", () => {
      const d = new Date(`${chip.dataset.date}T12:00:00Z`);
      state.jd = jdFromDate(d);
      toast(`时钟已拨到 ${chip.dataset.date}`);
      updateSystem();
      focusBody(state.selected, true);
      needsRender = true;
    });
  });

  const scaleBtn = el.querySelector("#openScaleLab");
  if (scaleBtn) scaleBtn.addEventListener("click", openScaleLab);
  el.scrollTop = 0;
  lightTextCache = "";
  updateLightInfo();
}

/* ------------------------------------------------------------------ *
 * UI：照片弹窗
 * ------------------------------------------------------------------ */
function openPhotoModal(p, opts = {}) {
  const modal = document.getElementById("modal");
  const body = document.getElementById("modalBody");
  modalOpen = true;
  const isCnsa = p.agency === "CNSA" || /国家航天局/.test(p.center || "");
  const meta = [
    [isCnsa ? "影像来源" : "NASA ID", p.nasaId || (isCnsa ? "国家航天局" : "—")],
    ["拍摄 / 发布", p.dateCreated || "—"],
    ["来源中心", p.center || "NASA"],
  ];
  body.innerHTML = `
    <div class="photo-view"><img src="${p.file}" alt="${p.title || ""}" /></div>
    <div class="photo-meta">
      <h2>${opts.nameZh || p.nameZh || p.title || "原始影像"}</h2>
      <div class="en">${p.title || ""}${p.nameEn ? " · " + p.nameEn : ""}</div>
      <div class="meta-grid">
        ${meta.map(([k, v]) => `<div class="meta-cell"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("")}
      </div>
      ${opts.intro ? `<p class="photo-desc">${opts.intro}</p>` : ""}
      ${p.descriptionZh ? `<p class="photo-desc">${p.descriptionZh}</p>` : ""}
      ${p.descriptionEn ? `<p class="photo-desc">${p.descriptionEn}</p>` : ""}
      <div class="modal-actions">
        ${p.pageUrl ? `<a class="btn-primary" href="${p.pageUrl}" target="_blank" rel="noopener">${isCnsa ? "查看官方发布页" : "在 NASA 图库中查看原页"} ↗</a>` : ""}
        <a class="btn-ghost" href="${p.file}" target="_blank" rel="noopener">打开本地原图 ↗</a>
      </div>
      <p class="tiny" style="margin-top:14px">${
        isCnsa
          ? "影像由国家航天局 / 新华社发布，版权归原机构；此处仅用于本地展示与溯源。"
          : "影像由 NASA 发布；部分为 ESA/加工业者联合制作，具体署名见上方来源中心与原始页面。"
      }</p>
    </div>
  `;
  modal.classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modal").classList.add("hidden");
  modalOpen = false;
  needsRender = true;
}

/* ------------------------------------------------------------------ *
 * UI：深空
 * ------------------------------------------------------------------ */
function renderDeepsky() {
  const grid = document.getElementById("deepskyGrid");
  const meta = document.getElementById("deepskyMeta");
  if (!deepsky.length) {
    grid.innerHTML = `<div class="tiny">深空影像数据尚未生成。运行 tools/fetch_deepsky.py 后刷新。</div>`;
    return;
  }
  meta.textContent = `${deepsky.length} 个天体 · NASA 图库`;
  grid.innerHTML = deepsky.map((d, i) => `
    <button class="ds-card" data-i="${i}">
      <div class="ds-thumb">
        <img src="${d.thumb || d.image}" alt="${d.nameZh}" loading="lazy" decoding="async" />
        <span class="ds-type">${d.type}</span>
      </div>
      <div class="ds-info">
        <div class="ds-name">${d.nameZh}</div>
        <div class="ds-en">${d.nameEn}</div>
        <div class="ds-dist">${d.facts?.distance ? d.facts.distance : "距离见档案"}</div>
      </div>
    </button>
  `).join("");

  grid.querySelectorAll(".ds-card").forEach((card) => {
    card.addEventListener("click", () => {
      const d = deepsky[Number(card.dataset.i)];
      openPhotoModal({
        file: d.image, title: d.title, nasaId: d.nasaId, dateCreated: d.dateCreated,
        center: d.center, descriptionEn: d.descriptionEn, pageUrl: d.pageUrl,
      }, { nameZh: d.nameZh, nameEn: d.nameEn, intro: d.introZh || deepskyIntro(d) });
    });
  });
}

function deepskyIntro(d) {
  const f = d.facts || {};
  const bits = [];
  if (f.distance) bits.push(`距离：${f.distance}`);
  if (f.size) bits.push(`尺度：${f.size}`);
  if (f.discovered) bits.push(`发现：${f.discovered}`);
  return bits.join(" · ");
}

/* ------------------------------------------------------------------ *
 * UI：任务（天问二号）
 * ------------------------------------------------------------------ */
function renderMission() {
  const m = MISSION_TW2;
  const el = document.getElementById("missionInner");
  if (!el) return;
  el.innerHTML = `
    <div class="m-hero">
      <img src="${m.hero.file}" alt="${m.hero.alt}" />
      <div class="m-hero-copy">
        <div class="m-kicker">${m.kicker}</div>
        <h1 class="m-title">${m.title}</h1>
        <p class="m-sub">${m.subtitle}</p>
        <div class="m-status">${m.status}</div>
      </div>
    </div>

    <div class="m-lead">
      <div>${m.lead.map((p) => `<p>${p}</p>`).join("")}</div>
      <div class="m-stats">
        ${m.stats.map(([v, u, k]) => `<div class="m-stat"><div class="v">${v}<small>${u}</small></div><div class="k">${k}</div></div>`).join("")}
      </div>
    </div>

    <div class="m-section">
      <div class="m-section-head"><h2>时间线</h2><span>2025 — 2034</span></div>
      <div class="m-timeline">
        ${m.timeline.map(([d, t, txt, key]) => `<div class="m-tl-item${key ? " is-key" : ""}"><div class="m-tl-date">${d}</div><div class="m-tl-title">${t}</div><div class="m-tl-detail">${txt}</div></div>`).join("")}
      </div>
    </div>

    <div class="m-section">
      <div class="m-section-head"><h2>采样过程</h2><span>2026-12-05 · 30 m 悬停</span></div>
      <div class="m-steps">
        ${m.steps.map(([n, t, d]) => `<div class="m-step"><div class="n">${n}</div><h3>${t}</h3><p>${d}</p></div>`).join("")}
      </div>
    </div>

    <div class="m-section">
      <div class="m-section-head"><h2>为什么重要</h2><span>WHY IT MATTERS</span></div>
      <ul class="m-why">${m.why.map((x) => `<li>${x}</li>`).join("")}</ul>
    </div>

    <div class="m-section">
      <div class="m-section-head"><h2>官方影像</h2><span>国家航天局 / 新华社</span></div>
      <div class="m-gallery">
        ${m.images.map((p, i) => `<button class="m-shot" data-i="${i}"><img src="${p.thumb || p.file}" alt="${p.title}" loading="lazy" decoding="async" /><span class="m-shot-caption">${p.title}<small>${p.dateCreated} · ${p.center}</small></span></button>`).join("")}
      </div>
    </div>

    <div class="m-section">
      <div class="m-section-head"><h2>资料来源</h2><span>SOURCES</span></div>
      <div class="m-sources">
        ${m.sources.map(([t, d, u]) => `<a class="m-src" href="${u}" target="_blank" rel="noopener"><span class="tag">${d}</span>${t}<span class="arr">↗</span></a>`).join("")}
      </div>
    </div>

    <div class="m-foot">${m.note}<br />影像由国家航天局 / 新华社发布，版权归原机构；本页仅用于本地展示与溯源。小行星尺寸、自转与时间线来自 2026-12-05 国家航天局发布及新华社报道。</div>
  `;

  el.querySelectorAll(".m-shot").forEach((btn) => {
    btn.addEventListener("click", () => openPhotoModal(m.images[Number(btn.dataset.i)]));
  });
}

/* ------------------------------------------------------------------ *
 * UI：来源
 * ------------------------------------------------------------------ */
const SOURCES = [
  ["NASA NSSDC Planetary Fact Sheets", "太阳系天体物理参数与 J2000 平均轨道根数", "https://nssdc.gsfc.nasa.gov/planetary/factsheet/", "NASA 公有领域"],
  ["NASA Image and Video Library", "天体照片、深空影像与元数据", "https://images.nasa.gov/", "多数为 NASA 公有领域，逐图标注"],
  ["NASA SVS · CGI Moon Kit", "月球 LROC 彩色底图与 LOLA 高程", "https://svs.gsfc.nasa.gov/4720", "NASA 公有领域"],
  ["NASA 3D Resources", "卫星与矮行星表面纹理", "https://science.nasa.gov/3d-resources/", "NASA 公有领域"],
  ["Solar System Scope Textures", "行星表面纹理（基于 NASA 影像加工；经开源镜像获取）", "https://www.solarsystemscope.com/textures/", "CC BY 4.0"],
  ["three.js example textures", "地球昼夜、云层、法线贴图（NASA 衍生）", "https://github.com/mrdoob/three.js", "MIT / NASA 公有领域"],
  ["ESA Rosetta", "67P 彗星任务资料与影像", "https://www.esa.int/Science_Exploration/Space_Science/Rosetta", "ESA CC BY-SA 3.0 IGO"],
  ["国家航天局 / 新华社", "天问二号任务与 2016 HO3 官方影像", "https://www.cnsa.gov.cn/", "版权归原机构，本地展示"],
  ["JPL Solar System Dynamics", "轨道力学参考", "https://ssd.jpl.nasa.gov/", "NASA 公有领域"],
];

function openSources() {
  const modal = document.getElementById("modal");
  modalOpen = true;
  document.getElementById("modalBody").innerHTML = `
    <div class="src-block">
      <h2>资料来源与口径</h2>
      <p>这个模拟器把「可核查」放在「好看」前面：天体位置由 NASA 公布的 J2000 平均轨道根数解算；物理参数取自 NASA NSSDC Fact Sheet；表面纹理来自 NASA 影像或其公开衍生版本；深空照片保留 NASA 图库的原始编号与说明。</p>
      <table class="src-table">
        <thead><tr><th>来源</th><th>用途</th><th>链接</th><th>许可</th></tr></thead>
        <tbody>
          ${SOURCES.map(([n, u, l, lic]) => `<tr><td>${n}</td><td>${u}</td><td><a href="${l}" target="_blank" rel="noopener">打开 ↗</a></td><td>${lic}</td></tr>`).join("")}
        </tbody>
      </table>
      <p class="tiny" style="margin-top:20px">关于比例：行星轨道之间的距离经过非线性压缩，否则内行星会挤成一个点；天体半径也按幂函数放大，否则地球在屏幕上不足一个像素。可切换「真实间距」查看线性距离。卫星的轨道相位与倾角为近似值，因为多数卫星的瞬时相位需要 JPL Horizons 级别的星历，本地不做实时拟合。</p>
      <p class="tiny">关于时间：以 J2000（2000-01-01 12:00 TT）为起点，用平均运动线性外推。几十年的尺度上位置误差在可视范围内；不应用于导航或观测预报。</p>
    </div>
  `;
  modal.classList.remove("hidden");
}

/* ------------------------------------------------------------------ *
 * 尺度实验室：按真实直径等比绘制
 * ------------------------------------------------------------------ */
const SCALE_FONT = '"Microsoft YaHei", "PingFang SC", sans-serif';
const SCALE_MONO = '"Bahnschrift", "Consolas", monospace';

function fmtDiameter(km) {
  if (km < 10) return km.toFixed(1);
  return fmtInt(km);
}

function shadeHex(hex, f) {
  const n = parseInt(String(hex).replace("#", ""), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

function openScaleLab() {
  modalOpen = true;
  const modal = document.getElementById("modal");
  document.getElementById("modalBody").innerHTML = `
    <div class="scale-wrap">
      <div class="scale-head">
        <h2>尺度实验室</h2>
        <p>球体按 NASA 公布的平均半径等比绘制。第一张图里行星彼此同比例；第二张图里太阳和行星同比例，你会看到地球有多小。</p>
      </div>
      <div class="scale-tabs">
        <button class="scale-tab is-on" data-tab="planets">行星之间</button>
        <button class="scale-tab" data-tab="sun">太阳有多大</button>
      </div>
      <div class="scale-canvas-wrap"><canvas id="scaleCanvas"></canvas></div>
      <div class="scale-note" id="scaleNote"></div>
    </div>
  `;
  modal.classList.remove("hidden");
  const body = document.getElementById("modalBody");
  body.querySelectorAll(".scale-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      body.querySelectorAll(".scale-tab").forEach((b) => b.classList.toggle("is-on", b === btn));
      drawScaleLab(btn.dataset.tab);
    });
  });
  drawScaleLab("planets");
}

function drawScaleLab(tab) {
  const canvas = document.getElementById("scaleCanvas");
  if (!canvas) return;
  const wrap = canvas.parentElement;
  const cssW = Math.max(300, Math.floor(wrap.clientWidth));
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const diaPx = (id, kmPerPx) => {
    const b = bodyById.get(id);
    return (b.physical.radiusKm * 2) / kmPerPx;
  };
  const labelWidth = (id) => {
    const b = bodyById.get(id);
    const km = b.physical.radiusKm * 2;
    ctx.font = `11px ${SCALE_FONT}`;
    const w1 = ctx.measureText(b.nameZh).width;
    ctx.font = `10px ${SCALE_MONO}`;
    const w2 = ctx.measureText(`${fmtDiameter(km)} km`).width;
    return Math.max(w1, w2, 30);
  };
  const rowWidth = (ids, kmPerPx, gap) => {
    let w = 0;
    ids.forEach((id, i) => {
      w += Math.max(diaPx(id, kmPerPx), labelWidth(id));
      if (i < ids.length - 1) w += gap;
    });
    return w;
  };
  const drawBody = (id, cx, bottom, dPx) => {
    const b = bodyById.get(id);
    const color = INFO[id]?.color || "#9fb2c8";
    let r = dPx / 2;
    const cy = bottom - r;
    if (dPx >= 2.6) {
      const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.08, cx, cy, r);
      g.addColorStop(0, shadeHex(color, 1.38));
      g.addColorStop(0.62, color);
      g.addColorStop(1, shadeHex(color, 0.5));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      r = 1.4;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, bottom - r, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "#dbe7f5";
    ctx.font = `11px ${SCALE_FONT}`;
    ctx.fillText(b.nameZh, cx, bottom + 16);
    ctx.fillStyle = "#7f93ab";
    ctx.font = `10px ${SCALE_MONO}`;
    ctx.fillText(`${fmtDiameter(b.physical.radiusKm * 2)} km`, cx, bottom + 30);
  };
  const drawRow = (ids, kmPerPx, bottom, areaX, areaW, gap) => {
    const natural = rowWidth(ids, kmPerPx, gap);
    const k = natural > areaW ? areaW / natural : 1;
    const g = gap * k;
    const slots = ids.map((id) => Math.max(diaPx(id, kmPerPx), labelWidth(id)) * k);
    const total = slots.reduce((a, b) => a + b, 0) + g * (ids.length - 1);
    let x = areaX + (areaW - total) / 2;
    ids.forEach((id, i) => {
      drawBody(id, x + slots[i] / 2, bottom, diaPx(id, kmPerPx));
      x += slots[i] + g;
    });
  };

  let cssH = 540;
  let note = "";

  if (tab === "sun") {
    const sunD = 1391400; // km
    const wide = cssW >= 760;
    let sunPx = wide ? Math.min(520, cssW * 0.5) : Math.min(300, cssW * 0.62);
    let kmPerPx = sunD / sunPx;
    const giants = ["jupiter", "saturn", "uranus", "neptune"];
    const rocky = ["earth", "venus", "mars", "mercury", "moon", "pluto"];
    const gap = 14;
    let sunX, sunCy, row1Bottom, row2Bottom, areaX, areaW;

    if (wide) {
      for (let k = 0; k < 4; k++) {
        const avail = cssW - (24 + sunPx + 46) - 24;
        const need = Math.max(rowWidth(giants, kmPerPx, gap), rowWidth(rocky, kmPerPx, gap));
        if (need <= avail) break;
        sunPx *= avail / need;
        kmPerPx = sunD / sunPx;
      }
      sunX = 24 + sunPx / 2;
      sunCy = 24 + sunPx / 2;
      areaX = 24 + sunPx + 46;
      areaW = cssW - areaX - 24;
      row1Bottom = 24 + Math.max(96, diaPx("jupiter", kmPerPx));
      row2Bottom = row1Bottom + 78 + Math.max(30, diaPx("earth", kmPerPx));
      cssH = Math.round(Math.max(24 + sunPx + 52, row2Bottom + 56) + 18);
    } else {
      sunX = cssW / 2;
      sunCy = 24 + sunPx / 2;
      areaX = 18;
      areaW = cssW - 36;
      row1Bottom = 24 + sunPx + 82 + Math.max(34, diaPx("jupiter", kmPerPx));
      row2Bottom = row1Bottom + 76 + Math.max(24, diaPx("earth", kmPerPx));
      cssH = Math.round(row2Bottom + 48 + 16);
    }

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = `${cssH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // 太阳
    const sr = sunPx / 2;
    const halo = ctx.createRadialGradient(sunX, sunCy, sr * 0.72, sunX, sunCy, sr * 1.32);
    halo.addColorStop(0, "rgba(255,190,90,.32)");
    halo.addColorStop(1, "rgba(255,150,50,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunCy, sr * 1.32, 0, Math.PI * 2);
    ctx.fill();
    const sg = ctx.createRadialGradient(sunX - sr * 0.28, sunCy - sr * 0.28, sr * 0.04, sunX, sunCy, sr);
    sg.addColorStop(0, "#fff7d2");
    sg.addColorStop(0.55, "#ffd166");
    sg.addColorStop(1, "#ff8a2a");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sunX, sunCy, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(72,32,6,.88)";
    ctx.textAlign = "center";
    ctx.font = `600 ${Math.max(14, Math.min(26, sr * 0.17))}px ${SCALE_FONT}`;
    ctx.fillText("太阳", sunX, sunCy + sr * 0.06);
    ctx.font = `11px ${SCALE_FONT}`;
    ctx.fillText("直径 1,391,400 km", sunX, sunCy + sr * 0.06 + 20);

    drawRow(giants, kmPerPx, row1Bottom, areaX, areaW, gap);
    drawRow(rocky, kmPerPx, row2Bottom, areaX, areaW, gap);

    const earthPx = diaPx("earth", kmPerPx);
    note = `同一比例尺：<b>1 像素 ≈ ${fmtInt(kmPerPx)} km</b>。太阳直径约为地球的 <b>109 倍</b>；在这张图里地球只有 <b>${earthPx.toFixed(1)} 像素</b>宽，木星约 ${diaPx("jupiter", kmPerPx).toFixed(0)} 像素。只画了主要行星，水星与冥王星已经接近一个点。`;
  } else {
    const row1 = ["jupiter", "saturn", "uranus", "neptune"];
    const row2 = ["earth", "venus", "mars", "mercury", "moon", "pluto", "ceres", "comet67p"];
    const gap = 16;
    let kmPerPx = 450;
    const avail = cssW - 48;
    const natural = rowWidth(row1, kmPerPx, gap);
    if (natural > avail) kmPerPx *= natural / avail;

    // 小屏幕放不下一行时，把第二组自动折成多行，避免标签互相压住
    const lines = [];
    let cur = [];
    for (const id of row2) {
      const test = [...cur, id];
      if (cur.length && rowWidth(test, kmPerPx, gap) > avail) {
        lines.push(cur);
        cur = [id];
      } else {
        cur = test;
      }
    }
    if (cur.length) lines.push(cur);

    const maxD1 = Math.max(...row1.map((id) => diaPx(id, kmPerPx)));
    const row1Bottom = 28 + maxD1;
    const lineLayouts = [];
    let lastBottom = row1Bottom;
    for (const line of lines) {
      const maxD = Math.max(...line.map((id) => diaPx(id, kmPerPx)));
      const bottom = lastBottom + 50 + maxD;
      lineLayouts.push({ line, bottom });
      lastBottom = bottom;
    }
    const barY = lastBottom + 58;
    cssH = Math.round(barY + 34);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = `${cssH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    drawRow(row1, kmPerPx, row1Bottom, 24, cssW - 48, gap);
    for (const L of lineLayouts) drawRow(L.line, kmPerPx, L.bottom, 24, cssW - 48, gap);

    // 比例尺
    let barKm = 100000;
    while (barKm / kmPerPx > cssW * 0.42 && barKm > 100) barKm /= 10;
    const barPx = barKm / kmPerPx;
    const bx = 28;
    ctx.strokeStyle = "rgba(220,235,250,.75)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx, barY); ctx.lineTo(bx + barPx, barY);
    ctx.moveTo(bx, barY - 5); ctx.lineTo(bx, barY + 5);
    ctx.moveTo(bx + barPx, barY - 5); ctx.lineTo(bx + barPx, barY + 5);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#b9c8da";
    ctx.font = `11px ${SCALE_MONO}`;
    ctx.fillText(`${barKm.toLocaleString("en-US")} km`, bx + barPx / 2, barY - 10);
    ctx.textAlign = "right";
    ctx.fillStyle = "#7f93ab";
    ctx.font = `11px ${SCALE_FONT}`;
    ctx.fillText(`1 像素 ≈ ${fmtInt(kmPerPx)} km`, cssW - 28, barY + 4);

    note = `同比例尺：<b>1 像素 ≈ ${fmtInt(kmPerPx)} km</b>。太阳没有画进来：它的直径是木星的约 10 倍、地球的约 109 倍——切到「太阳有多大」看下一张。`;
  }

  const noteEl = document.getElementById("scaleNote");
  if (noteEl) noteEl.innerHTML = note;
}

/* ------------------------------------------------------------------ *
 * 交互
 * ------------------------------------------------------------------ */
function selectBody(id, opts = {}) {
  if (!bodyById.has(id)) return;
  state.selected = id;
  state.follow = true;
  needsRender = true;
  document.querySelectorAll(".body-row").forEach((r) => r.classList.toggle("is-active", r.dataset.id === id));
  updateOrbitHighlight();
  renderDossier();
  if (opts.focus !== false) focusBody(id);
  if (state.view !== "solar") switchView("solar");
}

function switchView(view) {
  state.view = view;
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.view === view));
  const ds = document.getElementById("deepsky");
  const mission = document.getElementById("mission");
  const showSolar = view === "solar";
  ds.classList.toggle("hidden", view !== "deepsky");
  mission.classList.toggle("hidden", view !== "mission");
  document.querySelector(".topbar").classList.toggle("is-overlay", !showSolar);
  document.getElementById("browser").style.opacity = showSolar ? "" : "0";
  document.getElementById("browser").style.pointerEvents = showSolar ? "" : "none";
  document.getElementById("dossier").style.opacity = showSolar ? "" : "0";
  document.getElementById("dossier").style.pointerEvents = showSolar ? "" : "none";
  document.querySelector(".timebar").style.opacity = showSolar ? "" : "0";
  document.querySelector(".timebar").style.pointerEvents = showSolar ? "" : "none";
  if (view === "sources") openSources();
  if (view === "deepsky") renderDeepsky();
  if (view === "mission") renderMission();
  needsRender = true;
}

function bindUI() {
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.addEventListener("click", () => {
      const v = b.dataset.view;
      if (v === "sources") { openSources(); return; }
      switchView(v);
    });
  });

  document.getElementById("btnPlay").addEventListener("click", () => {
    state.playing = !state.playing;
    document.getElementById("btnPlay").textContent = state.playing ? "❚❚" : "▶";
  });

  const range = document.getElementById("speedRange");
  const setSpeed = () => {
    state.speedIdx = Number(range.value);
    document.getElementById("speedVal").textContent = SPEED_LABEL[state.speedIdx];
    range.style.background = `linear-gradient(90deg, rgba(127,212,255,.85) ${(state.speedIdx / 6) * 100}%, rgba(148,180,220,.24) ${(state.speedIdx / 6) * 100}%)`;
  };
  range.addEventListener("input", setSpeed);
  setSpeed();

  document.getElementById("btnToday").addEventListener("click", () => {
    state.jd = jdFromDate(new Date());
    toast("时间已回到当前时刻");
    needsRender = true;
  });

  document.getElementById("btnReset").addEventListener("click", () => {
    state.selected = "sun";
    state.follow = false;
    document.querySelectorAll(".body-row").forEach((r) => r.classList.remove("is-active"));
    camAnim = {
      t: 0, dur: 1.1,
      fromPos: camera.position.clone(), toPos: new THREE.Vector3(0, 32, 78),
      fromTarget: controls.target.clone(), toTarget: new THREE.Vector3(0, 0, 0),
    };
    renderDossier();
    updateOrbitHighlight();
  });

  document.querySelectorAll(".toggle").forEach((b) => {
    b.addEventListener("click", () => {
      const key = b.dataset.toggle;
      if (key === "orbits") {
        state.showOrbits = !state.showOrbits;
        for (const l of orbitLines.values()) l.visible = state.showOrbits;
      } else if (key === "labels") {
        state.showLabels = !state.showLabels;
      } else if (key === "belts") {
        state.showBelts = !state.showBelts;
        asteroidBelt.visible = state.showBelts;
        kuiperBelt.visible = state.showBelts;
      } else if (key === "trueScale") {
        state.trueScale = !state.trueScale;
        rebuildOrbitLines();
        updateSystem();
        controls.maxDistance = state.trueScale ? 9000 : 4000;
        if (state.selected) focusBody(state.selected);
        toast(state.trueScale ? "已切换为真实间距：内行星会非常拥挤" : "已切换为压缩间距");
      }
      b.classList.toggle("is-on");
      needsRender = true;
    });
  });

  document.getElementById("modal").addEventListener("click", (e) => {
    if (e.target.dataset.close) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
    if (e.key === " ") {
      if (modalOpen) return;
      e.preventDefault();
      document.getElementById("btnPlay").click();
    }
  });

  // 拾取
  let down = null;
  renderer.domElement.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6) return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(meshes, true);
    const hit = hits.find((h) => h.object.userData.bodyId);
    if (hit) selectBody(hit.object.userData.bodyId);
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    needsRender = true;
    const activeTab = document.querySelector(".scale-tab.is-on");
    if (modalOpen && activeTab) drawScaleLab(activeTab.dataset.tab);
  });

  const scaleLink = document.getElementById("scaleLink");
  if (scaleLink) scaleLink.addEventListener("click", openScaleLab);

  // 滚动侧栏/档案时短暂让出 GPU，滚动停止后由主循环自动恢复
  const markScrolling = () => { scrollPauseUntil = performance.now() + 180; };
  for (const id of ["browserList", "dossierScroll"]) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("scroll", markScrolling, { passive: true });
  }
}

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ------------------------------------------------------------------ *
 * 时钟
 * ------------------------------------------------------------------ */
function updateClock() {
  const d = dateFromJd(state.jd);
  const y = d.getUTCFullYear();
  const m = pad(d.getUTCMonth() + 1);
  const day = pad(d.getUTCDate());
  const hh = pad(d.getUTCHours());
  const mm = pad(d.getUTCMinutes());
  const dateStr = `${y}-${m}-${day}`;
  const subStr = `UTC ${hh}:${mm} · JD ${state.jd.toFixed(2)}`;
  const utcStr = `J2000 ${(((state.jd - J2000) / 365.25)).toFixed(2)} yr`;
  // 只在文本真的变化时才写 DOM，避免每帧触发重排
  if (dateStr !== clockCache.date) {
    document.getElementById("clockDate").textContent = dateStr;
    clockCache.date = dateStr;
  }
  if (subStr !== clockCache.sub) {
    document.getElementById("clockSub").textContent = subStr;
    clockCache.sub = subStr;
  }
  if (utcStr !== clockCache.utc) {
    document.getElementById("utcClock").textContent = utcStr;
    clockCache.utc = utcStr;
  }
}

/* ------------------------------------------------------------------ *
 * 光行时：你看到的是它过去的样子
 * ------------------------------------------------------------------ */
const LIGHT_SEC_PER_AU = 499.004784;

function distanceFromEarthAU(id, jd) {
  const earth = bodyById.get("earth");
  if (!earth?.j2000) return null;
  const ep = orbitVector(earth.j2000, jd);
  if (id === "earth") return 0;
  if (id === "sun") return ep.length();
  const b = bodyById.get(id);
  if (!b) return null;
  if (id === "moon") {
    const o = b.orbit;
    const ang = ((jd - J2000) / o.periodDays) * Math.PI * 2 + b.phase;
    const rKm = o.aKm * (1 - o.e * o.e) / (1 + o.e * Math.cos(ang));
    return rKm / AU_KM;
  }
  const target = b.isMoon ? bodyById.get(b.parent) : b;
  if (!target?.j2000) return null;
  return orbitVector(target.j2000, jd).distanceTo(ep);
}

function fmtDistance(au) {
  const km = au * AU_KM;
  if (km < 1e6) return `${(km / 1e4).toFixed(1)} 万公里`;
  return `${(km / 1e8).toFixed(2)} 亿公里`;
}

function fmtLightTime(sec) {
  if (sec <= 0.0005) return "0 秒";
  if (sec < 1) return `${(sec * 1000).toFixed(0)} 毫秒`;
  if (sec < 60) return `${sec.toFixed(1)} 秒`;
  if (sec < 3600) {
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return s ? `${m} 分 ${s} 秒` : `${m} 分`;
  }
  if (sec < 86400) {
    const h = Math.floor(sec / 3600);
    const m = Math.round((sec % 3600) / 60);
    return m ? `${h} 小时 ${m} 分` : `${h} 小时`;
  }
  const d = Math.floor(sec / 86400);
  const h = Math.round((sec % 86400) / 3600);
  return h ? `${d} 天 ${h} 小时` : `${d} 天`;
}

function updateLightInfo() {
  const el = document.getElementById("lightText");
  if (!el) return;
  const id = state.selected;
  let msg;
  if (id === "earth") {
    msg = "你就在这里 · 光行时 0 秒";
  } else {
    const au = distanceFromEarthAU(id, state.jd);
    if (au == null) return;
    const t = au * LIGHT_SEC_PER_AU;
    const distStr = au >= 0.01 ? `${au.toFixed(3)} AU（${fmtDistance(au)}）` : fmtDistance(au);
    const timeStr = fmtLightTime(t);
    msg = `此刻距地球 ${distStr} · 光行时 ${timeStr}——你看到的是它 ${timeStr}前的样子`;
  }
  if (msg !== lightTextCache) {
    el.textContent = msg;
    lightTextCache = msg;
  }
}

/* ------------------------------------------------------------------ *
 * 加载 67P 模型
 * ------------------------------------------------------------------ */
async function load67pModel() {
  const b = bodyById.get("comet67p");
  if (!b || !model67p) return;

  const applyModel = (object) => {
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    object.position.sub(center);
    const inner = new THREE.Group();
    inner.add(object);
    const k = 0.95 / Math.max(size.x, size.y, size.z);
    inner.scale.setScalar(k);
    // 模型已由制作方烘焙为 Y-up；b.spin 绕 Y 轴旋转即为绕彗核自转轴
    const wrap = new THREE.Group();
    wrap.add(inner);

    object.traverse((o) => {
      if (o.isMesh) {
        if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
        o.material = new THREE.MeshStandardMaterial({ color: 0x4f4a43, roughness: 1, metalness: 0.02 });
        o.userData.bodyId = "comet67p";
        meshes.push(o);
      }
    });
    b.spin.clear();
    b.spin.add(wrap);
    b.radiusVis = 0.47;
    b.focusRadius = 1.2;
    console.info("67P 真实形状模型已载入", model67p);
  };

  try {
    if (model67p.glb) {
      const gltf = await new GLTFLoader().loadAsync(model67p.glb);
      applyModel(gltf.scene);
      return;
    }
    if (model67p.file) {
      const obj = await new OBJLoader().loadAsync(model67p.file);
      applyModel(obj);
    }
  } catch (e) {
    console.warn("67P 形状模型载入失败，使用简化几何", e);
  }
}

/* ------------------------------------------------------------------ *
 * 主循环
 * ------------------------------------------------------------------ */
let lastT = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = (now - lastT) / 1000;
  const dt = Math.min(rawDt || 0.016, 0.08);
  lastT = now;

  if (!state.ready || document.hidden) return;

  // 全屏档案页或弹窗打开时，3D 场景被完全遮挡：停止渲染，把 GPU 留给滚动与图片解码
  if (state.view !== "solar" || modalOpen) {
    needsRender = true;
    return;
  }

  // 正在滚动侧栏/档案时短暂让出 GPU；滚动停下后自动恢复
  if (performance.now() < scrollPauseUntil) {
    needsRender = true;
    return;
  }

  if (state.playing) state.jd += SPEEDS[state.speedIdx] * dt;

  const cameraChanged = updateCamera(dt);
  // 暂停且没有任何变化时跳过整帧（省电，也避免无意义的 DOM 写入）
  if (!state.playing && !cameraChanged && !needsRender) return;
  needsRender = false;

  updateSystem();
  updateLabels();
  updateClock();
  updateLightInfo();

  if (sunGlow) {
    const s = 1 + Math.sin(now * 0.0012) * 0.012;
    sunGlow.scale.setScalar(bodyById.get("sun").radiusVis * 5.4 * s);
  }

  renderer.render(scene, camera);

  // 自适应画质：连续 90 帧平均低于约 33 fps 时，逐级下调像素比（最低 1.0）
  if (rawDt > 0 && rawDt < 0.5) {
    perfFrames += 1;
    perfTime += rawDt;
    if (perfFrames >= 90) {
      const avg = perfTime / perfFrames;
      perfFrames = 0;
      perfTime = 0;
      const pr = renderer.getPixelRatio();
      if (avg > 0.03 && pr > 1.01) {
        renderer.setPixelRatio(Math.max(1, pr - 0.25));
        renderer.setSize(window.innerWidth, window.innerHeight);
      }
    }
  } else {
    perfFrames = 0;
    perfTime = 0;
  }
}

/* ------------------------------------------------------------------ *
 * 启动
 * ------------------------------------------------------------------ */
async function boot() {
  const bootEl = document.getElementById("boot");
  const bar = bootEl.querySelector(".boot-bar i");
  const status = bootEl.querySelector(".boot-status");

  try {
    initThree();
    await loadData();
    status.textContent = "正在装载星体纹理…";
    await loadTextures((p, url) => {
      bar.style.width = `${Math.round(p * 100)}%`;
      status.textContent = `正在装载纹理 ${Math.round(p * 100)}%`;
    });

    buildSun();
    for (const id of TOP_LEVEL) {
      if (id === "sun") continue;
      const b = bodyById.get(id);
      if (!b) continue;
      if (id === "comet67p") buildComet();
      else buildPlanet(b);
    }
    buildMoons();
    buildOrbitLines();
    buildBelts();
    await load67pModel();

    buildBrowser();
    bindUI();
    updateOrbitHighlight();
    renderDossier();
    renderDeepsky();
    switchView("solar");

    state.ready = true;
    state.follow = false;
    camera.position.set(0, 32, 78);
    controls.target.set(0, 0, 0);
    controls.update();

    bar.style.width = "100%";
    status.textContent = "就绪";
    if (new URLSearchParams(location.search).has("noboot")) {
      bootEl.style.display = "none";
    } else {
      setTimeout(() => bootEl.classList.add("is-done"), 450);
    }
    setTimeout(() => { document.getElementById("hint").style.opacity = "0"; }, 7000);

    window.__APP = {
      state, bodyById, camera, controls, scene, selectBody, focusBody, renderer,
      get needsRender() { return needsRender; },
      openScaleLab,
    };
    lastT = performance.now();
    requestAnimationFrame(animate);

    const q = new URLSearchParams(location.search);
    if (q.get("belts") === "off") {
      state.showBelts = false;
      asteroidBelt.visible = false;
      kuiperBelt.visible = false;
      document.querySelector('[data-toggle="belts"]').classList.remove("is-on");
    }
    if (q.get("flow") === "off") state.playing = false;

    const dateParam = q.get("date");
    if (dateParam) {
      const d = new Date(`${dateParam}T12:00:00Z`);
      if (!isNaN(d.getTime())) state.jd = jdFromDate(d);
    }

    const focusParam = q.get("focus");
    if (focusParam && bodyById.has(focusParam)) {
      state.selected = focusParam;
      state.follow = true;
      updateSystem();
      buildBrowser();
      updateOrbitHighlight();
      renderDossier();
      focusBody(focusParam, true);
    }

    if (q.get("view") === "sources") openSources();
    if (q.get("view") === "mission") switchView("mission");
    if (q.get("view") === "deepsky") {
      switchView("deepsky");
      if (q.has("open")) {
        const card = document.querySelectorAll(".ds-card")[Number(q.get("open"))];
        if (card) card.click();
      }
    }

    if (new URLSearchParams(location.search).has("debug")) {
      const pre = document.createElement("pre");
      pre.id = "debug";
      pre.style.cssText = "position:fixed;left:300px;top:80px;z-index:999;color:#7f7;font:10px monospace;background:#000a;padding:8px;max-height:80vh;overflow:auto";
      document.body.appendChild(pre);
      setInterval(() => {
        const rows = [...bodyById.values()].slice(0, 12).map((b) => {
          const p = b.anchor ? b.anchor.position : null;
          return `${b.id}: ${p ? p.toArray().map((v) => v.toFixed(2)).join(",") : "no-anchor"} vis=${b.anchor?.visible}`;
        });
        pre.textContent = rows.join("\n") + `\nlines=${orbitLines.size} camera=${camera.position.toArray().map((v) => v.toFixed(1)).join(",")}`
          + (() => {
            const c = bodyById.get("comet67p");
            const coma = c?.coma;
            return `\ncoma: op=${coma?.material.opacity} vis=${coma?.visible} scale=${coma?.scale.x} parent=${!!coma?.parent} pos=${coma?.position.toArray().map((v) => v.toFixed(2))} tailVis=${cometTail?.visible}`;
          })();
      }, 300);
    }
  } catch (e) {
    console.error(e);
    status.textContent = "加载失败：" + e.message;
    bootEl.querySelector(".boot-bar").style.display = "none";
  }
}

boot();
