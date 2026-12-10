/**
 * 鳥類照片辨識服務（identify_server.py）的呼叫封裝。
 * 服務是獨立的 Python 程式，網址由 VITE_IDENTIFY_URL 設定；沒設定時，辨識按鈕不會出現。
 */
const BASE = (import.meta.env.VITE_IDENTIFY_URL as string | undefined)?.replace(/\/$/, "");

export const identifyEnabled = Boolean(BASE);

export interface IdentifyCandidate {
  scientific_name: string;
  name_zh: string;
  prob: number;
}

export interface IdentifyResponse {
  top: IdentifyCandidate[];
  mode: string;
  route: string;
  route_text: string;
  model: string;
  n_boxes: number;
  elapsed_ms: number;
}

export async function identifyPhoto(photo: Blob): Promise<IdentifyResponse> {
  if (!BASE) throw new Error("尚未設定辨識服務");

  const form = new FormData();
  form.append("file", photo, "photo.jpg");

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60_000);
  try {
    const res = await fetch(`${BASE}/identify`, { method: "POST", body: form, signal: ctrl.signal });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(typeof data?.detail === "string" ? data.detail : `辨識失敗（HTTP ${res.status}）`);
    return data as IdentifyResponse;
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw new Error("辨識逾時，請稍後再試");
    if (e instanceof TypeError) throw new Error("連不到辨識服務，請確認 identify_server.py 已啟動");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
