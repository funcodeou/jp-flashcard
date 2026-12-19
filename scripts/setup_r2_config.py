#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Cloudflare R2 憑證互動式設定腳本
功能：
  1. 逐項以中文引導填寫 R2 設定（預設帶入帳號 ID、儲存桶與公開網址）
  2. 敏感欄位遮罩顯示，直接按 Enter 保留既有值，自動去除前後空白與引號
  3. 寫入專案根目錄 .env.r2（已由 .gitignore 排除）並設定僅限本機使用者存取權限
  4. 儲存後自動執行連線驗證並顯示成功／失敗回饋
"""

from __future__ import annotations

import os
import stat
import subprocess
import sys
from pathlib import Path

DEFAULTS = {
    "R2_ACCOUNT_ID": "bdf853ebd7e444839100011a6d941dc5",
    "R2_BUCKET": "jp-flashcard-assets",
    "R2_PREFIX": "jp-travel",
    "R2_PUBLIC_BASE_URL": "https://img.momistabi.com/jp-travel/",
    "R2_ACCESS_KEY_ID": "",
    "R2_SECRET_ACCESS_KEY": "",
}

FIELDS = [
    ("R2_ACCOUNT_ID", "Cloudflare Account ID", False),
    ("R2_BUCKET", "R2 儲存桶名稱（Bucket）", False),
    ("R2_PREFIX", "R2 內圖片根目錄前綴（可留白）", False),
    ("R2_PUBLIC_BASE_URL", "外部圖床公開根網址", False),
    ("R2_ACCESS_KEY_ID", "R2 API Token 的 Access Key ID", True),
    ("R2_SECRET_ACCESS_KEY", "R2 API Token 的 Secret Access Key", True),
]


def get_project_root() -> Path:
    return Path(__file__).resolve().parent.parent


def clean_value(raw: str) -> str:
    val = raw.strip()
    if len(val) >= 2 and ((val[0] == val[-1] == '"') or (val[0] == val[-1] == "'")):
        val = val[1:-1].strip()
    return val


def mask_secret(val: str) -> str:
    if not val:
        return "（尚未設定）"
    if len(val) <= 8:
        return "*" * len(val)
    return f"{val[:4]}{'*' * (len(val) - 8)}{val[-4:]}"


def load_existing(env_path: Path) -> dict[str, str]:
    data = dict(DEFAULTS)
    if not env_path.exists():
        return data
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        key = k.strip()
        if key in data:
            data[key] = clean_value(v)
    return data


def secure_file_permissions(path: Path) -> None:
    try:
        if os.name == "nt":
            username = os.environ.get("USERNAME")
            if username:
                subprocess.run(
                    [
                        "icacls",
                        str(path),
                        "/inheritance:r",
                        "/grant:r",
                        f"{username}:(R,W)",
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    check=False,
                )
        else:
            os.chmod(path, stat.S_IRUSR | stat.S_IWUSR)
    except OSError:
        pass


def verify_connection(config: dict[str, str]) -> bool:
    account_id = config["R2_ACCOUNT_ID"]
    bucket = config["R2_BUCKET"]
    access_key = config["R2_ACCESS_KEY_ID"]
    secret_key = config["R2_SECRET_ACCESS_KEY"]

    if not all([account_id, bucket, access_key, secret_key]):
        print("驗證結果：略過連線測試（尚有必填欄位未填寫）。")
        return False

    try:
        import boto3
        from botocore.exceptions import ClientError
    except ImportError:
        print(
            "驗證結果：設定檔格式正確，但本機尚未安裝 boto3，無法執行連線測試。\n"
            "請執行以下指令安裝後再試：\n"
            "  python -m pip install pillow boto3"
        )
        return False

    endpoint_url = f"https://{account_id}.r2.cloudflarestorage.com"
    print(f"\n正在驗證 R2 連線（{endpoint_url} / {bucket}）...")
    try:
        s3 = boto3.client(
            "s3",
            endpoint_url=endpoint_url,
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
            region_name="auto",
        )
        s3.head_bucket(Bucket=bucket)
        print("連線驗證成功！已可正常存取儲存桶。")
        return True
    except ClientError as exc:
        code = exc.response.get("Error", {}).get("Code", "Unknown")
        msg = exc.response.get("Error", {}).get("Message", str(exc))
        print(f"連線驗證失敗（錯誤代碼：{code}）：{msg}", file=sys.stderr)
        print("請確認 Access Key ID、Secret Access Key 與儲存桶權限是否正確。", file=sys.stderr)
        return False
    except Exception as exc:
        print(f"連線驗證失敗：{exc}", file=sys.stderr)
        return False


def main() -> None:
    root = get_project_root()
    env_path = root / ".env.r2"
    current = load_existing(env_path)

    print("=== Cloudflare R2 同步上傳設定精靈 ===")
    print(f"設定檔位置：{env_path}")
    print("提示：直接按 Enter 會保留括號內的目前值；貼上金鑰時會自動去除多餘空白與引號。\n")

    updated = dict(current)
    for key, label, is_secret in FIELDS:
        cur_val = current.get(key, "")
        display_val = mask_secret(cur_val) if is_secret else (cur_val or "（空）")
        prompt = f"{label} [{display_val}]："
        try:
            user_input = input(prompt)
        except EOFError:
            user_input = ""
        cleaned = clean_value(user_input)
        if cleaned:
            updated[key] = cleaned

    if updated["R2_PUBLIC_BASE_URL"] and not updated["R2_PUBLIC_BASE_URL"].endswith("/"):
        updated["R2_PUBLIC_BASE_URL"] += "/"
    updated["R2_PREFIX"] = updated["R2_PREFIX"].strip("/")

    env_path.parent.mkdir(parents=True, exist_ok=True)
    lines = [
        "# Cloudflare R2 同步設定（由 scripts/setup_r2_config.py 產生，勿提交至 Git）",
    ]
    for key, _, _ in FIELDS:
        lines.append(f"{key}={updated[key]}")
    env_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    secure_file_permissions(env_path)

    print(f"\n已儲存設定至 {env_path}（已套用本機使用者私有權限）。")
    verify_connection(updated)


if __name__ == "__main__":
    main()
