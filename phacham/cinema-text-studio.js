/* cinema-text-studio.js V3.1 — Full CapCut Pro + Hook DNA V2 (Hook 64px + Phụ Đề Sạch Nét Không Bóng Mờ + Fix Che Thanh Tab) */
(function () {
  'use strict';

  const STORAGE_KEY = 'catamthanh_cinema_text_v3';
  const RECENT_KEY = 'catamthanh_recent_cinema_combos_v3';

  const FONT_PAIRS = {
    'trailer-cinema': { label: '🎬 Rạp Phim Cao Nét (Oswald)', main: 'Oswald', sub: 'Be Vietnam Pro', accent: 'Dancing Script', badgeTrack: 0.16 },
    'trendy-genz': { label: '💖 Gen Z Phối Viết Tay (Montserrat + Script)', main: 'Montserrat', sub: 'Be Vietnam Pro', accent: 'Dancing Script', badgeTrack: 0.08 },
    'cute-fb': { label: '🧋 Cute Tròn Mũm (Baloo 2 + Mali)', main: 'Baloo 2', sub: 'Mali', accent: 'Pacifico', badgeTrack: 0.05 },
    'luxury-chill': { label: '🌸 Tạp Chí Sang (Playfair + Vietnam)', main: 'Playfair Display', sub: 'Be Vietnam Pro', accent: 'Dancing Script', badgeTrack: 0.14 },
    'blackpink-chic': { label: '⚡ BlackPink Cá Tính (Space Grotesk)', main: 'Space Grotesk', sub: 'Montserrat', accent: 'Pacifico', badgeTrack: 0.12 }
  };

  const SURFACES = {
    'pastel-ombre': '🌈 Pastel Ombre (Hook Đầu)',
    'shining-sweep': '✨ Ánh Sáng Quét Mặt Chữ',
    'extrude-3d': '🧊 Chữ 3D Nổi Khối Dày',
    'multi-outline': '🖊️ Viền Kép Tam Lớp',
    'neon-glow-fast': '💡 Phát Sáng Neon Rạp Phim',
    'hollow-backdrop': '📰 Chữ Rỗng Tạp Chí Sau Lưng',
    'highlighter-bar': '🖍️ Vệt Dạ Quang Sau Chữ',
    'mixed-script': '✍️ Phối 2 Font (Đậm + Viết Tay)'
  };

  const ANIM_IN = {
    'word-pop': '💥 Nảy Từng Từ (Word-Pop Thật)',
    'trailer-zoom-slam': '🎬 Trailer Zoom Dập + Tia Sáng',
    'spring-pop': '🎈 Nảy Lò Xo Đàn Hồi',
    'highlighter-reveal': '🖍️ Quẹt Dạ Quang Lộ Chữ',
    'split-slide': '↔️ Trượt Chéo Hai Hướng',
    'typewriter': '⌨️ Gõ Từng Chữ Có Con Trỏ',
    'curve-rise': '🌀 Trồi Lên Nhẹ Điện Ảnh'
  };

  const ANIM_LOOP = {
    'light-sweep-loop': '✨ Tia Sáng Lướt Chữ',
    'bass-pulse': '🥁 Nhún Theo Nhịp Bass',
    'cute-pendulum': '🎀 Lắc Nhẹ Nghiêng Trục',
    'sparkle-orbit': '🌟 Bụi Sao Lấp Lánh Quanh Chữ'
  };

  const UNDERLINES = {
    'hand-wave': '〰️ Gạch Chân Lượn Sóng Vẽ Tay',
    'double-line': '═ Gạch Đôi Điện Ảnh',
    'glow-bar': '━ Thanh Sáng Gradient',
    'none': '— Không Gạch Chân'
  };

  const END_STYLES = {
    'clean-cinema-float': '🎬 Chữ Nổi Rạp Phim (Không Khung)',
    'pastel-underline-cta': '✨ Chữ Sắc + Thanh Pastel Ngang',
    'soft-tilt-title': '💫 Chữ Nghiêng Nhẹ + Tia Sáng',
    'lyric-typewriter': '⌨️ Gõ Chữ Mời Bình Luận'
  };

  const SUB_DNA_STYLES = {
    'dna-clean-outline': '✨ Phụ Đề DNA V2 Sạch Nét (Không Bóng Mờ)',
    'dna-pastel-pill': '🎀 Phụ Đề Hộp Pastel 1 Màu Phẳng',
    'dna-torn-washi': '📄 Phụ Đề Giấy Xé + Băng Keo Washi',
    'app-default': '⚙️ Dùng Phụ Đề Gốc Của App'
  };

  const PALETTES = [
    { name: 'Candy BlackPink', c1: '#FF5CA8', c2: '#F5EE9E', c3: '#F4A7BB', ink: '#160D1E', subBg: '#160D1E', subText: '#FFFDF7' },
    { name: 'Creamy Rose', c1: '#F4A7BB', c2: '#FFFDF7', c3: '#E9D5FF', ink: '#160D1E', subBg: '#F4A7BB', subText: '#160D1E' },
    { name: 'Cinema Gold Pink', c1: '#F5EE9E', c2: '#FF9EC7', c3: '#FFFFFF', ink: '#160D1E', subBg: '#1E112A', subText: '#F5EE9E' },
    { name: 'Mint Lilac', c1: '#A7F3D0', c2: '#F5EE9E', c3: '#E9D5FF', ink: '#160D1E', subBg: '#160D1E', subText: '#A7F3D0' }
  ];

  const DEFAULT_STATE = {
    aiDesignOn: true,
    aiCopyOn: true,
    cinemaRenderOn: true,
    subDnaMode: 'dna-clean-outline',
    design: {
      fontPair: 'trendy-genz',
      surface: 'extrude-3d',
      animIn: 'word-pop',
      animLoop: 'sparkle-orbit',
      underlineStyle: 'hand-wave',
      badgeStyle: 'torn-sticker',
      endStyle: 'clean-cinema-float',
      paletteIdx: 0,
      curved: 0,
      trailerFlare: true,
      tiltDeg: -1.5
    },
    texts: {
      tag: 'GÓC QUÁN XINH',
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
  let inHookDraw = false, inEndDraw = false, inBorderDraw = false, inSubDraw = false;
  let step6TargetEl = null;

  function loadState() {
    try {
      const r = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (r && typeof r === 'object') {
        const d = { ...DEFAULT_STATE.design, ...(r.design || {}) };
        if (!FONT_PAIRS[d.fontPair]) d.fontPair = 'trendy-genz';
        if (!SURFACES[d.surface]) d.surface = 'extrude-3d';
        if (!ANIM_IN[d.animIn]) d.animIn = 'word-pop';
        if (!ANIM_LOOP[d.animLoop]) d.animLoop = 'sparkle-orbit';
        if (!END_STYLES[d.endStyle]) d.endStyle = 'clean-cinema-float';
        const sm = SUB_DNA_STYLES[r.subDnaMode] ? r.subDnaMode : 'dna-clean-outline';
        return { ...DEFAULT_STATE, ...r, subDnaMode: sm, design: d, texts: { ...DEFAULT_STATE.texts, ...(r.texts || {}) } };
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
  function saveState() {
    layoutCache = null;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }
  function loadRecent() {
    try { const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(a) ? a.slice(-6) : []; } catch { return []; }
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
    link.href = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Be+Vietnam+Pro:wght@600;800;900&family=Dancing+Script:wght@700&family=Mali:wght@600;700&family=Montserrat:wght@700;900&family=Oswald:wght@700&family=Pacifico&family=Playfair+Display:wght@700;900&family=Space+Grotesk:wght@700&display=swap';
    document.head.appendChild(link);
    try {
      if (document.fonts && document.fonts.load) {
        const loads = [
          '700 48px "Oswald"', '900 48px "Montserrat"', '800 48px "Baloo 2"',
          '700 44px "Dancing Script"', '400 40px "Pacifico"', '900 48px "Playfair Display"',
          '700 48px "Space Grotesk"', '800 32px "Be Vietnam Pro"', '700 32px "Mali"'
        ];
        Promise.all(loads.map(f => document.fonts.load(f).catch(() => {}))).then(() => { layoutCache = null; refreshPreview(); });
        document.fonts.ready.then(() => { layoutCache = null; refreshPreview(); });
      }
    } catch {}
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
        { id: 'cin_tag', role: 'tag', text: state.texts.tag || '', x: 0.22, y: 0.16, scale: 0.55, font: f.sub, color: pal.ink, bg: pal.c2, bgStyle: 'pill', anim: state.design.animIn },
        { id: 'cin_badge', role: 'badge', text: state.texts.badge, x: 0.5, y: 0.21, scale: 0.68, font: f.sub, color: pal.subText, bg: pal.subBg, bgStyle: state.design.badgeStyle || 'torn-sticker', anim: state.design.animIn },
        { id: 'cin_hl', role: 'highlight', text: state.texts.highlight, x: 0.5, y: 0.34, scale: 1.32, font: f.main, color: pal.c2, bg: 'none', bgStyle: 'none', anim: state.design.animIn, curved: state.design.curved || 0, underlineStyle: state.design.underlineStyle || 'hand-wave' },
        { id: 'cin_sub', role: 'subline', text: state.texts.subline, x: 0.5, y: 0.47, scale: 0.74, font: f.sub, color: '#FFFDF7', bg: 'none', bgStyle: 'none', anim: state.design.animIn }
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

  function easeOutBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }

  function fitFontSize(c, text, fontName, weight, basePx, maxW) {
    let sz = basePx;
    while (sz > 20) {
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
      const twoLineBase = Math.round(basePx * 0.88);
      const sz = Math.min(
        fitFontSize(c, l1, fontName, '900', twoLineBase, maxW),
        fitFontSize(c, l2, fontName, '900', twoLineBase, maxW)
      );
      return { lines: [l1, l2], fontSize: sz };
    }
    return { lines: [clean], fontSize: fitFontSize(c, clean, fontName, '900', basePx, maxW) };
  }

  function getCachedLayout(c, w) {
    const key = w + '|' + state.design.fontPair + '|' + state.texts.tag + '|' + state.texts.badge + '|' + state.texts.highlight + '|' + state.texts.subline + '|' + state.texts.endTitle + '|' + state.texts.endSub;
    if (layoutCache && layoutCache.key === key) return layoutCache;
    const S = w / 720;
    const fp = FONT_PAIRS[state.design.fontPair] || FONT_PAIRS['trendy-genz'];
    const bStr = cleanTextStr(state.texts.badge).toUpperCase();
    const bSz = bStr ? fitFontSize(c, bStr, fp.sub, '800', Math.round(22 * S), w * 0.78) : 0;
    let bTotalW = 0;
    if (bStr) {
      c.font = `800 ${bSz}px "${fp.sub}", -apple-system, sans-serif`;
      bTotalW = c.measureText(bStr).width;
    }
    const hl = wrapHighlightLines(c, state.texts.highlight, fp.main, Math.round(64 * S), w * 0.86);
    const sStr = cleanTextStr(state.texts.subline);
    const sSz = sStr ? fitFontSize(c, sStr, fp.sub, '700', Math.round(28 * S), w * 0.84) : 0;
    c.font = `700 ${sSz}px "${fp.sub}", -apple-system, sans-serif`;
    const sW = sStr ? c.measureText(sStr).width : 0;

    const eMain = cleanTextStr(state.texts.endTitle) || 'Mấy bà chấm mấy điểm?';
    const eMainSz = fitFontSize(c, eMain, fp.main, '900', Math.round(50 * S), w * 0.86);
    const eSub = cleanTextStr(state.texts.endSub) || 'Comment bên dưới cho tui biết nha';
    const eSubSz = fitFontSize(c, eSub, fp.sub, '700', Math.round(26 * S), w * 0.84);

    layoutCache = { key, bStr, bSz, bTotalW, hl, sStr, sSz, sW, eMain, eMainSz, eSub, eSubSz };
    return layoutCache;
  }

  function drawBadgeBox(c, x, y, w, h, bg, S, styleKind) {
    c.save();
    c.fillStyle = bg;
    if (styleKind === 'torn-sticker') {
      c.beginPath();
      const teeth = 7;
      c.moveTo(x, y); c.lineTo(x + w, y);
      for (let i = 0; i <= teeth; i++) c.lineTo(x + w + (i % 2 === 0 ? 3.5 * S : -2 * S), y + (h * i) / teeth);
      c.lineTo(x, y + h);
      for (let i = teeth; i >= 0; i--) c.lineTo(x + (i % 2 === 0 ? -3.5 * S : 2 * S), y + (h * i) / teeth);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(245, 238, 158, 0.82)';
      c.translate(x + w * 0.5, y);
      c.rotate(-0.07);
      c.fillRect(-18 * S, -5 * S, 36 * S, 9 * S);
    } else {
      const r = Math.min(h / 2, 14 * S);
      c.beginPath();
      if (c.roundRect) c.roundRect(x, y, w, h, r);
      else c.rect(x, y, w, h);
      c.fill();
    }
    c.restore();
  }

  function drawCurvedTextLine(c, text, cx, cy, curveVal, fontSize, fontName, surface, pal, globalT, S, isHook) {
    const chars = Array.from(text);
    if (!chars.length || Math.abs(curveVal) < 0.05) {
      drawStyledLine(c, text, cx, cy, fontSize, fontName, surface, pal, globalT, S, isHook);
      return;
    }
    c.save();
    c.font = `900 ${fontSize}px "${fontName}", -apple-system, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const widths = chars.map(ch => c.measureText(ch).width);
    const totalW = widths.reduce((a, b) => a + b, 0);
    const radius = Math.max(260 * S, (totalW * 1.15) / Math.max(0.25, Math.abs(curveVal) * 1.4));
    const sign = curveVal >= 0 ? 1 : -1;
    const centerY = cy + sign * radius;
    let curAngle = -((totalW / radius) / 2) * sign;

    for (let i = 0; i < chars.length; i++) {
      const halfA = ((widths[i] / 2) / radius) * sign;
      curAngle += halfA;
      c.save();
      c.translate(cx + Math.sin(curAngle) * radius * sign, centerY - Math.cos(curAngle) * radius * sign);
      c.rotate(curAngle);
      c.strokeStyle = pal.ink; c.lineWidth = 7 * S; c.lineJoin = 'round';
      c.strokeText(chars[i], 0, 0);
      c.fillStyle = isHook ? (i % 2 === 0 ? pal.c2 : pal.c1) : '#FFFDF7';
      c.fillText(chars[i], 0, 0);
      c.restore();
      curAngle += halfA;
    }
    c.restore();
  }

  function drawCrispLightAccent(c, w, cy, localT, S) {
    const p = Math.min(1, localT / 0.85);
    const alpha = p < 0.35 ? (p / 0.35) * 0.55 : Math.max(0, 0.55 * (1 - (p - 0.35) / 0.65));
    if (alpha <= 0.02) return;
    c.save();
    const g = c.createLinearGradient(w * 0.08, cy, w * 0.92, cy);
    g.addColorStop(0, 'rgba(245,238,158,0)');
    g.addColorStop(0.5, `rgba(255,253,247,${alpha.toFixed(2)})`);
    g.addColorStop(1, 'rgba(255,92,168,0)');
    c.fillStyle = g;
    c.fillRect(w * 0.08, cy - 2 * S, w * 0.84, 4 * S);
    c.restore();
  }

  function drawVectorSparkles(c, w, cy, t, S) {
    c.save();
    for (let i = 0; i < 8; i++) {
      const px = w * (0.10 + ((i * 23 + 9) % 80) / 100);
      const py = cy + Math.sin(t * 2.3 + i * 1.3) * 58 * S + (i % 2 === 0 ? -48 * S : 48 * S);
      const tw = 0.2 + 0.8 * Math.abs(Math.sin(t * 3.6 + i * 1.7));
      const r = (3.2 + (i % 3) * 1.6) * S * tw;
      c.fillStyle = i % 2 === 0 ? `rgba(245,238,158,${(0.9 * tw).toFixed(2)})` : `rgba(255,158,199,${(0.9 * tw).toFixed(2)})`;
      c.beginPath();
      c.moveTo(px, py - r * 2); c.lineTo(px + r * 0.5, py - r * 0.5);
      c.lineTo(px + r * 2, py); c.lineTo(px + r * 0.5, py + r * 0.5);
      c.lineTo(px, py + r * 2); c.lineTo(px - r * 0.5, py + r * 0.5);
      c.lineTo(px - r * 2, py); c.lineTo(px - r * 0.5, py - r * 0.5);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  function drawStyledLine(c, text, cx, cy, fontSize, fontName, surface, pal, globalT, S, isOpeningHook) {
    c.save();
    const fp = FONT_PAIRS[state.design.fontPair] || FONT_PAIRS['trendy-genz'];
    c.font = `900 ${fontSize}px "${fontName}", -apple-system, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const tw = c.measureText(text).width;

    if (surface === 'hollow-backdrop') {
      c.save();
      c.font = `900 ${Math.round(fontSize * 1.32)}px "${fontName}", sans-serif`;
      c.strokeStyle = 'rgba(245, 238, 158, 0.32)';
      c.lineWidth = 2.5 * S;
      c.strokeText(text, cx + 6 * S, cy - 8 * S);
      c.restore();
    }
    if (surface === 'highlighter-bar') {
      c.save();
      c.fillStyle = pal.c1;
      c.globalAlpha *= 0.82;
      drawBadgeBox(c, cx - tw / 2 - 14 * S, cy - fontSize * 0.42, tw + 28 * S, fontSize * 0.88, pal.c1, S, 'pill');
      c.restore();
    }
    if (surface === 'neon-glow-fast') {
      c.strokeStyle = 'rgba(255, 92, 168, 0.25)'; c.lineWidth = 20 * S; c.lineJoin = 'round'; c.strokeText(text, cx, cy);
      c.strokeStyle = 'rgba(245, 238, 158, 0.35)'; c.lineWidth = 12 * S; c.strokeText(text, cx, cy);
    }
    if (surface === 'extrude-3d') {
      for (let d = 7; d >= 1; d--) {
        c.fillStyle = d > 3 ? pal.ink : pal.c1;
        c.fillText(text, cx + d * 1.4 * S, cy + d * 1.5 * S);
      }
    } else {
      c.fillStyle = 'rgba(22, 13, 30, 0.6)';
      c.fillText(text, cx + 3 * S, cy + 4 * S);
    }
    if (surface === 'multi-outline') {
      c.strokeStyle = pal.c1; c.lineWidth = 14 * S; c.lineJoin = 'round'; c.strokeText(text, cx, cy);
      c.strokeStyle = '#FFFDF7'; c.lineWidth = 10 * S; c.strokeText(text, cx, cy);
    }
    c.strokeStyle = pal.ink; c.lineWidth = 7.5 * S; c.lineJoin = 'round';
    c.strokeText(text, cx, cy);

    if (surface === 'mixed-script') {
      const ws = text.split(' ');
      if (ws.length >= 2) {
        const lastW = ws.pop(), headTxt = ws.join(' ') + ' ';
        c.font = `900 ${fontSize}px "${fontName}", sans-serif`;
        const wHead = c.measureText(headTxt).width;
        const scrSz = Math.round(fontSize * 1.15);
        c.font = `700 ${scrSz}px "${fp.accent || 'Dancing Script'}", cursive, sans-serif`;
        const wTail = c.measureText(lastW).width;
        const startX = cx - (wHead + wTail) / 2;
        c.textAlign = 'left';
        c.font = `900 ${fontSize}px "${fontName}", sans-serif`;
        c.strokeStyle = pal.ink; c.lineWidth = 7.5 * S; c.strokeText(headTxt, startX, cy);
        c.fillStyle = '#FFFDF7'; c.fillText(headTxt, startX, cy);
        c.font = `700 ${scrSz}px "${fp.accent || 'Dancing Script'}", cursive, sans-serif`;
        c.strokeStyle = pal.ink; c.lineWidth = 7.5 * S; c.strokeText(lastW, startX + wHead, cy + 2 * S);
        c.fillStyle = pal.c2; c.fillText(lastW, startX + wHead, cy + 2 * S);
        c.restore();
        return;
      }
    }

    if ((surface === 'pastel-ombre' || surface === 'shining-sweep' || surface === 'extrude-3d') && isOpeningHook) {
      const grad = c.createLinearGradient(cx - tw / 2, cy - fontSize * 0.4, cx + tw / 2, cy + fontSize * 0.4);
      grad.addColorStop(0, pal.c1); grad.addColorStop(0.5, pal.c2); grad.addColorStop(1, pal.c3);
      c.fillStyle = grad;
    } else {
      c.fillStyle = '#FFFDF7';
    }
    c.fillText(text, cx, cy);

    if (surface === 'shining-sweep' || state.design.animLoop === 'light-sweep-loop') {
      const cycle = (globalT * 0.78) % 1.4;
      if (cycle <= 1.0) {
        const sx = (cx - tw * 0.6) + cycle * (tw * 1.2);
        const sg = c.createLinearGradient(sx - 34 * S, cy - fontSize * 0.4, sx + 34 * S, cy + fontSize * 0.4);
        sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.9)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = sg; c.fillText(text, cx, cy);
      }
    }
    c.restore();
  }

  function drawWordPopLine(c, lineTxt, cx, cy, fontSize, fontName, surface, pal, inP, lineIdx, totalLines, globalT, S, isHook) {
    const words = lineTxt.split(' ');
    c.save();
    c.font = `900 ${fontSize}px "${fontName}", -apple-system, sans-serif`;
    const spW = c.measureText(' ').width;
    const widths = words.map(w => c.measureText(w).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + spW * Math.max(0, words.length - 1);
    let x = cx - totalW / 2;
    const baseDelay = lineIdx * 0.22;

    for (let i = 0; i < words.length; i++) {
      const wCenter = x + widths[i] / 2;
      const wStart = baseDelay + (i / Math.max(1, words.length)) * 0.42;
      const wp = Math.min(1, Math.max(0, (inP - wStart) / 0.28));
      if (wp > 0.01) {
        const sc = wp < 1 ? (1.38 - 0.38 * easeOutBack(wp)) : 1;
        c.save();
        c.globalAlpha *= Math.min(1, wp * 2.2);
        c.translate(wCenter, cy);
        c.scale(sc, sc);
        drawStyledLine(c, words[i], 0, 0, fontSize, fontName, surface, pal, globalT, S, isHook);
        c.restore();
      }
      x += widths[i] + spW;
    }
    c.restore();
  }

  function drawUnderlineFx(c, styleKind, cx, y, width, pal, inP, S) {
    if (!styleKind || styleKind === 'none') return;
    const uw = width * easeOutCubic(inP);
    if (uw < 8 * S) return;
    c.save();
    if (styleKind === 'double-line') {
      c.strokeStyle = pal.c2; c.lineWidth = 3 * S;
      c.beginPath(); c.moveTo(cx - uw / 2, y); c.lineTo(cx + uw / 2, y); c.stroke();
      c.strokeStyle = pal.c1; c.lineWidth = 2.5 * S;
      c.beginPath(); c.moveTo(cx - uw * 0.38, y + 7 * S); c.lineTo(cx + uw * 0.38, y + 7 * S); c.stroke();
    } else if (styleKind === 'glow-bar') {
      const g = c.createLinearGradient(cx - uw / 2, y, cx + uw / 2, y);
      g.addColorStop(0, pal.c1); g.addColorStop(0.5, pal.c2); g.addColorStop(1, pal.c3);
      c.fillStyle = g;
      drawBadgeBox(c, cx - uw / 2, y - 2 * S, uw, 5 * S, g, S, 'pill');
    } else {
      c.strokeStyle = pal.c1; c.lineWidth = 4 * S; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - uw / 2, y); c.quadraticCurveTo(cx, y + 8 * S, cx + uw / 2, y - 1 * S); c.stroke();
    }
    c.restore();
  }

  function renderCinemaHookFrame(c, w, h, localT, sceneDur, globalT) {
    if (!state.cinemaRenderOn) return;
    ensureGoogleFonts();
    const S = w / 720, d = state.design, pal = PALETTES[d.paletteIdx % PALETTES.length];
    const fp = FONT_PAIRS[d.fontPair] || FONT_PAIRS['trendy-genz'];
    const lay = getCachedLayout(c, w), cyMain = h * 0.35, twoLines = lay.hl.lines.length >= 2;

    const inP = Math.min(1, Math.max(0, localT / 0.62));
    const outP = sceneDur > 0.6 && localT > sceneDur - 0.22 ? Math.max(0, (sceneDur - localT) / 0.22) : 1;

    c.save();
    c.globalAlpha = Math.min(1, inP * 2.2) * outP;

    let sc = 1, shkX = 0, shkY = 0, yOff = 0;
    if (d.animIn === 'trailer-zoom-slam') {
      sc = inP < 1 ? (1.85 - 0.85 * easeOutCubic(inP)) : 1;
      if (localT > 0.35 && localT < 0.6) {
        const dc = 1 - (localT - 0.35) / 0.25;
        shkX = Math.sin(localT * 90) * 3.5 * S * dc; shkY = Math.cos(localT * 78) * 3 * S * dc;
      }
    } else if (d.animIn === 'spring-pop') sc = 0.5 + 0.5 * easeOutBack(inP);
    else if (d.animIn === 'curve-rise') yOff = (1 - easeOutCubic(inP)) * 45 * S;

    let rot = (d.tiltDeg || 0) * Math.PI / 180;
    if (d.animLoop === 'bass-pulse') sc *= (1 + 0.05 * Math.pow(Math.max(0, Math.sin(globalT * Math.PI * 2.1)), 4));
    else if (d.animLoop === 'cute-pendulum') rot += Math.sin(globalT * 2.5) * 0.03;

    if (d.trailerFlare) drawCrispLightAccent(c, w, cyMain, localT, S);
    if (d.animLoop === 'sparkle-orbit') drawVectorSparkles(c, w, cyMain, globalT, S);

    c.translate(w / 2 + shkX, cyMain + shkY + yOff); c.rotate(rot); c.scale(sc, sc); c.translate(-w / 2, -cyMain);

    const badgeY = cyMain - (twoLines ? 116 : 92) * S;
    const hlStartY = twoLines ? (cyMain - 28 * S) : cyMain;
    const hlStepY = lay.hl.fontSize * 1.16;
    const subY = cyMain + (twoLines ? 108 : 84) * S;

    if (lay.bStr) {
      const bSlide = d.animIn === 'split-slide' ? (1 - easeOutCubic(inP)) * -100 * S : 0;
      const bw = lay.bTotalW + 38 * S, bh = 38 * S;
      drawBadgeBox(c, w / 2 - bw / 2 + bSlide, badgeY - bh / 2, bw, bh, pal.subBg, S, d.badgeStyle || 'torn-sticker');
      c.font = `800 ${lay.bSz}px "${fp.sub}", -apple-system, sans-serif`;
      c.fillStyle = pal.subText; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(lay.bStr, w / 2 + bSlide, badgeY);
    }

    if (lay.hl.lines.length) {
      for (let i = 0; i < lay.hl.lines.length; i++) {
        const lineTxt = lay.hl.lines[i], lineY = hlStartY + i * hlStepY;
        if (d.animIn === 'word-pop') {
          drawWordPopLine(c, lineTxt, w / 2, lineY, lay.hl.fontSize, fp.main, d.surface, pal, inP, i, lay.hl.lines.length, globalT, S, true);
        } else if (d.animIn === 'typewriter') {
          const nC = Math.max(1, Math.ceil(inP * lineTxt.length));
          drawStyledLine(c, lineTxt.slice(0, nC) + (inP < 0.95 ? '|' : ''), w / 2, lineY, lay.hl.fontSize, fp.main, d.surface, pal, globalT, S, true);
        } else if (Math.abs(d.curved || 0) >= 0.05 && lay.hl.lines.length === 1) {
          drawCurvedTextLine(c, lineTxt, w / 2, lineY, d.curved, lay.hl.fontSize, fp.main, d.surface, pal, globalT, S, true);
        } else {
          if (d.animIn === 'highlighter-reveal') {
            c.save(); c.font = `900 ${lay.hl.fontSize}px "${fp.main}", sans-serif`;
            const fw = c.measureText(lineTxt).width + 20 * S;
            c.fillStyle = pal.c2; c.globalAlpha *= 0.85;
            c.fillRect(w / 2 - fw / 2, lineY - lay.hl.fontSize * 0.42, fw * easeOutCubic(inP), lay.hl.fontSize * 0.84);
            c.restore();
          }
          drawStyledLine(c, lineTxt, w / 2, lineY, lay.hl.fontSize, fp.main, d.surface, pal, globalT, S, true);
        }
      }
    }

    if (lay.sStr) {
      const sSlide = d.animIn === 'split-slide' ? (1 - easeOutCubic(inP)) * 100 * S : 0;
      c.font = `700 ${lay.sSz}px "${fp.sub}", -apple-system, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(22, 13, 30, 0.58)'; c.fillText(lay.sStr, w / 2 + sSlide + 2.5 * S, subY + 3 * S);
      c.strokeStyle = pal.ink; c.lineWidth = 5.5 * S; c.lineJoin = 'round'; c.strokeText(lay.sStr, w / 2 + sSlide, subY);
      c.fillStyle = '#FFFDF7'; c.fillText(lay.sStr, w / 2 + sSlide, subY);
      drawUnderlineFx(c, d.underlineStyle || 'hand-wave', w / 2 + sSlide, subY + 24 * S, Math.min(w * 0.58, lay.sW * 0.88), pal, inP, S);
    }
    c.restore();
  }

  function renderCinemaEndFrame(c, w, h, localT, sceneDur, globalT) {
    if (!state.cinemaRenderOn) return;
    ensureGoogleFonts();
    const S = w / 720, d = state.design, pal = PALETTES[d.paletteIdx % PALETTES.length];
    const fp = FONT_PAIRS[d.fontPair] || FONT_PAIRS['trendy-genz'];
    const lay = getCachedLayout(c, w), cy = h * 0.45, inP = Math.min(1, Math.max(0, localT / 0.48));
    const endStyle = d.endStyle || 'clean-cinema-float';

    c.save();
    c.globalAlpha = easeOutCubic(inP);
    if (endStyle === 'soft-tilt-title') {
      c.translate(w / 2, cy); c.rotate(-0.025); c.translate(-w / 2, -cy);
      drawCrispLightAccent(c, w, cy - 22 * S, localT, S);
    }
    const endSurf = d.surface === 'pastel-ombre' ? 'shining-sweep' : d.surface;
    if (d.animIn === 'word-pop') drawWordPopLine(c, lay.eMain, w / 2, cy - 26 * S, lay.eMainSz, fp.main, endSurf, pal, inP, 0, 1, globalT, S, false);
    else drawStyledLine(c, lay.eMain, w / 2, cy - 26 * S, lay.eMainSz, fp.main, endSurf, pal, globalT, S, false);

    if (endStyle === 'pastel-underline-cta') drawUnderlineFx(c, 'glow-bar', w / 2, cy + 12 * S, w * 0.5, pal, inP, S);

    const showLen = (endStyle === 'lyric-typewriter' || endStyle === 'clean-cinema-float') ? Math.max(1, Math.ceil(Math.min(1, localT / 0.78) * lay.eSub.length)) : lay.eSub.length;
    const subTxt = lay.eSub.slice(0, showLen) + (localT < 0.82 && endStyle === 'lyric-typewriter' ? '|' : '');

    c.font = `700 ${lay.eSubSz}px "${fp.sub}", -apple-system, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(22, 13, 30, 0.58)'; c.fillText(subTxt, w / 2 + 2.5 * S, cy + 48 * S);
    c.strokeStyle = pal.ink; c.lineWidth = 5.5 * S; c.lineJoin = 'round'; c.strokeText(subTxt, w / 2, cy + 46 * S);
    c.fillStyle = pal.c2; c.fillText(subTxt, w / 2, cy + 46 * S);
    c.restore();
  }

  // ===== BỘ PHỤ ĐỀ CHUẨN HOOK DNA V2 (SẠCH NÉT, KHÔNG BÓNG MỜ NHÒE, ĐỒNG NHẤT CỠ CHỮ) =====
  function parseHighlightTokens(rawStr) {
    const clean = String(rawStr || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const tokens = [];
    const segs = clean.split(/(\*[^*]+\*)/g);
    for (const seg of segs) {
      if (!seg) continue;
      const isHi = seg.length >= 2 && seg.startsWith('*') && seg.endsWith('*');
      const txt = isHi ? seg.slice(1, -1) : seg;
      const words = txt.split(' ').filter(Boolean);
      for (const w of words) tokens.push({ text: w, hi: isHi });
    }
    return tokens;
  }

  function renderDnaV2SubtitleFrame(c, w, h, seg, localT, sceneDur) {
    if (window.__KEO_SUB_ON === false) return;
    if (!seg) return;
    const raw = String(seg.subTitle || seg.caption || '').trim();
    if (!raw) return;
    const subSel = document.getElementById('subStyleSelect');
    if (subSel && subSel.value === 'none') return;

    ensureGoogleFonts();
    const S = w / 720;
    const pal = PALETTES[state.design.paletteIdx % PALETTES.length];
    const fp = FONT_PAIRS[state.design.fontPair] || FONT_PAIRS['trendy-genz'];
    const fontName = fp.sub || 'Be Vietnam Pro';
    const subMode = state.subDnaMode || 'dna-clean-outline';

    // Nếu câu dài > 11 từ, tự tách vế theo dấu phẩy/chấm đều theo thời lượng cảnh
    let activeText = raw;
    const allWords = raw.replace(/\*/g, '').split(' ').filter(Boolean);
    if (allWords.length > 11 && sceneDur > 2.2) {
      const chunks = raw.split(/[,.;!?]+/).map(x => x.trim()).filter(Boolean);
      if (chunks.length >= 2) {
        const idx = Math.min(chunks.length - 1, Math.max(0, Math.floor((localT / Math.max(0.5, sceneDur)) * chunks.length)));
        activeText = chunks[idx];
      }
    }

    const tokens = parseHighlightTokens(activeText);
    if (!tokens.length) return;

    const posVal = document.getElementById('subPosSelect')?.value || 'bottom';
    const baseY = posVal === 'top' ? h * 0.21 : (posVal === 'middle' ? h * 0.55 : h * 0.77);
    const sz = Math.round(28 * S);
    const maxW = w * 0.84;

    c.save();
    c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
    c.font = `800 ${sz}px "${fontName}", -apple-system, sans-serif`;
    const spW = c.measureText(' ').width;

    // Chia tối đa 2 dòng cân đối, đồng nhất cỡ chữ
    const lines = [[]];
    let curW = 0;
    for (const tk of tokens) {
      const tw = c.measureText(tk.text).width;
      if (lines[lines.length - 1].length > 0 && curW + spW + tw > maxW && lines.length < 2) {
        lines.push([tk]);
        curW = tw;
      } else {
        if (lines[lines.length - 1].length > 0) curW += spW;
        lines[lines.length - 1].push(tk);
        curW += tw;
      }
    }

    const lineWidths = lines.map(ln => ln.reduce((a, t, idx) => a + c.measureText(t.text).width + (idx > 0 ? spW : 0), 0));
    const maxLineW = Math.max(...lineWidths, 40 * S);
    const lineH = sz * 1.32;
    const totalH = lines.length * lineH;
    const startY = baseY - totalH / 2 + lineH / 2;

    const fadeP = Math.min(1, Math.max(0, localT / 0.16));
    c.globalAlpha = fadeP;

    // Vẽ hộp nền 1 màu Pastel phẳng nếu chọn chế độ Hộp / Giấy xé Washi
    if (subMode === 'dna-pastel-pill' || subMode === 'dna-torn-washi') {
      const padX = 22 * S, padY = 10 * S;
      drawBadgeBox(c, w / 2 - maxLineW / 2 - padX, startY - lineH / 2 - padY + 4 * S, maxLineW + padX * 2, totalH + padY * 2 - 8 * S, pal.subBg, S, subMode === 'dna-torn-washi' ? 'torn-sticker' : 'pill');
    }

    c.textAlign = 'left';
    c.textBaseline = 'middle';
    const isDarkBox = (subMode === 'dna-pastel-pill' || subMode === 'dna-torn-washi') && pal.subBg !== '#160D1E' && pal.subBg !== '#1E112A';

    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li], lw = lineWidths[li];
      let x = w / 2 - lw / 2;
      const y = startY + li * lineH;
      for (let ti = 0; ti < ln.length; ti++) {
        const tk = ln[ti];
        c.font = `${tk.hi ? '900' : '800'} ${sz}px "${fontName}", -apple-system, sans-serif`;
        const wTok = c.measureText(tk.text).width;

        if (subMode === 'dna-clean-outline') {
          c.fillStyle = 'rgba(22, 13, 30, 0.58)';
          c.fillText(tk.text, x + 2 * S, y + 2.5 * S);
          c.strokeStyle = pal.ink;
          c.lineWidth = 5.8 * S;
          c.lineJoin = 'round';
          c.strokeText(tk.text, x, y);
          c.fillStyle = tk.hi ? '#FF9EC7' : '#FFFDF7';
          c.fillText(tk.text, x, y);
        } else {
          if (!isDarkBox) {
            c.strokeStyle = '#160D1E'; c.lineWidth = 3 * S; c.lineJoin = 'round';
            c.strokeText(tk.text, x, y);
            c.fillStyle = tk.hi ? pal.c2 : pal.subText;
          } else {
            c.fillStyle = tk.hi ? '#DB2777' : pal.ink;
          }
          c.fillText(tk.text, x, y);
        }
        x += wTok + spW;
      }
    }
    c.restore();
  }

  function getTimeAndScene(args) {
    let c = null, t = -1, segArg = null;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (!c && a && typeof a.save === 'function' && a.canvas) c = a;
      if (t < 0 && typeof a === 'number' && isFinite(a) && a >= 0 && a < 300) t = a;
      if (!segArg && a && typeof a === 'object' && !a.canvas && (a.subTitle !== undefined || a.dur !== undefined || a.start !== undefined)) segArg = a;
    }
    if (t < 0) { const v = document.querySelector('video'); if (v && isFinite(v.currentTime)) t = v.currentTime; }
    if (t < 0) { try { const st = getApi()?.getStateSummary?.(); if (st && typeof st.currentTime === 'number') t = st.currentTime; } catch {} }
    const p = getPlanRef();
    let sceneRole = 'body', localT = t, sceneDur = 3, activeSeg = segArg;
    if (p && p.length && t >= 0) {
      if (!activeSeg) {
        for (const s of p) {
          const stS = Number(s.start || 0), dS = Number(s.dur || 0);
          if (t >= stS && t <= stS + dS + 0.05) { activeSeg = s; break; }
        }
      }
      const s0 = p[0], s0Start = Number(s0.start || 0), s0Dur = Number(s0.dur || 2.8);
      if (t >= s0Start && t <= s0Start + s0Dur + 0.04) { sceneRole = 'hook'; localT = t - s0Start; sceneDur = s0Dur; }
      else if (p.length >= 2) {
        const sL = p[p.length - 1], sLStart = Number(sL.start || 0), sLDur = Number(sL.dur || 2.8);
        if (t >= sLStart && t <= sLStart + sLDur + 0.08) { sceneRole = 'end'; localT = t - sLStart; sceneDur = sLDur; }
      }
    }
    if (activeSeg) {
      const segS = Number(activeSeg.start || 0);
      sceneDur = Number(activeSeg.dur || sceneDur);
      localT = (t >= segS - 0.05 && t <= segS + sceneDur + 0.08) ? Math.max(0, t - segS) : Math.max(0, t);
    }
    return { c, t, sceneRole, localT, sceneDur, activeSeg };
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
            try { lastHookDrawnTs = Math.round(info.t * 1000); renderCinemaHookFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t); return; } finally { inHookDraw = false; }
          }
        }
        return origH.apply(this, arguments);
      };
      wH._cinWrap = 1; window.renderHookWithVisualStyle = wH;
    }

    if (typeof window.renderScenePosterV2 === 'function' && !window.renderScenePosterV2._cinWrap) {
      const origP = window.renderScenePosterV2;
      const wP = function () {
        if (inEndDraw) return origP.apply(this, arguments);
        if (state.cinemaRenderOn) {
          const info = getTimeAndScene(arguments);
          if (info.c && info.sceneRole === 'end') {
            inEndDraw = true;
            try { lastEndDrawnTs = Math.round(info.t * 1000); renderCinemaEndFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t); return; } finally { inEndDraw = false; }
          }
        }
        return origP.apply(this, arguments);
      };
      wP._cinWrap = 1; window.renderScenePosterV2 = wP;
    }

    if (typeof window.drawPerBeatSubtitle === 'function' && !window.drawPerBeatSubtitle._cinSubWrap) {
      const origS = window.drawPerBeatSubtitle;
      const wS = function () {
        if (window.__KEO_SUB_ON === false) return;
        if (inSubDraw) return origS.apply(this, arguments);
        if (state.subDnaMode !== 'app-default') {
          const info = getTimeAndScene(arguments);
          if (info.c && info.activeSeg && (info.activeSeg.subTitle || info.activeSeg.caption)) {
            inSubDraw = true;
            try { renderDnaV2SubtitleFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.activeSeg, info.localT, info.sceneDur); return; } finally { inSubDraw = false; }
          }
        }
        return origS.apply(this, arguments);
      };
      wS._cinSubWrap = 1;
      if (origS._kSub) wS._kSub = 1;
      window.drawPerBeatSubtitle = wS;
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
              if (info.sceneRole === 'hook' && lastHookDrawnTs !== ts) renderCinemaHookFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
              else if (info.sceneRole === 'end' && lastEndDrawnTs !== ts) renderCinemaEndFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
            }
          } finally { inBorderDraw = false; }
        }
        return origB.apply(this, arguments);
      };
      wB._cinFb = 1; window.drawOmbreFrameBorder = wB;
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
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts }], generationConfig: { temperature: 0.82, responseMimeType: 'application/json' } })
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
    if (thumbs.length) { imgs.push(thumbs[0]); if (thumbs.length > 2) imgs.push(thumbs[Math.floor(thumbs.length / 2)]); }
    else if (api?.capturePreviewDataUrl) { const snap = api.capturePreviewDataUrl(224, 398); if (snap) imgs.push(snap); }
    return { dish: dish || 'Món này', idea, sceneSummary, rules, imgs };
  }

  function pickDiverseCombo() {
    const fKeys = Object.keys(FONT_PAIRS).filter(k => k !== state.design.fontPair);
    const sKeys = Object.keys(SURFACES).filter(k => k !== state.design.surface);
    const iKeys = Object.keys(ANIM_IN).filter(k => k !== state.design.animIn);
    const lKeys = Object.keys(ANIM_LOOP);
    const uKeys = Object.keys(UNDERLINES);
    const eKeys = Object.keys(END_STYLES);
    const cand = {
      fontPair: fKeys[Math.floor(Math.random() * fKeys.length)] || 'trendy-genz',
      surface: sKeys[Math.floor(Math.random() * sKeys.length)] || 'extrude-3d',
      animIn: iKeys[Math.floor(Math.random() * iKeys.length)] || 'word-pop',
      animLoop: lKeys[Math.floor(Math.random() * lKeys.length)],
      underlineStyle: uKeys[Math.floor(Math.random() * uKeys.length)],
      badgeStyle: Math.random() > 0.45 ? 'torn-sticker' : 'pill',
      endStyle: eKeys[Math.floor(Math.random() * eKeys.length)],
      paletteIdx: (state.design.paletteIdx + 1) % PALETTES.length,
      curved: Math.random() > 0.72 ? -0.35 : 0,
      trailerFlare: Math.random() > 0.45,
      tiltDeg: Math.random() > 0.5 ? -1.5 : 0
    };
    pushRecent(`${cand.fontPair}|${cand.surface}|${cand.animIn}`);
    return cand;
  }

  async function aiRedesignStyleOnly(silent = false) {
    if (busyAi) return state.design;
    busyAi = true; updatePreviewButtonsState('⏳ Đang đổi bộ hiệu ứng mới...');
    try {
      const ctx = getContextInfo();
      const prompt = `Bạn là Art Director thiết kế chữ CapCut Pro & Trailer cho TikTok nữ 10–20 tuổi.
SẢN PHẨM: "${ctx.dish}". Ý TƯỞNG: "${ctx.idea}".
BẮT BUỘC ĐỔI KHÁC HẲN HIỆN TẠI (đang dùng fontPair="${state.design.fontPair}", surface="${state.design.surface}", animIn="${state.design.animIn}") — PHẢI chọn mã KHÁC cả 3 giá trị trên!
Menu mã hợp lệ:
- fontPair: ${Object.keys(FONT_PAIRS).join(' | ')}
- surface: ${Object.keys(SURFACES).join(' | ')}
- animIn: ${Object.keys(ANIM_IN).join(' | ')}
- animLoop: ${Object.keys(ANIM_LOOP).join(' | ')}
- underlineStyle: ${Object.keys(UNDERLINES).join(' | ')}
- endStyle: ${Object.keys(END_STYLES).join(' | ')}
CẤM lặp lại combo cũ: ${JSON.stringify(recentCombos)}. Chỉ trả JSON:
{"fontPair":"...","surface":"...","animIn":"...","animLoop":"...","underlineStyle":"...","badgeStyle":"torn-sticker|pill","endStyle":"...","paletteIdx":1,"curved":0,"trailerFlare":true,"tiltDeg":-1.5}`;

      const parsed = await callCinemaGemini(prompt);
      undoStack.push(JSON.parse(JSON.stringify(state)));
      if (parsed && FONT_PAIRS[parsed.fontPair] && SURFACES[parsed.surface] && (parsed.fontPair !== state.design.fontPair || parsed.surface !== state.design.surface)) {
        state.design = {
          fontPair: parsed.fontPair,
          surface: parsed.surface,
          animIn: ANIM_IN[parsed.animIn] ? parsed.animIn : 'word-pop',
          animLoop: ANIM_LOOP[parsed.animLoop] ? parsed.animLoop : 'sparkle-orbit',
          underlineStyle: UNDERLINES[parsed.underlineStyle] ? parsed.underlineStyle : 'hand-wave',
          badgeStyle: parsed.badgeStyle === 'pill' ? 'pill' : 'torn-sticker',
          endStyle: END_STYLES[parsed.endStyle] ? parsed.endStyle : 'clean-cinema-float',
          paletteIdx: Math.max(0, Math.min(PALETTES.length - 1, parseInt(parsed.paletteIdx, 10) || 0)),
          curved: Math.max(-0.5, Math.min(0.5, Number(parsed.curved) || 0)),
          trailerFlare: !!parsed.trailerFlare,
          tiltDeg: Number(parsed.tiltDeg) || 0
        };
        pushRecent(`${state.design.fontPair}|${state.design.surface}|${state.design.animIn}`);
      } else {
        state.design = pickDiverseCombo();
      }
      state.cinemaRenderOn = true;
      saveState(); syncActiveHookDna(); renderPreviewPanel(); refreshPreview();
      if (!silent) window.KEO_ASSISTANT?.notify?.('🎨 Đã đổi bộ Kiểu & Hiệu Ứng mới!', `${FONT_PAIRS[state.design.fontPair].label} • ${SURFACES[state.design.surface]} • ${ANIM_IN[state.design.animIn]}`, { durationMs: 3400 });
      return state.design;
    } finally {
      busyAi = false; updatePreviewButtonsState();
    }
  }

  async function aiGenerate3HookOptions(applyFirstImmediately = false) {
    if (busyAi) return null;
    busyAi = true; updatePreviewButtonsState('⏳ AI đang nghĩ 3 câu tự nhiên...');
    try {
      const ctx = getContextInfo();
      const prompt = `Bạn là cô gái Gen Z 19 tuổi đang tự quay clip review TikTok kể chuyện thật cho bạn bè xem (KHÔNG phải nhân viên marketing!).
Nhìn kỹ ảnh kèm theo và bám ĐÚNG món/quán: "${ctx.dish}". Ý tưởng: "${ctx.idea}". Kịch bản: "${ctx.sceneSummary}". ${ctx.rules}

LUẬT VIẾT CÓ CẢM XÚC NHƯ NGƯỜI THẬT:
1. CẤM TUYỆT ĐỐI từ sáo rỗng AI: "đỉnh nóc kịch trần", "siêu phẩm", "mê chữ ê kéo dài", "khoan lướt qua", "đừng bỏ lỡ", "hoàn hảo", "tuyệt vời", "bùng nổ", "đánh thức giác quan", "chân ái", "lộ diện", "cuốn bất ngờ". KHÔNG dùng dấu *!
2. Dùng khẩu ngữ nói thật tự nhiên ngoài đời ("tưởng đâu...", "thiệt sự...", "ưng ghê", "mấy bà", "tui", "giấu kỹ vậy", "đã cái nư").
3. Độ dài ngắn gọn:
   - badge: 2–4 từ mở đầu (hoặc "")
   - highlight: 3–5 từ chốt đắt giá chạm cảm xúc thật
   - subline: 4–8 từ nói tự nhiên
   - endTitle: 3–6 từ câu hỏi cuối thật tự nhiên
   - endSub: 4–8 từ rủ bạn bè bình luận
4. Trả ĐÚNG 3 phương án 3 cảm xúc khác nhau (Bất ngờ thật lòng / Hờn dỗi dễ thương / Thèm thuồng rủ rê):
{"options":[{"styleName":"...","badge":"...","highlight":"...","subline":"...","endTitle":"...","endSub":"..."}]}`;

      const parsed = await callCinemaGemini(prompt, ctx.imgs);
      let opts = (parsed && Array.isArray(parsed.options) && parsed.options.length) ? parsed.options.slice(0, 3) : null;
      if (!opts) {
        opts = [
          { styleName: '😮 Bất ngờ thật lòng', badge: 'TƯỞNG BÌNH THƯỜNG THÔI', highlight: `${ctx.dish.toUpperCase()} NGON XỈU`, subline: 'Uống ngụm đầu tiên là tỉnh cả buổi chiều á', endTitle: 'Mấy bà chấm mấy điểm?', endSub: 'Ai uống rồi vô xác nhận tui cái nha' },
          { styleName: '🥺 Bắt bẻ dễ thương', badge: 'GIẤU KỸ GHÊ NHA', highlight: 'SAO GIỜ TUI MỚI BIẾT', subline: 'Nhìn topping đầy ụ là thấy có tâm rồi đó', endTitle: 'Chiều nay đi thử hông?', endSub: 'Tag nhỏ bạn mê đồ ngọt vô đây lẹ' },
          { styleName: '😋 Rủ rê tự nhiên', badge: 'NẮNG NÓNG NHƯ NÀY', highlight: 'LÀM LY NÀY ĐÃ CÁI NƯ', subline: 'Ngọt thanh mát lạnh hổng bị gắt cổ đâu', endTitle: 'Team nào giơ tay coi?', endSub: 'Mấy bà thích ngọt vừa hay đậm vị' }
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
      tag: cleanTextStr(opt.tag || state.texts.tag),
      badge: cleanTextStr(opt.badge),
      highlight: cleanTextStr(opt.highlight),
      subline: cleanTextStr(opt.subline),
      endTitle: cleanTextStr(opt.endTitle),
      endSub: cleanTextStr(opt.endSub)
    };
    state.cinemaRenderOn = true;
    saveState(); syncActiveHookDna(); renderPreviewPanel(); refreshPreview();
    if (showToast) window.KEO_ASSISTANT?.notify?.('✍️ Đã đổi câu Hook & Kết!', state.texts.highlight, { durationMs: 2800 });
  }

  function toggleOldHookSelectInStep5() {
    const hideOld = !!(state.aiDesignOn || state.aiCopyOn);
    const s5Box = document.getElementById('cinStep5Box');
    if (!s5Box || !s5Box.nextElementSibling) return;
    const lbs = s5Box.nextElementSibling.querySelectorAll('label, span, div, b');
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
          const fieldBox = lb.parentElement, gridBox = fieldBox ? fieldBox.parentElement : null;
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
            <div style="font-weight:900;color:#f5ee9e;margin-bottom:5px;">🎬 Chế Độ Chữ CapCut Pro &amp; Hook DNA V2 (Mặc Định AI):</div>
            <label style="display:flex;align-items:center;gap:6px;margin:0 0 4px;cursor:pointer;">
              <input type="checkbox" id="cinS5DesChk" ${state.aiDesignOn ? 'checked' : ''} style="width:15px;height:15px;margin:0;accent-color:#ff5ca8;" />
              <span>🤖 AI Tự Đề Xuất Font, Chất Liệu &amp; Hiệu Ứng (Đầu, Phụ Đề &amp; Cuối)</span>
            </label>
            <label style="display:flex;align-items:center;gap:6px;margin:0;cursor:pointer;">
              <input type="checkbox" id="cinS5CopyChk" ${state.aiCopyOn ? 'checked' : ''} style="width:15px;height:15px;margin:0;accent-color:#34d399;" />
              <span>✍️ AI Tự Viết Hook &amp; Kết Tự Nhiên Theo SP + Ảnh</span>
            </label>`;
          gridBox.parentNode.insertBefore(box, gridBox);
          document.getElementById('cinS5DesChk').onchange = (e) => { state.aiDesignOn = e.target.checked; saveState(); toggleOldHookSelectInStep5(); updateStep6SummaryLine(); };
          document.getElementById('cinS5CopyChk').onchange = (e) => { state.aiCopyOn = e.target.checked; saveState(); toggleOldHookSelectInStep5(); updateStep6SummaryLine(); };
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
      const sp = document.createElement('div'); sp.id = 'cinS6Badge';
      sp.style.cssText = 'margin-top:4px;color:#f5ee9e;font-weight:800;font-size:11px;';
      step6TargetEl.appendChild(sp);
    }
    const b = document.getElementById('cinS6Badge');
    if (b) {
      const nextTxt = (state.aiDesignOn || state.aiCopyOn)
        ? `🎬 CapCut Pro AI nắm quyền thay Mẫu cũ: ${(state.aiDesignOn ? 'BẬT Đề xuất Hiệu ứng' : 'Tắt')} • ${(state.aiCopyOn ? 'BẬT Viết Hook tự nhiên' : 'Tắt')}`
        : '🎨 Đang dùng Mẫu Chữ Hook chọn tay ở Bước 5';
      if (b.textContent !== nextTxt) b.textContent = nextTxt;
    }
  }

  function render3OptionsBox(opts) {
    const box = document.getElementById('cin3OptsBox'); if (!box) return;
    box.style.display = 'block';
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;"><b style="color:#f5ee9e;font-size:11.5px;">✨ Chạm 1 trong 3 câu để áp lên Preview:</b><button type="button" id="cinClose3Btn" style="width:auto;margin:0;padding:2px 7px;border-radius:99px;background:#334155;color:#fff;border:0;font-size:10.5px;">✕</button></div>`;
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

  function populateManualPicker() {
    const fill = (id, map, curVal) => {
      const el = document.getElementById(id); if (!el) return;
      if (!el.options.length) {
        Object.keys(map).forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = map[k]; el.appendChild(o); });
      }
      el.value = curVal;
    };
    fill('cinPickFont', FONT_PAIRS, state.design.fontPair);
    fill('cinPickSurf', SURFACES, state.design.surface);
    fill('cinPickAnim', ANIM_IN, state.design.animIn);
    fill('cinPickLoop', ANIM_LOOP, state.design.animLoop);
    fill('cinPickEnd', END_STYLES, state.design.endStyle);
    fill('cinPickSub', SUB_DNA_STYLES, state.subDnaMode || 'dna-clean-outline');
    const cSel = document.getElementById('cinPickCurve');
    if (cSel) cSel.value = String(state.design.curved || 0);
  }

  function fixStickyNavOverlap() {
    const nb = document.getElementById('ktabNavBar');
    if (nb && nb.style.position === 'sticky') {
      nb.style.position = 'relative';
      nb.style.top = 'auto';
    }
  }

  function renderPreviewPanel() {
    fixStickyNavOverlap();
    const rc = document.getElementById('reviewCard'), cv = document.getElementById('previewCanvas');
    if (!rc || !cv) return;
    let panel = document.getElementById('cinPreviewPanel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'cinPreviewPanel';
      panel.style.cssText = 'margin:6px auto 8px;padding:9px 10px;max-width:440px;background:#160d1e;border:1.5px solid #f5ee9e;border-radius:13px;color:#fffdf7;font-size:11.5px;';
      panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
          <b style="color:#ff9ec7;">🎬 Studio Chữ &amp; Phụ Đề Hook DNA V2</b>
          <div style="display:flex;gap:4px;">
            <button type="button" id="cinManToggleBtn" style="width:auto;margin:0;padding:3px 8px;border-radius:99px;background:#1e293b;color:#f5ee9e;border:1px solid #475569;font-size:10.5px;font-weight:800;cursor:pointer;">🎛️ Tự chọn</button>
            <button type="button" id="cinUndoBtn" style="width:auto;margin:0;padding:3px 8px;border-radius:99px;background:#334155;color:#cbd5e1;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">↩️</button>
            <button type="button" id="cinToggleRenderBtn" style="width:auto;margin:0;padding:3px 9px;border-radius:99px;border:0;font-size:10.5px;font-weight:900;cursor:pointer;"></button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
          <button type="button" id="cinBtnStyle" style="flex:1;min-width:165px;margin:0;padding:7px 10px;border-radius:10px;background:linear-gradient(135deg,#db2777,#7c3aed);color:#fff;border:1px solid #f5ee9e;font-size:11.5px;font-weight:900;cursor:pointer;">🎨 AI Đổi Kiểu &amp; Hiệu Ứng</button>
          <button type="button" id="cinBtn3Opts" style="flex:1;min-width:165px;margin:0;padding:7px 10px;border-radius:10px;background:linear-gradient(135deg,#0284c7,#059669);color:#fff;border:1px solid #a7f3d0;font-size:11.5px;font-weight:900;cursor:pointer;">✍️ AI Viết Lại 3 Câu Tự Nhiên</button>
        </div>
        <div id="cinManualBox" style="display:none;grid-template-columns:1fr 1fr;gap:5px;padding:6px;margin-bottom:6px;background:#070b14;border:1px dashed #475569;border-radius:9px;">
          <select id="cinPickFont" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;"></select>
          <select id="cinPickSurf" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;"></select>
          <select id="cinPickAnim" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;"></select>
          <select id="cinPickLoop" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;"></select>
          <select id="cinPickEnd" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;"></select>
          <select id="cinPickCurve" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#f5ee9e;border:1px solid #334155;">
            <option value="0">➖ Chữ Thẳng</option>
            <option value="-0.35">🌈 Uốn Cong Vòm</option>
            <option value="0.35">🥣 Uốn Cong Ngửa</option>
          </select>
          <select id="cinPickSub" style="grid-column:1/-1;margin:0;padding:5px;font-size:11px;border-radius:7px;background:#1e112a;color:#a7f3d0;border:1px solid #ff5ca8;"></select>
        </div>
        <div id="cinCurStyleLine" style="font-size:10.5px;color:#cbd5e1;margin-bottom:4px;"></div>
        <div id="cin3OptsBox" style="display:none;margin-top:6px;"></div>`;
      (cv.parentNode || rc).insertBefore(panel, cv);
      document.getElementById('cinBtnStyle').onclick = () => aiRedesignStyleOnly(false);
      document.getElementById('cinBtn3Opts').onclick = () => aiGenerate3HookOptions(false);
      document.getElementById('cinManToggleBtn').onclick = () => {
        const mb = document.getElementById('cinManualBox');
        if (mb) mb.style.display = mb.style.display === 'none' ? 'grid' : 'none';
      };
      document.getElementById('cinUndoBtn').onclick = () => {
        if (!undoStack.length) return;
        state = undoStack.pop(); saveState(); syncActiveHookDna(); renderPreviewPanel(); refreshPreview();
      };
      document.getElementById('cinToggleRenderBtn').onclick = () => {
        state.cinemaRenderOn = !state.cinemaRenderOn; saveState(); renderPreviewPanel(); refreshPreview();
      };
      const onManChange = () => {
        state.design.fontPair = document.getElementById('cinPickFont').value;
        state.design.surface = document.getElementById('cinPickSurf').value;
        state.design.animIn = document.getElementById('cinPickAnim').value;
        state.design.animLoop = document.getElementById('cinPickLoop').value;
        state.design.endStyle = document.getElementById('cinPickEnd').value;
        state.design.curved = parseFloat(document.getElementById('cinPickCurve').value) || 0;
        state.subDnaMode = document.getElementById('cinPickSub').value || 'dna-clean-outline';
        state.cinemaRenderOn = true;
        saveState(); syncActiveHookDna(); renderPreviewPanel(); refreshPreview();
      };
      ['cinPickFont', 'cinPickSurf', 'cinPickAnim', 'cinPickLoop', 'cinPickEnd', 'cinPickCurve', 'cinPickSub'].forEach(id => {
        document.getElementById(id).onchange = onManChange;
      });
    }
    populateManualPicker();
    const tb = document.getElementById('cinToggleRenderBtn');
    if (tb) {
      const lbl = state.cinemaRenderOn ? '✅ Cinema: BẬT' : '⏸️ Cinema: TẮT';
      if (tb.textContent !== lbl) { tb.textContent = lbl; tb.style.background = state.cinemaRenderOn ? '#059669' : '#475569'; tb.style.color = '#fff'; }
    }
    const info = document.getElementById('cinCurStyleLine');
    if (info) {
      const fp = FONT_PAIRS[state.design.fontPair]?.label || state.design.fontPair;
      const sf = SURFACES[state.design.surface] || state.design.surface;
      const sb = SUB_DNA_STYLES[state.subDnaMode] || 'DNA V2';
      const nxt = `${fp} • ${sf} • ${sb}`;
      if (info.textContent !== nxt) info.textContent = nxt;
    }
  }

  async function checkAutoTriggerAfterDirector() {
    const p = getPlanRef(), rc = document.getElementById('reviewCard');
    if (!p || !p.length || !rc || rc.style.display === 'none') return;
    const sig = p.length + '_' + Number(p[0].dur || 0).toFixed(1) + '_' + Number(p[p.length - 1].start || 0).toFixed(1);
    if (sig === lastAutoPlanSig) return;
    lastAutoPlanSig = sig;
    if (!state.aiDesignOn && !state.aiCopyOn) return;
    if (state.aiDesignOn) await aiRedesignStyleOnly(true);
    if (state.aiCopyOn) await aiGenerate3HookOptions(true);
    window.KEO_ASSISTANT?.notify?.('🎬 Đã phối xong chữ CapCut Pro Đầu & Cuối!', `"${state.texts.highlight}"`, { durationMs: 3600 });
  }

  function boot() {
    ensureGoogleFonts();
    installCanvasHooks();
    injectStep5And6Ui();
    renderPreviewPanel();
    syncActiveHookDna();
    setInterval(() => {
      installCanvasHooks();
      fixStickyNavOverlap();
      if (!document.getElementById('cinStep5Box') || !document.getElementById('cinS6Badge')) injectStep5And6Ui();
      if (!document.getElementById('cinPreviewPanel')) renderPreviewPanel();
      checkAutoTriggerAfterDirector();
    }, 2500);

    if (window.KEO_ASSISTANT?.registerTool) {
      window.KEO_ASSISTANT.registerTool(
        { name: 'cinema_change_text_style', description: 'Đổi kiểu chữ, phong cách và hiệu ứng chữ CapCut Pro (giữ nguyên câu chữ Hook & Kết).', parameters: { type: 'OBJECT', properties: {} } },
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