# Phú Yên Atlas — Bản Đồ Du Lịch, Ăn Chơi, Ẩm Thực & Thời Tiết Toàn Tỉnh Phú Yên

Ứng dụng bản đồ du lịch tương tác chuẩn **Mobile-First**, bao phủ **360+ địa điểm** trên đủ **9 huyện / thị xã / thành phố** của Phú Yên (*TP. Tuy Hòa, Huyện Tuy An, TX. Sông Cầu, TX. Đông Hòa, Huyện Sơn Hòa, Huyện Tây Hòa, Huyện Phú Hòa, Huyện Sông Hinh, Huyện Đồng Xuân*) với **5 danh mục**:

1. **Điểm tham quan** (Thắng cảnh, biển đảo, thác suối, di tích, check-in)
2. **Ăn chơi & Giải trí** (Sky Bar, Beach Club, Pub, Chợ đêm, Phố đi bộ, Cắm trại, Chèo SUP, Lặn san hô)
3. **Nhà hàng / Quán ăn** (Hải sản, đặc sản xứ Nẫu, ăn vặt bản địa)
4. **Cà phê** (Rooftop, view biển, specialty, cao nguyên Vân Hòa)
5. **Khách sạn / Resort** (Resort 5*, boutique hotel, homestay làng chài)

## Địa chỉ trực tuyến

| Vai trò | Nền tảng | Đường dẫn HTTPS |
| :--- | :--- | :--- |
| **Chính (Tự cập nhật qua GitHub Actions)** | GitHub Pages | https://robin148148.github.io/dulich-phuyen/ |
| **Dự phòng 1** | Cloudflare Pages | https://dulich-phuyen.pages.dev/ |
| **Dự phòng 2** | Firebase Hosting | https://dulich-phuyen.web.app/ |

## Tính năng nổi bật

- **Bản đồ đa lớp & MarkerCluster:** 5 lớp bản đồ nền (Google Đường phố, Google Vệ tinh Hybrid, Google Địa hình, CartoDB, OpenStreetMap) tích hợp gom cụm thông minh.
- **Thời tiết thời gian thực & Radar mưa Windy theo tọa độ:** Tự động truy vấn nhiệt độ (°C), trạng thái **Không mưa / Đang có mưa**, độ ẩm, tốc độ gió và khả năng mưa (Open-Meteo ECMWF/GFS) tại đúng tọa độ `(lat, lng)` địa điểm đang xem, kèm bản đồ **Radar mưa Windy (`Rain, thunder`)** nhúng trực tiếp.
- **Trải nghiệm di động (Mobile-First):** Carousel thẻ ảnh trượt ngang đáy bản đồ, Bottom Sheet vuốt tay kèm ảnh thực 16:9, Lightbox phóng to ảnh, tìm kiếm tiếng Việt không dấu, định vị GPS tính khoảng cách km, lưu Yêu thích (`localStorage`), chia sẻ deep-link (`#place=ID`) và xuất động **CSV / GeoJSON / JSON**.

## Kiến trúc hệ thống thu thập dữ liệu đa lõi (`scraper/`)

- **Lõi 1 — OpenStreetMap Overpass API (`scraper/sources/overpass.py`)**: Quét POI thực tế toàn bounding box Phú Yên (4 mirror xoay vòng + `cache_overpass.json` chống mất dữ liệu khi server bận).
- **Lõi 2 — Scrapling Web Fetcher (`scraper/sources/scrapling_web.py`)**: Dùng `scrapling.fetchers.Fetcher` thu thập `og:image` và mô tả thực từ Wikipedia tiếng Việt và website chính thức các resort/khách sạn/nhà hàng Phú Yên.
- **Lõi 3 — Wikimedia Commons & Wikipedia Image API (`scraper/sources/wikimedia.py`)**: Tìm ảnh thực (PageImages, Commons Search, Geosearch GPS) độ phân giải cao, bản quyền mở.
- **Lõi 4 — Enricher & Image Verifier (`scraper/enricher.py`)**: Hợp nhất với 100 địa điểm gốc (`scraper/base_100.json`) + danh sách mở rộng (`scraper/seed_expansion.py`), khử trùng lặp (Haversine + tên không dấu), biên tập nội dung du lịch hấp dẫn và kiểm chứng HTTP 200 song song cho toàn bộ URL ảnh.

## Chạy cào & làm mới dữ liệu cục bộ

```bash
pip install -r scraper/requirements.txt
python scraper/run_pipeline.py
```

Kết quả xuất ra:
- `data/places.json` — Nguồn dữ liệu chuẩn duy nhất (Single Source of Truth)
- `data/places.js` — Bundle JS tự sinh giúp mở trực tiếp `index.html` offline (`file://`)
- `data/scrape_report.json` — Báo cáo thống kê nguồn dữ liệu & ảnh thực

## Tự động hóa bằng GitHub Actions

Workflow `.github/workflows/scrape-phuyen.yml` tự động:
- Chạy định kỳ mỗi tuần vào **02:00 UTC thứ Hai** (`cron: '0 2 * * 1'`) hoặc bấm chạy tay tại tab **Actions → Auto-Scrape & Enrich Phu Yen Travel Data → Run workflow**.
- Kiểm định chất lượng dữ liệu và tự động commit cập nhật `data/places.json`, `data/places.js`, `data/scrape_report.json` lên nhánh `main` (tự động xuất bản lại lên GitHub Pages).

## Cập nhật nhanh bản dự phòng Firebase Hosting

Cấu hình đã có sẵn trong `firebase.json` và `.firebaserc`:

```bash
npx -y firebase-tools@latest deploy --only hosting
```
