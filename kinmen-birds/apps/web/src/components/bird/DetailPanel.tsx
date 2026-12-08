import { ABUNDANCE_LABEL, RESIDENCY_LABEL, formatMonthRanges, type BirdDto, type SightingDto } from "@kinmen/shared";
import BirdMedia from "./BirdMedia";
import MonthChart from "./MonthChart";

interface Props {
  bird: BirdDto;
  sightings: SightingDto[];
  selected: SightingDto | null;
  onPickSighting: (s: SightingDto) => void;
  onClose: () => void;
  onInteract: () => void;
  rank: number | null;
  total: number;
  noLocation: boolean;
  unlockedStatus?: "photo" | "explored" | null;
  collapsed: boolean;
  onCollapsedChange: (v: boolean) => void;
}

export default function DetailPanel({
  bird, sightings, selected, onPickSighting, onClose, onInteract,
  rank, total, noLocation, unlockedStatus, collapsed, onCollapsedChange,
}: Props) {
  const descPending = bird.description.includes("簡介待補");

  if (collapsed) {
    return (
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-2 rounded-t-2xl border-t border-slate-700/80 bg-slate-900/95 px-3 py-2.5 text-slate-100 shadow-2xl backdrop-blur md:inset-x-auto md:bottom-3 md:left-3 md:w-96 md:rounded-xl md:border-t-0">
        <button type="button" onClick={() => onCollapsedChange(false)} className="min-w-0 flex-1 text-left">
          <div className="truncate text-sm font-bold">🐦 {bird.nameZh}</div>
          <div className="truncate text-[11px] text-slate-400">
            {selected ? selected.locationName : "地圖顯示此鳥種中 · 點此展開介紹"}
          </div>
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onInteract}
            className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            ✨ 互動
          </button>
          <button
            type="button"
            onClick={() => onCollapsedChange(false)}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
          >
            ▴ 展開
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="退出此鳥種"
            title="退出此鳥種"
          >
            ✕
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 max-h-[55dvh] overflow-y-auto rounded-t-2xl border-t border-slate-700/80 bg-slate-900/95 p-4 text-slate-100 shadow-2xl backdrop-blur md:inset-x-auto md:bottom-3 md:left-3 md:max-h-[60%] md:w-96 md:rounded-xl md:border-t-0">
      <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-600 md:hidden" />

      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{bird.nameZh}</h2>
          <p className="text-xs text-slate-400">
            {bird.nameEn} · <i>{bird.scientificName}</i>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onCollapsedChange(true)}
            className="rounded-lg bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700 hover:text-white"
            title="收起面板以查看地圖"
          >
            ▾ 收起
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="關閉"
            title="退出此鳥種"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
        <span className="rounded bg-emerald-700 px-2 py-0.5">{RESIDENCY_LABEL[bird.residency]}</span>
        {rank && (
          <span className="rounded bg-slate-700 px-2 py-0.5">
            目擊數第 {rank} / {total} 名
          </span>
        )}
        {bird.iucnStatus && <span className="rounded bg-slate-700 px-2 py-0.5">IUCN {bird.iucnStatus}</span>}
        {bird.twProtectionLevel && (
          <span className="rounded bg-red-700 px-2 py-0.5">保育類 {bird.twProtectionLevel} 級</span>
        )}
        {unlockedStatus === "photo" && (
          <span className="rounded bg-amber-500/20 px-2 py-0.5 text-amber-300">📷 已拍鳥打卡</span>
        )}
        {unlockedStatus === "explored" && (
          <span className="rounded bg-sky-500/20 px-2 py-0.5 text-sky-300">✨ 已互動認識</span>
        )}
      </div>

      <div className="mt-3">
        <div className="mb-1 flex items-baseline justify-between text-xs text-slate-400">
          <span>每月目擊筆數（綠色 = 判定為出現的月份）</span>
          <span>共 {bird.obsCount ?? 0} 筆</span>
        </div>
        <MonthChart counts={bird.monthCounts} presentMonths={bird.presentMonths} />
        <p className="mt-1 text-xs text-slate-400">出現月份：{formatMonthRanges(bird.presentMonths)}</p>
      </div>

      <BirdMedia key={bird.slug} bird={bird} />

      <button
        type="button"
        onClick={onInteract}
        className="mt-3 w-full rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950 shadow transition hover:bg-amber-400"
      >
        ✨ 近距離 3D 互動 / 餵食這隻鳥
      </button>

      <p className={`mt-3 text-sm leading-relaxed ${descPending ? "italic text-slate-400" : "text-slate-200"}`}>
        {bird.description}
      </p>
      {bird.habits && <p className="mt-2 text-sm text-slate-400">習性：{bird.habits}</p>}

      <h3 className="mt-4 text-sm font-semibold">觀察地點</h3>
      {noLocation ? (
        <p className="mt-1.5 rounded-lg bg-slate-800/70 p-3 text-xs leading-relaxed text-slate-300">
          這個鳥種在 iNaturalist 上的座標全部被模糊化（位置受到保護），為了尊重這項保護，本站不顯示牠的棲地位置，
          也不推測。上方的月份統計不受影響。
        </p>
      ) : (
        <>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {sightings.map((s) => (
              <button
                key={s.id}
                onClick={() => onPickSighting(s)}
                className={`rounded-full px-3 py-1 text-xs transition ${
                  selected?.id === s.id ? "bg-amber-500 text-slate-950" : "bg-slate-700 hover:bg-slate-600"
                }`}
              >
                {s.locationName}
              </button>
            ))}
          </div>
          {sightings.length > 0 && !selected && (
            <p className="mt-1.5 text-[11px] text-slate-400">點選任一地點可飛往 3D 鳥點並開啟 Google Maps 導航</p>
          )}
        </>
      )}

      {selected && (
        <dl className="mt-3 space-y-1 rounded-lg bg-slate-800/70 p-3 text-xs">
          <div><dt className="inline text-slate-400">地點：</dt><dd className="inline">{selected.locationName}</dd></div>
          {selected.habitatType && <div><dt className="inline text-slate-400">棲地：</dt><dd className="inline">{selected.habitatType}</dd></div>}
          {selected.bestSeason && <div><dt className="inline text-slate-400">出現季節：</dt><dd className="inline">{selected.bestSeason}</dd></div>}
          {selected.abundance && <div><dt className="inline text-slate-400">紀錄量：</dt><dd className="inline">{ABUNDANCE_LABEL[selected.abundance]}</dd></div>}
          {selected.notes && <div><dt className="inline text-slate-400">備註：</dt><dd className="inline">{selected.notes}</dd></div>}
          <div className="pt-2">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 py-2 font-medium text-white hover:bg-sky-500"
            >
              🧭 Google Maps 導航到這個鳥點
            </a>
          </div>
        </dl>
      )}

      <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
        目擊資料來源：
        <a href="https://www.inaturalist.org/" target="_blank" rel="noreferrer" className="underline hover:text-slate-300">
          iNaturalist
        </a>
        {" "}貢獻者的研究級觀察。紀錄量反映賞鳥者拍到的次數，不等於族群數量。
      </p>
    </div>
  );
}