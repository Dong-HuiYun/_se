import * as THREE from "three";
import { buildSpottedDove } from "./spottedDove";
import { buildLongTailedShrike } from "./longTailedShrike";
import { buildOrientalMagpieRobin } from "./orientalMagpieRobin";
import { buildOrientalMagpie } from "./orientalMagpie";
import { buildCollaredCrow } from "./collaredCrow";
import { buildWhiteThroatedKingfisher } from "./whiteThroatedKingfisher";
import { buildBlueTailedBeeEater } from "./blueTailedBeeEater";
import { buildLightVentedBulbul } from "./lightVentedBulbul";
import { buildChineseBlackbird } from "./chineseBlackbird";
import { buildGreatCormorant } from "./greatCormorant";
import { buildGreaterCoucal } from "./greaterCoucal";
import { buildChineseGrosbeak } from "./chineseGrosbeak";
import { buildDaurianRedstart } from "./daurianRedstart";
import { buildOsprey } from "./osprey";
import { buildBlackKite } from "./blackKite";
import { buildEurasianOystercatcher } from "./eurasianOystercatcher";
import { buildLittleEgret } from "./littleEgret";
import { buildWhiteWagtail } from "./whiteWagtail";
import { buildRedCollaredDove } from "./redCollaredDove";
import { buildEasternSpotBilledDuck } from "./easternSpotBilledDuck";
import { buildForkTailedSunbird } from "./forkTailedSunbird";
import { buildGreyHeron } from "./greyHeron";
import { buildChinesePondHeron } from "./chinesePondHeron";
import { buildBlackWingedStilt } from "./blackWingedStilt";
import { buildPiedKingfisher } from "./piedKingfisher";
import { buildBlueWhistlingThrush } from "./blueWhistlingThrush";
import { buildEurasianTreeSparrow } from "./eurasianTreeSparrow";
import { buildKentishPlover } from "./kentishPlover";
import { buildGreatCrestedGrebe } from "./greatCrestedGrebe";
import { buildBlackFacedSpoonbill } from "./blackFacedSpoonbill";
import { buildLittleGrebe } from "./littleGrebe";
import { buildBarnSwallow } from "./barnSwallow";
import { buildEurasianHoopoe } from "./eurasianHoopoe";
import { buildCrestedMyna } from "./crestedMyna";

export type BirdAction = "idle" | "fly" | "nod" | "flap" | "peck";

/** 有「收翅／展翅」兩組幾何的鳥（珠頸斑鳩、棕背伯勞、鵲鴝、喜鵲、玉頸鴉、白胸翡翠、栗喉蜂虎）；animateBird 會依動作切換顯示 */
export interface WingPose {
  folded: THREE.Object3D;
  spread: THREE.Object3D;
}

export interface BirdRig {
  body: THREE.Group;
  head: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  leftPose?: WingPose;
  rightPose?: WingPose;
}

interface Style {
  body: number;
  belly?: number;
  throat?: number;
  head: number;
  wing: number;
  wingBar?: number;
  tailColor?: number;
  beak: number;
  beakTip?: number;
  leg: number;
  legLen: number;
  beakLen: number;
  tailLen: number;
  neck: number;
  wingSpan?: number;
  bodyScale?: [number, number, number];
  flatBeak?: boolean;
  hookBeak?: boolean;
  thickBeak?: boolean;
  forkTail?: boolean;
  eyeMask?: boolean;
  crest?: number;
  ring?: number;
}

