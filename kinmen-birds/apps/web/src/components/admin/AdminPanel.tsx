import { useCallback, useEffect, useState } from "react";
import {
  ECO_CATEGORY_LABEL,
  ECO_STATUS_LABEL,
  type AdminReportDto,
  type EcoAlertDto,
  type EcoStatus,
  type LiveMessageDto,
  type ReportStatus,
} from "@kinmen/shared";
import {
  deleteAdminChat,
  deleteEcoAlert,
  deleteReport,
  fetchAdminEcoAlerts,
  fetchAdminReports,
  fetchLiveChat,
  setEcoAlertStatus,
  setReportStatus,
} from "../../api/client";
import PhotoThumb from "./PhotoThumb";

const STATUS_LABEL: Record<ReportStatus, string> = { pending: "待審核", approved: "已通過", rejected: "已拒絕" };
const ECO_TABS: EcoStatus[] = ["pending", "open", "in_progress", "resolved", "rejected"];
const TOKEN_KEY = "kb_admin_token";

export default function AdminPanel() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");
  const [section, setSection] = useState<"reports" | "eco" | "chat">("reports");

  const [status, setStatus] = useState<ReportStatus>("pending");
  const [rows, setRows] = useState<AdminReportDto[] | null>(null);

  const [ecoStatus, setEcoStatus] = useState<EcoStatus>("pending");
  const [ecoRows, setEcoRows] = useState<EcoAlertDto[] | null>(null);

  const [chatRows, setChatRows] = useState<LiveMessageDto[] | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    if (section === "chat") {
      setLoading(true);
      try {
        setChatRows(await fetchLiveChat());
      } catch (e) {
        setError(e instanceof Error ? e.message : "載入失敗");
      } finally {
        setLoading(false);
      }
      return;
    }
    if (!token) return;
    setLoading(true);
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
      if (section === "reports") {
        setRows(await fetchAdminReports(token, status));
      } else {
        setEcoRows(await fetchAdminEcoAlerts(token, ecoStatus));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "載入失敗");
    } finally {
      setLoading(false);
    }
  }, [token, section, status, ecoStatus]);

  useEffect(() => {
    void load();
  }, [section, status, ecoStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  async function review(id: number, next: ReportStatus) {
    try {
      await setReportStatus(token, id, next);
      setRows((rs) => rs?.filter((r) => r.id !== id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失敗");
    }
  }

  async function removeReport(r: AdminReportDto) {
    if (!window.confirm(`永久刪除這筆回報（${r.nameZh} × ${r.count}）？`)) return;
    try {
      await deleteReport(token, r.id);
      setRows((rs) => rs?.filter((x) => x.id !== r.id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "刪除失敗");
    }
  }

  async function updateEco(a: EcoAlertDto, next: EcoStatus) {
    let note: string | undefined;
    if (next === "in_progress" || next === "resolved") {
      const res = window.prompt("輸入志工處理進度備註（可留空）：", a.volunteerNote ?? "");
      if (res === null) return;
      note = res;
    }
    try {
      await setEcoAlertStatus(token, a.id, next, note);
      setEcoRows((rs) => rs?.filter((x) => x.id !== a.id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "更新失敗");
    }
  }

  async function removeEco(a: EcoAlertDto) {
    if (!window.confirm(`永久刪除這筆生態通報（${ECO_CATEGORY_LABEL[a.category]}）？`)) return;
    try {
      await deleteEcoAlert(token, a.id);
      setEcoRows((rs) => rs?.filter((x) => x.id !== a.id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "刪除失敗");
    }
  }

  async function removeChat(m: LiveMessageDto) {
    if (!window.confirm(`刪除這則即時鳥況訊息（${m.authorName}：${m.message}）？`)) return;
    try {
      await deleteAdminChat(token, m.id);
      setChatRows((rs) => rs?.filter((x) => x.id !== m.id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "刪除失敗");
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-3xl bg-slate-950 p-4 text-slate-100">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">金門鳥類管理後台</h1>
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

      <div className="mb-4 flex gap-2 border-b border-slate-800 pb-3 text-sm font-semibold">
        <button
          onClick={() => setSection("reports")}
          className={`rounded-lg px-3 py-1.5 ${section === "reports" ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300"}`}
        >
          🐦 鳥類目擊審核
        </button>
        <button
          onClick={() => setSection("eco")}
          className={`rounded-lg px-3 py-1.5 ${section === "eco" ? "bg-rose-600 text-white" : "bg-slate-800 text-slate-300"}`}
        >
          ⚠️ 生態危機通報
        </button>
        <button
          onClick={() => setSection("chat")}
          className={`rounded-lg px-3 py-1.5 ${section === "chat" ? "bg-sky-600 text-white" : "bg-slate-800 text-slate-300"}`}
        >
          💬 鳥況佈告欄管理
        </button>
      </div>

      {error && <p className="mb-3 rounded-lg bg-red-900/40 p-2 text-sm text-red-300">{error}</p>}
      {loading && <p className="text-sm text-slate-400">載入中…</p>}

      {section === "reports" && (
        <>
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
                    <button onClick={() => removeReport(r)} className="rounded bg-slate-700 px-3 py-1 text-xs text-red-300 hover:bg-slate-600">
                      永久刪除
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {section === "eco" && (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {ECO_TABS.map((s) => (
              <button
                key={s}
                onClick={() => setEcoStatus(s)}
                className={`rounded-full px-3 py-1 text-xs ${ecoStatus === s ? "bg-rose-600 text-white" : "bg-slate-800"}`}
              >
                {ECO_STATUS_LABEL[s]}
              </button>
            ))}
          </div>
          {ecoRows?.length === 0 && <p className="text-sm text-slate-400">沒有資料</p>}
          <ul className="space-y-3">
            {ecoRows?.map((a) => (
              <li key={a.id} className="rounded-xl bg-slate-900 p-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-rose-300">
                      {ECO_CATEGORY_LABEL[a.category]} {a.locationHint ? `· ${a.locationHint}` : ""}
                    </p>
                    <p className="text-xs text-slate-400">
                      {new Date(a.createdAt).toLocaleString("zh-TW")} · {a.lat.toFixed(4)}, {a.lng.toFixed(4)} · 通報者：{a.reporterName ?? "匿名"}
                    </p>
                    <p className="mt-1 text-slate-200">{a.description}</p>
                    {a.volunteerNote && <p className="mt-1 text-xs text-sky-300">處理進度：{a.volunteerNote}</p>}
                    {a.photoKey && <PhotoThumb token={token} photoKey={a.photoKey} />}
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                    {ecoStatus === "pending" && (
                      <>
                        <button onClick={() => updateEco(a, "open")} className="rounded bg-emerald-600 px-2.5 py-1 text-xs">審核公開</button>
                        <button onClick={() => updateEco(a, "rejected")} className="rounded bg-red-700 px-2.5 py-1 text-xs">駁回</button>
                      </>
                    )}
                    {ecoStatus === "open" && (
                      <button onClick={() => updateEco(a, "in_progress")} className="rounded bg-amber-500 px-2.5 py-1 text-xs text-slate-950">改為處理中</button>
                    )}
                    {(ecoStatus === "open" || ecoStatus === "in_progress") && (
                      <button onClick={() => updateEco(a, "resolved")} className="rounded bg-emerald-600 px-2.5 py-1 text-xs">已清除結案</button>
                    )}
                    <button onClick={() => removeEco(a)} className="rounded bg-slate-700 px-2.5 py-1 text-xs text-red-300">刪除</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {section === "chat" && (
        <ul className="space-y-2">
          {chatRows?.length === 0 && <p className="text-sm text-slate-400">沒有留言</p>}
          {chatRows?.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-900 p-3 text-xs">
              <div>
                <span className="font-semibold text-amber-300">{m.authorName}</span>
                <span className="ml-2 text-slate-500">{new Date(m.createdAt).toLocaleString("zh-TW")}</span>
                <p className="mt-1 text-slate-200">{m.message}</p>
              </div>
              <button onClick={() => removeChat(m)} className="shrink-0 rounded bg-slate-800 px-2.5 py-1 text-red-300 hover:bg-slate-700">
                刪除
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}