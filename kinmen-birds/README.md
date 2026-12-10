# 🐦 金門鳥類生態互動地圖（Kinmen Birds Interactive 3D Map）

以金門 34 種常見鳥類為主題的互動式 3D 生態地圖與公民科學平台。整合 **MapLibre GL JS + Three.js 3D 鳥類建模**、**AI 照片／文字雙模態辨識**、**Cloudflare 無伺服器後端（Workers / D1 / R2 / Workers AI / Durable Objects / Cron Triggers）**，以及即時社群互動、AR 明信片合照與生態志工通報功能。

* **正式網站**：`https://kinmen-birds.pages.dev`
* **後端 API**：`https://kinmen-birds-api.donghuiyun446.workers.dev`

---

## ✨ 主要功能

### 1. 3D 生態地圖與季節視覺化
* **34 種專屬 3D 鳥類模型**：依真實羽色與體型特徵程式生成（流線羽翼、剪刀尾、冠羽、雙色胸腹與腳爪），點選棲地上的 3D 鳥會振翅飛起盤旋並播放真實鳥鳴。
* **1～12 月季節熱力圖滑桿**：可依月份篩選或自動輪播金門全島目擊熱度，觀察冬／夏候鳥的季節消長。
* **實地探索與路線導航**：內建西半島、東半島、烈嶼 3 條經典賞鳥路線（地圖繪製路線並同時亮出沿線 3D 鳥），支援 GPS 或金門 5 鄉鎮定位尋找最近鳥點，一鍵開啟 Google Maps 導航。
* **中央氣象署即時氣象＋日夜 3D 光影**：串接中央氣象署（CWA）金門氣象站即時觀測與日出日沒時刻（含 Open-Meteo 保底），提供黃金賞鳥建議，並自動切換地圖與 3D 舞台的清晨／白天／黃昏／夜晚星空光影。

### 2. AI 多模態辨識與導覽（Cloudflare Workers AI + 外部 Python 模型）
* **📷 拍照 AI 鳥種辨識**：透過 Cloudflare Tunnel 連接外部 Python 推論服務（YOLOv8m + DINOv2 + 分類器），上傳鳥照自動辨識 34 種金門鳥類，並可一鍵將鳥種、照片與 GPS 座標預填至回報表單。
* **🔍 沒拍到照？文字特徵猜鳥**：運用 Cloudflare Workers AI（`@cf/meta/llama-3.1-8b-instruct-fast`）依外觀或環境描述從 34 種鳥中推論候選名單，提供「播叫聲比對」與「飛去看 3D 地圖」。
* **🤖 AI 導覽員**：結合 D1 資料庫與鳥類科普知識，回答金門賞鳥季節、地點與保育相關問題。

### 3. 近距離 3D 互動與 AR 明信片合照
* **360° 生態舞台與餵食互動**：水鳥與陸鳥各有專屬生態微場景，可點擊鳥的頭／翅膀／身體，或撒下小魚／小蟲／穀粒看鳥俯身啄食與冒出愛心粒子。
* **🐦 與 3D 鳥第一人稱聊天**：Workers AI 扮演該鳥種以「我」的口吻聊天，對話紀錄依鳥種分別保存在瀏覽器 `localStorage`。
* **📮 明信片／AR 自拍合照工作室**：可選擇 3D 舞台照、上傳照片去背合成，或直接開啟手機前後鏡頭與去背 3D 鳥即時 AR 合照；依 GPS 是否在金門範圍內自動切換「金門到此一遊」紅郵戳或「金門賞鳥邀請」宣傳標語，一鍵下載 PNG。

