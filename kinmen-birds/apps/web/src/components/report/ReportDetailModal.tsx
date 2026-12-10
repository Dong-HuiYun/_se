import { useEffect, useMemo, useState } from "react";
import type { ReportCommentDto, ReportDto } from "@kinmen/shared";
import { fetchReportComments, mediaUrl, postReportComment } from "../../api/client";

const LIKED_KEY = "kinmen-birds-liked-reports-v1";
const NICKNAME_KEY = "kinmen-birds-nickname-v1";
const QUICK_REPLIES = ["拍得超清楚！👏", "好可愛！😍", "請問大概幾點看到的？", "我也要去那裡蹲點！"];

function loadLiked(): Set<number> {
  try {
    const raw = localStorage.getItem(LIKED_KEY);
    return new Set(raw ? (JSON.parse(raw) as number[]) : []);
  } catch {
    return new Set();
  }
}

function saveLiked(s: Set<number>) {
  try {
    localStorage.setItem(LIKED_KEY, JSON.stringify([...s]));
  } catch {}
}

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return "剛剛";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return mins <= 1 ? "剛剛" : `${mins} 分鐘前`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} 小時前`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} 天前`;
  return new Date(iso).toLocaleDateString("zh-TW", { month: "numeric", day: "numeric" });
}

interface Props {
  report: ReportDto;
  onToggleLike: (id: number) => Promise<{ liked: boolean; likeCount: number } | null>;
  onCommentAdded: (reportId: number) => void;
  onViewBird: (birdSlug: string) => void;
  onClose: () => void;
}

