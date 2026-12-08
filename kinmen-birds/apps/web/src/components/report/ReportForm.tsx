import { useEffect, useMemo, useRef, useState } from "react";
import { reportInputSchema, type BirdDto, type LatLng } from "@kinmen/shared";
import { ApiError, submitReport } from "../../api/client";
import { identifyEnabled, identifyPhoto, type IdentifyResponse } from "../../api/identify";
import { compressImage } from "../../lib/image";
import Turnstile from "./Turnstile";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
const LOW_CONFIDENCE = 0.5; // 第一名低於這個機率時，提醒使用者要自己確認

const FIELD_LABEL: Record<string, string> = {
  birdSlug: "鳥種", lat: "位置（需在金門範圍內）", lng: "位置（需在金門範圍內）",
  observedAt: "觀察時間", count: "數量", observerName: "暱稱", notes: "備註",
  turnstileToken: "人機驗證", photo: "照片",
};
const labels = (fields: string[]) => [...new Set(fields.map((f) => FIELD_LABEL[f] ?? f))].join("、");
const norm = (s: string) => s.trim().toLowerCase();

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
  onUnlockPhoto?: (slug: string) => void;
  initialBirdSlug?: string;
  initialPhoto?: Blob | null;
}

const input = "w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-500";

export default function ReportForm({
  birds, coords, picking, onPickingChange, onCoordsChange, onClose, onUnlockPhoto, initialBirdSlug, initialPhoto,
}: Props) {
  const [birdSlug, setBirdSlug] = useState(initialBirdSlug ?? "");
  const [observedAt, setObservedAt] = useState(nowLocal);
  const [count, setCount] = useState("1");
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<Blob | null>(initialPhoto ?? null);
  const [preview, setPreview] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 照片辨識
  const [idBusy, setIdBusy] = useState(false);
  const [idResult, setIdResult] = useState<IdentifyResponse | null>(null);
  const [idError, setIdError] = useState<string | null>(null);
  const idSeq = useRef(0); // 換照片或移除照片後，忽略還沒回來的舊辨識結果

  const slug = birdSlug || birds[0]?.slug || "";

  // 只要 photo 有值就建立預覽網址，並在更換或卸載時才釋放
  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const resetIdentify = () => {
    idSeq.current += 1;
    setIdBusy(false);
    setIdResult(null);
    setIdError(null);
  };

  // 把辨識結果（學名）對應回網站的鳥種；對不到的略過
  const suggestions = useMemo(() => {
    if (!idResult) return [];
    return idResult.top.flatMap((t) => {
      const bird = birds.find((b) => norm(b.scientificName) === norm(t.scientific_name));
      return bird ? [{ bird, prob: t.prob }] : [];
    });
  }, [idResult, birds]);

  const [locSource, setLocSource] = useState<"map" | "gps" | null>(null);
  const [locating, setLocating] = useState(false);
  const [locDenied, setLocDenied] = useState(false);

  const locateMe = () => {
    if (!navigator.geolocation) {
      setError("此瀏覽器不支援定位，請改用地圖點選");
      return;
    }
    setError(null);
    setLocDenied(false);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        setLocSource("gps");
        onCoordsChange({ lat: p.coords.latitude, lng: p.coords.longitude });
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocDenied(true);
        } else {
          setError("暫時抓不到 GPS 訊號，請改用「在地圖上點選」");
        }
      },
      { timeout: 8000 }
    );
  };

  async function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // 允許重複選同一個檔案
    if (!file) return;
    setError(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError("只接受 JPG、PNG、WebP 圖片");

    setPhotoBusy(true);
    try {
      const blob = await compressImage(file);
      resetIdentify();
      setPhoto(blob);
    } catch {
      setError("無法處理這張圖片，請換一張");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleIdentify() {
    if (!photo || idBusy) return;
    const seq = ++idSeq.current;
    setIdBusy(true);
    setIdError(null);
    setIdResult(null);
    try {
      const result = await identifyPhoto(photo);
      if (seq !== idSeq.current) return; // 使用者已經換照片或移除照片
      setIdResult(result);
      const topSci = result.top[0]?.scientific_name;
      if (topSci) {
        const matched = birds.find((b) => norm(b.scientificName) === norm(topSci));
        if (matched) onUnlockPhoto?.(matched.slug);
      }
    } catch (err) {
      if (seq !== idSeq.current) return;
      setIdError(err instanceof Error ? err.message : "辨識失敗");
    } finally {
      if (seq === idSeq.current) setIdBusy(false);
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
      onUnlockPhoto?.(parsed.data.birdSlug);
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
        className={`absolute inset-x-0 bottom-0 z-20 max-h-[68dvh] space-y-3 overflow-y-auto rounded-t-2xl border-t border-slate-700/80 bg-slate-900/95 p-4 text-slate-100 shadow-2xl backdrop-blur md:inset-x-auto md:bottom-auto md:left-3 md:top-3 md:max-h-[calc(100%-1.5rem)] md:w-96 md:rounded-xl md:border-t-0 ${picking ? "hidden" : ""}`}
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-slate-600 md:hidden" />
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
                <button
                  type="button"
                  onClick={() => {
                    setLocSource("map");
                    onPickingChange(true);
                  }}
                  className={`flex-1 rounded-lg py-2 transition ${
                    locSource === "map"
                      ? "bg-amber-500 font-medium text-slate-950"
                      : "bg-slate-700 text-slate-100 hover:bg-slate-600"
                  }`}
                >
                  在地圖上點選
                </button>
                <button
                  type="button"
                  onClick={locateMe}
                  disabled={locating}
                  className={`flex-1 rounded-lg py-2 transition disabled:opacity-50 ${
                    locSource === "gps"
                      ? "bg-amber-500 font-medium text-slate-950"
                      : "bg-slate-700 text-slate-100 hover:bg-slate-600"
                  }`}
                >
                  {locating ? "定位中…" : "使用我的位置"}
                  {locDenied && (
                    <div className="mt-1.5 rounded-lg border border-amber-500/40 bg-amber-950/50 p-2 text-[11px] leading-relaxed text-amber-200">
                      ⚠️ 你先前已拒絕位置權限，瀏覽器已鎖定不再彈窗。
                      <br />
                      請點網址列旁的 <b>網站設定圖示（⚙️ / 🔒 / 大小）→ 位置資訊 → 改成「允許」</b>，或直接點左邊<b>「在地圖上點選」</b>！
                    </div>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-400">
                {coords ? `已選：${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : "尚未選擇（需在金門範圍內）"}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  <button
                    type="button"
                    onClick={() => { setPhoto(null); setPreview(null); resetIdentify(); }}
                    className="text-xs text-red-400 hover:underline"
                  >
                    移除照片
                  </button>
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

            {photo && identifyEnabled && (
              <div className="space-y-2 rounded-lg bg-slate-800/60 p-3">
                <button
                  type="button"
                  onClick={handleIdentify}
                  disabled={idBusy}
                  className="w-full rounded-lg bg-sky-700 py-2 text-sm font-medium hover:bg-sky-600 disabled:opacity-50"
                >
                  {idBusy ? "辨識中…" : "🔍 辨識這張照片的鳥種"}
                </button>

                {idError && <p className="rounded bg-red-900/40 p-2 text-xs text-red-300">{idError}</p>}

                {idResult && (
                  <div className="space-y-1.5">
                    {suggestions.length === 0 ? (
                      <p className="text-xs text-slate-400">沒有可對應的結果，請自己選擇鳥種。</p>
                    ) : (
                      <>
                        <p className="text-xs text-slate-400">辨識結果（僅供參考），點選即可套用到上方「鳥種」：</p>
                        <div className="flex flex-wrap gap-1.5">
                          {suggestions.map(({ bird, prob }) => (
                            <button
                              key={bird.slug}
                              type="button"
                              onClick={() => setBirdSlug(bird.slug)}
                              className={`rounded-full px-3 py-1 text-xs transition ${
                                slug === bird.slug ? "bg-emerald-600 text-white" : "bg-slate-700 hover:bg-slate-600"
                              }`}
                            >
                              {bird.nameZh} {Math.round(prob * 100)}%
                            </button>
                          ))}
                        </div>
                        {suggestions[0].prob < LOW_CONFIDENCE && (
                          <p className="text-xs text-amber-300">第一名的把握偏低，請自己再確認。</p>
                        )}
                      </>
                    )}
                    <p className="text-[11px] leading-relaxed text-slate-500">
                      {idResult.route_text}。模型只認得本站收錄的 {birds.length} 種鳥，遇到其他鳥會被歸成最接近的一種。
                      這張照片只送到辨識服務，不會因此被儲存。
                    </p>
                  </div>
                )}
              </div>
            )}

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
