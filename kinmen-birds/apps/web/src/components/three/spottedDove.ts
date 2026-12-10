import * as THREE from "three";
import type { BirdRig, WingPose } from "./birdModel";

/**
 * 珠頸斑鳩（Spilopelia chinensis）精細模型
 *
 * 座標約定與 birdModel.ts 相同：+x = 鳥頭朝向、+y = 左側、+z = 向上。
 * 所有零件都使用「頂點顏色」上色並依部位合併成少數 Mesh，
 * 因此視覺細節多（逐片羽毛、頸部珍珠斑），但 draw call 只有約 20 個。
 *
 * 特徵還原：
 *  - 粉褐色圓胖身形，背線往頸部下斜，胸部飽滿
 *  - 灰藍色頭頂與後頸、粉紅色臉頰與喉
 *  - 頸側黑色頸斑，布滿白色珍珠點（前方喉部留白）
 *  - 翅膀：褐色覆羽帶淡色羽緣、深色初級飛羽，另有「收翅」與「展翅」兩組幾何，
 *    由 animateBird 依動作切換（休息時收攏、飛行時展開）
 *  - 長而漸次縮短的尾羽，外側三對黑色並帶白色端斑（飛行時最明顯的辨識特徵）
 *  - 橘紅色虹膜、灰白眼圈、細長深色喙與喙基蠟膜、粉紅色腳
 */

type V3 = [number, number, number];

/* ───────────────────────── 小工具 ───────────────────────── */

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

/**
 * 幾何快取：第一次建好後存起來，之後每隻斑鳩只複製（約 1 ms），
 * 避免大量實例同時建模造成卡頓。材質仍是每個實例各自一份，disposeModel 不會互相影響。
 */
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

/** 兩點之間的錐形圓柱（腿、趾、爪） */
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
      ang += (curl * (s - prevS)) / 1;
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

const LEG_LEN = 0.09;
const HIP_Z = LEG_LEN + 0.115; // 比通用模型低 0.035：斑鳩腿短、身體貼近地面
const X_R = -0.42; // 軀幹後端（尾根）
const X_F = 0.4; // 軀幹前端（胸）
const RY = 0.245;
const RZT = 0.235;
const RZB = 0.265;

// 軀幹各站的半徑倍率：尾端窄、胸前最飽滿
const bodyProfile = makeProfile([
  [0, 0],
  [0.03, 0.2],
  [0.12, 0.44],
  [0.28, 0.72],
  [0.45, 0.93],
  [0.6, 1],
  [0.75, 0.97],
  [0.86, 0.88],
  [0.92, 0.78],
  [0.96, 0.62],
  [0.985, 0.4],
  [1, 0],
]);
const zCenter = (u: number) => 0.15 + 0.07 * (u - 0.5); // 尾端略低、胸略高
const topScale = (u: number) => 1 - 0.5 * smoothstep(0.45, 0.95, u); // 背線往頸部下斜，頸部才露得出來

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
const C_MANTLE = 0x8b7469;
const C_RUMP = 0x857b7a;
const C_FLANK = 0xbb9f95;
const C_BREAST = 0xcba39b;
const C_BELLY = 0xdcc5b9;
const C_VENT = 0xf0e8df;

function torsoColor(u: number, a: number): THREE.Color {
  const s = Math.sin(a);
  const d = smoothstep(-0.2, 0.55, s); // 背側權重
  const ventral = mixHex(C_VENT, C_BELLY, smoothstep(0.1, 0.35, u)).lerp(col(C_BREAST), smoothstep(0.5, 0.78, u));
  const dorsal = mixHex(C_RUMP, C_MANTLE, smoothstep(0.25, 0.55, u));
  const flank = mixHex(C_FLANK, C_BREAST, smoothstep(0.5, 0.8, u));
  const side = 1 - Math.abs(s); // 越接近側面越粉
  return ventral.clone().lerp(dorsal, d).lerp(flank, side * side * 0.55 * (1 - d * 0.3));
}

