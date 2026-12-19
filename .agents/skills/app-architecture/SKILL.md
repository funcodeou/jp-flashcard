---
name: app-architecture
description: jp-flashcard 前端架構、全域狀態、IndexedDB 快取、Cloudflare Workers/D1 API（worker/worker.js）、GAS 同步與學習引擎規範。修改 index.html、js/cache.js、js/app.js、js/study-engine.js、js/travel-guide.js、data/japan-travel.js 或 worker/worker.js 的邏輯與資料流時使用。
---

# jp-flashcard 前端架構規範

本專案無模組打包器，所有腳本共用瀏覽器全域作用域，必須嚴守載入順序與職責邊界。

## 腳本載入順序與模組邊界

`index.html` 底部的載入順序不可隨意調換（後者依賴前者的全域變數與工具函式）：

1. `data/palettes.js`：21 組和風色票資料、正反卡動態主題套用與調色盤彈窗。
2. `data/japan-travel.js`：姆明家族 12 角色 SVG、`JAPAN_ROUTE`（50 站路線定義）、地圖節點、打卡相簿輪播與全螢幕大圖縮放燈箱。
3. `js/study-engine.js`：題庫載入、克漏字解析（`[答案]`）、C 欄階層逗號標籤篩選、學習狀態分流與出題練習引擎。
4. `js/travel-guide.js`：當地導覽手冊（R2 直連＋記憶體快取 → GAS 備援）、`@article...@end` 解析與語系循環切換（中／日／雙語）。
5. `js/cache.js`：輕量 IndexedDB 本機快取層（`jp_flashcard_cache_v1`，提供 `localCacheGet` / `localCacheSet` / `localCacheClear` 供 SWR 瞬開使用）。
6. `js/app.js`：全域狀態宣告（`CF_API_URL`、`CF_API_TOKEN`、`GAS_URL`、`appState`、`currentStudy`）、`#cf_token=` 跨裝置綁定解析、`DOMContentLoaded` 初始化、`callGasGet` / `callGasPost` 雙引擎路由與 SWR 快取、頂層視圖切換與主題管理。

## 全域狀態與單一真相來源

- **核心狀態歸屬**：
  - `appState`（`configs`、`progress`、`revisions`、`travel`）：來自遠端 `getInitData`（優先 Cloudflare D1，未啟用時退回 GAS）的權威狀態；啟動時先從 IndexedDB（`jp_flashcard_cache_v1`）瞬開上次快取，再於背景靜默同步更新。
  - `currentStudy`：當前練習回合的暫態（`topic`、`allValidCards`、`queue`、`currentIndex`、`assistMode` 等）。
  - `localStorage` 僅存本機偏好與連線設定：`jp_flashcard_cf_api_url`（預設 `https://api.momistabi.com`）、`jp_flashcard_cf_token`、`jp_flashcard_gas_url`、`jp_flashcard_front_theme_id`、`jp_flashcard_back_theme_id`。
  - **跨裝置綁定**：開啟網址若帶有 `#cf_token=...`（可含 `cf_api`、`gas`），`absorbHashSyncConfig()` 會寫入 `localStorage` 並立即以 `history.replaceState` 清除 hash，避免金鑰殘留於網址列。
- **衍生值即時計算，不另存副本**：例如卡片狀態旗標統一由 `getCardStatusFlags(cardId)` 從 `appState.progress` 即時推導（`isUntouched` / `isBulbOnly` / `isSelfDone`），篩選後清單由 `getUnitFilteredCardList()` 與 `getFilteredCardList()` 即時計算，不額外維護平行陣列。
- **競態防護**：非同步切換遠端內容時（例如快速切換不同站點的導覽手冊），比照 `travel-guide.js` 的 `travelGuideRequestSeq` 模式，在寫回 DOM 前檢查請求序號是否仍為最新。

## 視圖與題庫類型約定

- **四個頂層視圖**：`view-home`、`view-filter`、`view-study`、`view-travel`，統一透過 `switchView(viewName)` 切換；彈窗統一用 `openModal(id)` / `closeModal(id)`。
- **兩種題庫模式與不可混用邊界**：
  - **單句題庫（Google Sheets）**：
    - 主出題欄必須含 `[答案]` 克漏字標記；分類篩選以工作表 C 欄（`__COL_C__`）的逗號分隔階層標籤為準（同欄聯集、跨欄交集）。
    - 「出題欄位1（提示）」僅用於單句模式，**不要求**含有 `[ ]` 標記。
    - 答案比對 `evaluateAnswer()` 只認 `#cloze-input` 的精確字元值，與遮罩顯示狀態無關。
    - 單句卡片的 `Row ID` 與 `📄` 常駐顯示規則見 [ui-theme](../ui-theme/SKILL.md)，**不套用於文本模式**。
  - **文本題庫（Google Drive `.txt`）**：
    - 以 `isTextTopicConfig(cfg)` 判定（`Sheet_Name === '__TEXT__'` 或 `Hint_Cols_JSON.sourceType === 'text'`），元資料透過 `getTextTopicMeta(cfg)` 讀取。
    - 文本模式一律隱藏「出題欄位1（提示）」，且維持既有練習行為，不套用單句的遮罩規則。

## 單詞／文法遮罩提示與計分隔離紅線

