---
name: ui-theme
description: jp-flashcard 的和風視覺系統、動態卡色、Tailwind CDN 寫法與雙端版面規範。設計或修改 index.html 結構、CSS 變數、data/palettes.js 或動態產生的 UI 元件時使用。
---

# jp-flashcard UI 與和風主題規範

## 色彩系統：全站固定色 vs 卡片動態色

嚴禁在元件中隨意硬編碼新的藍／綠色票，一律使用 `index.html` `:root` 定義的語意變數：

1. **全站固定和風水色系**（導覽列、首頁、篩選器、地圖、通用彈窗）：
   - `--usumizuiro`（薄水色 `#bce2e8`）：邊框與淺按鈕底色（`.btn-usumizu`）
   - `--mizuiro`（水色 `#94cad6`）：彈窗外框、空狀態虛線框（`.btn-mizu`）
   - `--sorairo`（空色 `#89c3eb`）：次要強調與標籤（`.btn-sora`）
   - `--misorairo` / `--misora-dark`（御空色 `#6894c8` / `#527db0`）：主操作按鈕與選中態（`.btn-misora`）
   - `--bg-tint`（`#f3f9fb`）：頁面底色與內容區塊底色
   - `--ink-deep`（`#2b4159`）：主要文字色
2. **出題／答案卡片專屬動態色系**（由 `data/palettes.js` 動態寫入 `:root`）：
   - 出題面：`--front-light`、`--front-pale`、`--front-mid`、`--front-accent`、`--front-ink`（預設 `blu_mizu`）
   - 答案面：`--back-light`、`--back-pale`、`--back-mid`、`--back-accent`、`--back-ink`（預設 `grn_wakaba`）
   - 切換正反面時務必呼叫 `syncFlashcardContainerBorder()` 同步卡片外框色。

## 字型與日文排版

- 全站預設字型為 `'Noto Sans TC', 'Noto Sans JP', sans-serif`。
- 凡呈現日文題目、例句、單字或日文導覽內文的元素，一律加上 `.japanese-text` class，確保漢字與假名以 `Noto Sans JP` 渲染。

## Tailwind CDN 使用限制

- 本專案透過 `<script src="https://cdn.tailwindcss.com"></script>` 即時編譯 class，**不要動態拼接殘缺的 Tailwind 類別名稱**（例如 `bg-${color}-500`），動態顏色一律改用 inline `style="background-color: var(...)"` 或完整靜態 class 字串。
- 頁尾與全頁已設定 `overscroll-behavior-y: none`、`overflow-x: clip` 與 `interactive-widget=resizes-content`，新增彈窗或卡片時需保持行動端無橫向捲軸。

## 不可省略的常駐卡片元素（單句模式）

- 單詞與文法（單句模式）的**出題卡提示區**、**答案卡展示區**與**「預覽卡片」彈窗**，首行一律固定顯示 `Row ID: <列數>`。
- 即使該主題未勾選任何提示或展示欄位，單句出題卡左上角的文件圖示（`📄`）仍**必須常駐顯示**，不可因提示欄為空而隱藏。
- 上述 `Row ID` 與 `📄` 常駐規則僅限單句模式，**不套用於文本模式**。

## 行動端與桌面端雙端約定

- **行動端（375px–430px）**：
  - 互動按鈕觸控區至少 `w-9 h-9`～`w-10 h-10`（36–40px 以上），不可依賴 `hover` 才顯示關鍵資訊或按鈕。
  - 彈窗內容區需加上 `max-h-[72vh] overflow-y-auto` 等捲動限制，避免小螢幕被裁切。
- **介面克制**：卡片標題與工具列維持精簡，避免堆砌長段解釋文字；補充說明放在 `title` / 提示圖示或摺疊區。
- **雙端驗收**：任何視覺或排版變更完成後，必須在本機預覽伺服器下同時檢查桌面端與行動端（如 `375×812`）實際渲染與互動。
