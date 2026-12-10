import { useEffect, useState } from "react";
import { ECO_CATEGORY_LABEL, ecoAlertInputSchema, type EcoCategory, type LatLng } from "@kinmen/shared";
import { ApiError, submitEcoAlert } from "../../api/client";
import { compressImage } from "../../lib/image";
import Turnstile from "../report/Turnstile";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

interface Props {
  coords: LatLng | null;
  picking: boolean;
  onPickingChange: (v: boolean) => void;
  onCoordsChange: (c: LatLng | null) => void;
  onClose: () => void;
}

const inputCls = "w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-rose-500";

export default function EcoReportModal({ coords, picking, onPickingChange, onCoordsChange, onClose }: Props) {
  const [category, setCategory] = useState<EcoCategory>("bird_net");
  const [locationHint, setLocationHint] = useState("");
  const [description, setDescription] = useState("");
  const [reporterName, setReporterName] = useState("");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locDenied, setLocDenied] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locSource, setLocSource] = useState<"map" | "gps" | null>(null);

  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }
    const u = URL.createObjectURL(photo);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [photo]);

  const locateMe = () => {
    if (!navigator.geolocation) return setError("此瀏覽器不支援定位，請改用地圖點選");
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
        if (err.code === err.PERMISSION_DENIED) setLocDenied(true);
        else setError("暫時無法取得定位，請改用地圖點選");
      },
      { timeout: 8000 }
    );
  };

  async function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError("只接受 JPG、PNG、WebP 圖片");
    setPhotoBusy(true);
    try {
      setPhoto(await compressImage(file));
    } catch {
      setError("無法處理這張照片，請換一張");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!coords) return setError("請先選擇發生地點");
    if (!token) return setError("請先完成人機驗證");

    const parsed = ecoAlertInputSchema.safeParse({
      category,
      lat: coords.lat,
      lng: coords.lng,
      locationHint: locationHint.trim() || undefined,
      description: description.trim(),
      reporterName: reporterName.trim() || undefined,
      turnstileToken: token,
    });
    if (!parsed.success) {
      return setError("請確認地點在金門範圍內，且填寫至少 3 字的現場說明");
    }

    setSubmitting(true);
    try {
      await submitEcoAlert(parsed.data, photo ?? undefined);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "送出失敗，請稍後再試");
      setToken(null);
      setTsKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  }

  const urgent = category === "bird_net" || category === "injured_bird";

  return (
    <>
      {picking && (
        <div className="absolute left-3 top-3 z-20 flex items-center gap-3 rounded-lg bg-rose-500 px-3 py-2 text-sm font-medium text-white shadow">
          請在地圖上點選發現地點
          <button type="button" onClick={() => onPickingChange(false)} className="rounded bg-black/25 px-2 py-0.5 text-xs">
            取消
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`absolute inset-x-0 bottom-0 z-20 max-h-[72dvh] space-y-3 overflow-y-auto rounded-t-2xl border-t border-slate-700/80 bg-slate-900/95 p-4 text-slate-100 shadow-2xl backdrop-blur md:inset-x-auto md:bottom-auto md:left-3 md:top-3 md:max-h-[calc(100%-1.5rem)] md:w-96 md:rounded-xl md:border-t-0 ${
          picking ? "hidden" : ""
        }`}
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-slate-600 md:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-rose-300">🛡️ 生態維護／危機通報</h2>
          <button type="button" onClick={onClose} className="px-2 text-slate-400 hover:text-white" aria-label="關閉">
            ✕
          </button>
        </div>

        {done ? (
          <div className="space-y-3 text-sm">
            <p className="rounded-lg bg-emerald-900/50 p-3 leading-relaxed">
              感謝你的通報！管理員確認後會以 ⚠️ 警戒標記顯示於地圖提醒志工協助。
            </p>
            <button type="button" onClick={onClose} className="w-full rounded-lg bg-emerald-600 py-2 font-medium">
              完成
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-1.5 text-xs">
              <span className="text-slate-300">通報類型</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(ECO_CATEGORY_LABEL) as EcoCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg py-2 font-medium transition ${
                      category === cat
                        ? "bg-rose-600 text-white"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {ECO_CATEGORY_LABEL[cat]}
                  </button>
                ))}
              </div>
            </div>

            {urgent && (
              <p className="rounded-lg border border-amber-500/40 bg-amber-950/40 p-2.5 text-[11px] leading-relaxed text-amber-200">
                ⚠️ 若遇急需救援的傷鳥或現行非法鳥網，請同時撥打 <b>金門縣政府 1999</b> 或聯繫 <b>金門野生動物救援暨保育協會 / 金門國家公園保育課</b>，避免延誤救援！
              </p>
            )}

            <div className="space-y-1 text-xs">
              <span className="text-slate-300">發生地點</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLocSource("map");
                    onPickingChange(true);
                  }}
                  className={`flex-1 rounded-lg py-2 transition ${
                    locSource === "map"
                      ? "bg-rose-500 font-medium text-white"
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
                      ? "bg-rose-500 font-medium text-white"
                      : "bg-slate-700 text-slate-100 hover:bg-slate-600"
                  }`}
                >
                  {locating ? "定位中…" : "使用我的位置"}
                </button>
              </div>
              <p className="text-slate-400">
                {coords ? `已選：${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : "尚未選擇（需在金門範圍內）"}
              </p>
              {locDenied && (
                <p className="rounded bg-amber-950/50 p-1.5 text-[11px] text-amber-200">
                  已鎖定位置權限，請改用「在地圖上點選」或從網址列重開權限。
                </p>
              )}
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-slate-300">地標描述（選填，如：慈湖堤岸北側）</span>
              <input
                className={inputCls}
                maxLength={80}
                value={locationHint}
                onChange={(e) => setLocationHint(e.target.value)}
                placeholder="方便志工迅速找到位置…"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="text-slate-300">現場狀況說明（至少 3 字）</span>
              <textarea
                className={inputCls}
                rows={3}
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="例如：發現約 3 公尺寬廢棄漁網卡在消波塊…"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="text-slate-300">通報人暱稱（選填）</span>
              <input
                className={inputCls}
                maxLength={20}
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="匿名志工"
              />
            </label>

            <div className="space-y-1 text-xs">
              <span className="text-slate-300">現場照片（選填，建議附上方便志工辨認）</span>
              {preview ? (
                <div className="space-y-1.5">
                  <img src={preview} alt="預覽" className="max-h-36 rounded-lg" />
                  <button type="button" onClick={() => setPhoto(null)} className="text-red-400 hover:underline">
                    移除照片
                  </button>
                </div>
              ) : (
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onPickPhoto}
                  disabled={photoBusy}
                  className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-700 file:px-3 file:py-1.5 file:text-xs file:text-slate-100"
                />
              )}
            </div>

            {SITE_KEY && <Turnstile key={tsKey} siteKey={SITE_KEY} onToken={setToken} />}
            {error && <p className="rounded-lg bg-red-900/40 p-2 text-xs text-red-300">{error}</p>}

            <button
              type="submit"
              disabled={submitting || photoBusy || !token}
              className="w-full rounded-lg bg-rose-600 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
            >
              {submitting ? "送出中…" : "送出志工通報"}
            </button>
          </>
        )}
      </form>
    </>
  );
}