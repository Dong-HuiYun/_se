/** [10,11,12,1,2,3] → "10月~3月"（可跨年）；12 個月都有 → "全年" */
export function formatMonthRanges(months: number[]): string {
  const set = new Set(months);
  if (set.size === 0) return "無資料";
  const present = Array.from({ length: 12 }, (_, i) => set.has(i + 1));
  if (present.every(Boolean)) return "全年";

  const runs: string[] = [];
  for (let i = 0; i < 12; i++) {
    if (present[i] && !present[(i + 11) % 12]) {
      let j = i;
      while (present[(j + 1) % 12]) j = (j + 1) % 12;
      runs.push(i === j ? `${i + 1}月` : `${i + 1}月~${j + 1}月`);
    }
  }
  return runs.join("、");
}

/** public/data/observations.json 的格式（由 build_site_data.py 產生） */
export interface ObservationsFile {
  /** slug 陣列；points 每一筆的第 3 個值是它的索引 */
  species: string[];
  /** [緯度, 經度, 物種索引, 月份] */
  points: [number, number, number, number][];
}
