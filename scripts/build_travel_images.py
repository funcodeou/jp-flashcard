#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
環遊日本景點照片批次處理與清單產生工具
功能：
  1. 自動從 data/japan-travel.js 讀取 JAPAN_ROUTE 全部站點 ID（共 50 站）
  2. --init-folders：建立各站點原圖資料夾與中文對照表
  3. 批次縮圖、修正 EXIF 方向、轉存為 .webp（預設長邊 1280px、品質 82）
  4. 自動輸出 data/travel-images.json（供前端輪播讀取，零 404）
  5. --manifest-only：若已完成轉檔，可直接掃描 dist 目錄重新產生 JSON（免裝 Pillow）

使用範例：
  python scripts/build_travel_images.py --init-folders
  python scripts/build_travel_images.py --base-url "https://img.example.com/jp-travel/"
  python scripts/build_travel_images.py --base-url "https://img.example.com/jp-travel/" --hash-names
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from datetime import datetime
from pathlib import Path

SUPPORTED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}


def get_project_root() -> Path:
    return Path(__file__).resolve().parent.parent


def load_route_stops(japan_travel_js: Path) -> list[dict[str, str]]:
    if not japan_travel_js.exists():
        raise FileNotFoundError(f"找不到路線設定檔：{japan_travel_js}")

    content = japan_travel_js.read_text(encoding="utf-8")
    route_match = re.search(
        r"const\s+JAPAN_ROUTE\s*=\s*\[(.*?)\];", content, flags=re.DOTALL
    )
    if not route_match:
        raise ValueError("無法在 data/japan-travel.js 中解析 JAPAN_ROUTE 陣列")

    route_block = route_match.group(1)
    pattern = re.compile(
        r"\{\s*id:\s*'([^']+)'\s*,\s*shortName:\s*'([^']*)'\s*,\s*name:\s*'([^']*)'"
    )
    stops: list[dict[str, str]] = []
    for match in pattern.finditer(route_block):
        stops.append(
            {
                "id": match.group(1),
                "shortName": match.group(2),
                "name": match.group(3),
            }
        )

    if not stops:
        raise ValueError("解析 JAPAN_ROUTE 失敗：找不到任何站點 id")
    return stops


def init_raw_folders(raw_dir: Path, stops: list[dict[str, str]]) -> None:
    raw_dir.mkdir(parents=True, exist_ok=True)
    created = 0
    for stop in stops:
        stop_dir = raw_dir / stop["id"]
        if not stop_dir.exists():
            stop_dir.mkdir(parents=True, exist_ok=True)
            created += 1

    guide_lines = [
        "# 環遊日本站點原圖資料夾對照表",
        f"# 產生時間：{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        "# 請將各站點照片（JPG / PNG / WebP）放入對應英文 ID 資料夾，再執行轉檔腳本。",
        "",
    ]
    for idx, stop in enumerate(stops, start=1):
        guide_lines.append(f"{idx:02d}. {stop['id']:<14} -> {stop['name']}")

    guide_path = raw_dir / "站點對照表.txt"
    guide_path.write_text("\n".join(guide_lines) + "\n", encoding="utf-8")
    print(f"已就緒：{raw_dir}（新建 {created} 個資料夾，共 {len(stops)} 個站點）")
    print(f"對照表：{guide_path}")


def natural_sort_key(path: Path) -> list[object]:
    parts = re.split(r"(\d+)", path.name.lower())
    return [int(p) if p.isdigit() else p for p in parts]


def format_size(num_bytes: int) -> str:
    if num_bytes < 1024:
        return f"{num_bytes} B"
    if num_bytes < 1024 * 1024:
        return f"{num_bytes / 1024:.1f} KB"
    return f"{num_bytes / (1024 * 1024):.2f} MB"


