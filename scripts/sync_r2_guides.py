#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
將本機 raw_travel_guides/ 內的導覽手冊 .txt 解析為按站點拆分的 JSON，
並增量同步上傳至 Cloudflare R2（jp-guides/<placeId>.json）。

相容原本 Google Drive 的 @article ... @end 語法：
  @article: tokyo_01
  @title_j: 東京駅の歴史
  @title_c: 東京車站的歷史
  @category: tokyo_start, 1
  j1_...
  c1_...
  @end

使用範例：
  python scripts/sync_r2_guides.py --dry-run
  python scripts/sync_r2_guides.py
  python scripts/sync_r2_guides.py --delete
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from collections import defaultdict
from datetime import datetime
from pathlib import Path

BLOCK_RE = re.compile(r"@article\s*:\s*([^\n]+)\n([\s\S]*?)@end", re.IGNORECASE)
TITLE_J_RE = re.compile(r"@title_j\s*:\s*([^\n]*)", re.IGNORECASE)
TITLE_C_RE = re.compile(r"@title_c\s*:\s*([^\n]*)", re.IGNORECASE)
CATEGORY_RE = re.compile(r"@category\s*:\s*([^\n]*)", re.IGNORECASE)
LINE_RE = re.compile(r"^([jc])(\d+)_(.*)$", re.MULTILINE)


def get_project_root() -> Path:
    return Path(__file__).resolve().parent.parent


def load_env_file(env_path: Path) -> dict[str, str]:
    if not env_path.exists():
        print(
            f"找不到 R2 設定檔：{env_path}\n"
            "請先執行：python scripts/setup_r2_config.py",
            file=sys.stderr,
        )
        sys.exit(1)

    config: dict[str, str] = {}
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        config[k.strip()] = v.strip().strip('"').strip("'")
    return config


def parse_txt_articles(raw_text: str, source_name: str) -> list[dict]:
    normalized = raw_text.replace("\r\n", "\n").replace("\r", "\n")
    articles: list[dict] = []

    for match in BLOCK_RE.finditer(normalized):
        article_id = match.group(1).strip()
        body = match.group(2)

        title_j_m = TITLE_J_RE.search(body)
        title_c_m = TITLE_C_RE.search(body)
        cat_m = CATEGORY_RE.search(body)

        cat_raw = cat_m.group(1).strip() if cat_m else ""
        cat_parts = [p.strip() for p in re.split(r"[,，]", cat_raw) if p.strip()]
        place_id = cat_parts[0] if cat_parts else ""
        if not place_id:
            # 若未填 @category，退回以檔名（不含副檔名）作為 placeId
            place_id = Path(source_name).stem.strip()

        order_num = len(articles) + 1
        if len(cat_parts) >= 2:
            try:
                order_num = int(cat_parts[1])
            except ValueError:
                pass

        j_map: dict[int, str] = {}
        c_map: dict[int, str] = {}
        for lm in LINE_RE.finditer(body):
            lang = lm.group(1)
            num = int(lm.group(2))
            content = lm.group(3).strip()
            if lang == "j":
                j_map[num] = content
            elif lang == "c":
                c_map[num] = content

        sentence_nums = sorted(set(j_map.keys()) | set(c_map.keys()))
        sentences = [
            {"no": n, "ja": j_map.get(n, ""), "zh": c_map.get(n, "")}
            for n in sentence_nums
        ]

        articles.append(
            {
                "articleId": article_id,
                "placeId": place_id,
                "order": order_num,
                "titleJa": title_j_m.group(1).strip() if title_j_m else article_id,
                "titleZh": title_c_m.group(1).strip() if title_c_m else article_id,
                "sentences": sentences,
            }
        )

    return articles


def build_guide_jsons(raw_dir: Path, dist_dir: Path) -> tuple[int, int]:
    if not raw_dir.exists():
        print(
            f"找不到導覽原檔目錄：{raw_dir}\n"
            "請將 Google 雲端硬碟的 .txt 導覽檔下載放入此資料夾後再執行。",
            file=sys.stderr,
        )
        sys.exit(1)

    txt_files = sorted(
        p for p in raw_dir.rglob("*.txt")
        if p.is_file() and p.name != "使用說明.txt"
    )
    if not txt_files:
        print(f"在 {raw_dir} 找不到任何導覽 .txt 檔案。", file=sys.stderr)
        sys.exit(1)

    grouped: dict[str, list[dict]] = defaultdict(list)
    for txt_path in txt_files:
        raw_text = txt_path.read_text(encoding="utf-8-sig")
        for art in parse_txt_articles(raw_text, txt_path.name):
            grouped[art["placeId"]].append(art)

    dist_dir.mkdir(parents=True, exist_ok=True)
    for old_json in dist_dir.glob("*.json"):
        old_json.unlink()

    total_articles = 0
    for place_id, articles in sorted(grouped.items()):
        articles.sort(key=lambda a: (int(a.get("order", 999)), a.get("articleId", "")))
        payload = {
            "placeId": place_id,
            "updatedAt": datetime.now().strftime("%Y-%m-%d"),
            "articles": articles,
        }
        out_path = dist_dir / f"{place_id}.json"
        out_path.write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        total_articles += len(articles)

    return len(grouped), total_articles


