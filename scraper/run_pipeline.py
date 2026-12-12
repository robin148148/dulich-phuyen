# -*- coding: utf-8 -*-
"""
Pipeline điều phối toàn bộ 4 lõi thu thập & làm giàu dữ liệu Du lịch Phú Yên:
  1. Dữ liệu gốc 100 địa điểm (base_100.json) + Danh sách mở rộng (seed_expansion.py)
  2. Lõi OpenStreetMap Overpass API (sources/overpass.py)
  3. Lõi Scrapling Web Scraper (sources/scrapling_web.py)
  4. Lõi Wikimedia Commons & Wikipedia Real-Photo Enricher (sources/wikimedia.py)
  5. Hợp nhất, khử trùng lặp, kiểm chứng ảnh HTTP 200, xuất data/places.json, data/places.js, data/scrape_report.json
"""
import asyncio
import json
import os
import sys
import time
from collections import Counter
from datetime import datetime, timezone

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRAPER_DIR = os.path.join(ROOT_DIR, "scraper")
DATA_DIR = os.path.join(ROOT_DIR, "data")

if SCRAPER_DIR not in sys.path:
    sys.path.insert(0, SCRAPER_DIR)

from enricher import merge_and_deduplicate, verify_image_urls
from seed_expansion import SEED_EXPANSION_PLACES
from sources.overpass import fetch_overpass_pois
from sources.scrapling_web import run_scrapling_enrichment
from sources.wikimedia import enrich_wikimedia_photos


def main():
    t0 = time.time()
    os.makedirs(DATA_DIR, exist_ok=True)

    base_path = os.path.join(SCRAPER_DIR, "base_100.json")
    with open(base_path, "r", encoding="utf-8") as f:
        base_100 = json.load(f)
    print(f"[Pipeline] Loaded {len(base_100)} original curated places from base_100.json")
    print(f"[Pipeline] Loaded {len(SEED_EXPANSION_PLACES)} expanded curated places from seed_expansion.py")

    # Lõi 1: OpenStreetMap Overpass API
    osm_pois = fetch_overpass_pois(max_items=240)

    # Hợp nhất & khử trùng lặp sơ bộ
    places = merge_and_deduplicate(base_100, SEED_EXPANSION_PLACES, osm_pois)
    print(f"[Pipeline] Merged total unique places: {len(places)}")

    # Lõi 2: Scrapling Web Scraper (Wikipedia & Website chính thức -> og:image + website)
    scrapling_data = run_scrapling_enrichment(places)
    scrapling_hits = 0
    for p in places:
        hit = scrapling_data.get(p["id"]) or scrapling_data.get(p["name"])
        if hit and hit.get("image_url"):
            p["image_url"] = hit["image_url"]
            p["image_credit"] = hit.get("image_credit", "Website chính thức")
            p["image_match"] = hit.get("image_match", "exact")
            if hit.get("website") and not p.get("website"):
                p["website"] = hit["website"]
            scrapling_hits += 1
    print(f"[Pipeline] Applied {scrapling_hits} real images from Scrapling Web Scraper")

    # Lõi 3: Wikimedia Commons & Wikipedia Real-Photo Enricher (async)
    wiki_data = asyncio.run(enrich_wikimedia_photos(places))
    for p in places:
        if not p.get("image_url") and p["id"] in wiki_data:
            w = wiki_data[p["id"]]
            p["image_url"] = w["image_url"]
            p["image_credit"] = w["image_credit"]
            p["image_match"] = w["image_match"]

    # Kiểm chứng HTTP 200 tất cả URL ảnh thực
    ok_urls, bad_urls = asyncio.run(verify_image_urls(places))

    # Đảm bảo nếu một URL ảnh exact bị loại khi verify, fallback sang ảnh khu vực hợp lệ đã verify
    verified_area_by_cat_dist = {}
    verified_area_by_cat = {}
    for p in places:
        if p.get("image_url"):
            verified_area_by_cat_dist.setdefault((p["category"], p["district"]), (p["image_url"], p["image_credit"]))
            verified_area_by_cat.setdefault(p["category"], (p["image_url"], p["image_credit"]))

    for p in places:
        if not p.get("image_url"):
            fb = verified_area_by_cat_dist.get((p["category"], p["district"])) or verified_area_by_cat.get(p["category"])
            if fb:
                p["image_url"] = fb[0]
                p["image_credit"] = fb[1]
                p["image_match"] = "area"

    # Sắp xếp đẹp: ưu tiên ảnh thực exact, sau đó điểm đánh giá & lượt đánh giá
    places.sort(
        key=lambda x: (
            0 if x.get("image_match") == "exact" else 1,
            -float(x.get("rating", 0)),
            -int(x.get("review_count", 0)),
        )
    )

    elapsed = round(time.time() - t0, 1)
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    report = {
        "updated_at": now_iso,
        "duration_seconds": elapsed,
        "total_places": len(places),
        "by_category": dict(Counter(p["category"] for p in places)),
        "by_district": dict(Counter(p["district"] for p in places)),
        "by_source": dict(Counter(p["source"] for p in places)),
        "photos": {
            "exact_verified": sum(1 for p in places if p.get("image_match") == "exact" and p.get("image_url")),
            "area_verified": sum(1 for p in places if p.get("image_match") == "area" and p.get("image_url")),
            "none": sum(1 for p in places if not p.get("image_url")),
            "unique_verified_urls": ok_urls,
            "removed_broken_urls": bad_urls,
        },
        "engines": [
            "Curated Phú Yên Base + Expansion",
            "OpenStreetMap Overpass API",
            "Scrapling Web Fetcher (Wikipedia & Official Websites)",
            "Wikimedia Commons & Wikipedia Geo/Title Image API",
        ],
    }

    places_json_path = os.path.join(DATA_DIR, "places.json")
    places_js_path = os.path.join(DATA_DIR, "places.js")
    report_path = os.path.join(DATA_DIR, "scrape_report.json")

    with open(places_json_path, "w", encoding="utf-8") as f:
        json.dump(places, f, ensure_ascii=False, indent=2)

    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

    with open(places_js_path, "w", encoding="utf-8") as f:
        f.write("// Auto-generated by scraper/run_pipeline.py — DO NOT EDIT MANUALLY\n")
        f.write("window.PHUYEN_META = ")
        json.dump(report, f, ensure_ascii=False)
        f.write(";\nwindow.PHUYEN_DATA = ")
        json.dump(places, f, ensure_ascii=False)
        f.write(";\n")

    print("\n=== SCRAPE PIPELINE COMPLETE ===")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
