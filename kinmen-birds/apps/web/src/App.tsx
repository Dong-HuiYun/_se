import { useEffect, useMemo, useState } from "react";
import type { BirdDto, LatLng, ObservationsFile, ReportDto, SightingDto } from "@kinmen/shared";
import { fetchBirds, fetchReports, fetchSightings } from "./api/client";
import { fetchObservations } from "./api/observations";
import KinmenMap from "./components/map/KinmenMap";
import BirdList from "./components/bird/BirdList";
import DetailPanel from "./components/bird/DetailPanel";
import ReportForm from "./components/report/ReportForm";
import AskPanel from "./components/ai/AskPanel";

export default function App() {
  const [birds, setBirds] = useState<BirdDto[]>([]);
  const [sightings, setSightings] = useState<SightingDto[]>([]);
  const [reports, setReports] = useState<ReportDto[]>([]);
  const [observations, setObservations] = useState<ObservationsFile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterSlug, setFilterSlug] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [reporting, setReporting] = useState(false);
  const [picking, setPicking] = useState(false);
  const [coords, setCoords] = useState<LatLng | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    Promise.all([
      fetchBirds(),
      fetchSightings(),
      fetchReports().catch(() => [] as ReportDto[]),
      fetchObservations().catch(() => null), // 熱力圖資料缺了不該讓整個網站壞掉
    ])
      .then(([b, s, r, o]) => {
        setBirds(b);
        setSightings(s);
        setReports(r);
        setObservations(o);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoaded(true));
  }, []);

  // 沒選鳥種時不顯示 3D 鳥（改看熱力圖）；選了才顯示該鳥種的棲地
  const visible3D = useMemo(
    () => (filterSlug ? sightings.filter((s) => s.birdSlug === filterSlug) : []),
    [sightings, filterSlug]
  );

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

  const handleFilter = (slug: string | null) => {
    setFilterSlug(slug);
    setSelectedId(null);
  };

  const closeReport = () => {
    setReporting(false);
    setPicking(false);
    setCoords(null);
  };

  const busy = reporting || asking;

  const caption = !loaded
    ? null
    : !observations
      ? "找不到熱力圖資料（public/data/observations.json）"
      : filterBird
        ? `熱力圖與 3D 標記：${filterBird.nameZh}`
        : "熱力圖：全部鳥類的目擊密度（不含位置受保護的鳥種）。選一種鳥可顯示 3D 標記。";

  return (
    <div className="flex h-dvh flex-col bg-slate-950 text-slate-100 md:flex-row">
      <aside className="flex max-h-[38dvh] w-full shrink-0 flex-col overflow-y-auto border-slate-800 md:max-h-none md:w-80 md:border-r">
        <header className="border-b border-slate-800 p-4">
          <h1 className="text-lg font-bold">🐦 金門鳥類生態互動地圖</h1>
          <p className="mt-1 text-xs text-slate-400">
            依 iNaturalist 研究級觀察整理，共 {birds.length || "—"} 種鳥（各至少 80 筆紀錄）
          </p>
        </header>
        {error ? (
          <p className="p-4 text-sm text-red-400">載入失敗：{error}</p>
        ) : !loaded ? (
          <p className="p-4 text-sm text-slate-400">載入中…</p>
        ) : (
          <BirdList birds={birds} filterSlug={filterSlug} onSelect={handleFilter} noLocation={noLocation} rankOf={rankOf} />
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
          observations={observations}
          filterSlug={filterSlug}
          selectedSightingId={selectedId}
          onPick={(s) => setSelectedId(s?.id ?? null)}
          pickMode={picking}
          pickedCoords={coords}
          onMapPick={(c) => {
            setCoords(c);
            setPicking(false);
          }}
        />

        {caption && (
          <div className="pointer-events-none absolute bottom-9 right-3 z-10 max-w-[16rem] rounded-lg bg-slate-900/80 px-3 py-1.5 text-[11px] leading-snug text-slate-300">
            {caption}
          </div>
        )}

        {!busy && (
          <div className="absolute left-3 top-3 z-10 flex gap-2">
            <button
              onClick={() => setReporting(true)}
              className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 shadow hover:bg-amber-400"
            >
              ＋ 回報賞鳥
            </button>
            <button
              onClick={() => setAsking(true)}
              className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold shadow hover:bg-emerald-500"
            >
              🤖 AI 導覽
            </button>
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
            onPickSighting={(s) => setSelectedId(s.id)}
            onClose={() => {
              setSelectedId(null);
              setFilterSlug(null);
            }}
            rank={rankOf.get(panelBird.slug) ?? null}
            total={birds.length}
            noLocation={noLocation.has(panelBird.slug)}
          />
        )}
      </main>
    </div>
  );
}
