import { useEffect, useRef, useState } from "react";
import { KINMEN_BOUNDS, RESIDENCY_LABEL, type BirdDto, type LatLng } from "@kinmen/shared";

function isInKinmen(pos: LatLng | null): boolean {
  if (!pos) return false;
  return (
    pos.lat >= KINMEN_BOUNDS.minLat &&
    pos.lat <= KINMEN_BOUNDS.maxLat &&
    pos.lng >= KINMEN_BOUNDS.minLng &&
    pos.lng <= KINMEN_BOUNDS.maxLng
  );
}

function getPromoSlogan(bird: BirdDto): string {
  if (bird.residency === "winter") {
    return `冬天來金門濕地吧！與遠道而來的${bird.nameZh}來場生態約會`;
  }
  if (bird.residency === "summer") {
    return `春夏之交走進金門，親眼見證${bird.nameZh}在藍天下飛舞！`;
  }
  return `金門四季都精彩！走進戰地風光與生態秘境，遇見真實的${bird.nameZh}`;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  srcW: number,
  srcH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  mirror = false
) {
  const srcRatio = srcW / srcH;
  const dstRatio = dw / dh;
  let sx = 0, sy = 0, sw = srcW, sh = srcH;
  if (srcRatio > dstRatio) {
    sw = srcH * dstRatio;
    sx = (srcW - sw) / 2;
  } else {
    sh = srcW / dstRatio;
    sy = (srcH - sh) / 2;
  }
  ctx.save();
  if (mirror) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, sw, sh, 0, dy - dy, dw, dh);
  } else {
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }
  ctx.restore();
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

interface Props {
  bird: BirdDto;
  stageUrl: string; // 含 3D 生態場景的截圖
  birdUrl: string;  // 透明去背的 3D 鳥截圖
  onClose: () => void;
}

