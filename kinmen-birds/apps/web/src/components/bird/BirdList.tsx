import { useMemo, useState } from "react";
import { RESIDENCY_LABEL, type BirdDto } from "@kinmen/shared";

interface Props {
  birds: BirdDto[];
  filterSlug: string | null;
  onSelect: (slug: string | null) => void;
  noLocation: Set<string>;          // 沒有棲地座標（位置受保護）的鳥種
  rankOf: Map<string, number>;      // slug → 目擊數排名
}

export default function BirdList({ birds, filterSlug, onSelect, noLocation, rankOf }: Props) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"rank" | "season">("rank");
  const month = new Date().getMonth() + 1;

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

  return (
    <div className="space-y-2 p-3">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="搜尋鳥名或學名…"
        className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm outline-none focus:border-emerald-500"
      />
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
