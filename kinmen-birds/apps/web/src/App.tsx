import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ECO_CATEGORY_LABEL,
  type BirdDto, type EcoAlertDto, type InatLiveDto, type KinmenWeatherDto, type LatLng,
  type LiveMessageDto, type ObservationsFile, type ReportDto, type SightingDto, type SpotCheckinSummaryDto,
} from "@kinmen/shared";
import {
  fetchBirds, fetchCheckins, fetchEcoAlerts, fetchInatLive, fetchKinmenWeather,
  fetchLiveChat, fetchReports, fetchSightings, mediaUrl, postCheckin, toggleReportLike,
} from "./api/client";
import { fetchObservations } from "./api/observations";
import KinmenMap from "./components/map/KinmenMap";
import BirdList from "./components/bird/BirdList";
import DetailPanel from "./components/bird/DetailPanel";
import BirdInteractModal from "./components/bird/BirdInteractModal";
import ReportForm from "./components/report/ReportForm";
import AskPanel from "./components/ai/AskPanel";
import MonthSlider from "./components/map/MonthSlider";
import { loadPassport, savePassport, type PassportState } from "./lib/passport";
import ExplorePanel, { KINMEN_ROUTES } from "./components/explore/ExplorePanel";
import { identifyEnabled } from "./api/identify";
import QuickIdentifyModal from "./components/report/QuickIdentifyModal";
import LiveReportsCard from "./components/report/LiveReportsCard";
import QuizModal from "./components/quiz/QuizModal";
import ReportDetailModal from "./components/report/ReportDetailModal";
import WeatherBadge from "./components/map/WeatherBadge"; 
import DanmakuLayer, { type DanmakuItem } from "./components/community/DanmakuLayer";
import LiveChatModal from "./components/community/LiveChatModal";
import EcoReportModal from "./components/eco/EcoReportModal";
import OnlineBadge from "./components/map/OnlineBadge";
import MapLayersControl, { type LayerVisibility } from "./components/map/MapLayersControl";
import SizeCompareModal from "./components/bird/SizeCompareModal";
import DailyBirdModal from "./components/bird/DailyBirdModal";
import { useBackClose } from "./lib/useBackClose";