// 全部 34 種金門常見鳥類的真實羽色與體型特徵
const STYLES: Record<string, Style> = {
  "eurasian-hoopoe": {
    body: 0xd9965b, belly: 0xebd0b5, head: 0xd9965b, wing: 0x1e1e20, wingBar: 0xf4f4f0,
    beak: 0x2a2a2a, leg: 0x5c5550, legLen: 0.11, beakLen: 0.42, tailLen: 0.34, neck: 0.02, crest: 0xd47a34,
  },
  "crested-myna": {
    body: 0x20232a, belly: 0x262930, head: 0x1a1c22, wing: 0x1d2026, wingBar: 0xf4f4f0,
    beak: 0xe6cf75, leg: 0xd99b26, legLen: 0.12, beakLen: 0.2, tailLen: 0.3, neck: 0, crest: 0x181a1f,
  },
  "long-tailed-shrike": {
    body: 0xc86432, belly: 0xf3ede2, head: 0x7c858e, wing: 0x26262a, wingBar: 0xf3ede2, tailColor: 0x1f2024,
    beak: 0x1f2024, leg: 0x2a2a2e, legLen: 0.12, beakLen: 0.22, tailLen: 0.54, neck: 0, eyeMask: true, hookBeak: true,
  },
  "oriental-magpie-robin": {
    body: 0x181b22, belly: 0xf4f4f2, head: 0x181b22, wing: 0x181b22, wingBar: 0xf4f4f2,
    beak: 0x1e1e22, leg: 0x2b2b30, legLen: 0.11, beakLen: 0.2, tailLen: 0.42, neck: 0,
  },
  "oriental-magpie": {
    body: 0x171d28, belly: 0xf5f5f5, head: 0x171d28, wing: 0x182232, wingBar: 0xf5f5f5,
    beak: 0x1e1e22, leg: 0x26262a, legLen: 0.14, beakLen: 0.26, tailLen: 0.62, neck: 0.02,
  },
  "collared-crow": {
    body: 0x1c1e22, belly: 0x1c1e22, head: 0x191b1f, wing: 0x23262c,
    beak: 0x222226, leg: 0x242428, legLen: 0.14, beakLen: 0.3, tailLen: 0.36, neck: 0.04, ring: 0xf4f4f2,
  },
  "white-throated-kingfisher": {
    body: 0x0ea5e9, belly: 0x8a3318, throat: 0xf8fafc, head: 0x7c2d12, wing: 0x0284c7, wingBar: 0x7dd3fc,
    beak: 0xdc2626, leg: 0xb91c1c, legLen: 0.06, beakLen: 0.4, tailLen: 0.28, neck: 0,
  },
  "blue-tailed-bee-eater": {
    body: 0x2fa88a, belly: 0x62c29d, throat: 0xb5532a, head: 0x34a87e, wing: 0x25947a, tailColor: 0x2f6fd0,
    beak: 0x161618, leg: 0x3f3f46, legLen: 0.05, beakLen: 0.32, tailLen: 0.52, neck: 0, eyeMask: true,
  },
  "light-vented-bulbul": {
    body: 0x6b7c3e, belly: 0xe5e7de, throat: 0xf4f4f0, head: 0x1e2024, wing: 0x5d6e34,
    beak: 0x262626, leg: 0x333336, legLen: 0.09, beakLen: 0.17, tailLen: 0.34, neck: 0, crest: 0xf4f4f2,
  },
  "chinese-blackbird": {
    body: 0x1b1d22, belly: 0x22252b, head: 0x181a1f, wing: 0x202329,
    beak: 0xf59e0b, leg: 0x3b352e, legLen: 0.11, beakLen: 0.21, tailLen: 0.36, neck: 0,
  },
  "great-cormorant": {
    body: 0x191d22, belly: 0x1f242a, throat: 0xe5e5dc, head: 0x191d22, wing: 0x283038,
    beak: 0xc2a86f, leg: 0x222222, legLen: 0.08, beakLen: 0.34, tailLen: 0.34, neck: 0.14, hookBeak: true,
  },
  "greater-coucal": {
    body: 0x1b1d22, belly: 0x1b1d22, head: 0x181a1f, wing: 0x9a3412,
    beak: 0x222226, leg: 0x2a2a2e, legLen: 0.13, beakLen: 0.28, tailLen: 0.6, neck: 0.02,
  },
  "chinese-grosbeak": {
    body: 0x8c7b6e, belly: 0xc9b09c, head: 0x1f242d, wing: 0x252830, wingBar: 0xf4f4f2,
    beak: 0xfacc15, leg: 0xb48a78, legLen: 0.09, beakLen: 0.22, tailLen: 0.3, neck: 0, thickBeak: true,
  },
  "daurian-redstart": {
    body: 0xe06324, belly: 0xeb7634, throat: 0x18181b, head: 0x9ca3af, wing: 0x27272a, wingBar: 0xf4f4f2,
    beak: 0x222226, leg: 0x2e2e32, legLen: 0.09, beakLen: 0.15, tailLen: 0.3, neck: 0,
  },
  "osprey": {
    body: 0x5c4330, belly: 0xf5f5f2, throat: 0xf5f5f2, head: 0xf4f4f0, wing: 0x4b3626,
    beak: 0x1f2024, leg: 0x94a3b8, legLen: 0.18, beakLen: 0.24, tailLen: 0.34, neck: 0.04, wingSpan: 1.25, hookBeak: true, eyeMask: true,
  },
  "black-kite": {
    body: 0x4f3827, belly: 0x624632, head: 0x5c4330, wing: 0x3f2c1e,
    beak: 0x27272a, leg: 0xd99b26, legLen: 0.16, beakLen: 0.24, tailLen: 0.42, neck: 0.02, wingSpan: 1.25, hookBeak: true, forkTail: true,
  },
  "eurasian-oystercatcher": {
    body: 0x1a1c20, belly: 0xf5f5f5, head: 0x1a1c20, wing: 0x1c1e22, wingBar: 0xf5f5f5,
    beak: 0xf97316, leg: 0xf472b6, legLen: 0.24, beakLen: 0.44, tailLen: 0.24, neck: 0.03,
  },
  "little-egret": {
    body: 0xf8fafc, belly: 0xffffff, head: 0xf8fafc, wing: 0xf1f5f9,
    beak: 0x1e293b, leg: 0x1e293b, legLen: 0.46, beakLen: 0.4, tailLen: 0.22, neck: 0.22, crest: 0xf8fafc,
  },
  "white-wagtail": {
    body: 0x52525b, belly: 0xf8fafc, throat: 0x18181b, head: 0xf4f4f2, wing: 0x27272a, wingBar: 0xf4f4f2,
    beak: 0x1f2024, leg: 0x27272a, legLen: 0.13, beakLen: 0.16, tailLen: 0.48, neck: 0,
  },
  "spotted-dove": {
    body: 0x9e857a, belly: 0xc2aba0, head: 0xa6948c, wing: 0x876f64,
    beak: 0x292524, leg: 0x9f4a54, legLen: 0.09, beakLen: 0.16, tailLen: 0.42, neck: 0.02, ring: 0x1e1e1e,
  },
  "red-collared-dove": {
    body: 0x9e473c, belly: 0xc79288, head: 0x7b8794, wing: 0x944035,
    beak: 0x27272a, leg: 0x7f3a42, legLen: 0.08, beakLen: 0.15, tailLen: 0.36, neck: 0.02, ring: 0x18181b,
  },
  "eastern-spot-billed-duck": {
    body: 0x6b5340, belly: 0x876c55, head: 0xc2b098, wing: 0x594433, wingBar: 0x2563eb,
    beak: 0x262626, beakTip: 0xfacc15, leg: 0xf97316, legLen: 0.06, beakLen: 0.28, tailLen: 0.22, neck: 0.06, flatBeak: true, eyeMask: true, bodyScale: [1.45, 0.95, 0.82],
  },
  "fork-tailed-sunbird": {
    body: 0x4d7c0f, belly: 0xeab308, throat: 0xdc2626, head: 0x15803d, wing: 0x365314,
    beak: 0x1f2024, leg: 0x27272a, legLen: 0.07, beakLen: 0.28, tailLen: 0.3, neck: 0, bodyScale: [1.15, 0.85, 0.85],
  },
  "grey-heron": {
    body: 0x7e8a97, belly: 0xe2e8f0, head: 0xf1f5f9, wing: 0x64748b,
    beak: 0xeab308, leg: 0x6b7280, legLen: 0.5, beakLen: 0.44, tailLen: 0.22, neck: 0.26, crest: 0x1e293b,
  },
  "chinese-pond-heron": {
    body: 0x334155, belly: 0xf8fafc, throat: 0x7c2d12, head: 0x7c2d12, wing: 0xf8fafc,
    beak: 0xeab308, beakTip: 0x18181b, leg: 0x84cc16, legLen: 0.38, beakLen: 0.36, tailLen: 0.2, neck: 0.16,
  },
  "black-winged-stilt": {
    body: 0xf8fafc, belly: 0xffffff, head: 0xf8fafc, wing: 0x18181b,
    beak: 0x18181b, leg: 0xf472b6, legLen: 0.6, beakLen: 0.38, tailLen: 0.2, neck: 0.12,
  },
  "pied-kingfisher": {
    body: 0xf4f4f0, belly: 0xf8fafc, head: 0x1f2937, wing: 0x27272a, wingBar: 0xf4f4f0,
    beak: 0x18181b, leg: 0x27272a, legLen: 0.06, beakLen: 0.42, tailLen: 0.3, neck: 0, crest: 0x1f2937,
  },
  "blue-whistling-thrush": {
    body: 0x1e294a, belly: 0x24325c, head: 0x1b2542, wing: 0x25386b,
    beak: 0xeab308, leg: 0x27272a, legLen: 0.17, beakLen: 0.26, tailLen: 0.38, neck: 0,
  },
  "eurasian-tree-sparrow": {
    body: 0x8b6748, belly: 0xe7e2d8, head: 0x8b4513, wing: 0x755438, wingBar: 0xf5f5f0,
    beak: 0x27272a, leg: 0xb48a78, legLen: 0.08, beakLen: 0.14, tailLen: 0.26, neck: 0, eyeMask: true, bodyScale: [1.15, 0.9, 0.9],
  },
  "kentish-plover": {
    body: 0x9c8266, belly: 0xf8fafc, head: 0xb89f80, wing: 0x8a7055,
    beak: 0x1f2937, leg: 0x4b5563, legLen: 0.22, beakLen: 0.18, tailLen: 0.2, neck: 0, ring: 0x1f2937,
  },
  "great-crested-grebe": {
    body: 0x5c4b3d, belly: 0xf8fafc, throat: 0xf8fafc, head: 0xf8fafc, wing: 0x4f4034,
    beak: 0xd97706, leg: 0x374151, legLen: 0.03, beakLen: 0.32, tailLen: 0.14, neck: 0.2, crest: 0xb45309, bodyScale: [1.45, 0.9, 0.8],
  },
  "black-faced-spoonbill": {
    body: 0xf8fafc, belly: 0xffffff, head: 0x1c1c1e, wing: 0xf1f5f9,
    beak: 0x27272a, leg: 0x18181b, legLen: 0.46, beakLen: 0.42, tailLen: 0.24, neck: 0.16, flatBeak: true,
  },
  "little-grebe": {
    body: 0x6b4c35, belly: 0x8c6b50, throat: 0x9a3412, head: 0x4a3525, wing: 0x5e422e, tailColor: 0xf1f5f9,
    beak: 0x27272a, leg: 0x374151, legLen: 0.03, beakLen: 0.16, tailLen: 0.12, neck: 0.04, bodyScale: [1.2, 0.98, 0.92],
  },
  "barn-swallow": {
    body: 0x1e3a5f, belly: 0xf5efe6, throat: 0xb91c1c, head: 0x1e3a5f, wing: 0x172554,
    beak: 0x18181b, leg: 0x27272a, legLen: 0.06, beakLen: 0.13, tailLen: 0.58, neck: 0, wingSpan: 1.15, forkTail: true,
  },
};

