import { useMemo, useState } from "react";
import type { InatLiveDto, ReportDto } from "@kinmen/shared";
import { mediaUrl } from "../../api/client";

const LIKED_KEY = "kinmen-birds-liked-reports-v1";

function loadLiked(): Set<number> {
  try {
    const raw = localStorage.getItem(LIKED_KEY);
    return new Set(raw ? (JSON.parse(raw) as number[]) : []);
  } catch {
    return new Set();
  }
}

function saveLiked(s: Set<number>) {
  try {
    localStorage.setItem(LIKED_KEY, JSON.stringify([...s]));
  } catch {}
}

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return "近期";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return mins <= 1 ? "剛剛" : `${mins} 分鐘前`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} 小時前`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} 天前`;
  return new Date(iso).toLocaleDateString("zh-TW", { month: "numeric", day: "numeric" });
}

interface Props {
  reports: ReportDto[];
  inatLive: InatLiveDto[];
  onFocusReport: (r: ReportDto) => void;
  onFocusInat: (item: InatLiveDto) => void;
  onToggleLike: (id: number) => Promise<{ liked: boolean; likeCount: number } | null>;
  className?: string;
}

export default function LiveReportsCard({
  reports, inatLive, onFocusReport, onFocusInat, onToggleLike, className = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"site" | "inat">(inatLive.length > 0 && reports.length === 0 ? "inat" : "site");
  const [likedIds, setLikedIds] = useState<Set<number>>(loadLiked);
  const [busyId, setBusyId] = useState<number | null>(null);

  const latest = useMemo(
    () =>
      [...reports]
        .sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime())
        .slice(0, 5),
    [reports]
  );

  const handleLike = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (busyId === id) return;
    setBusyId(id);
    try {
      const res = await onToggleLike(id);
      if (res) {
        setLikedIds((prev) => {
          const next = new Set(prev);
          if (res.liked) next.add(id);
          else next.delete(id);
          saveLiked(next);
          return next;
        });
      }
    } finally {
      setBusyId(null);
    }
  };

  const totalCount = latest.length + inatLive.length;

  return (
    <div className={`pointer-events-none ${className}`}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="pointer-events-auto relative z-10 inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-amber-300 shadow-lg backdrop-blur hover:bg-slate-800"
        >
          <span>🔥</span>
          <span>最新直擊 ({totalCount})</span>
        </button>
      ) : (
        <div className="pointer-events-auto relative z-20 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-700/80 bg-slate-900/95 p-3 text-slate-100 shadow-2xl backdrop-blur md:z-10">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300">🔥 金門最新現場直擊</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="收起最新直擊"
            >
              ✕
            </button>
          </div>

          <div className="mb-2 flex gap-1.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setTab("site")}
              className={`flex-1 rounded-lg py-1.5 transition ${tab === "site" ? "bg-amber-500 font-semibold text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
            >
              📸 鳥友打卡 ({latest.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("inat")}
              className={`flex-1 rounded-lg py-1.5 transition ${tab === "inat" ? "bg-emerald-600 font-semibold text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
            >
              📡 野外即時 ({inatLive.length})
            </button>
          </div>

          {tab === "site" ? (
            latest.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-400">目前尚無站內回報，快來上傳第一筆！</p>
            ) : (
              <ul className="max-h-64 space-y-1.5 overflow-y-auto">
                {latest.map((r, i) => {
                  const thumb = mediaUrl(r.photoKey);
                  const liked = likedIds.has(r.id);
                  return (
                    <li key={`${r.id}-${i}`} className="flex items-center gap-2 rounded-xl bg-slate-800/80 p-2">
                      <button
                        type="button"
                        onClick={() => {
                          onFocusReport(r);
                          setOpen(false);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left hover:opacity-90"
                      >
                        {thumb ? (
                          <img src={thumb} alt={r.nameZh} loading="lazy" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-700 text-base">🐦</div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1 text-xs font-semibold text-slate-100">
                            <span className="truncate">{r.nameZh} × {r.count}</span>
                            <span className="shrink-0 text-[10px] font-normal text-amber-300">{timeAgo(r.observedAt)}</span>
                          </div>
                          <div className="truncate text-[11px] text-slate-400">
                            {r.observerName || "匿名鳥友"} · 點擊看位置
                          </div>
                        </div>
                      </button>
                      <div className="truncate text-[11px] text-slate-400">
                        {r.observerName || "匿名鳥友"} · 💬 {r.commentCount ?? 0}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleLike(e, r.id)}
                        disabled={busyId === r.id}
                        className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                          liked ? "bg-rose-600/30 text-rose-300 ring-1 ring-rose-500/50" : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                        }`}
                      >
                        👏 {r.likeCount ?? 0}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )
          ) : inatLive.length === 0 ? (
            <p className="py-3 text-center text-xs text-slate-400">近期尚無同步資料，排程每 6 小時更新一次。</p>
          ) : (
            <ul className="max-h-64 space-y-1.5 overflow-y-auto">
              {inatLive.map((item) => {
                const canFly = !item.obscured && item.lat !== null && item.lng !== null;
                return (
                  <li key={item.obsId}>
                    {canFly ? (
                      <button
                        type="button"
                        onClick={() => {
                          onFocusInat(item);
                          setOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl bg-slate-800/80 p-2 text-left transition hover:bg-slate-700/90"
                      >
                        {item.photoUrl ? (
                          <img src={item.photoUrl} alt={item.nameZh} loading="lazy" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-700 text-base">📡</div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1 text-xs font-semibold text-slate-100">
                            <span className="truncate">{item.nameZh}</span>
                            <span className="shrink-0 text-[10px] font-normal text-emerald-300">{item.observedOn}</span>
                          </div>
                          <div className="truncate text-[11px] text-slate-400">
                            {item.placeGuess || "金門"} · {item.observerName}
                          </div>
                        </div>
                      </button>
                    ) : (
                      <a
                        href={item.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="flex w-full items-center gap-2.5 rounded-xl bg-slate-800/80 p-2 text-left transition hover:bg-slate-700/90"
                      >
                        {item.photoUrl ? (
                          <img src={item.photoUrl} alt={item.nameZh} loading="lazy" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-700 text-base">🔒</div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1 text-xs font-semibold text-slate-100">
                            <span className="truncate">{item.nameZh}</span>
                            <span className="shrink-0 text-[10px] font-normal text-emerald-300">{item.observedOn}</span>
                          </div>
                          <div className="truncate text-[11px] text-amber-300/90">
                            🔒 座標受保護 · 點擊看 iNaturalist
                          </div>
                        </div>
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}