import { useMemo, useState } from "react";
import { RESIDENCY_LABEL, type BirdDto } from "@kinmen/shared";
import type { PassportState } from "../../lib/passport";
import { downloadPassportPoster } from "../../lib/poster";

interface Props {
  birds: BirdDto[];
  filterSlug: string | null;
  onSelect: (slug: string | null) => void;
  noLocation: Set<string>;
  rankOf: Map<string, number>;
  passport: PassportState;
  onOpenGuess: () => void;
}

export default function BirdList({ birds, filterSlug, onSelect, noLocation, rankOf, passport, onOpenGuess }: Props) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"rank" | "season">("rank");
  const month = new Date().getMonth() + 1;

  const exploredSet = useMemo(() => new Set(passport.explored), [passport.explored]);
  const photoSet = useMemo(() => new Set(passport.photographed), [passport.photographed]);
  const unlockedCount = useMemo(() => {
    const all = new Set([...passport.explored, ...passport.photographed]);
    return birds.filter((b) => all.has(b.slug)).length;
  }, [birds, passport]);

  // 依本月目擊數挑出前 4 名作為「本月必看推薦」（優先推薦有 3D 棲地可看的鳥）
  const monthPicks = useMemo(() => {
    const idx = month - 1;
    return [...birds]
      .filter((b) => (b.monthCounts?.[idx] ?? 0) > 0)
      .sort((a, b) => {
        const locDiff = Number(!noLocation.has(b.slug)) - Number(!noLocation.has(a.slug));
        if (locDiff !== 0) return locDiff;
        return (b.monthCounts?.[idx] ?? 0) - (a.monthCounts?.[idx] ?? 0);
      })
      .slice(0, 4);
  }, [birds, month, noLocation]);

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    const filtered = birds.filter(
      (b) =>
        !kw ||
        b.nameZh.includes(kw) ||
        b.nameEn.toLowerCase().includes(kw) ||
        b.scientificName.toLowerCase().includes(kw)
    );
    return filtered.sort((a, b) => {
      if (sort === "season") {
        const d = Number(b.presentMonths.includes(month)) - Number(a.presentMonths.includes(month));
        if (d !== 0) return d;
      }
      return (rankOf.get(a.slug) ?? 999) - (rankOf.get(b.slug) ?? 999);
    });
  }, [birds, q, sort, month, rankOf]);

  const tab = (value: "rank" | "season", label: string) => (
    <button
      onClick={() => setSort(value)}
      className={`flex-1 rounded-md px-2 py-1 text-xs ${sort === value ? "bg-slate-600 text-white" : "bg-slate-800 text-slate-400 hover:bg-slate-700"}`}
    >
      {label}
    </button>
  );

  const pct = birds.length ? Math.round((unlockedCount / birds.length) * 100) : 0;

  return (
    <div className="space-y-3 p-3">
      {/* 我的金門賞鳥護照 */}
      <div className="rounded-xl border border-emerald-800/50 bg-slate-900/90 p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-emerald-300">🏆 我的金門賞鳥護照</span>
          <span className="font-bold text-slate-100">{unlockedCount} / {birds.length || 34} 種</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
          <span>✨ 互動認識 {passport.explored.length} 種</span>
          <span>📷 拍鳥打卡 {passport.photographed.length} 種</span>
        </div>
        <button
          type="button"
          onClick={() => downloadPassportPoster(birds, passport)}
          className="mt-2.5 w-full rounded-lg border border-emerald-600/50 bg-emerald-950/60 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-900/70"
        >
          🖼️ 一鍵下載我的戰績海報
        </button>
      </div>

      {/* 本月金門必看推薦 */}
      {monthPicks.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-2.5">
          <div className="mb-1.5 text-xs font-semibold text-amber-300">
            ✨ {month} 月金門必看推薦
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {monthPicks.map((b) => {
              const cnt = b.monthCounts?.[month - 1] ?? 0;
              const active = filterSlug === b.slug;
              return (
                <button
                  key={b.slug}
                  type="button"
                  onClick={() => onSelect(active ? null : b.slug)}
                  className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition ${
                    active ? "bg-amber-500 font-semibold text-slate-950" : "bg-slate-800/90 text-slate-100 hover:bg-slate-700"
                  }`}
                >
                  <span className="truncate">{b.nameZh}</span>
                  <span className={`ml-1 shrink-0 text-[10px] ${active ? "text-slate-900" : "text-amber-300"}`}>
                    {cnt}筆
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="搜尋鳥名或學名…"
        className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm outline-none focus:border-emerald-500"
      />
      <button
        type="button"
        onClick={onOpenGuess}
        className="w-full rounded-lg border border-emerald-600/40 bg-emerald-950/30 px-3 py-1.5 text-left text-xs font-medium text-emerald-300 transition hover:bg-emerald-950/60"
      >
        🔍 沒拍到照？輸入特徵讓 AI 幫你猜鳥種
      </button>
      <div className="flex gap-2">
        {tab("rank", "依目擊數")}
        {tab("season", "本月可見優先")}
      </div>

      <button
        onClick={() => onSelect(null)}
        className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
          filterSlug === null ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
        }`}
      >
        全部鳥類（熱力圖）
      </button>

      <ul className="space-y-2">
        {list.map((b) => {
          const active = filterSlug === b.slug;
          const seenNow = b.presentMonths.includes(month);
          const gotPhoto = photoSet.has(b.slug);
          const gotExplored = exploredSet.has(b.slug);
          return (
            <li key={b.slug}>
              <button
                onClick={() => onSelect(active ? null : b.slug)}
                className={`w-full rounded-lg px-3 py-2 text-left transition ${
                  active ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">
                    <span className="mr-1.5 text-xs opacity-60">#{rankOf.get(b.slug)}</span>
                    {b.nameZh}
                    {gotPhoto && <span className="ml-1.5" title="已實地拍鳥／辨識打卡">📷</span>}
                    {!gotPhoto && gotExplored && <span className="ml-1.5" title="已 3D 互動認識">✨</span>}
                  </span>
                  <span className="shrink-0 rounded bg-black/30 px-1.5 py-0.5 text-xs">{RESIDENCY_LABEL[b.residency]}</span>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2 text-xs opacity-75">
                  <span className="truncate">{b.nameEn}</span>
                  <span className="shrink-0">{seenNow ? "● 本月可見" : "○ 本月較難見"}</span>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[11px] opacity-60">
                  <span>目擊 {b.obsCount ?? 0} 筆</span>
                  {noLocation.has(b.slug) && <span>📍位置未提供</span>}
                </div>
              </button>
            </li>
          );
        })}
        {list.length === 0 && <li className="px-1 py-2 text-sm text-slate-500">找不到符合的鳥種</li>}
      </ul>
    </div>
  );
}