def convert_images(
    raw_dir: Path,
    dist_dir: Path,
    stops: list[dict[str, str]],
    max_size: int,
    quality: int,
    hash_names: bool,
    clean_stop_dir: bool,
) -> tuple[dict[str, list[str]], int, int, int, list[str]]:
    try:
        from PIL import Image, ImageOps
    except ImportError:
        print(
            "錯誤：尚未安裝 Pillow 套件，無法執行圖片轉檔。\n"
            "請先執行以下指令安裝後重試：\n"
            "  python -m pip install pillow\n"
            "（若僅需掃描已轉好的 .webp 產生清單，可改加 --manifest-only 參數）",
            file=sys.stderr,
        )
        sys.exit(1)

    if not raw_dir.exists():
        print(
            f"找不到原圖目錄：{raw_dir}\n"
            "請先執行 --init-folders 建立目錄，或以 --raw-dir 指定原圖路徑。",
            file=sys.stderr,
        )
        sys.exit(1)

    valid_ids = {s["id"] for s in stops}
    unknown_dirs = sorted(
        d.name
        for d in raw_dir.iterdir()
        if d.is_dir() and d.name not in valid_ids and not d.name.startswith(".")
    )

    dist_dir.mkdir(parents=True, exist_ok=True)
    stops_manifest: dict[str, list[str]] = {}
    total_images = 0
    total_raw_bytes = 0
    total_out_bytes = 0

    for stop in stops:
        stop_id = stop["id"]
        src_stop_dir = raw_dir / stop_id
        if not src_stop_dir.exists():
            continue

        src_files = sorted(
            [
                p
                for p in src_stop_dir.iterdir()
                if p.is_file() and p.suffix.lower() in SUPPORTED_EXTS
            ],
            key=natural_sort_key,
        )
        if not src_files:
            continue

        out_stop_dir = dist_dir / stop_id
        out_stop_dir.mkdir(parents=True, exist_ok=True)
        if clean_stop_dir:
            for old_file in out_stop_dir.glob("*.webp"):
                old_file.unlink()

        generated_names: list[str] = []
        for idx, src_path in enumerate(src_files, start=1):
            total_raw_bytes += src_path.stat().st_size
            with Image.open(src_path) as img:
                img = ImageOps.exif_transpose(img)
                if img.mode in ("RGBA", "LA", "P"):
                    img = img.convert("RGBA")
                else:
                    img = img.convert("RGB")

                width, height = img.size
                longest = max(width, height)
                if longest > max_size:
                    scale = max_size / float(longest)
                    new_size = (
                        max(1, round(width * scale)),
                        max(1, round(height * scale)),
                    )
                    img = img.resize(new_size, Image.Resampling.LANCZOS)

                if hash_names:
                    tmp_path = out_stop_dir / f".tmp_{idx:02d}.webp"
                    img.save(tmp_path, format="WEBP", quality=quality, method=6)
                    digest = hashlib.sha256(tmp_path.read_bytes()).hexdigest()[:8]
                    out_name = f"{idx:02d}-{digest}.webp"
                    out_path = out_stop_dir / out_name
                    tmp_path.replace(out_path)
                else:
                    out_name = f"{idx:02d}.webp"
                    out_path = out_stop_dir / out_name
                    img.save(out_path, format="WEBP", quality=quality, method=6)

            total_out_bytes += out_path.stat().st_size
            generated_names.append(out_name)
            total_images += 1

        if generated_names:
            stops_manifest[stop_id] = generated_names

    return (
        stops_manifest,
        total_images,
        total_raw_bytes,
        total_out_bytes,
        unknown_dirs,
    )


def scan_existing_dist(
    dist_dir: Path, stops: list[dict[str, str]]
) -> tuple[dict[str, list[str]], int, list[str]]:
    if not dist_dir.exists():
        print(f"找不到輸出目錄：{dist_dir}", file=sys.stderr)
        sys.exit(1)

    valid_ids = {s["id"] for s in stops}
    unknown_dirs = sorted(
        d.name
        for d in dist_dir.iterdir()
        if d.is_dir() and d.name not in valid_ids and not d.name.startswith(".")
    )

    stops_manifest: dict[str, list[str]] = {}
    total_images = 0
    for stop in stops:
        stop_id = stop["id"]
        stop_dir = dist_dir / stop_id
        if not stop_dir.exists():
            continue
        webp_files = sorted(
            [p.name for p in stop_dir.iterdir() if p.is_file() and p.suffix.lower() == ".webp"],
            key=lambda name: natural_sort_key(Path(name)),
        )
        if webp_files:
            stops_manifest[stop_id] = webp_files
            total_images += len(webp_files)

    return stops_manifest, total_images, unknown_dirs


