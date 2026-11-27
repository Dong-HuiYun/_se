import { useEffect, useMemo, useState } from "react";
import type { BirdDto, LatLng, ReportDto, SightingDto } from "@kinmen/shared";
import { fetchBirds, fetchReports, fetchSightings } from "./api/client";
import KinmenMap from "./components/map/KinmenMap";
import BirdList from "./components/bird/BirdList";
import DetailPanel from "./components/bird/DetailPanel";
import ReportForm from "./components/report/ReportForm";
import AskPanel from "./components/ai/AskPanel";

export default function App() {
  const [birds, setBirds] = useState<BirdDto[]>([]);
  const [sightings, setSightings] = useState<SightingDto[]>([]);
  const [reports, setReports] = useState<ReportDto[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterSlug, setFilterSlug] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [reporting, setReporting] = useState(false);
  const [picking, setPicking] = useState(false);
  const [coords, setCoords] = useState<LatLng | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    Promise.all([fetchBirds(), fetchSightings(), fetchReports().catch(() => [] as ReportDto[])])
      .then(([b, s, r]) => {
        setBirds(b);
        setSightings(s);
        setReports(r);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoaded(true));
  }, []);

  const visible = useMemo(
    () => (filterSlug ? sightings.filter((s) => s.birdSlug === filterSlug) : sightings),
    [sightings, filterSlug]
  );

  const selected = sightings.find((s) => s.id === selectedId) ?? null;
  const panelSlug = selected?.birdSlug ?? filterSlug;
  const panelBird = birds.find((b) => b.slug === panelSlug) ?? null;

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

  return (
    <div className="flex h-dvh flex-col bg-slate-950 text-slate-100 md:flex-row">
      <aside className="flex max-h-[34dvh] w-full shrink-0 flex-col overflow-y-auto border-slate-800 md:max-h-none md:w-80 md:border-r">
        <header className="border-b border-slate-800 p-4">
          <h1 className="text-lg font-bold">🐦 金門鳥類生態互動地圖</h1>
          <p className="mt-1 text-xs text-slate-400">點選鳥種篩選棲地，或直接點擊地圖上的 3D 鳥類</p>
        </header>
        {error ? (
          <p className="p-4 text-sm text-red-400">載入失敗：{error}</p>
        ) : !loaded ? (
          <p className="p-4 text-sm text-slate-400">載入中…</p>
        ) : (
          <BirdList birds={birds} filterSlug={filterSlug} onSelect={handleFilter} />
        )}
        <footer className="mt-auto p-3 text-center">
          <a href="#admin" className="text-xs text-slate-600 hover:text-slate-400">管理</a>
        </footer>
      </aside>

      <main className="relative min-h-0 min-w-0 flex-1">
        <KinmenMap
          birds={birds}
          sightings={visible}
          reports={reports}
          selectedSightingId={selectedId}
          onPick={(s) => setSelectedId(s?.id ?? null)}
          pickMode={picking}
          pickedCoords={coords}
          onMapPick={(c) => {
            setCoords(c);
            setPicking(false);
          }}
        />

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
          />
        )}
      </main>
    </div>
  );
}