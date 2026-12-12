# -*- coding: utf-8 -*-
"""
Lõi 3: Quét ảnh thực (CC-BY / Public Domain) từ Wikimedia Commons & Wikipedia API
(PageImages, Commons Search, và Commons Geosearch quanh tọa độ GPS).
"""
import asyncio
import unicodedata
from typing import Any, Dict, List, Optional, Tuple
import aiohttp

USER_AGENT = "DuLichPhuYenBot/2.0 (https://dulichphuyen.netlify.app; du-lich-phu-yen)"

BAD_TITLE_WORDS = (
    ".svg", ".pdf", ".ogg", ".ogv", ".webm", ".tif", ".tiff", "map", "flag",
    "coat_of_arms", "logo", "emblem", "locator", "location", "seal", "signature",
    "portrait", "people", "diagram", "chart", "stamp", "coin",
    "da nang", "da_nang", "đà nẵng", "dragon_bridge", "cau_rong", "cầu rồng",
    "hoi_an", "hội an", "nha_trang", "nha trang", "ha_noi", "hà nội",
    "sai_gon", "ho_chi_minh", "da_lat", "đà lạt", "phu_quoc", "vung_tau",
    "halong", "ha_long", "hue_", "sa_pa", "quy_nhon", "quy nhơn",
)

# Từ khóa tìm ảnh thực chuẩn xác cho các địa danh & đặc sản Phú Yên trên Wikimedia Commons / Wikipedia
EXACT_QUERY_MAP: Dict[str, str] = {
    "TQ01": "Tháp Nghinh Phong Tuy Hòa",
    "TQ02": "Ghềnh Đá Đĩa Phú Yên",
    "TQ03": "Tháp Nhạn Tuy Hòa",
    "TQ04": "Bãi Xép Phú Yên",
    "TQ05": "Mũi Đại Lãnh Phú Yên",
    "TQ06": "Bãi Môn Phú Yên",
    "TQ07": "Vịnh Vũng Rô Phú Yên",
    "TQ08": "Chùa Thanh Lương Phú Yên",
    "TQ09": "Hải đăng Gành Đèn Phú Yên",
    "TQ10": "Nhà thờ Mằng Lăng Phú Yên",
    "TQ11": "Đầm Ô Loan Phú Yên",
    "TQ12": "Hòn Yến Phú Yên",
    "TQ13": "Cầu gỗ Ông Cọp Phú Yên",
    "TQ14": "Vịnh Xuân Đài Phú Yên",
    "TQ15": "Nhất Tự Sơn Phú Yên",
    "TQ16": "Cao nguyên Vân Hòa Phú Yên",
    "TQ17": "Xóm Rớ Tuy Hòa Phú Yên",
    "TQ18": "Sông Đà Rằng Tuy Hòa",
    "TQ19": "Bảo tàng Phú Yên Tuy Hòa",
    "TQ21": "Hòn Nưa Phú Yên",
    "TQ22": "Cù lao Mái Nhà Phú Yên",
    "TQ24": "Đập Đồng Cam Phú Yên",
    "TQ25": "Bãi biển Tuy Hòa Phú Yên",
    "AC01": "Tuy Hòa beach Phu Yen",
    "AC08": "Bãi Xép Phú Yên",
    "AC12": "Hòn Yến Phú Yên",
    "AC13": "Mũi Đại Lãnh Phú Yên",
    "AC14": "Vịnh Vũng Rô Phú Yên",
    "EX_TQ01": "Núi Đá Bia Phú Yên",
    "EX_TQ02": "Đèo Cả Phú Yên",
}

# Bộ ảnh thực khu vực / đặc sản trên Wikimedia Commons để fallback cho điểm địa phương chưa có ảnh riêng
AREA_PHOTO_QUERIES: Dict[str, str] = {
    "TP. Tuy Hòa": "Tuy Hòa beach Phu Yen",
    "Huyện Tuy An": "Gành Đá Đĩa Phu Yen",
    "TX. Sông Cầu": "Vịnh Xuân Đài Phu Yen",
    "TX. Đông Hòa": "Vũng Rô Phu Yen",
    "Huyện Sơn Hòa": "Phú Yên mountain",
    "Huyện Tây Hòa": "Đập Đồng Cam Phu Yen",
    "Huyện Phú Hòa": "Sông Ba Phú Yên",
    "Huyện Sông Hinh": "Sông Hinh Phú Yên",
    "Huyện Đồng Xuân": "Phú Yên countryside",
    "food_seafood": "Vietnamese seafood grilled",
    "food_chicken_rice": "Cơm gà Hội An",
    "food_banh_xeo": "Bánh xèo Vietnam",
    "food_banh_canh": "Bánh canh Vietnam",
    "food_banh_beo": "Bánh bèo Vietnam",
    "food_banh_hoi": "Bánh hỏi Vietnam",
    "food_tuna": "Tuna sashimi Vietnam",
    "cafe_vn": "Vietnamese iced coffee",
    "resort_beach": "Vietnam beach resort pool",
    "nightlife_beach": "Tuy Hòa night",
}


