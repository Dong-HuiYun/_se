"""
資料清單：列出 bird_data 內每個檔案的格式、筆數、欄位與範例列。
輸出：
  畫面摘要（每個檔案一行）
  bird_data/data_inventory.md   完整報告（欄位、型別、非空值數、5 列範例）

用法（在專案根目錄或任何地方）：
  python tools/data_inventory.py
  python tools/data_inventory.py --rows 5        範例列數（預設 5）
  python tools/data_inventory.py --only metadata_split.csv baseline_oof_predictions.csv
"""
import sys as _sys
from pathlib import Path as _Path
_sys.path.insert(0, str(_Path(__file__).resolve().parents[1]))
from birdkin import config as _cfg  # noqa: E402  匯入時會把工作目錄切到專案根目錄

import argparse
import json
import os
from datetime import datetime

import numpy as np
import pandas as pd

OUT = _cfg.OUT
MAXW = 60      # 範例列裡太長的字串截到這個長度


def cut(v):
    s = str(v)
    return s if len(s) <= MAXW else s[:MAXW] + "…"


def md_table(df):
    cols = [str(c) for c in df.columns]
    lines = ["| " + " | ".join(cols) + " |", "|" + "---|" * len(cols)]
    for _, r in df.iterrows():
        lines.append("| " + " | ".join(cut(v).replace("|", "\\|").replace("\n", " ") for v in r.values) + " |")
    return "\n".join(lines)


def inspect_csv(path, nrows):
    df = pd.read_csv(path, encoding="utf-8-sig", low_memory=False)
    info = pd.DataFrame({"欄位": df.columns, "型別": [str(t) for t in df.dtypes], "非空值數": df.notna().sum().values,
                         "唯一值數": [df[c].nunique(dropna=True) for c in df.columns]})
    k = min(nrows, len(df))
    n_head = min(3, k)
    sample = pd.concat([df.head(n_head), df.iloc[n_head:].sample(min(k - n_head, max(len(df) - n_head, 0)), random_state=0)]) if len(df) else df
    return f"CSV（UTF-8 BOM）", f"{len(df):,} 列 × {df.shape[1]} 欄", info, sample


def inspect_json(path, nrows):
    with open(path, encoding="utf-8") as f:
        obj = json.load(f)
    if isinstance(obj, dict):
        desc = f"dict，頂層鍵：{list(obj)[:12]}"
    elif isinstance(obj, list):
        desc = f"list，長度 {len(obj):,}"
    else:
        desc = type(obj).__name__
    return "JSON", desc, None, None


def inspect_npy(path, nrows):
    a = np.load(path, mmap_mode="r")
    return "NumPy .npy", f"形狀 {a.shape}，型別 {a.dtype}", None, None


def inspect_pkl(path, nrows):
    try:
        import joblib
        m = joblib.load(path)
        extra = ""
        if hasattr(m, "classes_"):
            extra = f"，類別數 {len(m.classes_)}"
        if hasattr(m, "steps"):
            extra += "，步驟：" + " → ".join(n for n, _ in m.steps)
        return "joblib .pkl", type(m).__name__ + extra, None, None
    except Exception as e:
        return "joblib .pkl", f"讀取失敗：{type(e).__name__}", None, None


HANDLERS = {".csv": inspect_csv, ".json": inspect_json, ".npy": inspect_npy, ".pkl": inspect_pkl}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rows", type=int, default=5)
    ap.add_argument("--only", nargs="*")
    a = ap.parse_args()

    root = _Path(OUT)
    files = sorted(p for p in root.iterdir() if p.is_file() and p.suffix.lower() in HANDLERS)
    if a.only:
        files = [p for p in files if p.name in a.only]
    md = [f"# bird_data 資料清單\n\n產生時間：{datetime.now():%Y-%m-%d %H:%M}　資料夾：`{root.resolve()}`\n"]
    print(f"{'檔案':38s}{'格式':14s}內容")
    summary = []
    for p in files:
        try:
            fmt, desc, info, sample = HANDLERS[p.suffix.lower()](p, a.rows)
        except Exception as e:
            fmt, desc, info, sample = p.suffix, f"讀取失敗：{type(e).__name__}: {e}", None, None
        print(f"{p.name:38s}{fmt:14s}{desc}")
        summary.append((p.name, fmt, desc, p.stat().st_size))
        md.append(f"\n## {p.name}\n\n- 格式：{fmt}\n- 內容：{desc}\n- 大小：{p.stat().st_size / 1024:.0f} KB\n- 路徑：`{p.as_posix()}`\n")
        if info is not None:
            md.append("\n欄位：\n\n" + md_table(info) + "\n")
            if sample is not None and len(sample):
                md.append(f"\n範例列（前 3 列＋隨機列，共 {len(sample)} 列，過長的字串已截斷）：\n\n" + md_table(sample) + "\n")
    # 資料夾
    for sub in ["images", "crops", "report_figs"]:
        d = root / sub
        if d.is_dir():
            n = sum(len(fs) for _, _, fs in os.walk(d))
            folders = [x for x in d.iterdir() if x.is_dir()]
            print(f"{sub + '/':38s}{'資料夾':14s}{n:,} 個檔案，{len(folders)} 個子資料夾")
            md.append(f"\n## {sub}/\n\n- {n:,} 個檔案，{len(folders)} 個子資料夾\n")
    (root / "data_inventory.md").write_text("\n".join(md), encoding="utf-8")
    print(f"\n完整報告（欄位、型別、範例列）：{root / 'data_inventory.md'}")


if __name__ == "__main__":
    main()