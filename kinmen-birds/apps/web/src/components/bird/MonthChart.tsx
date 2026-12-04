interface Props {
  counts: number[];        // 12 個月各自的目擊筆數
  presentMonths: number[]; // 判定為「出現」的月份（用顏色區分）
}

export default function MonthChart({ counts, presentMonths }: Props) {
  const max = Math.max(1, ...counts);
  const now = new Date().getMonth() + 1;

  return (
    <div>
      <div className="flex h-16 gap-0.5" role="img" aria-label="每月目擊筆數長條圖">
        {Array.from({ length: 12 }, (_, i) => {
          const m = i + 1;
          const c = counts[i] ?? 0;
          return (
            <div key={m} className="flex h-full flex-1 flex-col justify-end" title={`${m} 月：${c} 筆`}>
              <div
                className={`rounded-t ${presentMonths.includes(m) ? "bg-emerald-500" : "bg-slate-600"}`}
                style={{ height: `${(c / max) * 100}%`, minHeight: c > 0 ? 2 : 0 }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-0.5 flex gap-0.5 text-[10px]">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className={`flex-1 text-center ${i + 1 === now ? "font-bold text-amber-400" : "text-slate-500"}`}>
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}
