import { useEffect, useRef, useState } from "react";
import { askGuide } from "../../api/client";

interface Msg {
  role: "user" | "assistant" | "error";
  text: string;
}

const SUGGESTIONS = [
  "這個月在金門可以看到哪些鳥？",
  "黑面琵鷺為什麼這麼珍貴？",
  "想看栗喉蜂虎，要去哪裡、什麼時候？",
];

interface Props {
  birdSlug: string | null;
  birdName: string | null;
  onClose: () => void;
}

export default function AskPanel({ birdSlug, birdName, onClose }: Props) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, loading]);

  async function send(q: string) {
    const question = q.trim();
    if (question.length < 2 || loading) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: question }]);
    setLoading(true);
    try {
      const { answer } = await askGuide(question, birdSlug ?? undefined);
      setMsgs((m) => [...m, { role: "assistant", text: answer }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "error", text: e instanceof Error ? e.message : "發生錯誤" }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="absolute inset-x-3 top-3 z-10 flex max-h-[calc(100%-1.5rem)] flex-col rounded-xl bg-slate-900/95 p-4 text-slate-100 shadow-xl backdrop-blur md:right-auto md:w-96">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">🤖 AI 導覽員</h2>
        <button onClick={onClose} className="px-2 text-slate-400 hover:text-white" aria-label="關閉">✕</button>
      </div>
      <p className="mt-1 text-[11px] text-slate-500">
        回答依據本站資料庫，僅供參考。{birdName && `目前關注：${birdName}`}
      </p>

      <div className="mt-3 min-h-[8rem] flex-1 space-y-2 overflow-y-auto">
        {msgs.length === 0 && (
          <div className="space-y-2">
            <p className="text-sm text-slate-400">想知道什麼？試試看：</p>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="block w-full rounded-lg bg-slate-800 px-3 py-2 text-left text-sm hover:bg-slate-700"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {msgs.map((m, i) => (
          <div
            key={i}
            className={`whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${
              m.role === "user"
                ? "ml-8 bg-emerald-700"
                : m.role === "error"
                  ? "bg-red-900/40 text-red-300"
                  : "mr-8 bg-slate-800"
            }`}
          >
            {m.text}
          </div>
        ))}
        {loading && <div className="mr-8 rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-400">思考中…</div>}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={300}
          placeholder="輸入問題…"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={loading || input.trim().length < 2}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          送出
        </button>
      </form>
    </div>
  );
}