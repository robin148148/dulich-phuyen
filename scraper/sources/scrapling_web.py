# -*- coding: utf-8 -*-
"""
Lõi 2: Cào dữ liệu du lịch & ảnh thực (og:image / Wikipedia / Wikivoyage) bằng Scrapling Fetcher.
Tuân thủ tuyệt đối: chỉ truy cập trang mở bằng Fetcher.get, KHÔNG vượt CAPTCHA/Turnstile.
"""
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urljoin, urlparse

from scrapling.fetchers import Fetcher

# Bảng website chính thức của các resort/khách sạn/nhà hàng lớn tại Phú Yên để Scrapling trích xuất og:image thực
OFFICIAL_WEBSITES: Dict[str, str] = {
    "KS01": "https://rosaalbaresort.com/",
    "KS02": "https://steliabeachresort.com/",
    "KS03": "https://salatuyhoabeach.com/",
    "KS04": "https://salagrandtuyhoa.com/",
    "KS05": "https://mandalahotel.com.vn/",
    "KS06": "https://www.zannierhotels.com/baisanho/en/",
    "KS07": "https://cendeluxehotel.com/",
    "KS09": "https://kayahotel.com.vn/",
    "KS10": "https://saigonphuyenhotel.com.vn/",
    "KS11": "https://quetoivillage.com/",
    "NH17": "https://steliabeachresort.com/gozo-brew-house/",
    "EX_KS01": "https://lifesabeachvietnam.com/",
}

# Các trang Wikipedia tiếng Việt & Wikivoyage mở về thắng cảnh Phú Yên để Scrapling quét nội dung & ảnh thực
WIKI_PAGES: Dict[str, str] = {
    "TQ01": "https://vi.wikipedia.org/wiki/Th%C3%A1p_Nghinh_Phong",
    "TQ02": "https://vi.wikipedia.org/wiki/Gh%E1%BB%81nh_%C4%90%C3%A1_%C4%90%C4%A9a",
    "TQ03": "https://vi.wikipedia.org/wiki/Th%C3%A1p_Nh%E1%BA%A1n",
    "TQ04": "https://vi.wikipedia.org/wiki/B%C3%A3i_X%C3%A9p",
    "TQ05": "https://vi.wikipedia.org/wiki/M%C5%A9i_%C4%90%E1%BA%A1i_L%C3%A3nh",
    "TQ07": "https://vi.wikipedia.org/wiki/V%E1%BB%8Bnh_V%C5%A9ng_R%C3%B4",
    "TQ10": "https://vi.wikipedia.org/wiki/Nh%C3%A0_th%E1%BB%9D_M%E1%BA%B1ng_L%C4%83ng",
    "TQ11": "https://vi.wikipedia.org/wiki/%C4%90%E1%BA%A7m_%C3%94_Loan",
    "TQ14": "https://vi.wikipedia.org/wiki/V%E1%BB%8Bnh_Xu%C3%A2n_%C4%90%C3%A0i",
    "TQ15": "https://vi.wikipedia.org/wiki/Nh%E1%BA%A5t_T%E1%BB%B1_S%C6%A1n",
    "TQ24": "https://vi.wikipedia.org/wiki/%C4%90%E1%BA%ADp_%C4%90%E1%BB%93ng_Cam",
    "TQ25": "https://vi.wikipedia.org/wiki/Tuy_H%C3%B2a",
    "EX_TQ01": "https://vi.wikipedia.org/wiki/N%C3%BAi_%C4%90%C3%A1_Bia",
    "EX_TQ02": "https://vi.wikipedia.org/wiki/%C4%90%C3%A8o_C%E1%BA%A3",
    "EX_TQ03": "https://vi.wikipedia.org/wiki/S%C3%B4ng_C%E1%BA%A7u",
    "EX_TQ04": "https://vi.wikipedia.org/wiki/S%C3%B4ng_Hinh",
    "EX_TQ05": "https://vi.wikipedia.org/wiki/%C4%90%E1%BB%93ng_Xu%C3%A2n",
}

