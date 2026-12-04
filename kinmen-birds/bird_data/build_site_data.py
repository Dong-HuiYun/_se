#!/usr/bin/env python3
"""
build_site_data.py
==================
把整理好的 iNaturalist 觀察資料，轉成「金門鳥類互動地圖」可匯入的檔案。

輸入（皆為 UTF-8 / UTF-8 BOM 的 CSV）：
  observations_top30.csv   每列一張照片（同一筆觀察可能有多張照片）
  species_name_map.csv     label_id, scientific_name, common_name_zh
  species_summary.csv      rank, ..., n_observations（只用來交叉檢查）
  place_names.csv          （選填）name, lat, lon, radius_m：熱點命名對照

輸出（--out 資料夾）：
  real_data.sql            可重複執行的匯入 SQL（upsert + 重建 sightings）
  residency_review.csv     留鳥/候鳥推測結果，請人工核對
  species_diagnostics.csv  逐物種診斷：模糊化比例、可用於地圖的筆數、熱點集中度
  hotspots_review.csv      熱點清單，請補上地名後寫進 place_names.csv
  build_report.txt         資料處理摘要（可直接用在期末報告）

用法：
  python build_site_data.py --obs observations_top30.csv ^
      --name-map species_name_map.csv --summary species_summary.csv --out site_data
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

# 與 packages/shared 的 KINMEN_BOUNDS 一致
BOUNDS = dict(min_lat=24.38, max_lat=24.55, min_lon=118.20, max_lon=118.50)
WINTER = {10, 11, 12, 1, 2, 3}

# 英文名（IOC 常用名）。slug 由英文名產生，需與資料庫既有的 slug 對得上。
ENGLISH = {
    "Acridotheres cristatellus": "Crested Myna",
    "Aethopyga christinae": "Fork-tailed Sunbird",
    "Anarhynchus alexandrinus": "Kentish Plover",
    "Anas zonorhyncha": "Eastern Spot-billed Duck",
    "Ardea cinerea": "Grey Heron",
    "Ardeola bacchus": "Chinese Pond Heron",
    "Centropus sinensis": "Greater Coucal",
    "Ceryle rudis": "Pied Kingfisher",
    "Copsychus saularis": "Oriental Magpie-Robin",
    "Corvus torquatus": "Collared Crow",
    "Egretta garzetta": "Little Egret",
    "Eophona migratoria": "Chinese Grosbeak",
    "Haematopus ostralegus": "Eurasian Oystercatcher",
    "Halcyon smyrnensis": "White-throated Kingfisher",
    "Himantopus himantopus": "Black-winged Stilt",
    "Hirundo rustica": "Barn Swallow",
    "Lanius schach": "Long-tailed Shrike",
    "Merops philippinus": "Blue-tailed Bee-eater",
    "Milvus migrans": "Black Kite",
    "Motacilla alba": "White Wagtail",
    "Myophonus caeruleus": "Blue Whistling Thrush",
    "Pandion haliaetus": "Osprey",
    "Passer montanus": "Eurasian Tree Sparrow",
    "Phalacrocorax carbo": "Great Cormorant",
    "Phoenicurus auroreus": "Daurian Redstart",
    "Pica serica": "Oriental Magpie",
    "Platalea minor": "Black-faced Spoonbill",
    "Podiceps cristatus": "Great Crested Grebe",
    "Pycnonotus sinensis": "Light-vented Bulbul",
    "Spilopelia chinensis": "Spotted Dove",
    "Streptopelia tranquebarica": "Red Collared Dove",
    "Tachybaptus ruficollis": "Little Grebe",
    "Turdus mandarinus": "Chinese Blackbird",
    "Upupa epops": "Eurasian Hoopoe",
}

# 資料庫裡已有手寫資料的鳥種（只在 review 表中標記，SQL 的 upsert 不會蓋掉它們的簡介）
EXISTING_RESIDENCY = {
    "great-cormorant": "winter", "blue-tailed-bee-eater": "summer", "eurasian-hoopoe": "winter",
    "black-faced-spoonbill": "winter", "common-pheasant": "resident",
}
EXISTING_SLUGS = set(EXISTING_RESIDENCY)

LOG: list[str] = []


def log(msg: str = "") -> None:
    print(msg)
    LOG.append(msg)


def read_csv(path: str) -> pd.DataFrame:
    return pd.read_csv(path, encoding="utf-8-sig")


def to_bool(s: pd.Series) -> pd.Series:
    return s.astype(str).str.strip().str.lower().isin(["true", "1", "t", "yes"])


def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def sql_str(v) -> str:
    return "NULL" if v is None else "'" + str(v).replace("'", "''") + "'"


def month_ranges(months) -> str:
    """[10,11,12,1,2,3] -> '10月~3月'（可跨年）"""
    present = [m in set(months) for m in range(1, 13)]
    if all(present):
        return "全年"
    runs = []
    for i in range(12):
        if present[i] and not present[i - 1]:  # present[-1] 即 12 月，達成環狀判斷
            j = i
            while present[(j + 1) % 12]:
                j = (j + 1) % 12
            runs.append((i + 1, j + 1))
    return "、".join(f"{a}月" if a == b else f"{a}月~{b}月" for a, b in runs)


def present_months(counts: list[int], share: float, min_count: int) -> list[int]:
    total = sum(counts)
    thr = max(min_count, share * total)
    present = [c >= thr for c in counts]
    # 補洞：只缺單一個月、且前後月都有，視為出現。
    # 樣本只有幾十到幾百筆時，單一個月常因抽樣而剛好掉到門檻下，會讓月份清單破碎。
    filled = present[:]
    for i in range(12):
        if not present[i] and present[i - 1] and present[(i + 1) % 12]:
            filled[i] = True
    out = [m for m in range(1, 13) if filled[m - 1]]
    return out or [int(np.argmax(counts)) + 1]


def guess_residency(counts: list[int]) -> tuple[str, float, float]:
    """
    回傳 (類型, 冬季佔比, 最冷清三個月佔比)。
    - 最冷清的三個月仍佔全年 6% 以上 → 一年到頭都有紀錄 → 留鳥
    - 否則看紀錄集中在冬半年（10~3 月）還是夏半年：>=60% 冬候鳥、<=40% 夏候鳥、其餘過境鳥
    這只是「依紀錄分佈的推測」，會受觀察者的出門習慣影響，一定要對照權威名錄人工核對。
    """
    total = sum(counts) or 1
    winter_share = sum(counts[m - 1] for m in WINTER) / total
    low_share = sum(sorted(counts)[:3]) / total
    if low_share >= 0.06:
        return "resident", winter_share, low_share
    if winter_share >= 0.6:
        return "winter", winter_share, low_share
    if winter_share <= 0.4:
        return "summer", winter_share, low_share
    return "passage", winter_share, low_share


def abundance_from_count(n: int) -> str:
    # 依「該熱點的目擊筆數」分級，反映的是紀錄多寡（含觀察者偏差），不是族群大小
    if n >= 30:
        return "abundant"
    if n >= 10:
        return "common"
    if n >= 4:
        return "uncommon"
    return "rare"


def merge_cells(cells: pd.DataFrame, radius_m: float) -> pd.Series:
    """
    以「峰值優先」合併相鄰網格：目擊最多的格子當中心，半徑內的格子併成同一個熱點，
    再對剩下的格子重複。可避免同一個地點被網格邊界切成好幾個，也不會像連通區塊那樣在市區連成一大片。
    """
    order = cells.sort_values("n", ascending=False)
    lat = cells["lat"].to_numpy()
    lon = cells["lon"].to_numpy()
    label = np.full(len(cells), -1)
    pos = {idx: i for i, idx in enumerate(cells.index)}
    cid = 0
    for idx in order.index:
        i = pos[idx]
        if label[i] != -1:
            continue
        dy = (lat - lat[i]) * 111_320
        dx = (lon - lon[i]) * 111_320 * np.cos(np.radians(lat[i]))
        near = (np.hypot(dx, dy) <= radius_m) & (label == -1)
        label[near] = cid
        cid += 1
    return pd.Series(label, index=cells.index)


def assign_place(lat: float, lon: float, places: pd.DataFrame | None, fallback: str) -> str:
    if places is None or places.empty:
        return fallback
    # 簡易距離（公尺）：夠用於 1~2 公里等級的比對
    dy = (places["lat"] - lat) * 111_320
    dx = (places["lon"] - lon) * 111_320 * np.cos(np.radians(lat))
    d = np.hypot(dx, dy)
    i = int(d.idxmin())
    return str(places.loc[i, "name"]) if d[i] <= float(places.loc[i, "radius_m"]) else fallback


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--obs", required=True)
    ap.add_argument("--name-map", required=True)
    ap.add_argument("--summary")
    ap.add_argument("--places", help="選填：place_names.csv（name,lat,lon,radius_m）")
    ap.add_argument("--overrides", help="選填：residency_overrides.csv（slug,residency），你人工核對後的類型，優先於推測值")
    ap.add_argument("--out", default="site_data")
    ap.add_argument("--cell", type=float, default=0.005, help="熱點網格大小（度），0.005 約 500 公尺")
    ap.add_argument("--merge-radius-m", type=float, default=800, help="熱點合併半徑（公尺）")
    ap.add_argument("--remove", default="", help="要從網站移除的鳥種 slug，逗號分隔，例如 common-pheasant")
    ap.add_argument("--top-hotspots", type=int, default=3, help="每種鳥最多保留幾個熱點")
    ap.add_argument("--min-hotspot-obs", type=int, default=3, help="熱點至少要有幾筆目擊")
    ap.add_argument("--month-share", type=float, default=0.05, help="某月目擊數佔總數的最低比例，才算「出現月份」")
    ap.add_argument("--min-month-count", type=int, default=2, help="某月至少要有幾筆目擊，才算「出現月份」")
    a = ap.parse_args()

    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    # ── 讀取與基本檢查 ─────────────────────────────────────
    df = read_csv(a.obs)
    need = {"observation_id", "observed_on", "lat", "lon", "obscured", "scientific_name",
            "taxon_id", "taxon_rank", "captive"}
    missing = need - set(df.columns)
    if missing:
        sys.exit(f"observations 缺少欄位：{sorted(missing)}")

    names = read_csv(a.name_map)
    places = read_csv(a.places) if a.places and Path(a.places).exists() else None
    if places is not None:
        places = places[places["name"].notna() & (places["name"].astype(str).str.strip() != "")].copy()
        if "radius_m" not in places.columns:
            places["radius_m"] = a.merge_radius_m
        places["radius_m"] = places["radius_m"].fillna(a.merge_radius_m)
        places = places.reset_index(drop=True)

    log("=== 資料處理摘要 ===")
    log(f"原始資料：{len(df)} 列（每列一張照片）")

    # ── 1. 照片 → 觀察（去重）────────────────────────────
    # 同一筆觀察可能有多張照片，不去重會讓目擊數與熱點被重複計算
    obs = df.drop_duplicates("observation_id").copy()
    log(f"以 observation_id 去重：{len(obs)} 筆獨立觀察")

    # ── 2. 篩選 ───────────────────────────────────────────
    n0 = len(obs)
    obs = obs[~to_bool(obs["captive"])]
    log(f"排除人工飼養（captive）：-{n0 - len(obs)}")

    if "quality_grade" in obs.columns:
        n0 = len(obs)
        obs = obs[obs["quality_grade"].astype(str).str.lower() == "research"]
        log(f"僅保留 research grade：-{n0 - len(obs)}")

    n0 = len(obs)
    obs = obs.merge(names[["scientific_name", "common_name_zh"]], on="scientific_name", how="inner")
    log(f"排除不在 species_name_map 的物種：-{n0 - len(obs)}")

    when = pd.to_datetime(obs["observed_on"], errors="coerce")
    obs["month"] = when.dt.month
    obs["year"] = when.dt.year
    n0 = len(obs)
    obs = obs[obs["month"].notna()].copy()
    obs["month"] = obs["month"].astype(int)
    log(f"排除日期無法解析：-{n0 - len(obs)}")
    log(f"→ 用於「月份統計」的觀察：{len(obs)} 筆（含座標被模糊化者，因為日期不受影響）")

    # ── 3. 空間分析用的子集 ────────────────────────────────
    obs["obscured"] = to_bool(obs["obscured"])
    inb = (
        obs["lat"].between(BOUNDS["min_lat"], BOUNDS["max_lat"])
        & obs["lon"].between(BOUNDS["min_lon"], BOUNDS["max_lon"])
    )
    n_obsc = int(obs["obscured"].sum())
    n_out = int((~inb & ~obs["obscured"]).sum())
    sp = obs[~obs["obscured"] & inb].copy()
    log(f"座標被 iNaturalist 模糊化（obscured）：{n_obsc} 筆（{n_obsc / len(obs):.0%}）→ 不用於熱點")
    log(f"座標在金門範圍外：{n_out} 筆 → 不用於熱點")
    log(f"→ 用於「熱點分析」的觀察：{len(sp)} 筆")

    # ── 4. 逐物種統計 ─────────────────────────────────────
    species = []
    for _, r in names.iterrows():
        sci = r["scientific_name"]
        g = obs[obs["scientific_name"] == sci]
        if g.empty:
            log(f"[警告] {r['common_name_zh']}（{sci}）沒有任何有效觀察，略過")
            continue
        counts = [int((g["month"] == m).sum()) for m in range(1, 13)]
        months = present_months(counts, a.month_share, a.min_month_count)
        residency, winter_share, low_share = guess_residency(counts)
        sp_ids = g.loc[g["taxon_rank"] == "species", "taxon_id"]
        english = ENGLISH.get(sci, sci)
        species.append(dict(
            sci=sci, zh=r["common_name_zh"], en=english, slug=slugify(english),
            n=len(g), counts=counts, months=months, residency=residency,
            winter_share=winter_share, low_share=low_share,
            taxon_id=int(sp_ids.mode().iloc[0]) if len(sp_ids) else None,
            y0=int(g["year"].min()), y1=int(g["year"].max()),
        ))
    species.sort(key=lambda s: -s["n"])
    slugs = [s["slug"] for s in species]
    if len(slugs) != len(set(slugs)):
        sys.exit("slug 有重複，請檢查 ENGLISH 對照表")

    overrides: dict[str, str] = {}
    if a.overrides and Path(a.overrides).exists():
        ov = read_csv(a.overrides)
        bad = ov[~ov["residency"].isin(["resident", "summer", "winter", "passage"])]
        if len(bad):
            sys.exit(f"overrides 裡有不合法的 residency：{bad['residency'].tolist()}（只能是 resident/summer/winter/passage）")
        overrides = dict(zip(ov["slug"], ov["residency"]))
        unknown = sorted(set(overrides) - {s["slug"] for s in species})
        if unknown:
            log(f"[注意] overrides 裡有不認得的 slug：{unknown}")
        log(f"已套用人工核對的類型：{len(overrides)} 種")
    for s in species:
        s["guess"] = s["residency"]
        if s["slug"] in overrides:
            s["residency"] = overrides[s["slug"]]
        # 新鳥種的類型由資料推導（或人工覆蓋），重跑時一併更新；既有手寫鳥種除非有覆蓋，否則保留資料庫的值
        s["update_residency"] = s["slug"] in overrides or s["slug"] not in EXISTING_SLUGS

    for s in species:
        mine = EXISTING_RESIDENCY.get(s["slug"])
        if mine and s["slug"] not in overrides and mine != s["residency"]:
            log(f"[不一致] {s['zh']}：資料庫手寫類型是 {mine}，依紀錄分佈推測為 {s['residency']}"
                f"（出現月份 {month_ranges(s['months'])}）。SQL 不會改動手寫類型與簡介，請查證後自行決定。")

    # 與 species_summary 交叉檢查
    if a.summary:
        sm = read_csv(a.summary).set_index("scientific_name")["n_observations"]
        diffs = [(s["zh"], s["n"], int(sm[s["sci"]])) for s in species
                 if s["sci"] in sm.index and s["n"] != int(sm[s["sci"]])]
        if diffs:
            log(f"[注意] {len(diffs)} 種的觀察數與 species_summary 不同（本腳本 vs summary）：")
            for zh, mine, theirs in diffs[:10]:
                log(f"   {zh}: {mine} vs {theirs}")
        else:
            log("交叉檢查：所有物種的觀察數都與 species_summary.csv 一致 ✔")

    # ── 5. 熱點（網格分群 → 命名 → 以地名合併）────────────
    sp["ci"] = np.floor(sp["lat"] / a.cell).astype(int)
    sp["cj"] = np.floor(sp["lon"] / a.cell).astype(int)
    cells = sp.groupby(["ci", "cj"]).agg(
        lat=("lat", "mean"), lon=("lon", "mean"), n=("observation_id", "nunique")).reset_index()
    cells["cluster"] = merge_cells(cells, a.merge_radius_m)
    sp = sp.merge(cells[["ci", "cj", "cluster"]], on=["ci", "cj"])

    cl = sp.groupby("cluster")[["lat", "lon"]].mean()
    cname: dict[int, str] = {}
    taken: set[str] = set()
    for cid, r in cl.iterrows():
        nm = assign_place(r["lat"], r["lon"], places, "")
        if not nm:                                   # 沒有人工命名 → 用座標當暫時名稱（保證不重複）
            nm = f"未命名熱點 {r['lat']:.3f},{r['lon']:.3f}"
            if nm in taken:
                nm += f" #{cid}"
            taken.add(nm)
        cname[cid] = nm
    sp["place"] = sp["cluster"].map(cname)
    log(f"熱點合併：{len(cells)} 個網格 → {len(cl)} 個熱點（半徑 {a.merge_radius_m:.0f} 公尺）")

    centers = sp.groupby("place")[["lat", "lon"]].mean()          # 所有鳥種共用同一個熱點中心
    per = sp.groupby(["scientific_name", "place"])["observation_id"].nunique().rename("n").reset_index()

    hot_rows = []
    sight_rows = []
    for s in species:
        top = (per[per["scientific_name"] == s["sci"]]
               .query("n >= @a.min_hotspot_obs")
               .sort_values("n", ascending=False)
               .head(a.top_hotspots))
        s["n_hot"] = len(top)
        for t in top.itertuples():
            c = centers.loc[t.place]
            sight_rows.append(dict(slug=s["slug"], place=t.place, lat=float(c["lat"]), lon=float(c["lon"]),
                                   season=month_ranges(s["months"]), abundance=abundance_from_count(int(t.n)),
                                   note=f"iNaturalist 目擊紀錄 {int(t.n)} 筆"))
    for place, c in centers.iterrows():
        g = sp[sp["place"] == place]
        named = not str(place).startswith("未命名熱點")
        la, lo = round(float(c["lat"]), 5), round(float(c["lon"]), 5)
        hot_rows.append(dict(name=place if named else "", lat=la, lon=lo, radius_m=int(a.merge_radius_m),
                             n_observations=len(g), n_species=g["scientific_name"].nunique(),
                             maps_url=f"https://www.google.com/maps?q={la},{lo}", label=place))
    hot = pd.DataFrame(hot_rows).sort_values("n_observations", ascending=False).reset_index(drop=True)
    hot.insert(0, "rank", hot.index + 1)
    hot.to_csv(out / "hotspots_review.csv", index=False, encoding="utf-8-sig")

    diag = []
    for s in species:
        g_all = obs[obs["scientific_name"] == s["sci"]]
        p_sp = per[per["scientific_name"] == s["sci"]]
        diag.append(dict(
            zh=s["zh"], observations=s["n"], obscured=int(g_all["obscured"].sum()),
            obscured_share=round(float(g_all["obscured"].mean()), 2),
            usable_for_map=int((sp["scientific_name"] == s["sci"]).sum()),
            grid_cells_with_obs=len(p_sp), max_obs_in_one_cell=int(p_sp["n"].max()) if len(p_sp) else 0,
            hotspots_used=s["n_hot"],
        ))
    pd.DataFrame(diag).to_csv(out / "species_diagnostics.csv", index=False, encoding="utf-8-sig")

    used = {r["place"] for r in sight_rows}
    log(f"熱點：共 {len(hot)} 個；實際被鳥種採用 {len(used)} 個；產生 {len(sight_rows)} 筆 sightings")
    unnamed_used = sorted(u for u in used if u.startswith("未命名熱點"))
    if unnamed_used:
        log(f"[待辦] 被採用但尚未命名的熱點：{len(unnamed_used)} 個。請在 hotspots_review.csv 的 name 欄填上地名（可用 maps_url 對照地圖），再存成 place_names.csv")
    few = [s["zh"] for s in species if s["n_hot"] == 0]
    if few:
        log(f"[注意] 這些鳥種沒有任何可用熱點：{'、'.join(few)}")
        log("       原因請看 species_diagnostics.csv：obscured_share 高 = 座標受保護；"
            "max_obs_in_one_cell 很小 = 分佈太分散（可試 --cell 0.01 或 --min-hotspot-obs 2）")

    # ── 6. 輸出 residency 檢查表 ──────────────────────────
    pd.DataFrame([dict(
        rank=i + 1, zh=s["zh"], scientific_name=s["sci"], slug=s["slug"], observations=s["n"],
        present_months=month_ranges(s["months"]), winter_share=round(s["winter_share"], 2),
        low3_share=round(s["low_share"], 3), guessed_residency=s["guess"], final_residency=s["residency"], already_in_db=s["slug"] in EXISTING_SLUGS,
        **{f"m{m}": s["counts"][m - 1] for m in range(1, 13)},
    ) for i, s in enumerate(species)]).to_csv(out / "residency_review.csv", index=False, encoding="utf-8-sig")

    # ── 7. 輸出 SQL ───────────────────────────────────────
    pre: list[str] = []
    remove = [x.strip() for x in a.remove.split(",") if x.strip()]
    if remove:
        rm = ", ".join(sql_str(x) for x in remove)
        pre += ["-- 0) 移除不要的鳥種（連同它的棲地與使用者回報）",
              f"DELETE FROM sightings WHERE bird_id IN (SELECT id FROM birds WHERE slug IN ({rm}));",
              f"DELETE FROM user_reports WHERE bird_id IN (SELECT id FROM birds WHERE slug IN ({rm}));",
              f"DELETE FROM birds WHERE slug IN ({rm});", ""]
        log(f"SQL 會移除鳥種：{', '.join(remove)}")
    L = ["-- 由 build_site_data.py 產生；可重複執行"] + pre + ["-- 1) birds：已存在的鳥種只更新統計欄位，不會覆蓋簡介與手動資料", ""]
    for s in species:
        desc = (f"在金門的 iNaturalist 研究級目擊紀錄共 {s['n']} 筆（{s['y0']}–{s['y1']} 年），"
                f"主要出現於 {month_ranges(s['months'])}。（簡介待補）")
        L.append(
            "INSERT INTO birds (slug, name_zh, name_en, scientific_name, description, residency, "
            "present_months, inat_taxon_id, obs_count, month_counts) VALUES ("
            f"{sql_str(s['slug'])}, {sql_str(s['zh'])}, {sql_str(s['en'])}, {sql_str(s['sci'])}, {sql_str(desc)}, "
            f"{sql_str(s['residency'])}, {sql_str(json.dumps(s['months']))}, "
            f"{s['taxon_id'] if s['taxon_id'] is not None else 'NULL'}, {s['n']}, {sql_str(json.dumps(s['counts']))}) "
            "ON CONFLICT(slug) DO UPDATE SET name_zh = excluded.name_zh, scientific_name = excluded.scientific_name, "
            "present_months = excluded.present_months, inat_taxon_id = excluded.inat_taxon_id, "
            "obs_count = excluded.obs_count, month_counts = excluded.month_counts"
            + (", residency = excluded.residency;" if s["update_residency"] else ";")
        )
    in_list = ", ".join(sql_str(x) for x in slugs)
    L += ["", "-- 2) sightings：以真實資料重建這些鳥種的棲地（未列入的鳥種不受影響）",
          f"DELETE FROM sightings WHERE bird_id IN (SELECT id FROM birds WHERE slug IN ({in_list}));", ""]
    for r in sight_rows:
        L.append(
            "INSERT INTO sightings (bird_id, location_name, lat, lng, habitat_type, best_season, abundance, notes) VALUES ("
            f"(SELECT id FROM birds WHERE slug = {sql_str(r['slug'])}), {sql_str(r['place'])}, "
            f"{r['lat']:.6f}, {r['lon']:.6f}, NULL, {sql_str(r['season'])}, {sql_str(r['abundance'])}, {sql_str(r['note'])});"
        )
    (out / "real_data.sql").write_text("\n".join(L) + "\n", encoding="utf-8")

    log("")
    log(f"鳥種：{len(species)} 種；輸出位置：{out.resolve()}")
    log("參數：" + json.dumps({k: v for k, v in vars(a).items() if k in
        ("cell", "top_hotspots", "min_hotspot_obs", "month_share", "min_month_count")}, ensure_ascii=False))
    (out / "build_report.txt").write_text("\n".join(LOG) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())