const BASE_STYLE: Style = {
  body: 0x888888, belly: 0xcccccc, head: 0x777777, wing: 0x666666, beak: 0x333333, leg: 0x333333,
  legLen: 0.1, beakLen: 0.2, tailLen: 0.3, neck: 0,
};

function fallbackStyle(slug: string): Style {
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = (h % 360) / 360;
  const hex = (lightness: number) => new THREE.Color().setHSL(hue, 0.45, lightness).getHex();
  return { ...BASE_STYLE, body: hex(0.45), belly: hex(0.75), head: hex(0.35), wing: hex(0.28) };
}

const featherMat = (color: number) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide });

const smoothMat = (color: number) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.08, side: THREE.DoubleSide });

/** 建立流線型曲線翅膀（原點位於肩關節 y=0） */
function createWingGeometry(side: 1 | -1, span: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0.20, 0);
  s.quadraticCurveTo(0.14, side * 0.24 * span, -0.22, side * 0.52 * span);
  s.quadraticCurveTo(-0.32, side * 0.28 * span, -0.24, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.011);
  return geo;
}

/** 建立翼帶色塊 */
function createWingBarGeometry(side: 1 | -1, span: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0.06, side * 0.08 * span);
  s.quadraticCurveTo(0.02, side * 0.24 * span, -0.14, side * 0.38 * span);
  s.lineTo(-0.20, side * 0.26 * span);
  s.quadraticCurveTo(-0.08, side * 0.14 * span, -0.04, side * 0.06 * span);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false });
  geo.translate(0, 0, 0.014);
  return geo;
}

