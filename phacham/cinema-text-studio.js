/* cinema-text-studio.js V2 — 60fps Hết Lag • Không Mờ Hậu Cảnh • Không Khung Vuông Cảnh Cuối • Giãn Dòng Thoáng • AI Soi Ảnh Viết Như Người Thật */
(function () {
  'use strict';

  const STORAGE_KEY = 'catamthanh_cinema_text_v1';
  const RECENT_KEY = 'catamthanh_recent_cinema_combos';

  const FONT_PAIRS = {
    'trailer-cinema': { label: '🎬 Rạp Phim Thanh Thoát', main: 'Oswald', sub: 'Be Vietnam Pro', badgeTrack: 0.16 },
    'trendy-genz': { label: '💖 Gen Z Tự Nhiên (Đậm + Viết Tay)', main: 'Montserrat', sub: 'Dancing Script', badgeTrack: 0.08 },
    'cute-fb': { label: '🧋 Cute Đồ Ăn / Trà Sữa', main: 'Baloo 2', sub: 'Mali', badgeTrack: 0.05 },
    'luxury-chill': { label: '🌸 Spa / Cafe Chill Sang', main: 'Playfair Display', sub: 'Be Vietnam Pro', badgeTrack: 0.14 },
    'blackpink-chic': { label: '⚡ BlackPink Chic Sắc Nét', main: 'Space Grotesk', sub: 'Montserrat', badgeTrack: 0.12 }
  };

  const SURFACES = {
    'pastel-ombre': '🌈 Pastel Ombre Nét Căng',
    'shining-sweep': '✨ Ánh Sáng Quét Mặt Chữ',
    'extrude-3d': '🧊 Chữ 3D Nổi Khối Sạch',
    'multi-outline': '🖊️ Viền Kép Tương Phản',
    'clean-white-ink': '🤍 Chữ Trắng Kem Viền Đen Sắc',
    'soft-pink-tag': '🎀 Nhấn Màu Hồng Phấn'
  };

  const ANIM_IN = {
    'trailer-zoom-slam': '🎬 Trailer Zoom Gọn',
    'spring-pop': '🎈 Nảy Lò Xo Mượt',
    'word-pop': '💥 Hiện Từng Từ (Word Pop)',
    'highlighter-reveal': '🖍️ Quẹt Nhấn Nền Nhẹ',
    'split-slide': '↔️ Trượt Nhẹ Hai Hướng',
    'typewriter': '⌨️ Gõ Từng Chữ'
  };

  const ANIM_LOOP = {
    'bass-pulse': '🥁 Nhún Nhẹ Theo Nhịp',
    'light-sweep-loop': '✨ Tia Sáng Lướt Chữ',
    'cute-pendulum': '🎀 Lắc Rất Nhẹ'
  };

  // CẢNH CUỐI KHÔNG DÙNG KHUNG VUÔNG — CHỈ DÙNG CHỮ NỔI THOÁNG TRỰC TIẾP TRÊN VIDEO
  const END_STYLES = {
    'clean-cinema-float': '🎬 Chữ Rạp Phim Nổi Thoáng (Không Khung)',
    'pastel-underline-cta': '✨ Chữ Sắc Nét + Gạch Chân Pastel',
    'soft-tilt-title': '💫 Chữ Nghiêng Nhẹ + Tia Sáng Mảnh',
    'lyric-typewriter': '⌨️ Gõ Chữ Mời Bình Luận Sạch'
  };

  const PALETTES = [
    { name: 'Candy BlackPink', c1: '#FF5CA8', c2: '#F5EE9E', c3: '#F4A7BB', ink: '#160D1E', subBg: '#160D1E', subText: '#FFFDF7' },
    { name: 'Creamy Rose', c1: '#F4A7BB', c2: '#FFFDF7', c3: '#E9D5FF', ink: '#160D1E', subBg: '#F4A7BB', subText: '#160D1E' },
    { name: 'Cinema Gold Pink', c1: '#F5EE9E', c2: '#FF9EC7', c3: '#FFFFFF', ink: '#160D1E', subBg: '#1E112A', subText: '#F5EE9E' },
    { name: 'Lavender Mint', c1: '#E9D5FF', c2: '#A7F3D0', c3: '#FFFDF7', ink: '#160D1E', subBg: '#160D1E', subText: '#A7F3D0' }
  ];

  const DEFAULT_STATE = {
    aiDesignOn: true,
    aiCopyOn: true,
    cinemaRenderOn: true,
    design: {
      fontPair: 'trendy-genz',
      surface: 'shining-sweep',
      animIn: 'trailer-zoom-slam',
      animLoop: 'light-sweep-loop',
      endStyle: 'clean-cinema-float',
      paletteIdx: 0,
      trailerFlare: false,
      tiltDeg: -1.5
    },
    texts: {
      badge: 'QUÁN NÀY GIẤU KỸ GHÊ',
      highlight: 'TRÀ TRÁI CÂY TƯƠI',
      subline: 'Nhìn ly topping ngập mặt là muốn uống liền',
      endTitle: 'Mấy bà chấm mấy điểm?',
      endSub: 'Ở đây có ai ghiền món này giống tui hông'
    }
  };

  let state = loadState();
  let undoStack = [];
  let recentCombos = loadRecent();
  let fontsInjected = false;
  let busyAi = false;
  let lastAutoPlanSig = '';
  let lastHookDrawnTs = -1;
  let lastEndDrawnTs = -1;
  let layoutCache = null;
  let inHookDraw = false, inEndDraw = false, inBorderDraw = false;
  let step5Injected = false, step6TargetEl = null;

  function loadState() {
    try {
      const r = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (r && typeof r === 'object') {
        const d = { ...DEFAULT_STATE.design, ...(r.design || {}) };
        if (!SURFACES[d.surface]) d.surface = 'shining-sweep';
        if (!ANIM_IN[d.animIn]) d.animIn = 'trailer-zoom-slam';
        if (!END_STYLES[d.endStyle]) d.endStyle = 'clean-cinema-float';
        return { ...DEFAULT_STATE, ...r, design: d, texts: { ...DEFAULT_STATE.texts, ...(r.texts || {}) } };
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
  function saveState() {
    layoutCache = null;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }
  function loadRecent() {
    try {
      const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(a) ? a.slice(-6) : [];
    } catch { return []; }
  }
  function pushRecent(comboStr) {
    recentCombos = [...recentCombos.filter(x => x !== comboStr), comboStr].slice(-5);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recentCombos)); } catch {}
  }
  function cleanTextStr(s) {
    return String(s || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  }

  function ensureGoogleFonts() {
    if (fontsInjected) return;
    fontsInjected = true;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Be+Vietnam+Pro:wght@600;800;900&family=Dancing+Script:wght@700&family=Mali:wght@600;700&family=Montserrat:wght@700;900&family=Oswald:wght@700&family=Playfair+Display:wght@700;900&family=Space+Grotesk:wght@700&display=swap';
    document.head.appendChild(link);
  }

  function getApi() { return window.STUDIO_API || null; }
  function getPlanRef() { try { if (typeof plan !== 'undefined' && Array.isArray(plan)) return plan; } catch {} return null; }

  function syncActiveHookDna() {
    try {
      if (!window.ACTIVE_HOOK_DNA || !Array.isArray(window.ACTIVE_HOOK_DNA.layers)) {
        window.ACTIVE_HOOK_DNA = { version: 2, layers: [] };
      }
      const pal = PALETTES[state.design.paletteIdx % PALETTES.length];
      const f = FONT_PAIRS[state.design.fontPair] || FONT_PAIRS['trendy-genz'];
      window.ACTIVE_HOOK_DNA.layers = [
        { id: 'cin_badge', role: 'badge', text: state.texts.badge, x: 0.5, y: 0.22, scale: 0.62, font: f.sub, color: pal.subText, bg: pal.subBg, bgStyle: 'pill', anim: state.design.animIn },
        { id: 'cin_hl', role: 'highlight', text: state.texts.highlight, x: 0.5, y: 0.34, scale: 1.1, font: f.main, color: pal.c2, bg: 'none', bgStyle: 'none', anim: state.design.animIn },
        { id: 'cin_sub', role: 'subline', text: state.texts.subline, x: 0.5, y: 0.45, scale: 0.7, font: f.sub, color: '#FFFDF7', bg: 'none', bgStyle: 'none', anim: state.design.animIn }
      ];
      const dInp = document.getElementById('hookDnaJsonInput');
      if (dInp) dInp.value = JSON.stringify(window.ACTIVE_HOOK_DNA, null, 2);
    } catch {}
  }

  function refreshPreview() {
    try {
      const api = getApi();
      if (!api || typeof api.seekAndPreview !== 'function') return;
      const vid = document.querySelector('video');
      const st = api.getStateSummary ? api.getStateSummary() : null;
      let t = 0.35;
      if (vid && isFinite(vid.currentTime) && vid.currentTime > 0) t = vid.currentTime;
      else if (st && typeof st.currentTime === 'number') t = st.currentTime;
      else if (st && st.scenes && st.scenes[0]) t = Number(st.scenes[0].start || 0) + 0.35;
      api.seekAndPreview(t);
    } catch {}
  }

  // ===== TÍNH TOÁN & CACHE LAYOUT ĐỂ VẼ 60FPS KHÔNG LAG TRÊN SAFARI =====
  function easeOutBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }

  function fitFontSize(c, text, fontName, weight, basePx, maxW) {
    let sz = basePx;
    while (sz > 18) {
      c.font = `${weight} ${sz}px "${fontName}", -apple-system, sans-serif`;
      if (c.measureText(text).width <= maxW) break;
      sz -= 2;
    }
    return sz;
  }

  function wrapHighlightLines(c, text, fontName, basePx, maxW) {
    const clean = cleanTextStr(text);
    if (!clean) return { lines: [], fontSize: basePx };
    c.font = `900 ${basePx}px "${fontName}", -apple-system, sans-serif`;
    if (c.measureText(clean).width <= maxW) return { lines: [clean], fontSize: basePx };
    const words = clean.split(' ');
    if (words.length >= 3) {
      let bestSplit = Math.ceil(words.length / 2), bestDiff = 9999;
      for (let i = 1; i < words.length; i++) {
        const l1 = words.slice(0, i).join(' '), l2 = words.slice(i).join(' ');
        const df = Math.abs(c.measureText(l1).width - c.measureText(l2).width);
        if (df < bestDiff) { bestDiff = df; bestSplit = i; }
      }
      const l1 = words.slice(0, bestSplit).join(' '), l2 = words.slice(bestSplit).join(' ');
      const sz = Math.min(
        fitFontSize(c, l1, fontName, '900', Math.round(basePx * 0.92), maxW),
        fitFontSize(c, l2, fontName, '900', Math.round(basePx * 0.92), maxW)
      );
      return { lines: [l1, l2], fontSize: sz };
    }
    return { lines: [clean], fontSize: fitFontSize(c, clean, fontName, '900', basePx, maxW) };
  }

  function getCachedLayout(c, w) {
    const key = w + '|' + state.design.fontPair + '|' + state.texts.badge + '|' + state.texts.highlight + '|' + state.texts.subline + '|' + state.texts.endTitle + '|' + state.texts.endSub;
    if (layoutCache && layoutCache.key === key) return layoutCache;
    const S = w / 720;
    const fp = FONT_PAIRS[state.design.fontPair] || FONT_PAIRS['trendy-genz'];
    const bStr = cleanTextStr(state.texts.badge).toUpperCase();
    const bSz = bStr ? fitFontSize(c, bStr, fp.sub, '800', Math.round(19 * S), w * 0.74) : 0;
    let bTotalW = 0;
    if (bStr) {
      c.font = `800 ${bSz}px "${fp.sub}", -apple-system, sans-serif`;
      bTotalW = c.measureText(bStr).width + (bStr.length - 1) * (bSz * (fp.badgeTrack || 0.1));
    }
    const hl = wrapHighlightLines(c, state.texts.highlight, fp.main, Math.round(48 * S), w * 0.84);
    const sStr = cleanTextStr(state.texts.subline);
    const sSz = sStr ? fitFontSize(c, sStr, fp.sub, '700', Math.round(25 * S), w * 0.82) : 0;
    c.font = `700 ${sSz}px "${fp.sub}", -apple-system, sans-serif`;
    const sW = sStr ? c.measureText(sStr).width : 0;

    const eMain = cleanTextStr(state.texts.endTitle) || 'Mấy bà chấm mấy điểm?';
    const eMainSz = fitFontSize(c, eMain, fp.main, '900', Math.round(40 * S), w * 0.82);
    const eSub = cleanTextStr(state.texts.endSub) || 'Comment bên dưới cho tui biết nha';
    const eSubSz = fitFontSize(c, eSub, fp.sub, '700', Math.round(23 * S), w * 0.80);

    layoutCache = { key, bStr, bSz, bTotalW, hl, sStr, sSz, sW, eMain, eMainSz, eSub, eSubSz };
    return layoutCache;
  }

  function drawSharpPill(c, x, y, w, h, bg, S) {
    c.save();
    c.fillStyle = bg;
    const r = Math.min(h / 2, 14 * S);
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else c.rect(x, y, w, h);
    c.fill();
    c.restore();
  }

  // CHỈ VẼ TIA SÁNG MẢNH SẮC NÉT — TUYỆT ĐỐI KHÔNG VẼ QUẦNG MỜ TO CHE VIDEO
  function drawCrispLightAccent(c, w, cy, localT, S) {
    const p = Math.min(1, localT / 0.85);
    const alpha = p < 0.35 ? (p / 0.35) * 0.45 : Math.max(0, 0.45 * (1 - (p - 0.35) / 0.65));
    if (alpha <= 0.02) return;
    c.save();
    const g = c.createLinearGradient(w * 0.1, cy, w * 0.9, cy);
    g.addColorStop(0, 'rgba(245,238,158,0)');
    g.addColorStop(0.5, `rgba(255,253,247,${alpha.toFixed(2)})`);
    g.addColorStop(1, 'rgba(255,92,168,0)');
    c.fillStyle = g;
    c.fillRect(w * 0.1, cy - 1.5 * S, w * 0.8, 3 * S);
    c.restore();
  }

  // VẼ CHỮ KHÔNG DÙNG shadowBlur (NHANH GẤP 10 LẦN TRÊN IPHONE SAFARI, NÉT CĂNG KHÔNG ĐỤC)
  function drawStyledLine(c, text, cx, cy, fontSize, fontName, surface, pal, globalT, S, isOpeningHook) {
    c.save();
    c.font = `900 ${fontSize}px "${fontName}", -apple-system, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const tw = c.measureText(text).width;

    if (surface === 'extrude-3d') {
      for (let d = 5; d >= 1; d--) {
        c.fillStyle = d > 2 ? pal.ink : pal.c1;
        c.fillText(text, cx + d * 1.2 * S, cy + d * 1.3 * S);
      }
    } else {
      // Bóng đổ cứng sắc nét (không dùng shadowBlur)
      c.fillStyle = 'rgba(22, 13, 30, 0.52)';
      c.fillText(text, cx + 2.5 * S, cy + 3.5 * S);
    }

    if (surface === 'multi-outline') {
      c.strokeStyle = pal.c1;
      c.lineWidth = 10 * S;
      c.lineJoin = 'round';
      c.strokeText(text, cx, cy);
    }
    c.strokeStyle = pal.ink;
    c.lineWidth = 6.5 * S;
    c.lineJoin = 'round';
    c.strokeText(text, cx, cy);

    if ((surface === 'pastel-ombre' || surface === 'shining-sweep') && isOpeningHook) {
      const grad = c.createLinearGradient(cx - tw / 2, cy - fontSize * 0.4, cx + tw / 2, cy + fontSize * 0.4);
      grad.addColorStop(0, pal.c1);
      grad.addColorStop(0.5, pal.c2);
      grad.addColorStop(1, pal.c3);
      c.fillStyle = grad;
    } else if (surface === 'soft-pink-tag') {
      c.fillStyle = pal.c3;
    } else {
      c.fillStyle = '#FFFDF7';
    }
    c.fillText(text, cx, cy);

    if (surface === 'shining-sweep' || state.design.animLoop === 'light-sweep-loop') {
      const cycle = (globalT * 0.72) % 1.45;
      if (cycle <= 1.0) {
        const sx = (cx - tw * 0.6) + cycle * (tw * 1.2);
        const sg = c.createLinearGradient(sx - 28 * S, cy, sx + 28 * S, cy);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.5, 'rgba(255,255,255,0.85)');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = sg;
        c.fillText(text, cx, cy);
      }
    }
    c.restore();
  }

  function renderCinemaHookFrame(c, w, h, localT, sceneDur, globalT) {
    if (!state.cinemaRenderOn) return;
    ensureGoogleFonts();
    const S = w / 720;
    const d = state.design;
    const pal = PALETTES[d.paletteIdx % PALETTES.length];
    const fp = FONT_PAIRS[d.fontPair] || FONT_PAIRS['trendy-genz'];
    const lay = getCachedLayout(c, w);
    const cyMain = h * 0.34;
    const twoLines = lay.hl.lines.length >= 2;

    const inP = Math.min(1, Math.max(0, localT / 0.48));
    const outP = sceneDur > 0.6 && localT > sceneDur - 0.22 ? Math.max(0, (sceneDur - localT) / 0.22) : 1;

    c.save();
    c.globalAlpha = Math.min(1, inP * 1.9) * outP;

    let sc = 1;
    if (d.animIn === 'trailer-zoom-slam') {
      sc = inP < 1 ? (1.55 - 0.55 * easeOutCubic(inP)) : 1;
    } else if (d.animIn === 'spring-pop') {
      sc = 0.55 + 0.45 * easeOutBack(inP);
    }

    let rot = (d.tiltDeg || 0) * Math.PI / 180;
    if (d.animLoop === 'bass-pulse') {
      sc *= (1 + 0.035 * Math.pow(Math.max(0, Math.sin(globalT * Math.PI * 2.1)), 4));
    } else if (d.animLoop === 'cute-pendulum') {
      rot += Math.sin(globalT * 2.4) * 0.025;
    }

    if (d.trailerFlare) drawCrispLightAccent(c, w, cyMain, localT, S);

    c.translate(w / 2, cyMain);
    c.rotate(rot);
    c.scale(sc, sc);
    c.translate(-w / 2, -cyMain);

    // KHOẢNG CÁCH THOÁNG ĐẸP GIỮA 3 TẦNG (KHÔNG BAO GIỜ DÍNH SÁT)
    const badgeY = cyMain - (twoLines ? 104 : 84) * S;
    const hlStartY = twoLines ? (cyMain - 24 * S) : cyMain;
    const hlStepY = lay.hl.fontSize * 1.18;
    const subY = cyMain + (twoLines ? 96 : 76) * S;

    // 1. BADGE TRÊN
    if (lay.bStr) {
      const bSlide = d.animIn === 'split-slide' ? (1 - easeOutCubic(inP)) * -90 * S : 0;
      const bw = lay.bTotalW + 34 * S, bh = 34 * S;
      drawSharpPill(c, w / 2 - bw / 2 + bSlide, badgeY - bh / 2, bw, bh, pal.subBg, S);
      c.font = `800 ${lay.bSz}px "${fp.sub}", -apple-system, sans-serif`;
      c.fillStyle = pal.subText;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(lay.bStr, w / 2 + bSlide, badgeY);
    }

    // 2. CỤM HIGHLIGHT CHÍNH (1 HOẶC 2 DÒNG THOÁNG MẮT)
    if (lay.hl.lines.length) {
      const joinedFull = lay.hl.lines.join(' ');
      let maxShowWords = 999, maxShowChars = 999;
      if (d.animIn === 'word-pop') maxShowWords = Math.max(1, Math.ceil(easeOutCubic(inP) * joinedFull.split(' ').length));
      else if (d.animIn === 'typewriter') maxShowChars = Math.max(1, Math.ceil(inP * joinedFull.length));

      let usedW = 0, usedCh = 0;
      for (let i = 0; i < lay.hl.lines.length; i++) {
        let lineTxt = lay.hl.lines[i];
        const lineY = hlStartY + i * hlStepY;
        if (d.animIn === 'word-pop') {
          const ws = lineTxt.split(' ');
          const take = Math.max(0, maxShowWords - usedW);
          usedW += ws.length;
          if (take <= 0) continue;
          lineTxt = ws.slice(0, take).join(' ');
        } else if (d.animIn === 'typewriter') {
          const takeC = Math.max(0, maxShowChars - usedCh);
          usedCh += lineTxt.length + 1;
          if (takeC <= 0) continue;
          lineTxt = lineTxt.slice(0, takeC);
        }
        if (d.animIn === 'highlighter-reveal') {
          c.save();
          c.font = `900 ${lay.hl.fontSize}px "${fp.main}", sans-serif`;
          const fw = c.measureText(lay.hl.lines[i]).width + 18 * S;
          c.fillStyle = pal.c2;
          c.globalAlpha *= 0.85;
          c.fillRect(w / 2 - fw / 2, lineY - lay.hl.fontSize * 0.42, fw * easeOutCubic(inP), lay.hl.fontSize * 0.84);
          c.restore();
        }
        drawStyledLine(c, lineTxt, w / 2, lineY, lay.hl.fontSize, fp.main, d.surface, pal, globalT, S, true);
      }
    }

    // 3. SUBLINE DƯỚI (GIÃN CÁCH RỘNG + GẠCH CHÂN MẢNH)
    if (lay.sStr) {
      const sSlide = d.animIn === 'split-slide' ? (1 - easeOutCubic(inP)) * 90 * S : 0;
      c.font = `700 ${lay.sSz}px "${fp.sub}", -apple-system, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(22, 13, 30, 0.55)';
      c.fillText(lay.sStr, w / 2 + sSlide + 2 * S, subY + 2.5 * S);
      c.strokeStyle = pal.ink;
      c.lineWidth = 5 * S;
      c.lineJoin = 'round';
      c.strokeText(lay.sStr, w / 2 + sSlide, subY);
      c.fillStyle = '#FFFDF7';
      c.fillText(lay.sStr, w / 2 + sSlide, subY);

      const uw = Math.min(w * 0.56, lay.sW * 0.85) * easeOutCubic(inP);
      c.strokeStyle = pal.c1;
      c.lineWidth = 3 * S;
      c.beginPath();
      c.moveTo(w / 2 - uw / 2 + sSlide, subY + 22 * S);
      c.quadraticCurveTo(w / 2 + sSlide, subY + 27 * S, w / 2 + uw / 2 + sSlide, subY + 21 * S);
      c.stroke();
    }
    c.restore();
  }

  // CẢNH CUỐI: CHỮ NỔI TRỰC TIẾP TRÊN VIDEO — KHÔNG ĐÓNG KHUNG VUÔNG, KHÔNG LÀM MỜ HẬU CẢNH
  function renderCinemaEndFrame(c, w, h, localT, sceneDur, globalT) {
    if (!state.cinemaRenderOn) return;
    ensureGoogleFonts();
    const S = w / 720;
    const d = state.design;
    const pal = PALETTES[d.paletteIdx % PALETTES.length];
    const fp = FONT_PAIRS[d.fontPair] || FONT_PAIRS['trendy-genz'];
    const lay = getCachedLayout(c, w);
    const cy = h * 0.45;
    const inP = Math.min(1, Math.max(0, localT / 0.45));
    const endStyle = d.endStyle || 'clean-cinema-float';

    c.save();
    c.globalAlpha = easeOutCubic(inP);

    if (endStyle === 'soft-tilt-title') {
      c.translate(w / 2, cy);
      c.rotate(-0.025);
      c.translate(-w / 2, -cy);
      drawCrispLightAccent(c, w, cy - 18 * S, localT, S);
    }

    // Dòng chính kết thúc (phía trên, không khung)
    drawStyledLine(c, lay.eMain, w / 2, cy - 22 * S, lay.eMainSz, fp.main, d.surface === 'pastel-ombre' ? 'shining-sweep' : d.surface, pal, globalT, S, false);

    // Đường gạch chân Pastel mảnh nếu chọn pastel-underline-cta
    if (endStyle === 'pastel-underline-cta') {
      const uw = Math.min(w * 0.52, w * 0.48) * easeOutCubic(inP);
      c.strokeStyle = pal.c1;
      c.lineWidth = 3.5 * S;
      c.beginPath();
      c.moveTo(w / 2 - uw / 2, cy + 10 * S);
      c.lineTo(w / 2 + uw / 2, cy + 10 * S);
      c.stroke();
    }

    // Dòng phụ mời comment (cách xa thoáng 64px bên dưới, gõ từng chữ mượt)
    const showLen = endStyle === 'lyric-typewriter' || endStyle === 'clean-cinema-float'
      ? Math.max(1, Math.ceil(Math.min(1, localT / 0.75) * lay.eSub.length))
      : lay.eSub.length;
    const subTxt = lay.eSub.slice(0, showLen);

    c.font = `700 ${lay.eSubSz}px "${fp.sub}", -apple-system, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(22, 13, 30, 0.55)';
    c.fillText(subTxt, w / 2 + 2 * S, cy + 44 * S);
    c.strokeStyle = pal.ink;
    c.lineWidth = 5 * S;
    c.lineJoin = 'round';
    c.strokeText(subTxt, w / 2, cy + 42 * S);
    c.fillStyle = pal.c2;
    c.fillText(subTxt, w / 2, cy + 42 * S);
    c.restore();
  }

  function getTimeAndScene(args) {
    let c = null, t = -1;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (!c && a && typeof a.save === 'function' && a.canvas) c = a;
      if (t < 0 && typeof a === 'number' && isFinite(a) && a >= 0 && a < 300) t = a;
    }
    if (t < 0) {
      const v = document.querySelector('video');
      if (v && isFinite(v.currentTime)) t = v.currentTime;
    }
    if (t < 0) {
      try {
        const st = getApi()?.getStateSummary?.();
        if (st && typeof st.currentTime === 'number') t = st.currentTime;
      } catch {}
    }
    const p = getPlanRef();
    let sceneRole = 'body', localT = t, sceneDur = 3;
    if (p && p.length && t >= 0) {
      const s0 = p[0], s0Start = Number(s0.start || 0), s0Dur = Number(s0.dur || 2.8);
      if (t >= s0Start && t <= s0Start + s0Dur + 0.04) {
        sceneRole = 'hook'; localT = t - s0Start; sceneDur = s0Dur;
      } else if (p.length >= 2) {
        const sL = p[p.length - 1], sLStart = Number(sL.start || 0), sLDur = Number(sL.dur || 2.8);
        if (t >= sLStart && t <= sLStart + sLDur + 0.08) {
          sceneRole = 'end'; localT = t - sLStart; sceneDur = sLDur;
        }
      }
    }
    return { c, t, sceneRole, localT, sceneDur };
  }

  function installCanvasHooks() {
    if (typeof window.renderHookWithVisualStyle === 'function' && !window.renderHookWithVisualStyle._cinWrap) {
      const origH = window.renderHookWithVisualStyle;
      const wH = function () {
        if (inHookDraw) return origH.apply(this, arguments);
        if (state.cinemaRenderOn) {
          const info = getTimeAndScene(arguments);
          if (info.c && info.sceneRole === 'hook') {
            inHookDraw = true;
            try {
              lastHookDrawnTs = Math.round(info.t * 1000);
              renderCinemaHookFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
              return;
            } finally { inHookDraw = false; }
          }
        }
        return origH.apply(this, arguments);
      };
      wH._cinWrap = 1;
      window.renderHookWithVisualStyle = wH;
    }

    if (typeof window.renderScenePosterV2 === 'function' && !window.renderScenePosterV2._cinWrap) {
      const origP = window.renderScenePosterV2;
      const wP = function () {
        if (inEndDraw) return origP.apply(this, arguments);
        if (state.cinemaRenderOn) {
          const info = getTimeAndScene(arguments);
          if (info.c && info.sceneRole === 'end') {
            inEndDraw = true;
            try {
              lastEndDrawnTs = Math.round(info.t * 1000);
              renderCinemaEndFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
              return;
            } finally { inEndDraw = false; }
          }
        }
        return origP.apply(this, arguments);
      };
      wP._cinWrap = 1;
      window.renderScenePosterV2 = wP;
    }

    if (typeof window.drawOmbreFrameBorder === 'function' && !window.drawOmbreFrameBorder._cinFb) {
      const origB = window.drawOmbreFrameBorder;
      const wB = function () {
        if (!inBorderDraw && state.cinemaRenderOn) {
          inBorderDraw = true;
          try {
            const info = getTimeAndScene(arguments);
            if (info.c && info.t >= 0) {
              const ts = Math.round(info.t * 1000);
              if (info.sceneRole === 'hook' && lastHookDrawnTs !== ts) {
                renderCinemaHookFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
              } else if (info.sceneRole === 'end' && lastEndDrawnTs !== ts) {
                renderCinemaEndFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
              }
            }
          } finally { inBorderDraw = false; }
        }
        return origB.apply(this, arguments);
      };
      wB._cinFb = 1;
      window.drawOmbreFrameBorder = wB;
    }
  }

  async function callCinemaGemini(promptText, imageDataUrls = []) {
    const api = getApi(), keys = api?.getGeminiKeys ? api.getGeminiKeys() : [];
    if (!keys.length) return null;
    const parts = [{ text: promptText }];
    for (const u of imageDataUrls) {
      const idx = String(u || '').indexOf('base64,');
      if (idx > 0) parts.push({ inline_data: { mime_type: 'image/jpeg', data: String(u).slice(idx + 7) } });
    }
    const models = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
    for (const model of models) {
      for (const k of keys) {
        try {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(k)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: { temperature: 0.78, responseMimeType: 'application/json' }
            })
          });
          if (!r.ok) continue;
          const jd = await r.json();
          const raw = String(jd?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
          const i0 = raw.indexOf('{'), i1 = raw.lastIndexOf('}');
          return JSON.parse(i0 >= 0 && i1 > i0 ? raw.slice(i0, i1 + 1) : raw);
        } catch {}
      }
    }
    return null;
  }

  function getContextInfo() {
    const dish = cleanTextStr(document.getElementById('dishGroundTruthInput')?.value || '');
    const idea = cleanTextStr(document.getElementById('bossIdeaInput')?.value || '');
    const p = getPlanRef() || [];
    const sceneSummary = cleanTextStr(p.map((s, i) => `#${i + 1}:${s.subTitle || s.caption || s.note || ''}`).join(' | '));
    const rules = window.KEO_ASSISTANT?.buildPromptRules ? window.KEO_ASSISTANT.buildPromptRules() : '';
    const api = getApi();
    const thumbs = (api?.getSceneThumbs ? api.getSceneThumbs() : []).filter(Boolean);
    const imgs = [];
    if (thumbs.length) {
      imgs.push(thumbs[0]);
      if (thumbs.length > 2) imgs.push(thumbs[Math.floor(thumbs.length / 2)]);
    } else if (api?.capturePreviewDataUrl) {
      const snap = api.capturePreviewDataUrl(224, 398);
      if (snap) imgs.push(snap);
    }
    return { dish: dish || 'Món này', idea, sceneSummary, rules, imgs };
  }

  function pickOfflineDesign() {
    const fKeys = Object.keys(FONT_PAIRS), sKeys = Object.keys(SURFACES), iKeys = Object.keys(ANIM_IN), lKeys = Object.keys(ANIM_LOOP), eKeys = Object.keys(END_STYLES);
    let next = null;
    for (let t = 0; t < 8; t++) {
      const cand = {
        fontPair: fKeys[Math.floor(Math.random() * fKeys.length)],
        surface: sKeys[Math.floor(Math.random() * sKeys.length)],
        animIn: iKeys[Math.floor(Math.random() * iKeys.length)],
        animLoop: lKeys[Math.floor(Math.random() * lKeys.length)],
        endStyle: eKeys[Math.floor(Math.random() * eKeys.length)],
        paletteIdx: Math.floor(Math.random() * PALETTES.length),
        trailerFlare: Math.random() > 0.45,
        tiltDeg: Math.random() > 0.5 ? -1.5 : 0
      };
      const sig = `${cand.fontPair}|${cand.surface}|${cand.animIn}`;
      if (!recentCombos.includes(sig) || t === 7) { next = cand; pushRecent(sig); break; }
    }
    return next;
  }

  async function aiRedesignStyleOnly(silent = false) {
    if (busyAi) return state.design;
    busyAi = true; updatePreviewButtonsState('⏳ Đang đổi kiểu chữ...');
    try {
      const ctx = getContextInfo();
      const prompt = `Bạn là Art Director thiết kế chữ TikTok sạch sẽ, rõ nét, không che video cho nữ trẻ 10–20 tuổi.
SẢN PHẨM: "${ctx.dish}". Ý TƯỞNG: "${ctx.idea}".
Chỉ chọn ĐÚNG mã trong menu:
- fontPair: ${Object.keys(FONT_PAIRS).join(' | ')}
- surface: ${Object.keys(SURFACES).join(' | ')}
- animIn: ${Object.keys(ANIM_IN).join(' | ')}
- animLoop: ${Object.keys(ANIM_LOOP).join(' | ')}
- endStyle: ${Object.keys(END_STYLES).join(' | ')}
CẤM lặp lại combo gần đây: ${JSON.stringify(recentCombos)}. Không thay đổi chữ, chỉ trả JSON:
{"fontPair":"...","surface":"...","animIn":"...","animLoop":"...","endStyle":"...","paletteIdx":0,"trailerFlare":false,"tiltDeg":-1.5}`;

      const parsed = await callCinemaGemini(prompt);
      undoStack.push(JSON.parse(JSON.stringify(state)));
      if (parsed && FONT_PAIRS[parsed.fontPair] && SURFACES[parsed.surface]) {
        state.design = {
          fontPair: parsed.fontPair,
          surface: parsed.surface,
          animIn: ANIM_IN[parsed.animIn] ? parsed.animIn : 'trailer-zoom-slam',
          animLoop: ANIM_LOOP[parsed.animLoop] ? parsed.animLoop : 'light-sweep-loop',
          endStyle: END_STYLES[parsed.endStyle] ? parsed.endStyle : 'clean-cinema-float',
          paletteIdx: Math.max(0, Math.min(PALETTES.length - 1, parseInt(parsed.paletteIdx, 10) || 0)),
          trailerFlare: !!parsed.trailerFlare,
          tiltDeg: Number(parsed.tiltDeg) || 0
        };
        pushRecent(`${state.design.fontPair}|${state.design.surface}|${state.design.animIn}`);
      } else {
        state.design = pickOfflineDesign();
      }
      state.cinemaRenderOn = true;
      saveState(); syncActiveHookDna(); renderPreviewPanel(); refreshPreview();
      if (!silent) window.KEO_ASSISTANT?.notify?.('🎨 Đã đổi Kiểu & Hiệu Ứng Chữ!', `${FONT_PAIRS[state.design.fontPair].label} • ${ANIM_IN[state.design.animIn]}`, { durationMs: 3200 });
      return state.design;
    } finally {
      busyAi = false; updatePreviewButtonsState();
    }
  }

  async function aiGenerate3HookOptions(applyFirstImmediately = false) {
    if (busyAi) return null;
    busyAi = true; updatePreviewButtonsState('⏳ AI đang nghĩ 3 câu thật tự nhiên...');
    try {
      const ctx = getContextInfo();
      const prompt = `Bạn là một cô gái Gen Z 19 tuổi đang tự quay clip review TikTok kể chuyện thật cho bạn bè xem (KHÔNG phải nhân viên marketing viết quảng cáo!).
Nhìn kỹ ảnh khung hình kèm theo và bám ĐÚNG sự thật món/quán: "${ctx.dish}". Ý tưởng: "${ctx.idea}". Kịch bản: "${ctx.sceneSummary}". ${ctx.rules}

QUY TẮC BẮT BUỘC ĐỂ VIẾT NHƯ NGƯỜI THẬT (CÓ CẢM XÚC):
1. CẤM TUYỆT ĐỐI các từ sáo rỗng của AI như: "đỉnh nóc kịch trần", "siêu phẩm", "mê chữ ê kéo dài", "khoan lướt qua", "đừng bỏ lỡ", "hoàn hảo", "tuyệt vời", "bùng nổ", "đánh thức giác quan", "chân ái", "lộ diện". KHÔNG dùng dấu * quanh chữ!
2. Viết bằng khẩu ngữ tự nhiên ngoài đời (dùng từ như: "tưởng đâu...", "thiệt sự...", "ưng ghê", "mấy bà", "tui", "giấu kỹ vậy", "nhìn đã cái nư", "ngon xỉu").
3. Độ dài ngắn gọn sạch sẽ:
   - badge: 2–4 từ mở đầu tò mò/cảm thán (hoặc để "" nếu không cần)
   - highlight: 3–5 từ chốt đắt giá nhất, chạm cảm xúc thật
   - subline: 4–8 từ nói tự nhiên bổ sung ý
   - endTitle: 3–6 từ câu hỏi cuối thật tự nhiên
   - endSub: 4–8 từ rủ bạn bè/khách bình luận
4. Tạo ĐÚNG 3 phương án 3 cảm xúc khác nhau: (1) Bất ngờ / Chân thật, (2) Hờn dỗi / Bắt bẻ dễ thương, (3) Thèm thuồng / Rủ rê đi liền.
Trả JSON thuần: {"options":[{"styleName":"...","badge":"...","highlight":"...","subline":"...","endTitle":"...","endSub":"..."}]}`;

      const parsed = await callCinemaGemini(prompt, ctx.imgs);
      let opts = (parsed && Array.isArray(parsed.options) && parsed.options.length) ? parsed.options.slice(0, 3) : null;
      if (!opts) {
        opts = [
          { styleName: '😮 Bất ngờ chân thật', badge: 'TƯỞNG BÌNH THƯỜNG THÔI', highlight: `${ctx.dish.toUpperCase()} NGON BẤT NGỜ`, subline: 'Uống một ngụm là tỉnh cả buổi chiều luôn á', endTitle: 'Mấy bà chấm mấy điểm?', endSub: 'Ai uống thử rồi vô xác nhận tui cái nha' },
          { styleName: '🥺 Bắt bẻ dễ thương', badge: 'GIẤU KỸ GHÊ NHA', highlight: 'SAO GIỜ MỚI BIẾT CHỖ NÀY', subline: 'Nhìn phần topping đầy ụ là thấy có tâm rồi', endTitle: 'Chiều nay đi thử hông?', endSub: 'Tag nhỏ bạn mê đồ ngọt vô đây lẹ đi' },
          { styleName: '😋 Thèm thuồng tự nhiên', badge: 'NẮNG NÓNG NHƯ NÀY', highlight: 'LÀM MỘT LY LÀ ĐÃ CÁI NƯ', subline: 'Mát lạnh ngọt thanh chứ hổng bị gắt cổ đâu', endTitle: 'Team nào giơ tay coi?', endSub: 'Mấy bà thích ngọt vừa hay đậm vị hơn' }
        ];
      }
      if (applyFirstImmediately && opts[0]) applyTextOption(opts[0], false);
      else render3OptionsBox(opts);
      return opts;
    } finally {
      busyAi = false; updatePreviewButtonsState();
    }
  }

  function applyTextOption(opt, showToast = true) {
    if (!opt) return;
    undoStack.push(JSON.parse(JSON.stringify(state)));
    state.texts = {
      badge: cleanTextStr(opt.badge),
      highlight: cleanTextStr(opt.highlight),
      subline: cleanTextStr(opt.subline),
      endTitle: cleanTextStr(opt.endTitle),
      endSub: cleanTextStr(opt.endSub)
    };
    state.cinemaRenderOn = true;
    saveState(); syncActiveHookDna(); renderPreviewPanel(); refreshPreview();
    if (showToast) window.KEO_ASSISTANT?.notify?.('✍️ Đã đổi câu Hook & Kết mới!', state.texts.highlight, { durationMs: 2800 });
  }

  // ===== GẮN UI BƯỚC 5, BƯỚC 6 & PREVIEW (TỐI ƯU KHÔNG QUÉT DOM LIÊN TỤC) =====
  function toggleOldHookSelectInStep5() {
    const hideOld = !!(state.aiDesignOn || state.aiCopyOn);
    const s5Box = document.getElementById('cinStep5Box');
    if (!s5Box || !s5Box.nextElementSibling) return;
    const grid = s5Box.nextElementSibling;
    const lbs = grid.querySelectorAll('label, span, div, b');
    for (const lb of lbs) {
      if (lb.children.length === 0 && (lb.textContent || '').includes('Mẫu Chữ Hook')) {
        const wrap = lb.parentElement;
        if (wrap && wrap.querySelector('select')) wrap.style.display = hideOld ? 'none' : '';
      }
    }
  }

  function injectStep5And6Ui() {
    if (!document.getElementById('cinStep5Box')) {
      const labels = document.querySelectorAll('label, span, div, b');
      for (const lb of labels) {
        if (lb.children.length > 0) continue;
        const t = (lb.textContent || '').trim();
        if (t.length < 40 && t.indexOf('Mẫu Chữ Hook') >= 0) {
          const fieldBox = lb.parentElement;
          const gridBox = fieldBox ? fieldBox.parentElement : null;
          if (!gridBox || !gridBox.querySelector('select')) continue;

          let pWalk = gridBox, inStep5 = false;
          for (let k = 0; k < 5 && pWalk; k++) {
            const ptx = pWalk.textContent || '';
            if (ptx.indexOf('BƯỚC 5') >= 0 && (ptx.indexOf('BƯỚC 6') < 0 || pWalk.querySelectorAll('select').length >= 3)) { inStep5 = true; break; }
            pWalk = pWalk.parentElement;
          }
          if (!inStep5) continue;

          const box = document.createElement('div');
          box.id = 'cinStep5Box';
          box.style.cssText = 'margin:6px 0 8px;padding:8px 10px;border-radius:12px;background:linear-gradient(135deg,#1e112a,#0b1120);border:1.5px solid #ff5ca8;color:#fffdf7;font-size:11.5px;';
          box.innerHTML = `
            <div style="font-weight:900;color:#f5ee9e;margin-bottom:5px;">🎬 Chế Độ Chữ Trailer &amp; Giọng Thật (Mặc Định AI):</div>
            <label style="display:flex;align-items:center;gap:6px;margin:0 0 4px;cursor:pointer;">
              <input type="checkbox" id="cinS5DesChk" ${state.aiDesignOn ? 'checked' : ''} style="width:15px;height:15px;margin:0;accent-color:#ff5ca8;" />
              <span>🤖 AI Tự Đề Xuất Kiểu Chữ &amp; Hiệu Ứng (Đầu &amp; Cuối)</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;margin:0;cursor:pointer;">
              <input type="checkbox" id="cinS5CopyChk" ${state.aiCopyOn ? 'checked' : ''} style="width:15px;height:15px;margin:0;accent-color:#34d399;" />
              <span>✍️ AI Tự Viết Hook &amp; Kết Có Cảm Xúc Theo SP + Ảnh</span>
            </label>`;
          gridBox.parentNode.insertBefore(box, gridBox);
          document.getElementById('cinS5DesChk').onchange = (e) => { state.aiDesignOn = e.target.checked; saveState(); toggleOldHookSelectInStep5(); updateStep6SummaryLine(); };
          document.getElementById('cinS5CopyChk').onchange = (e) => { state.aiCopyOn = e.target.checked; saveState(); toggleOldHookSelectInStep5(); updateStep6SummaryLine(); };
          step5Injected = true;
          break;
        }
      }
    }
    toggleOldHookSelectInStep5();
    updateStep6SummaryLine();
  }

  function updateStep6SummaryLine() {
    if (!step6TargetEl || !document.body.contains(step6TargetEl)) {
      step6TargetEl = null;
      const all = document.querySelectorAll('div, p, li, span');
      for (const el of all) {
        const tx = el.textContent || '';
        if (tx.indexOf('5. Phong cách đã khóa:') >= 0 && tx.length < 450) {
          if (!step6TargetEl || tx.length < (step6TargetEl.textContent || '').length) step6TargetEl = el;
        }
      }
    }
    if (step6TargetEl && !document.getElementById('cinS6Badge')) {
      const sp = document.createElement('div');
      sp.id = 'cinS6Badge';
      sp.style.cssText = 'margin-top:4px;color:#f5ee9e;font-weight:800;font-size:11px;';
      step6TargetEl.appendChild(sp);
    }
    const b = document.getElementById('cinS6Badge');
    if (b) {
      const nextTxt = (state.aiDesignOn || state.aiCopyOn)
        ? `🎬 Trailer AI đang nắm quyền thay Mẫu cũ: ${(state.aiDesignOn ? 'BẬT Đề xuất Kiểu/Hiệu ứng' : 'Tắt')} • ${(state.aiCopyOn ? 'BẬT Viết Hook tự nhiên' : 'Tắt')}`
        : '🎨 Đang dùng Mẫu Chữ Hook chọn tay ở Bước 5';
      if (b.textContent !== nextTxt) b.textContent = nextTxt;
    }
  }

  function render3OptionsBox(opts) {
    const box = document.getElementById('cin3OptsBox');
    if (!box) return;
    box.style.display = 'block';
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;"><b style="color:#f5ee9e;font-size:11.5px;">✨ Chạm 1 trong 3 câu bên dưới để áp lên Preview:</b><button type="button" id="cinClose3Btn" style="width:auto;margin:0;padding:2px 7px;border-radius:99px;background:#334155;color:#fff;border:0;font-size:10.5px;">✕</button></div>`;
    document.getElementById('cinClose3Btn').onclick = () => { box.style.display = 'none'; };
    opts.forEach((op, idx) => {
      const card = document.createElement('div');
      card.style.cssText = 'background:#070b14;border:1px solid #ff64a8;border-radius:9px;padding:7px 9px;margin-bottom:5px;cursor:pointer;';
      card.innerHTML = `
        <div style="font-weight:900;color:#ff9ec7;font-size:11px;margin-bottom:2px;">${idx + 1}. ${cleanTextStr(op.styleName || 'Phương án ' + (idx + 1))}</div>
        <div style="font-size:11.5px;color:#fffdf7;"><b>Mở đầu:</b> ${op.badge ? `[${cleanTextStr(op.badge)}] ` : ''}<span style="color:#f5ee9e;">${cleanTextStr(op.highlight)}</span> — ${cleanTextStr(op.subline)}</div>
        <div style="font-size:11px;color:#a7f3d0;"><b>Kết thúc:</b> ${cleanTextStr(op.endTitle)} — ${cleanTextStr(op.endSub)}</div>`;
      card.onclick = () => { applyTextOption(op, true); box.style.display = 'none'; };
      box.appendChild(card);
    });
  }

  function updatePreviewButtonsState(loadingTxt = '') {
    const b1 = document.getElementById('cinBtnStyle'), b2 = document.getElementById('cinBtn3Opts');
    if (b1) { b1.disabled = !!loadingTxt; b1.textContent = loadingTxt || '🎨 AI Đổi Kiểu & Hiệu Ứng'; }
    if (b2) { b2.disabled = !!loadingTxt; b2.textContent = loadingTxt ? '⏳ Chờ AI...' : '✍️ AI Viết Lại 3 Câu Tự Nhiên'; }
  }

  function renderPreviewPanel() {
    const rc = document.getElementById('reviewCard'), cv = document.getElementById('previewCanvas');
    if (!rc || !cv) return;
    let panel = document.getElementById('cinPreviewPanel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'cinPreviewPanel';
      panel.style.cssText = 'margin:6px auto 8px;padding:9px 10px;max-width:440px;background:#160d1e;border:1.5px solid #f5ee9e;border-radius:13px;color:#fffdf7;font-size:11.5px;';
      panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
          <b style="color:#ff9ec7;">🎬 Studio Chữ Sạch (Đầu &amp; Cuối)</b>
          <div style="display:flex;gap:4px;">
            <button type="button" id="cinUndoBtn" style="width:auto;margin:0;padding:3px 8px;border-radius:99px;background:#334155;color:#cbd5e1;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">↩️ Hoàn tác</button>
            <button type="button" id="cinToggleRenderBtn" style="width:auto;margin:0;padding:3px 9px;border-radius:99px;border:0;font-size:10.5px;font-weight:900;cursor:pointer;"></button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
          <button type="button" id="cinBtnStyle" style="flex:1;min-width:165px;margin:0;padding:7px 10px;border-radius:10px;background:linear-gradient(135deg,#db2777,#7c3aed);color:#fff;border:1px solid #f5ee9e;font-size:11.5px;font-weight:900;cursor:pointer;">🎨 AI Đổi Kiểu &amp; Hiệu Ứng</button>
          <button type="button" id="cinBtn3Opts" style="flex:1;min-width:165px;margin:0;padding:7px 10px;border-radius:10px;background:linear-gradient(135deg,#0284c7,#059669);color:#fff;border:1px solid #a7f3d0;font-size:11.5px;font-weight:900;cursor:pointer;">✍️ AI Viết Lại 3 Câu Tự Nhiên</button>
        </div>
        <div id="cinCurStyleLine" style="font-size:10.5px;color:#cbd5e1;margin-bottom:4px;"></div>
        <div id="cin3OptsBox" style="display:none;margin-top:6px;"></div>`;
      (cv.parentNode || rc).insertBefore(panel, cv);
      document.getElementById('cinBtnStyle').onclick = () => aiRedesignStyleOnly(false);
      document.getElementById('cinBtn3Opts').onclick = () => aiGenerate3HookOptions(false);
      document.getElementById('cinUndoBtn').onclick = () => {
        if (!undoStack.length) return;
        state = undoStack.pop();
        saveState(); syncActiveHookDna(); renderPreviewPanel(); refreshPreview();
      };
      document.getElementById('cinToggleRenderBtn').onclick = () => {
        state.cinemaRenderOn = !state.cinemaRenderOn;
        saveState(); renderPreviewPanel(); refreshPreview();
      };
    }
    const tb = document.getElementById('cinToggleRenderBtn');
    if (tb) {
      const lbl = state.cinemaRenderOn ? '✅ Cinema: BẬT' : '⏸️ Cinema: TẮT';
      if (tb.textContent !== lbl) {
        tb.textContent = lbl;
        tb.style.background = state.cinemaRenderOn ? '#059669' : '#475569';
        tb.style.color = '#fff';
      }
    }
    const info = document.getElementById('cinCurStyleLine');
    if (info) {
      const fp = FONT_PAIRS[state.design.fontPair]?.label || state.design.fontPair;
      const sf = SURFACES[state.design.surface] || state.design.surface;
      const nxt = `Đang dùng: ${fp} • ${sf} | Kết: "${state.texts.endTitle}"`;
      if (info.textContent !== nxt) info.textContent = nxt;
    }
  }

  async function checkAutoTriggerAfterDirector() {
    const p = getPlanRef();
    const rc = document.getElementById('reviewCard');
    if (!p || !p.length || !rc || rc.style.display === 'none') return;
    const sig = p.length + '_' + Number(p[0].dur || 0).toFixed(1) + '_' + Number(p[p.length - 1].start || 0).toFixed(1);
    if (sig === lastAutoPlanSig) return;
    lastAutoPlanSig = sig;
    if (!state.aiDesignOn && !state.aiCopyOn) return;
    if (state.aiDesignOn) await aiRedesignStyleOnly(true);
    if (state.aiCopyOn) await aiGenerate3HookOptions(true);
    window.KEO_ASSISTANT?.notify?.('🎬 Đã phối xong chữ Đầu & Cuối!', `"${state.texts.highlight}" — chưa ưng bấm viết 3 câu ở Preview nha!`, { durationMs: 3800 });
  }

  function boot() {
    ensureGoogleFonts();
    installCanvasHooks();
    injectStep5And6Ui();
    renderPreviewPanel();
    syncActiveHookDna();
    // Giãn chu kỳ kiểm tra lên 2.5s và bỏ qua nếu đã gắn đủ UI -> hết hoàn toàn lag lướt Safari
    setInterval(() => {
      installCanvasHooks();
      if (!document.getElementById('cinStep5Box') || !document.getElementById('cinS6Badge')) injectStep5And6Ui();
      if (!document.getElementById('cinPreviewPanel')) renderPreviewPanel();
      checkAutoTriggerAfterDirector();
    }, 2500);

    if (window.KEO_ASSISTANT?.registerTool) {
      window.KEO_ASSISTANT.registerTool(
        { name: 'cinema_change_text_style', description: 'Đổi kiểu chữ, phong cách và hiệu ứng chữ (giữ nguyên câu chữ Hook & Kết).', parameters: { type: 'OBJECT', properties: {} } },
        async () => { const d = await aiRedesignStyleOnly(false); return { ok: true, design: d }; }
      );
      window.KEO_ASSISTANT.registerTool(
        { name: 'cinema_rewrite_hook_3_options', description: 'Soi ảnh thật và viết lại danh sách 3 câu Hook mở đầu & kết thúc tự nhiên như người thật.', parameters: { type: 'OBJECT', properties: {} } },
        async () => { const opts = await aiGenerate3HookOptions(false); return { ok: !!opts, options: opts }; }
      );
    }
  }

  window.CINEMA_TEXT_STUDIO = {
    getState: () => state,
    redesignStyle: () => aiRedesignStyleOnly(false),
    rewrite3Options: () => aiGenerate3HookOptions(false),
    applyOption: applyTextOption,
    renderHookFrame: renderCinemaHookFrame,
    renderEndFrame: renderCinemaEndFrame
  };

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else boot();
})();