def _is_valid_commons_file(title: str, width: int = 800, height: int = 500) -> bool:
    low = title.lower()
    if any(b in low for b in BAD_TITLE_WORDS):
        return False
    if not low.endswith((".jpg", ".jpeg", ".png", ".webp")):
        return False
    if width and height and (width < 400 or height < 250):
        return False
    return True


async def _wiki_pageimage(session: aiohttp.ClientSession, query: str, lang: str = "vi") -> Optional[Tuple[str, str]]:
    url = f"https://{lang}.wikipedia.org/w/api.php"
    params = {
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrsearch": query,
        "gsrlimit": 3,
        "prop": "pageimages",
        "piprop": "thumbnail|original",
        "pithumbsize": 900,
    }
    try:
        async with session.get(url, params=params, timeout=aiohttp.ClientTimeout(total=12)) as r:
            if r.status != 200:
                return None
            data = await r.json()
            pages = list((data.get("query") or {}).get("pages", {}).values())
            pages.sort(key=lambda p: p.get("index", 99))
            for pg in pages:
                pg_title = (pg.get("title") or "").lower()
                if any(b in pg_title for b in BAD_TITLE_WORDS):
                    continue
                thumb = (pg.get("thumbnail") or {}).get("source", "")
                if thumb and not any(b in thumb.lower() for b in BAD_TITLE_WORDS):
                    return thumb, f"Wikipedia ({lang.upper()})"
    except Exception:
        return None
    return None


async def _commons_search(session: aiohttp.ClientSession, query: str) -> Optional[Tuple[str, str]]:
    url = "https://commons.wikimedia.org/w/api.php"
    params = {
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrsearch": f"filetype:bitmap {query}",
        "gsrnamespace": 6,
        "gsrlimit": 6,
        "prop": "imageinfo",
        "iiprop": "url|size|mime",
        "iiurlwidth": 900,
    }
    try:
        async with session.get(url, params=params, timeout=aiohttp.ClientTimeout(total=12)) as r:
            if r.status != 200:
                return None
            data = await r.json()
            pages = list((data.get("query") or {}).get("pages", {}).values())
            pages.sort(key=lambda p: p.get("index", 99))
            for pg in pages:
                title = pg.get("title", "")
                infos = pg.get("imageinfo") or []
                if not infos:
                    continue
                info = infos[0]
                w = info.get("width", 0)
                h = info.get("height", 0)
                if not _is_valid_commons_file(title, w, h):
                    continue
                thumb_url = info.get("thumburl") or info.get("url") or ""
                if thumb_url:
                    return thumb_url, "Wikimedia Commons"
    except Exception:
        return None
    return None


async def _commons_geosearch(session: aiohttp.ClientSession, lat: float, lng: float, radius: int = 1200) -> Optional[Tuple[str, str]]:
    url = "https://commons.wikimedia.org/w/api.php"
    params = {
        "action": "query",
        "format": "json",
        "generator": "geosearch",
        "ggscoord": f"{lat}|{lng}",
        "ggsradius": radius,
        "ggsnamespace": 6,
        "ggslimit": 6,
        "prop": "imageinfo",
        "iiprop": "url|size|mime",
        "iiurlwidth": 900,
    }
    try:
        async with session.get(url, params=params, timeout=aiohttp.ClientTimeout(total=12)) as r:
            if r.status != 200:
                return None
            data = await r.json()
            pages = list((data.get("query") or {}).get("pages", {}).values())
            for pg in pages:
                title = pg.get("title", "")
                infos = pg.get("imageinfo") or []
                if not infos:
                    continue
                info = infos[0]
                if not _is_valid_commons_file(title, info.get("width", 0), info.get("height", 0)):
                    continue
                thumb_url = info.get("thumburl") or info.get("url") or ""
                if thumb_url:
                    return thumb_url, "Wikimedia Commons (GPS)"
    except Exception:
        return None
    return None


