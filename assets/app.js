/* ==========================================================================
   Phú Yên Atlas — Interactive Map & Mobile-First Travel Experience
   ========================================================================== */
(function () {
  'use strict';

  const FAV_STORAGE_KEY = 'phuyen_atlas_favorites_v2';

  const CAT_META = {
    'Điểm tham quan': { key: 'tq', short: 'Thắng cảnh', color: '#0E7490', gradient: 'linear-gradient(135deg, #0B3D4C, #0E7490)' },
    'Ăn chơi & Giải trí': { key: 'ac', short: 'Ăn chơi', color: '#BE185D', gradient: 'linear-gradient(135deg, #831843, #BE185D)' },
    'Nhà hàng / Quán ăn': { key: 'nh', short: 'Ẩm thực', color: '#C2410C', gradient: 'linear-gradient(135deg, #7C2D12, #C2410C)' },
    'Cà phê': { key: 'cf', short: 'Cà phê', color: '#6D28D9', gradient: 'linear-gradient(135deg, #4C1D95, #6D28D9)' },
    'Khách sạn / Resort': { key: 'ks', short: 'Lưu trú', color: '#047857', gradient: 'linear-gradient(135deg, #064E3B, #047857)' },
  };

  const CAT_SVG = {
    tq: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>',
    ac: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    nh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
    cf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
    ks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M2 16h20"/></svg>',
  };

  const WEATHER_SVG = {
    sun: '<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon: '<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    cloud: '<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
    rain: '<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/></svg>',
    storm: '<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973"/><path d="m13 12-3 5h4l-3 5"/></svg>',
  };

  const WEATHER_CACHE_TTL = 10 * 60 * 1000; // 10 minutes
  const weatherCache = new Map();

  // App State
  let allPlaces = [];
  let filteredPlaces = [];
  let scrapeMeta = null;
  let state = {
    category: 'ALL',
    district: 'ALL',
    sort: 'featured',
    search: '',
    exactPhotoOnly: false,
    favoritesOnly: false,
    selectedId: null,
    activeLayer: 'googleStreets',
    mobileView: 'map', // map | list | fav
  };
  let userPos = null;
  let favorites = loadFavorites();

  // Map references
  let map = null;
  let clusterGroup = null;
  let baseLayers = {};
  let markerById = new Map();
  let userLocationMarker = null;

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function loadFavorites() {
    try {
      const raw = localStorage.getItem(FAV_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify([...favorites]));
    } catch { /* ignore */ }
    updateFavCounts();
  }

  function updateFavCounts() {
    const n = favorites.size;
    $('desktopFavCount').textContent = n;
    $('mobileFavCount').textContent = n;
  }

  function stripVietnamese(str) {
    if (!str) return '';
    return str
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDistance(p) {
    if (!userPos) return '';
    const km = haversineKm(userPos.lat, userPos.lng, p.lat, p.lng);
    return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
  }

  function getCatMeta(category) {
    return CAT_META[category] || CAT_META['Điểm tham quan'];
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function buildFallbackHtml(p) {
    const meta = getCatMeta(p.category);
    return `<div class="media-fallback" style="background:${meta.gradient}">
      <span style="width:28px;height:28px;display:inline-flex;">${CAT_SVG[meta.key]}</span>
      <span class="media-fallback-label">${escapeHtml(p.district)}</span>
    </div>`;
  }

  function buildImageTag(p, extraAttrs = '') {
    if (!p.image_url) return buildFallbackHtml(p);
    const meta = getCatMeta(p.category);
    const fallbackEncoded = encodeURIComponent(buildFallbackHtml(p));
    return `<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" ${extraAttrs} onerror="this.outerHTML=decodeURIComponent('${fallbackEncoded}')">`;
  }

  // ========================================================================
  // Real-Time Weather (Open-Meteo ECMWF/GFS) & Windy Rain Radar
  // ========================================================================
  function buildWindyUrl(lat, lng, zoom = 11) {
    return `https://www.windy.com/-Rain-thunder-rain?rain,${Number(lat).toFixed(4)},${Number(lng).toFixed(4)},${zoom}`;
  }

  function buildWindyEmbedUrl(lat, lng) {
    const la = Number(lat).toFixed(4);
    const lo = Number(lng).toFixed(4);
    return `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=km%2Fh&zoom=10&overlay=rain&product=ecmwf&level=surface&lat=${la}&lon=${lo}&detailLat=${la}&detailLon=${lo}&marker=true`;
  }

  function interpretWmoWeather(current, hourly) {
    const code = Number(current.weather_code ?? 0);
    const rainMm = Number(current.rain ?? 0);
    const precipMm = Number(current.precipitation ?? 0);
    const isDay = Number(current.is_day ?? 1) === 1;

    const rainCodes = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]);
    const stormCodes = new Set([95, 96, 99]);
    const isRain = rainMm > 0 || precipMm > 0.1 || rainCodes.has(code);

    const conditionMap = {
      0: isDay ? 'Trời quang nắng đẹp' : 'Trời quang, không mây',
      1: isDay ? 'Trời nắng, ít mây' : 'Đêm ít mây',
      2: 'Mây rải rác',
      3: 'Trời nhiều mây',
      45: 'Có sương mù nhẹ',
      48: 'Sương mù dày',
      51: 'Mưa phùn nhẹ',
      53: 'Mưa phùn vừa',
      55: 'Mưa phùn dày',
      61: 'Mưa nhẹ',
      63: 'Mưa vừa',
      65: 'Mưa to',
      80: 'Mưa rào nhẹ',
      81: 'Mưa rào vừa',
      82: 'Mưa rào lớn',
      95: 'Mưa dông',
      96: 'Mưa dông kèm gió giật',
      99: 'Mưa dông mạnh',
    };

    let conditionText = conditionMap[code] || (isRain ? 'Có mưa rải rác' : 'Trời khô ráo');
    if (isRain && Math.max(rainMm, precipMm) > 0) {
      conditionText += ` • ${Math.max(rainMm, precipMm).toFixed(1)} mm`;
    }

    let iconKey = 'cloud';
    if (stormCodes.has(code)) iconKey = 'storm';
    else if (isRain) iconKey = 'rain';
    else if (code === 0 || code === 1) iconKey = isDay ? 'sun' : 'moon';

    // Xác suất mưa giờ hiện tại từ hourly
    let rainProb = null;
    if (hourly && Array.isArray(hourly.time) && Array.isArray(hourly.precipitation_probability)) {
      const curPrefix = String(current.time || '').slice(0, 13);
      let idx = hourly.time.findIndex((t) => String(t).startsWith(curPrefix));
      if (idx < 0) idx = 0;
      const val = hourly.precipitation_probability[idx];
      if (val != null) rainProb = Math.round(Number(val));
    }

    return {
      isRain,
      statusLabel: isRain ? 'Đang có mưa' : 'Không mưa',
      conditionText,
      temp: Math.round(Number(current.temperature_2m)),
      feelsLike: Math.round(Number(current.apparent_temperature ?? current.temperature_2m)),
      humidity: Math.round(Number(current.relative_humidity_2m ?? 0)),
      windKmh: Math.round(Number(current.wind_speed_10m ?? 0)),
      rainMm: Math.max(rainMm, precipMm),
      rainProb,
      iconKey,
    };
  }

  async function fetchWeatherForPlace(p) {
    const cacheKey = `${Number(p.lat).toFixed(2)},${Number(p.lng).toFixed(2)}`;
    const cached = weatherCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < WEATHER_CACHE_TTL) {
      return cached.data;
    }

    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lng}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m,wind_gusts_10m,is_day` +
      `&hourly=precipitation_probability` +
      `&daily=temperature_2m_max,precipitation_sum` +
      `&models=ecmwf_ifs025,gfs_seamless,icon_seamless` +
      `&forecast_days=3&timezone=Asia%2FHo_Chi_Minh`;

    const marineUrl =
      `https://marine-api.open-meteo.com/v1/marine?latitude=${p.lat}&longitude=${p.lng}` +
      `&current=wave_height&timezone=Asia%2FHo_Chi_Minh`;

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8500);
    try {
      const [wRes, mRes] = await Promise.allSettled([
        fetch(url, { signal: ctrl.signal }).then(r => (r.ok ? r.json() : null)),
        fetch(marineUrl, { signal: ctrl.signal }).then(r => (r.ok ? r.json() : null)),
      ]);
      clearTimeout(timer);
      const json = wRes.status === 'fulfilled' ? wRes.value : null;
      if (!json || !json.current) return null;

      // Chuẩn hóa current từ mô hình chính (ưu tiên ECMWF -> GFS -> ICON)
      const curRaw = json.current;
      const pickCur = (field) =>
        curRaw[`${field}_ecmwf_ifs025`] ?? curRaw[`${field}_gfs_seamless`] ?? curRaw[`${field}_icon_seamless`] ?? curRaw[field];
      const normalizedCurrent = {
        time: curRaw.time,
        weather_code: pickCur('weather_code'),
        rain: pickCur('rain'),
        precipitation: pickCur('precipitation'),
        temperature_2m: pickCur('temperature_2m'),
        apparent_temperature: pickCur('apparent_temperature'),
        relative_humidity_2m: pickCur('relative_humidity_2m'),
        wind_speed_10m: pickCur('wind_speed_10m'),
        is_day: pickCur('is_day'),
      };
      const hourlyRaw = json.hourly || {};
      const normalizedHourly = {
        time: hourlyRaw.time || [],
        precipitation_probability:
          hourlyRaw.precipitation_probability_ecmwf_ifs025 ||
          hourlyRaw.precipitation_probability_gfs_seamless ||
          hourlyRaw.precipitation_probability ||
          [],
      };

      const data = interpretWmoWeather(normalizedCurrent, normalizedHourly);
      data.windGustKmh = Math.round(Number(pickCur('wind_gusts_10m') ?? data.windKmh));

      // Đối chiếu đồng thuận 3 mô hình (ECMWF, GFS, ICON) cho hôm nay
      const daily = json.daily || {};
      const mKeys = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless'];
      const rVals = mKeys
        .map(m => daily[`precipitation_sum_${m}`]?.[0])
        .filter(v => v != null)
        .map(Number);
      const tVals = mKeys
        .map(m => daily[`temperature_2m_max_${m}`]?.[0])
        .filter(v => v != null)
        .map(Number);
      if (rVals.length > 0) {
        const rainCnt = rVals.filter(v => v >= 0.5).length;
        const spread = tVals.length >= 2 ? Math.max(...tVals) - Math.min(...tVals) : 0;
        data.modelAgreement = spread <= 2.5 && (rainCnt === 0 || rainCnt === rVals.length) ? 'Tốt' : (spread <= 4 ? 'Trung bình' : 'Thấp');
        data.rainConsensus = rainCnt > 0
          ? `${rainCnt}/${rVals.length} mô hình mưa (${Math.min(...rVals).toFixed(1)}–${Math.max(...rVals).toFixed(1)} mm)`
          : `0/${rVals.length} mô hình mưa`;
      }

      // Chiều cao sóng biển (Open-Meteo Marine cho điểm ven biển Phú Yên)
      const mJson = mRes.status === 'fulfilled' ? mRes.value : null;
      const wh = mJson?.current?.wave_height;
      data.waveHeightM = wh != null && !Number.isNaN(Number(wh)) ? Number(wh).toFixed(1) : null;

      weatherCache.set(cacheKey, { ts: Date.now(), data });
      return data;
    } catch {
      clearTimeout(timer);
      return null;
    }
  }

  function renderSheetWeather(p, w) {
    const card = $('sheetWeatherCard');
    if (!card) return;
    const windyUrl = buildWindyUrl(p.lat, p.lng, 11);

    if (!w) {
      card.className = 'weather-card';
      card.innerHTML = `
        <div class="weather-loading-row">Chưa thể tải số liệu thời tiết tự động tại ${escapeHtml(p.district)}.</div>
        <div class="weather-actions">
          <button class="weather-action-btn primary" id="openWindyRadarBtn" type="button">Xem radar mưa Windy</button>
          <a class="weather-action-btn" href="${windyUrl}" target="_blank" rel="noopener noreferrer">Mở Windy.com ↗</a>
        </div>
      `;
      const rBtn = $('openWindyRadarBtn');
      if (rBtn) rBtn.addEventListener('click', () => openWindyRadar(p));
      return;
    }

    card.className = `weather-card ${w.isRain ? 'is-rain' : 'is-clear'}`;
    card.innerHTML = `
      <div class="weather-top">
        <div class="weather-main-left">
          <div class="weather-icon-box" aria-hidden="true">${WEATHER_SVG[w.iconKey] || WEATHER_SVG.cloud}</div>
          <div>
            <div class="weather-temp-row">
              <span class="weather-temp tabular">${w.temp}°C</span>
              <span class="weather-status-badge ${w.isRain ? 'rain' : 'clear'}">${escapeHtml(w.statusLabel)}</span>
            </div>
            <div class="weather-cond-text">${escapeHtml(w.conditionText)} • Cảm giác ${w.feelsLike}°C</div>
          </div>
        </div>
      </div>
      <div class="weather-metrics">
        <div class="weather-metric-item">
          <strong class="tabular">${w.rainProb != null ? `${w.rainProb}%` : '--'}</strong>
          <span>Khả năng mưa</span>
        </div>
        <div class="weather-metric-item">
          <strong class="tabular">${w.humidity}%</strong>
          <span>Độ ẩm</span>
        </div>
        <div class="weather-metric-item">
          <strong class="tabular">${w.windKmh} km/h</strong>
          <span>Gió${w.windGustKmh ? ` (giật ${w.windGustKmh})` : ''}</span>
        </div>
      </div>
      ${(w.rainConsensus || w.waveHeightM || w.feelsLike >= 33) ? `
      <div style="margin-top:8px;padding:7px 10px;border-radius:10px;background:rgba(15,23,42,0.06);font-size:12px;line-height:1.45;">
        ${w.rainConsensus ? `<div><strong>3 mô hình (ECMWF/GFS/ICON):</strong> ${escapeHtml(w.rainConsensus)} • Đồng thuận: <strong>${escapeHtml(w.modelAgreement || 'Tốt')}</strong></div>` : ''}
        ${w.waveHeightM ? `<div>🌊 <strong>Sóng biển ven bờ:</strong> ~${escapeHtml(w.waveHeightM)} m</div>` : ''}
        ${w.feelsLike >= 33 ? `<div>🌡️ <strong>Lưu ý nắng nóng:</strong> Cảm giác ${w.feelsLike}°C — nên mang nước &amp; chống nắng khi tham quan.</div>` : ''}
      </div>` : ''}
      <div class="weather-actions">
        <button class="weather-action-btn primary" id="openWindyRadarBtn" type="button">Xem radar mưa Windy</button>
        <a class="weather-action-btn" href="${windyUrl}" target="_blank" rel="noopener noreferrer">Mở Windy.com ↗</a>
      </div>
    `;

    const rBtn = $('openWindyRadarBtn');
    if (rBtn) rBtn.addEventListener('click', () => openWindyRadar(p));
  }

  async function loadWeatherIntoSheet(p) {
    const card = $('sheetWeatherCard');
    if (!card) return;
    card.className = 'weather-card is-loading';
    card.innerHTML = `<div class="weather-loading-row">Đang kiểm tra thời tiết thời gian thực tại ${escapeHtml(p.district)}...</div>`;
    const w = await fetchWeatherForPlace(p);
    if (state.selectedId === p.id) {
      renderSheetWeather(p, w);
    }
  }

  async function loadWeatherIntoPopup(p) {
    const el = document.getElementById(`popupWeather-${p.id}`);
    if (!el) return;
    const windyUrl = buildWindyUrl(p.lat, p.lng, 11);
    const w = await fetchWeatherForPlace(p);
    const target = document.getElementById(`popupWeather-${p.id}`);
    if (!target) return;
    if (!w) {
      target.innerHTML = `<span class="popup-weather-left">Xem thời tiết trực tiếp</span><a class="popup-weather-windy" href="${windyUrl}" target="_blank" rel="noopener noreferrer">Windy ↗</a>`;
      return;
    }
    target.classList.toggle('is-rain', w.isRain);
    target.innerHTML = `
      <span class="popup-weather-left tabular">
        <span class="weather-status-badge ${w.isRain ? 'rain' : 'clear'}" style="padding:2px 7px; font-size:0.7rem;">${escapeHtml(w.statusLabel)}</span>
        <span>${w.temp}°C</span>
        <span style="color:var(--ink-tertiary); font-weight:500;">• Gió ${w.windKmh} km/h</span>
      </span>
      <a class="popup-weather-windy" href="${windyUrl}" target="_blank" rel="noopener noreferrer">Windy ↗</a>
    `;
  }

  function openWindyRadar(p) {
    $('radarModalTitle').textContent = `Radar mưa Windy — ${p.name}`;
    $('radarCoordsLabel').textContent = `Tọa độ: ${Number(p.lat).toFixed(4)}, ${Number(p.lng).toFixed(4)} (${p.district})`;
    $('radarExternalLink').href = buildWindyUrl(p.lat, p.lng, 11);
    $('windyRadarFrame').src = buildWindyEmbedUrl(p.lat, p.lng);
    $('windyRadarModal').classList.add('open');
  }

  function closeWindyRadar() {
    $('windyRadarModal').classList.remove('open');
    $('windyRadarFrame').src = '';
  }

  // ========================================================================
  // Data Loading (fetch JSON first, fallback to bundled window.PHUYEN_DATA)
  // ========================================================================
  async function loadDataset() {
    let loadedPlaces = null;
    let loadedMeta = null;

    try {
      const [pRes, mRes] = await Promise.all([
        fetch('data/places.json', { cache: 'no-cache' }),
        fetch('data/scrape_report.json', { cache: 'no-cache' }).catch(() => null),
      ]);
      if (pRes && pRes.ok) {
        loadedPlaces = await pRes.json();
      }
      if (mRes && mRes.ok) {
        loadedMeta = await mRes.json();
      }
    } catch {
      // Fallback for file:// or offline mode
    }

    if (!loadedPlaces && Array.isArray(window.PHUYEN_DATA)) {
      loadedPlaces = window.PHUYEN_DATA;
    }
    if (!loadedMeta && window.PHUYEN_META) {
      loadedMeta = window.PHUYEN_META;
    }

    allPlaces = (loadedPlaces || []).map((p) => ({
      ...p,
      _searchText: stripVietnamese(
        [p.name, p.category, p.subcategory, p.address, p.district, p.tagline, p.highlights, ...(p.must_try || []), ...(p.tags || [])].join(' ')
      ),
    }));

    scrapeMeta = loadedMeta;
    populateHeaderAndReport();
  }

  function populateHeaderAndReport() {
    const total = allPlaces.length;
    const exactPhotos = allPlaces.filter((p) => p.image_url && p.image_match === 'exact').length;
    const distCount = new Set(allPlaces.map((p) => p.district)).size;

    $('headerStatsSub').textContent = `${total} địa điểm • ${distCount} huyện/TX Phú Yên • ${exactPhotos} ảnh thực tại chỗ`;
    $('statTotal').textContent = total;
    $('statExactPhotos').textContent = exactPhotos;
    $('statDistricts').textContent = distCount;

    if (scrapeMeta && scrapeMeta.updated_at) {
      const d = new Date(scrapeMeta.updated_at);
      const formatted = isNaN(d.getTime())
        ? scrapeMeta.updated_at
        : d.toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
      $('scrapeUpdatedAt').textContent = `Cập nhật gần nhất: ${formatted}`;
    } else {
      $('scrapeUpdatedAt').textContent = `Nguồn: OpenStreetMap + Scrapling + Wikimedia`;
    }
  }

  // ========================================================================
  // Map Initialization & Marker Clustering
  // ========================================================================
  function createPinIcon(category, isSelected = false) {
    const meta = getCatMeta(category);
    return L.divIcon({
      className: 'custom-pin-wrapper',
      html: `<div class="map-pin pin-${meta.key}${isSelected ? ' is-selected' : ''}">${CAT_SVG[meta.key]}</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -34],
    });
  }

  function initMap() {
    if (typeof L === 'undefined') {
      $('offlineAlert').style.display = 'block';
      return;
    }

    map = L.map('map', {
      center: [13.155, 109.23],
      zoom: 10,
      zoomControl: false,
      tap: true,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    baseLayers = {
      googleStreets: L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        subdomains: ['0', '1', '2', '3'],
        attribution: '&copy; Google Maps',
      }),
      googleHybrid: L.tileLayer('https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        subdomains: ['0', '1', '2', '3'],
        attribution: '&copy; Google Maps',
      }),
      googleTerrain: L.tileLayer('https://mt{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        subdomains: ['0', '1', '2', '3'],
        attribution: '&copy; Google Maps',
      }),
      cartoVoyager: L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 20,
        attribution: '&copy; CARTO',
      }),
      osmStandard: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }),
    };

    baseLayers[state.activeLayer].addTo(map);

    if (typeof L.markerClusterGroup === 'function') {
      clusterGroup = L.markerClusterGroup({
        maxClusterRadius: 48,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        iconCreateFunction: (cluster) => {
          const count = cluster.getChildCount();
          const cls = count >= 25 ? 'marker-cluster-custom cluster-lg' : 'marker-cluster-custom';
          const size = count >= 25 ? 52 : 44;
          return L.divIcon({
            html: `<div>${count}</div>`,
            className: cls,
            iconSize: [size, size],
          });
        },
      });
    } else {
      clusterGroup = L.layerGroup();
    }

    map.addLayer(clusterGroup);

    allPlaces.forEach((p) => {
      const marker = L.marker([p.lat, p.lng], {
        icon: createPinIcon(p.category, false),
      });
      marker.placeData = p;
      marker.on('click', () => selectPlace(p, { fromMarker: true }));
      markerById.set(p.id, marker);
    });

    map.on('click', () => {
      $('layerPopover').classList.remove('open');
      $('layerBtn').classList.remove('active');
    });
  }

  function switchBaseLayer(layerKey) {
    if (!map || !baseLayers[layerKey]) return;
    Object.values(baseLayers).forEach((l) => {
      if (map.hasLayer(l)) map.removeLayer(l);
    });
    baseLayers[layerKey].addTo(map);
    state.activeLayer = layerKey;
    document.querySelectorAll('.layer-option').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.layer === layerKey);
    });
    $('layerPopover').classList.remove('open');
    $('layerBtn').classList.remove('active');
  }

  // ========================================================================
  // Filtering, Sorting & Rendering
  // ========================================================================
  function applyFilters(shouldFitBounds = false) {
    const q = stripVietnamese(state.search.trim());

    filteredPlaces = allPlaces.filter((p) => {
      if (state.favoritesOnly && !favorites.has(p.id)) return false;
      if (state.category !== 'ALL' && p.category !== state.category) return false;
      if (state.district !== 'ALL' && p.district !== state.district) return false;
      if (state.exactPhotoOnly && !(p.image_url && p.image_match === 'exact')) return false;
      if (q && !p._searchText.includes(q)) return false;
      return true;
    });

    // Sorting
    if (state.sort === 'rating') {
      filteredPlaces.sort((a, b) => b.rating - a.rating || b.review_count - a.review_count);
    } else if (state.sort === 'popular') {
      filteredPlaces.sort((a, b) => b.review_count - a.review_count || b.rating - a.rating);
    } else if (state.sort === 'distance' && userPos) {
      filteredPlaces.sort(
        (a, b) =>
          haversineKm(userPos.lat, userPos.lng, a.lat, a.lng) -
          haversineKm(userPos.lat, userPos.lng, b.lat, b.lng)
      );
    } else {
      filteredPlaces.sort((a, b) => {
        const aExact = a.image_match === 'exact' && a.image_url ? 0 : 1;
        const bExact = b.image_match === 'exact' && b.image_url ? 0 : 1;
        return aExact - bExact || b.rating - a.rating || b.review_count - a.review_count;
      });
    }

    // Update map markers
    if (clusterGroup) {
      clusterGroup.clearLayers();
      const bounds = [];
      filteredPlaces.forEach((p) => {
        const m = markerById.get(p.id);
        if (m) {
          clusterGroup.addLayer(m);
          bounds.push([p.lat, p.lng]);
        }
      });
      if (shouldFitBounds && bounds.length > 0 && map) {
        map.fitBounds(bounds, { padding: [46, 46], maxZoom: 14 });
      }
    }

    renderPlacesList();
    renderMobileCarousel();
  }

  function renderPlacesList() {
    const listEl = $('placesList');
    const count = filteredPlaces.length;
    $('placesCount').textContent = `${count} địa điểm`;
    $('tabCount').textContent = count;

    const noteParts = [];
    if (state.favoritesOnly) noteParts.push('Đã lưu yêu thích');
    if (state.district !== 'ALL') noteParts.push(state.district);
    if (state.exactPhotoOnly) noteParts.push('Ảnh tại chỗ');
    $('activeFilterNote').textContent = noteParts.length ? noteParts.join(' • ') : 'Toàn tỉnh';

    if (count === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <h3>Không tìm thấy địa điểm phù hợp</h3>
          <p>${state.favoritesOnly ? 'Bạn chưa lưu địa điểm yêu thích nào. Hãy bấm biểu tượng trái tim trên bất kỳ điểm nào muốn ghé.' : 'Thử đổi từ khóa hoặc chọn lại khu vực khác trong 9 huyện/TX Phú Yên.'}</p>
          <button type="button" id="emptyResetBtn">Xem tất cả địa điểm</button>
        </div>
      `;
      const btn = $('emptyResetBtn');
      if (btn) btn.addEventListener('click', resetAllFilters);
      return;
    }

    const fragment = document.createDocumentFragment();
    filteredPlaces.forEach((p) => {
      const meta = getCatMeta(p.category);
      const isFav = favorites.has(p.id);
      const distStr = formatDistance(p);
      const card = document.createElement('article');
      card.className = `place-card${state.selectedId === p.id ? ' active' : ''}`;
      card.id = `card-${p.id}`;

      const photoTag =
        p.image_url && p.image_match === 'exact'
          ? '<span class="photo-status-pill">Ảnh thực tế</span>'
          : p.image_url
            ? '<span class="photo-status-pill">Ảnh khu vực</span>'
            : '';

      card.innerHTML = `
        <div class="card-media">
          ${buildImageTag(p)}
          <div class="card-media-badges">
            <span class="cat-badge cat-${meta.key}">${escapeHtml(meta.short)}</span>
            <button class="card-fav-btn${isFav ? ' is-fav' : ''}" data-fav-id="${escapeHtml(p.id)}" type="button" aria-label="Lưu yêu thích">
              <svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
            </button>
          </div>
          ${photoTag}
          ${distStr ? `<span class="distance-pill tabular">${distStr}</span>` : ''}
        </div>
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(p.name)}</h3>
          <div class="card-tagline">${escapeHtml(p.tagline || p.subcategory)}</div>
          <div class="card-meta-row">
            <span class="rating-chip tabular">
              <svg class="icon icon-sm" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              ${Number(p.rating).toFixed(1)}
            </span>
            <span class="tabular">(${Number(p.review_count).toLocaleString('vi-VN')})</span>
            <span>•</span>
            <span>${escapeHtml(p.district)}</span>
            <span class="price-text" style="margin-left:auto;">${escapeHtml(p.price_range)}</span>
          </div>
          <p class="card-desc">${escapeHtml(p.highlights)}</p>
          <div class="card-footer-actions">
            <button class="btn-card-action primary" data-detail-id="${escapeHtml(p.id)}" type="button">Xem chi tiết</button>
            <a class="btn-card-action" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}" target="_blank" rel="noopener noreferrer">Chỉ đường</a>
          </div>
        </div>
      `;

      card.addEventListener('click', (e) => {
        const favBtn = e.target.closest('[data-fav-id]');
        if (favBtn) {
          e.stopPropagation();
          toggleFavorite(p.id);
          return;
        }
        if (e.target.closest('a')) return;
        const openSheetDirectly = Boolean(e.target.closest('[data-detail-id]'));
        selectPlace(p, { fromMarker: false, openSheet: openSheetDirectly || window.innerWidth < 900 });
        if (window.innerWidth < 900) {
          switchMobileView('map');
        }
      });

      fragment.appendChild(card);
    });

    listEl.innerHTML = '';
    listEl.appendChild(fragment);
  }

  function renderMobileCarousel() {
    const carousel = $('mapCarousel');
    const wrap = $('mapCarouselWrap');
    const topItems = filteredPlaces.slice(0, 24);

    if (topItems.length === 0) {
      wrap.style.visibility = 'hidden';
      carousel.innerHTML = '';
      return;
    }
    wrap.style.visibility = 'visible';

    const frag = document.createDocumentFragment();
    topItems.forEach((p) => {
      const meta = getCatMeta(p.category);
      const distStr = formatDistance(p);
      const el = document.createElement('div');
      el.className = `carousel-card${state.selectedId === p.id ? ' active' : ''}`;
      el.dataset.id = p.id;
      el.innerHTML = `
        <div class="carousel-thumb">${buildImageTag(p)}</div>
        <div class="carousel-info">
          <div>
            <div class="carousel-title">${escapeHtml(p.name)}</div>
            <div class="carousel-sub">${escapeHtml(p.tagline || p.highlights)}</div>
          </div>
          <div class="carousel-meta">
            <span class="rating-chip tabular">★ ${Number(p.rating).toFixed(1)}</span>
            <span style="color:${meta.color}">${escapeHtml(meta.short)}</span>
            <span class="tabular" style="color:var(--ink-tertiary)">${distStr || escapeHtml(p.district.replace('Huyện ', '').replace('TP. ', '').replace('TX. ', ''))}</span>
          </div>
        </div>
      `;
      el.addEventListener('click', () => selectPlace(p, { fromMarker: false, openSheet: true }));
      frag.appendChild(el);
    });

    carousel.innerHTML = '';
    carousel.appendChild(frag);
  }

  // ========================================================================
  // Selection, Desktop Photo Popup & Mobile/Detail Bottom Sheet
  // ========================================================================
  function selectPlace(p, opts = {}) {
    const prevId = state.selectedId;
    state.selectedId = p.id;

    // Update pin icons
    if (prevId && markerById.has(prevId)) {
      const pm = markerById.get(prevId);
      pm.setIcon(createPinIcon(pm.placeData.category, false));
    }
    const targetMarker = markerById.get(p.id);
    if (targetMarker) {
      targetMarker.setIcon(createPinIcon(p.category, true));
    }

    // Highlight sidebar card
    document.querySelectorAll('.place-card.active').forEach((c) => c.classList.remove('active'));
    const cardEl = $(`card-${p.id}`);
    if (cardEl) {
      cardEl.classList.add('active');
      if (opts.fromMarker) {
        cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    // Highlight carousel card
    document.querySelectorAll('.carousel-card.active').forEach((c) => c.classList.remove('active'));
    const carEl = document.querySelector(`.carousel-card[data-id="${CSS.escape(p.id)}"]`);
    if (carEl) {
      carEl.classList.add('active');
      carEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    // Update URL hash for deep-linking
    try {
      history.replaceState(null, '', `#place=${encodeURIComponent(p.id)}`);
    } catch { /* ignore */ }

    if (window.innerWidth < 900 || opts.openSheet) {
      if (map) {
        map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 14), { duration: 0.65 });
      }
      openDetailSheet(p);
    } else if (targetMarker && map) {
      const meta = getCatMeta(p.category);
      const popupHtml = `
        <div>
          <div class="popup-photo-wrap" data-popup-zoom="${escapeHtml(p.id)}">
            ${buildImageTag(p)}
          </div>
          <div class="popup-content-body">
            <span class="cat-badge-soft cat-${meta.key}" style="align-self:flex-start;">${escapeHtml(p.category)}</span>
            <div class="popup-title">${escapeHtml(p.name)}</div>
            <div class="popup-tagline">${escapeHtml(p.tagline || p.subcategory)}</div>
            <div class="card-meta-row">
              <span class="rating-chip tabular">★ ${Number(p.rating).toFixed(1)}</span>
              <span class="tabular">(${Number(p.review_count).toLocaleString('vi-VN')})</span>
              <span class="price-text" style="margin-left:auto;">${escapeHtml(p.price_range)}</span>
            </div>
            <div class="popup-weather-strip" id="popupWeather-${escapeHtml(p.id)}">
              <span class="popup-weather-left">Đang tải thời tiết...</span>
              <a class="popup-weather-windy" href="${buildWindyUrl(p.lat, p.lng, 11)}" target="_blank" rel="noopener noreferrer">Windy ↗</a>
            </div>
            <div class="popup-desc">${escapeHtml(p.highlights)}</div>
            <div class="popup-info-line"><strong>Địa chỉ:</strong> <span>${escapeHtml(p.address)}</span></div>
            <div class="popup-actions">
              <button class="btn-card-action primary" type="button" data-popup-detail="${escapeHtml(p.id)}">Đọc review</button>
              <a class="btn-card-action" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}" target="_blank" rel="noopener noreferrer">Chỉ đường</a>
            </div>
          </div>
        </div>
      `;

      const showPopup = () => {
        targetMarker.bindPopup(popupHtml, { maxWidth: 320 }).openPopup();
        setTimeout(() => {
          const detailBtn = document.querySelector(`[data-popup-detail="${CSS.escape(p.id)}"]`);
          if (detailBtn) detailBtn.addEventListener('click', () => openDetailSheet(p));
          const zoomWrap = document.querySelector(`[data-popup-zoom="${CSS.escape(p.id)}"]`);
          if (zoomWrap && p.image_url) zoomWrap.addEventListener('click', () => openLightbox(p));
          loadWeatherIntoPopup(p);
        }, 60);
      };

      if (clusterGroup && typeof clusterGroup.zoomToShowLayer === 'function') {
        clusterGroup.zoomToShowLayer(targetMarker, showPopup);
      } else {
        map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 14), { duration: 0.6 });
        showPopup();
      }
    }
  }

  function openDetailSheet(p) {
    const meta = getCatMeta(p.category);
    const isFav = favorites.has(p.id);
    const creditLabel =
      p.image_url && p.image_match === 'exact'
        ? `Ảnh thực tế • ${p.image_credit || 'Xác minh'}`
        : p.image_url
          ? `Ảnh khu vực • ${p.image_credit || 'Wikimedia'}`
          : p.district;

    $('sheetHero').innerHTML = `
      ${buildImageTag(p, 'id="sheetHeroImg"')}
      <div class="sheet-hero-top">
        <span class="cat-badge cat-${meta.key}">${escapeHtml(p.category)}</span>
        <div class="sheet-hero-actions">
          <button class="circle-icon-btn${isFav ? ' is-fav' : ''}" id="sheetFavBtn" type="button" aria-label="Lưu yêu thích">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
          </button>
          <button class="circle-icon-btn" id="sheetShareBtn" type="button" aria-label="Chia sẻ địa điểm">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
          </button>
          <button class="circle-icon-btn" id="sheetCloseBtn" type="button" aria-label="Đóng">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div class="sheet-hero-credit">
        <span class="credit-tag">${escapeHtml(creditLabel)}</span>
        ${p.image_url ? '<button class="zoom-hint-btn" id="sheetZoomBtn" type="button">Phóng to ảnh</button>' : ''}
      </div>
    `;

    $('sheetTitle').textContent = p.name;
    $('sheetTagline').textContent = p.tagline || p.subcategory;
    $('sheetRating').textContent = `★ ${Number(p.rating).toFixed(1)} / 5.0`;
    $('sheetReviews').textContent = `(${Number(p.review_count).toLocaleString('vi-VN')} đánh giá)`;
    $('sheetPrice').textContent = p.price_range;
    $('sheetStory').textContent = p.highlights;

    const distStr = formatDistance(p);
    const distEl = $('sheetDistance');
    if (distStr) {
      distEl.style.display = 'inline';
      distEl.textContent = `• Cách bạn ${distStr}`;
    } else {
      distEl.style.display = 'none';
    }

    const mustTry = Array.isArray(p.must_try) ? p.must_try : [];
    $('sheetMustTryBlock').style.display = mustTry.length ? 'block' : 'none';
    $('sheetMustTryList').innerHTML = mustTry
      .map((item) => `<span class="must-try-pill">${escapeHtml(item)}</span>`)
      .join('');

    $('sheetBestTime').textContent = p.best_time || 'Quanh năm';
    $('sheetAddress').textContent = p.address;
    $('sheetHours').textContent = p.hours || 'Đang cập nhật';
    $('sheetPhone').textContent = p.phone || 'Đang cập nhật';

    if (p.website) {
      $('sheetWebsiteRow').style.display = 'flex';
      const wLink = $('sheetWebsite');
      wLink.href = p.website;
      wLink.textContent = p.website.replace(/^https?:\/\//, '').replace(/\/$/, '');
    } else {
      $('sheetWebsiteRow').style.display = 'none';
    }

    $('sheetTags').innerHTML = (p.tags || [])
      .map((t) => `<span class="hash-tag">#${escapeHtml(t)}</span>`)
      .join('');

    $('sheetMapsBtn').href = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

    const callBtn = $('sheetCallBtn');
    if (p.phone && p.phone !== 'Đang cập nhật') {
      callBtn.style.display = 'inline-flex';
      callBtn.href = `tel:${p.phone.replace(/[^0-9+]/g, '')}`;
    } else {
      callBtn.style.display = 'none';
    }

    // Bind dynamic hero controls
    $('sheetCloseBtn').addEventListener('click', closeDetailSheet);
    $('sheetFavBtn').addEventListener('click', () => {
      toggleFavorite(p.id);
      $('sheetFavBtn').classList.toggle('is-fav', favorites.has(p.id));
    });
    $('sheetShareBtn').addEventListener('click', () => sharePlace(p));

    if (p.image_url) {
      const zBtn = $('sheetZoomBtn');
      const hImg = $('sheetHeroImg');
      if (zBtn) zBtn.addEventListener('click', () => openLightbox(p));
      if (hImg) hImg.addEventListener('click', () => openLightbox(p));
    }

    $('sheetScroll').scrollTop = 0;
    $('sheetBackdrop').classList.add('open');
    $('detailSheet').classList.add('open');
    loadWeatherIntoSheet(p);
  }

  function closeDetailSheet() {
    $('sheetBackdrop').classList.remove('open');
    $('detailSheet').classList.remove('open');
  }

  // Touch drag-to-dismiss on Bottom Sheet handle
  function setupSheetDrag() {
    const dragZone = $('sheetDragZone');
    const sheet = $('detailSheet');
    let startY = 0;
    let deltaY = 0;

    dragZone.addEventListener('touchstart', (e) => {
      startY = e.touches[0].clientY;
      deltaY = 0;
      sheet.style.transition = 'none';
    }, { passive: true });

    dragZone.addEventListener('touchmove', (e) => {
      deltaY = Math.max(0, e.touches[0].clientY - startY);
      sheet.style.transform = `translateY(${deltaY}px)`;
    }, { passive: true });

    dragZone.addEventListener('touchend', () => {
      sheet.style.transition = '';
      sheet.style.transform = '';
      if (deltaY > 90) {
        closeDetailSheet();
      }
    });
  }

  function toggleFavorite(id) {
    if (favorites.has(id)) {
      favorites.delete(id);
      showToast('Đã bỏ khỏi danh sách yêu thích');
    } else {
      favorites.add(id);
      showToast('Đã lưu vào danh sách yêu thích');
    }
    saveFavorites();
    document.querySelectorAll(`[data-fav-id="${CSS.escape(id)}"]`).forEach((btn) => {
      btn.classList.toggle('is-fav', favorites.has(id));
    });
    if (state.favoritesOnly) {
      applyFilters(false);
    }
  }

  async function sharePlace(p) {
    const shareUrl = `${window.location.origin}${window.location.pathname}#place=${encodeURIComponent(p.id)}`;
    const shareData = {
      title: `${p.name} — Phú Yên Atlas`,
      text: `${p.name} (${p.district}): ${p.tagline || p.highlights}`,
      url: shareUrl,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch { /* user canceled */ }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Đã sao chép liên kết địa điểm');
    } catch {
      showToast('Liên kết đã sẵn sàng trên thanh địa chỉ');
    }
  }

  function openLightbox(p) {
    if (!p.image_url) return;
    $('lightboxImg').src = p.image_url;
    $('lightboxImg').alt = p.name;
    $('lightboxCaption').textContent = `${p.name} — ${p.district} (${p.image_credit || 'Phú Yên Atlas'})`;
    $('lightboxOverlay').classList.add('open');
  }

  function closeLightbox() {
    $('lightboxOverlay').classList.remove('open');
  }

  // ========================================================================
  // Mobile View Switcher & GPS
  // ========================================================================
  function switchMobileView(view) {
    state.mobileView = view;
    const root = $('appRoot');
    root.classList.remove('mobile-view-map', 'mobile-view-list', 'mobile-view-fav');
    document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));

    if (view === 'map') {
      state.favoritesOnly = false;
      root.classList.add('mobile-view-map');
      $('tabMapBtn').classList.add('active');
      applyFilters(false);
      if (map) setTimeout(() => map.invalidateSize(), 220);
    } else if (view === 'list') {
      state.favoritesOnly = false;
      root.classList.add('mobile-view-list');
      $('tabListBtn').classList.add('active');
      closeDetailSheet();
      applyFilters(false);
    } else if (view === 'fav') {
      state.favoritesOnly = true;
      root.classList.add('mobile-view-fav');
      $('tabFavBtn').classList.add('active');
      closeDetailSheet();
      applyFilters(false);
    }
    $('desktopFavToggleBtn').classList.toggle('active', state.favoritesOnly);
    $('desktopFavToggleBtn').setAttribute('aria-pressed', String(state.favoritesOnly));
  }

  function locateUser() {
    if (!navigator.geolocation) {
      showToast('Trình duyệt không hỗ trợ định vị GPS');
      return;
    }
    showToast('Đang xác định vị trí của bạn...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (map) {
          if (userLocationMarker) map.removeLayer(userLocationMarker);
          userLocationMarker = L.circleMarker([userPos.lat, userPos.lng], {
            radius: 9,
            fillColor: '#C85A17',
            color: '#FFFFFF',
            weight: 3,
            fillOpacity: 0.95,
          })
            .addTo(map)
            .bindPopup('<strong>Vị trí hiện tại của bạn</strong>')
            .openPopup();
          map.flyTo([userPos.lat, userPos.lng], 13, { duration: 1.0 });
        }
        state.sort = 'distance';
        $('sortSelect').value = 'distance';
        $('mobileSortSelect').value = 'distance';
        applyFilters(false);
        showToast('Đã sắp xếp địa điểm gần bạn nhất');
      },
      () => showToast('Không thể truy cập vị trí GPS'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function resetAllFilters() {
    state.category = 'ALL';
    state.district = 'ALL';
    state.sort = 'featured';
    state.search = '';
    state.exactPhotoOnly = false;
    state.favoritesOnly = false;

    $('searchInput').value = '';
    $('mobileSearchInput').value = '';
    $('clearSearchBtn').style.display = 'none';
    $('districtSelect').value = 'ALL';
    $('mobileDistrictSelect').value = 'ALL';
    $('sortSelect').value = 'featured';
    $('mobileSortSelect').value = 'featured';
    $('exactPhotoOnly').checked = false;
    $('mobileExactPhotoOnly').checked = false;
    $('desktopFavToggleBtn').classList.remove('active');

    document.querySelectorAll('.cat-chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.cat === 'ALL');
    });

    applyFilters(true);
  }

  // ========================================================================
  // Dynamic Export (CSV, GeoJSON, JSON)
  // ========================================================================
  function triggerDownload(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 400);
  }

  function csvEscape(v) {
    const s = String(v == null ? '' : v);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function downloadCsv() {
    const headers = [
      'Mã ID', 'Tên địa điểm', 'Danh mục', 'Phân loại', 'Huyện / TX', 'Địa chỉ',
      'Vĩ độ', 'Kinh độ', 'Đánh giá', 'Lượt đánh giá', 'Khung giá', 'Giờ mở cửa',
      'Điện thoại', 'Giới thiệu ngắn', 'Mô tả du lịch', 'URL Ảnh thực', 'Nguồn', 'Google Maps',
    ];
    const rows = allPlaces.map((p) =>
      [
        p.id, p.name, p.category, p.subcategory, p.district, p.address,
        p.lat, p.lng, p.rating, p.review_count, p.price_range, p.hours,
        p.phone, p.tagline, p.highlights, p.image_url, p.source, p.gmaps_url,
      ]
        .map(csvEscape)
        .join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    triggerDownload(csv, `phu_yen_atlas_${allPlaces.length}_dia_diem.csv`, 'text/csv;charset=utf-8;');
    showToast(`Đã tải CSV (${allPlaces.length} địa điểm)`);
  }

  function downloadGeoJson() {
    const fc = {
      type: 'FeatureCollection',
      features: allPlaces.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        properties: {
          id: p.id,
          name: p.name,
          category: p.category,
          subcategory: p.subcategory,
          district: p.district,
          address: p.address,
          rating: p.rating,
          review_count: p.review_count,
          price_range: p.price_range,
          hours: p.hours,
          phone: p.phone,
          tagline: p.tagline,
          highlights: p.highlights,
          image_url: p.image_url,
          gmaps_url: p.gmaps_url,
        },
      })),
    };
    triggerDownload(JSON.stringify(fc, null, 2), `phu_yen_atlas_${allPlaces.length}_dia_diem.geojson`, 'application/geo+json;charset=utf-8;');
    showToast(`Đã tải GeoJSON (${allPlaces.length} điểm)`);
  }

  function downloadJson() {
    triggerDownload(JSON.stringify(allPlaces, null, 2), `phu_yen_atlas_${allPlaces.length}_dia_diem.json`, 'application/json;charset=utf-8;');
    showToast(`Đã tải JSON (${allPlaces.length} địa điểm)`);
  }

  // ========================================================================
  // Event Binding
  // ========================================================================
  function bindEvents() {
    // Search sync
    const syncSearch = (val) => {
      state.search = val;
      $('searchInput').value = val;
      $('mobileSearchInput').value = val;
      $('clearSearchBtn').style.display = val.length > 0 ? 'flex' : 'none';
      applyFilters(false);
    };
    $('searchInput').addEventListener('input', (e) => syncSearch(e.target.value));
    $('mobileSearchInput').addEventListener('input', (e) => syncSearch(e.target.value));
    $('clearSearchBtn').addEventListener('click', () => {
      syncSearch('');
      $('searchInput').focus();
    });

    // Category chips (both sidebar and mobile overlay)
    document.querySelectorAll('.cat-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const cat = chip.dataset.cat;
        state.category = cat;
        document.querySelectorAll('.cat-chip').forEach((c) => {
          c.classList.toggle('active', c.dataset.cat === cat);
        });
        applyFilters(true);
      });
    });

    // District & sort controls
    $('districtSelect').addEventListener('change', (e) => {
      state.district = e.target.value;
      $('mobileDistrictSelect').value = state.district;
      applyFilters(true);
    });
    $('sortSelect').addEventListener('change', (e) => {
      state.sort = e.target.value;
      $('mobileSortSelect').value = state.sort;
      if (state.sort === 'distance' && !userPos) {
        locateUser();
      } else {
        applyFilters(false);
      }
    });
    $('exactPhotoOnly').addEventListener('change', (e) => {
      state.exactPhotoOnly = e.target.checked;
      $('mobileExactPhotoOnly').checked = state.exactPhotoOnly;
      applyFilters(false);
    });

    // Mobile Filter Modal
    $('openMobileFilterBtn').addEventListener('click', () => $('mobileFilterModal').classList.add('open'));
    $('closeMobileFilterBtn').addEventListener('click', () => $('mobileFilterModal').classList.remove('open'));
    $('mobileFilterModal').addEventListener('click', (e) => {
      if (e.target === $('mobileFilterModal')) $('mobileFilterModal').classList.remove('open');
    });
    $('applyMobileFilterBtn').addEventListener('click', () => {
      state.district = $('mobileDistrictSelect').value;
      state.sort = $('mobileSortSelect').value;
      state.exactPhotoOnly = $('mobileExactPhotoOnly').checked;
      $('districtSelect').value = state.district;
      $('sortSelect').value = state.sort;
      $('exactPhotoOnly').checked = state.exactPhotoOnly;
      $('mobileFilterModal').classList.remove('open');
      if (state.sort === 'distance' && !userPos) locateUser();
      else applyFilters(true);
    });
    $('resetFiltersBtn').addEventListener('click', () => {
      resetAllFilters();
      $('mobileFilterModal').classList.remove('open');
    });

    // Desktop Favorites Toggle
    $('desktopFavToggleBtn').addEventListener('click', () => {
      state.favoritesOnly = !state.favoritesOnly;
      $('desktopFavToggleBtn').classList.toggle('active', state.favoritesOnly);
      $('desktopFavToggleBtn').setAttribute('aria-pressed', String(state.favoritesOnly));
      applyFilters(true);
    });

    // Map FABs
    $('layerBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      const open = $('layerPopover').classList.toggle('open');
      $('layerBtn').classList.toggle('active', open);
    });
    document.querySelectorAll('.layer-option').forEach((opt) => {
      opt.addEventListener('click', () => switchBaseLayer(opt.dataset.layer));
    });
    $('gpsBtn').addEventListener('click', locateUser);
    $('resetZoomBtn').addEventListener('click', () => {
      if (map && allPlaces.length > 0) {
        map.fitBounds(allPlaces.map((p) => [p.lat, p.lng]), { padding: [36, 36] });
      }
    });

    // Bottom Navigation Tabs (Mobile)
    $('tabMapBtn').addEventListener('click', () => switchMobileView('map'));
    $('tabListBtn').addEventListener('click', () => switchMobileView('list'));
    $('tabFavBtn').addEventListener('click', () => switchMobileView('fav'));
    $('tabDataBtn').addEventListener('click', () => $('downloadModal').classList.add('open'));

    // Detail Sheet backdrop & drag
    $('sheetBackdrop').addEventListener('click', closeDetailSheet);
    setupSheetDrag();

    // Download Modal
    $('openDownloadModalBtn').addEventListener('click', () => $('downloadModal').classList.add('open'));
    $('closeDownloadModalBtn').addEventListener('click', () => $('downloadModal').classList.remove('open'));
    $('downloadModal').addEventListener('click', (e) => {
      if (e.target === $('downloadModal')) $('downloadModal').classList.remove('open');
    });
    $('dlCsvCard').addEventListener('click', downloadCsv);
    $('dlGeoJsonCard').addEventListener('click', downloadGeoJson);
    $('dlJsonCard').addEventListener('click', downloadJson);

    // Windy Radar Modal
    $('closeWindyRadarBtn').addEventListener('click', closeWindyRadar);
    $('windyRadarModal').addEventListener('click', (e) => {
      if (e.target === $('windyRadarModal')) closeWindyRadar();
    });

    // Lightbox & Escape key
    $('lightboxCloseBtn').addEventListener('click', closeLightbox);
    $('lightboxOverlay').addEventListener('click', (e) => {
      if (e.target === $('lightboxOverlay')) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLightbox();
        closeWindyRadar();
        closeDetailSheet();
        $('downloadModal').classList.remove('open');
        $('mobileFilterModal').classList.remove('open');
        $('layerPopover').classList.remove('open');
      }
    });
  }

  function handleInitialDeepLink() {
    const match = window.location.hash.match(/place=([^&]+)/);
    if (!match) return;
    const pid = decodeURIComponent(match[1]);
    const found = allPlaces.find((p) => p.id === pid);
    if (found) {
      setTimeout(() => selectPlace(found, { openSheet: true }), 450);
    }
  }

  async function boot() {
    updateFavCounts();
    bindEvents();
    await loadDataset();
    initMap();
    applyFilters(false);
    handleInitialDeepLink();
  }

  // Public bridge for Hướng dẫn viên Avatar widget
  window.PhuYenAtlas = {
    getPlaces: () => allPlaces,
    focusPlaceById: (placeId) => {
      if (!placeId) return false;
      const found = allPlaces.find((p) => p.id === placeId);
      if (!found) return false;
      if (window.innerWidth < 900 && state.mobileView !== 'map') {
        switchMobileView('map');
      }
      if (!filteredPlaces.some((p) => p.id === found.id)) {
        state.category = 'ALL';
        state.district = 'ALL';
        state.search = '';
        state.favoritesOnly = false;
        state.exactPhotoOnly = false;
        applyFilters(false);
      }
      selectPlace(found, { openSheet: true });
      return true;
    },
  };

  boot();
})();
