import { useEffect, useRef, useState } from "react";

interface Props {
  count: number;
  className?: string;
}

export default function OnlineBadge({ count, className = "" }: Props) {
  const [expanded, setExpanded] = useState(true);
  const prevCountRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showTemporarily = () => {
    setExpanded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setExpanded(false), 4000);
  };

  useEffect(() => {
    const prev = prevCountRef.current;
    prevCountRef.current = count;
    // 初次進入網頁，或有新的人進入網站（人數變多）時展開顯示
    if (prev === null || count > prev) {
      showTemporarily();
    }
  }, [count]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() => {
        if (expanded) {
          if (timerRef.current) clearTimeout(timerRef.current);
          setExpanded(false);
        } else {
          showTemporarily();
        }
      }}
      title={expanded ? "點擊收起" : `目前有 ${count} 位鳥友在看地圖（點擊展開）`}
      className={`inline-flex items-center overflow-hidden rounded-full border border-emerald-500/40 shadow-lg backdrop-blur transition-all duration-700 ease-in-out ${
        expanded
          ? "bg-slate-900/90 px-3 py-1.5 opacity-100"
          : "bg-slate-900/65 px-2.5 py-1 opacity-75 hover:opacity-100"
      } ${className}`}
    >
      {expanded ? (
        <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-400" />
      ) : (
        <span className="flex items-center gap-1 text-xs font-bold text-emerald-300">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          <span>&lt;</span>
        </span>
      )}

      <span
        className={`overflow-hidden whitespace-nowrap text-[11px] font-medium text-emerald-300 transition-all duration-700 ease-in-out ${
          expanded ? "ml-1.5 max-w-[220px] opacity-100" : "ml-0 max-w-0 opacity-0"
        }`}
      >
        目前有 {count} 位鳥友在看地圖
      </span>
    </button>
  );
}