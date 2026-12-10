# 課程：現代軟體工程 -- 學生作業與專案

欄位 | 內容
-----|--------
學期 | 115 學年上學期
教師 | [陳鍾誠](https://www.nqu.edu.tw/educsie/index.php?act=blog&code=list&ids=4)
學校 | [金門大學資訊工程系](https://www.nqu.edu.tw/educsie/index.php)
學生 | 董惠筠
學號 | 111310531

## 二、作業列表

### 每週檢驗表格

第幾週 | 習題內容 | 有上課且準時繳交 | 檔案 / 連結 | 是否使用 AI 與連結
------|----------|------------------|-------------|-------------------
期末專案 | 金門鳥類地圖（第 11 週籌備） | 是 | [kinmen-birds](https://github.com/Dong-HuiYun/_se/tree/main/kinmen-birds) | [Google Ai Studio](https://aistudio.google.com/app/prompts?state=%7B%22ids%22:%5B%221vw0S3I0S4FCafGB1u4RWoitPibkJEhH0%22%5D,%22action%22:%22open%22,%22userId%22:%22104108532823114063447%22,%22resourceKeys%22:%7B%7D%7D&usp=sharing)
1 | curl | 是 | [習題1](https://github.com/Dong-HuiYun/_se/tree/main/%E7%BF%92%E9%A1%8C1) | [使用 Claude](https://claude.ai/share/2ab99421-da4a-4f1b-b946-40a2a2e1bf19)
2 | 校務系統 | 是 | [習題2](https://github.com/Dong-HuiYun/_se/tree/main/%E7%BF%92%E9%A1%8C2) | [使用 Claude](https://claude.ai/share/1e92bb33-1b99-4636-adad-7b94d04dd09d)
3 | PDF 工具 | 是 | [習題3](https://github.com/Dong-HuiYun/_se/tree/main/%E7%BF%92%E9%A1%8C3) | [使用 Claude](https://claude.ai/share/85f93029-7eab-45f3-b609-85326b24ffa4)
4 | 認識 Git | 是 | [習題4](https://github.com/Dong-HuiYun/_se/tree/main/%E7%BF%92%E9%A1%8C4) | 否
6 | Docker | 是 | [Week6](https://github.com/Dong-HuiYun/_se/tree/main/Week6) | Docker 的使用是自己寫的，程式碼 [使用 Claude](https://claude.ai/share/b1ac6e10-e84d-4611-b9d8-d54244716ad5)
7 | 測試網站 | 是 | [Week7](https://github.com/Dong-HuiYun/_se/tree/main/Week7) | [使用 Claude](https://claude.ai/share/d44d4889-6dd4-4d74-b9b1-803e9bf1e9f7)測試習題2的校務系統，並[使用 Claude](https://claude.ai/share/9d7076fa-04ea-4035-9d4e-6a4bcdb59fcb)測試以前寫的旅游網頁
8 | 有價值的專案 | 請假但有準時繳交（下圖是請假證明） | [Week8](https://github.com/Dong-HuiYun/_se/tree/main/Week8) | [使用 Google AI Studio](https://aistudio.google.com/app/prompts?state=%7B%22ids%22:%5B%221ix9DZleeecdbmqaORPVQxw27tx3J9KEA%22%5D,%22action%22:%22open%22,%22userId%22:%22104108532823114063447%22,%22resourceKeys%22:%7B%7D%7D&usp=sharing)
9 | Cloudflare | 是 | [Week9](https://github.com/Dong-HuiYun/_se/tree/main/Week9) | [使用 Claude](https://claude.ai/share/787dc2a7-188f-4496-9b20-54aed3a5341e)
10 | 發佈公開套件庫 | 是 | [Week10](https://github.com/Dong-HuiYun/_se/tree/main/Week10) | [使用 Google AI Studio](https://aistudio.google.com/app/prompts?state=%7B%22ids%22%3A%5B%221qLSm9WCG_3ePOfYn5xzAPSvCw7DnT49A%22%5D%2C%22action%22%3A%22open%22%2C%22userId%22%3A%22104108532823114063447%22%2C%22resourceKeys%22%3A%7B%7D%7D&usp=drive_link)
11 | 期末作品整理與 README | 是 | [kinmen-birds](https://github.com/Dong-HuiYun/_se/tree/main/kinmen-birds) | 否
12 | 從 LLM API 到 Agent | 是 | [Week12](https://github.com/Dong-HuiYun/_se/tree/main/Week12) | 使用 [Claude](https://claude.ai/share/c8086ef3-ec8e-4692-aa79-6e8607da2ba0) 與 [Gemini](https://share.gemini.google/sqZq6vBQgy0O)
13 | Lean 4 數學證明與 minilib | 是 | [Week13](https://github.com/Dong-HuiYun/_se/tree/main/Week13) | [使用 Google AI Studio](https://aistudio.google.com/app/prompts?state=%7B%22ids%22:%5B%2216tB603gikdmFGVK2BL8M6o12AKj0WpPP%22%5D,%22action%22:%22open%22,%22userId%22:%22104108532823114063447%22,%22resourceKeys%22:%7B%7D%7D&usp=sharing)

### 請假證明

第八週：已經提前請假，但班導尚未核准，後續會附上核准圖

![第八週事假](images/事假請假證明.png)

---

## 三、各作業說明

### 期末專案：金門鳥類生態互動地圖（Kinmen Birds）

- **目標**：整合本學期所學前後端、AI 與雲端部署技術，設計並實作「金門鳥類生態互動地圖」。收錄 34 種金門代表鳥類與賞鳥熱點，提供 3D 互動地圖瀏覽、AI 拍鳥物種辨識（YOLOv8m / Workers AI）、AR 合照明信片、中央氣象署即時氣象資料與鳥友彈幕社群等功能，並支援 PWA 離線使用與管理者後台管理。

- **網站網址**：[一般使用者網站](https://kinmen-birds.pages.dev/)、[功能說明書](https://kinmen-birds.pages.dev/guide)、[管理者後台](https://kinmen-birds.pages.dev/#admin)

- **程式碼/檔案路徑**：[kinmen-birds](https://github.com/Dong-HuiYun/_se/tree/main/kinmen-birds)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/kinmen-birds/README.md)

### 習題1 ：請做一個類似 curl 的專案程式 (可用 AI, opencode + big pickle)

- **目標**：做一個 curl 程式，提供與 curl 相近的常用介面（method、header、body、輸出、重新導向、認證、代理、壓縮、計時），用 Python 標準函式庫就能執行，不依賴第三方套件。專案也能作為 HTTP 的測試工具。

- **程式碼/檔案路徑**：[習題1](https://github.com/Dong-HuiYun/_se/tree/main/%E7%BF%92%E9%A1%8C1)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/%E7%BF%92%E9%A1%8C1/README.md)

### 習題 2 : 請做一個類似金門大學校務系統的專案程式 (可用 AI, opencode + big pickle)

- **目標**：實作一個類似金門大學校務系統的網頁，具備校務系統應具備的功能，如：選課、停修、請假、成績查詢之類的相關事宜。並需要確保該系統具備一定的安全性，如：初次登陸建議重設密碼、管理者無法看到學生的密碼，確保個資不被泄露。

- **程式碼/檔案路徑**：[習題2](https://github.com/Dong-HuiYun/_se/tree/main/%E7%BF%92%E9%A1%8C2)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/%E7%BF%92%E9%A1%8C2/README.md)

### 習題 3 : 請想出一個有價值的專案程式，並實作出來 (可用 AI, opencode + big pickle, muse spark 1.3)

- **目標**：實作一個有商業價值或是使用價值的專案程式。因為在填寫資料、寫論文的時候，常常需要對 pdf 進行修改，需要在瀏覽器搜尋如：pdf 合併、pdf 刪除頁數等，資料上傳到雲端缺乏安全性，因此我實作了一個 pdf 操作工具，包含多種可用功能，並可在後續進行擴充。

- **程式碼/檔案路徑**：[習題3](https://github.com/Dong-HuiYun/_se/tree/main/%E7%BF%92%E9%A1%8C3)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/%E7%BF%92%E9%A1%8C3/README.md)

### 第四週： git flow , github flow 的用法

- **目標**：熟悉 Github 的分支、合併、fork、pull request 流程及做法。

- **程式碼/檔案路徑**：[第四週](https://github.com/Dong-HuiYun/_se/tree/main/%E7%BF%92%E9%A1%8C4)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/%E7%BF%92%E9%A1%8C4/README.md)

### 第六週： Docker 使用

- **目標**：學會使用 Docker，包含：理解 Docker 的基本操作、使用 Linux 系統下載 Docker 鏡像檔、腳本達到容器自動化部署、認識 Docker Desktop、實作簡單專案。最後實作微服務的 Docker 系統，包含 Dockerfile 和 docker-compose.yml，最後由 Web 介面進行展示。

- **程式碼/檔案路徑**：[第六週](https://github.com/Dong-HuiYun/_se/tree/main/Week6)

- **成果説明**：[Docker 用法](https://github.com/Dong-HuiYun/_se/blob/main/Week6/Docker%E4%BD%BF%E7%94%A8/README.md)、[微服務 Docker 成果説明](https://github.com/Dong-HuiYun/_se/blob/main/Week6/README.md)

### 第七週： 寫一個網站應用，要做三種測試

- **目標**：對第二週寫的金門大學校務系統，以及以前寫的旅游網頁進行三種測試：單元測試（Server）、系統測試（Web api）、e2e測試 (無頭瀏覽器，playwright)。

- **程式碼/檔案路徑**：[第七週 - 校務系統](https://github.com/Dong-HuiYun/_se/tree/main/Week7/%E6%A0%A1%E5%8B%99%E7%B3%BB%E7%B5%B1)、[第七週 - 臺北旅館預訂網頁](https://github.com/Dong-HuiYun/_se/tree/main/Week7/%E8%87%BA%E5%8C%97%E6%97%85%E9%A4%A8%E9%A0%90%E8%A8%82%E7%B6%B2%E9%A0%81)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/Week7/README.md)、[校務系統網頁説明](https://github.com/Dong-HuiYun/_se/blob/main/Week7/%E6%A0%A1%E5%8B%99%E7%B3%BB%E7%B5%B1/README.md)、[臺北旅館預訂網頁説明](https://github.com/Dong-HuiYun/_se/blob/main/Week7/%E8%87%BA%E5%8C%97%E6%97%85%E9%A4%A8%E9%A0%90%E8%A8%82%E7%B6%B2%E9%A0%81/README.md)

### 第八週：回到習題 3，請想出一個有價值的專案程式，並實作出來

- **目標**：習題 3 已實作一款 pdf 工具，因此本次希望再實作一個商業數據查詢代理的專案。專案為自然語言數據問答代理，讓非技術背景的主管只需用通俗中文或英文提問，系統即可自動完成端到端分析，節省請專業資料分析師所花費的成本。資安方面，支援本地部署模型，避免資料外洩。

- **程式碼/檔案路徑**：[第八週](https://github.com/Dong-HuiYun/_se/tree/main/Week8)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/Week8/README.md)

### 第九週： 請寫一個網站應用架到 cloudflare 上

- **目標**：學會如何在 Cloudflare 連接 Github 並將網站架設到自己的 Domain Name 上。

- **網站網址**：[第九週](https://se.donghuiyun446.workers.dev/)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/Week9/README.md)

### 第10週：請寫一個套件發在公開的套件庫上面

- **目標**：實作旅館訂房日期與價格計算工具（`hotel-utils`），分別完成 npm 帳號 2FA 驗證與 `package.json` 設定、以及 PyPI API Token 與 `pyproject.toml` 打包流程，成功發佈至 npm 與 PyPI 公開套件庫並於其他專案驗證安裝與引用。

- **套件網址**：[npm (@donghuiyun/hotel-utils)](https://www.npmjs.com/package/@donghuiyun/hotel-utils/v/1.0.0)、[PyPI (donghuiyun-hotel-utils)](https://pypi.org/project/donghuiyun-hotel-utils/)

- **程式碼/檔案路徑**：[第十週](https://github.com/Dong-HuiYun/_se/tree/main/Week10)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/Week10/README.md)

### 第11週：請整理你期末要繳交的作品，先寫好 README.md 交上來（建議14,15週，選一次上台報告，分數會比較高）

- **目標**：完成期末專題「金門鳥類生態互動地圖（Kinmen Birds）」的整體規劃與系統文件整理，撰寫完整的 `README.md` 與功能說明書（`/guide`），明確記錄架構設計、AI 識別流程、資料庫與各角色功能，為後續上台報告做準備。

- **程式碼/檔案路徑**：[kinmen-birds](https://github.com/Dong-HuiYun/_se/tree/main/kinmen-birds)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/kinmen-birds/README.md)

### 第12週：請透過 AI 教會自己從 LLM API 到 Agent 是怎麼建構出來的

- **目標**：透過 AI 對話與親手實作（使用 Google Gemini API），從零建立一套 13 章完整技術筆記與約 150 行的最小 Agent 程式，深入理解無狀態 API、多輪 Context 管理、結構化輸出、Tool Use（Function Calling）、Agent Loop 護欄、記憶與 Context Engineering、防注入與沙盒安全、MCP 協定、多 Agent 分工與評估可觀測性。

- **程式碼/檔案路徑**：[第十二週](https://github.com/Dong-HuiYun/_se/tree/main/Week12)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/Week12/README.md)

### 第13週習題-請用 AI 和 minilib ，學習 lean 數學證明

- **目標**：理解 Lean 4 形式化證明助手與依賴類型論的 Curry–Howard 同構（「證明命題」即「構造符合型別的程式」），掌握策略模式（Tactic Mode）與可信核心（Kernel）檢查機制；在 WSL 環境安裝 `elan` / `lake` 與 VS Code Lean 4 擴充套件，實際編譯驗證 [`ccc-lean/lean-minilib`](https://github.com/ccc-lean/lean-minilib) 並執行公理稽核確認零 `sorry` 作弊。

- **程式碼/檔案路徑**：[第十三週](https://github.com/Dong-HuiYun/_se/tree/main/Week13)

- **成果説明**：[成果説明](https://github.com/Dong-HuiYun/_se/blob/main/Week13/README.md)