def write_manifest(
    manifest_path: Path,
    base_url: str,
    version: str,
    stops_manifest: dict[str, list[str]],
) -> None:
    normalized_url = base_url.strip()
    if normalized_url and not normalized_url.endswith("/"):
        normalized_url += "/"

    payload = {
        "baseUrl": normalized_url,
        "version": version,
        "updatedAt": datetime.now().strftime("%Y-%m-%d"),
        "stops": stops_manifest,
    }
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def main() -> None:
    root = get_project_root()
    parser = argparse.ArgumentParser(
        description="批次轉檔環遊日本景點照片為 .webp 並產生 data/travel-images.json"
    )
    parser.add_argument(
        "--init-folders",
        action="store_true",
        help="依 JAPAN_ROUTE 建立全部 50 個站點原圖資料夾與中文對照表後結束",
    )
    parser.add_argument(
        "--raw-dir",
        type=Path,
        default=root / "raw_travel_images",
        help="原始照片根目錄（預設：專案根目錄/raw_travel_images）",
    )
    parser.add_argument(
        "--dist-dir",
        type=Path,
        default=root / "dist_travel_images",
        help="轉檔後 .webp 輸出目錄（預設：專案根目錄/dist_travel_images）",
    )
    parser.add_argument(
        "--manifest",
        type=Path,
        default=root / "data" / "travel-images.json",
        help="輸出的清單 JSON 路徑（預設：data/travel-images.json）",
    )
    parser.add_argument(
        "--base-url",
        type=str,
        default="https://img.momistabi.com/jp-travel/",
        help="外部圖床公開根網址（預設：https://img.momistabi.com/jp-travel/）",
    )
    parser.add_argument(
        "--version",
        type=str,
        default="1",
        help="清單版本號（替換同檔名圖片時可遞增以避開快取，預設：1）",
    )
    parser.add_argument(
        "--max-size",
        type=int,
        default=1280,
        help="圖片長邊最大像素（預設：1280）",
    )
    parser.add_argument(
        "--quality",
        type=int,
        default=82,
        help="WebP 壓縮品質 1-100（預設：82）",
    )
    parser.add_argument(
        "--hash-names",
        action="store_true",
        help="在檔名附帶 8 碼內容雜湊（如 01-a1b2c3d4.webp），徹底避免 CDN 舊快取殘留",
    )
    parser.add_argument(
        "--no-clean",
        action="store_true",
        help="保留輸出站點資料夾內的既有 .webp 檔案，不先清空",
    )
    parser.add_argument(
        "--manifest-only",
        action="store_true",
        help="不執行圖片轉檔，僅掃描 --dist-dir 內既有 .webp 產生清單 JSON",
    )

    args = parser.parse_args()
    stops = load_route_stops(root / "data" / "japan-travel.js")

    if args.init_folders:
        init_raw_folders(args.raw_dir, stops)
        return

    if args.manifest_only:
        stops_manifest, total_images, unknown_dirs = scan_existing_dist(
            args.dist_dir, stops
        )
        write_manifest(args.manifest, args.base_url, args.version, stops_manifest)
        print(
            f"清單產生完成：{args.manifest}\n"
            f"涵蓋站點：{len(stops_manifest)} / {len(stops)} 站，共 {total_images} 張 .webp"
        )
    else:
        (
            stops_manifest,
            total_images,
            total_raw_bytes,
            total_out_bytes,
            unknown_dirs,
        ) = convert_images(
            raw_dir=args.raw_dir,
            dist_dir=args.dist_dir,
            stops=stops,
            max_size=args.max_size,
            quality=args.quality,
            hash_names=args.hash_names,
            clean_stop_dir=not args.no_clean,
        )
        write_manifest(args.manifest, args.base_url, args.version, stops_manifest)
        saved_pct = (
            (1 - total_out_bytes / total_raw_bytes) * 100 if total_raw_bytes > 0 else 0
        )
        print(
            f"轉檔與清單產生完成！\n"
            f"  涵蓋站點：{len(stops_manifest)} / {len(stops)} 站\n"
            f"  圖片總數：{total_images} 張\n"
            f"  容量變化：{format_size(total_raw_bytes)} -> {format_size(total_out_bytes)}（節省 {saved_pct:.1f}%）\n"
            f"  輸出圖片：{args.dist_dir}\n"
            f"  輸出清單：{args.manifest}"
        )

    if unknown_dirs:
        print(
            f"\n警告：偵測到以下資料夾名稱不在 JAPAN_ROUTE 中，已略過：{', '.join(unknown_dirs)}",
            file=sys.stderr,
        )


if __name__ == "__main__":
    main()