export default function PostcardStudioModal({ bird, stageUrl, birdUrl, onClose }: Props) {
  const [mode, setMode] = useState<"stage" | "upload" | "camera">("stage");
  const [bgPhotoUrl, setBgPhotoUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");

  // 3D 鳥在合照裡的位置與大小微調
  const [birdX, setBirdX] = useState(50);     // %
  const [birdY, setBirdY] = useState(55);     // %
  const [birdScale, setBirdScale] = useState(62); // %

  // 定位驗證（判斷是否在金門）
  const [userPos, setUserPos] = useState<LatLng | null>(null);
  const [locChecking, setLocChecking] = useState(false);
  const [locMsg, setLocMsg] = useState<string | null>(null);

  // 即時 AR 相機狀態
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [camActive, setCamActive] = useState(false);
  const [camErr, setCamErr] = useState<string | null>(null);
  const [capturedMirror, setCapturedMirror] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inKinmen = isInKinmen(userPos);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
      if (bgPhotoUrl) URL.revokeObjectURL(bgPhotoUrl);
    };
  }, [bgPhotoUrl]);

  const checkLocation = () => {
    if (!navigator.geolocation) return setLocMsg("此裝置不支援 GPS 定位");
    setLocChecking(true);
    setLocMsg(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocChecking(false);
        const pos = { lat: p.coords.latitude, lng: p.coords.longitude };
        setUserPos(pos);
        setLocMsg(
          isInKinmen(pos)
            ? "✅ 定位確認你在金門！已解鎖「金門到此一遊」專屬郵戳！"
            : "📍 偵測到你目前不在金門，已切換為金門賞鳥邀請明信片！"
        );
      },
      () => {
        setLocChecking(false);
        setLocMsg("無法讀取位置，將使用「金門賞鳥宣傳」明信片樣式");
      },
      { timeout: 6000 }
    );
  };

  // 進來時先嘗試靜默確認位置（如果之前允許過會立刻解鎖）
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => setUserPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => {},
      { timeout: 3000 }
    );
  }, []);

  const startCamera = async (face: "user" | "environment" = facing) => {
    stopCamera();
    setCamErr(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamErr("此瀏覽器不支援即時相機（請改用「上傳風景 / 合照」）");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: face },
        audio: false,
      });
      streamRef.current = stream;
      setCamActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setCamErr("無法開啟相機，請確認相機權限或改用「上傳照片合成」");
    }
  };

  const snapCamera = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const tmp = document.createElement("canvas");
    tmp.width = v.videoWidth;
    tmp.height = v.videoHeight;
    const tctx = tmp.getContext("2d");
    if (!tctx) return;
    if (facing === "user") {
      tctx.translate(tmp.width, 0);
      tctx.scale(-1, 1);
    }
    tctx.drawImage(v, 0, 0);
    tmp.toBlob((blob) => {
      if (!blob) return;
      setBgPhotoUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(blob);
      });
      setCapturedMirror(false);
      stopCamera();
      setMode("upload"); // 拍完切到合成預覽調整鳥的位置
    }, "image/jpeg", 0.92);
  };

  const onUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    stopCamera();
    setBgPhotoUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(f);
    });
    setCapturedMirror(false);
    setMode("upload");
  };

  // 即時繪製明信片預覽 Canvas
  const [loadedImgs, setLoadedImgs] = useState<{
    stage: HTMLImageElement | null;
    bird: HTMLImageElement | null;
    bg: HTMLImageElement | null;
  }>({ stage: null, bird: null, bg: null });

  // 只在圖片網址改變時載入一次，拉滑桿時不重讀
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      loadImg(stageUrl).catch(() => null),
      loadImg(birdUrl).catch(() => null),
      bgPhotoUrl ? loadImg(bgPhotoUrl).catch(() => null) : Promise.resolve(null),
    ]).then(([stage, birdImg, bg]) => {
      if (!cancelled) setLoadedImgs({ stage, bird: birdImg, bg });
    });
    return () => {
      cancelled = true;
    };
  }, [stageUrl, birdUrl, bgPhotoUrl]);

  // 純同步即時繪製明信片預覽（零 await、零黑屏閃爍）
  useEffect(() => {
    if (mode === "camera" && camActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 900;
    const H = 1180;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;

    // 復古米白明信片底紙
    ctx.fillStyle = "#f5efe2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#d6cbb5";
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // 相片框區域
    const px = 48, py = 52, pw = W - 96, ph = 740;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(px, py, pw, ph);

    if (mode === "upload" && loadedImgs.bg) {
      drawCover(ctx, loadedImgs.bg, loadedImgs.bg.width, loadedImgs.bg.height, px, py, pw, ph, capturedMirror);
      if (loadedImgs.bird) {
        const bRatio = loadedImgs.bird.width / loadedImgs.bird.height;
        const bw = pw * (birdScale / 100);
        const bh = bw / bRatio;
        const bx = px + (pw * birdX) / 100 - bw / 2;
        const by = py + (ph * birdY) / 100 - bh / 2;
        ctx.drawImage(loadedImgs.bird, bx, by, bw, bh);
      }
    } else if (loadedImgs.stage) {
      drawCover(ctx, loadedImgs.stage, loadedImgs.stage.width, loadedImgs.stage.height, px, py, pw, ph);
    }

    // 相片內框細線
    ctx.strokeStyle = "#e7dec8";
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, pw, ph);

    // 郵戳印章
    ctx.save();
    ctx.translate(W - 155, py + ph - 18);
    ctx.rotate(-0.14);
    ctx.strokeStyle = inKinmen ? "#b91c1c" : "#0369a1";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = inKinmen ? "#b91c1c" : "#0369a1";
    ctx.textAlign = "center";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(inKinmen ? "金門到此一遊" : "金門賞鳥邀請", 0, -10);
    ctx.font = "14px sans-serif";
    ctx.fillText(new Date().toISOString().slice(0, 10), 0, 16);
    ctx.font = "12px sans-serif";
    ctx.fillText(inKinmen ? "KINMEN FIELD" : "VISIT KINMEN", 0, 38);
    ctx.restore();

    // 明信片下半部文字
    ctx.textAlign = "left";
    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 46px sans-serif";
    ctx.fillText(bird.nameZh, 54, 868);

    ctx.fillStyle = "#64748b";
    ctx.font = "italic 22px sans-serif";
    ctx.fillText(`${bird.nameEn} · ${bird.scientificName}（${RESIDENCY_LABEL[bird.residency]}）`, 54, 908);

    ctx.fillStyle = inKinmen ? "#991b1b" : "#0f766e";
    ctx.font = "bold 24px sans-serif";
    const headline = inKinmen
      ? `📍 金門到此一遊｜實地座標 ${userPos!.lat.toFixed(4)}°N, ${userPos!.lng.toFixed(4)}°E`
      : `✨ ${getPromoSlogan(bird)}`;
    ctx.fillText(headline, 54, 970, W - 108);

    ctx.fillStyle = "#334155";
    ctx.font = "24px sans-serif";
    const msg = note.trim() || (inKinmen ? "在金門與 3D 小鳥的美好相遇！" : "金門的藍天與濕地，等你來遇見這群可愛的鳥朋友！");
    ctx.fillText(`「${msg}」`, 54, 1030, W - 108);

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(54, 1080);
    ctx.lineTo(W - 54, 1080);
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.font = "20px sans-serif";
    ctx.fillText(
      `📅 ${new Date().toLocaleDateString("zh-TW")}　｜　🐦 金門鳥類生態互動地圖 https://kinmen-birds.pages.dev`,
      54,
      1120
    );
  }, [mode, camActive, loadedImgs, capturedMirror, bird, birdX, birdY, birdScale, note, inKinmen, userPos]);

  const downloadPostcard = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement("a");
    a.download = `金門明信片-${bird.nameZh}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div className="max-h-[94dvh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">📮 製作「{bird.nameZh}」明信片／合照</h3>
            <p className="text-[11px] text-slate-400">
              {inKinmen ? "📍 已驗證人在金門：印有「金門到此一遊」郵戳" : "✈️ 非金門地區：印有金門賞鳥宣傳邀請語"}
            </p>
          </div>
          <button type="button" onClick={onClose} className="px-2 text-slate-400 hover:text-white" aria-label="關閉">
            ✕
          </button>
        </div>

        {/* 3 種背景模式切換 */}
        <div className="grid grid-cols-3 gap-1.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => { stopCamera(); setMode("stage"); }}
            className={`rounded-lg py-2 transition ${mode === "stage" ? "bg-amber-500 font-semibold text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
          >
            🏞️ 3D 舞台照
          </button>
          <label
            className={`flex cursor-pointer items-center justify-center rounded-lg py-2 transition ${mode === "upload" ? "bg-emerald-600 font-semibold text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
          >
            🖼️ 上傳合照
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onUploadBg} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => { setMode("camera"); startCamera(facing); }}
            className={`rounded-lg py-2 transition ${mode === "camera" ? "bg-sky-600 font-semibold text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
          >
            🤳 AR 相機合照
          </button>
        </div>

        {/* 相機即時取景模式 vs 明信片預覽 */}
        {mode === "camera" ? (
          <div className="space-y-2">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-950">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover ${facing === "user" ? "-scale-x-100" : ""}`}
              />
              {/* 疊在鏡頭畫面上的去背 3D 小鳥 */}
              <img
                src={birdUrl}
                alt={bird.nameZh}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${birdX}%`, top: `${birdY}%`, width: `${birdScale}%` }}
              />
            </div>
            {camErr && <p className="rounded-lg bg-red-900/40 p-2 text-xs text-red-300">{camErr}</p>}
            <div className="flex gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  const next = facing === "user" ? "environment" : "user";
                  setFacing(next);
                  startCamera(next);
                }}
                className="rounded-lg bg-slate-800 px-3 py-2 text-slate-200 hover:bg-slate-700"
              >
                🔄 翻轉鏡頭
              </button>
              <button
                type="button"
                onClick={snapCamera}
                disabled={!camActive}
                className="flex-1 rounded-lg bg-amber-500 py-2 text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                📸 咔嚓合照！
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <canvas ref={canvasRef} className="max-h-[46dvh] w-auto rounded-lg shadow-xl" />
          </div>
        )}

        {/* 在上傳合照／AR 相機模式時，可微調 3D 鳥位置與大小 */}
        {(mode === "upload" || mode === "camera") && (
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-800/70 p-2.5 text-[11px]">
            <label className="space-y-1">
              <span className="text-slate-300">左右位置</span>
              <input type="range" min={15} max={85} value={birdX} onChange={(e) => setBirdX(Number(e.target.value))} className="w-full accent-amber-500" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">上下位置</span>
              <input type="range" min={20} max={85} value={birdY} onChange={(e) => setBirdY(Number(e.target.value))} className="w-full accent-amber-500" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">小鳥大小</span>
              <input type="range" min={25} max={95} value={birdScale} onChange={(e) => setBirdScale(Number(e.target.value))} className="w-full accent-amber-500" />
            </label>
          </div>
        )}

        {/* 驗證金門位置＋自訂一句話 */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={40}
              placeholder="寫一句明信片小語（選填）…"
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 outline-none focus:border-amber-500"
            />
            {!inKinmen && (
              <button
                type="button"
                onClick={checkLocation}
                disabled={locChecking}
                className="shrink-0 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] text-amber-300 hover:bg-slate-700 disabled:opacity-50"
              >
                {locChecking ? "定位中…" : "📍 驗證在金門"}
              </button>
            )}
          </div>
          {locMsg && <p className="text-[11px] text-amber-300">{locMsg}</p>}
        </div>

        {mode !== "camera" && (
          <button
            type="button"
            onClick={downloadPostcard}
            className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 shadow hover:bg-amber-400"
          >
            ⬇️ 下載這張明信片 (.png)
          </button>
        )}
      </div>
    </div>
  );
}