/** 建立扇形尾羽或 V 字剪刀尾（原點位於尾根 x=0） */
function createTailGeometry(tailLen: number, fork: boolean): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.06);
  if (fork) {
    s.lineTo(-tailLen, 0.16);
    s.lineTo(-tailLen * 0.52, 0);
    s.lineTo(-tailLen, -0.16);
  } else {
    s.quadraticCurveTo(-tailLen * 0.6, 0.11, -tailLen, 0.13);
    s.quadraticCurveTo(-tailLen * 1.05, 0, -tailLen, -0.13);
    s.quadraticCurveTo(-tailLen * 0.6, -0.11, 0, -0.06);
  }
  s.lineTo(0, -0.06);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.009);
  return geo;
}

/**
 * 座標約定：+x = 鳥頭朝向、+y = 左側、+z = 向上。整體長度約 1 單位。
 * 根節點 userData.modelScale 由資料庫 birds.model_scale 提供；userData.rig 提供可動畫關節。
 */
export function buildBirdModel(slug: string, modelScale: number): THREE.Group {
  const s = STYLES[slug] ?? fallbackStyle(slug);
  const root = new THREE.Group();
  root.userData.modelScale = modelScale;

  // 珠頸斑鳩使用獨立的精細模型（spottedDove.ts）
  if (slug === "spotted-dove") {
    const { rig, hipZ } = buildSpottedDove(root);
    root.userData.rig = rig;
    root.userData.hipZ = hipZ;
    return root;
  }

  // 棕背伯勞使用獨立的精細模型（longTailedShrike.ts）
  if (slug === "long-tailed-shrike") {
    const { rig, hipZ } = buildLongTailedShrike(root);
    root.userData.rig = rig;
    root.userData.hipZ = hipZ;
    return root;
  }

  // 鵲鴝使用獨立的精細模型（orientalMagpieRobin.ts）
  if (slug === "oriental-magpie-robin") {
    const { rig, hipZ } = buildOrientalMagpieRobin(root);
    root.userData.rig = rig;
    root.userData.hipZ = hipZ;
    return root;
  }

  // 喜鵲使用獨立的精細模型（orientalMagpie.ts）
  if (slug === "oriental-magpie") {
    const { rig, hipZ } = buildOrientalMagpie(root);
    root.userData.rig = rig;
    root.userData.hipZ = hipZ;
    return root;
  }

  // 玉頸鴉／白胸翡翠／栗喉蜂虎使用獨立的精細模型
  const detailed: Record<string, typeof buildCollaredCrow> = {
    "collared-crow": buildCollaredCrow,
    "white-throated-kingfisher": buildWhiteThroatedKingfisher,
    "blue-tailed-bee-eater": buildBlueTailedBeeEater,
    "light-vented-bulbul": buildLightVentedBulbul,
    "chinese-blackbird": buildChineseBlackbird,
    "great-cormorant": buildGreatCormorant,
    "greater-coucal": buildGreaterCoucal,
    "chinese-grosbeak": buildChineseGrosbeak,
    "daurian-redstart": buildDaurianRedstart,
    osprey: buildOsprey,
    "black-kite": buildBlackKite,
    "eurasian-oystercatcher": buildEurasianOystercatcher,
    "little-egret": buildLittleEgret,
    "white-wagtail": buildWhiteWagtail,
    "red-collared-dove": buildRedCollaredDove,
    "eastern-spot-billed-duck": buildEasternSpotBilledDuck,
    "fork-tailed-sunbird": buildForkTailedSunbird,
    "grey-heron": buildGreyHeron,
    "chinese-pond-heron": buildChinesePondHeron,
    "black-winged-stilt": buildBlackWingedStilt,
    "pied-kingfisher": buildPiedKingfisher,
    "blue-whistling-thrush": buildBlueWhistlingThrush,
    "eurasian-tree-sparrow": buildEurasianTreeSparrow,
    "kentish-plover": buildKentishPlover,
    "great-crested-grebe": buildGreatCrestedGrebe,
    "black-faced-spoonbill": buildBlackFacedSpoonbill,
    "little-grebe": buildLittleGrebe,
    "barn-swallow": buildBarnSwallow,
    "eurasian-hoopoe": buildEurasianHoopoe,
    "crested-myna": buildCrestedMyna,
  };
  if (detailed[slug]) {
    const { rig, hipZ } = detailed[slug](root);
    root.userData.rig = rig;
    root.userData.hipZ = hipZ;
    return root;
  }

  const h = s.legLen;
  const add = (
    parent: THREE.Object3D,
    part: "body" | "head" | "wing",
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    rot: [number, number, number] = [0, 0, 0],
    scale?: [number, number, number]
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    if (scale) mesh.scale.set(...scale);
    mesh.userData.part = part;
    parent.add(mesh);
  };

  // 雙腿與三根張開的小腳爪（貼地不動）
  if (h > 0.02) {
    const legM = smoothMat(s.leg);
    for (const side of [-1, 1]) {
      const y = side * 0.095;
      add(root, "body", new THREE.CylinderGeometry(0.015, 0.012, h + 0.1, 8), legM, [0.02, y, (h + 0.1) / 2], [Math.PI / 2, 0, 0]);
      // 腳趾
      for (const ang of [-0.35, 0, 0.35]) {
        const len = 0.075;
        add(root, "body", new THREE.CylinderGeometry(0.006, 0.004, len, 6), legM, [0.02 + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5, 0.008], [0, 0, Math.PI / 2 + ang]);
      }
      add(root, "body", new THREE.CylinderGeometry(0.005, 0.004, 0.045, 6), legM, [-0.002, y, 0.008], [0, 0, Math.PI / 2]);
    }
  }

  // 身體樞紐（位於髖關節）
  const hipZ = h + 0.15;
  const body = new THREE.Group();
  body.position.set(0.02, 0, hipZ);
  root.add(body);

  const bScale = s.bodyScale ?? [1.35, 0.85, 0.85];
  add(body, "body", new THREE.SphereGeometry(0.3, 18, 14), featherMat(s.body), [-0.02, 0, h + 0.3 - hipZ], [0, 0, 0], bScale);

  // 淺色胸腹肚皮
  if (s.belly !== undefined) {
    add(
      body, "body", new THREE.SphereGeometry(0.28, 16, 12), featherMat(s.belly),
      [0.02, 0, h + 0.255 - hipZ], [0, 0, 0], [bScale[0] * 0.88, bScale[1] * 0.78, bScale[2] * 0.78]
    );
  }

  // 喉胸色塊（如白胸翡翠、栗喉蜂虎、太陽鳥）
  if (s.throat !== undefined) {
    add(body, "body", new THREE.SphereGeometry(0.145, 14, 12), featherMat(s.throat), [0.24, 0, h + 0.42 + s.neck * 0.35 - hipZ], [0, 0, 0], [0.95, 0.9, 1.05]);
  }

  // 頸部
  const headZ = h + 0.6 + s.neck;
  if (s.neck > 0) {
    add(body, "body", new THREE.CylinderGeometry(0.068, 0.095, 0.3 + s.neck, 12), featherMat(s.body), [0.31, 0, h + 0.55 + s.neck / 2 - hipZ], [Math.PI / 2, 0, 0]);
  }

  // 頸環
  if (s.ring !== undefined) {
    add(body, "body", new THREE.TorusGeometry(0.115, 0.024, 10, 20), featherMat(s.ring), [0.29, 0, h + 0.51 + s.neck / 2 - hipZ], [0, Math.PI / 2.4, 0]);
  }

  // 流線扇尾 / 分叉剪刀尾
  const tailGeo = createTailGeometry(s.tailLen, Boolean(s.forkTail));
  add(body, "body", tailGeo, featherMat(s.tailColor ?? s.wing), [-0.36, 0, h + 0.32 - hipZ], [0, -0.18, 0]);

  // 頭部樞紐
  const head = new THREE.Group();
  head.position.set(0.36, 0, headZ - 0.08 - hipZ);
  body.add(head);

  add(head, "head", new THREE.SphereGeometry(0.165, 16, 14), featherMat(s.head), [0.04, 0, 0.08]);

  // 過眼線 / 眼罩
  if (s.eyeMask) {
    for (const side of [-1, 1]) {
      add(head, "head", new THREE.BoxGeometry(0.18, 0.04, 0.055), featherMat(0x161618), [0.09, side * 0.11, 0.10]);
    }
  }

  // 鳥喙
  const beakX = 0.42 + 0.12 + s.beakLen / 2 - 0.38;
  const beakRadius = s.thickBeak ? 0.065 : 0.045;
  if (s.flatBeak) {
    add(head, "head", new THREE.BoxGeometry(s.beakLen, 0.1, 0.024), smoothMat(s.beak), [beakX, 0, 0.06]);
    if (s.beakTip !== undefined) {
      add(head, "head", new THREE.BoxGeometry(0.06, 0.095, 0.026), smoothMat(s.beakTip), [beakX + s.beakLen / 2 - 0.025, 0, 0.06]);
    }
  } else {
    add(head, "head", new THREE.ConeGeometry(beakRadius, s.beakLen, 12), smoothMat(s.beak), [beakX, 0, 0.06], [0, 0, -Math.PI / 2]);
    if (s.beakTip !== undefined) {
      add(head, "head", new THREE.ConeGeometry(beakRadius * 0.45, 0.08, 10), smoothMat(s.beakTip), [beakX + s.beakLen * 0.35, 0, 0.06], [0, 0, -Math.PI / 2]);
    }
    if (s.hookBeak) {
      add(head, "head", new THREE.ConeGeometry(0.024, 0.06, 8), smoothMat(s.beak), [beakX + s.beakLen / 2 - 0.01, 0, 0.04], [0, Math.PI, 0]);
    }
  }

  // 冠羽（戴勝多羽片扇形冠羽 / 其他單冠）
  if (s.crest !== undefined) {
    if (slug === "eurasian-hoopoe") {
      for (const a of [-0.35, 0, 0.35, 0.7]) {
        add(head, "head", new THREE.ConeGeometry(0.036, 0.25, 6), featherMat(s.crest), [-0.01 - a * 0.05, 0, 0.24], [Math.PI / 2, 0.25 + a, 0]);
      }
    } else {
      add(head, "head", new THREE.ConeGeometry(0.055, 0.26, 8), featherMat(s.crest), [-0.03, 0, 0.25], [Math.PI / 2, 0.55, 0]);
    }
  }

  // 閃亮小眼睛
  const eyeM = smoothMat(0x101012);
  const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const side of [-1, 1]) {
    add(head, "head", new THREE.SphereGeometry(0.026, 10, 10), eyeM, [0.125, side * 0.115, 0.12]);
    add(head, "head", new THREE.SphereGeometry(0.009, 6, 6), glintM, [0.144, side * 0.122, 0.13]);
  }

  // 流線型左右翅膀樞紐（位於肩關節）
  const span = s.wingSpan ?? 1;
  const makeWing = (side: 1 | -1) => {
    const wing = new THREE.Group();
    wing.position.set(0.0, side * 0.15, h + 0.42 - hipZ);
    const wingMesh = new THREE.Group();
    wingMesh.rotation.set(side * 0.32, 0, 0);
    add(wingMesh, "wing", createWingGeometry(side, span), featherMat(s.wing), [0, 0, 0]);
    if (s.wingBar !== undefined) {
      add(wingMesh, "wing", createWingBarGeometry(side, span), featherMat(s.wingBar), [0, 0, 0]);
    }
    wing.add(wingMesh);
    body.add(wing);
    return wing;
  };
  const leftWing = makeWing(1);
  const rightWing = makeWing(-1);

  root.userData.rig = { body, head, leftWing, rightWing } satisfies BirdRig;
  root.userData.hipZ = hipZ;
  return root;
}

