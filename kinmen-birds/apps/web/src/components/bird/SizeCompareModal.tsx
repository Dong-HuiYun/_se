import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { BirdDto } from "@kinmen/shared";
import { animateBird, buildBirdModel, disposeModel } from "../three/birdModel";

// 34 種金門鳥類真實體長（公分，喙尖至尾端）
const BIRD_LENGTH_CM: Record<string, number> = {
  "fork-tailed-sunbird": 10,
  "eurasian-tree-sparrow": 14,
  "daurian-redstart": 14,
  "kentish-plover": 16,
  "barn-swallow": 17,
  "light-vented-bulbul": 19,
  "white-wagtail": 19,
  "chinese-grosbeak": 19,
  "oriental-magpie-robin": 20,
  "red-collared-dove": 23,
  "long-tailed-shrike": 25,
  "crested-myna": 26,
  "little-grebe": 27,
  "eurasian-hoopoe": 28,
  "white-throated-kingfisher": 28,
  "pied-kingfisher": 28,
  "chinese-blackbird": 29,
  "blue-tailed-bee-eater": 30,
  "spotted-dove": 30,
  "blue-whistling-thrush": 33,
  "black-winged-stilt": 37,
  "eurasian-oystercatcher": 43,
  "oriental-magpie": 45,
  "chinese-pond-heron": 46,
  "great-crested-grebe": 48,
  "collared-crow": 50,
  "greater-coucal": 50,
  "eastern-spot-billed-duck": 58,
  "osprey": 58,
  "little-egret": 60,
  "black-kite": 62,
  "black-faced-spoonbill": 76,
  "great-cormorant": 85,
  "grey-heron": 95,
};

const PRESETS = [
  { label: "🤯 最大 vs 最小", a: "grey-heron", b: "fork-tailed-sunbird" },
  { label: "🦅 兩大猛禽", a: "black-kite", b: "osprey" },
  { label: "🤍 濕地白羽雙星", a: "black-faced-spoonbill", b: "little-egret" },
  { label: "🐦 鄰家對決", a: "eurasian-hoopoe", b: "eurasian-tree-sparrow" },
];

const getCm = (slug: string) => BIRD_LENGTH_CM[slug] ?? 25;

interface Props {
  birds: BirdDto[];
  onClose: () => void;
}

