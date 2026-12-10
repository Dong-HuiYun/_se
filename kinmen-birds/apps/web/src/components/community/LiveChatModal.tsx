import { useEffect, useMemo, useRef, useState } from "react";
import { KINMEN_BOUNDS, type BirdDto, type LatLng, type LiveMessageDto, type SightingDto } from "@kinmen/shared";
import { postLiveChat } from "../../api/client";

const NICK_KEY = "kinmen-birds-nickname-v1";
const QUICK_TEXTS = ["慈湖現在超多水鳥！", "太武山玉章路剛聽到鳥叫", "三多路草地看到戴勝在覓食！"];

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diff) || diff < 60_000) return "剛剛";
  const m = Math.floor(diff / 60_000);
  if (m < 60) return `${m} 分前`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} 小時前`;
  return new Date(iso).toLocaleDateString("zh-TW", { month: "numeric", day: "numeric" });
}

interface Props {
  birds: BirdDto[];
  sightings: SightingDto[];
  messages: LiveMessageDto[];
  danmakuEnabled: boolean;
  onToggleDanmaku: () => void;
  onMessageSent: (msg: LiveMessageDto) => void;
  onJumpToSpot: (opts: {
    birdSlug?: string | null;
    lat?: number | null;
    lng?: number | null;
    label?: string;
    note?: string;
    }) => void;
  onClose: () => void;
}

export default function LiveChatModal({
  birds, sightings, messages, danmakuEnabled, onToggleDanmaku, onMessageSent, onJumpToSpot, onClose, 
}: Props) {
  const [authorName, setAuthorName] = useState(() => {
    try { return localStorage.getItem(NICK_KEY) ?? ""; } catch { return ""; }
  });
  const [message, setMessage] = useState("");
  const [birdSlug, setBirdSlug] = useState("");
  const [spotName, setSpotName] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const [customPos, setCustomPos] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const handleSpotSelect = (val: string) => {
    if (val !== "__CURRENT__") {
        setCustomPos(null);
        setSpotName(val);
        return;
    }
    if (!navigator.geolocation) {
        setErr("此瀏覽器不支援定位功能");
        return;
    }
    setErr(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
        (p) => {
        setLocating(false);
        const lat = p.coords.latitude;
        const lng = p.coords.longitude;
        const inKm =
            lat >= KINMEN_BOUNDS.minLat &&
            lat <= KINMEN_BOUNDS.maxLat &&
            lng >= KINMEN_BOUNDS.minLng &&
            lng <= KINMEN_BOUNDS.maxLng;
        if (!inKm) {
            setSpotName("");
            setCustomPos(null);
            setErr("偵測到你目前不在金門範圍內，請從下拉選單改選金門地點");
            return;
        }
        setCustomPos({ lat, lng });
        setSpotName("__CURRENT__");
        },
        () => {
        setLocating(false);
        setSpotName("");
        setErr("無法取得定位，請改選金門地點");
        },
        { timeout: 6000 }
    );
    };
  const uniqueSpots = useMemo(() => {
    const map = new Map<string, { locationName: string; lat: number; lng: number }>();
    for (const s of sightings) {
      if (!map.has(s.locationName)) map.set(s.locationName, { locationName: s.locationName, lat: s.lat, lng: s.lng });
    }
    return [...map.values()];
  }, [sightings]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const txt = message.trim();
    if (!txt || sending) return;
    setErr(null);
    setSending(true);
    try {
      const nick = authorName.trim();
      try { if (nick) localStorage.setItem(NICK_KEY, nick); } catch {}
      const spot = uniqueSpots.find((x) => x.locationName === spotName);
      const useCurrent = spotName === "__CURRENT__" && customPos;
      const created = await postLiveChat({
        authorName: nick || undefined,
        message: txt,
        birdSlug: birdSlug || undefined,
        locationName: useCurrent ? "現場即時定位" : spot?.locationName || undefined,
        lat: useCurrent ? customPos.lat : spot?.lat,
        lng: useCurrent ? customPos.lng : spot?.lng,
      });
      setMessage("");
      onMessageSent(created);
      setSpotName("");
      setCustomPos(null);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "發送失敗，請稍後再試");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm md:items-center md:p-4">
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 shadow-2xl md:rounded-2xl">
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-slate-600 md:hidden" />

        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div>
            <h2 className="text-base font-bold">💬 金門即時鳥況佈告欄</h2>
            <p className="text-[11px] text-slate-400">分享現場鳥況，送出會即時以彈幕推播給在線鳥友</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleDanmaku}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                danmakuEnabled ? "bg-emerald-600/30 text-emerald-300 ring-1 ring-emerald-500/50" : "bg-slate-800 text-slate-400"
              }`}
            >
              彈幕：{danmakuEnabled ? "開" : "關"}
            </button>
            <button type="button" onClick={onClose} className="px-2 text-slate-400 hover:text-white" aria-label="關閉">
              ✕
            </button>
          </div>
        </div>

        <ul className="my-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <li className="py-8 text-center text-xs text-slate-500">目前還沒有即時鳥況，發送第一則讓大家看到吧！</li>
          ) : (
            messages.map((m) => {
              const canJump = Boolean((m.lat !== null && m.lng !== null) || m.birdSlug);
              return (
                <li key={m.id} className="rounded-xl bg-slate-800/75 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-300">{m.authorName}</span>
                    <span className="text-[10px] text-slate-500">{timeAgo(m.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-slate-100">{m.message}</p>
                  {(m.birdNameZh || m.locationName) && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {canJump ? (
                        <button
                          type="button"
                          onClick={() =>
                            onJumpToSpot({
                                birdSlug: m.birdSlug,
                                lat: m.lat,
                                lng: m.lng,
                                label: m.locationName || m.birdNameZh || "鳥況位置",
                                note: `${m.authorName}：${m.message}`,
                            })
                            }
                          className="rounded-full bg-sky-700/80 px-2.5 py-0.5 text-[11px] text-white hover:bg-sky-600"
                        >
                          📍 {m.locationName ? `${m.locationName}` : ""}{m.birdNameZh ? ` · ${m.birdNameZh}` : ""}（點擊飛去看）
                        </button>
                      ) : (
                        <span className="rounded-full bg-slate-700 px-2 py-0.5 text-[11px] text-slate-300">
                          {m.birdNameZh ?? m.locationName}
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })
          )}
          <div ref={endRef} />
        </ul>

        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK_TEXTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setMessage(q)}
              className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={send} className="space-y-2 border-t border-slate-800 pt-2.5">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <select
                value={spotName}
                disabled={locating}
                onChange={(e) => handleSpotSelect(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 outline-none focus:border-emerald-500 disabled:opacity-60"
                >
                <option value="">{locating ? "📍 定位中…" : "📍 附帶地點（選填）"}</option>
                <option value="__CURRENT__">🎯 定位當前位置</option>
                {uniqueSpots.map((s) => (
                    <option key={s.locationName} value={s.locationName}>{s.locationName}</option>
                ))}
            </select>
            <select
              value={birdSlug}
              onChange={(e) => setBirdSlug(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 outline-none focus:border-emerald-500"
            >
              <option value="">🐦 附帶鳥種（選填）</option>
              {birds.map((b) => (
                <option key={b.slug} value={b.slug}>{b.nameZh}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <input
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              maxLength={20}
              placeholder="暱稱"
              className="w-24 shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs outline-none focus:border-emerald-500"
            />
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={150}
              placeholder="分享現在看到的鳥況…"
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={sending || !message.trim()}
              className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {sending ? "…" : "發送"}
            </button>
          </div>
          {err && <p className="text-xs text-red-400">{err}</p>}
        </form>
      </div>
    </div>
  );
}