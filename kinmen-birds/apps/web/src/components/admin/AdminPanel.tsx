import { useCallback, useEffect, useState } from "react";
import type { AdminReportDto, ReportStatus } from "@kinmen/shared";
import { deleteReport, fetchAdminReports, setReportStatus } from "../../api/client";
import PhotoThumb from "./PhotoThumb";

const STATUS_LABEL: Record<ReportStatus, string> = { pending: "待審核", approved: "已通過", rejected: "已拒絕" };
const TOKEN_KEY = "kb_admin_token";

export default function AdminPanel() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");
  const [status, setStatus] = useState<ReportStatus>("pending");
  const [rows, setRows] = useState<AdminReportDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setRows(await fetchAdminReports(token, status));
      sessionStorage.setItem(TOKEN_KEY, token);
    } catch (e) {
      setRows(null);
      setError(e instanceof Error ? e.message : "載入失敗");
    } finally {
      setLoading(false);
    }
  }, [token, status]);

  useEffect(() => {
    void load();
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  async function review(id: number, next: ReportStatus) {
    try {
      await setReportStatus(token, id, next);
      setRows((rs) => rs?.filter((r) => r.id !== id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失敗");
    }
  }

  async function remove(r: AdminReportDto) {
    const what = r.photoKey ? "這筆回報與它的照片" : "這筆回報";
    if (!window.confirm(`永久刪除${what}（${r.nameZh} × ${r.count}）？\n此動作無法復原。`)) return;
    try {
      await deleteReport(token, r.id);
      setRows((rs) => rs?.filter((x) => x.id !== r.id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "刪除失敗");
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-3xl bg-slate-950 p-4 text-slate-100">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">回報審核</h1>
        <a href="#" className="text-sm text-emerald-400 hover:underline">← 回地圖</a>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="管理員 token"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
        />
        <button onClick={load} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium">載入</button>
      </div>

      <div className="mb-4 flex gap-2">
        {(Object.keys(STATUS_LABEL) as ReportStatus[]).map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`rounded-full px-3 py-1 text-xs ${status === s ? "bg-amber-500 text-slate-950" : "bg-slate-800"}`}
          >
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {error && <p className="mb-3 rounded-lg bg-red-900/40 p-2 text-sm text-red-300">{error}</p>}
      {loading && <p className="text-sm text-slate-400">載入中…</p>}
      {rows?.length === 0 && <p className="text-sm text-slate-400">沒有資料</p>}

      <ul className="space-y-3">
        {rows?.map((r) => (
          <li key={r.id} className="rounded-xl bg-slate-900 p-3 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{r.nameZh} × {r.count}</p>
                <p className="text-xs text-slate-400">
                  {new Date(r.observedAt).toLocaleString("zh-TW")} · {r.lat.toFixed(4)}, {r.lng.toFixed(4)}
                </p>
                <p className="text-xs text-slate-400">回報者：{r.observerName ?? "匿名"}</p>
                {r.notes && <p className="mt-1 text-slate-200">{r.notes}</p>}
                {r.photoKey && <PhotoThumb token={token} photoKey={r.photoKey} />}
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-2">
                {status !== "approved" && (
                  <button onClick={() => review(r.id, "approved")} className="rounded bg-emerald-600 px-3 py-1 text-xs">通過</button>
                )}
                {status !== "rejected" && (
                  <button onClick={() => review(r.id, "rejected")} className="rounded bg-red-700 px-3 py-1 text-xs">拒絕</button>
                )}
                <button onClick={() => remove(r)} className="rounded bg-slate-700 px-3 py-1 text-xs text-red-300 hover:bg-slate-600">
                  永久刪除
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