function liveWsUrl() {
  const apiBase = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, "");
  if (apiBase) return `${apiBase.replace(/^http/, "ws")}/api/live`;
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/api/live`;
}

export default function App() {
  const [birds, setBirds] = useState<BirdDto[]>([]);
  const [sightings, setSightings] = useState<SightingDto[]>([]);
  const [reports, setReports] = useState<ReportDto[]>([]);
  const [observations, setObservations] = useState<ObservationsFile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterSlug, setFilterSlug] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [weather, setWeather] = useState<KinmenWeatherDto | null>(null);
  const [layerVis, setLayerVis] = useState<LayerVisibility>({
    heat: true,
    reports: true,
    inat: true,
    eco: true,
    birds3d: true,
  });
  const [mobileListOpen, setMobileListOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [picking, setPicking] = useState(false);
  const [coords, setCoords] = useState<LatLng | null>(null);
  const [asking, setAsking] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [heatMonth, setHeatMonth] = useState<number | null>(null);
  const [passport, setPassport] = useState<PassportState>(loadPassport);

  const [exploring, setExploring] = useState(false);
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);

  const [returnToExplore, setReturnToExplore] = useState(false);

  const [quickModalTab, setQuickModalTab] = useState<"photo" | "guess" | null>(null);
  const [reportPreset, setReportPreset] = useState<{ birdSlug: string; photo: Blob } | null>(null);
  const [focusedReport, setFocusedReport] = useState<{ report: ReportDto; seq: number } | null>(null);

  const [inatLive, setInatLive] = useState<InatLiveDto[]>([]);
  const [focusedInat, setFocusedInat] = useState<{ item: InatLiveDto; seq: number } | null>(null);

  const [detailCollapsed, setDetailCollapsed] = useState(false);

  const [activeReportId, setActiveReportId] = useState<number | null>(null);
  const activeReport = useMemo(
    () => reports.find((r) => r.id === activeReportId) ?? null,
    [reports, activeReportId]
  );
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [liveNotice, setLiveNotice] = useState<ReportDto | null>(null);

  const [ecoAlerts, setEcoAlerts] = useState<EcoAlertDto[]>([]);
  const [liveMessages, setLiveMessages] = useState<LiveMessageDto[]>([]);
  const [checkinSummaries, setCheckinSummaries] = useState<SpotCheckinSummaryDto[]>([]);
  const [ecoOpen, setEcoOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const [danmakuEnabled, setDanmakuEnabled] = useState(true);
  const [danmakus, setDanmakus] = useState<DanmakuItem[]>([]);
  const laneSeq = useRef(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [jumpTarget, setJumpTarget] = useState<{
    lat: number;
    lng: number;
    label: string;
    note?: string;
    birdSlug?: string | null;
    seq: number;
  } | null>(null);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);

  const jumpToPoint = (opts: {
    birdSlug?: string | null;
    lat?: number | null;
    lng?: number | null;
    label?: string;
    note?: string;
  }) => {
    if (opts.lat !== null && opts.lat !== undefined && opts.lng !== null && opts.lng !== undefined) {
      setJumpTarget((prev) => ({
        lat: opts.lat!,
        lng: opts.lng!,
        label: opts.label || "即時鳥況位置",
        note: opts.note,
        birdSlug: opts.birdSlug,
        seq: (prev?.seq ?? 0) + 1,
      }));
      navigator.geolocation?.getCurrentPosition(
        (p) => setUserLocation({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => {},
        { timeout: 5000, maximumAge: 60_000 }
      );
      return;
    }
    if (opts.birdSlug) handleFilter(opts.birdSlug);
  };
  const pushDanmaku = (d: Omit<DanmakuItem, "uid" | "lane">) => {
    const lane = laneSeq.current++ % 3;
    const uid = `${Date.now()}-${laneSeq.current}`;
    setDanmakus((prev) => [...prev.slice(-12), { ...d, uid, lane }]);
  };

  const unlockExplored = (slug: string) => {
    setPassport((prev) => {
      if (prev.explored.includes(slug)) return prev;
      const next = { ...prev, explored: [...prev.explored, slug] };
      savePassport(next);
      return next;
    });
  };

  const unlockPhoto = (slug: string) => {
    setPassport((prev) => {
      if (prev.photographed.includes(slug)) return prev;
      const next = { ...prev, photographed: [...prev.photographed, slug] };
      savePassport(next);
      return next;
    });
  };

  useEffect(() => {
    let ws: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let hideNoticeTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      ws = new WebSocket(liveWsUrl());
      ws.onopen = () => {
        pingTimer = setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) ws.send("ping");
        }, 30_000);
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as
            | { type: "presence"; count: number }
            | { type: "new_report"; report: ReportDto }
            | { type: "chat_message"; item: LiveMessageDto }
            | { type: "chat_deleted"; id: number }
            | { type: "spot_checkin"; item: { locationName: string; birdSlug: string | null; birdNameZh: string | null; nickname: string; createdAt: string } }
            | { type: "eco_alert"; alert: EcoAlertDto };

          if (msg.type === "presence") {
            setOnlineCount(msg.count);
          } else if (msg.type === "new_report" && msg.report) {
            setReports((prev) => (prev.some((r) => r.id === msg.report.id) ? prev : [msg.report, ...prev]));
            setLiveNotice(msg.report);
            if (hideNoticeTimer) clearTimeout(hideNoticeTimer);
            hideNoticeTimer = setTimeout(() => setLiveNotice(null), 9000);
          } else if (msg.type === "chat_message" && msg.item) {
            setLiveMessages((prev) => (prev.some((x) => x.id === msg.item.id) ? prev : [...prev.slice(-39), msg.item]));
            pushDanmaku({
              kind: "chat",
              text: `💬 ${msg.item.authorName}：${msg.item.message}`,
              birdSlug: msg.item.birdSlug,
              lat: msg.item.lat,
              lng: msg.item.lng,
            });
          } else if (msg.type === "chat_deleted") {
            setLiveMessages((prev) => prev.filter((x) => x.id !== msg.id));
          } else if (msg.type === "spot_checkin" && msg.item) {
            const ck = msg.item;
            pushDanmaku({
              kind: "checkin",
              text: `📍 ${ck.nickname} 剛在「${ck.locationName}」打卡${ck.birdNameZh ? `（看${ck.birdNameZh}）` : ""}！`,
              birdSlug: ck.birdSlug,
            });
            fetchCheckins().then((res) => setCheckinSummaries(res.summaries)).catch(() => {});
          } else if (msg.type === "eco_alert" && msg.alert) {
            const al = msg.alert;
            setEcoAlerts((prev) => (prev.some((x) => x.id === al.id) ? prev : [al, ...prev]));
            pushDanmaku({
              kind: "eco",
              text: `⚠️ 新通報：${ECO_CATEGORY_LABEL[al.category]}（${al.locationHint || "金門"}）`,
              lat: al.lat,
              lng: al.lng,
            });
          }
        } catch {}
      };
      ws.onclose = () => {
        if (pingTimer) clearInterval(pingTimer);
        if (!disposed) retryTimer = setTimeout(connect, 4000);
      };
    };

    connect();
    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (hideNoticeTimer) clearTimeout(hideNoticeTimer);
      if (pingTimer) clearInterval(pingTimer);
      ws?.close();
    };
  }, []);

  useEffect(() => {
    
    Promise.all([
      fetchBirds(),
      fetchSightings(),
      fetchReports().catch(() => [] as ReportDto[]),
      fetchObservations().catch(() => null),
      fetchInatLive().catch(() => [] as InatLiveDto[]),
      fetchKinmenWeather().catch(() => null),
      fetchEcoAlerts().catch(() => [] as EcoAlertDto[]),
      fetchLiveChat().catch(() => [] as LiveMessageDto[]),
      fetchCheckins().catch(() => ({ summaries: [] as SpotCheckinSummaryDto[], recent: [] })),
    ]).then(([b, s, r, o, live, w, eco, chat, ck]) => {
      setBirds(b);
      setSightings(s);
      setReports(r);
      setObservations(o);
      setInatLive(live);
      setWeather(w);
      setEcoAlerts(eco);
      setLiveMessages(chat);
      setCheckinSummaries(ck.summaries);

      chat.slice(-2).forEach((m, idx) => {
        setTimeout(() => {
          pushDanmaku({
            kind: "chat",
            text: `💬 ${m.authorName}：${m.message}`,
            birdSlug: m.birdSlug,
            lat: m.lat,
            lng: m.lng,
          });
        }, 1200 + idx * 1800);
      });

      const sharedId = Number(new URLSearchParams(window.location.search).get("report"));
      if (sharedId && r.some((item) => item.id === sharedId)) {
        const target = r.find((item) => item.id === sharedId)!;
        setActiveReportId(target.id);
        setFocusedReport({ report: target, seq: 1 });
      }
    })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoaded(true));
  }, []);

  const activeRoute = useMemo(
    () => KINMEN_ROUTES.find((r) => r.id === activeRouteId) ?? null,
    [activeRouteId]
  );

  const visible3D = useMemo(() => {
    if (filterSlug) return sightings.filter((s) => s.birdSlug === filterSlug);
    if (activeRoute) return sightings.filter((s) => activeRoute.stops.includes(s.locationName));
    return [];
  }, [sightings, filterSlug, activeRoute]);

  const routeCoords = useMemo<[number, number][]>(() => {
    if (!activeRoute || filterSlug) return [];
    const pts: [number, number][] = [];
    for (const stop of activeRoute.stops) {
      const match = sightings.find((s) => s.locationName === stop);
      if (match) pts.push([match.lng, match.lat]);
    }
    return pts;
  }, [activeRoute, sightings, filterSlug]);

  const noLocation = useMemo(() => {
    const has = new Set(sightings.map((s) => s.birdSlug));
    return new Set(birds.filter((b) => !has.has(b.slug)).map((b) => b.slug));
  }, [birds, sightings]);

  const rankOf = useMemo(() => {
    const sorted = [...birds].sort((a, b) => (b.obsCount ?? 0) - (a.obsCount ?? 0));
    return new Map(sorted.map((b, i) => [b.slug, i + 1]));
  }, [birds]);

  const selected = sightings.find((s) => s.id === selectedId) ?? null;
  const panelSlug = selected?.birdSlug ?? filterSlug;
  const panelBird = birds.find((b) => b.slug === panelSlug) ?? null;
  const filterBird = birds.find((b) => b.slug === filterSlug) ?? null;
  useEffect(() => {
    setDetailCollapsed(false);
  }, [panelSlug]);
  const playCall = (birdSlug: string) => {
    const b = birds.find((x) => x.slug === birdSlug);
    const url = mediaUrl(b?.audioKey ?? null);
    if (!url) return;
    audioRef.current?.pause();
    const a = new Audio(url);
    a.volume = 0.85;
    audioRef.current = a;
    a.play().catch(() => {});
  };

  const handleFilter = (slug: string | null) => {
    setFilterSlug(slug);
    setSelectedId(null);
    setActiveRouteId(null);
    setExploring(false);
    setReturnToExplore(false);
    setMobileListOpen(false);
    setMoreOpen(false);
  };

  const closeReport = () => {
    setReporting(false);
    setPicking(false);
    setCoords(null);
    setReportPreset(null);
  };

  const [quizOpen, setQuizOpen] = useState(false);

  const handleToggleLike = async (id: number) => {
    try {
      const res = await toggleReportLike(id);
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, likeCount: res.likeCount } : r)));
      return res;
    } catch {
      return null;
    }
  };

  const busy =
  reporting || asking || exploring || Boolean(quickModalTab) ||
  quizOpen || ecoOpen || chatOpen || sizeOpen || dailyOpen;
  const [showCaption, setShowCaption] = useState(false);

  const caption = !loaded
    ? null
    : !observations
      ? "找不到熱力圖資料（public/data/observations.json）"
      : filterBird
        ? `熱力圖與 3D 標記：${filterBird.nameZh}`
        : "熱力圖：全部鳥類的目擊密度（不含位置受保護的鳥種）。選一種鳥可顯示 3D 標記。";

  useEffect(() => {
    if (!caption) {
      setShowCaption(false);
      return;
    }
    setShowCaption(true);
    const timer = setTimeout(() => setShowCaption(false), 3500);
    return () => clearTimeout(timer);
  }, [caption]);

  // ─── 手機返回鍵依開啟順序由上往下關閉視窗 ───
  useBackClose(Boolean(panelBird) && !detailCollapsed, () => setDetailCollapsed(true));
  useBackClose(mobileListOpen, () => setMobileListOpen(false));
  useBackClose(moreOpen, () => setMoreOpen(false));
  useBackClose(exploring, () => {
    setExploring(false);
    setReturnToExplore(false);
  });
  useBackClose(reporting, closeReport);
  useBackClose(asking, () => setAsking(false));
  useBackClose(Boolean(quickModalTab), () => setQuickModalTab(null));
  useBackClose(quizOpen, () => setQuizOpen(false));
  useBackClose(ecoOpen, () => {
    setEcoOpen(false);
    setPicking(false);
    setCoords(null);
  });
  useBackClose(chatOpen, () => setChatOpen(false));
  useBackClose(sizeOpen, () => setSizeOpen(false));
  useBackClose(dailyOpen, () => setDailyOpen(false));
  useBackClose(Boolean(activeReport), () => setActiveReportId(null));
  useBackClose(interacting, () => setInteracting(false));
  useBackClose(picking, () => setPicking(false));

  return (
    <div className="relative flex h-dvh bg-slate-950 text-slate-100">
      {/* 電腦版左側固定欄；手機版改為可收合的全螢幕抽屜 */}
      <aside
        className={`${
          mobileListOpen ? "fixed inset-0 z-30 flex" : "hidden"
        } w-full shrink-0 flex-col overflow-y-auto border-slate-800 bg-slate-950 md:static md:z-auto md:flex md:w-80 md:border-r`}
      >
        <header className="flex items-start justify-between gap-2 border-b border-slate-800 p-4">
          <div>
            <h1 className="text-lg font-bold">🐦 金門鳥類生態互動地圖</h1>
            <p className="mt-1 text-xs text-slate-400">
              依 iNaturalist 研究級觀察整理，共 {birds.length || "—"} 種鳥（各至少 80 筆紀錄）
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileListOpen(false)}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white md:hidden"
          >
            ✕ 地圖
          </button>
        </header>
        {error ? (
          <p className="p-4 text-sm text-red-400">載入失敗：{error}</p>
        ) : !loaded ? (
          <p className="p-4 text-sm text-slate-400">載入中…</p>
        ) : (
          <BirdList birds={birds} filterSlug={filterSlug} onSelect={handleFilter} noLocation={noLocation} rankOf={rankOf} passport={passport} onOpenGuess={() => { setMobileListOpen(false); setQuickModalTab("guess"); }}/>
        )}
        <footer className="mt-auto space-y-1 p-3 text-center">
          <p className="text-[10px] text-slate-600">
            資料來源：
            <a href="https://www.inaturalist.org/" target="_blank" rel="noreferrer" className="underline hover:text-slate-400">
              iNaturalist
            </a>{" "}
            貢獻者
          </p>
          <a href="#admin" className="text-xs text-slate-600 hover:text-slate-400">管理</a>
        </footer>
      </aside>

      <main className="relative min-h-0 min-w-0 flex-1">
        <KinmenMap
          birds={birds}
          sightings={visible3D}
          reports={reports}
          inatLive={inatLive}
          observations={observations}
          filterSlug={filterSlug}
          selectedSightingId={selectedId}
          routeCoords={routeCoords}
          onPick={(s) => {
            if (!s && panelBird && !detailCollapsed) {
              setDetailCollapsed(true);
              return;
            }
            setSelectedId(s?.id ?? null);
            if (s) {
              if (exploring) setReturnToExplore(true);
              setExploring(false);
              playCall(s.birdSlug);
              unlockExplored(s.birdSlug);
              setMoreOpen(false);
            }
          }}
          pickMode={picking}
          pickedCoords={coords}
          onMapPick={(c) => {
            setCoords(c);
            setPicking(false);
          }}
          filterMonth={heatMonth}
          focusedReport={focusedReport}
          focusedInat={focusedInat}
          onToggleReportLike={handleToggleLike}
          onOpenReportDetail={(r) => setActiveReportId(r.id)}
          timeOfDay={weather?.timeOfDay}
          ecoAlerts={ecoAlerts}
          jumpTarget={jumpTarget}
          userLocation={userLocation}
          onClearJump={() => setJumpTarget(null)}
          layerVis={layerVis}
        />

        {caption && !busy && (
          <div
            className={`pointer-events-none absolute bottom-24 right-3 z-10 max-w-[16rem] rounded-lg bg-slate-900/85 px-3 py-1.5 text-[11px] leading-snug text-slate-300 shadow transition-opacity duration-500 md:bottom-9 ${
              showCaption ? "opacity-100" : "opacity-0"
            } ${panelBird ? "hidden md:block" : ""}`}
          >
            {caption}
          </div>
        )}

        {weather && !busy && (
          <WeatherBadge
            weather={weather}
            className={`absolute left-3 top-3 md:top-[9.25rem] ${
              panelBird && !detailCollapsed ? "hidden md:block" : ""
            }`}
          />
        )}

        {/* 電腦版：頂部精簡單排工具列 */}
        {!busy && (
          <div className="hidden md:absolute md:left-3 md:top-3 md:z-20 md:flex md:items-center md:gap-2">
            <button
              type="button"
              onClick={() => {
                setReturnToExplore(false);
                setMoreOpen(false);
                setQuickModalTab(identifyEnabled ? "photo" : "guess");
              }}
              className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white shadow hover:bg-sky-500"
            >
              {identifyEnabled ? "📷 AI 認鳥" : "🔍 特徵猜鳥"}
            </button>
            <button
              type="button"
              onClick={() => { setReturnToExplore(false); setMoreOpen(false); setReporting(true); }}
              className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 shadow hover:bg-amber-400"
            >
              ＋ 回報賞鳥
            </button>
            <button
              type="button"
              onClick={() => { setMoreOpen(false); setExploring(true); }}
              className={`rounded-lg px-3 py-2 text-sm font-semibold shadow ${
                activeRouteId ? "bg-sky-500 text-slate-950 hover:bg-sky-400" : "bg-sky-800 text-white hover:bg-sky-700"
              }`}
            >
              🧭 實地探索
            </button>
            <button
              type="button"
              onClick={() => { setReturnToExplore(false); setMoreOpen(false); setChatOpen(true); }}
              className="rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white shadow hover:bg-teal-500"
            >
              💬 即時鳥況
            </button>

            {/* 電腦版「更多」下拉選單 */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className="rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm font-semibold text-slate-100 shadow backdrop-blur hover:bg-slate-800"
              >
                ✨ 更多 ▾
              </button>
              {moreOpen && (
                <div className="absolute left-0 top-full mt-1.5 flex w-44 flex-col gap-1 rounded-xl border border-slate-700 bg-slate-900/95 p-1.5 text-sm shadow-2xl backdrop-blur">
                  <button
                    type="button"
                    onClick={() => { setMoreOpen(false); setReturnToExplore(false); setQuizOpen(true); }}
                    className="rounded-lg px-3 py-2 text-left text-violet-300 hover:bg-slate-800"
                  >
                    🎧 聽音挑戰
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMoreOpen(false); setReturnToExplore(false); setAsking(true); }}
                    className="rounded-lg px-3 py-2 text-left text-emerald-300 hover:bg-slate-800"
                  >
                    🤖 AI 導覽
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      setReturnToExplore(false);
                      setCoords(null);
                      setPicking(false);
                      setEcoOpen(true);
                    }}
                    className="rounded-lg px-3 py-2 text-left text-rose-300 hover:bg-slate-800"
                  >
                    ⚠️ 生態通報
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMoreOpen(false); setReturnToExplore(false); setSizeOpen(true); }}
                    className="rounded-lg px-3 py-2 text-left text-sky-300 hover:bg-slate-800"
                  >
                    📏 真實體型 PK
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMoreOpen(false); setReturnToExplore(false); setDailyOpen(true); }}
                    className="rounded-lg px-3 py-2 text-left text-amber-300 hover:bg-slate-800"
                  >
                    🎴 今日守護鳥
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 手機版：專屬底部拇指工具列（未選鳥且無彈窗時顯示） */}
        {!busy && (!panelBird || detailCollapsed) && (
          <>
            {moreOpen && (
              <div className="fixed inset-x-3 bottom-16 z-30 grid grid-cols-2 gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/95 p-3 text-xs font-semibold shadow-2xl backdrop-blur md:hidden">
                <button
                  type="button"
                  onClick={() => { setMoreOpen(false); setReturnToExplore(false); setChatOpen(true); }}
                  className="rounded-xl bg-teal-700/90 py-2.5 text-white"
                >
                  💬 即時鳥況
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreOpen(false); setReturnToExplore(false); setQuizOpen(true); }}
                  className="rounded-xl bg-violet-700/90 py-2.5 text-white"
                >
                  🎧 聽音挑戰
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreOpen(false); setReturnToExplore(false); setAsking(true); }}
                  className="rounded-xl bg-emerald-700/90 py-2.5 text-white"
                >
                  🤖 AI 導覽
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setReturnToExplore(false);
                    setCoords(null);
                    setPicking(false);
                    setEcoOpen(true);
                  }}
                  className="rounded-xl bg-rose-700/90 py-2.5 text-white"
                >
                  ⚠️ 生態通報
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreOpen(false); setReturnToExplore(false); setSizeOpen(true); }}
                  className="rounded-xl bg-sky-700/90 py-2.5 text-white"
                >
                  📏 體型 PK
                </button>
                <button
                  type="button"
                  onClick={() => { setMoreOpen(false); setReturnToExplore(false); setDailyOpen(true); }}
                  className="rounded-xl bg-amber-600/90 py-2.5 text-white"
                >
                  🎴 今日守護鳥
                </button>
              </div>
            )}

            <nav className="fixed inset-x-0 bottom-0 z-20 grid h-14 grid-cols-5 border-t border-slate-800 bg-slate-950/95 text-[11px] font-medium text-slate-200 backdrop-blur md:hidden">
              <button
                type="button"
                onClick={() => { setMoreOpen(false); setMobileListOpen(true); }}
                className="flex flex-col items-center justify-center gap-0.5 hover:text-emerald-300"
              >
                <span className="text-base leading-none">🐦</span>
                <span className="truncate px-1">{filterBird ? filterBird.nameZh : "圖鑑"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setReturnToExplore(false);
                  setQuickModalTab(identifyEnabled ? "photo" : "guess");
                }}
                className="flex flex-col items-center justify-center gap-0.5 text-sky-300"
              >
                <span className="text-base leading-none">📷</span>
                <span>認鳥</span>
              </button>
              <button
                type="button"
                onClick={() => { setMoreOpen(false); setReturnToExplore(false); setReporting(true); }}
                className="flex flex-col items-center justify-center gap-0.5 text-amber-400"
              >
                <span className="text-base leading-none">➕</span>
                <span>回報</span>
              </button>
              <button
                type="button"
                onClick={() => { setMoreOpen(false); setExploring(true); }}
                className={`flex flex-col items-center justify-center gap-0.5 ${activeRouteId ? "text-sky-400" : "text-slate-200"}`}
              >
                <span className="text-base leading-none">🧭</span>
                <span>探索</span>
              </button>
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className={`flex flex-col items-center justify-center gap-0.5 ${moreOpen ? "text-emerald-400" : "text-slate-300"}`}
              >
                <span className="text-base leading-none">✨</span>
                <span>更多</span>
              </button>
            </nav>
          </>
        )}

        {/* 右上角在線鳥友數（位於地圖縮放指北針下方） */}
        {onlineCount !== null && (
          <OnlineBadge
            count={onlineCount}
            className={`absolute right-3 top-32 z-10 ${busy ? "hidden" : ""}`}
          />
        )}

        {!busy && (
          <MapLayersControl
            value={layerVis}
            onChange={setLayerVis}
            className={`absolute right-3 top-[10.5rem] ${panelBird && !detailCollapsed ? "hidden md:block" : ""}`}
          />
        )}

        {/* 管理員剛審核通過新回報時，全站頂部即時滑入通知 */}
        {liveNotice && (
          <div className="absolute inset-x-3 top-3 z-40 mx-auto flex max-w-md items-center justify-between gap-2 rounded-xl border border-amber-400/60 bg-slate-900/95 px-3 py-2.5 text-xs text-slate-100 shadow-2xl backdrop-blur">
            <span className="min-w-0 truncate">
              🎉 剛有鳥友{liveNotice.observerName ? `「${liveNotice.observerName}」` : ""}回報了{" "}
              <b className="text-amber-300">{liveNotice.count} 隻 {liveNotice.nameZh}</b>！
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const target = liveNotice;
                  setLiveNotice(null);
                  setFocusedReport((prev) => ({ report: target, seq: (prev?.seq ?? 0) + 1 }));
                }}
                className="rounded-lg bg-amber-500 px-2.5 py-1 font-semibold text-slate-950 hover:bg-amber-400"
              >
                飛去看
              </button>
              <button
                type="button"
                onClick={() => setLiveNotice(null)}
                className="rounded px-1.5 py-1 text-slate-400 hover:text-white"
                aria-label="關閉通知"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {reporting && (
          <ReportForm
            birds={birds}
            coords={coords}
            picking={picking}
            onPickingChange={setPicking}
            onCoordsChange={setCoords}
            onClose={closeReport}
            onUnlockPhoto={unlockPhoto}
            initialBirdSlug={reportPreset?.birdSlug}
            initialPhoto={reportPreset?.photo}
          />
        )}

        {asking && (
          <AskPanel birdSlug={panelBird?.slug ?? null} birdName={panelBird?.nameZh ?? null} onClose={() => setAsking(false)} />
        )}

        {!busy && panelBird && (
          <DetailPanel
            bird={panelBird}
            sightings={sightings.filter((s) => s.birdSlug === panelBird.slug)}
            selected={selected}
            onPickSighting={(s) => {
              setSelectedId(s.id);
              playCall(s.birdSlug);
            }}
            onClose={() => {
              setSelectedId(null);
              setFilterSlug(null);
              setInteracting(false);
              if (returnToExplore) {
                setExploring(true);
                setReturnToExplore(false);
              }
            }}
            onInteract={() => setInteracting(true)}
            rank={rankOf.get(panelBird.slug) ?? null}
            total={birds.length}
            noLocation={noLocation.has(panelBird.slug)}
            unlockedStatus={passport.photographed.includes(panelBird.slug) ? "photo" : passport.explored.includes(panelBird.slug) ? "explored" : null}
            collapsed={detailCollapsed}
            onCollapsedChange={setDetailCollapsed}
            checkinSummaries={checkinSummaries}
            onCheckin={async (locationName, birdSlug, nickname, note) => {
              await postCheckin({ locationName, birdSlug, nickname: nickname || undefined, note: note || undefined });
              const res = await fetchCheckins();
              setCheckinSummaries(res.summaries);
            }}
          />
        )}

        {!busy && interacting && panelBird && (
          <BirdInteractModal bird={panelBird} onClose={() => setInteracting(false)} onUnlockExplored={unlockExplored} timeOfDay={weather?.timeOfDay}/>
        )}

        {!busy && (
          <MonthSlider
            month={heatMonth}
            onChange={setHeatMonth}
            className={`absolute inset-x-3 md:inset-x-auto md:bottom-auto md:left-3 md:top-14 md:w-80 ${
              panelBird
                ? detailCollapsed
                  ? "bottom-[7.5rem] md:block"
                  : "hidden md:block"
                : "bottom-[4.25rem]"
            }`}
          />
        )}

        {exploring && (
          <ExplorePanel
            visible={exploring}
            birds={birds}
            sightings={sightings}
            activeRouteId={activeRouteId}
            onSelectRoute={(rid) => {
              setActiveRouteId(rid);
              setFilterSlug(null);
              setSelectedId(null);
            }}
            onPickSighting={(s) => {
              setSelectedId(s.id);
              setReturnToExplore(true);
              setExploring(false);
              playCall(s.birdSlug);
              unlockExplored(s.birdSlug);
            }}
            onClose={() => {
              setExploring(false);
              setReturnToExplore(false);
            }}
            checkinSummaries={checkinSummaries}
          />
        )}

        {!busy && (
          <LiveReportsCard
            reports={reports}
            inatLive={inatLive}
            onFocusReport={(r) => setFocusedReport((prev) => ({ report: r, seq: (prev?.seq ?? 0) + 1 }))}
            onFocusInat={(item) => setFocusedInat((prev) => ({ item, seq: (prev?.seq ?? 0) + 1 }))}
            onToggleLike={handleToggleLike}
            className={`absolute bottom-[4.25rem] right-3 md:bottom-auto md:right-14 md:top-3 ${
              panelBird ? "hidden md:block" : ""
            }`}
          />
        )}

        {quickModalTab && (
          <QuickIdentifyModal
            birds={birds}
            initialTab={quickModalTab}
            onUnlockPhoto={unlockPhoto}
            onProceedToReport={(birdSlug, photo) => {
              setQuickModalTab(null);
              setReportPreset({ birdSlug, photo });
              setReporting(true);
              navigator.geolocation?.getCurrentPosition(
                (p) => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }),
                () => {},
                { timeout: 5000 }
              );
            }}
            onSelectBirdOnMap={(slug) => {
              setQuickModalTab(null);
              handleFilter(slug);
            }}
            onClose={() => setQuickModalTab(null)}
          />
        )}

        {quizOpen && (
          <QuizModal birds={birds} onUnlockExplored={unlockExplored} onClose={() => setQuizOpen(false)} />
        )}

        {activeReport && (
          <ReportDetailModal
            report={activeReport}
            onToggleLike={handleToggleLike}
            onCommentAdded={(id) =>
              setReports((prev) =>
                prev.map((r) => (r.id === id ? { ...r, commentCount: (r.commentCount ?? 0) + 1 } : r))
              )
            }
            onViewBird={(slug) => {
              setActiveReportId(null);
              handleFilter(slug);
            }}
            onClose={() => setActiveReportId(null)}
          />
        )}

        <DanmakuLayer
          items={danmakus}
          enabled={danmakuEnabled && !busy}
          onExpire={(uid) => setDanmakus((prev) => prev.filter((x) => x.uid !== uid))}
          onClickItem={(item) => {
            jumpToPoint({
              birdSlug: item.birdSlug,
              lat: item.lat,
              lng: item.lng,
              label: item.text,
            });
          }}
        />

        {chatOpen && (
          <LiveChatModal
            birds={birds}
            sightings={sightings}
            messages={liveMessages}
            danmakuEnabled={danmakuEnabled}
            onToggleDanmaku={() => setDanmakuEnabled((v) => !v)}
            onMessageSent={(m) => {
              setLiveMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev.slice(-39), m]));
            }}
            onJumpToSpot={(opts) => {
              setChatOpen(false);
              jumpToPoint(opts);
            }}
            onClose={() => setChatOpen(false)}
          />
        )}

        {ecoOpen && (
          <EcoReportModal
            coords={coords}
            picking={picking}
            onPickingChange={setPicking}
            onCoordsChange={setCoords}
            onClose={() => {
              setEcoOpen(false);
              setPicking(false);
              setCoords(null);
            }}
          />
        )}

        {sizeOpen && <SizeCompareModal birds={birds} onClose={() => setSizeOpen(false)} />}

        {dailyOpen && (
          <DailyBirdModal
            birds={birds}
            sightings={sightings}
            weather={weather}
            onSelectOnMap={(slug) => {
              setDailyOpen(false);
              handleFilter(slug);
            }}
            onInteract={(slug) => {
              setDailyOpen(false);
              handleFilter(slug);
              setInteracting(true);
            }}
            onClose={() => setDailyOpen(false)}
          />
        )}
      </main>
    </div>
  );
}