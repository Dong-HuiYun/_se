import { useState } from "react";

export interface LayerVisibility {
  heat: boolean;
  reports: boolean;
  inat: boolean;
  eco: boolean;
  birds3d: boolean;
}

interface Props {
  value: LayerVisibility;
  onChange: (next: LayerVisibility) => void;
  className?: string;
}

const ITEMS: { key: keyof LayerVisibility; label: string; dot: string; desc: string }[] = [
  { key: "heat", label: "目擊熱力圖", dot: "bg-gradient-to-r from-emerald-400 via-yellow-400 to-red-500", desc: "歷史目擊密度" },
  { key: "reports", label: "鳥友打卡", dot: "bg-amber-500 ring-1 ring-white", desc: "站內審核通過回報" },
  { key: "inat", label: "野外即時", dot: "bg-cyan-500 ring-1 ring-white", desc: "iNaturalist 近30天" },
  { key: "eco", label: "生態警戒", dot: "bg-red-500 ring-1 ring-yellow-200", desc: "鳥網／傷鳥／垃圾" },
  { key: "birds3d", label: "3D 鳥模型", dot: "bg-emerald-400", desc: "選鳥或路線時顯示" },
];

export default function MapLayersControl({ value, onChange, className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const toggle = (k: keyof LayerVisibility) => onChange({ ...value, [k]: !value[k] });

  return (
    <div className={`pointer-events-none ${className}`}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="pointer-events-auto relative z-10 inline-flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-200 shadow-lg backdrop-blur hover:bg-slate-800"
          title="開啟地圖圖例與圖層開關"
        >
          <span>🗺️</span>
          <span>圖例</span>
        </button>
      ) : (
        <div className="pointer-events-auto relative z-20 w-56 rounded-2xl border border-slate-700/80 bg-slate-900/95 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-bold text-slate-200">🗺️ 地圖圖例與開關</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded px-1.5 py-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="收起圖例"
            >
              ✕
            </button>
          </div>
          <ul className="space-y-1.5">
            {ITEMS.map((it) => {
              const on = value[it.key];
              return (
                <li key={it.key}>
                  <button
                    type="button"
                    onClick={() => toggle(it.key)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition ${
                      on ? "bg-slate-800/90 text-slate-100" : "bg-slate-900/50 text-slate-500 opacity-60"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className={`h-3 w-3 shrink-0 rounded-full ${it.dot}`} />
                      <div className="min-w-0">
                        <div className="font-medium leading-tight">{it.label}</div>
                        <div className="truncate text-[10px] text-slate-400">{it.desc}</div>
                      </div>
                    </div>
                    <span className={`text-[10px] font-semibold ${on ? "text-emerald-400" : "text-slate-500"}`}>
                      {on ? "顯示" : "隱藏"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}