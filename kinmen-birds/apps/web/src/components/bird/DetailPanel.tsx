import { ABUNDANCE_LABEL, RESIDENCY_LABEL, formatMonthRanges, type BirdDto, type SightingDto } from "@kinmen/shared";
import BirdMedia from "./BirdMedia";
import MonthChart from "./MonthChart";

interface Props {
  bird: BirdDto;
  sightings: SightingDto[];   // 該鳥種所有棲地
  selected: SightingDto | null;
  onPickSighting: (s: SightingDto) => void;
  onClose: () => void;
  rank: number | null;
  total: number;
  noLocation: boolean;        // 位置受保護：沒有任何棲地座標
}

export default function DetailPanel({ bird, sightings, selected, onPickSighting, onClose, rank, total, noLocation }: Props) {
  const descPending = bird.description.includes("簡介待補");

  return (
    <div className="absolute inset-x-3 bottom-3 max-h-[52%] overflow-y-auto rounded-xl bg-slate-900/90 p-4 text-slate-100 shadow-xl backdrop-blur md:right-auto md:w-96">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{bird.nameZh}</h2>
          <p className="text-xs text-slate-400">
            {bird.nameEn} · <i>{bird.scientificName}</i>
          </p>
        </div>
        <button onClick={onClose} className="rounded px-2 text-slate-400 hover:text-white" aria-label="關閉">
          ✕
        </button>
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
      )}

      {selected && (
        <dl className="mt-3 space-y-1 rounded-lg bg-slate-800/70 p-3 text-xs">
          <div><dt className="inline text-slate-400">地點：</dt><dd className="inline">{selected.locationName}</dd></div>
          {selected.habitatType && <div><dt className="inline text-slate-400">棲地：</dt><dd className="inline">{selected.habitatType}</dd></div>}
          {selected.bestSeason && <div><dt className="inline text-slate-400">出現季節：</dt><dd className="inline">{selected.bestSeason}</dd></div>}
          {selected.abundance && <div><dt className="inline text-slate-400">紀錄量：</dt><dd className="inline">{ABUNDANCE_LABEL[selected.abundance]}</dd></div>}
          {selected.notes && <div><dt className="inline text-slate-400">備註：</dt><dd className="inline">{selected.notes}</dd></div>}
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
