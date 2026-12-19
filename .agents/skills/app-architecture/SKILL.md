---
name: app-architecture
description: jp-flashcard 前端架構、全域狀態、GAS API 與學習引擎規範。修改 index.html、js/app.js、js/study-engine.js、js/travel-guide.js 或 data/japan-travel.js 的邏輯與資料流時使用。
---

# jp-flashcard 前端架構規範

本專案無模組打包器，所有腳本共用瀏覽器全域作用域，必須嚴守載入順序與職責邊界。

## 腳本載入順序與模組邊界

`index.html` 底部的載入順序不可隨意調換（後者依賴前者的全域變數與工具函式）：

1. `data/palettes.js`：21 組和風色票資料、正反卡動態主題套用與調色盤彈窗。
2. `data/japan-travel.js`：姆明家族 12 角色 SVG、`JAPAN_ROUTE`（50 站路線定義）、地圖節點與打卡相簿邏輯。
3. `js/study-engine.js`：題庫載入、克漏字解析（`[答案]`）、C 欄階層逗號標籤篩選、學習狀態分流與出題練習引擎。
4. `js/travel-guide.js`：當地導覽手冊（R2 直連 → GAS 備援）、`@article...@end` 解析與語系切換（中／日／雙語）。
5. `js/app.js`：全域狀態宣告（`GAS_URL`、`appState`、`currentStudy`）、`DOMContentLoaded` 初始化、`callGasGet` / `callGasPost`、頂層視圖切換與主題管理。

## 全域狀態與單一真相來源

- **核心狀態歸屬**：
  - `appState`（`configs`、`progress`、`revisions`、`travel`）：來自 GAS `getInitData` 的權威遠端狀態。
  - `currentStudy`：當前練習回合的暫態（`topic`、`allValidCards`、`queue`、`currentIndex`、`assistMode` 等）。
  - `localStorage` 僅存本機偏好與連線網址：`jp_flashcard_gas_url`、`jp_flashcard_front_theme_id`、`jp_flashcard_back_theme_id`。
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

## GAS API、後端契約與錯誤處理

- **系統工作表固定 Schema（`Code.gs`）**：
  - `_App_Config`：`Topic_ID, Topic_Name, Sheet_Name, Question_Col, Hint_Cols_JSON, Answer_Cols_JSON, Created_At`。`saveConfig` / `updateConfig` 只讀寫固定欄位，前端多傳的新欄位會被靜默略過；讀取時所有 `_JSON` 結尾欄位會自動 `JSON.parse`。
  - `_App_Progress`：`Card_ID, Practice_Count, Correct_Count, Wrong_Count, Bulb_Count, Last_Practiced`（`recordBulb` 只加 `Bulb_Count`，不動練習／對錯次數）。
  - `_App_Travel`：整包 `appState.travel` 以 JSON 存在單一儲存格 `A2`（`saveTravel` 整包覆寫）。新增輕量前端設定（如 `topicQuestionHints`、`topicFilters`、`topicProgress`）優先放這裡，但須留意 Google Sheets **單格 50,000 字元上限**；若超過輕量偏好或需後端篩選，應先確認是否同步改 `Code.gs`。
  - `_App_Revisions`：`Rev_ID, Card_ID, Sheet_Name, Row_Index, Col_B_Data, Flagged_At`（依 `Sheet_Name + Row_Index` 去重更新）。
- **常用 `action` 契約**：
  - `GET`：`getInitData`、`getSheets`、`getCards`（缺 ID 時會自動於 A 欄補寫 `CARD_XXXXXXXX`）、`getTextSubfolders`、`getArticleLibrary`、`syncArticles`、`getTextCards`（虛擬卡 ID 為 `<ArticleID>:J<000>`）、`getTravelGuide`（R2 失敗備援；支援 `force=true` 繞過 6 小時 `CacheService`）。
  - `POST`：`saveConfig`、`updateConfig`、`deleteConfigs`、`updateProgress`、`recordBulb`、`clearProgress`、`saveTravel`、`addRevision`、`deleteRevisions`。
- **文本 `.txt` 後端嚴格驗證**：`@article: <ID>`（僅限 `[A-Za-z0-9_-]+` 且同資料夾不可重複）至 `@end`；`j<N>_` 與 `c<N>_` 必成對；單句最多一組非空 `[...]`；知識點 `p<N>.<M>_<標題>`（支援 `&` 串聯）必須對應存在的 `j<N>`。任何錯誤會中止載入該篇並回傳 `errors`。
- **請求規範**：
  - 統一使用 `callGasGet(params)` 與 `callGasPost(payload)`；`callGasPost` 必須維持 `headers: { 'Content-Type': 'text/plain;charset=utf-8' }` 以避開 GAS 不支援的 CORS preflight。
  - 請求期間以 `setLoading(true)` / `finally { setLoading(false); }` 成對管理進度條。
- 嚴禁在 repo 內硬編碼個人 GAS 部署網址或 Google Drive 資料夾 ID。

## 變更檢查清單

1. 修改 `js/` 或 `data/` 後，同步遞增 `index.html` 中對應 `<script src="...?v=XX">` 的版本號。
2. 確認所有動態插入 `innerHTML` 的外部文字皆已使用 `escapeHtml()`。
3. 以本機 HTTP 伺服器開啟頁面驗證，確認 Console 無未定義函式或腳本順序錯誤。
