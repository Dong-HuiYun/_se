import * as THREE from "three";
import type { BirdRig, WingPose } from "./birdModel";

/**
 * 棕背伯勞（Long-tailed Shrike, Lanius schach）精細模型
 *
 * 座標約定與 birdModel.ts 相同：+x = 鳥頭朝向、+y = 左側、+z = 向上。
 * 建模方式與 spottedDove.ts 一致：參數曲面＋頂點顏色漸層、逐片羽毛規格、
 * 幾何依部位合併（draw call 約 15 個）並快取，方便地圖上大量實例。
 *
 * 特徵還原：
 *  - 直立棲姿：軀幹軸線由尾根往胸前上斜，長尾下垂
 *  - 灰色頭頂與後頸、寬黑過眼面罩連黑色額部、白喉與淡色腹面
 *  - 栗紅色背部與兩脅暈染（頂點色漸層，無硬邊界）
 *  - 黑色翅膀帶白色初級飛羽斑；收翅羽毛貼附軀幹曲面，展翅逐根扇開
 *  - 強而帶鉤的黑喙（上下喙分開、鼻孔、嘴角剛毛）
 *  - 12 枚階梯狀長尾羽（中央最長），外側帶栗褐羽端
 */

type V3 = [number, number, number];

/* ───────────────────────── 小工具（與 spottedDove.ts 相同） ───────────────────────── */

const DEG = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const col = (hex: number) => new THREE.Color(hex);
const mixHex = (a: number, b: number, t: number) => col(a).lerp(col(b), clamp01(t));

/** 以 Catmull-Rom 內插的平滑剖面曲線，輸入 u∈[0,1] */
function makeProfile(pts: Array<[number, number]>): (u: number) => number {
  return (u) => {
    const x = clamp01(u);
    let i = 0;
    while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const y0 = (pts[i - 1] ?? p1)[1];
    const y3 = (pts[i + 2] ?? p2)[1];
    const t = (x - p1[0]) / (p2[0] - p1[0]);
    const t2 = t * t;
    const t3 = t2 * t;
    const v =
      0.5 *
      (2 * p1[1] + (-y0 + p2[1]) * t + (2 * y0 - 5 * p1[1] + 4 * p2[1] - y3) * t2 + (-y0 + 3 * p1[1] - 3 * p2[1] + y3) * t3);
    return Math.max(0, v);
  };
}

/** 參數曲面：nu×nv 的格網；wrap=true 時 v 方向首尾相接（閉合環） */
function surf(
  nu: number,
  nv: number,
  wrap: boolean,
  pt: (u: number, v: number) => V3,
  colorAt?: (u: number, v: number) => THREE.Color
): THREE.BufferGeometry {
  const cols = wrap ? nv : nv + 1;
  const pos = new Float32Array((nu + 1) * cols * 3);
  const clr = colorAt ? new Float32Array((nu + 1) * cols * 3) : null;
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j < cols; j++) {
      const k = (i * cols + j) * 3;
      const p = pt(i / nu, j / nv);
      pos[k] = p[0];
      pos[k + 1] = p[1];
      pos[k + 2] = p[2];
      if (clr && colorAt) {
        const c = colorAt(i / nu, j / nv);
        clr[k] = c.r;
        clr[k + 1] = c.g;
        clr[k + 2] = c.b;
      }
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const j2 = wrap ? (j + 1) % cols : j + 1;
      const a = i * cols + j;
      const b = i * cols + j2;
      const c = (i + 1) * cols + j;
      const d = (i + 1) * cols + j2;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  if (clr) g.setAttribute("color", new THREE.BufferAttribute(clr, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

type ColorSrc = THREE.ColorRepresentation | null;

/** 把許多幾何體（各有顏色）合併成單一帶頂點色的 BufferGeometry */
class Acc {
  private pos: number[] = [];
  private nor: number[] = [];
  private clr: number[] = [];
  private idx: number[] = [];

  add(src: THREE.BufferGeometry, color: ColorSrc, m?: THREE.Matrix4) {
    const g = src.clone();
    if (m) g.applyMatrix4(m);
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const c0 = g.getAttribute("color");
    const base = this.pos.length / 3;
    const tmp = new THREE.Color();
    if (color !== null) tmp.set(color);
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      if (color === null && c0) this.clr.push(c0.getX(i), c0.getY(i), c0.getZ(i));
      else this.clr.push(tmp.r, tmp.g, tmp.b);
    }
    const index = g.getIndex();
    if (index) for (let i = 0; i < index.count; i++) this.idx.push(base + index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    g.dispose();
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.clr, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

const matte = () =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
const glossy = () =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.05, side: THREE.DoubleSide });

/** 幾何快取：第一次建好後存起來，之後每隻伯勞只複製；材質每實例各自一份 */
const GEO_CACHE = new Map<string, THREE.BufferGeometry>();
function built(key: string, make: (acc: Acc) => void): THREE.BufferGeometry {
  let g = GEO_CACHE.get(key);
  if (!g) {
    const acc = new Acc();
    make(acc);
    g = acc.geometry();
    GEO_CACHE.set(key, g);
  }
  return g.clone();
}

function makeMesh(geo: THREE.BufferGeometry, part: "body" | "head" | "wing", glossyMat = false): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, glossyMat ? glossy() : matte());
  mesh.userData.part = part;
  return mesh;
}

/** 隱藏的物件不應被點擊射線選到（收翅／展翅兩組幾何會輪流顯示） */
function gateRaycast(obj: THREE.Object3D) {
  obj.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      const base = o.raycast.bind(o);
      o.raycast = (rc, hits) => {
        for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return;
        base(rc, hits);
      };
    }
  });
}