const smooth01 = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/** 依動作與進度 (0~1) 更新關節與局部高度，回傳額外上升高度 (flyOffset) */
export function animateBird(root: THREE.Group, action: BirdAction, progress: number, timeSec: number): number {
  const rig = root.userData.rig as BirdRig | undefined;
  const hipZ = (root.userData.hipZ as number) ?? 0.25;
  if (!rig) return 0;

  rig.body.position.set(0.02, 0, hipZ);
  rig.body.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.leftWing.rotation.set(0, 0, 0);
  rig.rightWing.rotation.set(0, 0, 0);

  // 收翅 / 展翅切換：飛行與拍翅時展開（起落時有展開／收攏的過渡），其餘動作維持收翅
  if (rig.leftPose || rig.rightPose) {
    let unfurl = 0;
    if (action === "fly" || action === "flap") {
      unfurl = Math.min(smooth01(progress / 0.1), 1 - smooth01((progress - 0.9) / 0.1));
    }
    for (const pose of [rig.leftPose, rig.rightPose]) {
      if (!pose) continue;
      pose.folded.visible = unfurl < 0.3;
      pose.spread.visible = unfurl > 0.05;
      pose.spread.scale.y = 0.3 + 0.7 * unfurl;
    }
  }

  if (action === "idle") {
    rig.head.rotation.z = Math.sin(timeSec * 1.4) * 0.18;
    rig.head.rotation.y = Math.sin(timeSec * 2.2) * 0.06;
    const breath = Math.sin(timeSec * 2.5) * 0.05;
    rig.leftWing.rotation.x = breath;
    rig.rightWing.rotation.x = -breath;
    return 0;
  }

  if (action === "fly") {
    const arc = Math.sin(progress * Math.PI);
    const flap = Math.sin(progress * Math.PI * 12) * 0.78;
    rig.leftWing.rotation.x = flap;
    rig.rightWing.rotation.x = -flap;
    rig.body.rotation.y = -0.15 * arc;
    rig.head.rotation.y = 0.18 * Math.sin(progress * Math.PI * 4);
    return arc * 1.3;
  }

  if (action === "flap") {
    const flap = Math.sin(progress * Math.PI * 8) * 0.85;
    rig.leftWing.rotation.x = flap;
    rig.rightWing.rotation.x = -flap;
    return Math.abs(Math.sin(progress * Math.PI * 2)) * 0.25;
  }

  if (action === "nod") {
    rig.head.rotation.y = -0.32 * Math.sin(progress * Math.PI * 3);
    rig.head.rotation.z = 0.25 * Math.sin(progress * Math.PI * 2);
    const flap = Math.sin(progress * Math.PI * 4) * 0.25;
    rig.leftWing.rotation.x = flap;
    rig.rightWing.rotation.x = -flap;
    return 0;
  }

  if (action === "peck") {
    const lean = Math.sin(Math.min(1, progress * 1.2) * Math.PI);
    rig.body.position.x = 0.02 + lean * 0.22;
    rig.body.rotation.y = lean * 0.42;
    const peckPulse = Math.max(0, Math.sin(progress * Math.PI * 6));
    rig.head.rotation.y = peckPulse * 0.72;
    rig.leftWing.rotation.x = peckPulse * 0.22;
    rig.rightWing.rotation.x = -peckPulse * 0.22;
    return 0;
  }

  return 0;
}

export function disposeModel(group: THREE.Group) {
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
      else (o.material as THREE.Material).dispose();
    }
  });
}