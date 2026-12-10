import { useMemo, useState } from "react";
import type { BirdDto, LatLng, SightingDto, SpotCheckinSummaryDto } from "@kinmen/shared";

export interface BirdRoute {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  stops: string[]; // 對應 sightings.locationName
  checkinSummaries?: SpotCheckinSummaryDto[];
}

export const KINMEN_ROUTES: BirdRoute[] = [
  {
    id: "west-wetland",
    title: "🌊 西半島濕地水鳥線",
    subtitle: "慈湖 → 寧湖 → 延平路 → 浯江溪口（水鳥・鸕鷀・高蹺鴴）",
    duration: "半日約 2.5 小時",
    stops: ["金寧鄉 慈湖路三段", "金寧鄉 寧湖路", "金城鎮 延平路", "金城鎮 浯江北堤路"],
  },
  {
    id: "east-forest",
    title: "🌳 東半島林鳥蜂虎線",
    subtitle: "太武山玉章路 → 士校路 → 三多路（戴勝・栗喉蜂虎・太陽鳥）",
    duration: "半日約 2 小時",
    stops: ["金湖鎮 玉章路", "金湖鎮 士校路", "金湖鎮 三多路"],
  },
  {
    id: "lieyu-island",
    title: "🏝️ 烈嶼（小金門）生態線",
    subtitle: "烈嶼鄉 → 金城鎮 延平路（戴勝・褐翅鴉鵑・魚鷹・蠣鴴）",
    duration: "半日約 3 小時",
    stops: ["烈嶼鄉", "金城鎮 延平路"],
  },
];

function distanceKm(a: LatLng, b: LatLng) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

const formatDist = (km: number) => (km < 1 ? `${Math.round(km * 1000)} 公尺` : `${km.toFixed(1)} 公里`);

interface Props {
  visible: boolean;
  birds: BirdDto[];
  sightings: SightingDto[];
  activeRouteId: string | null;
  onSelectRoute: (routeId: string | null) => void;
  onPickSighting: (s: SightingDto) => void;
  onClose: () => void;
  checkinSummaries?: SpotCheckinSummaryDto[];
}