/* 頸部：自軀幹前上方斜向伸出的錐形，局部座標框 (axis, front, side) */
const NP0 = new THREE.Vector3(0.12, 0, 0.17);
const NP1 = new THREE.Vector3(0.265, 0, 0.35);
const N_AXIS = NP1.clone().sub(NP0);
const N_LEN = N_AXIS.length();
N_AXIS.normalize();
const N_FRONT = new THREE.Vector3(1, 0, 0).sub(N_AXIS.clone().multiplyScalar(N_AXIS.x)).normalize();
const N_SIDE = new THREE.Vector3().crossVectors(N_AXIS, N_FRONT);
const neckR = (u: number) => lerp(0.165, 0.11, Math.pow(u, 0.9));
function neckPt(u: number, a: number, extra = 0): V3 {
  const r = neckR(u) + extra;
  const p = NP0.clone()
    .addScaledVector(N_AXIS, u * N_LEN)
    .addScaledVector(N_FRONT, Math.cos(a) * r)
    .addScaledVector(N_SIDE, Math.sin(a) * r);
  return [p.x, p.y, p.z];
}

/* 頭部（head 群組局部座標；樞紐在頸頂） */
const HEAD_PIVOT: V3 = [0.265, 0, 0.35];
const HC: V3 = [0.065, 0, 0.08];
const HR: V3 = [0.15, 0.127, 0.128];
function headShape(u: number, a: number): { p: V3; xn: number; zn: number } {
  const th = u * Math.PI;
  const xn = -Math.cos(th);
  const r = Math.sin(th);
  const taper = 1 - 0.32 * smoothstep(0, 1, xn); // 往喙部收窄
  const yn = r * Math.cos(a) * taper;
  let zn = r * Math.sin(a) * taper;
  if (zn < 0) zn *= 0.92;
  return { p: [HC[0] + HR[0] * xn, HC[1] + HR[1] * yn, HC[2] + HR[2] * zn], xn, zn };
}
const C_CROWN = 0x9aa3ac;
const C_FACE = 0xd9b8ad;
function headColor(u: number, a: number): THREE.Color {
  const { xn, zn } = headShape(u, a);
  let g = smoothstep(-0.05, 0.4, zn);
  g = Math.max(g, smoothstep(-0.1, -0.55, xn) * 0.85 * smoothstep(-0.55, -0.1, zn)); // 後頸偏灰
  g *= 1 - 0.55 * smoothstep(0.55, 1, xn) * (1 - smoothstep(0.2, 0.7, zn)); // 額頭前緣泛粉
  return mixHex(C_FACE, C_CROWN, g);
}

/** 喙（上下喙分開建，沿 +x 延伸；尖端略向下鉤） */
function beakGeo(L: number, w0: number, h0: number, zOff: number, drop: number): THREE.BufferGeometry {
  return surf(10, 12, true, (u, v) => {
    const a = v * Math.PI * 2;
    const rad = (1 - 0.8 * Math.pow(u, 1.2)) * (1 - smoothstep(0.92, 1, u));
    return [L * u, w0 * rad * Math.cos(a), zOff * (1 - u * 0.4) + h0 * rad * Math.sin(a) - drop * Math.pow(u, 3)];
  });
}

/* ───────────────────────── 組裝 ───────────────────────── */

/** 雙腿與腳趾：legs / claws 兩個 Acc 共用同一份計算，各取所需 */
function fillLegs(legs: Acc | null, claws: Acc | null) {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (const side of [-1, 1]) {
    const y = side * 0.115;
    const x = 0.02;
    const shank = limb(V(x, y, 0.016), V(x, y, 0.15), 0.0105, 0.0135, 8);
    legs?.add(shank.geo, 0xbb5660, shank.m);
    legs?.add(new THREE.SphereGeometry(0.0135, 8, 6), 0xbb5660, new THREE.Matrix4().makeTranslation(x, y, 0.016));
    // 趾：三趾向前（微微外張）、一趾向後
    const toes: Array<[number, number]> = [
      [-0.42 * side, 0.07],
      [0, 0.088],
      [0.42 * side, 0.07],
      [Math.PI, 0.052],
    ];
    for (const [a, len] of toes) {
      const p0 = V(x, y, 0.016);
      const p1 = V(x + Math.cos(a) * len, y + Math.sin(a) * len, 0.008);
      const t = limb(p0, p1, 0.0082, 0.0052, 6);
      legs?.add(t.geo, 0xc4646d, t.m);
      const p2 = V(x + Math.cos(a) * (len + 0.02), y + Math.sin(a) * (len + 0.02), 0.002);
      const c = limb(p1, p2, 0.0052, 0.0006, 5);
      claws?.add(c.geo, 0x372c2c, c.m);
    }
  }
}

