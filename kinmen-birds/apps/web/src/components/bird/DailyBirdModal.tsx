import { useEffect, useMemo, useRef, useState } from "react";
import { RESIDENCY_LABEL, type BirdDto, type KinmenWeatherDto, type SightingDto } from "@kinmen/shared";
import { mediaUrl } from "../../api/client";

const DAILY_KEY = "kinmen-birds-daily-v1";

interface SavedDaily {
  date: string;
  slug: string;
  fortuneIdx: number;
}

const FORTUNES = [
  { vibe: "🌟 氣場滿點", doText: "適合早起散步、抬頭觀察樹梢與電線", avoid: "猶豫不決錯過好風景", luckyColor: "翡翠綠" },
  { vibe: "✨ 驚喜連連", doText: "多留意草地與濕地邊緣的動靜", avoid: "低頭滑手機忘了看天空", luckyColor: "日落橘" },
  { vibe: "🌊 靜心好運", doText: "適合在水岸旁靜靜傾聽自然鳥鳴", avoid: "急躁趕路", luckyColor: "潟湖藍" },
  { vibe: "🍀 貴人相助", doText: "和朋友分享一張剛拍到的鳥類明信片", avoid: "獨自悶著不動", luckyColor: "金沙黃" },
];

function twToday() {
  return new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
}

function loadDaily(today: string): SavedDaily | null {
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedDaily;
    return parsed.date === today ? parsed : null;
  } catch {
    return null;
  }
}

interface Props {
  birds: BirdDto[];
  sightings: SightingDto[];
  weather: KinmenWeatherDto | null;
  onSelectOnMap: (slug: string) => void;
  onInteract: (slug: string) => void;
  onClose: () => void;
}

