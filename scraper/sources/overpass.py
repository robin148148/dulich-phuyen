# -*- coding: utf-8 -*-
"""
Lõi 1: Quét dữ liệu POI thực tế toàn tỉnh Phú Yên từ OpenStreetMap Overpass API.
Hỗ trợ xoay vòng nhiều mirror và lọc dữ liệu rác.
"""
import json
import time
import urllib.parse
import urllib.request
from typing import Any, Dict, List

OVERPASS_MIRRORS = [
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://lz4.overpass-api.de/api/interpreter",
]

# Bounding box toàn tỉnh Phú Yên (nam, tây, bắc, đông)
PHUYEN_BBOX = (12.76, 108.70, 13.66, 109.48)

GENERIC_BAD_NAMES = {
    "quán ăn", "quan an", "nhà hàng", "nha hang", "cafe", "coffee", "cà phê", "ca phe",
    "khách sạn", "khach san", "hotel", "nhà nghỉ", "nha nghi", "motel", "homestay",
    "bar", "pub", "karaoke", "bãi biển", "bai bien", "chùa", "chua", "nhà thờ", "nha tho",
    "công viên", "cong vien", "chợ", "cho", "quán cà phê", "quan ca phe", "quán nước",
    "atm", "ngân hàng", "ubnd", "trường", "bệnh viện", "trạm y tế", "công an", "bưu điện",
}

EXCLUDE_KEYWORDS = [
    "ubnd", "ủy ban", "công an", "bệnh viện", "trạm y tế", "phòng khám", "nhà thuốc",
    "ngân hàng", "agribank", "vietcombank", "bidv", "vietinbank", "sacombank", "atm",
    "trường tiểu học", "trường thcs", "trường thpt", "trường mầm non", "đại học",
    "cây xăng", "petrolimex", "xăng dầu", "gara", "sửa xe", "tiệm vàng", "cầm đồ",
    "bưu cục", "điện lực", "chi cục thuế", "kho bạc", "tòa án", "viện kiểm sát",
    "nghĩa trang", "nhà tang lễ", "tạp hóa", "siêu thị mini", "bách hóa xanh", "winmart",
    "điện máy xanh", "thế giới di động", "fpt shop", "cellphones",
]


def _classify_osm_tags(tags: Dict[str, str]):
    tourism = tags.get("tourism", "")
    amenity = tags.get("amenity", "")
    natural = tags.get("natural", "")
    historic = tags.get("historic", "")
    leisure = tags.get("leisure", "")
    name_low = tags.get("name", "").lower()

    # 1. Khách sạn / Resort
    if tourism in {"hotel", "resort", "guest_house", "hostel", "motel", "chalet"} or leisure == "resort":
        sub_map = {
            "resort": "Resort nghỉ dưỡng",
            "hotel": "Khách sạn",
            "guest_house": "Homestay / Nhà nghỉ",
            "hostel": "Hostel / Lưu trú tiết kiệm",
            "motel": "Nhà nghỉ",
            "chalet": "Bungalow / Farmstay",
        }
        return "Khách sạn / Resort", sub_map.get(tourism, "Cơ sở lưu trú")

    # 2. Ăn chơi & Giải trí
    if (
        amenity in {"bar", "pub", "nightclub", "cinema", "karaoke_box", "theatre", "marketplace"}
        or leisure in {"park", "water_park", "marina", "beach_resort"}
        or any(k in name_low for k in ["bar", "pub", "lounge", "club", "karaoke", "chợ đêm", "phố đi bộ", "quảng trường", "rạp", "khu vui chơi", "cắm trại", "camping"])
    ):
        if amenity in {"bar", "pub", "nightclub"} or any(k in name_low for k in ["bar", "pub", "lounge", "club"]):
            return "Ăn chơi & Giải trí", "Bar / Pub & Nightlife"
        if amenity == "karaoke_box" or "karaoke" in name_low:
            return "Ăn chơi & Giải trí", "Karaoke & Giải trí"
        if amenity in {"cinema", "theatre"} or "rạp" in name_low:
            return "Ăn chơi & Giải trí", "Rạp chiếu phim / Nghệ thuật"
        if amenity == "marketplace" or "chợ" in name_low:
            return "Ăn chơi & Giải trí", "Chợ địa phương / Mua sắm"
        if leisure == "park" or "công viên" in name_low or "quảng trường" in name_low:
            return "Ăn chơi & Giải trí", "Công viên / Quảng trường dạo chơi"
        return "Ăn chơi & Giải trí", "Khu vui chơi & Trải nghiệm"

    # 3. Cà phê
    if amenity in {"cafe", "ice_cream"} or any(k in name_low for k in ["coffee", "cafe", "cà phê", "trà sữa", "tea"]):
        sub = "Quán kem & Trà" if amenity == "ice_cream" else "Quán cà phê & Thức uống"
        return "Cà phê", sub

    # 4. Nhà hàng / Quán ăn
    if amenity in {"restaurant", "fast_food", "food_court", "biergarten"}:
        cuisine = tags.get("cuisine", "")
        if "seafood" in cuisine or "hải sản" in name_low:
            return "Nhà hàng / Quán ăn", "Nhà hàng hải sản"
        if amenity == "biergarten" or "nhậu" in name_low or "bia" in name_low:
            return "Nhà hàng / Quán ăn", "Quán nhậu & Ẩm thực địa phương"
        return "Nhà hàng / Quán ăn", "Nhà hàng / Quán ăn đặc sản"

    # 5. Điểm tham quan
    if (
        tourism in {"attraction", "viewpoint", "museum", "theme_park", "artwork", "camp_site", "picnic_site"}
        or natural in {"beach", "waterfall", "peak", "bay", "cape", "cliff", "spring"}
        or historic in {"monument", "memorial", "ruins", "castle", "archaeological_site"}
    ):
        if natural == "beach" or "bãi " in name_low:
            return "Điểm tham quan", "Bãi biển tự nhiên"
        if natural == "waterfall" or "thác " in name_low or "vực " in name_low:
            return "Điểm tham quan", "Thác suối & Sinh thái"
        if natural in {"bay", "cape", "cliff"} or "vịnh " in name_low or "mũi " in name_low or "gành " in name_low:
            return "Điểm tham quan", "Thắng cảnh biển đảo"
        if tourism == "museum" or "bảo tàng" in name_low:
            return "Điểm tham quan", "Bảo tàng & Văn hóa"
        if historic:
            return "Điểm tham quan", "Di tích lịch sử - văn hóa"
        return "Điểm tham quan", "Điểm tham quan & Check-in"

    if amenity == "place_of_worship":
        if any(k in name_low for k in ["chùa", "nhà thờ", "thiền viện", "đền", "miếu"]):
            return "Điểm tham quan", "Điểm du lịch tâm linh"

    return None, None