/** 頭部兩眼的位置與朝向（head 群組局部座標） */
function eyeFrame(side: number) {
  const yaw = 66 * DEG;
  const pitch = 6 * DEG;
  const d = new THREE.Vector3(Math.cos(yaw) * Math.cos(pitch), side * Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch));
  const t = (1 / Math.sqrt((d.x / HR[0]) ** 2 + (d.y / HR[1]) ** 2 + (d.z / HR[2]) ** 2)) * 0.985;
  const center = new THREE.Vector3(HC[0] + d.x * t, HC[1] + d.y * t, HC[2] + d.z * t);
  const n = new THREE.Vector3(d.x / HR[0] ** 2, d.y / HR[1] ** 2, d.z / HR[2] ** 2).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  return { center, n, q };
}

/* 羽毛色票 */
const PRIM = 0x4a3f3b;
const PRIM_T = 0x6c5f58;
const SEC = 0x6b5750;
const SEC_T = 0xcdbdad;
const TERT = 0x7b6555;
const TERT_T = 0xd6c7b5;
const GCOV = 0x836b60;
const GCOV_T = 0xdacaba;
const MCOV = 0x8b7266;
const MCOV_T = 0xe3d4c4;
const LCOV = 0x8d8589;
const LCOV_T = 0xc8bcb8;

// 肩關節（身體局部座標）
const PX = 0.06;
const PY = 0.15;
const PZ = 0.2;

/** 收攏的翅膀：羽毛貼在身體側面（平面座標 = 側視 x, z），由上而下依序為小覆羽、中覆羽、大覆羽、飛羽 */
function foldedSpecs(): FeatherSpec[] {
  const o: FeatherSpec[] = [];
  // 初級飛羽：最底層，只露出深色長尖端，伸到尾根上方
  for (let i = 0; i < 9; i++) {
    o.push({ a: 0.11 - i * 0.004, b: 0.235 - i * 0.012, ang: (185 + i * 0.7) * DEG, len: 0.66 - i * 0.012, wid: 0.07, color: PRIM, tip: PRIM_T, tipFrac: 0.2, lift: 0.004 + 0.0007 * i, pointed: 0.4, ns: 7 });
  }
  // 次級飛羽：疊在初級之上
  for (let i = 0; i < 8; i++) {
    o.push({ a: 0.1 - i * 0.012, b: 0.235 - i * 0.015, ang: (183.5 + i * 0.3) * DEG, len: 0.32 - i * 0.004, wid: 0.095, color: SEC, tip: SEC_T, tipFrac: 0.13, lift: 0.012 + 0.0007 * i, pointed: 0.12, ns: 6 });
  }
  // 三級飛羽：長而寬，淡色羽緣，構成翅膀下緣
  for (let i = 0; i < 3; i++) {
    o.push({ a: 0.02 - i * 0.045, b: 0.205 - i * 0.04, ang: (182 + i * 1.2) * DEG, len: 0.4 - i * 0.025, wid: 0.1, color: TERT, tip: TERT_T, tipFrac: 0.2, lift: 0.02 + 0.001 * i, pointed: 0.3, ns: 7 });
  }
  // 覆羽三排：帶淡色端斑，呈鱗片狀（大 → 中 → 小，越上越短）
  const row = (z: number, x0: number, n: number, len: number, wid: number, c: number, t: number, frac: number, lift: number) => {
    for (let i = 0; i < n; i++) {
      const stagger = (i % 2) * 0.006;
      o.push({ a: x0 - i * 0.03, b: z - stagger, ang: (187 + i * 0.3) * DEG, len: len - i * 0.003, wid, color: c, tip: t, tipFrac: frac, lift: lift + 0.0005 * i, pointed: 0.05, ns: 5 });
    }
  };
  row(0.262, 0.13, 9, 0.17, 0.085, GCOV, GCOV_T, 0.26, 0.03);
  row(0.3, 0.14, 9, 0.135, 0.08, MCOV, MCOV_T, 0.28, 0.038);
  row(0.335, 0.135, 8, 0.105, 0.075, LCOV, LCOV_T, 0.3, 0.046);
  return o;
}

