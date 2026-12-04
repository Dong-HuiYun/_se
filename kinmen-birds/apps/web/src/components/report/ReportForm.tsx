import { useEffect, useState } from "react";
import { reportInputSchema, type BirdDto, type LatLng } from "@kinmen/shared";
import { ApiError, submitReport } from "../../api/client";
import { compressImage } from "../../lib/image";
import Turnstile from "./Turnstile";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

const FIELD_LABEL: Record<string, string> = {
  birdSlug: "鳥種", lat: "位置（需在金門範圍內）", lng: "位置（需在金門範圍內）",
  observedAt: "觀察時間", count: "數量", observerName: "暱稱", notes: "備註",
  turnstileToken: "人機驗證", photo: "照片",
};
const labels = (fields: string[]) => [...new Set(fields.map((f) => FIELD_LABEL[f] ?? f))].join("、");

const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

interface Props {
  birds: BirdDto[];
  coords: LatLng | null;
  picking: boolean;
  onPickingChange: (v: boolean) => void;
  onCoordsChange: (c: LatLng | null) => void;
  onClose: () => void;
}

const input = "w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-500";

export default function ReportForm({ birds, coords, picking, onPickingChange, onCoordsChange, onClose }: Props) {
  const [birdSlug, setBirdSlug] = useState("");
  const [observedAt, setObservedAt] = useState(nowLocal);
  const [count, setCount] = useState("1");
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const slug = birdSlug || birds[0]?.slug || "";

  // preview 換掉或元件卸載時釋放舊的 object URL
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const locateMe = () =>
    navigator.geolocation.getCurrentPosition(
      (p) => onCoordsChange({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setError("無法取得定位，請改用地圖點選"),
      { timeout: 8000 }
    );

  async function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // 允許重複選同一個檔案
    if (!file) return;
    setError(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError("只接受 JPG、PNG、WebP 圖片");

    setPhotoBusy(true);
    try {
      const blob = await compressImage(file);
      setPhoto(blob);
      setPreview(URL.createObjectURL(blob));
    } catch {
      setError("無法處理這張圖片，請換一張");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!coords) return setError("請先選擇觀察位置");
    if (!token) return setError("請先完成人機驗證");
    const when = new Date(observedAt);
    if (Number.isNaN(when.getTime())) return setError("請輸入觀察時間");

    const parsed = reportInputSchema.safeParse({
      birdSlug: slug,
      lat: coords.lat,
      lng: coords.lng,
      observedAt: when.toISOString(),
      count: Number(count),
      observerName: name.trim() || undefined,
      notes: notes.trim() || undefined,
      turnstileToken: token,
    });
    if (!parsed.success) {
      return setError("請檢查欄位：" + labels(parsed.error.issues.map((i) => String(i.path[0]))));
    }

    setSubmitting(true);
    try {
      await submitReport(parsed.data, photo ?? undefined);
      setDone(true);
    } catch (err) {
      const fields = err instanceof ApiError && err.fields.length ? `（${labels(err.fields)}）` : "";
      setError((err instanceof Error ? err.message : "送出失敗") + fields);
      setToken(null);
      setTsKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  }

  const banner = picking && (
    <div className="absolute left-3 top-3 z-10 flex items-center gap-3 rounded-lg bg-amber-500 px-3 py-2 text-sm font-medium text-slate-950 shadow">
      請在地圖上點選觀察位置
      <button onClick={() => onPickingChange(false)} className="rounded bg-black/20 px-2 py-0.5 text-xs">取消</button>
    </div>
  );

  return (
    <>
      {banner}
      <form
        onSubmit={handleSubmit}
        className={`absolute inset-x-3 top-3 z-10 max-h-[calc(100%-1.5rem)] space-y-3 overflow-y-auto rounded-xl bg-slate-900/95 p-4 text-slate-100 shadow-xl backdrop-blur md:right-auto md:w-96 ${picking ? "hidden" : ""}`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">回報賞鳥</h2>
          <button type="button" onClick={onClose} className="px-2 text-slate-400 hover:text-white" aria-label="關閉">✕</button>
        </div>

        {done ? (
          <div className="space-y-3 text-sm">
            <p className="rounded-lg bg-emerald-900/50 p-3">已送出！回報會在審核通過後顯示於地圖上。</p>
            <button type="button" onClick={onClose} className="w-full rounded-lg bg-emerald-600 py-2 font-medium">完成</button>
          </div>
        ) : (
          <>
            <label className="block space-y-1 text-sm">
              <span className="text-slate-300">鳥種</span>
              <select className={input} value={slug} onChange={(e) => setBirdSlug(e.target.value)}>
                {birds.map((b) => <option key={b.slug} value={b.slug}>{b.nameZh}（{b.nameEn}）</option>)}
              </select>
            </label>

            <div className="space-y-1 text-sm">
              <span className="text-slate-300">觀察位置</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => onPickingChange(true)} className="flex-1 rounded-lg bg-amber-500 py-2 font-medium text-slate-950">在地圖上點選</button>
                <button type="button" onClick={locateMe} className="flex-1 rounded-lg bg-slate-700 py-2">使用我的位置</button>
              </div>
              <p className="text-xs text-slate-400">
                {coords ? `已選：${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : "尚未選擇（需在金門範圍內）"}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-sm">
                <span className="text-slate-300">觀察時間</span>
                <input type="datetime-local" className={input} value={observedAt} max={nowLocal()} onChange={(e) => setObservedAt(e.target.value)} />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="text-slate-300">數量</span>
                <input type="number" min={1} max={5000} className={input} value={count} onChange={(e) => setCount(e.target.value)} />
              </label>
            </div>

            <label className="block space-y-1 text-sm">
              <span className="text-slate-300">暱稱（選填）</span>
              <input className={input} maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="匿名" />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="text-slate-300">備註（選填）</span>
              <textarea className={input} rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </label>

            <div className="space-y-1 text-sm">
              <span className="text-slate-300">照片（選填，一張）</span>
              {preview ? (
                <div className="space-y-2">
                  <img src={preview} alt="預覽" className="max-h-40 rounded-lg" />
                  <button type="button" onClick={() => { setPhoto(null); setPreview(null); }} className="text-xs text-red-400 hover:underline">移除照片</button>
                </div>
              ) : (
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onPickPhoto}
                  disabled={photoBusy}
                  className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-700 file:px-3 file:py-2 file:text-sm file:text-slate-100"
                />
              )}
              <p className="text-[11px] text-slate-500">
                {photoBusy ? "處理中…" : "照片會在你的裝置上縮小並重新編碼（會移除拍攝位置等 EXIF 資訊），通過審核後才會公開。"}
              </p>
            </div>

            {SITE_KEY ? (
              <Turnstile key={tsKey} siteKey={SITE_KEY} onToken={setToken} />
            ) : (
              <p className="text-xs text-red-400">未設定 VITE_TURNSTILE_SITE_KEY</p>
            )}

            {error && <p className="rounded-lg bg-red-900/40 p-2 text-sm text-red-300">{error}</p>}

            <button
              type="submit"
              disabled={submitting || photoBusy || !token}
              className="w-full rounded-lg bg-emerald-600 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "送出中…" : "送出回報"}
            </button>
          </>
        )}
      </form>
    </>
  );
}