def _build_address(tags: Dict[str, str]) -> str:
    parts = []
    for k in ("addr:housenumber", "addr:street", "addr:subdistrict", "addr:ward", "addr:district", "addr:city"):
        v = tags.get(k)
        if v and v not in parts:
            parts.append(v)
    if parts:
        return ", ".join(parts)
    if tags.get("addr:full"):
        return tags["addr:full"]
    return "Tỉnh Phú Yên"


def _build_query() -> str:
    s, w, n, e = PHUYEN_BBOX
    bbox = f"{s},{w},{n},{e}"
    return f"""
[out:json][timeout:55];
(
  node["name"]["tourism"~"^(attraction|viewpoint|museum|theme_park|artwork|camp_site|picnic_site|hotel|resort|guest_house|hostel|motel|chalet)$"]({bbox});
  way["name"]["tourism"~"^(attraction|viewpoint|museum|theme_park|artwork|camp_site|picnic_site|hotel|resort|guest_house|hostel|motel|chalet)$"]({bbox});
  node["name"]["amenity"~"^(restaurant|fast_food|food_court|biergarten|cafe|ice_cream|bar|pub|nightclub|cinema|karaoke_box|theatre|marketplace)$"]({bbox});
  way["name"]["amenity"~"^(restaurant|fast_food|food_court|biergarten|cafe|ice_cream|bar|pub|nightclub|cinema|karaoke_box|theatre|marketplace)$"]({bbox});
  node["name"]["natural"~"^(beach|waterfall|peak|bay|cape|spring)$"]({bbox});
  way["name"]["natural"~"^(beach|waterfall|bay|cape)$"]({bbox});
  node["name"]["historic"~"^(monument|memorial|ruins|castle|archaeological_site)$"]({bbox});
  way["name"]["historic"~"^(monument|memorial|ruins|castle|archaeological_site)$"]({bbox});
  node["name"]["leisure"~"^(park|water_park|marina|beach_resort|resort)$"]({bbox});
  way["name"]["leisure"~"^(park|water_park|marina|beach_resort|resort)$"]({bbox});
);
out center;
""".strip()