### 4. 即時多人社群與生態保育（Durable Objects + Cron + D1 + R2）
* **🟢 即時在線人數與全站廣播**：透過 Cloudflare Durable Objects（WebSocket Hibernation）顯示在線人數（自動收合為 `<`，有新訪客加入會自動滑出）；管理員審核通過回報時全站頂部即時滑出通知並更新地圖。
* **💬 即時鳥況佈告欄與彈幕**：鳥友可發送現場鳥況（支援定位當前位置），訊息會即時以頂部彈幕飄過全站畫面，點擊彈幕或地點即可飛往並畫出導航紅標記與路線。
* **👣 鳥點足跡打卡 & 🔥 最新現場直擊**：在棲地打卡留足跡；動態牆整合「站內鳥友打卡」與「Workers Cron 每 6 小時自動同步的 iNaturalist 金門真實野外鳥訊（青藍色圓點）」。
* **👏 社交回報卡片**：地圖橘點可直接在右上角按讚，點開詳情可儲存原圖、分享專屬連結（`?report=ID`）、以及留下評論與巢狀回覆。
* **🛡️ 生態維護／危機通報**：可通報非法鳥網、廢棄漁網、受傷野鳥與棲地垃圾（含 Turnstile 驗證與緊急救援提醒），經 `#admin` 審核後以紅色 `!` 警戒標記顯示於地圖並追蹤志工清除進度。
* **🎧 聽音辨鳥大挑戰 & 🏆 賞鳥護照**：隨機 5 題鳥鳴測驗與 D1 達人排行榜；互動與拍鳥會解鎖圖鑑徽章，可一鍵匯出 PNG 戰績海報。

### 5. 手機專屬介面
* 手機版採用「頂部極簡氣象膠囊＋**底部拇指工具列**＋可收合底部抽屜（Bottom Sheet）」，保留最大地圖視野。

---

## 🛠️ 技術架構

| 層級 | 採用技術 |
|---|---|
| **前端網站** | React + TypeScript + Vite + Tailwind CSS + MapLibre GL JS + Three.js（部署於 **Cloudflare Pages**） |
| **後端 API** | Hono + Drizzle ORM + Zod（部署於 **Cloudflare Workers**） |
| **資料庫與儲存** | **Cloudflare D1**（SQLite）+ **Cloudflare R2**（官方圖片／MP3 與使用者上傳照片） |
| **即時與排程** | **Cloudflare Durable Objects**（SQLite-backed WebSocket Hibernation）+ **Cron Triggers**（每 6 小時同步 iNaturalist） |
| **AI 與防護** | **Cloudflare Workers AI**（`@cf/meta/llama-3.1-8b-instruct-fast`，本機可切換 Ollama）+ **Cloudflare Turnstile** |
| **外部影像辨識** | Python FastAPI + YOLOv8m + DINOv2 + scikit-learn（透過固定網域 **Cloudflare Tunnel** 對外提供 HTTPS API） |

---

## 📁 完整檔案架構

### 1. 網站 Monorepo（`kinmen-birds/`）

