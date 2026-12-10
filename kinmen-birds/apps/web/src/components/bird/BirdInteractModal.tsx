import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { BirdDto, TimeOfDay } from "@kinmen/shared";
import { chatWithBird, mediaUrl } from "../../api/client";
import { animateBird, buildBirdModel, disposeModel, type BirdAction } from "../three/birdModel";
import PostcardStudioModal from "./PostcardStudioModal";
import { useBackClose } from "../../lib/useBackClose";

type ChatMsg = { role: "user" | "assistant"; content: string };
const CHAT_STORAGE_KEY = "kinmen-birds-chat-v1";

const SKY_PRESETS: Record<
  TimeOfDay,
  { label: string; bgWater: number; bgLand: number; ambColor: number; ambInt: number; keyColor: number; keyInt: number; rimColor: number }
> = {
  dawn:  { label: "🌄 晨", bgWater: 0x162238, bgLand: 0x1a2436, ambColor: 0xe0e7ff, ambInt: 1.0, keyColor: 0xfdba74, keyInt: 1.75, rimColor: 0x93c5fd },
  day:   { label: "☀️ 晝", bgWater: 0x0b192c, bgLand: 0x0f1a18, ambColor: 0xffffff, ambInt: 1.1, keyColor: 0xfffbeb, keyInt: 1.85, rimColor: 0x7dd3fc },
  dusk:  { label: "🌇 夕", bgWater: 0x241428, bgLand: 0x261622, ambColor: 0xf3e8ff, ambInt: 0.95, keyColor: 0xf97316, keyInt: 2.1, rimColor: 0xc084fc },
  night: { label: "🌙 夜", bgWater: 0x040814, bgLand: 0x050a14, ambColor: 0x64748b, ambInt: 0.85, keyColor: 0x93c5fd, keyInt: 1.25, rimColor: 0x38bdf8 },
};

function loadBirdChat(slug: string): ChatMsg[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as Record<string, ChatMsg[]>;
    return Array.isArray(all[slug]) ? all[slug] : [];
  } catch {
    return [];
  }
}

function saveBirdChat(slug: string, msgs: ChatMsg[]) {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, ChatMsg[]>) : {};
    all[slug] = msgs.slice(-30); // 每隻鳥最多保留最近 30 則對話
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(all));
  } catch {}
}
const FISH_SLUGS = new Set([
  "great-cormorant", "white-throated-kingfisher", "pied-kingfisher", "osprey",
  "black-kite", "black-faced-spoonbill", "little-egret", "grey-heron",
  "chinese-pond-heron", "great-crested-grebe", "little-grebe",
]);
const WATER_SLUGS = new Set([
  ...FISH_SLUGS, "eurasian-oystercatcher", "black-winged-stilt",
  "kentish-plover", "eastern-spot-billed-duck",
]);
const GRAIN_SLUGS = new Set([
  "spotted-dove", "red-collared-dove", "eurasian-tree-sparrow",
  "chinese-grosbeak", "crested-myna", "eastern-spot-billed-duck",
]);

function getFoodInfo(slug: string) {
  if (FISH_SLUGS.has(slug)) return { label: "🐟 餵小魚", color: 0x60a5fa, radius: 0.045, msg: "大口吃掉了小魚！" };
  if (GRAIN_SLUGS.has(slug)) return { label: "🌾 撒穀粒", color: 0xfacc15, radius: 0.032, msg: "開心地啄完穀粒了！" };
  return { label: "🐛 餵小蟲", color: 0xa3e635, radius: 0.038, msg: "精準地把小蟲吃下肚了！" };
}

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.03);
  s.bezierCurveTo(0, 0.055, -0.04, 0.055, -0.04, 0.025);
  s.bezierCurveTo(-0.04, -0.005, 0, -0.025, 0, -0.045);
  s.bezierCurveTo(0, -0.025, 0.04, -0.005, 0.04, 0.025);
  s.bezierCurveTo(0.04, 0.055, 0, 0.055, 0, 0.03);
  return new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false });
}

const DURATION: Record<BirdAction, number> = {
  idle: 1,
  fly: 2.0,
  nod: 1.2,
  flap: 1.4,
  peck: 1.6,
};

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  born: number;
  life: number;
}

interface Props {
  bird: BirdDto;
  onClose: () => void;
  onUnlockExplored?: (slug: string) => void;
  timeOfDay?: TimeOfDay;
}

