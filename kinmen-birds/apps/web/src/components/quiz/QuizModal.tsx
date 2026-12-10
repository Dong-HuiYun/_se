import { useEffect, useMemo, useRef, useState } from "react";
import type { BirdDto, QuizScoreDto } from "@kinmen/shared";
import { fetchQuizLeaderboard, mediaUrl, submitQuizScore } from "../../api/client";

interface Question {
  target: BirdDto;
  options: BirdDto[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestions(birds: BirdDto[], count = 5): Question[] {
  const withAudio = birds.filter((b) => Boolean(b.audioKey));
  if (withAudio.length < 4) return [];
  const targets = shuffle(withAudio).slice(0, Math.min(count, withAudio.length));
  return targets.map((target) => {
    const distractors = shuffle(birds.filter((b) => b.slug !== target.slug)).slice(0, 3);
    return { target, options: shuffle([target, ...distractors]) };
  });
}

interface Props {
  birds: BirdDto[];
  onUnlockExplored?: (slug: string) => void;
  onClose: () => void;
}

export default function QuizModal({ birds, onUnlockExplored, onClose }: Props) {
  const [tab, setTab] = useState<"play" | "board">("play");
  const [questions, setQuestions] = useState<Question[]>(() => buildQuestions(birds));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [startMs, setStartMs] = useState(() => Date.now());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [finished, setFinished] = useState(false);

  const [nickname, setNickname] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitErr, setSubmitErr] = useState<string | null>(null);
  const [board, setBoard] = useState<QuizScoreDto[]>([]);
  const [boardLoading, setBoardLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const current = questions[index] ?? null;

  const stopAudio = () => {
    audioRef.current?.pause();
    audioRef.current = null;
  };

  const playSound = (audioKey: string | null) => {
    const url = mediaUrl(audioKey);
    if (!url) return;
    stopAudio();
    const a = new Audio(url);
    a.volume = 0.9;
    audioRef.current = a;
    a.play().catch(() => {});
  };

  useEffect(() => () => stopAudio(), []);

  const loadBoard = async () => {
    setBoardLoading(true);
    try {
      setBoard(await fetchQuizLeaderboard());
    } catch {
      // 忽略錯誤
    } finally {
      setBoardLoading(false);
    }
  };

  useEffect(() => {
    if (tab === "board") loadBoard();
  }, [tab]);

  const restart = () => {
    stopAudio();
    setQuestions(buildQuestions(birds));
    setIndex(0);
    setPicked(null);
    setScore(0);
    setStartMs(Date.now());
    setElapsedMs(0);
    setFinished(false);
    setSubmitted(false);
    setSubmitErr(null);
  };

  const choose = (b: BirdDto) => {
    if (picked || !current) return;
    setPicked(b.slug);
    if (b.slug === current.target.slug) {
      setScore((s) => s + 1);
      onUnlockExplored?.(current.target.slug);
    }
  };

  const nextQuestion = () => {
    stopAudio();
    if (index + 1 >= questions.length) {
      setElapsedMs(Math.max(500, Date.now() - startMs));
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setPicked(null);
    }
  };

  const handleSaveScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || submitting || submitted) return;
    setSubmitErr(null);
    setSubmitting(true);
    try {
      await submitQuizScore({
        nickname: nickname.trim(),
        score,
        total: questions.length,
        timeMs: elapsedMs,
      });
      setSubmitted(true);
      setTab("board");
    } catch (err) {
      setSubmitErr(err instanceof Error ? err.message : "送出失敗");
    } finally {
      setSubmitting(false);
    }
  };