```text
kinmen-birds/
├── package.json                                  # 根目錄指令與 workspace 設定
├── pnpm-workspace.yaml                           # pnpm monorepo 工作區定義
├── pnpm-lock.yaml                                # 鎖定套件版本（需提交 Git）
├── tsconfig.base.json                            # 共用 TypeScript 編譯設定
├── .gitignore
├── README.md                                     # 本說明文件
├── docs/
│   └── architecture.md                           # 系統架構與 ER 圖文件
│
├── packages/
│   └── shared/                                   # 前後端共用型別與驗證規則 (@kinmen/shared)
│       ├── package.json
│       └── src/
│           ├── index.ts                          # 統一匯出 types、schemas、months
│           ├── types.ts                          # DTO 型別（Bird, Sighting, Report, Comment, EcoAlert, LiveMessage, Checkin, Quiz, Weather, InatLive, AI）
│           ├── schemas.ts                        # Zod 驗證與金門邊界常數 KINMEN_BOUNDS
│           └── months.ts                         # 月份區間格式化工具與 ObservationsFile 型別
│
├── apps/
│   ├── api/                                      # 後端 API（Hono → Cloudflare Workers）
│   │   ├── package.json                          # dev / deploy / db:generate / db:migrate / media:upload 等腳本
│   │   ├── tsconfig.json
│   │   ├── wrangler.toml                         # Workers 設定：D1、R2、AI、Durable Objects (LIVE_HUB)、Cron Triggers
│   │   ├── drizzle.config.ts                     # Drizzle ORM 遷移設定
│   │   ├── .dev.vars                             # [本機專用，勿提交] 機密金鑰（ADMIN_TOKEN, TURNSTILE_SECRET, IP_SALT, CWA_API_KEY, Ollama）
│   │   ├── .wrangler/                            # [本機模擬狀態，勿提交] 本機 D1 / R2 / DO 資料
│   │   ├── migrations/                           # Drizzle 生成的 D1 SQL 遷移檔與 meta/ 快照（需提交）
│   │   ├── seed/
│   │   │   ├── seed.sql                          # 最初 5 種鳥類與測試回報種子資料
│   │   │   ├── 02_inaturalist.sql                # build_site_data.py 產生的 34 種鳥統計與棲地資料
│   │   │   └── 03_curated.sql                    # 34 種鳥媒體路徑 (image_key/audio_key)、授權標示、完整簡介與習性
│   │   ├── media/                                # 官方鳥類素材原始檔（上傳後存於 R2）
│   │   │   ├── images/*.jpg                      # 34 種鳥類照片（依 slug.jpg 命名）
│   │   │   └── audio/*.mp3                       # 34 種鳥類鳴聲（依 slug.mp3 命名）
│   │   ├── scripts/
│   │   │   └── upload-media.mjs                  # 透過 Admin API 批次上傳 media/ 至本機或遠端 R2
│   │   └── src/
│   │       ├── index.ts                          # Worker 進入點：CORS、WebSocket /api/live 升級、路由掛載、Cron 排程、匯出 LiveHub
│   │       ├── env.ts                            # Bindings 環境變數與資源綁定型別
│   │       ├── db/
│   │       │   ├── schema.ts                     # D1 資料表定義（birds, sightings, user_reports, report_likes, report_comments, ai_requests, quiz_scores, inat_live_sightings, eco_alerts, live_messages, spot_checkins）
│   │       │   └── client.ts                     # Drizzle D1 client 初始化
│   │       ├── do/
│   │       │   └── LiveHub.ts                    # Durable Object（WebSocket Hibernation 在線人數統計與即時事件廣播）
│   │       ├── middleware/
│   │       │   └── admin.ts                      # 管理員 Bearer Token 驗證中介層
│   │       ├── routes/
│   │       │   ├── birds.ts                      # GET /api/birds（鳥種清單與轉換 DTO）
│   │       │   ├── sightings.ts                  # GET /api/sightings（官方棲地熱點）
│   │       │   ├── reports.ts                    # 回報列表／送出（含 R2 上傳與 Turnstile）、按讚切換、評論與回覆
│   │       │   ├── media.ts                      # R2 檔案串流（支援 Range 與 reports/、eco/ 審核權限檢查）
│   │       │   ├── admin.ts                      # #admin 後台 API（鳥類回報審核、生態通報管理、刪聊天訊息、上傳素材）
│   │       │   ├── ai.ts                         # AI 導覽 (/ask)、文字特徵猜鳥 (/guess)、3D 鳥第一人稱聊天 (/bird-chat)
│   │       │   ├── quiz.ts                       # 聽音挑戰賽排行榜 (/leaderboard) 與送出成績 (/score)
│   │       │   ├── inat.ts                       # iNaturalist 金門近期野外即時鳥訊 (/api/inat-live)
│   │       │   ├── weather.ts                    # 中央氣象署金門即時觀測與日出日沒（含 Open-Meteo 雙重保底）
│   │       │   ├── eco.ts                        # 生態維護／鳥網／傷鳥／垃圾通報 (/api/eco-alerts)
│   │       │   └── community.ts                  # 即時鳥況佈告欄 (/chat) 與鳥點足跡打卡 (/checkins)
│   │       └── services/
│   │           ├── turnstile.ts                  # Cloudflare Turnstile 人機驗證
│   │           ├── ip.ts                         # 用於頻率限制與防洗讚的 IP 雜湊工具
│   │           ├── ai.ts                         # Workers AI 與本機 Ollama 切換封裝
│   │           └── inatSync.ts                   # 定時抓取 iNaturalist 金門近 30 天研究級鳥訊同步進 D1
│   │
│   └── web/                                      # 前端網頁（React + Vite → Cloudflare Pages）
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts                        # Vite 設定（含 /api 與 WebSocket 本機開發代理）
│       ├── index.html                            # HTML 進入點（標題、favicon 設定）
│       ├── .env.development                      # 本機開發環境變數（VITE_TURNSTILE_SITE_KEY, VITE_IDENTIFY_URL）
│       ├── .env.production                       # 正式部署環境變數（VITE_API_BASE, VITE_TURNSTILE_SITE_KEY, VITE_IDENTIFY_URL）
│       ├── public/
│       │   ├── _headers                          # 安全標頭（X-Content-Type-Options, Permissions-Policy 含定位與相機）
│       │   ├── favicon.ico                       # 網站分頁圖示
│       │   └── data/
│       │       └── observations.json             # 熱力圖觀測點資料（含緯度、經度、物種索引、月份）
│       └── src/
│           ├── main.tsx                          # React 進入點與 #admin 路由切換
│           ├── index.css                         # Tailwind CSS、手機版 MapLibre 控制項與彈幕捲動動畫
│           ├── App.tsx                           # 主應用狀態管理、WebSocket 連線、電腦單排／手機底部工具列排版
│           ├── api/
│           │   ├── client.ts                     # 所有後端 API 呼叫封裝
│           │   ├── observations.ts               # 載入熱力圖 observations.json
│           │   └── identify.ts                   # 呼叫外部 AI 鳥類照片辨識服務
│           ├── lib/
│           │   ├── placement.ts                  # 同地點多隻 3D 鳥環狀散開與螢幕像素比例計算
│           │   ├── image.ts                      # 上傳前照片縮圖與去除 EXIF 重新編碼
│           │   ├── passport.ts                   # localStorage 管理「我的金門賞鳥護照」進度
│           │   └── poster.ts                     # HTML5 Canvas 生成並下載賞鳥戰績海報 PNG
│           └── components/
│               ├── map/
│               │   ├── KinmenMap.tsx             # MapLibre 地圖：熱力圖、回報點、iNat 藍點、生態警戒、路線與紅標記導航、3D 圖層
│               │   ├── MonthSlider.tsx           # 1～12 月份季節滑桿與自動輪播（手機可收合膠囊）
│               │   ├── WeatherBadge.tsx          # 金門即時氣象膠囊與黃金賞鳥建議
│               │   └── OnlineBadge.tsx           # 右上角在線鳥友人數膠囊（自動收合為 <、新訪客自動彈出）
│               ├── three/
│               │   ├── BirdLayer.ts              # Three.js CustomLayerInterface（點擊起飛盤旋與日夜光影）
│               │   └── birdModel.ts              # 34 種金門鳥類流線型 3D 模型與關節動作引擎（頭、雙翅、身體）
│               ├── bird/
│               │   ├── BirdList.tsx              # 賞鳥護照、本月推薦、搜尋排序、特徵猜鳥快捷入口
│               │   ├── DetailPanel.tsx           # 鳥種詳情卡（含收起迷你條、鳥點足跡打卡、Google Maps 導航）
│               │   ├── MonthChart.tsx            # 12 個月目擊筆數長條圖
│               │   ├── BirdMedia.tsx             # 鳥照與鳥鳴播放器、授權來源標示
│               │   ├── BirdInteractModal.tsx     # 近距離 3D 生態舞台（餵食、愛心粒子、日夜切換、第一人稱 AI 聊天與紀錄）
│               │   └── PostcardStudioModal.tsx   # 明信片與 AR 相機／上傳照片合照編輯器（自動判斷金門定位郵戳）
│               ├── report/
│               │   ├── ReportForm.tsx            # 賞鳥回報表單（支援快捷辨識預填、GPS 權限引導與地圖選點）
│               │   ├── QuickIdentifyModal.tsx    # 首頁「📷 拍照 AI 辨識」與「🔍 沒拍到？特徵猜鳥」雙模態視窗
│               │   ├── LiveReportsCard.tsx       # 「🔥 最新直擊」動態牆（站內打卡＋按讚＋iNat 野外即時）
│               │   ├── ReportDetailModal.tsx     # 鳥友回報社交互動大卡（按讚、儲存圖片、分享連結、評論與回覆串）
│               │   └── Turnstile.tsx             # Cloudflare Turnstile 人機驗證元件
│               ├── explore/
│               │   └── ExplorePanel.tsx          # 金門經典半日賞鳥路線＋附近鳥點距離計算與 5 鄉鎮快選
│               ├── quiz/
│               │   └── QuizModal.tsx             # 🎧 聽音辨鳥 5 題大挑戰與 D1 達人排行榜
│               ├── eco/
│               │   └── EcoReportModal.tsx        # 🛡️ 生態維護／鳥網／傷鳥／垃圾志工通報表單
│               ├── community/
│               │   ├── LiveChatModal.tsx         # 💬 即時鳥況佈告欄（可定位當前位置與跳轉地圖）
│               │   └── DanmakuLayer.tsx          # 頂部軌道即時彈幕層（可開關與點擊飛去鳥點）
│               ├── ai/
│               │   └── AskPanel.tsx              # 🤖 AI 導覽員問答面板
│               └── admin/
│                   ├── AdminPanel.tsx            # #admin 管理員後台（鳥類回報審核、生態通報進度管理、刪除聊天訊息）
│                   └── PhotoThumb.tsx            # 管理後台帶 Token 載入審核照片縮圖
```