- **輔助推進（`assist`）**：單詞／文法初始只顯示所有非填空字元的底線虛線；按燈泡第 1 下累積隨機揭露 50% → 第 2 下補齊 75% → 第 3 下補齊 100% 並自動填入填空欄答案。
- **盲測挑戰（`blind`）**：單詞／文法按第 1 下顯示填空欄以外句子 **1 秒**後消失 → 第 2 下只填入填空欄答案（後續點擊維持已填入答案不變）。
- **暖身練習（`warmup`）與文本卡片**：維持原本行為。
- **計分與計時器不變原則**：
  - 調整提示／遮罩動畫或 UI 時，**禁止改動 `calculateScoreDelta()`** 與「只要按過燈泡就不計入答對／答錯／練習紀錄」的計分規則。
  - 換卡、重答、翻面或交卷時，**必須呼叫 `clearBlindRevealTimer()`** 清理盲測閃現計時器，避免殘留計時器覆寫新卡片文字。

## Cloudflare Workers / D1 主引擎、GAS 備援契約與錯誤處理

- **主執行引擎（`worker/worker.js` → `https://api.momistabi.com`）**：
  - 採「編輯介面與線上資料庫分離」架構：Google Sheets / Drive 作為內容編輯後台，透過 App 內「同步題庫」將題庫與文本發布為靜態 JSON 至 R2（`jp-data/`）；學習紀錄與旅行進度直接讀寫 Cloudflare D1（`jp-flashcard-db`）。
  - 驗證方式：除 `/health` 外，所有 `/api` 請求皆須附帶 `Authorization: Bearer <API_TOKEN>`（金鑰存於 Worker Secret，嚴禁寫入 repo）。
  - **D1 正規化資料表（5 張表）**：
    - `configs`：`topic_id, topic_name, sheet_name, question_col, question_hint_col, hint_cols_json, answer_cols_json, sort_order, updated_at`。
    - `card_progress`：`card_id, practice_count, correct_count, wrong_count, bulb_count, last_result, updated_at`（每張卡獨立一列，無 50,000 字元上限）。
    - `revisions`：`rev_id, card_id, sheet_name, row_index, col_b_data, created_at`。
    - `travel_state`：單列（`id=1`）存角色、圈數、公里數、上次進度與輕量設定 `extra_json`。
    - `travel_milestones`：`milestone_key, unlocked_at, custom_photo_url`（`saveTravel` 收到 `data:image/...` Base64 時，Worker 自動轉存 R2 `user-photos/<key>.<ext>` 並改存公開網址）。
- **常用 `action` 契約（Cloudflare Worker 與 GAS 共用同一套呼叫介面）**：
  - `GET`：`getInitData`、`getDataManifest`、`getSheets`、`getCards`、`getTextSubfolders`、`getArticleLibrary`、`getTextCards`、`getTravelGuide`（僅 GAS 備援用）。
  - `POST`：`saveConfig`、`updateConfig`、`deleteConfigs`、`updateProgress`、`recordBulb`、`clearProgress`、`saveTravel`、`addRevision`、`deleteRevisions`，以及 Cloudflare 專屬的 `importInitData`（從 GAS 一次性匯入舊紀錄至 D1）與 `publishContent`（將 Google Sheet 與文章資料夾發布至 R2 `jp-data/`）。
- **舊版 GAS（`Code.gs`）角色**：
  - 作為 Google Sheets 題庫與 Google Drive `.txt` 文章的資料來源（供「同步題庫」與「匯入舊紀錄」讀取），以及 R2 尚未發布某工作表時的自動退回備援。
  - **文本 `.txt` 嚴格驗證**：`@article: <ID>`（僅限 `[A-Za-z0-9_-]+` 且同資料夾不可重複）至 `@end`；`j<N>_` 與 `c<N>_` 必成對；單句最多一組非空 `[...]`；知識點 `p<N>.<M>_<標題>`（支援 `&` 串聯）必須對應存在的 `j<N>`。
- **請求與快取規範**：
  - 統一透過 `callGasGet(params)` 與 `callGasPost(payload)` 呼叫；當 `isCloudflareEnabled()` 為真時自動走 Cloudflare Worker，否則退回 GAS（GAS POST 維持 `Content-Type: text/plain;charset=utf-8` 避開 preflight）。
  - `getCards` / `getTextCards` / `getArticleLibrary` 採 IndexedDB SWR 瞬開（有快取立即回傳、背景靜默更新）；執行「同步題庫」後須呼叫 `localCacheClear()` 清除舊快取。
  - 請求期間以 `setLoading(true)` / `finally { setLoading(false); }` 成對管理 `#loading-bar`（文案會依引擎動態切換）。
- 嚴禁在 repo 內硬編碼個人 `API_TOKEN`、GAS 部署網址或 Google Drive 資料夾 ID。

## 變更檢查清單

1. 修改 `js/` 或 `data/` 後，同步遞增 `index.html` 中對應 `<script src="...?v=XX">` 的版本號。
2. 確認所有動態插入 `innerHTML` 的外部文字皆已使用 `escapeHtml()`。
3. 以本機 HTTP 伺服器開啟頁面驗證，確認 Console 無未定義函式或腳本順序錯誤。