export default function SizeCompareModal({ birds, onClose }: Props) {
  const [slugA, setSlugA] = useState("grey-heron");
  const [slugB, setSlugB] = useState("fork-tailed-sunbird");
  const flapRef = useRef<{ active: boolean; start: number }>({ active: false, start: 0 });
  const mountRef = useRef<HTMLDivElement>(null);

  const sortedBirds = useMemo(
    () => [...birds].sort((a, b) => getCm(b.slug) - getCm(a.slug)),
    [birds]
  );

  const birdA = birds.find((b) => b.slug === slugA) ?? birds[0];
  const birdB = birds.find((b) => b.slug === slugB) ?? birds[1] ?? birds[0];
  const cmA = birdA ? getCm(birdA.slug) : 30;
  const cmB = birdB ? getCm(birdB.slug) : 20;
  const ratioText =
    cmA >= cmB
      ? `${birdA?.nameZh} 約是 ${birdB?.nameZh} 的 ${(cmA / cmB).toFixed(1)} 倍大！`
      : `${birdB?.nameZh} 約是 ${birdA?.nameZh} 的 ${(cmB / cmA).toFixed(1)} 倍大！`;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !birdA || !birdB) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1324);

    const w = container.clientWidth || 400;
    const h = container.clientHeight || 300;
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.05, 80);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI * 0.51;

    scene.add(new THREE.AmbientLight(0xffffff, 1.15));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.7);
    rim.position.set(-4, 3, -3);
    scene.add(rim);

    // 1 Three.js 單位 = 30 公分
    const CM_PER_UNIT = 30;
    const maxUnits = Math.max(cmA, cmB, 24) / CM_PER_UNIT;

    // 地面與背景刻度線（每 30cm 一條線）
    const envGroup = new THREE.Group();
    scene.add(envGroup);

    const floorW = Math.max(4.5, (cmA + cmB) / CM_PER_UNIT + 2.2);
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(floorW, 0.08, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
    );
    floor.position.y = -0.04;
    envGroup.add(floor);

    for (const markCm of [15, 30, 60, 90]) {
      if (markCm > Math.max(cmA, cmB) + 25) continue;
      const y = markCm / CM_PER_UNIT;
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(floorW * 0.92, 0.008, 0.008),
        new THREE.MeshBasicMaterial({ color: markCm === 15 ? 0x38bdf8 : 0x475569 })
      );
      line.position.set(0, y, -0.75);
      envGroup.add(line);
    }

    // 中央比例尺：15 公分智慧型手機模型
    const phoneGroup = new THREE.Group();
    const phoneH = 15 / CM_PER_UNIT; // 0.5 單位
    const phoneW = 7.3 / CM_PER_UNIT;
    const phoneBody = new THREE.Mesh(
      new THREE.BoxGeometry(phoneW, phoneH, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.4 })
    );
    phoneBody.position.y = phoneH / 2;
    const phoneScreen = new THREE.Mesh(
      new THREE.BoxGeometry(phoneW * 0.88, phoneH * 0.88, 0.034),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
    );
    phoneScreen.position.y = phoneH / 2;
    phoneGroup.add(phoneBody, phoneScreen);
    envGroup.add(phoneGroup);

    // 依真實體長建立並等比例縮放兩隻鳥
    const spawnScaledBird = (slug: string, lenCm: number) => {
      const holder = new THREE.Group();
      holder.rotation.x = -Math.PI / 2;
      const mesh = buildBirdModel(slug, 1);
      const box = new THREE.Box3().setFromObject(mesh);
      const size = box.getSize(new THREE.Vector3());
      const modelSpan = Math.max(size.x, size.z, 0.5);
      const targetUnits = lenCm / CM_PER_UNIT;
      const scale = targetUnits / modelSpan;
      mesh.scale.setScalar(scale);
      holder.add(mesh);
      return { holder, mesh, widthUnits: size.x * scale };
    };

    const left = spawnScaledBird(birdA.slug, cmA);
    const right = spawnScaledBird(birdB.slug, cmB);

    left.holder.position.x = -(0.34 + left.widthUnits * 0.52);
    left.mesh.rotation.z = -0.42; // 面向中央偏鏡頭
    right.holder.position.x = 0.34 + right.widthUnits * 0.52;
    right.mesh.rotation.z = Math.PI + 0.42; // 與左鳥相對

    scene.add(left.holder, right.holder);

    // 依最大鳥隻自動調整攝影機距離，小鳥可看特寫、大鳥不切頂
    const dist = Math.max(1.8, maxUnits * 2.1 + 1.0);
    camera.position.set(0, Math.max(0.55, maxUnits * 0.55), dist);
    controls.target.set(0, Math.max(0.25, maxUnits * 0.38), 0);
    controls.minDistance = 0.8;
    controls.maxDistance = 12;

    const onResize = () => {
      const nw = container.clientWidth || 400;
      const nh = container.clientHeight || 300;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const t = performance.now() / 1000;
      let act: "idle" | "flap" = "idle";
      let prog = 0;
      if (flapRef.current.active) {
        prog = (t - flapRef.current.start) / 1.4;
        if (prog >= 1) {
          flapRef.current.active = false;
          prog = 0;
        } else {
          act = "flap";
        }
      }

      const liftA = animateBird(left.mesh, act, prog, t);
      const liftB = animateBird(right.mesh, act, prog, t + 1.1);
      left.mesh.position.z = liftA * 0.6;
      right.mesh.position.z = liftB * 0.6;

      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      disposeModel(envGroup);
      disposeModel(left.holder);
      disposeModel(right.holder);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [birdA, birdB, cmA, cmB]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92dvh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">📏 金門鳥類真實體型 PK 擂台</h2>
            <p className="text-xs text-slate-400">中間藍色為 15 公分智慧型手機比例尺，可拖曳旋轉縮放</p>
          </div>
          <button type="button" onClick={onClose} className="px-2 text-slate-400 hover:text-white" aria-label="關閉">
            ✕
          </button>
        </div>

        {/* 快捷對決預設 */}
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setSlugA(p.a);
                setSlugB(p.b);
              }}
              className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-amber-500 hover:text-slate-950"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <div ref={mountRef} className="h-64 w-full cursor-grab overflow-hidden rounded-xl border border-slate-800 active:cursor-grabbing" />
          <div className="pointer-events-none absolute inset-x-3 top-2.5 flex items-center justify-between text-xs font-bold">
            <span className="rounded-lg bg-slate-950/80 px-2.5 py-1 text-emerald-300">
              {birdA?.nameZh} · {cmA} cm
            </span>
            <span className="rounded-full bg-sky-900/90 px-2 py-0.5 text-[10px] text-sky-200">
              📱 15 cm
            </span>
            <span className="rounded-lg bg-slate-950/80 px-2.5 py-1 text-amber-300">
              {birdB?.nameZh} · {cmB} cm
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              flapRef.current = { active: true, start: performance.now() / 1000 };
            }}
            className="absolute bottom-2.5 right-2.5 rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-slate-950 shadow hover:bg-amber-400"
          >
            🪽 一起拍翅
          </button>
        </div>

        <p className="rounded-xl bg-slate-800/80 px-3 py-2 text-center text-xs font-semibold text-amber-200">
          {ratioText}
        </p>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="space-y-1">
            <span className="text-emerald-300">左側選手</span>
            <select
              value={slugA}
              onChange={(e) => setSlugA(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 outline-none focus:border-emerald-500"
            >
              {sortedBirds.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.nameZh}（約 {getCm(b.slug)} cm）
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-amber-300">右側選手</span>
            <select
              value={slugB}
              onChange={(e) => setSlugB(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 outline-none focus:border-amber-500"
            >
              {sortedBirds.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.nameZh}（約 {getCm(b.slug)} cm）
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}