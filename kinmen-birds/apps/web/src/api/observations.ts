import type { ObservationsFile } from "@kinmen/shared";
import { ApiError } from "./client";

/** 熱力圖資料是跟著前端一起部署的靜態檔（public/data/observations.json），不經過 API */
export async function fetchObservations(): Promise<ObservationsFile> {
  const res = await fetch("/data/observations.json");
  if (!res.ok) throw new ApiError("熱力圖資料載入失敗", res.status);
  return (await res.json()) as ObservationsFile; // 檔案不存在時開發伺服器會回 HTML，這裡會丟出錯誤，由呼叫端處理
}
