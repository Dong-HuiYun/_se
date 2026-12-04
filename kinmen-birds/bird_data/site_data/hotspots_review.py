import time
import pandas as pd
import requests

df = pd.read_csv("hotspots_review.csv")

headers = {"User-Agent": "kinmen-hotspot-naming/1.0"}
names = []

for _, row in df.iterrows():
    url = "https://nominatim.openstreetmap.org/reverse"
    params = {
        "lat": row["lat"],
        "lon": row["lon"],
        "format": "jsonv2",
        "accept-language": "zh-TW",
        "zoom": 16,  # 約對應聚落、公園、湖泊或道路層級
    }
    try:
        r = requests.get(url, params=params, headers=headers, timeout=10)
        data = r.json()
        addr = data.get("address", {})
        # 依序取最具體的名稱（地標/水體/道路/村里 + 鄉鎮）
        place = (
            data.get("name")
            or addr.get("village")
            or addr.get("suburb")
            or addr.get("road")
            or ""
        )
        town = addr.get("town") or addr.get("city_district") or ""
        full_name = f"{town} {place}".strip() or data.get("display_name", "")
    except Exception:
        full_name = ""

    names.append(full_name)
    time.sleep(1.1)  # 遵守 Nominatim 速率限制

df["name"] = names
df.to_csv("place_names.csv", index=False, encoding="utf-8-sig")