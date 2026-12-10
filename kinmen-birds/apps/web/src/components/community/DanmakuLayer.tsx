import { useEffect } from "react";

export interface DanmakuItem {
  uid: string;
  text: string;
  kind: "chat" | "checkin" | "eco";
  lane: number; // 0, 1, 2
  birdSlug?: string | null;
  lat?: number | null;
  lng?: number | null;
}

interface Props {
  items: DanmakuItem[];
  enabled: boolean;
  onExpire: (uid: string) => void;
  onClickItem: (item: DanmakuItem) => void;
}

const LANE_TOP = ["top-0", "top-8", "top-16"];

function DanmakuPill({
  item,
  onExpire,
  onClickItem,
}: {
  item: DanmakuItem;
  onExpire: (uid: string) => void;
  onClickItem: (item: DanmakuItem) => void;
}) {
  useEffect(() => {
    const t = setTimeout(() => onExpire(item.uid), 10_600);
    return () => clearTimeout(t);
  }, [item.uid, onExpire]);

  const clickable = Boolean((item.lat !== null && item.lat !== undefined && item.lng !== null && item.lng !== undefined) || item.birdSlug);
  const tone =
    item.kind === "eco"
      ? "border-rose-500/70 bg-rose-950/85 text-rose-100"
      : item.kind === "checkin"
        ? "border-emerald-500/60 bg-emerald-950/85 text-emerald-100"
        : "border-slate-600/70 bg-slate-900/85 text-slate-100";

  return (
    <button
      type="button"
      onClick={() => clickable && onClickItem(item)}
      className={`animate-danmaku pointer-events-auto absolute left-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs shadow-lg backdrop-blur ${LANE_TOP[item.lane % 3]} ${tone} ${
        clickable ? "cursor-pointer hover:brightness-125" : "cursor-default"
      }`}
    >
      {item.text}
    </button>
  );
}

export default function DanmakuLayer({ items, enabled, onExpire, onClickItem }: Props) {
  if (!enabled || items.length === 0) return null;
  
  return (
    <div className="pointer-events-none absolute inset-x-0 top-14 z-10 h-24 overflow-hidden md:top-16">
      {items.map((item) => (
        <DanmakuPill key={item.uid} item={item} onExpire={onExpire} onClickItem={onClickItem} />
      ))}
    </div>
  );
}