def _pick_area_key(place: Dict[str, Any]) -> str:
    cat = place.get("category", "")
    name_low = place.get("name", "").lower()
    sub_low = place.get("subcategory", "").lower()
    dist = place.get("district", "TP. Tuy Hòa")

    if cat == "Nhà hàng / Quán ăn":
        if "cá ngừ" in name_low or "cá ngừ" in sub_low:
            return "food_tuna"
        if "cơm gà" in name_low:
            return "food_chicken_rice"
        if "bánh xèo" in name_low:
            return "food_banh_xeo"
        if "bánh canh" in name_low:
            return "food_banh_canh"
        if "bánh bèo" in name_low:
            return "food_banh_beo"
        if "bánh hỏi" in name_low:
            return "food_banh_hoi"
        return "food_seafood"
    if cat == "Cà phê":
        return "cafe_vn"
    if cat == "Khách sạn / Resort":
        return "resort_beach"
    if cat == "Ăn chơi & Giải trí":
        return "nightlife_beach"
    return dist if dist in AREA_PHOTO_QUERIES else "TP. Tuy Hòa"


async def enrich_wikimedia_photos(places: List[Dict[str, Any]]) -> Dict[str, Dict[str, str]]:
    """
    Trả về dict[place_id] = {image_url, image_credit, image_match}
    """
    sem = asyncio.Semaphore(6)
    headers = {"User-Agent": USER_AGENT}
    results: Dict[str, Dict[str, str]] = {}

    async with aiohttp.ClientSession(headers=headers) as session:
        # 1. Tải sẵn bộ ảnh khu vực & đặc sản từ Wikimedia Commons
        area_cache: Dict[str, Tuple[str, str]] = {}

        async def fetch_area(k: str, q: str):
            async with sem:
                hit = await _commons_search(session, q)
                if not hit:
                    hit = await _wiki_pageimage(session, q, "vi")
                if hit:
                    area_cache[k] = hit

        await asyncio.gather(*(fetch_area(k, q) for k, q in AREA_PHOTO_QUERIES.items()))
        print(f"[Wikimedia] Loaded {len(area_cache)}/{len(AREA_PHOTO_QUERIES)} area/specialty reference photos")

        # 2. Tìm ảnh chính xác (exact) cho các địa điểm nổi bật (đặc biệt Điểm tham quan, Ăn chơi, Resort/KS lớn, chưa có ảnh từ Scrapling)
        async def fetch_for_place(p: Dict[str, Any]):
            pid = p["id"]
            if p.get("image_url"):
                return

            async with sem:
                hit = None
                # Ưu tiên query ánh xạ chính xác
                if pid in EXACT_QUERY_MAP:
                    q = EXACT_QUERY_MAP[pid]
                    hit = await _commons_search(session, q) or await _wiki_pageimage(session, q, "vi")
                elif p.get("category") in {"Điểm tham quan", "Ăn chơi & Giải trí"}:
                    q = f"{p['name']} Phú Yên"
                    hit = await _commons_search(session, q)
                    if not hit:
                        hit = await _wiki_pageimage(session, q, "vi")
                    if not hit:
                        hit = await _commons_geosearch(session, p["lat"], p["lng"], radius=1200)
                elif p.get("source") in {"curated", "seed_expansion"} and p.get("category") == "Khách sạn / Resort":
                    q = f"{p['name']} Phu Yen"
                    hit = await _commons_search(session, q)

                if hit:
                    results[pid] = {
                        "image_url": hit[0],
                        "image_credit": hit[1],
                        "image_match": "exact",
                    }
                    return

                # Fallback ảnh khu vực / đặc sản thực từ Wikimedia Commons
                area_key = _pick_area_key(p)
                if area_key in area_cache:
                    results[pid] = {
                        "image_url": area_cache[area_key][0],
                        "image_credit": area_cache[area_key][1],
                        "image_match": "area",
                    }

        await asyncio.gather(*(fetch_for_place(p) for p in places))

    exact_cnt = sum(1 for v in results.values() if v.get("image_match") == "exact")
    area_cnt = sum(1 for v in results.values() if v.get("image_match") == "area")
    print(f"[Wikimedia] Matched {exact_cnt} exact photos + {area_cnt} area/specialty photos")
    return results