export default function BirdInteractModal({ bird, onClose, onUnlockExplored, timeOfDay }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<{ type: BirdAction; start: number }>({ type: "idle", start: 0 });
  const spawnFoodRef = useRef<() => void>(() => {});
  const spawnHeartsRef = useRef<(count?: number) => void>(() => {});
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [fedCount, setFedCount] = useState(0);
  const [bubble, setBubble] = useState(`嗨！我是${bird.nameZh}，試著點我或餵我吃東西吧！`);
  const foodInfo = getFoodInfo(bird.slug);
  const isWaterBird = WATER_SLUGS.has(bird.slug);
  const captureRef = useRef<() => { stageUrl: string; birdUrl: string } | null>(() => null);
  const [postcard, setPostcard] = useState<{ stageUrl: string; birdUrl: string } | null>(null);

  const [mood, setMood] = useState<TimeOfDay>(timeOfDay ?? "day");

  const playCall = () => {
    const url = mediaUrl(bird.audioKey);
    if (!url) return false;
    audioRef.current?.pause();
    const audio = new Audio(url);
    audio.volume = 0.9;
    audioRef.current = audio;
    audio.play().catch(() => {});
    return true;
  };

  const trigger = (type: BirdAction, text?: string, withCall = false, hearts = 0) => {
    onUnlockExplored?.(bird.slug);
    actionRef.current = { type, start: performance.now() / 1000 };
    if (withCall) {
      const hasAudio = playCall();
      if (!hasAudio && !text) setBubble("（目前這隻鳥還沒有鳥鳴音檔，先點個頭跟你打招呼！）");
    }
    if (hearts > 0) spawnHeartsRef.current(hearts);
    if (text) setBubble(text);
  };

    const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>(() => loadBirdChat(bird.slug));
    const [chatInput, setChatInput] = useState("");
    const [chatBusy, setChatBusy] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    useBackClose(Boolean(postcard), () => setPostcard(null));

    useEffect(() => {
        setChatMsgs(loadBirdChat(bird.slug));
    }, [bird.slug]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatMsgs, chatBusy]);

    const sendChat = async (textOverride?: string) => {
        const q = (textOverride ?? chatInput).trim();
        if (!q || chatBusy) return;
        setChatInput("");
        const nextHistory: ChatMsg[] = [...chatMsgs, { role: "user", content: q }];
        setChatMsgs(nextHistory);
        setChatBusy(true);
        try {
        const res = await chatWithBird(bird.slug, q, chatMsgs.slice(-6));
        const completed: ChatMsg[] = [...nextHistory, { role: "assistant", content: res.reply }];
        setChatMsgs(completed);
        saveBirdChat(bird.slug, completed);
        trigger("nod", `${bird.nameZh}開心地回答你！`, false, 3);
        } catch (err) {
        const msg = err instanceof Error ? err.message : "鳥兒暫時聽不清楚，再試一次！";
        // 失敗提示不存進紀錄，免得下次打開看到報錯訊息
        setChatMsgs([...nextHistory, { role: "assistant", content: `（${msg}）` }]);
        } finally {
        setChatBusy(false);
        }
    };

    const clearChat = () => {
        setChatMsgs([]);
        saveBirdChat(bird.slug, []);
    };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const preset = SKY_PRESETS[mood];
    scene.background = new THREE.Color(isWaterBird ? preset.bgWater : preset.bgLand);

    const w = container.clientWidth || 360;
    const h = container.clientHeight || 320;
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 50);
    camera.position.set(2.1, 1.35, 2.1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0.12, 0.45, 0);
    controls.minDistance = 1.4;
    controls.maxDistance = 5.5;
    controls.maxPolarAngle = Math.PI * 0.51;
    
    scene.add(new THREE.AmbientLight(preset.ambColor, preset.ambInt));
    const keyLight = new THREE.DirectionalLight(preset.keyColor, preset.keyInt);
    keyLight.position.set(3, 5, 3);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(preset.rimColor, 0.75);
    rimLight.position.set(-3, 2, -2);
    scene.add(rimLight);

    let stars: THREE.Points | null = null;
    if (mood === "night") {
    const pts: number[] = [];
    for (let i = 0; i < 45; i++) {
        pts.push((Math.random() - 0.5) * 14, 1.5 + Math.random() * 5, -3 - Math.random() * 6);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef9c3, size: 0.08 }));
    scene.add(stars);
    }

    // 生態微場景底座（水鳥濕地 vs 陸鳥草地）
    const envGroup = new THREE.Group();
    scene.add(envGroup);

    const baseIsland = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.68, 0.18, 40),
      new THREE.MeshStandardMaterial({ color: isWaterBird ? 0x9c8260 : 0x264b35, roughness: 0.9 })
    );
    baseIsland.position.y = -0.09;
    envGroup.add(baseIsland);

    if (isWaterBird) {
      // 濕地淺水圈 + 蘆葦與礫石
      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(1.52, 1.52, 0.025, 40),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.72 })
      );
      water.position.y = -0.005;
      envGroup.add(water);

      const sandbar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 1.04, 0.04, 28),
        new THREE.MeshStandardMaterial({ color: 0xb09876, roughness: 0.92 })
      );
      sandbar.position.y = -0.002;
      envGroup.add(sandbar);

      const reedMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 });
      const headMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
      for (const [rx, rz, rot] of [[-0.95, -0.65, 0.12], [-1.05, -0.52, -0.08], [-0.88, -0.78, 0.06]]) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.95, 6), reedMat);
        stalk.position.set(rx, 0.45, rz);
        stalk.rotation.z = rot;
        envGroup.add(stalk);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 8), headMat);
        top.position.set(rx - Math.sin(rot) * 0.4, 0.85, rz);
        top.rotation.z = rot;
        envGroup.add(top);
      }
    } else {
      // 草地小石塊與草叢小花
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
      for (const [x, z, s] of [[-0.85, -0.55, 0.16], [-0.68, -0.7, 0.11], [0.95, 0.72, 0.12]]) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
        rock.position.set(x, s * 0.45, z);
        rock.scale.set(1.2, 0.7, 1.0);
        envGroup.add(rock);
      }
      const grassMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.8 });
      for (const [gx, gz] of [[-0.7, 0.65], [-0.92, 0.42], [0.75, -0.78], [-0.52, -0.82]]) {
        for (const a of [-0.28, 0, 0.28]) {
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.24, 5), grassMat);
          blade.position.set(gx + a * 0.08, 0.11, gz);
          blade.rotation.z = a;
          envGroup.add(blade);
        }
      }
    }

    // 鳥腳下的柔和接觸陰影
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 24),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.3 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0.06, 0.022, 0);
    scene.add(shadow);

    // 把鳥模型的 +z(上) 轉成 Three.js 世界的 +y(上)
    const stageGroup = new THREE.Group();
    stageGroup.position.y = 0.02;
    stageGroup.rotation.x = -Math.PI / 2;
    scene.add(stageGroup);

    const birdMesh = buildBirdModel(bird.slug, bird.modelScale ?? 1);
    stageGroup.add(birdMesh);

    // 食物顆粒池
    const foods: THREE.Mesh[] = [];
    const clearFoods = () => {
      for (const f of foods) {
        scene.remove(f);
        f.geometry.dispose();
        (f.material as THREE.Material).dispose();
      }
      foods.length = 0;
    };

    spawnFoodRef.current = () => {
      clearFoods();
      const offsets: [number, number][] = [
        [0.72, -0.09],
        [0.82, 0.08],
        [0.88, -0.01],
      ];
      for (const [fx, fz] of offsets) {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(foodInfo.radius, 12, 10),
          new THREE.MeshStandardMaterial({ color: foodInfo.color, roughness: 0.35 })
        );
        mesh.position.set(fx, foodInfo.radius + 0.02, fz);
        scene.add(mesh);
        foods.push(mesh);
      }
    };

    // 飄浮小愛心粒子池
    const heartGeo = createHeartGeometry();
    const particles: Particle[] = [];
    spawnHeartsRef.current = (count = 5) => {
      const now = performance.now() / 1000;
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xf472b6 : 0xfbbf24,
          transparent: true,
          opacity: 1,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(heartGeo, mat);
        mesh.position.set(0.2 + (Math.random() - 0.5) * 0.35, 0.85 + Math.random() * 0.25, (Math.random() - 0.5) * 0.35);
        scene.add(mesh);
        particles.push({
          mesh,
          vx: (Math.random() - 0.5) * 0.25,
          vy: 0.45 + Math.random() * 0.35,
          vz: (Math.random() - 0.5) * 0.25,
          born: now,
          life: 1.2 + Math.random() * 0.4,
        });
      }
    };

    // 點擊鳥的身體部位互動
    const raycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(birdMesh, true);
      if (hits.length === 0) return;
      const part = hits[0].object.userData.part as string | undefined;
      if (part === "head") trigger("nod", `${bird.nameZh}歪著頭跟你打招呼！`, true, 3);
      else if (part === "wing") trigger("flap", `${bird.nameZh}開心地拍了拍翅膀！`, false, 3);
      else trigger("fly", `${bird.nameZh}振翅飛了一圈！`, true, 4);
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      const nw = container.clientWidth || 360;
      const nh = container.clientHeight || 320;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const t = performance.now() / 1000;
      const act = actionRef.current;
      let progress = 0;
      if (act.type !== "idle") {
        progress = (t - act.start) / DURATION[act.type];
        if (progress >= 1) {
          if (act.type === "peck") {
            clearFoods();
            setFedCount((c) => c + 1);
            setBubble(foodInfo.msg);
            spawnHeartsRef.current(6);
            actionRef.current = { type: "flap", start: t };
          } else {
            actionRef.current = { type: "idle", start: t };
          }
          progress = 0;
        } else if (act.type === "peck") {
          if (progress > 0.32 && foods[0]) foods[0].visible = false;
          if (progress > 0.58 && foods[1]) foods[1].visible = false;
          if (progress > 0.84 && foods[2]) foods[2].visible = false;
        }
      }

      const flyLift = animateBird(birdMesh, actionRef.current.type, progress, t);
      birdMesh.position.z = flyLift * 0.8;
      birdMesh.rotation.z = actionRef.current.type === "fly" ? progress * Math.PI * 2 : 0;

      const sScale = Math.max(0.42, 1 - flyLift * 0.45);
      shadow.scale.setScalar(sScale);

      // 更新愛心粒子
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const age = (t - p.born) / p.life;
        if (age >= 1) {
          scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
        } else {
          p.mesh.position.x += p.vx * 0.016;
          p.mesh.position.y += p.vy * 0.016;
          p.mesh.position.z += p.vz * 0.016;
          p.mesh.rotation.y += 0.06;
          p.mesh.scale.setScalar(1 - age * 0.4);
          (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - age;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    captureRef.current = () => {
    renderer.render(scene, camera);
    const stageUrl = renderer.domElement.toDataURL("image/png");

    const prevBg = scene.background;
    envGroup.visible = false;
    shadow.visible = false;
    if (stars) stars.visible = false;
    scene.background = null;
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, camera);
    const birdUrl = renderer.domElement.toDataURL("image/png");

    // 立刻還原原本場景
    envGroup.visible = true;
    shadow.visible = true;
    if (stars) stars.visible = true;
    scene.background = prevBg;
    renderer.setClearAlpha(1);
    renderer.render(scene, camera);

    return { stageUrl, birdUrl };
    };

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      clearFoods();
      particles.forEach((p) => {
        scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
      });
      heartGeo.dispose();
      if (stars) {
        stars.geometry.dispose();
        (stars.material as THREE.Material).dispose();
      }
      disposeModel(envGroup);
      disposeModel(birdMesh);
      shadow.geometry.dispose();
      (shadow.material as THREE.Material).dispose();
      controls.dispose();
      renderer.dispose();
      audioRef.current?.pause();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [bird.slug, bird.modelScale, bird.nameZh, foodInfo.color, foodInfo.radius, foodInfo.msg, isWaterBird, mood]);

  const handleFeed = () => {
    spawnFoodRef.current();
    trigger("peck", `${bird.nameZh}發現食物，跑去啄食中…`);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <h3 className="font-bold">✨ 近距離互動：{bird.nameZh}</h3>
            <p className="text-xs text-slate-400">可拖曳 360° 旋轉、滾輪縮放，或直接點擊鳥的頭／翅膀</p>
          </div>
          <button onClick={onClose} className="rounded px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-white">✕</button>
        </div>

        <div className="relative">
          <div ref={mountRef} className="h-72 w-full cursor-grab active:cursor-grabbing" />
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <span className="rounded-lg bg-slate-950/80 px-3 py-1.5 text-xs text-amber-200 shadow">
              💬 {bubble}
            </span>
            {fedCount > 0 && (
              <span className="shrink-0 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-medium">
                已餵食 {fedCount} 次
              </span>
            )}
          </div>
          <div className="pointer-events-auto absolute bottom-2 right-2 flex gap-1 rounded-full bg-slate-950/75 p-1 backdrop-blur">
            {(["dawn", "day", "dusk", "night"] as TimeOfDay[]).map((m) => (
            <button
                key={m}
                type="button"
                onClick={() => setMood(m)}
                className={`rounded-full px-2 py-0.5 text-[10px] transition ${
                mood === m ? "bg-amber-500 font-semibold text-slate-950" : "text-slate-300 hover:bg-slate-800"
                }`}
            >
                {SKY_PRESETS[m].label}
            </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="grid grid-cols-3 gap-2 text-xs font-medium">
            <button
              onClick={() => trigger("nod", `${bird.nameZh}對你點頭鳴叫！`, true, 3)}
              className="rounded-lg bg-sky-700 py-2.5 hover:bg-sky-600"
            >
              🔊 叫一聲＋點頭
            </button>
            <button
              onClick={() => trigger("flap", `${bird.nameZh}用力拍打翅膀！`, false, 3)}
              className="rounded-lg bg-emerald-700 py-2.5 hover:bg-emerald-600"
            >
              🪽 拍翅飛翔
            </button>
            <button
              onClick={handleFeed}
              className="rounded-lg bg-amber-500 py-2.5 text-slate-950 hover:bg-amber-400"
            >
              {foodInfo.label}
            </button>
            <button
                type="button"
                onClick={() => {
                const snap = captureRef.current?.();
                if (snap) setPostcard(snap);
                }}
                className="w-full rounded-xl border border-amber-500/50 bg-amber-950/30 py-2 text-[12px] font-semibold text-amber-200 transition hover:bg-amber-900/40"
            >
                📸 拍下明信片 / 與 3D 鳥 AR 合照
            </button>
          </div>
          {bird.habits && (
            <p className="rounded-lg bg-slate-800/70 p-2.5 text-xs leading-relaxed text-slate-300">
              🍽️ 習性小知識：{bird.habits}
            </p>
          )}
          <div className="space-y-2 border-t border-slate-800 pt-3">
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
            <span>💬 跟{bird.nameZh}聊天（第一人稱 AI）</span>
            {chatMsgs.length > 0 ? (
                <button
                type="button"
                onClick={clearChat}
                className="text-[11px] font-normal text-slate-400 hover:text-red-300"
                >
                🗑️ 清空紀錄
                </button>
            ) : (
                <span className="text-[10px] font-normal text-slate-400">點問題可直接發問</span>
            )}
            </div>

            <div className="flex flex-wrap gap-1.5">
            {["你平常都吃什麼？", "什麼時候會在金門看到你？", "你有什麼特別的本領？"].map((q) => (
                <button
                key={q}
                type="button"
                disabled={chatBusy}
                onClick={() => sendChat(q)}
                className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700 disabled:opacity-50"
                >
                {q}
                </button>
            ))}
            </div>

            {chatMsgs.length > 0 && (
            <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-xl bg-slate-950/60 p-2.5 text-xs">
                {chatMsgs.map((m, i) => (
                <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
                    <span
                    className={`inline-block max-w-[88%] rounded-xl px-2.5 py-1.5 leading-relaxed ${
                        m.role === "user" ? "bg-emerald-700 text-white" : "bg-slate-800 text-amber-100"
                    }`}
                    >
                    {m.content}
                    </span>
                </div>
                ))}
                {chatBusy && <div className="text-[11px] text-slate-400">🐦 {bird.nameZh}正在歪頭想答案…</div>}
                <div ref={chatEndRef} />
            </div>
            )}

            <form
            onSubmit={(e) => {
                e.preventDefault();
                sendChat();
            }}
            className="flex gap-2"
            >
            <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                maxLength={200}
                placeholder={`問問${bird.nameZh}任何問題…`}
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
            />
            <button
                type="submit"
                disabled={chatBusy || !chatInput.trim()}
                className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
                {chatBusy ? "…" : "送出"}
            </button>
            </form>
        </div>
        </div>
      </div>
      {postcard && (
        <PostcardStudioModal
        bird={bird}
        stageUrl={postcard.stageUrl}
        birdUrl={postcard.birdUrl}
        onClose={() => setPostcard(null)}
        />
    )}
    </div>
  );
}