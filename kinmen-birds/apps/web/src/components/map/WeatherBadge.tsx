import { useState } from "react";
import type { KinmenWeatherDto, TimeOfDay } from "@kinmen/shared";

const ICON: Record<TimeOfDay, string> = {
  dawn: "🌄",
  day: "☀️",
  dusk: "🌇",
  night: "🌙",
};

interface Props {
  weather: KinmenWeatherDto;
  className?: string;
}

export default function WeatherBadge({ weather, className = "" }: Props) {
  const [open, setOpen] = useState(false);

  const icon = weather.weather?.includes("雨") ? "🌧️" : ICON[weather.timeOfDay];
  const label = weather.tempC !== null
    ? `${weather.tempC}°C ${weather.weather ?? ""}`.trim()
    : weather.timeOfDay === "dusk"
      ? `日落 ${weather.sunset}`
      : weather.timeOfDay === "dawn"
        ? "清晨賞鳥時段"
        : `日出 ${weather.sunrise}`;

  return (
    <div className={`pointer-events-none ${className}`}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="pointer-events-auto relative z-10 inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-sky-200 shadow-lg backdrop-blur hover:bg-slate-800"
        >
          <span>{icon}</span>
          <span>金門 {label}</span>
          <span className="text-[10px] text-slate-400">▾</span>
        </button>
      ) : (
        <div className="pointer-events-auto relative z-20 w-72 max-w-[calc(100vw-1.5rem)] space-y-2 rounded-2xl border border-sky-500/40 bg-slate-900/95 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur md:z-10">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sky-300">
              {icon} {weather.stationName.includes("氣象") ? weather.stationName : `${weather.stationName}即時氣象`}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded px-1.5 py-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="收起天氣"
            >
              ✕
            </button>
          </div>

          {weather.source !== "solar-only" ? (
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-800/70 p-2 text-[11px]">
              <div>天氣：<b className="text-slate-100">{weather.weather ?? "—"}</b></div>
              <div>氣溫：<b className="text-amber-300">{weather.tempC !== null ? `${weather.tempC} °C` : "—"}</b></div>
              <div>風速：<b className="text-slate-100">{weather.windSpeedMs !== null ? `${weather.windSpeedMs} m/s` : "—"}</b></div>
              <div>濕度：<b className="text-slate-100">{weather.humidity !== null ? `${weather.humidity}%` : "—"}</b></div>
              <div>日出：<b className="text-emerald-300">{weather.sunrise}</b></div>
              <div>日落：<b className="text-orange-300">{weather.sunset}</b></div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-800/70 p-2 text-[11px] text-slate-300">
              今日日出 {weather.sunrise} · 日落 {weather.sunset}
            </div>
          )}

          <p className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-2.5 text-[11px] leading-relaxed text-amber-200">
            {weather.tip}
          </p>

          <div className="text-[10px] text-slate-500">
            {weather.source === "cwa"
                ? "資料來源：中央氣象署 Open Data"
                : weather.source === "open-meteo"
                    ? "資料來源：Open-Meteo 金門氣象"
                    : "依金門日照時刻推算"}
          </div>
        </div>
      )}
    </div>
  );
}