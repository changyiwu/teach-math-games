# teach-math-games（國中數學遊戲場）專案藍圖

> 本檔為跨 Agent 通用的專案藍圖（AGENTS.md 開放標準）。任何 Agent 的每個 session 都應先讀本檔＋`handoff.md`。
> Claude Code 預設只在沒有 `CLAUDE.md` 時才讀 `AGENTS.md`，故由 `CLAUDE.md` 的 `@AGENTS.md` import 本檔（`CLAUDE.md` 只有這一行）；Claude 專屬規範寫在本檔〈Claude Code 專屬〉一節。

## 專案簡介

國中數學課堂小遊戲合集，靜態網站，供智慧白板與學生手機操作。從 [teach-math-web](https://changyiwu.github.io/teach-math-web/) 的 `games/` 拆出獨立維護；教學網側欄以外部連結指向本站各遊戲。

本專案有兩個方向，規則分開：

| 方向 | 做什麼 | 玩法 | 存放與發佈 |
|---|---|---|---|
| 一、遊戲大廳 | 逐款手工設計的單元遊戲 | 一台裝置、全班觀戰 | 根目錄子資料夾＋大廳卡片，隨本站 Pages 發佈 |
| 二、教材速成小遊戲 | `minigames` 技能：依教材「一重點一遊戲」，通用題型批次產生 | 學生用自己的手機掃 QR 作答 | 只放 `output/`，需要時另開 repo 發佈，不進大廳 |

## 關鍵時程

## 目標與路線圖

- [x] 階段一：從 teach-math-web 搬出「次方大挑戰」，建立遊戲大廳首頁
- [x] 階段二：部署 GitHub Pages，教學網側欄改連到本站（側欄卡片指向大廳首頁）
- [ ] 階段三：陸續新增其他數學遊戲
- [x] 從 teach-math-exam 移入 `minigames` 技能，成為方向二「教材速成小遊戲」

## 資料夾結構

| 位置 | 用途 |
|---|---|
| `index.html` | 遊戲大廳：每款遊戲一張卡片 |
| `README.md` | 對外說明：使用情境、遊戲清單、課堂操作小抄 |
| `header-logo.svg` | 全站 favicon（與 teach-math-web 相同） |
| `power-challenge/` | 次方大挑戰（1 上 1-4）：`index.html` 遊戲本體、`learn.html` 次方教學表 |
| `exponent-rules/` | 指數律對錯快判（1 上 2-4）：`index.html` 遊戲本體、`learn.html` 指數律小抄 |
| `equation-steps/` | 移項闖關（1 上 3-2）：`index.html` 遊戲本體、`learn.html` 移項法則小抄 |
| `expression-simplify/` | 化簡對錯快判（1 下 1-1）：`index.html` 遊戲本體、`learn.html` 化簡小抄 |
| `elimination-steps/` | 消去闖關（1 下 1-2）：`index.html` 遊戲本體、`learn.html` 消去法小抄 |
| `coordinate-strike/` | 坐標點點打擊（1 下 2-1）：`index.html` 遊戲本體、`learn.html` 坐標小抄 |
| `proportion-sort/` | 正比反比快分類（1 下 3-2）：`index.html` 遊戲本體、`learn.html` 正比反比小抄 |
| `inequality-line/` | 數線畫解（1 下 4-1）：`index.html` 遊戲本體、`learn.html` 數線畫解小抄 |
| `data-center/` | 代表值快判（1 下 5-1）：`index.html` 遊戲本體、`learn.html` 代表值小抄 |
| `three-views/` | 三視圖積木（1 下 6-1）：`index.html` 遊戲本體、`learn.html` 三視圖小抄 |
| `area-puzzle/` | 面積拼圖（2 上 1-1）：`index.html` 遊戲本體、`learn.html` 乘法公式小抄 |
| `sqrt-zoom/` | 根號放大鏡（2 上 2-1）：`index.html` 遊戲本體、`learn.html` 根號小抄 |
| `cross-factor/` | 十字交乘填格（2 上 3-2）：`index.html` 遊戲本體、`learn.html` 十字交乘小抄 |
| `error-hunt/` | 解法抓錯行（2 上第 4 章 4-1～4-3）：`index.html` 遊戲本體、`learn.html` 解一元二次方程式小抄 |
| `cumulative-read/` | 讀圖贏過幾人（2 上 5-1）：`index.html` 遊戲本體、`learn.html` 讀圖小抄 |
| `sequence-fill/` | 數列補空格（2 下第 1 章 1-1～1-3）：`index.html` 遊戲本體、`learn.html` 數列小抄 |
| `function-check/` | 是不是函數快判（2 下 2-1）：`index.html` 遊戲本體、`learn.html` 函數小抄 |
| `polygon-turn/` | 轉彎一圈（2 下 3-1）：`index.html` 遊戲本體、`learn.html` 內外角小抄 |
| `triangle-congruence/` | 三角形能疊合嗎？（2 下 3-3）：`index.html` 遊戲本體、`learn.html` 三角形全等小抄 |
| `triangle-fit/` | 三角形合得起來嗎？（2 下 3-5）：`index.html` 遊戲本體、`learn.html` 邊角小抄 |
| `parallelogram-check/` | 這些條件夠不夠？（2 下 4-2）：`index.html` 遊戲本體、`learn.html` 平行四邊形小抄 |
| `similarity-match/` | 相似證據配對（3 上 1-3）：`index.html` 遊戲本體、`learn.html` 相似三角形小抄 |
| `circle-position/` | 會碰到圓嗎？（3 上 2-1）：`index.html` 遊戲本體、`learn.html` 圓的位置小抄 |
| `triangle-centers/` | 三心定位站（3 上 3-2）：`index.html` 遊戲本體、`learn.html` 三心小抄 |
| `quadratic-intersections/` | 會碰到 x 軸幾次？（3 下 1-1）：`index.html` 遊戲本體、`learn.html` 交點判斷小抄 |
| `boxplot-compare/` | 哪一班比較集中？（3 下 2-1）：`index.html` 遊戲本體、`learn.html` 盒狀圖小抄 |
| `solid-nets/` | 這張紙摺得起來嗎？（3 下 3-1）：`index.html` 遊戲本體、`learn.html` 展開圖小抄，設定前綴 `solid-nets-` |
| `assets/theme.css` | 全站共用背景（方格紙）、六冊主色、矮螢幕選單排版、幾何類頂列與主按鈕 |
| `assets/game-effects.*` | 共用開場動畫、答題音效與圓環倒數 |
| `assets/geometry-quiz.*` | 幾何與圖形類遊戲的共用答題介面與 SVG 工具 |
| `.agents/skills/minigames/` | 方向二技能：`SKILL.md`、`references/`（題型模板、內嵌離線 QR 產生器、gh 發佈流程） |
| `output/` | 產出物（不進 git）；方向二每次產出放 `output/小遊戲-{單元}-{版本}/` |

## 專案專屬規則

- **技能路由**：使用者要「把教材做成小遊戲」「教材轉互動測驗」「做可分享的 QR 測驗網頁」時，先讀 `.agents/skills/minigames/SKILL.md` 再照做（Claude Code 不會自動載入 `.agents/skills/`；其他 Agent 沒自動觸發時也照此）。技能只放本專案，不裝到全域。
- **兩個方向不混用**：以下大廳規則（子資料夾、卡片、課本範圍、`localStorage` 前綴、一台裝置）只約束方向一；方向二照 `minigames/SKILL.md`（完全離線、不用任何 CDN、內嵌 QR）。速成遊戲要升級成大廳遊戲時，照方向一規則重新設計，不直接搬檔。
- **一款遊戲一個子資料夾**（英文 kebab-case），入口為該資料夾的 `index.html`；新增遊戲後要在大廳 `index.html` 對應冊別的 `<section id="book-N">` 內補一張卡片（該冊原本是「敬請期待」就換成 `.grid`），並在遊戲資料夾放一張畫出玩法的縮圖 `thumb.svg`（`viewBox="0 0 320 160"`、透明底、用該冊主色）；冊別與章的篩選由卡片 `.unit` 的「第N章 章名」自動產生，不用另外登記，並視需要在 teach-math-web 的 `tools-sidebar.js` 加連結。
- 純靜態 HTML／CSS／JS，不需建置步驟；外部函式庫只用固定版本的 CDN。
- 遊戲頁的「回遊戲大廳」連結用相對路徑 `../index.html`，favicon 用 `../header-logo.svg`。
- 數學內容（題目、記號、用語）遵循 teach-math-web 的共用正本 `docs/reference/shared-math/math-rules.md` 與 `chapter-notes.md`，不在本 repo 另存副本。
- 畫面需同時適用智慧白板（大字、觸控）與手機寬度。
- **遊戲一律設計成「一台裝置、一個人操作、全班觀戰」**：課堂情境是投在大螢幕叫學生上台挑戰，不可假設每個學生都有手機或平板，也不要做需要全班同時連線、掃 QR、分組帳號的玩法（那類互動交給 `audience-poll`／`audience-wordcloud` 之類的獨立工具）。學生回家用手機自己玩是第二順位情境，版面要撐得住。
- **配色走 `assets/theme.css`**：每頁 `<html data-book="N">` 標冊別、`<body class="math-bg">` 套背景（小抄頁再加 `math-bg-quiet`），`theme.css` 放在最後一個載入的共用樣式。介面用 `--book`／`--book-2`／`--book-rgb`；圖形、答對（綠）、答錯（紅）用固定色，不跟主色。
- **音效與開場走 `assets/game-effects.*`**：操作音用 `gameEffects.tone()`、判定用 `gameEffects.answer()`、開場用 `gameEffects.opening()`，遊戲頁不另寫合成器或開場；答錯的聲音與畫面保持柔和，不做嘲笑或驚嚇效果。
- 遊戲不記成績、不需登入；設定（限時、難度、音效）用 `localStorage` 記在該台瀏覽器即可；每款遊戲的 key 用自己的前綴，不可和既有的撞名（`power-` 次方大挑戰、`exp-` 指數律、`es-` 移項闖關、`simp-` 化簡對錯快判、`elim-` 消去闖關、`coord-` 坐標點點打擊、`prop-` 正比反比快分類、`iline-` 數線畫解、`dc-` 代表值快判、`tv-` 三視圖積木、`area-` 面積拼圖、`sz-` 根號放大鏡、`cf-` 十字交乘填格、`eh-` 解法抓錯行、`cr-` 讀圖贏過幾人、`sf-` 數列補空格、`fc-` 是不是函數快判、`polygon-turn-` 轉彎一圈、`triangle-congruence-` 三角形能疊合嗎？、`tri-fit-` 三角形合得起來嗎？、`para-check-` 這些條件夠不夠？、`similarity-match-` 相似證據配對、`circle-position-` 會碰到圓嗎？、`triangle-centers-` 三心定位站、`quadratic-intersections-` 會碰到 x 軸幾次？、`boxplot-compare-` 哪一班比較集中？）。
- 新增遊戲時同步更新 `README.md` 的〈遊戲清單〉。
- 每款遊戲都要標「課本範圍」，格式統一為「第N冊・第N章 章名・第N節 節名」（章節名以 teach-math-web 的 `docs/reference/book-N.md` 為準），寫在三處：大廳卡片的 `.unit` 區塊、遊戲開始畫面標題下一行、README〈遊戲清單〉的「課本範圍」欄。

## 同步層級（本專案初始化至第 3 層級）

| 層級 | 平台 | 位置 | 讀取時機 |
|------|------|------|---------|
| L1 | 本地（GDrive） | `AGENTS.md`＋`handoff.md`（不進 git，只走雲端硬碟）＋`CLAUDE.md`（橋接） | 每個 session |
| L2 | GitHub | [changyiwu/teach-math-games](https://github.com/changyiwu/teach-math-games)（公開）；Pages：<https://changyiwu.github.io/teach-math-games/>（main 根目錄） | 指定時 |
| L3 | Obsidian | `teach-math-games/專案工作流程.md` | 有需要時 |

## 三個檔案的職責（依「時效性」分家，不是依「詳細程度」）

| 檔案 | 時效 | 寫入方式 | 放什麼 |
|------|------|---------|--------|
| `handoff.md` | **只對下一個 session 有效**，過期即丟 | 每次收工**整份重寫** | 做到哪、下一步、**這次**的暫時 workaround |
| `AGENTS.md`（本檔） | **長期有效**，每個 session 都適用 | 只有規則本身變了才改 | 目標、路線圖、常設規則、結構 |
| Obsidian（L3）／`git log` | **歷史**：發生過什麼、為什麼 | 只增不刪 | 決策紀錄、踩坑完整版、逐次進度 |

驗收標準：**`handoff.md` 整份刪掉，不應損失任何長期資訊**——會的話代表該升級進本檔卻沒升級。

**本檔不要出現的東西**（會無限膨脹，且開工每次都要重讀）：
- ❌ `## 最近進度`／逐次工作紀錄 → 有 L3 寫 Obsidian「🗓️ 最近更動紀錄」；沒有就靠 `git log`（所以 commit 訊息要寫「做什麼＋為什麼」）
- ❌ 決策記錄、取捨理由、踩坑經過的完整版 → Obsidian「決策紀錄」「🕳️ 踩坑筆記」
- ✅ 只留「結論式的規則」：踩過的坑收斂成一條**祈使句**寫進〈工作約定〉或〈專案專屬規則〉，理由那一大段留在 Obsidian

## 工作約定

- 任何 Agent、任何電腦：**開工先讀 `handoff.md`，收工必更新 `handoff.md`**
- `handoff.md` **不進 git**（含真實電腦名與本機絕對路徑），已列入 `.gitignore`，跨電腦靠雲端硬碟同步——不要把它加回版控
- 修改共用檔案前先讀最新內容，避免覆蓋其他 Agent 的變更
- 所有回應與文件使用繁體中文；Windows 優先用 PowerShell
- 修改前先確認計畫，優先保留原有資料結構
- commit／push 必須有使用者明確授權；只 stage 本次相關檔案
- PowerShell 下多行 commit 訊息先寫進暫存檔，再 `git commit -F <檔案>`；不要用 `-F -` 搭配 here-string（會被當成路徑而失敗）
- 遊戲 HTML 裡要顯示的 `<`、`>` 一律寫成 `&lt;`、`&gt;`
- 讀康軒備課 PDF 不要用 Git Bash 內建的 `pdftotext`（缺 `Adobe-CNS1`，中文全變空白）；改用 `uv run --with pypdf` 把需要的頁拆成小 PDF，再用 Read 工具直接讀
- 不要用內建瀏覽器窗格判斷動畫流暢度（窗格在背景時每秒只更新一兩格）；把動畫定格到指定時間看畫面，順不順請使用者在真實瀏覽器確認
- **產出一律放 `output/`**：本專案產生的檔案或資料夾（成品、匯出、報表、生成圖、渲染等）預設放專案根目錄的 `output/`，不另開 `outputs/`、`exports/`、`generated/`、`out/` 之類的資料夾，方便找；`output/` 不進 git。部署工具指定的建置目錄（`dist/`、`build/`）不在此限