/** 展開的翅膀：以肩關節為原點，沿 ±y 向外（平面座標 = 俯視 x, 外伸距離） */
function spreadSpecs(): FeatherSpec[] {
  const o: FeatherSpec[] = [];
  const secLen = [0.2, 0.23, 0.26, 0.28, 0.285, 0.29, 0.29, 0.285, 0.28];
  const priLen = [0.3, 0.32, 0.34, 0.355, 0.365, 0.365, 0.35, 0.33, 0.29];
  // 次級飛羽（沿前臂），疊上大覆羽、中覆羽
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const a = lerp(-0.01, 0.07, t);
    const b = lerp(0.02, 0.26, t);
    const ang = lerp(180, 164, t) * DEG;
    o.push({ a, b, ang, len: secLen[i], wid: 0.1, color: SEC, tip: SEC_T, tipFrac: 0.1, lift: 0.0, pointed: 0.1, ns: 6 });
    o.push({ a: a + 0.012, b, ang, len: secLen[i] * 0.55, wid: 0.09, color: GCOV, tip: GCOV_T, tipFrac: 0.28, lift: 0.008, pointed: 0.05, ns: 5 });
    o.push({ a: a + 0.035, b, ang, len: secLen[i] * 0.36, wid: 0.082, color: MCOV, tip: MCOV_T, tipFrac: 0.3, lift: 0.014, pointed: 0.05, ns: 4 });
  }
  // 初級飛羽（沿手部，扇形展開，端部圓潤）
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const a = lerp(0.07, 0.1, t);
    const b = lerp(0.26, 0.34, t);
    const ang = lerp(152, 110, t) * DEG;
    o.push({ a, b, ang, len: priLen[i], wid: 0.078, color: PRIM, tip: PRIM_T, tipFrac: 0.16, lift: 0.002 + 0.0005 * i, pointed: 0.3, ns: 6 });
    o.push({ a: a + 0.012, b, ang, len: priLen[i] * 0.4, wid: 0.07, color: GCOV, tip: GCOV_T, tipFrac: 0.3, lift: 0.01, pointed: 0.05, ns: 4 });
  }
  // 小覆羽：翅膀前緣一排，帶藍灰色調
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    o.push({ a: lerp(0.04, 0.14, t), b: lerp(0.03, 0.3, t), ang: lerp(176, 140, t) * DEG, len: 0.1, wid: 0.07, color: LCOV, tip: LCOV_T, tipFrac: 0.3, lift: 0.02, pointed: 0.05, ns: 4 });
  }
  // 小翼羽
  for (let i = 0; i < 3; i++) {
    o.push({ a: 0.11 + i * 0.004, b: 0.3 + i * 0.012, ang: (128 - i * 8) * DEG, len: 0.08 - i * 0.008, wid: 0.034, color: PRIM, tip: PRIM_T, tipFrac: 0.2, lift: 0.024, pointed: 0.5, ns: 4 });
  }
  return o;
}

