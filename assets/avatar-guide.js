/* ==========================================================================
   Phú Yên Atlas — Hướng Dẫn Viên Giọng Nói (Avatar Lip-Sync)
   Kết nối trực tiếp dùng chung máy chủ Railway Singapore (domain: dulich-phuyen).
   Mọi chữ hiển thị đều dùng tiếng Việt tự nhiên, không chứa thuật ngữ kỹ thuật.
   ========================================================================== */
(function () {
  'use strict';

  const SERVICE_BASE_URL = 'https://token-server-production-55467af8.up.railway.app';
  const DOMAIN_KEY = 'dulich-phuyen';
  const IDLE_TIMEOUT_SECONDS = 25;
  const IDLE_SHOW_THRESHOLD = 10;

  const QUICK_TOPICS = [
    {
      id: 'lich-trinh',
      label: 'Lịch trình 2N1Đ – 3N2Đ',
      icon: '🗓️',
      video: 'assets/avatar/topic_01.mp4',
      title: 'Lịch trình Phú Yên gợi ý 2N1Đ & 3N2Đ',
      text:
        '• Ngày 1 (Tuyến Bắc): Nhà thờ Mằng Lăng → Gành Đá Đĩa → ăn trưa sò huyết Đầm Ô Loan → chiều Bãi Xép → tối Tháp Nghinh Phong & mắt cá ngừ đại dương.\n' +
        '• Ngày 2 (Tuyến Nam): Đón bình minh Mũi Điện – Bãi Môn → vịnh Vũng Rô → trưa cơm gà Tuy Hòa → chiều Tháp Nhạn & mua quà đặc sản.\n' +
        '• Nếu có thêm Ngày 3: Tham quan Hòn Yến, Vịnh Xuân Đài (Sông Cầu) hoặc lên Cao nguyên Vân Hòa mát mẻ.',
      table_data: {
        columns: ['Ngày', 'Tuyến đi', 'Điểm nổi bật', 'Món ngon gợi ý'],
        rows: [
          ['Ngày 1', 'Bắc Phú Yên', 'Mằng Lăng, Gành Đá Đĩa, Ô Loan, Bãi Xép', 'Sò huyết Đầm Ô Loan, bánh canh hẹ'],
          ['Ngày 2', 'Nam Phú Yên', 'Mũi Điện, Vũng Rô, Tháp Nghinh Phong', 'Mắt cá ngừ, cơm gà Phú Yên'],
          ['Ngày 3', 'Mở rộng', 'Hòn Yến, Vịnh Xuân Đài / Vân Hòa', 'Hải sản Sông Cầu, gà nướng'],
        ],
      },
      placeNames: ['Gành Đá Đĩa', 'Mũi Điện', 'Tháp Nghinh Phong', 'Bãi Xép'],
    },
    {
      id: 'dac-san',
      label: 'Đặc sản Phú Yên',
      icon: '🦞',
      video: 'assets/avatar/topic_02.mp4',
      title: 'Đặc sản Phú Yên nhất định phải thử',
      text:
        'Ẩm thực xứ Nẫu nổi tiếng tươi ngon, giá rất dễ chịu:\n' +
        '• Mắt cá ngừ đại dương hầm thuốc bắc (TP. Tuy Hòa)\n' +
        '• Sò huyết & hải sản tươi Đầm Ô Loan (Huyện Tuy An)\n' +
        '• Bánh canh hẹ chả cá, cơm gà Phú Yên, bánh hỏi lòng heo Hòa Đa',
      table_data: {
        columns: ['Món đặc sản', 'Khu vực', 'Giờ ngon nhất'],
        rows: [
          ['Mắt cá ngừ đại dương', 'TP. Tuy Hòa', 'Chiều & tối'],
          ['Sò huyết Đầm Ô Loan', 'Huyện Tuy An', 'Trưa & chiều'],
          ['Bánh canh hẹ', 'TP. Tuy Hòa', 'Sáng & chiều'],
          ['Cơm gà Phú Yên', 'TP. Tuy Hòa', 'Trưa & tối'],
        ],
      },
      categoryFilter: 'Nhà hàng / Quán ăn',
      keywords: ['ca ngu', 'so huyet', 'banh canh', 'com ga', 'hai san', 'o loan'],
    },
    {
      id: 'diem-dep',
      label: 'Điểm đẹp nhất',
      icon: '🏝️',
      video: 'assets/avatar/topic_03.mp4',
      title: 'Top điểm tham quan biểu tượng Phú Yên',
      text:
        'Bốn biểu tượng nổi tiếng nhất của Phú Yên gồm Gành Đá Đĩa độc đáo, Hải đăng Mũi Điện đón bình minh sớm, Tháp Nghinh Phong bên bờ biển và Bãi Xép xanh mướt. Bấm "Xem trên bản đồ" bên dưới để phóng ngay tới từng điểm.',
      table_data: null,
      placeNames: ['Gành Đá Đĩa', 'Mũi Điện', 'Tháp Nghinh Phong', 'Hòn Yến'],
    },
    {
      id: 'thoi-tiet',
      label: 'Mùa đẹp & thời tiết',
      icon: '☀️',
      video: 'assets/avatar/topic_04.mp4',
      title: 'Thời tiết & mùa đẹp nhất đi Phú Yên',
      text:
        '• Tháng 1 – tháng 8: Mùa nắng đẹp, biển xanh êm, rất thuận lợi đi biển đảo và chụp ảnh (đẹp nhất là tháng 3 – tháng 7).\n' +
        '• Tháng 9 – tháng 12: Mùa mưa rào, đôi lúc có gió lớn; nên mở từng điểm trên bản đồ Phú Yên Atlas để xem thời tiết và radar mưa trực tiếp trước khi đi.',
      table_data: {
        columns: ['Giai đoạn', 'Thời tiết', 'Đánh giá'],
        rows: [
          ['Tháng 1 – 2', 'Mát mẻ, nắng dịu', 'Rất dễ chịu'],
          ['Tháng 3 – 7', 'Nắng đẹp, biển trong', 'Đẹp nhất năm'],
          ['Tháng 8', 'Nắng ấm, ít mưa', 'Thuận lợi'],
          ['Tháng 9 – 12', 'Mưa rào, sóng lớn', 'Nên xem dự báo trước'],
        ],
      },
      placeNames: ['Mũi Điện', 'Gành Đá Đĩa', 'Bãi Xép', 'Tháp Nghinh Phong'],
    },
    {
      id: 'luu-tru',
      label: 'Khách sạn & Resort',
      icon: '🏨',
      video: 'assets/avatar/topic_05.mp4',
      title: 'Gợi ý Khách sạn & Resort được yêu thích',
      text:
        'Ở trung tâm Tuy Hòa tiện ăn uống, đi dạo Tháp Nghinh Phong và dễ di chuyển hai tuyến Bắc – Nam. Nếu thích nghỉ dưỡng yên tĩnh, biệt lập bên vịnh biển, khu vực Sông Cầu và Bãi Xép có nhiều resort rất đẹp.',
      table_data: null,
      categoryFilter: 'Khách sạn / Resort',
      keywords: ['resort', 'khach san', 'sala', 'stelia', 'zannier', 'rosa'],
    },
  ];

  const VI_STOPWORDS = new Set([
    'la', 'va', 'cua', 'cho', 'voi', 'cac', 'nhung', 'mot', 'nhu', 'the', 'nao',
    'thi', 'ma', 'hay', 'hoac', 'khi', 'trong', 'ngoai', 'tren', 'duoi', 'nay',
    'co', 'khong', 'duoc', 'bi', 'se', 'dang', 'da', 'rat', 'lam', 'sao', 'gi',
    'hoi', 'minh', 'ban', 'toi', 'em', 'anh', 'chi', 'bac', 'o', 'tai', 'tu',
    'den', 'nen', 'can', 'muon', 'di', 'xem', 'tim', 'goi', 'y', 'phu', 'yen',
    'du', 'lich', 'ngon', 'dep', 'nhat', 'gan', 'dau', 'nhe', 'a',
  ]);

  const CAT_RULES = [
    ['Nhà hàng / Quán ăn', ['hai san', 'quan an', 'nha hang', 'an uong', 'an gi', 'an trua', 'an toi', 'dac san', 'mat ca ngu', 'so huyet', 'banh canh', 'com ga', 'banh hoi', 'banh xeo', 'oc', 'tom hum', 'cha dong']],
    ['Cà phê', ['ca phe', 'cafe', 'coffee', 'tra sua', 'quan nuoc', 'do uong']],
    ['Khách sạn / Resort', ['khach san', 'resort', 'homestay', 'villa', 'nha nghi', 'luu tru', 'nghi duong', 'o dau', 'cho o']],
    ['Điểm tham quan', ['tham quan', 'dia diem', 'thang canh', 'bien', 'ganh da dia', 'mui dien', 'bai mon', 'bai xep', 'thap nghinh phong', 'thap nhan', 'dam o loan', 'hon yen', 'mang lang', 'vung ro']],
    ['Ăn chơi & Giải trí', ['an choi', 'giai tri', 'vui choi', 'cho dem', 'bar', 'pub', 'cam trai']],
  ];

  const DIST_RULES = [
    ['TP. Tuy Hòa', ['tuy hoa', 'nghinh phong', 'thap nhan']],
    ['Huyện Tuy An', ['tuy an', 'ganh da dia', 'dam o loan', 'mang lang', 'hon yen', 'bai xep']],
    ['TX. Sông Cầu', ['song cau', 'xuan dai', 'nhat tu son', 'bai san ho', 'bai om', 'bai rang']],
    ['TX. Đông Hòa', ['dong hoa', 'mui dien', 'bai mon', 'vung ro', 'deo ca']],
    ['Huyện Sông Hinh', ['song hinh']],
    ['Huyện Đồng Xuân', ['dong xuan']],
    ['Huyện Sơn Hòa', ['son hoa', 'van hoa']],
    ['Huyện Phú Hòa', ['phu hoa']],
    ['Huyện Tây Hòa', ['tay hoa', 'da bia']],
  ];

  let els = {};
  let room = null;
  let prewarmRoom = null;
  let prewarmDone = false;
  let prewarmPromise = null;
  let isConnecting = false;
  let isConnected = false;
  let isAudioOnly = false;
  let idleRemaining = IDLE_TIMEOUT_SECONDS;
  let idleInterval = null;
  let hasLiveSpeaking = false;
  let activeQuickId = null;

  function stripAccents(str) {
    if (!str) return '';
    return String(str)
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function phraseIn(phrase, normText) {
    if (!phrase || !normText) return false;
    const esc = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${esc}\\b`).test(normText);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getAllPlaces() {
    if (window.PhuYenAtlas && typeof window.PhuYenAtlas.getPlaces === 'function') {
      const list = window.PhuYenAtlas.getPlaces();
      if (Array.isArray(list) && list.length > 0) return list;
    }
    if (Array.isArray(window.PHUYEN_DATA)) return window.PHUYEN_DATA;
    if (window.PHUYEN_DATA && Array.isArray(window.PHUYEN_DATA.places)) return window.PHUYEN_DATA.places;
    return [];
  }

  function buildMapsUrl(place) {
    if (place.gmaps_url) return place.gmaps_url;
    if (place.lat != null && place.lng != null) {
      return `https://maps.google.com/?q=${place.lat},${place.lng}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((place.name || '') + ' Phú Yên')}`;
  }

  function searchLocalPlaces(query, limit = 4) {
    const places = getAllPlaces();
    const qNorm = stripAccents(query);
    if (!qNorm || !places.length) return { places: [], matchedCats: [], matchedDists: [] };

    const matchedCats = [];
    for (const [cat, kws] of CAT_RULES) {
      if (kws.some((k) => phraseIn(k, qNorm))) matchedCats.push(cat);
    }
    const matchedDists = [];
    for (const [dist, kws] of DIST_RULES) {
      if (kws.some((k) => phraseIn(k, qNorm))) matchedDists.push(dist);
    }
    const qTokens = qNorm.split(' ').filter((t) => t.length > 1 && !VI_STOPWORDS.has(t));

    const scored = [];
    for (const p of places) {
      const nameNorm = stripAccents(p.name);
      const distNorm = stripAccents(p.district);
      const subNorm = stripAccents(p.subcategory);
      const bodyNorm = stripAccents(`${p.highlights || ''} ${p.tagline || ''} ${(p.must_try || []).join(' ')} ${(p.tags || []).join(' ')}`);

      let score = 0;
      if (qNorm.length >= 4 && nameNorm.includes(qNorm)) score += 6.0;
      if (matchedCats.length) {
        score += matchedCats.includes(p.category) ? 2.6 : -0.8;
      }
      if (matchedDists.length) {
        score += matchedDists.includes(p.district) ? 2.4 : -0.4;
      }
      for (const tok of qTokens) {
        if (nameNorm.includes(tok)) score += 1.0;
        else if (subNorm.includes(tok) || bodyNorm.includes(tok) || distNorm.includes(tok)) score += 0.4;
      }
      if (score > 0.45) {
        const rating = Number(p.rating || 4.0);
        const rev = Number(p.review_count || 0);
        score += Math.max(0, (rating - 3.5) * 0.35 + Math.min(rev, 1500) / 2500);
        scored.push({ score, place: p });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return {
      places: scored.slice(0, limit).map((s) => s.place),
      matchedCats,
      matchedDists,
    };
  }

  function pickPlacesForTopic(topic) {
    const places = getAllPlaces();
    if (!places.length) return [];
    const picked = [];
    const used = new Set();

    if (Array.isArray(topic.placeNames)) {
      for (const target of topic.placeNames) {
        const tn = stripAccents(target);
        let best = null;
        let bestRating = -1;
        for (const p of places) {
          if (used.has(p.id)) continue;
          if (stripAccents(p.name).includes(tn)) {
            const r = Number(p.rating || 0);
            if (r > bestRating) {
              bestRating = r;
              best = p;
            }
          }
        }
        if (best) {
          picked.push(best);
          used.add(best.id);
        }
        if (picked.length >= 4) return picked;
      }
    }

    if (topic.categoryFilter) {
      const kws = (topic.keywords || []).map(stripAccents);
      const candidates = places
        .filter((p) => !used.has(p.id) && p.category === topic.categoryFilter)
        .map((p) => {
          const nn = stripAccents(p.name);
          const bn = stripAccents(`${p.highlights || ''} ${p.subcategory || ''}`);
          let sc = Number(p.rating || 4) * 0.5 + Math.min(Number(p.review_count || 0), 1000) / 1000;
          for (const kw of kws) {
            if (nn.includes(kw)) sc += 2.2;
            else if (bn.includes(kw)) sc += 1.0;
          }
          return { sc, p };
        })
        .sort((a, b) => b.sc - a.sc);
      for (const c of candidates) {
        picked.push(c.p);
        used.add(c.p.id);
        if (picked.length >= 4) break;
      }
    }
    return picked;
  }

  function buildDom() {
    if (document.getElementById('pyGuideDrawer')) return;

    // 1. Nút trên header
    const headerActions = document.querySelector('.header-actions');
    if (headerActions && !document.getElementById('openGuideHeaderBtn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'openGuideHeaderBtn';
      btn.className = 'header-pill-btn py-guide-header-btn';
      btn.setAttribute('aria-label', 'Mở Hướng dẫn viên Phú Yên');
      btn.innerHTML =
        '<span aria-hidden="true">🎙️</span>' +
        '<span class="py-guide-header-label-full">Hướng dẫn viên</span>' +
        '<span class="py-guide-header-label-short">Hướng dẫn</span>';
      headerActions.insertBefore(btn, headerActions.firstChild);
    }

    // 2. Tab trên thanh điều hướng dưới (Mobile)
    const mobileNav = document.querySelector('.mobile-nav-bar');
    if (mobileNav && !document.getElementById('tabGuideBtn')) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.id = 'tabGuideBtn';
      tab.className = 'nav-tab py-guide-nav-tab';
      tab.innerHTML =
        '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>' +
        '<path d="M19 10v2a7 7 0 0 1-14 0v-2"/>' +
        '<line x1="12" y1="19" x2="12" y2="22"/>' +
        '</svg>' +
        '<span>Hướng dẫn</span>';
      mobileNav.appendChild(tab);
    }

    // 3. Nút nổi Desktop
    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'pyGuideFab';
    fab.className = 'py-guide-fab';
    fab.innerHTML =
      '<span class="py-guide-fab-icon" aria-hidden="true">🎙️</span>' +
      '<span>Hỏi Hướng Dẫn Viên</span>';
    document.body.appendChild(fab);

    // 4. Backdrop + Drawer
    const backdrop = document.createElement('div');
    backdrop.id = 'pyGuideBackdrop';
    backdrop.className = 'py-guide-backdrop';
    document.body.appendChild(backdrop);

    const drawer = document.createElement('aside');
    drawer.id = 'pyGuideDrawer';
    drawer.className = 'py-guide-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-labelledby', 'pyGuideTitle');
    drawer.innerHTML = `
      <div class="py-guide-header">
        <div class="py-guide-title-wrap">
          <div class="py-guide-avatar-badge" aria-hidden="true">🧭</div>
          <div>
            <h2 class="py-guide-title" id="pyGuideTitle">Hướng dẫn viên Phú Yên</h2>
            <div class="py-guide-status-line" id="pyGuideStatus">Sẵn sàng hỗ trợ 360 địa điểm</div>
          </div>
        </div>
        <button type="button" class="py-guide-close-btn" id="pyGuideCloseBtn" aria-label="Đóng hướng dẫn viên">Đóng</button>
      </div>

      <div class="py-guide-body">
        <div class="py-guide-stage-wrap">
          <div class="py-guide-stage">
            <video id="pyBaseVideo" class="py-guide-video py-guide-video-base" src="assets/avatar/idle_loop.mp4" autoplay loop muted playsinline preload="auto"></video>
            <video id="pyWebrtcVideo" class="py-guide-video py-guide-video-live" autoplay muted playsinline></video>
            <audio id="pyRemoteAudio" autoplay></audio>
            <div id="pyStagePill" class="py-guide-stage-pill">Đang chờ câu hỏi</div>
            <div id="pyIdlePill" class="py-guide-idle-pill">Tự dừng sau 10s</div>
            <button type="button" id="pyUnlockAudioBtn" class="py-guide-unlock-btn">🔊 Bật tiếng</button>
          </div>
          <div id="pyGuideCaption" class="py-guide-caption" aria-live="polite"></div>
        </div>

        <div class="py-guide-controls">
          <button type="button" id="pyConnectBtn" class="py-guide-btn-primary">
            <span aria-hidden="true">🎙️</span>
            <span id="pyConnectBtnText">Trò chuyện trực tiếp</span>
          </button>
        </div>

        <form id="pyAskForm" class="py-guide-ask-form" autocomplete="off">
          <input id="pyAskInput" class="py-guide-ask-input" type="text" placeholder="Hỏi quán hải sản, cà phê, resort, lịch trình..." aria-label="Nhập câu hỏi du lịch Phú Yên">
          <button type="submit" class="py-guide-ask-submit">Hỏi</button>
        </form>

        <div id="pyGuideNotice" class="py-guide-notice" style="display:none;"></div>

        <div>
          <div class="py-guide-section-title">Gợi ý nhanh (xem ngay)</div>
          <div class="py-guide-quick-grid" id="pyQuickGrid"></div>
        </div>

        <div id="pyGuideResult"></div>
      </div>
    `;
    document.body.appendChild(drawer);

    els = {
      openHeaderBtn: document.getElementById('openGuideHeaderBtn'),
      tabBtn: document.getElementById('tabGuideBtn'),
      fab: document.getElementById('pyGuideFab'),
      backdrop: document.getElementById('pyGuideBackdrop'),
      drawer: document.getElementById('pyGuideDrawer'),
      closeBtn: document.getElementById('pyGuideCloseBtn'),
      status: document.getElementById('pyGuideStatus'),
      baseVideo: document.getElementById('pyBaseVideo'),
      liveVideo: document.getElementById('pyWebrtcVideo'),
      remoteAudio: document.getElementById('pyRemoteAudio'),
      stagePill: document.getElementById('pyStagePill'),
      idlePill: document.getElementById('pyIdlePill'),
      unlockBtn: document.getElementById('pyUnlockAudioBtn'),
      caption: document.getElementById('pyGuideCaption'),
      connectBtn: document.getElementById('pyConnectBtn'),
      connectBtnText: document.getElementById('pyConnectBtnText'),
      askForm: document.getElementById('pyAskForm'),
      askInput: document.getElementById('pyAskInput'),
      notice: document.getElementById('pyGuideNotice'),
      quickGrid: document.getElementById('pyQuickGrid'),
      result: document.getElementById('pyGuideResult'),
    };

    renderQuickButtons();
  }

  function renderQuickButtons() {
    els.quickGrid.innerHTML = QUICK_TOPICS.map(
      (t) =>
        `<button type="button" class="py-guide-quick-btn" data-topic-id="${escapeHtml(t.id)}">` +
        `<span aria-hidden="true">${t.icon}</span><span>${escapeHtml(t.label)}</span></button>`
    ).join('');

    els.quickGrid.querySelectorAll('.py-guide-quick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-topic-id');
        const topic = QUICK_TOPICS.find((t) => t.id === id);
        if (topic) showQuickTopic(topic);
      });
    });
  }

  function setNotice(message) {
    if (!message) {
      els.notice.style.display = 'none';
      els.notice.textContent = '';
      return;
    }
    els.notice.textContent = message;
    els.notice.style.display = 'block';
  }

  function setStatus(text, pillText, pillMode) {
    if (text) els.status.textContent = text;
    if (pillText) els.stagePill.textContent = pillText;
    els.stagePill.classList.remove('is-live', 'is-audio');
    if (pillMode === 'live') els.stagePill.classList.add('is-live');
    if (pillMode === 'audio') els.stagePill.classList.add('is-audio');
  }

  function setBaseVideo(src) {
    if (!src) src = 'assets/avatar/idle_loop.mp4';
    if (els.baseVideo.getAttribute('src') === src) return;
    els.baseVideo.setAttribute('src', src);
    els.baseVideo.load();
    const p = els.baseVideo.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }

  function showCaption(text) {
    if (!text) {
      els.caption.classList.remove('visible');
      els.caption.textContent = '';
      return;
    }
    els.caption.textContent = text;
    els.caption.classList.add('visible');
  }

  function renderResultCard(cardData) {
    if (!cardData) return;
    const title = cardData.title || 'Gợi ý du lịch Phú Yên';
    const content = cardData.content || '';
    const sourceRef = cardData.source_ref || 'Phú Yên Atlas — 360 địa điểm thực tế';
    const tableData = cardData.table_data;
    const places = Array.isArray(cardData.places) ? cardData.places : [];

    let tableHtml = '';
    if (tableData && Array.isArray(tableData.columns) && Array.isArray(tableData.rows) && tableData.rows.length) {
      tableHtml =
        '<div class="py-guide-table-wrap"><table class="py-guide-table"><thead><tr>' +
        tableData.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('') +
        '</tr></thead><tbody>' +
        tableData.rows
          .map((row) => '<tr>' + row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('') + '</tr>')
          .join('') +
        '</tbody></table></div>';
    }

    let placesHtml = '';
    if (places.length) {
      placesHtml =
        '<div class="py-guide-places-list">' +
        places
          .map((p) => {
            const ratingHtml = p.rating ? `<span class="py-guide-place-rating">★ ${escapeHtml(p.rating)}</span>` : '';
            const metaParts = [p.category, p.district, p.hours || p.price_range].filter(Boolean);
            const mapsUrl = buildMapsUrl(p);
            const mapBtn = p.id
              ? `<button type="button" class="py-guide-place-btn py-guide-place-btn-map" data-focus-id="${escapeHtml(p.id)}">📍 Xem trên bản đồ</button>`
              : '';
            return `
              <div class="py-guide-place-item">
                <div class="py-guide-place-head">
                  <div class="py-guide-place-name">${escapeHtml(p.name)}</div>
                  ${ratingHtml}
                </div>
                <div class="py-guide-place-meta">${escapeHtml(metaParts.join(' · '))}</div>
                <div class="py-guide-place-actions">
                  ${mapBtn}
                  <a class="py-guide-place-btn py-guide-place-btn-dir" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">🗺️ Chỉ đường</a>
                </div>
              </div>
            `;
          })
          .join('') +
        '</div>';
    }

    els.result.innerHTML = `
      <section class="py-guide-card">
        <h3 class="py-guide-card-title">${escapeHtml(title)}</h3>
        ${content ? `<p class="py-guide-card-text">${escapeHtml(content)}</p>` : ''}
        ${tableHtml}
        ${placesHtml}
        <div class="py-guide-source">${escapeHtml(sourceRef)}</div>
      </section>
    `;

    els.result.querySelectorAll('[data-focus-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-focus-id');
        if (window.PhuYenAtlas && typeof window.PhuYenAtlas.focusPlaceById === 'function') {
          closeDrawer();
          setTimeout(() => {
            window.PhuYenAtlas.focusPlaceById(pid);
          }, 120);
        }
      });
    });
  }

  function showQuickTopic(topic) {
    setNotice('');
    activeQuickId = topic.id;
    els.quickGrid.querySelectorAll('.py-guide-quick-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-topic-id') === topic.id);
    });
    if (!isConnected) {
      setBaseVideo(topic.video);
      setStatus('Đang xem gợi ý nhanh', 'Gợi ý nhanh', '');
    }
    const places = pickPlacesForTopic(topic);
    renderResultCard({
      title: topic.title,
      content: topic.text,
      table_data: topic.table_data,
      places,
      source_ref: 'Phú Yên Atlas — 360 địa điểm thực tế',
    });
  }

  function showLocalSearchResult(query) {
    const res = searchLocalPlaces(query, 4);
    if (!res.places.length) {
      renderResultCard({
        title: `Chưa thấy kết quả cho "${query}"`,
        content: 'Bác thử gõ từ khóa khác như "hải sản Tuy Hòa", "resort Sông Cầu", "cà phê Tuy Hòa", "Gành Đá Đĩa" hoặc bấm "Trò chuyện trực tiếp" để hỏi hướng dẫn viên nhé.',
        places: [],
        source_ref: 'Phú Yên Atlas',
      });
      return;
    }
    const titleParts = [];
    if (res.matchedCats.length) titleParts.push(res.matchedCats.join(' / '));
    else titleParts.push(`Kết quả cho "${query}"`);
    if (res.matchedDists.length) titleParts.push(res.matchedDists.join(' · '));

    renderResultCard({
      title: titleParts.join(' — '),
      content: `Tìm thấy ${res.places.length} địa điểm phù hợp. Bấm "Xem trên bản đồ" để phóng ngay tới vị trí hoặc "Chỉ đường" để mở Google Maps.`,
      places: res.places,
      source_ref: 'Phú Yên Atlas — 360 địa điểm thực tế',
    });
  }

  function resetIdleTimer() {
    idleRemaining = IDLE_TIMEOUT_SECONDS;
    els.idlePill.classList.remove('visible');
  }

  function startIdleTimer() {
    stopIdleTimer();
    idleRemaining = IDLE_TIMEOUT_SECONDS;
    idleInterval = setInterval(() => {
      if (!isConnected) {
        stopIdleTimer();
        return;
      }
      if (hasLiveSpeaking) {
        resetIdleTimer();
        return;
      }
      idleRemaining -= 1;
      if (idleRemaining <= IDLE_SHOW_THRESHOLD && idleRemaining > 0) {
        els.idlePill.textContent = `Tự dừng sau ${idleRemaining}s`;
        els.idlePill.classList.add('visible');
      } else {
        els.idlePill.classList.remove('visible');
      }
      if (idleRemaining <= 0) {
        disconnectSession('Đã tự động dừng sau 25 giây im lặng. Bấm "Chạm để trò chuyện tiếp" khi cần hỏi thêm nhé.');
      }
    }, 1000);
  }

  function stopIdleTimer() {
    if (idleInterval) {
      clearInterval(idleInterval);
      idleInterval = null;
    }
    els.idlePill.classList.remove('visible');
  }

  async function prewarmConnection() {
    if (prewarmDone || prewarmPromise || isConnected || isConnecting) return;
    if (!window.LivekitClient || !window.LivekitClient.Room) return;
    prewarmPromise = (async () => {
      try {
        const res = await fetch(`${SERVICE_BASE_URL}/api/config`);
        if (!res.ok) return;
        const cfg = await res.json();
        if (!cfg || !cfg.livekit_url) return;
        const tempRoom = new window.LivekitClient.Room();
        if (typeof tempRoom.prepareConnection === 'function') {
          await tempRoom.prepareConnection(cfg.livekit_url);
        }
        prewarmRoom = tempRoom;
        prewarmDone = true;
      } catch {
        // Làm ấm ngầm không gây ảnh hưởng trải nghiệm
      } finally {
        prewarmPromise = null;
      }
    })();
  }

  async function sendUserText(text) {
    if (!room || !isConnected) return false;
    try {
      const payload = JSON.stringify({ type: 'USER_TEXT', text });
      const bytes = new TextEncoder().encode(payload);
      await room.localParticipant.publishData(bytes, { reliable: true });
      resetIdleTimer();
      showCaption(`Bạn hỏi: ${text}`);
      return true;
    } catch {
      return false;
    }
  }

  async function connectSession() {
    if (isConnecting) return;
    if (isConnected) {
      await disconnectSession('Đã dừng cuộc trò chuyện.');
      return;
    }
    if (!window.LivekitClient || !window.LivekitClient.Room) {
      setNotice('Đang nạp tính năng giọng nói, bác thử bấm lại sau vài giây nhé.');
      return;
    }

    setNotice('');
    isConnecting = true;
    isAudioOnly = false;
    els.connectBtn.disabled = true;
    els.connectBtnText.textContent = 'Đang kết nối...';
    setStatus('Đang gọi hướng dẫn viên...', 'Đang kết nối...', '');

    try {
      const tokenRes = await fetch(`${SERVICE_BASE_URL}/api/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: DOMAIN_KEY,
          participant_name: 'Du khách Phú Yên',
        }),
      });
      if (!tokenRes.ok) {
        throw new Error('Không thể kết nối hướng dẫn viên lúc này.');
      }
      const data = await tokenRes.json();
      if (!data.token || !data.url) {
        throw new Error('Chưa nhận được thông tin phòng trò chuyện.');
      }

      const LK = window.LivekitClient;
      room = prewarmRoom || new LK.Room({ adaptiveStream: true, dynacast: true });
      prewarmRoom = null;

      room.on(LK.RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === LK.Track.Kind.Video) {
          track.attach(els.liveVideo);
          els.liveVideo.muted = true;
          els.liveVideo.classList.add('is-visible');
          setStatus('Đang trò chuyện trực tiếp', 'Đang trò chuyện', 'live');
          resetIdleTimer();
        } else if (track.kind === LK.Track.Kind.Audio) {
          track.attach(els.remoteAudio);
          const playPromise = els.remoteAudio.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              els.unlockBtn.classList.add('visible');
            });
          }
          resetIdleTimer();
        }
      });

      room.on(LK.RoomEvent.TrackUnsubscribed, (track) => {
        track.detach();
        if (track.kind === LK.Track.Kind.Video) {
          els.liveVideo.classList.remove('is-visible');
        }
      });

      room.on(LK.RoomEvent.AudioPlaybackStatusChanged, () => {
        if (room && !room.canPlaybackAudio) {
          els.unlockBtn.classList.add('visible');
        } else {
          els.unlockBtn.classList.remove('visible');
        }
      });

      room.on(LK.RoomEvent.ActiveSpeakersChanged, (speakers) => {
        hasLiveSpeaking = Array.isArray(speakers) && speakers.length > 0;
        if (hasLiveSpeaking) resetIdleTimer();
      });

      room.on(LK.RoomEvent.DataReceived, (payload) => {
        try {
          const msg = JSON.parse(new TextDecoder().decode(payload));
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'DETAIL_CARD' && msg.data) {
            renderResultCard(msg.data);
            resetIdleTimer();
          } else if (msg.type === 'TRANSCRIPT' && msg.text) {
            showCaption(msg.text);
            resetIdleTimer();
          } else if (msg.type === 'MODE_CHANGE') {
            if (msg.mode === 'AUDIO_ONLY') {
              isAudioOnly = true;
              els.liveVideo.classList.remove('is-visible');
              setStatus('Đang trò chuyện bằng giọng nói', 'Chỉ nghe giọng nói', 'audio');
            } else if (msg.mode === 'AVATAR_VIDEO') {
              isAudioOnly = false;
              setStatus('Đang trò chuyện trực tiếp', 'Đang trò chuyện', 'live');
            }
          }
        } catch {
          // Bỏ qua thông điệp không hợp lệ
        }
      });

      room.on(LK.RoomEvent.Disconnected, () => {
        cleanupAfterDisconnect('Cuộc trò chuyện đã kết thúc. Bấm "Chạm để trò chuyện tiếp" khi cần hỏi thêm.');
      });

      await room.connect(data.url, data.token);
      if (typeof room.startAudio === 'function') {
        try {
          await room.startAudio();
        } catch {
          els.unlockBtn.classList.add('visible');
        }
      }

      isConnected = true;
      els.connectBtn.disabled = false;
      els.connectBtn.classList.add('is-stop');
      els.connectBtnText.textContent = 'Dừng trò chuyện';
      setStatus(
        isAudioOnly ? 'Đang trò chuyện bằng giọng nói' : 'Đã kết nối — bác cứ hỏi nhé',
        isAudioOnly ? 'Chỉ nghe giọng nói' : 'Đang nghe...',
        isAudioOnly ? 'audio' : 'live'
      );
      startIdleTimer();

      // Thử bật micro nhẹ nhàng (nếu PC không có micro thì người dùng vẫn gõ câu hỏi được)
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
      } catch {
        setNotice('Thiết bị chưa bật micro — bác có thể gõ câu hỏi vào ô bên dưới để hướng dẫn viên trả lời bằng giọng nói nhé.');
      }
    } catch (err) {
      cleanupAfterDisconnect('');
      setNotice('Chưa kết nối được hướng dẫn viên lúc này. Bác vẫn có thể gõ câu hỏi hoặc bấm gợi ý nhanh bên dưới để xem ngay nhé.');
    } finally {
      isConnecting = false;
    }
  }

  function cleanupAfterDisconnect(captionText) {
    stopIdleTimer();
    isConnected = false;
    hasLiveSpeaking = false;
    isAudioOnly = false;
    room = null;
    els.liveVideo.classList.remove('is-visible');
    els.liveVideo.srcObject = null;
    els.unlockBtn.classList.remove('visible');
    els.connectBtn.disabled = false;
    els.connectBtn.classList.remove('is-stop');
    els.connectBtnText.textContent = 'Chạm để trò chuyện tiếp';
    setBaseVideo('assets/avatar/idle_loop.mp4');
    setStatus('Sẵn sàng hỗ trợ 360 địa điểm', 'Đang chờ câu hỏi', '');
    if (captionText) showCaption(captionText);
  }

  async function disconnectSession(reasonText) {
    const activeRoom = room;
    cleanupAfterDisconnect(reasonText || '');
    if (activeRoom) {
      try {
        await activeRoom.disconnect();
      } catch {
        // Bỏ qua lỗi ngắt kết nối
      }
    }
  }

  function openDrawer() {
    els.backdrop.classList.add('open');
    els.drawer.classList.add('open');
    if (els.tabBtn) els.tabBtn.classList.add('active');
    if (!activeQuickId && !els.result.innerHTML.trim()) {
      showQuickTopic(QUICK_TOPICS[0]);
    }
    prewarmConnection();
  }

  function closeDrawer() {
    els.backdrop.classList.remove('open');
    els.drawer.classList.remove('open');
    if (els.tabBtn) els.tabBtn.classList.remove('active');
  }

  function bindEvents() {
    if (els.openHeaderBtn) els.openHeaderBtn.addEventListener('click', openDrawer);
    if (els.tabBtn) els.tabBtn.addEventListener('click', openDrawer);
    if (els.fab) els.fab.addEventListener('click', openDrawer);
    els.closeBtn.addEventListener('click', closeDrawer);
    els.backdrop.addEventListener('click', closeDrawer);

    els.connectBtn.addEventListener('click', connectSession);

    els.unlockBtn.addEventListener('click', async () => {
      try {
        if (room && typeof room.startAudio === 'function') {
          await room.startAudio();
        }
        await els.remoteAudio.play();
        els.unlockBtn.classList.remove('visible');
      } catch {
        // Giữ nút để người dùng thử lại
      }
    });

    els.askForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = (els.askInput.value || '').trim();
      if (!q) return;
      els.askInput.value = '';
      setNotice('');
      if (isConnected && room) {
        const sent = await sendUserText(q);
        if (!sent) showLocalSearchResult(q);
      } else {
        showLocalSearchResult(q);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && els.drawer.classList.contains('open')) {
        closeDrawer();
      }
    });
  }

  function init() {
    buildDom();
    bindEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
