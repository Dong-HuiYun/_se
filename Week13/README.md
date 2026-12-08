# Lean 4 數學證明學習指南與 `lean-minilib` 實戰手冊

理解 **Lean 4 到底在證明什麼**、**為什麼電腦通過檢查就算證明完成**，並一步步完成環境安裝，實際編譯與執行老師的專案 [`ccc-lean/lean-minilib`](https://github.com/ccc-lean/lean-minilib)。

---

## 一、Lean 到底在「證明」什麼？

許多人剛接觸 Lean 時會以為它是一個「用演算法幫你算數學」的軟體（像 MATLAB 或 SymPy），但其實剛好相反：**Lean 是一個「形式化證明助手（Proof Assistant）」兼「函數式程式語言」**。

### 1. 核心思想：柯里－霍華德同構（Curry–Howard Correspondence）

Lean 的底層建立在**依賴類型論（Dependent Type Theory）**之上。在這個世界裡，數學與寫程式是同一件事：

| 數學證明的語言 | Lean 程式語言（型別論） | 白話理解 |
| :--- | :--- | :--- |
| **命題（Proposition / Theorem）** | **型別（Type）** | 就像程式裡的「規格書」或「資料型別」 |
| **證明（Proof）** | **屬於該型別的值 / 程式（Term）** | 寫出一個符合該規格的「具體物件」 |
| **證實某命題為真** | **成功構造出該型別的值，且通過型別檢查** | 編譯器確認這個程式完全符合規格 |

> **一句話總結：**  
> 在 Lean 裡面，**「證明一個定理 $P$」＝「寫出一個型別剛好是 $P$ 的合法程式」**。

舉例來說，當你在 Lean 寫下：

```lean

theorem two_plus_two : 2 + 2 = 4 := rfl

```
這行程式的意思是：
* `two_plus_two` 是變數（定理）名稱。
* 冒號後面的 `2 + 2 = 4` 是它的**型別（命題）**。
* `:=` 後面的 `rfl` 是它的**值（證明）**，代表「兩邊依定義展開後完全相等（reflexivity）」。

如果你把題目改成 `2 + 2 = 5`，Lean 就會直接報錯（Type mismatch），因為 `rfl` 造不出「`4 = 5`」這個型別的值。

### 2. Lean 保證什麼？又「不」保證什麼？

* **Lean 保證的**：從基礎公理與定義出發，一路推導到結論的**每一步邏輯都 100% 嚴密**。人類數學論文常出現的「顯然成立（obviously）」、「同理可證」，在 Lean 裡一概不給過，所有細節都必須交代清楚。

* **Lean 不保證的**：它不會檢查「你寫的題目是否符合現實常識」。例如為了數學系統封閉性，Lean 定義實數除以零 `x / 0 = 0`（這在語法與邏輯上完全自洽）。因此，**確保「定義與命題描述（Statement）沒寫歪」是人類的責任，確保「推導過程沒漏洞」是 Lean 的責任**。

---

## 二、為何那樣就算「證明完畢」？

寫 Lean 時，我們通常不會直接手寫複雜的底層函式，而是進入 **策略模式（Tactic Mode，`by ...`）**，用像 `rw`（代換）、`simp`（化簡）、`induction`（歸納法）這樣的指令，像玩解謎遊戲一樣把目標一步步拆解掉。

### 1. 幕後機制：策略（Tactic）vs. 可信核心（Trusted Kernel）
* **策略（Tactics）** 只是輔助我們思考的「腳手架」或「程式產生器」：你每打一行 tactic，Lean 就會幫你把目前的證明目標（Goal）更新成剩下要證的部分。
* **核心型別檢查器（Kernel）** 才是最終裁判：無論你中間用了多花俏的自動化策略（甚至是 AI 幫忙寫的 1 萬行證明），Lean 最終都會把它編譯成最原始、沒有任何捷徑的「底層證明項（Proof Term）」，交給一個**體積很小、高度可信的 Kernel** 逐行做型別檢查。

### 2. 什麼情況才算「真正證明完畢」？
必須同時滿足以下 **三個條件**，這個證明在數學上才算真正成立：

1. **目標全部清空（`No goals`）**  
   在編輯器的 InfoView 視窗中，最後一行顯示 `No goals`（沒有剩餘目標）。代表所有分枝、所有歸納步驟、所有子條件都被完全處理完畢。
2. **通過編譯檢查（`lake build` 零錯誤）**  
   Kernel 已經確認每個推導步驟都符合依賴類型論的規則，沒有任何型別不合或邏輯漏洞。
3. **沒有作弊（零 `sorry` 且無異常公理）**  
   * Lean 允許你在還沒寫完時填入 `sorry` 當作佔位符，但 `sorry` 會引入一個作弊公理 `sorryAx` 並發出黃色警告。
   * 真正的完稿必須 **完全沒有 `sorry`**，且可用 `#print axioms 定理名稱`（或專案的公理稽核腳本）檢查，確認該定理只依賴標準數學公理（例如 `propext`、`Classical.choice`、`Quot.sound`）。

---

## 三、快速體驗：看懂一個 Lean 策略證明

假設我們要證明一個簡單的自然數恆等式：對任意自然數 $n$，$0 + n = n$（註：Lean 中 `Nat.add` 預設是對右邊參數遞迴，所以 `n + 0 = n` 依定義成立，但 `0 + n = n` 需要歸納法）：

```lean
theorem zero_add_demo (n : Nat) : 0 + n = n := by
  induction n with
  | zero =>
    -- 目前目標 (Goal): ⊢ 0 + 0 = 0
    rfl
  | succ k ih =>
    -- 已知歸納假設 ih : 0 + k = k
    -- 目前目標 (Goal): ⊢ 0 + (k + 1) = k + 1
    rw [Nat.add_succ, ih]
-- 這裡會顯示：No goals！
```

**常用入門策略小抄：**
* `rfl`：兩邊依定義展開完全相等就直接結案。
* `intro h`：把「若 $A$ 則 $B$」的前提 $A$ 放進已知條件區（命名為 `h`），目標變成只需證 $B$。
* `rw [h]`：用已知等式 `h` 去改寫（rewrite）目前的目標。
* `exact h`：目前的目標剛好就跟已知事實 `h` 一模一樣，直接結案。
* `apply f`：用已知定理 `f : A → B` 把目標從 `B` 倒推回只需證 `A`。
* `simp`：呼叫內建化簡器自動套用標記好的基本等式。
* `induction n` / `cases h`：對自然數做數學歸納法，或對條件做分情況討論。

---

## 四、安裝 Lean 4 開發環境

Lean 4 的工具鏈主要包含三個工具：
* **`elan`**：Lean 的版本管理器（類似 Node.js 的 `nvm` 或 Rust 的 `rustup`）。它會自動讀取專案裡的 `lean-toolchain` 檔，並自動下載該專案指定的 Lean 版本。
* **`lean`**：編譯器與語言伺服器（負責即時檢查你的證明）。
* **`lake`**：專案建置工具與套件管理器（類似 `cargo` 或 `npm`）。

### 前置準備

請先確認電腦已安裝 **`wsl`**、**`git`** 與 **`VS Code`**。

確認方法

- **wsl**：在 Windows 的系統下，按 win+R 輸入 cmd，叫出終端機，輸入指令 `wsl` -> 成功進入畫面，代表 wsl 已安裝

- **git**：`git --version`

- **VS Code**：`code --version`

    如圖所示

    ![前置環境的安裝](images/前置環境的安裝.png)


### 步驟 1：安裝 `elan`（Lean 工具鏈）

#### macOS / Linux / WSL

若是 Windows 系統，需要先進入 WSL

打開終端機執行：

```bash

# 安裝 elan（Lean 的版本管理器，相當於 rustup）
curl https://elan.lean-lang.org/elan-init.sh -sSf | sh

```

安裝過程中出現提示時，直接按 `Enter`（或選 `1`）使用預設設定。安裝完成後，重新開啟終端機，或執行：

```bash

source $HOME/.elan/env

```

#### 驗證安裝是否成功

```bash

# 檢查安裝
elan --version
lake --version

```
若都能正確印出版本號，代表 CLI 環境已準備就緒！


### 步驟 2：安裝 VS Code 擴充套件

打開 VS Code，前往 Extensions（擴充功能）搜尋並安裝官方套件：

* **`Lean 4`**（發布者：`leanprover`，ID：`leanprover.lean4`）

![安裝lean4](images/安裝lean4.png)

---

## 五、實際下載並執行老師的專案（`ccc-lean/lean-minilib`）


### 1. 下載專案

進入 VScode，在終端機執行：

```bash

git clone https://github.com/ccc-lean/lean-minilib.git
cd lean-minilib

```

### 2. 編譯並驗證所有證明（`lake build`）

進入先前安裝了 lean 的 wsl，在專案根目錄執行：

```bash

lake build

```
執行時會自動發生兩件事：

1. `elan` 會自動讀取根目錄的 `lean-toolchain`，若本機尚未安裝老師使用的 Lean 版本，會自動下載並切換過去，不需要擔心版本衝突

2. `lake build` 會編譯 `Minilib/` 下的所有數學模組與 `Examples/` 裡的範例。

> **為什麼跑完 `lake build` 沒有報錯就很重要？**  

> 在這個專案中，`Examples/` 同時擔任**迴歸測試**的角色。只要 `lake build` 成功退出（沒有任何 Error），就代表機器已經逐行檢查過 `Minilib` 中每一個定理與範例，全部在邏輯上成立！

### 3. 執行專案的公理稽核（確認沒有 `sorry` 作弊）

公理稽核腳本，可以用來檢查全部定理與定義是否只使用標準公理、沒有偷藏 `sorry`

**`sorry` 作弊**：證明寫到一半卡住，或是還沒想好某個步驟怎麼證時，只要打上 sorry，Lean 就會對你說：「好啦，我先相信你這段是真的，讓你繼續往下寫！」

在 Windows 環境下用 git clone 下載專案，Windows 版的 Git 預設會把所有文字檔的換行符號從 Linux 格式（LF）自動轉成 Windows 格式，因此需要先將 scripts/budget.sh 結尾多餘的 \r 拿掉：

```bash

sed -i 's/\r$//' scripts/budget.sh
bash scripts/budget.sh

```

在 WSL 環境，執行行數與可讀性規則檢查腳本：

```bash

bash scripts/budget.sh

```

### 4. 在 VS Code 中互動閱讀證明（學習的核心步驟）

在 WSL 環境下用 VS Code 開啟整個專案資料夾（注意：**一定要開啟根目錄 `lean-minilib`**，不要只開單一檔案或子資料夾，否則 `lake` 找不到設定檔）

回到 PowerShell 終端機，下載老師專案使用的 v4.36.0 並驗證：

```bash

& "$env:USERPROFILE\.elan\bin\elan.exe" toolchain install leanprover/lean4:v4.36.0`

`& "$env:USERPROFILE\.elan\bin\lean.exe" --version`

```
進入 VS Code 後：

1. 左側打開 `Minilib/` 資料夾，挑一個感興趣的檔案（例如 `Minilib/Complex.lean` 或 `Minilib/Prob.lean`）。

2. 右側應該會自動開啟 **Lean InfoView** 視窗（如果沒出現，按 `Ctrl + Shift + Enter` / macOS `Cmd + Shift + Enter`，或點選編輯器右上角的 `∀` 圖示）。
3. **把游標點進任意一個 `theorem ... := by` 裡，用方向鍵一行一行往下移動**：
   * 你會在右側 InfoView 看到目前的已知條件與待證目標（`⊢ ...`）隨著每一行策略即時變化。
   * 當游標停在證明的最後一行結束處時，InfoView 會顯示 **`No goals`** —— 這就是親眼見證「電腦判定證明完畢」的瞬間！

---

## 六、自己動手做一個小實驗

想親自體驗「修改證明會發生什麼事」或「檢查某個定理用了哪些公理」，可以到 `Examples/` 裡暫時找一個檔案（或新建一個測試檔案，記得不要 commit 弄髒原檔），加上：

```lean
import Minilib

-- 1. 查看某個定理的型別（它到底在陳述什麼數學命題）
-- #check Minilib.Complex...（可按 Ctrl+Space 自動補全找定理名稱）

-- 2. 檢查該定理依賴了哪些公理（確認沒有 sorryAx）
-- #print axioms <定理名稱>
```