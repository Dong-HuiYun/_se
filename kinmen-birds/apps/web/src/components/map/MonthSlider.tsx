import { useEffect, useState } from "react";

interface Props {
  month: number | null; // null = 全年, 1~12 = 指定月份
  onChange: (m: number | null) => void;
  className?: string;
}

const SEASON_HINT = (m: number | null) => {
  if (m === null) return "全年累積熱度";
  if (m >= 4 && m <= 8) return `${m}月 · 夏候鳥（如栗喉蜂虎）繁殖季`;
  if (m >= 11 || m <= 3) return `${m}月 · 冬候鳥（如鸕鷀、黑面琵鷺）旺季`;
  return `${m}月 · 春／秋過境遷徙期`;
};

export default function MonthSlider({ month, onChange, className = "" }: Props) {
  const [playing, setPlaying] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentMonth = new Date().getMonth() + 1;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      onChange(month === null || month >= 12 ? 1 : month + 1);
    }, 900);
    return () => clearInterval(id);
  }, [playing, month, onChange]);

  return (
    <div className={`pointer-events-none ${className}`}>
      {/* 手機版收合狀態：只佔左下角一顆小按鈕，右側不擋地圖滑動 */}
      <div
        className={`${
          mobileOpen ? "hidden" : "inline-flex"
        } pointer-events-auto relative z-10 items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-100 shadow-lg backdrop-blur md:hidden`}
      >
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex items-center gap-1 text-emerald-300"
        >
          <span>🗓️</span>
          <span>{month ? `${month}月熱度` : "全年熱度"}</span>
          <span className="text-[10px] text-slate-400">▴</span>
        </button>
        {playing && (
          <button
            type="button"
            onClick={() => setPlaying(false)}
            className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] text-white"
            aria-label="暫停輪播"
          >
            ⏸
          </button>
        )}
      </div>

      {/* 展開後的完整月份滑桿（手機點開顯示；電腦版永遠顯示） */}
      <div
        className={`${
          mobileOpen ? "block" : "hidden"
        } pointer-events-auto relative z-20 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-slate-100 shadow-lg backdrop-blur md:z-10 md:block`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-medium text-emerald-300">🗓️ {SEASON_HINT(month)}</span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onChange(month === null ? currentMonth : null);
              }}
              className={`rounded px-2 py-0.5 text-[11px] transition ${
                month === null ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {month === null ? "全年中" : "看全年"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onChange(currentMonth);
              }}
              className={`rounded px-2 py-0.5 text-[11px] transition ${
                month === currentMonth ? "bg-amber-500 font-semibold text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              本月({currentMonth}月)
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className={`rounded px-2 py-0.5 text-[11px] transition ${
                playing ? "bg-rose-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
              }`}
              title="自動輪播 1～12 月熱力圖變化"
            >
              {playing ? "⏸" : "▶ 輪播"}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] text-slate-300 hover:text-white md:hidden"
              aria-label="收起月份滑桿"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="mt-1.5 flex items-center gap-2">
          <span className="w-7 text-[10px] text-slate-400">全年</span>
          <input
            type="range"
            min={0}
            max={12}
            value={month ?? 0}
            onChange={(e) => {
              setPlaying(false);
              const v = Number(e.target.value);
              onChange(v === 0 ? null : v);
            }}
            aria-label="熱力圖月份滑桿"
            className="h-1.5 flex-1 cursor-pointer accent-emerald-500"
          />
          <span className="w-8 text-right text-[11px] font-semibold text-slate-200">
            {month ? `${month}月` : "全年"}
          </span>
        </div>
      </div>
    </div>
  );
}