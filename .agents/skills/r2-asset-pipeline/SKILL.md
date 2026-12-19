---
name: r2-asset-pipeline
description: jp-flashcard 環遊日本景點照片、導覽手冊 .txt 轉檔與 Cloudflare R2 增量同步流程。新增／替換景點照片、更新導覽手冊、維護 data/travel-images.json 或調整 scripts/ Python 工具時使用。
---

# 環遊日本素材與 Cloudflare R2 同步管線

景點照片與導覽手冊皆存於 Cloudflare R2（公開網域 `https://img.momistabi.com/`），不直接推入 GitHub Pages。本機原始檔與轉檔輸出目錄均已由 `.gitignore` 排除。

## 目錄與對應關係

| 素材類型 | 本機原檔目錄（不入 Git） | 本機建置輸出（不入 Git） | R2 公開路徑 | 前端讀取方式 |
| :--- | :--- | :--- | :--- | :--- |
| 景點照片 | `raw_travel_images/<stop_id>/` | `dist_travel_images/<stop_id>/` | `https://img.momistabi.com/jp-travel/<stop_id>/<file>.webp` | 讀入 Git 版控內的 `data/travel-images.json` |
| 導覽手冊 | `raw_travel_guides/*.txt` | `dist_travel_guides/<placeId>.json` | `https://img.momistabi.com/jp-guides/<placeId>.json` | `js/travel-guide.js` 直連 R2，失敗才退回 GAS |
| 題庫與文本快取 | Google Sheets / Drive | 由 Worker `publishContent` 寫入 | `jp-data/sheets/*`、`jp-data/texts/*`、`jp-data/manifest.json` | 由 `api.momistabi.com` 驗證後讀取並存 IndexedDB |
| 自訂里程碑照片 | 使用者於 App 上傳 | 由 Worker `saveTravel` 轉存 | `https://img.momistabi.com/user-photos/<milestoneKey>.<ext>` | 由 D1 `travel_milestones` 記錄公開網址直連 |

> 注意：`jp-data/` 與 `user-photos/` 由線上 Worker 自動管理，執行本機 `--delete` 同步腳本時務必維持各自的 `jp-travel` / `jp-guides` 前綴，切勿清空整個 Bucket。

站點 ID 清單（共 50 站）的唯一來源是 `data/japan-travel.js` 內的 `JAPAN_ROUTE`。

## 首次設定 R2 憑證

尚未建立 `.env.r2` 或需更換 Token 時執行互動式腳本（會自動遮罩金鑰、設定僅限本機使用者權限並驗證連線）：

```powershell
python scripts/setup_r2_config.py
```

- 嚴禁手動讀取或印出 `.env.r2` 的 `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`。

## 流程 A：更新景點照片

1. （首次或新增站點時）建立全部站點資料夾與 `站點對照表.txt`：
   ```powershell
   python scripts/build_travel_images.py --init-folders
   ```
2. 將原圖（JPG / PNG / WebP 等）放入對應的 `raw_travel_images/<stop_id>/`。
3. 批次修正 EXIF 方向、縮圖轉 `.webp` 並更新 `data/travel-images.json`（建議保留 `--hash-names` 以利長效快取）：
   ```powershell
   python scripts/build_travel_images.py --base-url "https://img.momistabi.com/jp-travel/" --hash-names
   ```
   - 若僅需重產 JSON 清單（免裝 Pillow），可加 `--manifest-only`。
4. 先預覽再增量同步至 R2（會比對本機 MD5 與遠端 ETag，僅上傳異動檔）：
   ```powershell
   python scripts/sync_r2_images.py --dry-run
   python scripts/sync_r2_images.py
   ```
   - 若要同步清理遠端已移除的舊檔，加上 `--delete`。
5. **記得提交 `data/travel-images.json`**（圖片檔本身不入 Git，但前端輪播依賴此清單）。

## 流程 B：更新當地導覽手冊

1. 將含 `@article ... @end` 區塊的 `.txt` 放入 `raw_travel_guides/`（腳本會自動略過 `使用說明.txt`）。
   - 每個區塊須包含 `@article:`、`@title_j:`、`@title_c:`、`@category: <placeId>, <order>` 及對齊的 `j<編號>_`、`c<編號>_` 句行。
2. 先預覽再執行解析與增量上傳（會自動輸出 `dist_travel_guides/<placeId>.json` 並同步至 R2 `jp-guides/`）：
   ```powershell
   python scripts/sync_r2_guides.py --dry-run
   python scripts/sync_r2_guides.py
   ```
   - 若要刪除 R2 上已不存在的站點 JSON，加上 `--delete`。