def fetch_overpass_pois(max_items: int = 260) -> List[Dict[str, Any]]:
    query = _build_query()
    data_bytes = urllib.parse.urlencode({"data": query}).encode("utf-8")
    raw_json = None

    for endpoint in OVERPASS_MIRRORS:
        for attempt in range(2):
            try:
                req = urllib.request.Request(
                    endpoint,
                    data=data_bytes,
                    headers={
                        "User-Agent": "DuLichPhuYenScraper/2.0 (https://dulichphuyen.netlify.app)",
                    },
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=65) as resp:
                    if resp.status == 200:
                        parsed = json.loads(resp.read().decode("utf-8"))
                        els = parsed.get("elements") or []
                        print(f"[Overpass] Response from {endpoint}: {len(els)} raw elements")
                        if len(els) > 0:
                            raw_json = parsed
                            break
                        time.sleep(2)
            except Exception as exc:
                print(f"[Overpass] Mirror {endpoint} attempt {attempt + 1} failed: {exc}")
                time.sleep(2)
        if raw_json is not None:
            break

    cache_path = __file__.replace("sources\\overpass.py", "cache_overpass.json").replace("sources/overpass.py", "cache_overpass.json")
    if not raw_json:
        try:
            with open(cache_path, "r", encoding="utf-8") as cf:
                cached = json.load(cf)
                if cached:
                    print(f"[Overpass] Mirrors busy; loaded {len(cached)} cached POIs from cache_overpass.json")
                    return cached[:max_items]
        except Exception:
            pass
        print("[Overpass] All mirrors failed and no cache available; continuing with other sources.")
        return []

    results: List[Dict[str, Any]] = []
    seen_names = set()

    for el in raw_json.get("elements", []):
        tags = el.get("tags") or {}
        name = (tags.get("name") or "").strip()
        if len(name) < 3:
            continue
        name_low = name.lower()
        if name_low in GENERIC_BAD_NAMES:
            continue
        if any(bad in name_low for bad in EXCLUDE_KEYWORDS):
            continue

        lat = el.get("lat")
        lng = el.get("lon")
        if lat is None or lng is None:
            center = el.get("center") or {}
            lat = center.get("lat")
            lng = center.get("lon")
        if lat is None or lng is None:
            continue

        # Lọc tọa độ gọn trong phạm vi Phú Yên
        if not (PHUYEN_BBOX[0] <= lat <= PHUYEN_BBOX[2] and PHUYEN_BBOX[1] <= lng <= PHUYEN_BBOX[3]):
            continue
        # Loại vùng Quy Nhơn (Bình Định) góc Đông Bắc hoặc Vân Phong (Khánh Hòa) góc Đông Nam nếu lọt bbox
        if lat > 13.63 and lng > 109.25:
            continue
        if lat < 12.80 and lng > 109.32:
            continue

        category, subcategory = _classify_osm_tags(tags)
        if not category:
            continue

        norm_key = (name_low, round(lat, 3), round(lng, 3))
        if norm_key in seen_names:
            continue
        seen_names.add(norm_key)

        phone = (tags.get("phone") or tags.get("contact:phone") or "Đang cập nhật").strip()
        hours = (tags.get("opening_hours") or "").strip()
        website = (tags.get("website") or tags.get("contact:website") or tags.get("url") or "").strip()
        osm_image = (tags.get("image") or "").strip()
        wikipedia = (tags.get("wikipedia") or "").strip()

        # Ưu tiên giữ các POI có thông tin giàu hơn (có SĐT, giờ mở cửa, website, wikipedia hoặc thắng cảnh/ăn chơi)
        richness = 0
        if phone != "Đang cập nhật":
            richness += 2
        if hours:
            richness += 2
        if website:
            richness += 2
        if wikipedia or osm_image:
            richness += 3
        if tags.get("addr:street"):
            richness += 1
        if category in {"Điểm tham quan", "Ăn chơi & Giải trí"}:
            richness += 2

        results.append({
            "name": name,
            "category": category,
            "subcategory": subcategory,
            "address": _build_address(tags),
            "lat": round(float(lat), 6),
            "lng": round(float(lng), 6),
            "phone": phone,
            "hours": hours,
            "website": website,
            "wikipedia": wikipedia,
            "image_url": osm_image if osm_image.startswith("http") else "",
            "source": "osm_overpass",
            "_richness": richness,
        })

    # Sắp xếp ưu tiên các điểm giàu thông tin & cân đối danh mục
    results.sort(key=lambda x: (-x["_richness"], x["name"]))
    selected = results[:max_items]
    for item in selected:
        item.pop("_richness", None)

    print(f"[Overpass] Filtered & selected {len(selected)} clean POIs in Phú Yên")
    if selected:
        try:
            with open(cache_path, "w", encoding="utf-8") as cf:
                json.dump(selected, cf, ensure_ascii=False, indent=2)
        except Exception:
            pass
    return selected