export default function ReportDetailModal({
  report, onToggleLike, onCommentAdded, onViewBird, onClose,
}: Props) {
  const [likedIds, setLikedIds] = useState<Set<number>>(loadLiked);
  const [likeBusy, setLikeBusy] = useState(false);
  const [savingImg, setSavingImg] = useState(false);
  const [copied, setCopied] = useState(false);

  const [comments, setComments] = useState<ReportCommentDto[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [replyTo, setReplyTo] = useState<ReportCommentDto | null>(null);
  const [authorName, setAuthorName] = useState(() => {
    try { return localStorage.getItem(NICKNAME_KEY) ?? ""; } catch { return ""; }
  });
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const photoUrl = mediaUrl(report.photoKey);
  const liked = likedIds.has(report.id);

  useEffect(() => {
    let cancelled = false;
    setLoadingComments(true);
    setReplyTo(null);
    setErr(null);
    fetchReportComments(report.id)
      .then((rows) => { if (!cancelled) setComments(rows); })
      .catch(() => { if (!cancelled) setComments([]); })
      .finally(() => { if (!cancelled) setLoadingComments(false); });
    return () => { cancelled = true; };
  }, [report.id]);

  // 將留言整理成「主留言 + 底下的回覆列表」
  const threads = useMemo(() => {
    const roots = comments.filter((c) => c.parentId === null);
    const repliesMap = new Map<number, ReportCommentDto[]>();
    for (const c of comments) {
      if (c.parentId !== null) {
        const list = repliesMap.get(c.parentId) ?? [];
        list.push(c);
        repliesMap.set(c.parentId, list);
      }
    }
    return roots.map((r) => ({ root: r, replies: repliesMap.get(r.id) ?? [] }));
  }, [comments]);

  const handleLike = async () => {
    if (likeBusy) return;
    setLikeBusy(true);
    try {
      const res = await onToggleLike(report.id);
      if (res) {
        setLikedIds((prev) => {
          const next = new Set(prev);
          if (res.liked) next.add(report.id);
          else next.delete(report.id);
          saveLiked(next);
          return next;
        });
      }
    } finally {
      setLikeBusy(false);
    }
  };

  const handleSaveImage = async () => {
    if (!photoUrl || savingImg) return;
    setSavingImg(true);
    try {
      const res = await fetch(photoUrl);
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = `金門-${report.nameZh}-${report.id}.jpg`;
      a.click();
      URL.revokeObjectURL(objUrl);
    } catch {
      window.open(photoUrl, "_blank", "noreferrer");
    } finally {
      setSavingImg(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?report=${report.id}`;
    const title = `金門賞鳥直擊：${report.nameZh} × ${report.count}`;
    const text = report.notes ? `${title}｜「${report.notes}」` : title;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch {
        // 使用者取消分享不需報錯
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("複製以下網址分享給朋友：", shareUrl);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = content.trim();
    if (!text || sending) return;
    setErr(null);
    setSending(true);
    try {
      const name = authorName.trim();
      try { if (name) localStorage.setItem(NICKNAME_KEY, name); } catch {}
      const finalContent = replyTo ? `@${replyTo.authorName} ${text}` : text;
      const created = await postReportComment(report.id, {
        authorName: name || undefined,
        content: finalContent.slice(0, 300),
        parentId: replyTo ? replyTo.id : null,
      });
      setComments((prev) => [...prev, created]);
      setContent("");
      setReplyTo(null);
      onCommentAdded(report.id);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "留言失敗，請稍後再試");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm md:items-center md:p-4">
      <div className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 shadow-2xl md:rounded-2xl">
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-slate-600 md:hidden" />

        {/* 頂部資訊 ＋ 右上角直接按讚按鈕 */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-50">
              {report.nameZh} × {report.count}
            </h2>
            <p className="text-xs text-slate-400">
              {new Date(report.observedAt).toLocaleString("zh-TW")} · 回報者：{report.observerName || "匿名鳥友"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleLike}
              disabled={likeBusy}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                liked
                  ? "bg-rose-500/25 text-rose-300 ring-1 ring-rose-400/60"
                  : "bg-slate-800 text-slate-200 ring-1 ring-slate-600 hover:bg-slate-700"
              }`}
              title="幫這筆回報按讚打氣"
            >
              <span>👏</span>
              <span>{report.likeCount ?? 0}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="關閉"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 鳥友心得備註 */}
        {report.notes && (
          <p className="mt-2.5 rounded-xl bg-slate-800/70 px-3 py-2 text-sm leading-relaxed text-slate-200">
            {report.notes}
          </p>
        )}

        {/* 照片 */}
        {photoUrl && (
          <img
            src={photoUrl}
            alt={report.nameZh}
            className="mt-3 max-h-72 w-full rounded-xl bg-slate-950 object-contain"
          />
        )}

        {/* 社交操作列：儲存圖片 / 分享 / 導航 / 看此鳥圖鑑 */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-medium sm:grid-cols-4">
          {photoUrl && (
            <button
              type="button"
              onClick={handleSaveImage}
              disabled={savingImg}
              className="rounded-lg bg-slate-800 py-2 text-slate-200 hover:bg-slate-700 disabled:opacity-50"
            >
              {savingImg ? "下載中…" : "⬇️ 儲存圖片"}
            </button>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="rounded-lg bg-slate-800 py-2 text-slate-200 hover:bg-slate-700"
          >
            {copied ? "✅ 已複製連結" : "🔗 分享目擊"}
          </button>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${report.lat},${report.lng}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center rounded-lg bg-sky-700 py-2 text-white hover:bg-sky-600"
          >
            🧭 導航這鳥點
          </a>
          <button
            type="button"
            onClick={() => onViewBird(report.birdSlug)}
            className="rounded-lg bg-emerald-700 py-2 text-white hover:bg-emerald-600"
          >
            🐦 認識{report.nameZh}
          </button>
        </div>

        {/* 鳥友評論與回覆區 */}
        <div className="mt-4 border-t border-slate-800 pt-3">
          <h3 className="text-xs font-bold text-slate-300">💬 鳥友評論 ({comments.length})</h3>

          {loadingComments ? (
            <p className="py-3 text-xs text-slate-400">載入留言中…</p>
          ) : threads.length === 0 ? (
            <p className="py-3 text-xs text-slate-500">還沒有留言，快來安慰一下或跟鳥友打招呼吧！</p>
          ) : (
            <ul className="mt-2 max-h-52 space-y-2.5 overflow-y-auto pr-1">
              {threads.map(({ root, replies }) => (
                <li key={root.id} className="space-y-1.5 rounded-xl bg-slate-800/60 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-300">{root.authorName}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500">{timeAgo(root.createdAt)}</span>
                      <button
                        type="button"
                        onClick={() => setReplyTo(root)}
                        className="text-[11px] text-sky-400 hover:underline"
                      >
                        ↩ 回覆
                      </button>
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap text-slate-200">{root.content}</p>

                  {replies.length > 0 && (
                    <ul className="mt-1.5 space-y-1.5 border-l-2 border-slate-700 pl-2.5">
                      {replies.map((rep) => (
                        <li key={rep.id} className="space-y-0.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-emerald-300">{rep.authorName}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-500">{timeAgo(rep.createdAt)}</span>
                              <button
                                type="button"
                                onClick={() => setReplyTo(rep)}
                                className="text-[11px] text-sky-400 hover:underline"
                              >
                                ↩ 回覆
                              </button>
                            </div>
                          </div>
                          <p className="whitespace-pre-wrap text-slate-300">{rep.content}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* 快速打氣標籤 */}
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {QUICK_REPLIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setContent((c) => (c ? `${c} ${q}` : q))}
                className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
              >
                {q}
              </button>
            ))}
          </div>

          {replyTo && (
            <div className="mt-2 flex items-center justify-between rounded-lg bg-sky-950/60 px-2.5 py-1 text-[11px] text-sky-300">
              <span>正在回覆 @{replyTo.authorName}</span>
              <button type="button" onClick={() => setReplyTo(null)} className="text-slate-400 hover:text-white">
                取消
              </button>
            </div>
          )}

          <form onSubmit={handleSubmitComment} className="mt-2 space-y-2">
            <div className="flex gap-2">
              <input
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                maxLength={20}
                placeholder="你的暱稱（可留空）"
                className="w-32 shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
              />
              <input
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={300}
                placeholder={replyTo ? `回覆 ${replyTo.authorName}…` : "留下一句鼓勵或詢問…"}
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={sending || !content.trim()}
                className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {sending ? "…" : "送出"}
              </button>
            </div>
            {err && <p className="text-xs text-red-400">{err}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}