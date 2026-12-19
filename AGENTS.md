# jp-flashcard Agent 全域守則

1. **禁止掃描大型素材目錄**：除非任務明確涉及景點圖片或導覽手冊轉檔／同步，否則不要讀取或列舉 `raw_travel_images/`、`dist_travel_images/`、`raw_travel_guides/`、`dist_travel_guides/`。
2. **憑證與 Git 紅線**：嚴禁讀取、印出或硬編碼 `.env.r2` 中的 R2 金鑰、Cloudflare Worker `API_TOKEN`（`mt_...`）或個人 GAS 部署網址；不要修改 `.gitignore` 使 `raw_*`、`dist_*` 或 `.env*` 被納入版控。
3. **維持零建置純靜態架構**：本專案為直接部署於 GitHub Pages 的純靜態網頁（Vanilla JS + Tailwind CDN），未經使用者明確同意，禁止引入 npm、bundler 或前端框架。
4. **修改腳本必更新版本參數**：修改 `js/` 或 `data/` 內的 `.js` 檔案後，務必同步遞增 `index.html` 底部對應 `<script src="...?v=XX">` 的版本號，避免瀏覽器快取舊版。
5. **相對路徑與安全輸出**：文件與程式碼引用一律使用相對於專案根目錄的路徑；動態組裝 HTML 時，所有使用者或外部資料都必須經過 `escapeHtml()` 跳脫。
6. **Git 提交訊息規範**：每次建議或提醒使用者提交變更至 Git 時，必須一併提供可直接填入 GitHub Desktop 的簡短 **Summary** 與重點條列／說明的 **Description**。
7. **按領域載入技能**：
   - 修改前端邏輯、狀態、`js/cache.js`、Cloudflare Workers/D1 API（`worker/worker.js`）、GAS 同步或學習引擎：套用 [app-architecture](.agents/skills/app-architecture/SKILL.md)
   - 修改介面、和風色票、卡片樣式或行動端版面：套用 [ui-theme](.agents/skills/ui-theme/SKILL.md)
   - 處理景點照片、導覽手冊 `.txt` 或 Cloudflare R2 素材管線：套用 [r2-asset-pipeline](.agents/skills/r2-asset-pipeline/SKILL.md)
