import pandas as pd
o = pd.read_csv("observations_top30.csv", encoding="utf-8-sig")
print(len(o))
print(o.columns.tolist())
print(o.head(3).T)
print(o.isna().mean().round(2).to_string())          # 各欄位缺值比例

# 與座標品質、授權、物種有關的欄位
for c in o.columns:
    if any(k in c.lower() for k in ["obscur", "geoprivacy", "accuracy", "license", "quality", "taxon"]):
        print(c, "|", o[c].nunique(), "種值 |", o[c].value_counts(dropna=False).head(5).to_dict())