export default function DailyBirdModal({
  birds, sightings, weather, onSelectOnMap, onInteract, onClose,
}: Props) {
  const today = twToday();
  const [saved, setSaved] = useState<SavedDaily | null>(() => loadDaily(today));
  const [opening, setOpening] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  const bird = useMemo(
    () => (saved ? birds.find((b) => b.slug === saved.slug) ?? null : null),
    [saved, birds]
  );

  const luckySpot = useMemo(() => {
    if (!bird) return null;
    const places = sightings.filter((s) => s.birdSlug === bird.slug);
    return places[0]?.locationName ?? null;
  }, [bird, sightings]);

  const drawCard = () => {
    if (birds.length === 0 || opening) return;
    setOpening(true);
    setTimeout(() => {
      const month = new Date(Date.now() + 8 * 3_600_000).getUTCMonth() + 1;
      const isRainy = Boolean(weather?.weather?.includes("雨") || (weather?.rainMm ?? 0) >= 0.5);
      const seasonal = birds.filter((b) => b.presentMonths.includes(month));
      const pool = isRainy
        ? seasonal.filter((b) => b.residency === "winter" || b.residency === "resident")
        : seasonal;
      const finalPool = pool.length > 0 ? pool : birds;
      const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
      const next: SavedDaily = {
        date: today,
        slug: chosen.slug,
        fortuneIdx: Math.floor(Math.random() * FORTUNES.length),
      };
      try {
        localStorage.setItem(DAILY_KEY, JSON.stringify(next));
      } catch {}
      setSaved(next);
      setOpening(false);
    }, 550);
  };

  const toggleAudio = () => {
    if (!bird) return;
    const url = mediaUrl(bird.audioKey);
    if (!url) return;
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
      return;
    }
    audioRef.current?.pause();
    const a = new Audio(url);
    a.volume = 0.9;
    a.onended = () => setPlaying(false);
    audioRef.current = a;
    setPlaying(true);
    a.play().catch(() => setPlaying(false));
  };

  const fortune = saved ? FORTUNES[saved.fortuneIdx % FORTUNES.length] : FORTUNES[0];
  const imgUrl = bird ? mediaUrl(bird.imageKey) : null;
  const hasAudio = Boolean(bird && mediaUrl(bird.audioKey));

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92dvh] w-full max-w-sm space-y-3 overflow-y-auto rounded-2xl border border-amber-500/40 bg-slate-900 p-4 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-amber-300">🎴 今日金門守護鳥</h2>
            <p className="text-[11px] text-slate-400">{today} · 每日限定抽一張金門幸運鳥卡</p>
          </div>
          <button type="button" onClick={onClose} className="px-2 text-slate-400 hover:text-white" aria-label="關閉">
            ✕
          </button>
        </div>

        {!bird ? (
          <button
            type="button"
            onClick={drawCard}
            className={`flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-slate-800 via-amber-950/30 to-slate-900 py-14 text-center shadow-inner transition duration-300 hover:scale-[1.02] hover:border-amber-300 ${
              opening ? "animate-pulse scale-95 opacity-80" : ""
            }`}
          >
            <span className="text-5xl">🎴</span>
            <div className="space-y-1">
              <div className="text-base font-bold text-amber-200">
                {opening ? "✨ 正在感應今日金門鳥緣…" : "點擊翻開今日守護鳥"}
              </div>
              <div className="text-xs text-slate-400">
                {weather?.weather ? `結合今日金門「${weather.weather}」與當季鳥況抽出` : "依今日日期與金門當季鳥種抽出"}
              </div>
            </div>
          </button>
        ) : (
          <div className="space-y-3">
            <div className="overflow-hidden rounded-2xl border border-amber-500/40 bg-gradient-to-b from-slate-800/90 to-slate-950">
              {imgUrl && (
                <div className="relative">
                  <img src={imgUrl} alt={bird.nameZh} className="h-48 w-full object-cover object-[50%_20%]" />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                    {fortune.vibe}
                  </span>
                  {bird.twProtectionLevel && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-red-600/90 px-2 py-0.5 text-[10px] font-bold text-white">
                      保育類 {bird.twProtectionLevel} 級
                    </span>
                  )}
                </div>
              )}

              <div className="space-y-2 p-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-xl font-black text-amber-200">{bird.nameZh}</h3>
                  <span className="rounded bg-emerald-700/80 px-2 py-0.5 text-[11px]">
                    {RESIDENCY_LABEL[bird.residency]}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-300">{bird.description}</p>

                <div className="space-y-1 rounded-xl bg-slate-900/90 p-2.5 text-xs">
                  <div>
                    <span className="text-emerald-300">✅ 今日宜：</span>
                    <span>{fortune.doText}</span>
                  </div>
                  <div>
                    <span className="text-rose-300">⚠️ 今日忌：</span>
                    <span>{fortune.avoid}</span>
                  </div>
                  <div>
                    <span className="text-amber-300">🎨 幸運色：</span>
                    <span>{fortune.luckyColor}</span>
                    <span className="ml-3 text-sky-300">📍 熱點：</span>
                    <span>{luckySpot ?? "金門秘境（受保護）"}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-xs font-semibold">
              {hasAudio && (
                <button
                  type="button"
                  onClick={toggleAudio}
                  className={`rounded-xl py-2 ${playing ? "bg-rose-600 text-white" : "bg-sky-700 text-white hover:bg-sky-600"}`}
                >
                  {playing ? "⏹ 停止" : "🔊 聽叫聲"}
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectOnMap(bird.slug)}
                className="rounded-xl bg-emerald-700 py-2 text-white hover:bg-emerald-600"
              >
                🗺️ 看地圖
              </button>
              <button
                type="button"
                onClick={() => onInteract(bird.slug)}
                className="rounded-xl bg-amber-500 py-2 text-slate-950 hover:bg-amber-400"
              >
                ✨ 3D 互動
              </button>
            </div>
            <p className="text-center text-[10px] text-slate-500">明日 00:00 將重置並可抽下一隻守護鳥</p>
          </div>
        )}
      </div>
    </div>
  );
}