BAD_IMAGE_PATTERNS = (
    "logo", "favicon", "icon", "sprite", "placeholder", "avatar", ".svg",
    "flag_of", "map_", "location_map", "blank", "1x1", "pixel",
)


def _is_good_image_url(url: str) -> bool:
    if not url or not url.startswith(("http://", "https://")):
        return False
    low = url.lower()
    if any(p in low for p in BAD_IMAGE_PATTERNS):
        return False
    return True


def _scrape_single_url(key: str, url: str, credit_label: str) -> Tuple[str, Dict[str, str]]:
    try:
        page = Fetcher.get(url, timeout=14, stealthy_headers=True)
        status = getattr(page, "status", 0)
        if status != 200:
            return key, {}

        # Kiểm tra nhẹ xem có bị trang challenge/CAPTCHA không — nếu có thì bỏ qua lịch sự
        title_text = (page.css("title::text").get() or "").lower()
        if any(k in title_text for k in ("just a moment", "attention required", "captcha", "access denied")):
            return key, {}

        og_img = (
            page.css('meta[property="og:image"]::attr(content)').get()
            or page.css('meta[name="twitter:image"]::attr(content)').get()
            or ""
        ).strip()

        if og_img and not og_img.startswith("http"):
            og_img = urljoin(url, og_img)

        desc = (
            page.css('meta[property="og:description"]::attr(content)').get()
            or page.css('meta[name="description"]::attr(content)').get()
            or ""
        ).strip()

        # Nếu là Wikipedia và chưa có og:image, thử lấy ảnh đầu tiên trong infobox
        if not _is_good_image_url(og_img) and "wikipedia.org" in url:
            inf_img = page.css(".infobox img::attr(src)").get() or ""
            if inf_img.startswith("//"):
                inf_img = "https:" + inf_img
            if _is_good_image_url(inf_img):
                og_img = inf_img

        out: Dict[str, str] = {"website": url}
        if _is_good_image_url(og_img):
            out["image_url"] = og_img
            out["image_credit"] = credit_label
            out["image_match"] = "exact"
        if len(desc) >= 40:
            out["meta_desc"] = desc[:320]
        return key, out
    except Exception:
        return key, {}


def run_scrapling_enrichment(places: List[Dict[str, Any]]) -> Dict[str, Dict[str, str]]:
    """
    Dùng Scrapling Fetcher song song để thu thập og:image & mô tả thực từ:
    - Các trang Wikipedia tiếng Việt về danh thắng Phú Yên
    - Website chính thức của các resort/khách sạn/nhà hàng Phú Yên (từ OFFICIAL_WEBSITES và tag website của OSM)
    """
    tasks: List[Tuple[str, str, str]] = []
    seen_keys = set()

    for pid, url in WIKI_PAGES.items():
        tasks.append((pid, url, "Wikipedia / Wikimedia"))
        seen_keys.add(pid)

    for pid, url in OFFICIAL_WEBSITES.items():
        if pid not in seen_keys:
            tasks.append((pid, url, "Website chính thức"))
            seen_keys.add(pid)

    # Bổ sung website từ các địa điểm OSM Overpass (tối đa 35 site có website rõ ràng)
    osm_web_count = 0
    for p in places:
        if osm_web_count >= 35:
            break
        pid = p.get("id") or p.get("name", "")
        web = (p.get("website") or "").strip()
        if not web or pid in seen_keys:
            continue
        parsed = urlparse(web)
        if parsed.scheme in ("http", "https") and parsed.netloc and "facebook.com" not in parsed.netloc:
            tasks.append((pid, web, "Website chính thức"))
            seen_keys.add(pid)
            osm_web_count += 1

    print(f"[Scrapling] Fetching metadata & real images from {len(tasks)} open web pages...")
    enriched: Dict[str, Dict[str, str]] = {}

    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = [pool.submit(_scrape_single_url, k, u, c) for (k, u, c) in tasks]
        for fut in as_completed(futures):
            k, data = fut.result()
            if data and data.get("image_url"):
                enriched[k] = data

    print(f"[Scrapling] Extracted {len(enriched)} verified og:image / web media entries")
    return enriched
