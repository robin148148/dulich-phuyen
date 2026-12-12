# Phú Yên Atlas — Bản Đồ Du Lịch, Ăn Chơi & Ẩm Thực Toàn Tỉnh Phú Yên

Ứng dụng bản đồ du lịch tương tác chuẩn **Mobile-First**, bao phủ đủ **9 huyện / thị xã / thành phố** của Phú Yên (*TP. Tuy Hòa, Huyện Tuy An, TX. Sông Cầu, TX. Đông Hòa, Huyện Sơn Hòa, Huyện Tây Hòa, Huyện Phú Hòa, Huyện Sông Hinh, Huyện Đồng Xuân*) với **5 danh mục**:

1. **Điểm tham quan** (Thắng cảnh, biển đảo, thác suối, di tích, check-in)
2. **Ăn chơi & Giải trí** (Sky Bar, Beach Club, Pub, Chợ đêm, Phố đi bộ, Cắm trại, Chèo SUP, Lặn san hô)
3. **Nhà hàng / Quán ăn** (Hải sản, đặc sản xứ Nẫu, ăn vặt bản địa)
4. **Cà phê** (Rooftop, view biển, specialty, cao nguyên Vân Hòa)
5. **Khách sạn / Resort** (Resort 5*, boutique hotel, homestay làng chài)

## Kiến trúc hệ thống thu thập dữ liệu đa lõi (`scraper/`)

- **Lõi 1 — OpenStreetMap Overpass API (`scraper/sources/overpass.py`)**: Quét POI thực tế toàn bounding box Phú Yên, tự động xoay vòng 3 mirror server, lọc rác và trích xuất tọa độ GPS, SĐT, giờ mở cửa, website.
- **Lõi 2 — Scrapling Web Fetcher (`scraper/sources/scrapling_web.py`)**: Sử dụng `scrapling.fetchers.Fetcher` thu thập `og:image` và mô tả thực từ các trang Wikipedia tiếng Việt và website chính thức của các resort/khách sạn/nhà hàng Phú Yên.
- **Lõi 3 — Wikimedia Commons & Wikipedia Image API (`scraper/sources/wikimedia.py`)**: Tìm ảnh thực (PageImages, Commons Search, Geosearch GPS) độ phân giải cao, bản quyền mở.
- **Lõi 4 — Enricher & Image Verifier (`scraper/enricher.py`)**: Hợp nhất với 100 địa điểm gốc (`scraper/base_100.json`) + danh sách mở rộng (`scraper/seed_expansion.py`), khử trùng lặp bằng Haversine + tên chuẩn hóa không dấu, biên tập thông tin du lịch hấp dẫn (`tagline`, `highlights`, `must_try`, `best_time`, `tags`), và **kiểm chứng HTTP 200 song song** cho toàn bộ URL ảnh.

## Chạy cào & làm mới dữ liệu cục bộ

```bash
pip install -r scraper/requirements.txt
python scraper/run_pipeline.py
```

Kết quả được ghi ra:
- `data/places.json` — Kho dữ liệu chuẩn duy nhất (Single Source of Truth)
- `data/places.js` — Bundle JS tự sinh giúp mở trực tiếp `index.html` offline (`file://`) không bị lỗi CORS
- `data/scrape_report.json` — Báo cáo thống kê nguồn dữ liệu & ảnh thực

## Tự động hóa bằng GitHub Actions

Workflow `.github/workflows/scrape-phuyen.yml` được cấu hình sẵn để:
- Chạy tự động mỗi tuần vào **02:00 UTC thứ Hai** (`cron: '0 2 * * 1'`)
- Cho phép bấm chạy thủ công bất cứ lúc nào tại tab **Actions → Auto-Scrape & Enrich Phu Yen Travel Data → Run workflow**
- Tự động kiểm định chất lượng dữ liệu và commit `data/places.json`, `data/places.js`, `data/scrape_report.json` về nhánh chính.

## Deploy nhanh (Static Hosting)

Dự án là static site thuần (HTML/CSS/JS + JSON), không cần build step — đẩy trực tiếp thư mục gốc lên bất kỳ nền tảng nào:
- **Netlify:** Kết nối GitHub repo (Publish directory: `.`, không cần build command) hoặc kéo thả thư mục.
- **Cloudflare Pages:** Kết nối GitHub repo (Build output directory: `.`).
- **Firebase Hosting:** `firebase init hosting` (public directory: `.`) rồi `npx -y firebase-tools@latest deploy --only hosting`.