### 2. 外部資料與 AI 辨識服務（位於本專案外 `C:\Users\dongh\Desktop\kinmen-bird\`）

```text
C:\Users\dongh\Desktop\kinmen-bird\
├── birdkin/                                      # Python 公用套件（config.py 等）
├── scripts/（或 demo 所在資料夾）
│   ├── 15_demo_web.py                            # 混合辨識 Pipeline（YOLOv8m 偵測 → 分流 → DINOv2 → 分類器）
│   └── identify_server.py                        # FastAPI HTTP 服務（供前端呼叫 /identify）
└── bird_data/
    ├── observations_top30.csv                    # 原始觀察資料
    ├── species_name_map.csv                      # 中文鳥名、學名與模型標籤對照表
    ├── species_summary.csv
    ├── place_names.csv                           # 金門熱點名稱對照
    ├── residency_overrides.csv                   # 留／候鳥類型人工校正
    ├── bird_lr_crop.pkl                          # 裁切鳥體分類模型（224）
    ├── bird_lr_full448.pkl                       # 全圖高解析分類模型（448）
    ├── bird_lr_full.pkl                          # 全圖快速分類模型（224）
    ├── build_site_data.py                        # 產生 real_data.sql 與 observations.json 的腳本
    └── site_data/                                # 腳本輸出目錄（複製到 kinmen-birds 對應位置）
        ├── real_data.sql
        └── observations.json
```