export default function ExplorePanel({
  visible, birds, sightings, activeRouteId, onSelectRoute, onPickSighting, onClose, checkinSummaries,
}: Props) {
  const [tab, setTab] = useState<"routes" | "nearby">("routes");
  const [userPos, setUserPos] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState<string | null>(null);

  const birdBySlug = useMemo(() => new Map(birds.map((b) => [b.slug, b])), [birds]);

  // 把棲地依地點聚合成熱點清單
  const hotspots = useMemo(() => {
    const map = new Map<string, { locationName: string; lat: number; lng: number; items: SightingDto[] }>();
    for (const s of sightings) {
      const existing = map.get(s.locationName);
      if (existing) existing.items.push(s);
      else map.set(s.locationName, { locationName: s.locationName, lat: s.lat, lng: s.lng, items: [s] });
    }
    return [...map.values()];
  }, [sightings]);

  const nearbyHotspots = useMemo(() => {
    if (!userPos) return [];
    return hotspots
      .map((h) => ({ ...h, km: distanceKm(userPos, { lat: h.lat, lng: h.lng }) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 5);
  }, [hotspots, userPos]);

  const locate = () => {
    if (!navigator.geolocation) return setLocErr("此瀏覽器不支援 GPS 定位");
    setLocErr(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
        (p) => {
        setLocating(false);
        setUserPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        },
        (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
            setLocErr(
            "你先前拒絕了位置存取，瀏覽器無法再次彈出詢問視窗。請點網址列旁的「網站設定圖示（⚙️ / 🔒 / 大小）→ 位置 → 允許」，或直接點下方金門地區按鈕查詢！"
            );
        } else {
            setLocErr("暫時無法取得定位訊號，可直接點下方金門地區按鈕查詢。");
        }
        },
        { timeout: 8000 }
    );
    };

  const outsideKinmen = nearbyHotspots.length > 0 && nearbyHotspots[0].km > 30;
  const activeRoute = KINMEN_ROUTES.find((r) => r.id === activeRouteId) ?? null;
  
  return (
    <div className={`${visible ? "" : "hidden"} absolute inset-x-0 bottom-0 z-20 max-h-[65dvh] space-y-3 overflow-y-auto rounded-t-2xl border-t border-slate-700/80 bg-slate-900/95 p-4 text-slate-100 shadow-2xl backdrop-blur md:inset-x-auto md:bottom-auto md:left-3 md:top-3 md:max-h-[calc(100%-1.5rem)] md:w-96 md:rounded-xl md:border-t-0`}>
      <div className="mx-auto h-1 w-10 rounded-full bg-slate-600 md:hidden" />

      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">🧭 金門實地賞鳥探索</h2>
        <button type="button" onClick={onClose} className="px-2 text-slate-400 hover:text-white" aria-label="關閉">
          ✕
        </button>
      </div>

      <div className="flex gap-2 text-xs font-medium">
        <button
          type="button"
          onClick={() => setTab("routes")}
          className={`flex-1 rounded-lg py-2 transition ${tab === "routes" ? "bg-sky-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
        >
          🗺️ 經典半日路線
        </button>
        <button
          type="button"
          onClick={() => setTab("nearby")}
          className={`flex-1 rounded-lg py-2 transition ${tab === "nearby" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
        >
          📍 找離我最近鳥點
        </button>
      </div>

      {tab === "routes" ? (
        <div className="space-y-2.5">
          {KINMEN_ROUTES.map((r) => {
            const active = r.id === activeRouteId;
            return (
              <div
                key={r.id}
                className={`rounded-xl border p-3 transition ${
                  active ? "border-sky-500 bg-sky-950/40" : "border-slate-700/80 bg-slate-800/70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">{r.title}</h3>
                    <p className="mt-0.5 text-[11px] text-slate-400">{r.duration} · {r.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectRoute(active ? null : r.id)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      active ? "bg-rose-600 text-white" : "bg-sky-600 text-white hover:bg-sky-500"
                    }`}
                  >
                    {active ? "取消路線" : "在地圖顯示"}
                  </button>
                </div>

                {active && (
                  <div className="mt-3 space-y-2 border-t border-slate-700/70 pt-2.5">
                    {r.stops.map((stopName, i) => {
                      const spot = hotspots.find((h) => h.locationName === stopName);
                      if (!spot) return null;
                      return (
                        <div key={stopName} className="rounded-lg bg-slate-900/70 p-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sky-300">
                              第 {i + 1} 站：{spot.locationName}
                              {(() => { const cs = checkinSummaries?.find((c) => c.locationName === spot.locationName); return cs ? <span className="ml-1.5 text-[10px] text-emerald-300">👣 {cs.totalCount}次</span> : null; })()}
                            </span>
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}`}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 rounded bg-sky-700 px-2 py-0.5 text-[11px] text-white hover:bg-sky-600"
                            >
                              🧭 導航
                            </a>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {spot.items.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => onPickSighting(s)}
                                className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-amber-500 hover:text-slate-950"
                              >
                                {birdBySlug.get(s.birdSlug)?.nameZh ?? s.birdSlug}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {activeRoute && (
            <p className="text-[11px] text-slate-400">
              💡 沿線 3D 鳥類已同時顯示於地圖上，直接點鳥就能聽叫聲或打開近距離互動！
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={locate}
              disabled={locating}
              className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs font-semibold hover:bg-emerald-500 disabled:opacity-50"
            >
              {locating ? "定位中…" : "📍 定位找附近能看什麼鳥"}
            </button>
            <button
              type="button"
              onClick={() => {
                setLocErr(null);
                setUserPos({ lat: 24.448, lng: 118.41 }); // 金湖鎮示範座標
              }}
              className="rounded-lg bg-slate-800 px-2.5 py-2 text-[11px] text-slate-300 hover:bg-slate-700"
              title="人不在金門時可模擬在金湖鎮測試"
            >
              🧪 模擬在金門
            </button>
          </div>

          {locErr && <p className="rounded-lg bg-red-900/40 p-2 text-xs text-red-300">{locErr}</p>}
          
          <div className="space-y-1">
            <div className="text-[11px] text-slate-400">或直接選擇你目前所在／想去的金門區域：</div>
            <div className="flex flex-wrap gap-1.5">
                {[
                { name: "金寧／慈湖", lat: 24.462, lng: 118.312 },
                { name: "金城／市區", lat: 24.432, lng: 118.318 },
                { name: "金湖／山外", lat: 24.442, lng: 118.415 },
                { name: "金沙／馬山", lat: 24.492, lng: 118.425 },
                { name: "烈嶼（小金門）", lat: 24.430, lng: 118.235 },
                ].map((area) => (
                <button
                    key={area.name}
                    type="button"
                    onClick={() => {
                    setLocErr(null);
                    setUserPos({ lat: area.lat, lng: area.lng });
                    }}
                    className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-emerald-600 hover:text-white"
                >
                    📍 {area.name}
                </button>
                ))}
            </div>
          </div>
          {outsideKinmen && (
            <p className="rounded-lg bg-amber-950/40 p-2.5 text-[11px] leading-relaxed text-amber-200">
              你目前距離金門約 {Math.round(nearbyHotspots[0].km)} 公里。以下仍依方位列出最近的金門鳥點，抵達金門後點擊即可一鍵導航！
            </p>
          )}

          <div className="space-y-2">
            {nearbyHotspots.map((spot) => (
              <div key={spot.locationName} className="rounded-xl border border-slate-700/80 bg-slate-800/70 p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-100">{spot.locationName}</div>
                    <div className="text-[11px] text-emerald-300">距離約 {formatDist(spot.km)}</div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-lg bg-sky-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-sky-500"
                  >
                    🧭 導航
                  </a>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {spot.items.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onPickSighting(s)}
                      className="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-amber-500 hover:text-slate-950"
                    >
                      {birdBySlug.get(s.birdSlug)?.nameZh ?? s.birdSlug}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}