def md5_hex(file_path: Path) -> str:
    h = hashlib.md5()
    h.update(file_path.read_bytes())
    return h.hexdigest()


def list_remote_objects(s3, bucket: str, prefix: str) -> dict[str, str]:
    remote: dict[str, str] = {}
    paginator = s3.get_paginator("list_objects_v2")
    params = {"Bucket": bucket}
    if prefix:
        params["Prefix"] = f"{prefix}/"
    for page in paginator.paginate(**params):
        for obj in page.get("Contents", []):
            remote[obj["Key"]] = str(obj.get("ETag", "")).strip('"')
    return remote


def main() -> None:
    root = get_project_root()
    parser = argparse.ArgumentParser(
        description="解析導覽手冊 .txt 並增量同步至 Cloudflare R2（jp-guides/）"
    )
    parser.add_argument(
        "--raw-dir",
        type=Path,
        default=root / "raw_travel_guides",
        help="原始導覽 .txt 目錄（預設：專案根目錄/raw_travel_guides）",
    )
    parser.add_argument(
        "--dist-dir",
        type=Path,
        default=root / "dist_travel_guides",
        help="解析後 .json 輸出目錄（預設：專案根目錄/dist_travel_guides）",
    )
    parser.add_argument(
        "--prefix",
        type=str,
        default="jp-guides",
        help="R2 目標目錄前綴（預設：jp-guides）",
    )
    parser.add_argument(
        "--build-only",
        action="store_true",
        help="僅在本機解析產生 .json，不上傳至 R2",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="預覽將上傳／跳過／刪除的清單，不實際寫入 R2",
    )
    parser.add_argument(
        "--delete",
        action="store_true",
        help="刪除 R2 jp-guides/ 下本機已不存在的舊 .json",
    )
    args = parser.parse_args()

    place_count, article_count = build_guide_jsons(args.raw_dir, args.dist_dir)
    print(f"解析完成：{place_count} 個站點、共 {article_count} 篇文章 -> {args.dist_dir}")

    if args.build_only:
        return

    config = load_env_file(root / ".env.r2")
    account_id = config.get("R2_ACCOUNT_ID", "")
    bucket = config.get("R2_BUCKET", "")
    access_key = config.get("R2_ACCESS_KEY_ID", "")
    secret_key = config.get("R2_SECRET_ACCESS_KEY", "")
    prefix = args.prefix.strip("/")

    if not all([account_id, bucket, access_key, secret_key]):
        print("R2 設定檔缺少必要欄位，請先執行：python scripts/setup_r2_config.py", file=sys.stderr)
        sys.exit(1)

    try:
        import boto3
    except ImportError:
        print("尚未安裝 boto3，請執行：python -m pip install boto3", file=sys.stderr)
        sys.exit(1)

    s3 = boto3.client(
        "s3",
        endpoint_url=f"https://{account_id}.r2.cloudflarestorage.com",
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name="auto",
    )

    remote_map = list_remote_objects(s3, bucket, prefix)
    local_files = sorted(args.dist_dir.glob("*.json"))
    local_keys: set[str] = set()
    uploaded = 0
    skipped = 0

    for local_path in local_files:
        remote_key = f"{prefix}/{local_path.name}" if prefix else local_path.name
        local_keys.add(remote_key)
        if remote_map.get(remote_key) == md5_hex(local_path):
            skipped += 1
            continue

        if args.dry_run:
            print(f"[預覽上傳] {remote_key}")
        else:
            s3.upload_file(
                str(local_path),
                bucket,
                remote_key,
                ExtraArgs={
                    "ContentType": "application/json; charset=utf-8",
                    "CacheControl": "public, max-age=300",
                },
            )
            print(f"[已上傳] {remote_key}")
        uploaded += 1

    deleted = 0
    if args.delete:
        for stale_key in sorted(k for k in remote_map if k.endswith(".json") and k not in local_keys):
            if args.dry_run:
                print(f"[預覽刪除] {stale_key}")
            else:
                s3.delete_object(Bucket=bucket, Key=stale_key)
                print(f"[已刪除] {stale_key}")
            deleted += 1

    mode_label = "（預覽模式）" if args.dry_run else ""
    print(f"同步完成{mode_label}：上傳 {uploaded} 站、略過未異動 {skipped} 站、刪除 {deleted} 站。")
    if uploaded > 0 and not args.dry_run:
        print(f"抽樣驗證網址：https://img.momistabi.com/{prefix}/{local_files[0].name}")


if __name__ == "__main__":
    main()