---

## 💻 本機開發啟動

### 1. 設定環境變數
* **`apps/api/.dev.vars`**（本機後端機密，依需求填寫）：
  ```ini
  TURNSTILE_SECRET=1x0000000000000000000000000000000AA
  ADMIN_TOKEN=dev-admin-token-change-me
  IP_SALT=dev-local-salt
  CWA_API_KEY=你的中央氣象署授權碼
  # 若本機沒有啟動 Ollama，可改為 workers-ai（需已 wrangler login）
  AI_PROVIDER=workers-ai
  ```
* **`apps/web/.env.development`**：
  ```ini
  VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA
  VITE_IDENTIFY_URL=http://127.0.0.1:8000
  ```

### 2. 初始化本機 D1 資料庫與 R2 素材
```powershell
# 建立資料表並依序匯入 34 種鳥資料與簡介
pnpm --filter api db:migrate:local
pnpm --filter api db:seed:local
pnpm --filter api exec wrangler d1 execute kinmen-birds --local --file=./seed/02_inaturalist.sql --config wrangler.toml
pnpm --filter api exec wrangler d1 execute kinmen-birds --local --file=./seed/03_curated.sql --config wrangler.toml
```

啟動後端後再上傳圖片與 MP3 至本機 R2：
```powershell
# 終端機 1：啟動本機 Workers API（http://localhost:8787）
pnpm --filter api dev

# 終端機 2：上傳媒體至本機 R2（若 .dev.vars 改過 ADMIN_TOKEN 請先設 $env:ADMIN_TOKEN）
cd apps/api
pnpm media:upload
```