/** 兩點之間的錐形圓柱（腿、趾、爪、剛毛） */
function limb(p0: THREE.Vector3, p1: THREE.Vector3, r0: number, r1: number, seg = 6): { geo: THREE.BufferGeometry; m: THREE.Matrix4 } {
  const dir = p1.clone().sub(p0);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  const m = new THREE.Matrix4().compose(p0.clone().add(p1).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
  return { geo, m };
}

/* ───────────────────────── 羽毛 ───────────────────────── */

interface FeatherSpec {
  a: number; // 基部（平面座標 a, b）
  b: number;
  ang: number; // 朝向，自 +a 軸轉向 +b 軸
  len: number;
  wid: number;
  color: number;
  tip?: number; // 羽端色（淡色端斑）
  tipFrac?: number; // 端斑佔羽長比例
  lift?: number; // 疊層高度（離開基準面）
  curl?: number; // 沿羽長的彎曲量（弧度）
  pointed?: number; // 0 = 圓端、1 = 尖端
  ns?: number;
  nv?: number;
}
type Mapper = (a: number, b: number, lift: number) => V3;

/** 單片羽毛：窄基部、寬中段、圓或尖的端部；以 map 把平面座標貼到 3D 曲面上 */
function featherGeo(f: FeatherSpec, map: Mapper): THREE.BufferGeometry {
  const ns = f.ns ?? 6;
  const nv = f.nv ?? 2;
  const lift = f.lift ?? 0;
  const curl = f.curl ?? 0;
  const pointed = f.pointed ?? 0.3;
  const q = lerp(0.5, 0.95, pointed);
  const pw = lerp(2.2, 1.25, pointed);
  const s0 = 0.5;
  const base = col(f.color);
  const tip = col(f.tip ?? f.color);
  const tipFrac = f.tipFrac ?? 0.2;

  const width = (s: number) => {
    if (s < s0) return Math.pow(Math.sin((0.5 * Math.PI * s) / s0), 0.85);
    const x = (s - s0) / (1 - s0);
    return Math.pow(Math.max(0, 1 - Math.pow(x, pw)), q);
  };

  const pos: number[] = [];
  const clr: number[] = [];
  const tmp = new THREE.Color();
  let a = f.a;
  let b = f.b;
  let ang = f.ang - curl / 2;
  let prevS = 0;
  for (let i = 0; i <= ns; i++) {
    const s = 1 - Math.pow(1 - i / ns, 1.4); // 端部取樣較密，圓端更圓
    if (i > 0) {
      ang += curl * (s - prevS);
      a += Math.cos(ang) * f.len * (s - prevS);
      b += Math.sin(ang) * f.len * (s - prevS);
    }
    prevS = s;
    const w = f.wid * width(s);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const t = smoothstep(1 - tipFrac - 0.1, 1 - tipFrac + 0.05, s);
    tmp.copy(base).lerp(tip, t);
    for (let j = 0; j <= nv; j++) {
      const v = (j / nv) * 2 - 1;
      const p = map(a + (nx * v * w) / 2, b + (ny * v * w) / 2, lift + 0.005 * (1 - v * v));
      pos.push(p[0], p[1], p[2]);
      clr.push(tmp.r, tmp.g, tmp.b);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < ns; i++) {
    for (let j = 0; j < nv; j++) {
      const k = i * (nv + 1) + j;
      idx.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(clr, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ───────────────────────── 身體幾何 ───────────────────────── */

const HIP_Z = 0.28;
const X_R = -0.44; // 軀幹後端（尾根）
const X_F = 0.34; // 軀幹前端（胸）
const RY = 0.2;
const RZT = 0.185;
const RZB = 0.2;

// 軀幹各站的半徑倍率：尾端窄、胸前飽滿、頸部收
const bodyProfile = makeProfile([
  [0, 0],
  [0.04, 0.26],
  [0.15, 0.56],
  [0.32, 0.83],
  [0.52, 0.97],
  [0.68, 1],
  [0.82, 0.94],
  [0.92, 0.8],
  [0.97, 0.55],
  [1, 0],
]);
// 直立棲姿：軸線由尾根往胸前上斜
const zCenter = (u: number) => lerp(-0.09, 0.22, Math.pow(u, 1.05));
const topScale = (u: number) => 1 - 0.38 * smoothstep(0.55, 0.95, u); // 背線往頸部下斜

function torsoPt(u: number, a: number): V3 {
  const p = bodyProfile(u);
  const s = Math.sin(a);
  const rz = lerp(RZB, RZT * topScale(u), smoothstep(-0.3, 0.3, s));
  return [lerp(X_R, X_F, u), RY * p * Math.cos(a), zCenter(u) + rz * p * s];
}

/** 軀幹側面在 (x, z) 處的半寬，供翅膀羽毛貼附 */
function halfWidthAt(x: number, z: number): number {
  const u = (x - X_R) / (X_F - X_R);
  if (u <= 0.02 || u >= 0.98) return 0.05;
  const p = bodyProfile(u);
  const zc = zCenter(u);
  const rz = z > zc ? RZT * topScale(u) : RZB;
  const t = Math.max(-0.97, Math.min(0.97, (z - zc) / (rz * p)));
  return Math.max(0.05, RY * p * Math.sqrt(1 - t * t));
}

// 色票
const C_MANTLE = 0xa85428; // 栗紅背
const C_MANTLE_D = 0x8f4520;
const C_RUMP = 0xb85e2e;
const C_FLANK = 0xc98a58; // 兩脅暈染
const C_BREAST = 0xf3ede0;
const C_BELLY = 0xefe4d2;
const C_VENT = 0xf7f1e6;

function torsoColor(u: number, a: number): THREE.Color {
  const s = Math.sin(a);
  const d = smoothstep(-0.15, 0.5, s); // 背側權重
  const ventral = mixHex(C_VENT, C_BELLY, smoothstep(0.1, 0.4, u)).lerp(col(C_BREAST), smoothstep(0.55, 0.85, u));
  const dorsal = mixHex(C_RUMP, C_MANTLE, smoothstep(0.2, 0.55, u)).lerp(col(C_MANTLE_D), smoothstep(0.75, 1, u) * 0.5);
  const side = 1 - Math.abs(s); // 側面兩脅栗色暈染
  return ventral.clone().lerp(dorsal, d).lerp(col(C_FLANK), side * side * 0.38 * (1 - d * 0.35) * smoothstep(0.15, 0.5, u));
}

/* 頸部：自軀幹前上方斜向伸出，局部座標框 (axis, front, side) */
const NP0 = new THREE.Vector3(0.16, 0, 0.16);
const NP1 = new THREE.Vector3(0.28, 0, 0.29);
const N_AXIS = NP1.clone().sub(NP0);
const N_LEN = N_AXIS.length();
N_AXIS.normalize();
const N_FRONT = new THREE.Vector3(1, 0, 0).sub(N_AXIS.clone().multiplyScalar(N_AXIS.x)).normalize();
const N_SIDE = new THREE.Vector3().crossVectors(N_AXIS, N_FRONT);
const neckR = (u: number) => lerp(0.14, 0.1, Math.pow(u, 0.9));
function neckPt(u: number, a: number, extra = 0): V3 {
  const r = neckR(u) + extra;
  const p = NP0.clone()
    .addScaledVector(N_AXIS, u * N_LEN)
    .addScaledVector(N_FRONT, Math.cos(a) * r)
    .addScaledVector(N_SIDE, Math.sin(a) * r);
  return [p.x, p.y, p.z];
}

/* 頭部（head 群組局部座標；樞紐在頸頂） */
const HEAD_PIVOT: V3 = [0.28, 0, 0.29];
const HC: V3 = [0.055, 0, 0.065];
const HR: V3 = [0.145, 0.124, 0.128];
function headShape(u: number, a: number): { p: V3; xn: number; yn: number; zn: number } {
  const th = u * Math.PI;
  const xn = -Math.cos(th);
  const r = Math.sin(th);
  const taper = 1 - 0.3 * smoothstep(0, 1, xn); // 往喙部收窄
  const yn = r * Math.cos(a) * taper;
  let zn = r * Math.sin(a) * taper;
  if (zn < 0) zn *= 0.92;
  return { p: [HC[0] + HR[0] * xn, HC[1] + HR[1] * yn, HC[2] + HR[2] * zn], xn, yn, zn };
}
const C_CROWN = 0x828c96;
const C_CROWN_D = 0x6f7982;
const C_MASK = 0x17181c;
const C_THROAT = 0xf7f3ea;
function headColor(u: number, a: number): THREE.Color {
  const { xn, yn, zn } = headShape(u, a);
  // 底：白喉／臉頰
  const c = col(C_THROAT);
  // 灰色頭頂與後頸
  let g = smoothstep(0.05, 0.55, zn);
  g = Math.max(g, smoothstep(-0.05, -0.6, xn) * smoothstep(-0.7, -0.05, zn));
  c.lerp(mixHex(C_CROWN, C_CROWN_D, smoothstep(0.4, 1, zn)), g);
  // 寬黑過眼面罩：側面、眼高帶狀，向後延伸至耳羽
  const sideBand =
    smoothstep(0.28, 0.5, Math.abs(yn)) *
    smoothstep(-0.35, -0.12, zn) *
    (1 - smoothstep(0.38, 0.58, zn)) *
    smoothstep(-0.85, -0.45, xn);
  // 黑色額部：連接兩側面罩
  const forehead = smoothstep(0.42, 0.68, xn) * smoothstep(0.02, 0.3, zn);
  c.lerp(col(C_MASK), clamp01(Math.max(sideBand, forehead)));
  return c;
}

/** 喙（上下喙分開建，沿 +x 延伸；上喙尖端強力下鉤） */
function beakGeo(L: number, w0: number, h0: number, zOff: number, drop: number): THREE.BufferGeometry {
  return surf(12, 12, true, (u, v) => {
    const a = v * Math.PI * 2;
    const rad = (1 - 0.82 * Math.pow(u, 1.15)) * (1 - smoothstep(0.94, 1, u));
    return [L * u, w0 * rad * Math.cos(a), zOff * (1 - u * 0.4) + h0 * rad * Math.sin(a) - drop * Math.pow(u, 3.2)];
  });
}

/* ───────────────────────── 組裝 ───────────────────────── */

/** 雙腿與腳趾：legs / claws 兩個 Acc 共用同一份計算，各取所需 */
function fillLegs(legs: Acc | null, claws: Acc | null) {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (const side of [-1, 1]) {
    const y = side * 0.1;
    const x = 0.03;
    const shank = limb(V(x, y, 0.018), V(x - 0.01, y, 0.2), 0.011, 0.0145, 8);
    legs?.add(shank.geo, 0x26262a, shank.m);
    legs?.add(new THREE.SphereGeometry(0.0145, 8, 6), 0x26262a, new THREE.Matrix4().makeTranslation(x, y, 0.018));
    // 趾：三趾向前（微微外張）、一趾向後
    const toes: Array<[number, number]> = [
      [-0.48 * side, 0.085],
      [0, 0.105],
      [0.48 * side, 0.085],
      [Math.PI, 0.062],
    ];
    for (const [a, len] of toes) {
      const p0 = V(x, y, 0.018);
      const p1 = V(x + Math.cos(a) * len, y + Math.sin(a) * len, 0.009);
      const t = limb(p0, p1, 0.0088, 0.0055, 6);
      legs?.add(t.geo, 0x2c2c30, t.m);
      const p2 = V(x + Math.cos(a) * (len + 0.026), y + Math.sin(a) * (len + 0.026), 0.001);
      const c = limb(p1, p2, 0.0055, 0.0006, 5);
      claws?.add(c.geo, 0x141416, c.m);
    }
  }
}

/** 頭部兩眼的位置與朝向（head 群組局部座標） */
function eyeFrame(side: number) {
  const yaw = 62 * DEG;
  const pitch = 10 * DEG;
  const d = new THREE.Vector3(Math.cos(yaw) * Math.cos(pitch), side * Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch));
  const t = (1 / Math.sqrt((d.x / HR[0]) ** 2 + (d.y / HR[1]) ** 2 + (d.z / HR[2]) ** 2)) * 0.99;
  const center = new THREE.Vector3(HC[0] + d.x * t, HC[1] + d.y * t, HC[2] + d.z * t);
  const n = new THREE.Vector3(d.x / HR[0] ** 2, d.y / HR[1] ** 2, d.z / HR[2] ** 2).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  return { center, n, q };
}

/* 羽毛色票 */
const PRIM = 0x232327;
const PRIM_T = 0x3d3a36;
const SEC = 0x2c2a28;
const SEC_T = 0x57504a;
const TERT = 0x37312c;
const TERT_T = 0x6e5844;
const GCOV = 0x2f2c2a;
const GCOV_T = 0x6e5a44;
const MCOV = 0x7a4526; // 中覆羽帶栗色
const MCOV_T = 0x9c5c30;
const LCOV = 0x96491f; // 小覆羽栗紅，接背色
const LCOV_T = 0xae6532;
const PATCH = 0xf6f2e9; // 白色初級飛羽斑

// 肩關節（身體局部座標）
const PX = 0.04;
const PY = 0.145;
const PZ = 0.18;

/** 收攏的翅膀：羽毛貼在身體側面（平面座標 = 側視 x, z） */
function foldedSpecs(): FeatherSpec[] {
  const o: FeatherSpec[] = [];
  // 初級飛羽：最底層，黑色長尖端伸向尾基
  for (let i = 0; i < 8; i++) {
    o.push({ a: 0.08 - i * 0.005, b: 0.15 - i * 0.011, ang: (193 + i * 0.6) * DEG, len: 0.6 - i * 0.014, wid: 0.068, color: PRIM, tip: PRIM_T, tipFrac: 0.16, lift: 0.004 + 0.0007 * i, pointed: 0.55, ns: 7 });
  }
  // 次級飛羽：疊在初級之上
  for (let i = 0; i < 7; i++) {
    o.push({ a: 0.07 - i * 0.013, b: 0.165 - i * 0.013, ang: (191 + i * 0.3) * DEG, len: 0.34 - i * 0.006, wid: 0.09, color: SEC, tip: SEC_T, tipFrac: 0.12, lift: 0.012 + 0.0007 * i, pointed: 0.25, ns: 6 });
  }
  // 三級飛羽：長而寬，栗褐羽緣
  for (let i = 0; i < 3; i++) {
    o.push({ a: 0.0 - i * 0.04, b: 0.14 - i * 0.032, ang: (190 + i * 1.2) * DEG, len: 0.4 - i * 0.03, wid: 0.095, color: TERT, tip: TERT_T, tipFrac: 0.2, lift: 0.02 + 0.001 * i, pointed: 0.35, ns: 7 });
  }
  // 白色初級飛羽斑：初級飛羽基部一小簇白羽（辨識特徵）
  for (let i = 0; i < 3; i++) {
    o.push({ a: -0.01 - i * 0.028, b: 0.128 - i * 0.01, ang: (194 + i) * DEG, len: 0.17 - i * 0.012, wid: 0.052, color: PATCH, tip: PATCH, tipFrac: 0.3, lift: 0.026 + 0.0008 * i, pointed: 0.4, ns: 5 });
  }
  // 覆羽三排：大覆羽深色、中／小覆羽栗色接背，呈鱗片狀
  const row = (z: number, x0: number, n: number, len: number, wid: number, c: number, t: number, frac: number, lift: number) => {
    for (let i = 0; i < n; i++) {
      const stagger = (i % 2) * 0.006;
      o.push({ a: x0 - i * 0.03, b: z - stagger, ang: (194 + i * 0.3) * DEG, len: len - i * 0.003, wid, color: c, tip: t, tipFrac: frac, lift: lift + 0.0005 * i, pointed: 0.08, ns: 5 });
    }
  };
  row(0.19, 0.1, 8, 0.165, 0.082, GCOV, GCOV_T, 0.24, 0.02);
  row(0.22, 0.11, 8, 0.135, 0.078, MCOV, MCOV_T, 0.26, 0.026);
  row(0.245, 0.105, 7, 0.105, 0.072, LCOV, LCOV_T, 0.28, 0.032);
  return o;
}

/** 展開的翅膀：以肩關節為原點，沿 ±y 向外（平面座標 = 俯視 x, 外伸距離）；伯勞翼短而圓 */
function spreadSpecs(): FeatherSpec[] {
  const o: FeatherSpec[] = [];
  const secLen = [0.19, 0.22, 0.245, 0.26, 0.265, 0.265, 0.26, 0.25];
  const priLen = [0.26, 0.29, 0.31, 0.325, 0.33, 0.325, 0.305, 0.27];
  // 次級飛羽（沿前臂），疊上大覆羽、中覆羽
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const a = lerp(-0.02, 0.05, t);
    const b = lerp(0.02, 0.22, t);
    const ang = lerp(182, 166, t) * DEG;
    o.push({ a, b, ang, len: secLen[i], wid: 0.095, color: SEC, tip: SEC_T, tipFrac: 0.1, lift: 0.0, pointed: 0.2, ns: 6 });
    o.push({ a: a + 0.012, b, ang, len: secLen[i] * 0.55, wid: 0.086, color: GCOV, tip: GCOV_T, tipFrac: 0.26, lift: 0.008, pointed: 0.08, ns: 5 });
    o.push({ a: a + 0.035, b, ang, len: secLen[i] * 0.36, wid: 0.08, color: MCOV, tip: MCOV_T, tipFrac: 0.28, lift: 0.014, pointed: 0.08, ns: 4 });
  }
  // 初級飛羽（沿手部，扇形展開）
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const a = lerp(0.05, 0.08, t);
    const b = lerp(0.22, 0.29, t);
    const ang = lerp(154, 112, t) * DEG;
    o.push({ a, b, ang, len: priLen[i], wid: 0.074, color: PRIM, tip: PRIM_T, tipFrac: 0.14, lift: 0.002 + 0.0005 * i, pointed: 0.45, ns: 6 });
    o.push({ a: a + 0.012, b, ang, len: priLen[i] * 0.38, wid: 0.066, color: GCOV, tip: GCOV_T, tipFrac: 0.28, lift: 0.01, pointed: 0.08, ns: 4 });
  }
  // 白色翼斑：初級飛羽基部
  for (let i = 0; i < 3; i++) {
    o.push({ a: 0.045 + i * 0.008, b: 0.2 + i * 0.035, ang: (150 - i * 9) * DEG, len: 0.16 - i * 0.012, wid: 0.055, color: PATCH, tip: PATCH, tipFrac: 0.3, lift: 0.018 + 0.0008 * i, pointed: 0.4, ns: 5 });
  }
  // 小覆羽：翅膀前緣一排，栗紅色
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    o.push({ a: lerp(0.03, 0.11, t), b: lerp(0.03, 0.26, t), ang: lerp(178, 142, t) * DEG, len: 0.095, wid: 0.068, color: LCOV, tip: LCOV_T, tipFrac: 0.28, lift: 0.02, pointed: 0.08, ns: 4 });
  }
  // 小翼羽
  for (let i = 0; i < 3; i++) {
    o.push({ a: 0.09 + i * 0.004, b: 0.26 + i * 0.012, ang: (130 - i * 8) * DEG, len: 0.075 - i * 0.008, wid: 0.032, color: PRIM, tip: PRIM_T, tipFrac: 0.18, lift: 0.024, pointed: 0.55, ns: 4 });
  }
  return o;
}

export function buildLongTailedShrike(root: THREE.Group): { rig: BirdRig; hipZ: number } {
  const hipZ = HIP_Z;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  /* —— 雙腿與腳趾（貼地不動，掛在 root） —— */
  root.add(makeMesh(built("shrike-legs", (a) => fillLegs(a, null)), "body", true));
  root.add(makeMesh(built("shrike-claws", (a) => fillLegs(null, a)), "body", true));

  /* —— 身體樞紐（髖關節） —— */
  const body = new THREE.Group();
  body.position.set(0.02, 0, hipZ);
  root.add(body);

  /* —— 軀幹與頸部 —— */
  body.add(
    makeMesh(
      built("shrike-torso", (torso) => {
        torso.add(surf(56, 32, true, (u, v) => torsoPt(u, v * Math.PI * 2), (u, v) => torsoColor(u, v * Math.PI * 2)), null);
        // 大腿羽毛（褲子）：兩脅栗色暈染
        for (const side of [-1, 1]) {
          const m = new THREE.Matrix4().compose(V(0.0, side * 0.09, -0.03), new THREE.Quaternion(), V(0.085, 0.045, 0.07));
          torso.add(new THREE.SphereGeometry(1, 16, 12), 0xd9a878, m);
        }
        // 頸部本體：前面白喉、側後灰色（接頭頂與後頸）
        torso.add(
          surf(10, 22, true, (u, v) => neckPt(u, v * Math.PI * 2), (_u, v) => {
            const f = 0.5 + 0.5 * Math.cos(v * Math.PI * 2);
            return mixHex(C_CROWN, C_THROAT, smoothstep(0.3, 0.85, f));
          }),
          null
        );
      }),
      "body"
    )
  );

  /* —— 尾羽、上下尾覆羽 —— */
  body.add(
    makeMesh(
      built("shrike-tail", (tail) => {
        const tailMap: Mapper = (a, b, lift) => [a, b, -0.015 - 0.24 * Math.max(0, -a - 0.32) - 0.3 * b * b + lift];
        for (const side of [-1, 1]) {
          // 12 枚尾羽：中央最長、往外階梯漸短；外側帶栗褐羽端
          for (let i = 0; i < 6; i++) {
            tail.add(
              featherGeo(
                {
                  a: -0.32,
                  b: side * (0.012 + 0.011 * i),
                  ang: Math.PI - side * i * 0.058,
                  len: 0.58 - 0.036 * i,
                  wid: 0.09,
                  color: i === 0 ? 0x26262a : 0x1e1f23,
                  tip: i >= 3 ? 0x7a4a2c : 0x3a3632,
                  tipFrac: i >= 3 ? 0.22 : 0.12,
                  lift: 0.004 * (5 - i),
                  pointed: 0.35,
                  ns: 7,
                  nv: 2,
                },
                tailMap
              ),
              null
            );
          }
          // 上尾覆羽：栗紅色，蓋住尾根
          for (let i = 0; i < 5; i++) {
            tail.add(
              featherGeo(
                { a: -0.22, b: side * (0.02 + 0.03 * i), ang: Math.PI - side * i * 0.1, len: 0.18 - 0.012 * i, wid: 0.075, color: C_MANTLE, tip: 0xbf6c36, tipFrac: 0.25, lift: 0.032 - 0.002 * i, pointed: 0.1, ns: 5 },
                tailMap
              ),
              null
            );
          }
          // 下尾覆羽：近白
          for (let i = 0; i < 4; i++) {
            tail.add(
              featherGeo(
                { a: -0.27, b: side * (0.015 + 0.035 * i), ang: Math.PI - side * i * 0.12, len: 0.18 - 0.015 * i, wid: 0.072, color: 0xf1e9db, tip: 0xfaf6ee, tipFrac: 0.3, lift: -0.028 + 0.001 * i, pointed: 0.1, ns: 5 },
                tailMap
              ),
              null
            );
          }
        }
      }),
      "body"
    )
  );

  /* —— 頭部（樞紐在頸頂） —— */
  const head = new THREE.Group();
  head.position.set(HEAD_PIVOT[0], HEAD_PIVOT[1], HEAD_PIVOT[2]);
  body.add(head);

  head.add(
    makeMesh(
      built("shrike-head", (h) => {
        h.add(surf(30, 24, true, (u, v) => headShape(u, v * Math.PI * 2).p, (u, v) => headColor(u, v * Math.PI * 2)), null);
        // 頸頂接頭的過渡（隨頭轉動，避免轉頭時露縫）
        h.add(new THREE.SphereGeometry(1, 14, 10), 0x9aa0a6, new THREE.Matrix4().compose(V(-0.015, 0, -0.01), new THREE.Quaternion(), V(0.092, 0.086, 0.088)));
      }),
      "head"
    )
  );

  // 喙＋鼻孔＋嘴角剛毛
  head.add(
    makeMesh(
      built("shrike-beak", (beak) => {
        const bo = V(HC[0] + 0.11, 0, HC[2] + 0.002);
        const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(bo.x + x, bo.y + y, bo.z + z);
        beak.add(beakGeo(0.19, 0.036, 0.042, 0.0, 0.05), 0x1c1d20, at(0, 0, 0));
        beak.add(beakGeo(0.16, 0.029, 0.023, -0.035, 0.017), 0x35322f, at(0, 0, 0));
        for (const side of [-1, 1]) {
          beak.add(new THREE.SphereGeometry(1, 6, 4), 0x0c0c0e, new THREE.Matrix4().compose(V(bo.x + 0.045, side * 0.03, bo.z + 0.036), new THREE.Quaternion(), V(0.014, 0.0045, 0.005)));
          // 嘴角剛毛
          for (let i = 0; i < 3; i++) {
            const p0 = V(bo.x - 0.01, side * 0.032, bo.z - 0.02 - i * 0.016);
            const p1 = V(bo.x - 0.085, side * (0.085 + i * 0.012), bo.z - 0.035 - i * 0.018);
            const br = limb(p0, p1, 0.0026, 0.0007, 4);
            beak.add(br.geo, C_MASK, br.m);
          }
        }
      }),
      "head",
      true
    )
  );

  // 眼睛：深色虹膜＋瞳孔（位於黑面罩內），另加高光小球
  head.add(
    makeMesh(
      built("shrike-eyes", (eyes) => {
        for (const side of [-1, 1]) {
          const { center, n, q } = eyeFrame(side);
          const place = (off: number, sx: number, sy: number, sz: number) =>
            new THREE.Matrix4().compose(center.clone().addScaledVector(n, off), q, V(sx, sy, sz));
          eyes.add(new THREE.SphereGeometry(1, 14, 10), 0x2a1a10, place(0.0, 0.026, 0.026, 0.013));
          eyes.add(new THREE.SphereGeometry(1, 12, 8), 0x0a0808, place(0.007, 0.015, 0.015, 0.007));
        }
      }),
      "head",
      true
    )
  );
  const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const side of [-1, 1]) {
    const { center, n } = eyeFrame(side);
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 5), glintM);
    g.position.copy(center.clone().addScaledVector(n, 0.012).add(V(0.004, side * -0.001, 0.007)));
    g.userData.part = "head";
    head.add(g);
  }

  /* —— 翅膀：收翅 / 展翅 兩組羽毛幾何，由 animateBird 切換 —— */
  const makeWing = (side: 1 | -1) => {
    const wing = new THREE.Group();
    wing.position.set(PX, side * PY, PZ);

    const folded = new THREE.Group();
    folded.add(
      makeMesh(
        built(`shrike-wing${side}-folded`, (acc) => {
          const foldMap: Mapper = (x, z, lift) => [x - PX, side * (halfWidthAt(x, z) + lift - PY), z - PZ];
          for (const f of foldedSpecs()) acc.add(featherGeo(f, foldMap), null);
        }),
        "wing"
      )
    );

    const spread = new THREE.Group();
    spread.rotation.x = side * 0.18; // 微微上揚的上反角
    spread.add(
      makeMesh(
        built(`shrike-wing${side}-spread`, (acc) => {
          const spreadMap: Mapper = (a, b, lift) => [a, side * b, lift - 0.14 * b * b];
          for (const f of spreadSpecs()) acc.add(featherGeo(f, spreadMap), null);
        }),
        "wing"
      )
    );
    spread.visible = false;

    wing.add(folded, spread);
    gateRaycast(folded);
    gateRaycast(spread);
    body.add(wing);
    const pose: WingPose = { folded, spread };
    return { wing, pose };
  };

  const L = makeWing(1);
  const R = makeWing(-1);

  const rig: BirdRig = { body, head, leftWing: L.wing, rightWing: R.wing, leftPose: L.pose, rightPose: R.pose };
  return { rig, hipZ };
}
