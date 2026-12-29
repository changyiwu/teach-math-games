# teach-math-games（國中數學遊戲場）

> 跨 Agent 的專案藍圖（AGENTS.md 開放標準），每個 session 都會讀。Claude Code 由 `CLAUDE.md` 的 `@AGENTS.md` 載入本檔。

## 專案簡介

國中數學課堂小遊戲合集，純靜態網站，供智慧白板與學生手機操作，部署在 GitHub Pages（<https://changyiwu.github.io/teach-math-games/>，`main` 根目錄）。原本是教學網 [teach-math-web](https://teach-math-web.changyiwu.workers.dev/) 的 `games/`，拆出來獨立維護；教學網以外部連結指向本站大廳。遊戲清單在 `README.md`。

本專案有兩個方向，規則分開：

| 方向 | 做什麼 | 玩法 | 存放與發佈 |
|---|---|---|---|
| 一、遊戲大廳 | 逐款手工設計的單元遊戲 | 一台裝置、全班觀戰 | 根目錄子資料夾＋大廳卡片，隨本站 Pages 發佈 |
| 二、教材速成小遊戲 | `minigames` 技能：依教材「一重點一遊戲」，通用題型批次產生 | 學生用自己的手機掃 QR 作答 | 只放 `output/小遊戲-{單元}-{版本}/`，需要時另開 repo 發佈，不進大廳 |

## 待辦

- [ ] 陸續新增遊戲：每章都至少有一款了，接下來補「節」

## 專案專屬規則

**兩個方向**

- 技能路由：使用者要「把教材做成小遊戲」「教材轉互動測驗」「做可分享的 QR 測驗網頁」時，先讀 `.agents/skills/minigames/SKILL.md` 再照做（Claude Code 不會自動載入 `.agents/skills/`；其他 Agent 沒自動觸發時也照此）。技能只放本專案，不裝到全域
- 兩個方向不混用：以下〈大廳遊戲〉的規則只約束方向一；方向二照 `minigames/SKILL.md`（完全離線、不用任何 CDN、內嵌 QR）。速成遊戲要升級成大廳遊戲時，照方向一規則重新設計，不直接搬檔

**大廳遊戲：檔案與登記**

- 一款遊戲一個子資料夾（英文 kebab-case），入口是該資料夾的 `index.html`，小抄是 `learn.html`
- 新增遊戲要做三件事：在大廳 `index.html` 對應冊別的 `<section id="book-N">` 內補一張卡片（該冊原本是「敬請期待」就換成 `.grid`）；在遊戲資料夾放一張畫出玩法的縮圖 `thumb.svg`（`viewBox="0 0 320 160"`、透明底、用該冊主色）；在 `README.md`〈遊戲清單〉補一列。冊別與章的篩選由卡片 `.unit` 的「第N章 章名」自動產生，不用另外登記
- 每款遊戲都要標「課本範圍」，格式統一為「第N冊・第N章 章名・第N節 節名」（章節名照康軒課本目錄，寫法與 README〈遊戲清單〉既有的一致），寫在三處：大廳卡片的 `.unit` 區塊、遊戲開始畫面標題下一行、README〈遊戲清單〉的「課本範圍」欄
- 純靜態 HTML／CSS／JS，不需建置步驟；外部函式庫只用固定版本的 CDN
- 遊戲頁的「回遊戲大廳」連結用相對路徑 `../index.html`，favicon 用 `../header-logo.png`（`type="image/png"`）
- 遊戲 HTML 裡要顯示的 `<`、`>` 一律寫成 `&lt;`、`&gt;`

**大廳遊戲：設計**

- 一律設計成「一台裝置、一個人操作、全班觀戰」：課堂情境是投在大螢幕叫學生上台挑戰，不可假設每個學生都有手機或平板，也不要做需要全班同時連線、掃 QR、分組帳號的玩法（那類互動交給投票、文字雲之類的獨立工具）。學生回家用手機自己玩是第二順位情境，版面要撐得住
- 畫面要同時適用智慧白板（大字、觸控）與手機寬度
- 數學內容（題目、記號、用語）照課綱與康軒課本的寫法，並與既有遊戲一致；動手前先讀 `docs/math-notation.md`（線段符號、相等與比的標法、算式寫法、用詞）。該檔是共用副本，不就地改，`python shared_check.py` 檢查有沒有被改過
- 配色走 `assets/theme.css`：每頁 `<html data-book="N">` 標冊別、`<body class="math-bg">` 套背景（小抄頁再加 `math-bg-quiet`），`theme.css` 放在最後一個載入的共用樣式。介面用 `--book`／`--book-2`／`--book-rgb`；圖形、答對（綠）、答錯（紅）用固定色，不跟主色
- 音效與開場走 `assets/game-effects.*`：操作音用 `gameEffects.tone()`、判定用 `gameEffects.answer()`、開場用 `gameEffects.opening()`，遊戲頁不另寫合成器或開場；答錯的聲音與畫面保持柔和，不做嘲笑或驚嚇效果。幾何與圖形類的共用答題介面在 `assets/geometry-quiz.*`
- 多步驟遊戲錯一步就挑戰失敗，直接進結算並說明錯在哪一步，不給重選；繞路與取消動作不算錯，全部填完才送出判定的遊戲不受此限
- 遊戲不記成績、不需登入；設定（限時、難度、音效）用 `localStorage` 記在該台瀏覽器。每款遊戲的 key 用自己的前綴，取新前綴之前先 grep 既有遊戲，不可撞名
- 全站標誌與 favicon 是 `header-logo.png`（金色 A 頭像），與教學網 `teach-math-web` 用同一張；教學網換了就跟著換。和 `teach-math-web`、`teach-math-exam`、`teach-class-score`、`teach-class-tools` 互相的連結是一起改版的，不要單方面改

**驗證與發佈**

- push 到 `main` 就會部署到 GitHub Pages，線上版馬上換掉；push 之前先確認每支 HTML 的內嵌 script 與獨立 `.js` 語法無誤、相對連結沒壞，並得到使用者同意
- 不要用內建瀏覽器窗格判斷動畫流暢度（窗格在背景時每秒只更新一兩格）；把動畫定格到指定時間看畫面，順不順請使用者在真實瀏覽器確認
- PowerShell 下多行 commit 訊息先寫進暫存檔，再 `git commit -F <檔案>`；不要用 `-F -` 搭配 here-string（會被當成路徑而失敗）
- 讀康軒備課 PDF 不要用 Git Bash 內建的 `pdftotext`（缺 `Adobe-CNS1`，中文全變空白）；改用 `uv run --with pypdf` 把需要的頁拆成小 PDF 再讀

## 工作約定

- 同步：GitHub `changyiwu/teach-math-games`（公開），Pages <https://changyiwu.github.io/teach-math-games/>（main 根目錄）；Obsidian 筆記 `teach-math-games/專案工作流程.md`。
- 開工先讀 `handoff.md`，收工整份重寫。它不進 git，只放下一個 session 要用的事。
- 本檔只放長期有效的規則。歷史、決策理由、踩坑經過寫 Obsidian 筆記，或看 `git log`。
- 回應與文件用繁體中文。產出放 `output/`，不進 git。
