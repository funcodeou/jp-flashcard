#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
將本機 dist_travel_images/ 內的 .webp 增量同步至 Cloudflare R2
特點：
  1. 自動讀取專案根目錄 .env.r2（若尚未建立，會引導先執行 setup_r2_config.py）
  2. 比對檔案 MD5 與遠端 ETag，僅上傳新增或有變更的圖片，節省寫入次數
  3. 自動設定 Content-Type: image/webp 與適當 Cache-Control 標頭
  4. 支援 --dry-run 預覽、--delete 清理遠端多餘舊檔

使用範例：
  python scripts/sync_r2_images.py --dry-run
  python scripts/sync_r2_images.py
  python scripts/sync_r2_images.py --delete
"""

from __future__ import annotations

import argparse
import hashlib
import re
import sys
from pathlib import Path

HASH_NAME_PATTERN = re.compile(r"-[0-9a-f]{8}\.webp$", re.IGNORECASE)


def get_project_root() -> Path:
    return Path(__file__).resolve().parent.parent


def load_env_file(env_path: Path) -> dict[str, str]:
    if not env_path.exists():
        print(
            f"找不到 R2 設定檔：{env_path}\n"
            "請先執行以下指令完成互動式設定：\n"
            "  python scripts/setup_r2_config.py",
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


def md5_hex(file_path: Path) -> str:
    h = hashlib.md5()
    with file_path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def list_remote_objects(s3, bucket: str, prefix: str) -> dict[str, str]:
    remote: dict[str, str] = {}
    paginator = s3.get_paginator("list_objects_v2")
    params = {"Bucket": bucket}
    if prefix:
        params["Prefix"] = f"{prefix}/"
    for page in paginator.paginate(**params):
        for obj in page.get("Contents", []):
            key = obj["Key"]
            etag = str(obj.get("ETag", "")).strip('"')
            remote[key] = etag
    return remote


def main() -> None:
    root = get_project_root()
    parser = argparse.ArgumentParser(
        description="將 dist_travel_images/ 內的 .webp 增量同步至 Cloudflare R2"
    )
    parser.add_argument(
        "--dist-dir",
        type=Path,
        default=root / "dist_travel_images",
        help="待上傳的 .webp 根目錄（預設：專案根目錄/dist_travel_images）",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="僅預覽將上傳／跳過／刪除的清單，不實際寫入 R2",
    )
    parser.add_argument(
        "--delete",
        action="store_true",
        help="刪除 R2 目標目錄下本機已不存在的舊 .webp 檔案",
    )
    args = parser.parse_args()

    config = load_env_file(root / ".env.r2")
    account_id = config.get("R2_ACCOUNT_ID", "")
    bucket = config.get("R2_BUCKET", "")
    prefix = config.get("R2_PREFIX", "jp-travel").strip("/")
    access_key = config.get("R2_ACCESS_KEY_ID", "")
    secret_key = config.get("R2_SECRET_ACCESS_KEY", "")
    public_base = config.get("R2_PUBLIC_BASE_URL", "").rstrip("/")

    if not all([account_id, bucket, access_key, secret_key]):
        print(
            "R2 設定檔缺少必要欄位，請重新執行：\n"
            "  python scripts/setup_r2_config.py",
            file=sys.stderr,
        )
        sys.exit(1)

    if not args.dist_dir.exists():
        print(
            f"找不到輸出目錄：{args.dist_dir}\n"
            "請先執行 build_travel_images.py 產生 .webp 圖片。",
            file=sys.stderr,
        )
        sys.exit(1)

    try:
        import boto3
    except ImportError:
        print(
            "尚未安裝 boto3 套件，請先執行：\n"
            "  python -m pip install pillow boto3",
            file=sys.stderr,
        )
        sys.exit(1)

    local_files = sorted(
        p for p in args.dist_dir.rglob("*.webp") if p.is_file()
    )
    if not local_files and not args.delete:
        print(f"在 {args.dist_dir} 找不到任何 .webp 檔案，無需上傳。")
        return

    s3 = boto3.client(
        "s3",
        endpoint_url=f"https://{account_id}.r2.cloudflarestorage.com",
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name="auto",
    )

    remote_map = list_remote_objects(s3, bucket, prefix)
    local_keys: set[str] = set()
    uploaded = 0
    skipped = 0

    for local_path in local_files:
        rel_posix = local_path.relative_to(args.dist_dir).as_posix()
        remote_key = f"{prefix}/{rel_posix}" if prefix else rel_posix
        local_keys.add(remote_key)

        local_md5 = md5_hex(local_path)
        if remote_map.get(remote_key) == local_md5:
            skipped += 1
            continue

        cache_control = (
            "public, max-age=31536000, immutable"
            if HASH_NAME_PATTERN.search(local_path.name)
            else "public, max-age=86400"
        )
        if args.dry_run:
            print(f"[預覽上傳] {remote_key}")
        else:
            s3.upload_file(
                str(local_path),
                bucket,
                remote_key,
                ExtraArgs={
                    "ContentType": "image/webp",
                    "CacheControl": cache_control,
                },
            )
            print(f"[已上傳] {remote_key}")
        uploaded += 1

    deleted = 0
    if args.delete:
        stale_keys = sorted(
            k for k in remote_map.keys() if k.endswith(".webp") and k not in local_keys
        )
        for stale_key in stale_keys:
            if args.dry_run:
                print(f"[預覽刪除] {stale_key}")
            else:
                s3.delete_object(Bucket=bucket, Key=stale_key)
                print(f"[已刪除] {stale_key}")
            deleted += 1

    mode_label = "（預覽模式，未實際變更）" if args.dry_run else ""
    print(
        f"\n同步完成{mode_label}：上傳 {uploaded} 張、略過未異動 {skipped} 張、刪除 {deleted} 張。"
    )
    if uploaded > 0 and public_base and not args.dry_run:
        sample_rel = local_files[0].relative_to(args.dist_dir).as_posix()
        print(f"抽樣驗證網址：{public_base}/{sample_rel}")


if __name__ == "__main__":
    main()
