import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { BirdDto, GuessBirdCandidate } from "@kinmen/shared";
import { guessBirdByFeatures, mediaUrl } from "../../api/client";
import { identifyEnabled, identifyPhoto, type IdentifyResponse } from "../../api/identify";
import { compressImage } from "../../lib/image";
import { animateBird, buildBirdModel, disposeModel } from "../three/birdModel";

const norm = (s: string) => s.trim().toLowerCase();

const FEATURE_EXAMPLES = [
  "在水邊、粉紅色細長腿、黑白翅膀",
  "頭上有橘色扇子冠羽、長彎嘴",
  "藍綠色身體、栗色喉嚨、停在電線上",
];

interface Props {
  birds: BirdDto[];
  initialTab?: "photo" | "guess";
  onUnlockPhoto?: (slug: string) => void;
  onProceedToReport: (birdSlug: string, photo: Blob) => void;
  onSelectBirdOnMap: (birdSlug: string) => void;
  onClose: () => void;
}

export default function QuickIdentifyModal({
  birds,
  initialTab = identifyEnabled ? "photo" : "guess",
  onUnlockPhoto,
  onProceedToReport,
  onSelectBirdOnMap,
  onClose,
}: Props) {
  const [tab, setTab] = useState<"photo" | "guess">(
    initialTab === "photo" && !identifyEnabled ? "guess" : initialTab
  );

  // 拍照辨識狀態
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<IdentifyResponse | null>(null);
  const [pickedSlug, setPickedSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);

  // 特徵猜鳥狀態
  const [desc, setDesc] = useState("");
  const [guessBusy, setGuessBusy] = useState(false);
  const [guessErr, setGuessErr] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<GuessBirdCandidate[] | null>(null);
  const [playingSlug, setPlayingSlug] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  const suggestions = useMemo(() => {
    if (!result) return [];
    return result.top.flatMap((t) => {
      const bird = birds.find((b) => norm(b.scientificName) === norm(t.scientific_name));
      return bird ? [{ bird, prob: t.prob }] : [];
    });
  }, [result, birds]);

  const activeBird = useMemo(() => {
    if (pickedSlug) return birds.find((b) => b.slug === pickedSlug) ?? null;
    return suggestions[0]?.bird ?? null;
  }, [pickedSlug, suggestions, birds]);

  useEffect(() => {
    const container = stageRef.current;
    if (tab !== "photo" || !container || !activeBird) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    const w = container.clientWidth || 280;
    const h = container.clientHeight || 140;
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 30);
    camera.position.set(1.9, 1.05, 1.9);
    camera.lookAt(0, 0.4, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(3, 5, 3);
    scene.add(key);

    const holder = new THREE.Group();
    holder.rotation.x = -Math.PI / 2;
    scene.add(holder);

    const birdMesh = buildBirdModel(activeBird.slug, activeBird.modelScale ?? 1);
    holder.add(birdMesh);

    let rafId = 0;
    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const t = performance.now() / 1000;
      animateBird(birdMesh, "idle", 0, t);
      birdMesh.rotation.z = t * 0.7;
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(rafId);
      disposeModel(birdMesh);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [tab, activeBird]);

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      return setError("只接受 JPG、PNG、WebP 圖片");
    }

    const seq = ++seqRef.current;
    setBusy(true);
    setResult(null);
    setPickedSlug(null);

    try {
      const blob = await compressImage(file);
      if (seq !== seqRef.current) return;
      setPhoto(blob);
      setPreview(URL.createObjectURL(blob));

      const res = await identifyPhoto(blob);
      if (seq !== seqRef.current) return;
      setResult(res);

      const firstSci = res.top[0]?.scientific_name;
      if (firstSci) {
        const matched = birds.find((b) => norm(b.scientificName) === norm(firstSci));
        if (matched) onUnlockPhoto?.(matched.slug);
      }
    } catch (err) {
      if (seq !== seqRef.current) return;
      setError(err instanceof Error ? err.message : "辨識失敗，請稍後再試");
    } finally {
      if (seq === seqRef.current) setBusy(false);
    }
  }

  async function handleGuess(e: React.FormEvent) {
    e.preventDefault();
    const q = desc.trim();
    if (q.length < 2 || guessBusy) return;
    setGuessErr(null);
    setGuessBusy(true);
    setCandidates(null);
    try {
      const res = await guessBirdByFeatures(q);
      setCandidates(res.candidates);
    } catch (err) {
      setGuessErr(err instanceof Error ? err.message : "比對失敗，請稍後再試");
    } finally {
      setGuessBusy(false);
    }
  }

  const toggleCall = (b: BirdDto) => {
    const url = mediaUrl(b.audioKey);
    if (!url) return;
    if (playingSlug === b.slug) {
      audioRef.current?.pause();
      setPlayingSlug(null);
      return;
    }
    audioRef.current?.pause();
    const a = new Audio(url);
    a.volume = 0.9;
    a.onended = () => setPlayingSlug(null);
    audioRef.current = a;
    setPlayingSlug(b.slug);
    a.play().catch(() => setPlayingSlug(null));
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">
              {tab === "photo" ? "📷 拍到鳥了？AI 幫你認" : "🔍 沒拍到照？輸入特徵幫你猜"}
            </h2>
            <p className="text-xs text-slate-400">
              {tab === "photo"
                ? "支援辨識 34 種金門常見鳥類，認出後可直接打卡"
                : "描述顏色、嘴型、腳長或地點，Workers AI 從 34 種鳥幫你找"}
            </p>
          </div>
          <button type="button" onClick={onClose} className="px-2 text-slate-400 hover:text-white" aria-label="關閉">
            ✕
          </button>
        </div>

        {/* 雙模態切換：有開照片辨識時顯示兩個頁籤 */}
        {identifyEnabled && (
          <div className="flex gap-2 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTab("photo")}
              className={`flex-1 rounded-lg py-2 transition ${tab === "photo" ? "bg-sky-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
            >
              📷 拍照 AI 辨識
            </button>
            <button
              type="button"
              onClick={() => setTab("guess")}
              className={`flex-1 rounded-lg py-2 transition ${tab === "guess" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
            >
              🔍 沒拍到？特徵猜鳥
            </button>
          </div>
        )}

        {tab === "photo" ? (
          <>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-sky-500/50 bg-sky-950/20 px-4 py-4 text-center transition hover:border-sky-400 hover:bg-sky-950/40">
              <span className="text-sm font-semibold text-sky-300">
                {preview ? "🔄 換一張照片辨識" : "📷 選擇鳥照或直接拍照"}
              </span>
              <span className="text-[11px] text-slate-400">選好後會自動壓縮並呼叫 AI 模型辨識</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPickFile} className="hidden" />
            </label>

            {preview && (
              <div className="grid grid-cols-2 gap-2">
                <img src={preview} alt="上傳預覽" className="h-36 w-full rounded-lg object-cover" />
                {activeBird ? (
                  <div ref={stageRef} className="h-36 w-full overflow-hidden rounded-lg border border-slate-700/80" />
                ) : (
                  <div className="flex h-36 items-center justify-center rounded-lg bg-slate-800/60 text-xs text-slate-400">
                    {busy ? "🔍 AI 辨識中…" : "等待結果"}
                  </div>
                )}
              </div>
            )}

            {busy && (
              <div className="rounded-lg bg-sky-950/50 p-3 text-center text-xs text-sky-300">
                🔍 正在分析羽毛與輪廓特徵，請稍候…
              </div>
            )}

            {error && <p className="rounded-lg bg-red-900/40 p-2.5 text-xs text-red-300">{error}</p>}

            {result && suggestions.length > 0 && (
              <div className="space-y-2.5 rounded-xl bg-slate-800/70 p-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-bold text-emerald-300">
                    {Math.round(suggestions[0].prob * 100)}% 是 {suggestions[0].bird.nameZh}！
                  </span>
                  <span className="text-[10px] text-slate-400">{result.elapsed_ms} ms</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map(({ bird, prob }) => (
                    <button
                      key={bird.slug}
                      type="button"
                      onClick={() => setPickedSlug(bird.slug)}
                      className={`rounded-full px-2.5 py-1 text-xs transition ${
                        activeBird?.slug === bird.slug
                          ? "bg-emerald-600 font-semibold text-white"
                          : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                      }`}
                    >
                      {bird.nameZh} {Math.round(prob * 100)}%
                    </button>
                  ))}
                </div>

                {activeBird && <p className="text-xs leading-relaxed text-slate-300">{activeBird.description}</p>}
              </div>
            )}

            {photo && activeBird && !busy && (
              <button
                type="button"
                onClick={() => onProceedToReport(activeBird.slug, photo)}
                className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 shadow hover:bg-amber-400"
              >
                📍 順便幫這筆「{activeBird.nameZh}」打卡在地圖上
              </button>
            )}
          </>
        ) : (
          <div className="space-y-3">
            <form onSubmit={handleGuess} className="space-y-2">
              <textarea
                rows={3}
                maxLength={200}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="例如：在水邊、粉紅色細長腿、黑白翅膀…"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {FEATURE_EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setDesc(ex)}
                    className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
                  >
                    💡 {ex}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={guessBusy || desc.trim().length < 2}
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {guessBusy ? "🤖 AI 正在比對 34 種金門鳥類…" : "🔍 幫我猜是哪隻鳥"}
              </button>
            </form>

            {guessErr && <p className="rounded-lg bg-red-900/40 p-2 text-xs text-red-300">{guessErr}</p>}

            {candidates && (
              candidates.length === 0 ? (
                <p className="rounded-lg bg-slate-800/70 p-3 text-xs text-slate-400">
                  線索有點少，試試補充顏色（黑白／藍綠／橘）、嘴型或出沒環境（水邊／電線／草地）！
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {candidates.map((c, idx) => {
                    const bird = birds.find((b) => b.slug === c.birdSlug);
                    if (!bird) return null;
                    const img = mediaUrl(bird.imageKey);
                    const hasAudio = Boolean(mediaUrl(bird.audioKey));
                    return (
                      <li key={bird.slug} className="space-y-2 rounded-xl border border-slate-700/80 bg-slate-800/80 p-3">
                        <div className="flex items-start gap-2.5">
                          {img && (
                            <img src={img} alt={bird.nameZh} className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-emerald-300">
                                {idx === 0 ? "這很可能是 " : "也可能是 "}
                                {bird.nameZh}
                              </span>
                              <span className="shrink-0 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-amber-300">
                                {c.confidence === "high" ? "高度符合" : c.confidence === "medium" ? "符合度中" : "可能"}
                              </span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-300">{c.reason}</p>
                          </div>
                        </div>

                        <div className="flex gap-2 text-xs font-medium">
                          {hasAudio && (
                            <button
                              type="button"
                              onClick={() => toggleCall(bird)}
                              className={`flex-1 rounded-lg py-1.5 transition ${
                                playingSlug === bird.slug ? "bg-rose-600 text-white" : "bg-sky-700 text-white hover:bg-sky-600"
                              }`}
                            >
                              {playingSlug === bird.slug ? "⏹ 停止叫聲" : "🔊 播叫聲比對"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              audioRef.current?.pause();
                              onSelectBirdOnMap(bird.slug);
                            }}
                            className="flex-1 rounded-lg bg-amber-500 py-1.5 font-semibold text-slate-950 hover:bg-amber-400"
                          >
                            🗺️ 飛去看 3D 地圖
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}