  const audioCount = useMemo(() => birds.filter((b) => Boolean(b.audioKey)).length, [birds]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">🎧 金門鳥類聽音辨鳥大挑戰</h2>
          <button
            type="button"
            onClick={() => {
              stopAudio();
              onClose();
            }}
            className="px-2 text-slate-400 hover:text-white"
            aria-label="關閉"
          >
            ✕
          </button>
        </div>

        <div className="flex gap-2 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab("play")}
            className={`flex-1 rounded-lg py-2 transition ${tab === "play" ? "bg-violet-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
          >
            🎮 開始挑戰
          </button>
          <button
            type="button"
            onClick={() => setTab("board")}
            className={`flex-1 rounded-lg py-2 transition ${tab === "board" ? "bg-amber-500 font-semibold text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
          >
            🏆 達人排行榜
          </button>
        </div>

        {tab === "board" ? (
          <div className="space-y-2">
            {boardLoading ? (
              <p className="py-6 text-center text-xs text-slate-400">載入排行榜中…</p>
            ) : board.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">目前還沒有紀錄，快來挑戰搶下第 1 名！</p>
            ) : (
              <ul className="space-y-1.5">
                {board.map((row, i) => (
                  <li key={row.id} className="flex items-center justify-between rounded-xl bg-slate-800/80 px-3 py-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-6 text-center font-bold">
                        {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                      </span>
                      <span className="font-semibold text-slate-100">{row.nickname}</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-300">
                      <span className="font-bold text-emerald-300">{row.score} / {row.total}</span>
                      <span className="text-[11px] text-slate-400">{(row.timeMs / 1000).toFixed(1)} 秒</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : audioCount < 4 ? (
          <p className="py-6 text-center text-xs text-slate-400">目前有鳥鳴音檔的鳥種不足 4 種，無法出題。</p>
        ) : finished ? (
          <div className="space-y-3 rounded-xl bg-slate-800/70 p-4 text-center">
            <div className="text-3xl font-black text-amber-300">{score} / {questions.length} 分</div>
            <p className="text-xs text-slate-300">作答時間：{(elapsedMs / 1000).toFixed(1)} 秒</p>
            <p className="text-xs text-emerald-300">
              {score === questions.length ? "太神啦！金門聽音大師就是你！" : score >= 3 ? "很厲害喔，對金門鳥鳴很有感覺！" : "多去地圖點幾隻鳥聽聽叫聲，下次一定滿分！"}
            </p>

            {!submitted && (
              <form onSubmit={handleSaveScore} className="space-y-2 pt-2 text-left">
                <label className="block text-xs text-slate-300">留下暱稱登上達人榜：</label>
                <div className="flex gap-2">
                  <input
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    maxLength={20}
                    placeholder="輸入暱稱…"
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !nickname.trim()}
                    className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                  >
                    {submitting ? "送出中…" : "登錄成績"}
                  </button>
                </div>
                {submitErr && <p className="text-xs text-red-400">{submitErr}</p>}
              </form>
            )}

            <button
              type="button"
              onClick={restart}
              className="w-full rounded-lg bg-violet-600 py-2 text-xs font-semibold text-white hover:bg-violet-500"
            >
              🔄 再玩一局
            </button>
          </div>
        ) : current && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>第 {index + 1} / {questions.length} 題</span>
              <span>目前得分：{score}</span>
            </div>

            <button
              type="button"
              onClick={() => playSound(current.target.audioKey)}
              className="w-full rounded-xl border border-violet-500/40 bg-violet-950/40 py-4 text-sm font-bold text-violet-200 transition hover:bg-violet-900/50"
            >
              🔊 點擊播放這隻鳥的叫聲（可重聽）
            </button>

            <div className="grid grid-cols-2 gap-2">
              {current.options.map((opt) => {
                const isTarget = opt.slug === current.target.slug;
                const isPicked = picked === opt.slug;
                let cls = "bg-slate-800 text-slate-100 hover:bg-slate-700";
                if (picked) {
                  if (isTarget) cls = "bg-emerald-600 font-bold text-white";
                  else if (isPicked) cls = "bg-red-600/80 text-white";
                  else cls = "bg-slate-800/50 text-slate-500";
                }
                return (
                  <button
                    key={opt.slug}
                    type="button"
                    disabled={Boolean(picked)}
                    onClick={() => choose(opt)}
                    className={`rounded-xl px-3 py-2.5 text-xs transition ${cls}`}
                  >
                    {opt.nameZh}
                  </button>
                );
              })}
            </div>

            {picked && (
              <div className="space-y-2 rounded-xl bg-slate-800/80 p-3 text-xs">
                <div className="flex items-center gap-2.5">
                  {current.target.imageKey && (
                    <img
                      src={mediaUrl(current.target.imageKey) ?? ""}
                      alt={current.target.nameZh}
                      className="h-14 w-14 shrink-0 rounded-lg object-cover"
                    />
                  )}
                  <div>
                    <div className="font-bold">
                      {picked === current.target.slug ? "✅ 答對了！" : "❌ 正確答案是："}
                      <span className="ml-1 text-amber-300">{current.target.nameZh}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-300">{current.target.description}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="w-full rounded-lg bg-emerald-600 py-2 font-semibold text-white hover:bg-emerald-500"
                >
                  {index + 1 >= questions.length ? "查看成績" : "下一題 →"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}