export function buildSpottedDove(root: THREE.Group): { rig: BirdRig; hipZ: number } {
  const hipZ = HIP_Z;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  /* —— 雙腿與腳趾（貼地不動，掛在 root） —— */
  root.add(makeMesh(built("legs", (a) => fillLegs(a, null)), "body", true));
  root.add(makeMesh(built("claws", (a) => fillLegs(null, a)), "body", true));

  /* —— 身體樞紐（髖關節） —— */
  const body = new THREE.Group();
  body.position.set(0.02, 0, hipZ);
  root.add(body);

  /* —— 軀幹與頸部 —— */
  body.add(
    makeMesh(
      built("torso", (torso) => {
        torso.add(surf(56, 32, true, (u, v) => torsoPt(u, v * Math.PI * 2), (u, v) => torsoColor(u, v * Math.PI * 2)), null);
        // 脛部羽毛（褲子）
        for (const side of [-1, 1]) {
          const m = new THREE.Matrix4().compose(V(0.0, side * 0.12, -0.02), new THREE.Quaternion(), V(0.07, 0.046, 0.045));
          torso.add(new THREE.SphereGeometry(1, 16, 12), C_FLANK, m);
        }
        // 頸部本體：前面粉、側後偏灰
        torso.add(
          surf(8, 20, true, (u, v) => neckPt(u, v * Math.PI * 2), (_u, v) => {
            const f = 0.5 + 0.5 * Math.cos(v * Math.PI * 2);
            return mixHex(0x9b8d89, 0xd0aba1, smoothstep(0.35, 0.85, f));
          }),
          null
        );
      }),
      "body"
    )
  );

  /* —— 黑色頸斑＋白色珍珠點 —— */
  body.add(
    makeMesh(
      built("collar", (collar) => {
        // 前方喉部留白，整體為中間寬、兩端收的月牙形
        const GAP = 0.8;
        const UC = 0.66; // 頸斑中心（沿頸軸）
        const HH = 0.3; // 頸斑半高
        const aOf = (v: number) => lerp(GAP, Math.PI * 2 - GAP, v);
        const lens = (v: number) => 0.3 + 0.7 * Math.pow(Math.sin(Math.PI * v), 0.7);
        collar.add(surf(6, 24, false, (u, v) => neckPt(UC + (u * 2 - 1) * HH * lens(v), aOf(v), 0.008)), 0x1f1a19);

        const spotGeo = new THREE.CircleGeometry(1, 12);
        [-0.8, -0.4, 0, 0.4, 0.8].forEach((t, r) => {
          const n = 15;
          for (let k = 0; k < n; k++) {
            const v = (k + 0.5 + (r % 2) * 0.5) / (n + 0.5);
            if (v < 0.03 || v > 0.97) continue;
            const u = UC + t * HH * lens(v) * 0.92;
            const a = aOf(v);
            const rad = neckR(u) + 0.0105;
            const nrm = N_FRONT.clone().multiplyScalar(Math.cos(a)).addScaledVector(N_SIDE, Math.sin(a)).normalize();
            const pos = NP0.clone().addScaledVector(N_AXIS, u * N_LEN).addScaledVector(nrm, rad);
            const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), nrm);
            const sz = 0.0115 - 0.0008 * Math.abs(t) + 0.0007 * Math.sin(k * 2.3);
            collar.add(spotGeo, 0xf4f0ea, new THREE.Matrix4().compose(pos, q, V(sz, sz, sz)));
          }
        });
      }),
      "body"
    )
  );

  /* —— 尾羽、上下尾覆羽 —— */
  body.add(
    makeMesh(
      built("tail", (tail) => {
        const TZ = 0.125;
        const tailMap: Mapper = (a, b, lift) => [a, b, TZ - 0.17 * Math.max(0, -a - 0.3) - 0.3 * b * b + lift];
        for (const side of [-1, 1]) {
          // 12 枚尾羽：中央最長、往外漸短；外側三對黑色帶白端斑
          for (let i = 0; i < 6; i++) {
            const outer = i >= 2;
            tail.add(
              featherGeo(
                {
                  a: -0.3,
                  b: side * (0.012 + 0.01 * i),
                  ang: Math.PI - side * i * 0.062,
                  len: 0.45 - 0.03 * i,
                  wid: 0.084,
                  color: i === 0 ? 0x5f4e46 : i === 1 ? 0x4b403b : 0x2b2624,
                  tip: outer ? 0xf2eee7 : 0x74625a,
                  tipFrac: outer ? 0.4 - 0.025 * (i - 2) : 0.14,
                  lift: 0.004 * (5 - i),
                  pointed: 0.1,
                  ns: 7,
                  nv: 2,
                },
                tailMap
              ),
              null
            );
          }
          // 上尾覆羽：褐灰色，蓋住尾根
          for (let i = 0; i < 5; i++) {
            tail.add(
              featherGeo(
                { a: -0.2, b: side * (0.02 + 0.03 * i), ang: Math.PI - side * i * 0.1, len: 0.2 - 0.012 * i, wid: 0.075, color: 0x7d6c64, tip: 0xa89a90, tipFrac: 0.2, lift: 0.03 - 0.002 * i, pointed: 0.1, ns: 5 },
                tailMap
              ),
              null
            );
          }
          // 下尾覆羽：近白
          for (let i = 0; i < 4; i++) {
            tail.add(
              featherGeo(
                { a: -0.26, b: side * (0.015 + 0.035 * i), ang: Math.PI - side * i * 0.12, len: 0.17 - 0.015 * i, wid: 0.07, color: 0xece3d9, tip: 0xfaf6f0, tipFrac: 0.3, lift: -0.026 + 0.001 * i, pointed: 0.1, ns: 5 },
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
      built("head", (h) => {
        h.add(surf(28, 22, true, (u, v) => headShape(u, v * Math.PI * 2).p, (u, v) => headColor(u, v * Math.PI * 2)), null);
        // 頸頂接頭的過渡（隨頭轉動，避免轉頭時露縫）
        h.add(new THREE.SphereGeometry(1, 14, 10), 0xb9a199, new THREE.Matrix4().compose(V(-0.01, 0, 0.0), new THREE.Quaternion(), V(0.105, 0.098, 0.1)));
      }),
      "head"
    )
  );

  // 喙＋蠟膜＋鼻孔
  head.add(
    makeMesh(
      built("beak", (beak) => {
        const bo = V(HC[0] + 0.115, 0, HC[2] - 0.004);
        const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(bo.x + x, bo.y + y, bo.z + z);
        beak.add(beakGeo(0.175, 0.034, 0.03, 0.0, 0.016), 0x4a403d, at(0, 0, 0));
        beak.add(beakGeo(0.155, 0.027, 0.019, -0.026, 0.006), 0x5a4e4a, at(0, 0, 0));
        beak.add(new THREE.SphereGeometry(1, 12, 8), 0x9a8b84, new THREE.Matrix4().compose(V(bo.x + 0.034, 0, bo.z + 0.022), new THREE.Quaternion(), V(0.044, 0.028, 0.013)));
        for (const side of [-1, 1]) {
          beak.add(new THREE.SphereGeometry(1, 6, 4), 0x2a2322, new THREE.Matrix4().compose(V(bo.x + 0.04, side * 0.026, bo.z + 0.024), new THREE.Quaternion(), V(0.012, 0.004, 0.004)));
        }
      }),
      "head",
      true
    )
  );

  // 眼睛：灰白眼圈＋橘紅虹膜＋瞳孔，另加高光小球
  head.add(
    makeMesh(
      built("eyes", (eyes) => {
        for (const side of [-1, 1]) {
          const { center, n, q } = eyeFrame(side);
          const place = (off: number, sx: number, sy: number, sz: number) =>
            new THREE.Matrix4().compose(center.clone().addScaledVector(n, off), q, V(sx, sy, sz));
          eyes.add(new THREE.TorusGeometry(1, 0.2, 6, 20), 0xdccfc6, place(0.002, 0.03, 0.03, 0.03));
          eyes.add(new THREE.SphereGeometry(1, 14, 10), 0xe0642a, place(0.0, 0.0245, 0.0245, 0.011));
          eyes.add(new THREE.SphereGeometry(1, 12, 8), 0x0d0b0b, place(0.006, 0.0135, 0.0135, 0.006));
        }
      }),
      "head",
      true
    )
  );
  const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const side of [-1, 1]) {
    const { center, n } = eyeFrame(side);
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 6, 5), glintM);
    g.position.copy(center.clone().addScaledVector(n, 0.0105).add(V(0.004, side * -0.001, 0.006)));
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
        built(`wing${side}-folded`, (acc) => {
          const foldMap: Mapper = (x, z, lift) => [x - PX, side * (halfWidthAt(x, z) + lift - PY), z - PZ];
          for (const f of foldedSpecs()) acc.add(featherGeo(f, foldMap), null);
        }),
        "wing"
      )
    );

    const spread = new THREE.Group();
    spread.rotation.x = side * 0.2; // 微微上揚的上反角
    spread.add(
      makeMesh(
        built(`wing${side}-spread`, (acc) => {
          const spreadMap: Mapper = (a, b, lift) => [a, side * b, lift - 0.12 * b * b];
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