### 3. 啟動前端與 AI 辨識服務
```powershell
# 終端機 3：啟動前端網頁（http://localhost:5173）
pnpm --filter web dev

# 終端機 4（選用）：於 conda bird 環境啟動鳥類照片辨識服務
python identify_server.py
```

---

## ☁️ 部署到 Cloudflare 正式環境

### 1. 初次設定 Secrets 與遠端資料庫／R2
```powershell
cd apps/api
pnpm exec wrangler secret put TURNSTILE_SECRET --config wrangler.toml
pnpm exec wrangler secret put ADMIN_TOKEN --config wrangler.toml
pnpm exec wrangler secret put IP_SALT --config wrangler.toml
pnpm exec wrangler secret put CWA_API_KEY --config wrangler.toml

# 匯入遠端 D1 資料表與 34 種鳥資料
pnpm db:migrate:remote
pnpm db:seed:remote
pnpm exec wrangler d1 execute kinmen-birds --remote --file=./seed/02_inaturalist.sql --config wrangler.toml
pnpm exec wrangler d1 execute kinmen-birds --remote --file=./seed/03_curated.sql --config wrangler.toml
```

### 2. 編譯、上傳媒體與部署前後端
```powershell
# 檢查與部署後端 Workers（含 D1 / R2 / AI / Durable Objects / Cron Triggers）
pnpm --filter api typecheck
pnpm --filter api deploy

# 上傳圖片與 MP3 到遠端 R2
cd apps/api
$env:ADMIN_TOKEN="你的正式環境ADMIN_TOKEN"
node scripts/upload-media.mjs --base=https://kinmen-birds-api.donghuiyun446.workers.dev

# 確認 apps/web/.env.production 填好正式變數後，編譯並部署 Cloudflare Pages
cd ../..
pnpm --filter web build
pnpm --filter api exec wrangler pages deploy ../web/dist --project-name=kinmen-birds
```

### 3. 日常啟動 AI 照片辨識（固定網域 Cloudflare Tunnel）
若需開放線上網站使用「📷 拍照 AI 辨識」，在電腦開啟以下兩個服務即可（無須重打包前端）：
```powershell
# 1. 啟動辨識服務（放行正式網頁來源）
python identify_server.py --allow-origin https://kinmen-birds.pages.dev

# 2. 啟動你設定好的固定 Cloudflare Tunnel（指向 http://127.0.0.1:8000）
cloudflared tunnel run <你的Tunnel名稱或Token> --protocol http2 --edge-ip-version 4
```