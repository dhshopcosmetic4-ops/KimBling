/* cinema-text-studio.js — Chữ Trailer Rạp Phim & CapCut Pro (Đầu & Cuối • 5 Font Pairs • 8 Surfaces • 7 AnimIn • Bước 5/6/Preview 3 Câu) */
(function () {
  'use strict';

  const STORAGE_KEY = 'catamthanh_cinema_text_v1';
  const RECENT_KEY = 'catamthanh_recent_cinema_combos';

  const FONT_PAIRS = {
    'trailer-cinema': { label: '🎬 Rạp Phim Hoành Tráng', main: 'Oswald', sub: 'Be Vietnam Pro', badgeTrack: 0.22 },
    'trendy-genz': { label: '💖 Trendy Gen Z (Đậm + Viết Tay)', main: 'Montserrat', sub: 'Dancing Script', badgeTrack: 0.10 },
    'cute-fb': { label: '🧋 Cute Đồ Ăn / Trà Sữa', main: 'Baloo 2', sub: 'Mali', badgeTrack: 0.06 },
    'luxury-chill': { label: '🌸 Spa / Cafe Chill Sang', main: 'Playfair Display', sub: 'Be Vietnam Pro', badgeTrack: 0.18 },
    'blackpink-chic': { label: '⚡ BlackPink Chic Cá Tính', main: 'Space Grotesk', sub: 'Montserrat', badgeTrack: 0.14 }
  };

  const SURFACES = {
    'pastel-ombre': '🌈 Pastel Ombre (Chủ lực Hook)',
    'shining-sweep': '✨ Ánh Sáng Quét Ngang (CapCut Shine)',
    'extrude-3d': '🧊 Chữ 3D Nổi Khối',
    'multi-outline': '🖊️ Viền Kép Sắc Nét',
    'neon-bloom': '💡 Phát Sáng Hào Quang Rạp Phim',
    'hollow-backdrop': '📰 Chữ Rỗng Tạp Chí Phía Sau',
    'glass-badge': '🪟 Thẻ Kính Mờ Glassmorphism',
    'torn-washi': '🎀 Giấy Xé + Băng Keo Washi'
  };

  const ANIM_IN = {
    'trailer-zoom-slam': '🎬 Trailer Zoom Slam + Lens Flare',
    'spring-pop': '🎈 Spring Pop Nảy Lò Xo',
    'word-pop': '💥 Nảy Từng Từ (Word Pop)',
    'highlighter-reveal': '🖍️ Quẹt Dạ Quang Lộ Chữ',
    'blur-sharp': '🌫️ Mờ Nét Dần Điện Ảnh',
    'split-slide': '↔️ Trượt Chéo Hai Hướng',
    'typewriter': '⌨️ Gõ Từng Chữ (Typewriter)'
  };

  const ANIM_LOOP = {
    'bass-pulse': '🥁 Nhún Theo Nhịp Bass',
    'light-sweep-loop': '✨ Tia Sáng Lướt Chữ',
    'cute-pendulum': '🎀 Lắc Nhẹ Dễ Thương'
  };

  const END_STYLES = {
    'trailer-end-title': '🎬 End-Title Trailer Rạp Phim',
    'reply-comment-bubble': '💬 Hộp Thoại Reply Comment TikTok',
    'glass-cinema-cta': '🪟 Thẻ Kính Mờ Sang Chảnh',
    'washi-note-cta': '🎀 Giấy Xé Washi Pastel'
  };

  const PALETTES = [
    { name: 'Candy BlackPink', c1: '#FF5CA8', c2: '#F5EE9E', c3: '#F4A7BB', ink: '#160D1E', subBg: '#160D1E', subText: '#FFFDF7' },
    { name: 'Creamy Rose', c1: '#F4A7BB', c2: '#FFFDF7', c3: '#E9D5FF', ink: '#160D1E', subBg: '#F4A7BB', subText: '#160D1E' },
    { name: 'Cinema Gold Pink', c1: '#F5EE9E', c2: '#FF9EC7', c3: '#FFFFFF', ink: '#160D1E', subBg: '#1E112A', subText: '#F5EE9E' },
    { name: 'Lavender Mint', c1: '#E9D5FF', c2: '#A7F3D0', c3: '#FFFDF7', ink: '#160D1E', subBg: '#E9D5FF', subText: '#160D1E' }
  ];

  const DEFAULT_STATE = {
    aiDesignOn: true,
    aiCopyOn: true,
    cinemaRenderOn: true,
    design: {
      fontPair: 'trailer-cinema',
      surface: 'shining-sweep',
      animIn: 'trailer-zoom-slam',
      animLoop: 'light-sweep-loop',
      endStyle: 'trailer-end-title',
      paletteIdx: 0,
      trailerFlare: true,
      tiltDeg: -2
    },
    texts: {
      badge: 'CHỈ TRONG HÔM NAY',
      highlight: 'MÓN ĐỈNH PHẢI THỬ',
      subline: 'Nhìn là mê ngay từ giây đầu ✨',
      endTitle: 'BẠN CHẤM MẤY ĐIỂM?',
      endSub: 'Comment bên dưới cho mình biết nha 👇'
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
  let hooksWrapped = false;

  function loadState() {
    try {
      const r = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (r && typeof r === 'object') {
        return {
          ...DEFAULT_STATE,
          ...r,
          design: { ...DEFAULT_STATE.design, ...(r.design || {}) },
          texts: { ...DEFAULT_STATE.texts, ...(r.texts || {}) }
        };
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
  function saveState() {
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

  function ensureGoogleFonts() {
    if (fontsInjected) return;
    fontsInjected = true;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Be+Vietnam+Pro:wght@600;800;900&family=Dancing+Script:wght@700&family=Mali:wght@600;700&family=Montserrat:wght@700;900&family=Oswald:wght@700&family=Playfair+Display:wght@700;900&family=Space+Grotesk:wght@700&display=swap';
    document.head.appendChild(link);
    try {
      if (document.fonts && document.fonts.load) {
        ['700 40px "Oswald"', '900 40px "Montserrat"', '800 40px "Baloo 2"', '700 36px "Dancing Script"', '700 40px "Playfair Display"', '700 36px "Be Vietnam Pro"'].forEach(f => {
          document.fonts.load(f).catch(() => {});
        });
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
      const f = FONT_PAIRS[state.design.fontPair] || FONT_PAIRS['trailer-cinema'];
      window.ACTIVE_HOOK_DNA.layers = [
        { id: 'cin_badge', role: 'badge', text: state.texts.badge, x: 0.5, y: 0.25, scale: 0.65, font: f.sub, color: pal.subText, bg: pal.subBg, bgStyle: state.design.surface === 'torn-washi' ? 'torn-sticker' : 'pill', anim: state.design.animIn },
        { id: 'cin_hl', role: 'highlight', text: state.texts.highlight, x: 0.5, y: 0.34, scale: 1.15, font: f.main, color: pal.c2, bg: 'none', bgStyle: 'none', anim: state.design.animIn },
        { id: 'cin_sub', role: 'subline', text: state.texts.subline, x: 0.5, y: 0.43, scale: 0.72, font: f.sub, color: '#FFFDF7', bg: 'none', bgStyle: 'none', anim: state.design.animIn }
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

  // ===== ENGINE VẼ CHỮ TRAILER & CAPCUT PRO TRÊN CANVAS 2D =====
  function easeOutBack(x) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }

  function fitFontSize(c, text, fontName, weight, basePx, maxW) {
    let sz = basePx;
    while (sz > 16) {
      c.font = `${weight} ${sz}px "${fontName}", -apple-system, sans-serif`;
      if (c.measureText(text).width <= maxW) break;
      sz -= 2;
    }
    return sz;
  }

  function drawTrackedText(c, text, cx, cy, trackingPx, fillFn, strokeCol, strokeW) {
    if (!trackingPx) {
      if (strokeW > 0) { c.strokeStyle = strokeCol; c.lineWidth = strokeW; c.lineJoin = 'round'; c.strokeText(text, cx, cy); }
      fillFn(cx, cy);
      return;
    }
    const chars = Array.from(text);
    const widths = chars.map(ch => c.measureText(ch).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + trackingPx * Math.max(0, chars.length - 1);
    let x = cx - totalW / 2;
    c.textAlign = 'left';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (strokeW > 0) { c.strokeStyle = strokeCol; c.lineWidth = strokeW; c.lineJoin = 'round'; c.strokeText(ch, x, cy); }
      fillFn(x, cy, widths[i]);
      x += widths[i] + trackingPx;
    }
    c.textAlign = 'center';
  }

  function drawWashiPill(c, x, y, w, h, bg, S, torn) {
    c.save();
    c.fillStyle = bg;
    if (!torn) {
      const r = Math.min(h / 2, 14 * S);
      c.beginPath();
      c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h);
      c.fill();
    } else {
      c.beginPath();
      const teeth = 8;
      c.moveTo(x, y);
      c.lineTo(x + w, y);
      for (let i = 0; i <= teeth; i++) {
        c.lineTo(x + w + (i % 2 === 0 ? 3 * S : -2 * S), y + (h * i) / teeth);
      }
      c.lineTo(x, y + h);
      for (let i = teeth; i >= 0; i--) {
        c.lineTo(x + (i % 2 === 0 ? -3 * S : 2 * S), y + (h * i) / teeth);
      }
      c.closePath();
      c.fill();
      // Miếng băng keo Washi nhỏ ở góc trên
      c.fillStyle = 'rgba(245, 238, 158, 0.78)';
      c.translate(x + w * 0.5, y);
      c.rotate(-0.08);
      c.fillRect(-18 * S, -5 * S, 36 * S, 10 * S);
    }
    c.restore();
  }

  function drawAnamorphicFlare(c, w, h, cy, localT, S) {
    const p = Math.min(1, localT / 1.15);
    const alpha = p < 0.3 ? (p / 0.3) * 0.65 : Math.max(0, 0.65 * (1 - (p - 0.3) / 0.7));
    if (alpha <= 0.01) return;
    c.save();
    const g = c.createLinearGradient(0, cy, w, cy);
    g.addColorStop(0, 'rgba(255,92,168,0)');
    g.addColorStop(0.35, `rgba(245,238,158,${(alpha * 0.65).toFixed(3)})`);
    g.addColorStop(0.5, `rgba(255,255,255,${alpha.toFixed(3)})`);
    g.addColorStop(0.65, `rgba(255,92,168,${(alpha * 0.65).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,92,168,0)');
    c.fillStyle = g;
    c.fillRect(0, cy - 3 * S, w, 6 * S);
    const rg = c.createRadialGradient(w * 0.5, cy, 2 * S, w * 0.5, cy, w * 0.42);
    rg.addColorStop(0, `rgba(255,253,247,${(alpha * 0.45).toFixed(3)})`);
    rg.addColorStop(1, 'rgba(255,92,168,0)');
    c.fillStyle = rg;
    c.fillRect(0, cy - h * 0.16, w, h * 0.32);
    c.restore();
  }

  function drawVectorSparkleDust(c, w, cy, t, S) {
    c.save();
    for (let i = 0; i < 8; i++) {
      const px = w * (0.12 + ((i * 19 + 7) % 76) / 100);
      const py = cy + Math.sin(t * 2.2 + i * 1.4) * 44 * S + (i % 2 === 0 ? -36 * S : 38 * S);
      const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * 3.8 + i * 1.9));
      const r = (2.5 + (i % 3) * 1.4) * S * tw;
      c.fillStyle = i % 2 === 0 ? `rgba(245,238,158,${(0.85 * tw).toFixed(2)})` : `rgba(255,182,217,${(0.85 * tw).toFixed(2)})`;
      c.beginPath();
      c.moveTo(px, py - r * 2); c.lineTo(px + r * 0.55, py - r * 0.55);
      c.lineTo(px + r * 2, py); c.lineTo(px + r * 0.55, py + r * 0.55);
      c.lineTo(px, py + r * 2); c.lineTo(px - r * 0.55, py + r * 0.55);
      c.lineTo(px - r * 2, py); c.lineTo(px - r * 0.55, py - r * 0.55);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  function renderMainStyledText(c, text, cx, cy, fontSize, fontName, surface, pal, localT, globalT, S, isOpeningHook) {
    c.save();
    c.font = `900 ${fontSize}px "${fontName}", -apple-system, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const tw = c.measureText(text).width;

    // 1. Hollow Backdrop (Chữ rỗng tạp chí khổng lồ phía sau)
    if (surface === 'hollow-backdrop') {
      c.save();
      c.font = `900 ${Math.round(fontSize * 1.48)}px "${fontName}", sans-serif`;
      c.strokeStyle = 'rgba(245, 238, 158, 0.28)';
      c.lineWidth = 2.5 * S;
      c.strokeText(text, cx, cy - 6 * S);
      c.restore();
    }

    // 2. 3D Block Extrude (Chữ 3D nổi khối 5 tầng)
    if (surface === 'extrude-3d') {
      for (let d = 6; d >= 1; d--) {
        c.fillStyle = d > 3 ? pal.ink : pal.c1;
        c.fillText(text, cx + d * 1.3 * S, cy + d * 1.5 * S);
      }
    }

    // 3. Glassmorphism / Torn Washi backdrop box
    if (surface === 'glass-badge' || surface === 'torn-washi') {
      const boxBg = surface === 'glass-badge' ? 'rgba(22, 13, 30, 0.62)' : pal.c3;
      drawWashiPill(c, cx - tw / 2 - 18 * S, cy - fontSize * 0.68, tw + 36 * S, fontSize * 1.36, boxBg, S, surface === 'torn-washi');
      if (surface === 'glass-badge') {
        c.strokeStyle = 'rgba(255,255,255,0.45)';
        c.lineWidth = 1.5 * S;
        c.strokeRect(cx - tw / 2 - 18 * S, cy - fontSize * 0.68, tw + 36 * S, fontSize * 1.36);
      }
    }

    // 4. Neon Bloom Glow
    if (surface === 'neon-bloom' || surface === 'shining-sweep') {
      c.shadowColor = pal.c1;
      c.shadowBlur = (surface === 'neon-bloom' ? 22 : 12) * S;
    } else {
      c.shadowColor = 'rgba(0,0,0,0.55)';
      c.shadowBlur = 8 * S;
      c.shadowOffsetY = 3 * S;
    }

    // 5. Viền kép sắc nét (Multi-Outline)
    if (surface === 'multi-outline') {
      c.strokeStyle = pal.c1;
      c.lineWidth = 12 * S;
      c.lineJoin = 'round';
      c.strokeText(text, cx, cy);
    }
    c.strokeStyle = surface === 'torn-washi' ? '#FFFFFF' : pal.ink;
    c.lineWidth = (surface === 'torn-washi' ? 5 : 8) * S;
    c.lineJoin = 'round';
    c.strokeText(text, cx, cy);

    // 6. Tô ruột chữ (Chỉ Ombre 2-3 màu Pastel ở Hook mở đầu theo đúng luật app!)
    if ((surface === 'pastel-ombre' || surface === 'shining-sweep') && isOpeningHook) {
      const grad = c.createLinearGradient(cx - tw / 2, cy - fontSize * 0.4, cx + tw / 2, cy + fontSize * 0.4);
      grad.addColorStop(0, pal.c1);
      grad.addColorStop(0.5, pal.c2);
      grad.addColorStop(1, pal.c3);
      c.fillStyle = grad;
    } else if (surface === 'torn-washi') {
      c.fillStyle = pal.ink;
    } else {
      c.fillStyle = '#FFFDF7';
    }
    c.fillText(text, cx, cy);

    // 7. Shining Sweep / Light Sweep Loop (Vệt sáng trắng xéo lướt mặt chữ kiểu CapCut Shine)
    if (surface === 'shining-sweep' || state.design.animLoop === 'light-sweep-loop') {
      const cycle = (globalT * 0.75) % 1.4;
      if (cycle <= 1.0) {
        const sx = (cx - tw * 0.65) + cycle * (tw * 1.3);
        const sg = c.createLinearGradient(sx - 35 * S, cy - fontSize * 0.5, sx + 35 * S, cy + fontSize * 0.5);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.5, 'rgba(255,255,255,0.88)');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        c.shadowBlur = 0;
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
    const d = state.design, tx = state.texts;
    const pal = PALETTES[d.paletteIdx % PALETTES.length];
    const fp = FONT_PAIRS[d.fontPair] || FONT_PAIRS['trailer-cinema'];
    const cyMain = h * 0.33;

    // Tính tiến trình animIn (0..1 trong 0.55s) & animOut (cuối cảnh 0.25s)
    const inP = Math.min(1, Math.max(0, localT / 0.55));
    const outP = sceneDur > 0.6 && localT > sceneDur - 0.25 ? Math.max(0, (sceneDur - localT) / 0.25) : 1;

    c.save();
    c.globalAlpha = Math.min(1, inP * 1.8) * outP;

    // Micro-shake điện ảnh ở 0.18s đầu nếu dùng trailer-zoom-slam
    let shkX = 0, shkY = 0, sc = 1;
    if (d.animIn === 'trailer-zoom-slam') {
      sc = inP < 1 ? (2.15 - 1.15 * easeOutCubic(inP)) : 1;
      if (localT > 0.35 && localT < 0.62) {
        const decay = 1 - (localT - 0.35) / 0.27;
        shkX = Math.sin(localT * 95) * 4.5 * S * decay;
        shkY = Math.cos(localT * 82) * 3.5 * S * decay;
      }
    } else if (d.animIn === 'spring-pop') {
      sc = 0.45 + 0.55 * easeOutBack(inP);
    } else if (d.animIn === 'blur-sharp' && inP < 1) {
      c.globalAlpha *= (0.25 + 0.75 * easeOutCubic(inP));
      sc = 1.08 - 0.08 * easeOutCubic(inP);
    }

    // Bass Pulse / Pendulum Loop
    let rot = (d.tiltDeg || 0) * Math.PI / 180;
    if (d.animLoop === 'bass-pulse') {
      sc *= (1 + 0.045 * Math.pow(Math.max(0, Math.sin(globalT * Math.PI * 2.1)), 4));
    } else if (d.animLoop === 'cute-pendulum') {
      rot += Math.sin(globalT * 2.6) * 0.032;
    }

    // Tia sáng Lens Flare kiểu rạp phim
    if (d.trailerFlare) {
      drawAnamorphicFlare(c, w, h, cyMain, localT, S);
      drawVectorSparkleDust(c, w, cyMain, globalT, S);
    }

    c.translate(w / 2 + shkX, cyMain + shkY);
    c.rotate(rot);
    c.scale(sc, sc);
    c.translate(-w / 2, -cyMain);

    // 1. BADGE TRÊN (giãn chữ rộng kiểu Poster Trailer)
    if (tx.badge) {
      const bSlide = d.animIn === 'split-slide' ? (1 - easeOutCubic(inP)) * -120 * S : 0;
      c.save();
      const bSz = fitFontSize(c, tx.badge.toUpperCase(), fp.sub, '800', 22 * S, w * 0.78);
      c.font = `800 ${bSz}px "${fp.sub}", sans-serif`;
      const bw = c.measureText(tx.badge.toUpperCase()).width + 38 * S;
      drawWashiPill(c, w / 2 - bw / 2 + bSlide, cyMain - 66 * S, bw, 36 * S, pal.subBg, S, d.surface === 'torn-washi');
      c.fillStyle = pal.subText;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      drawTrackedText(c, tx.badge.toUpperCase(), w / 2 + bSlide, cyMain - 48 * S, bSz * (fp.badgeTrack || 0.14), (x, y) => c.fillText(tx.badge.toUpperCase()[0] ? '' : '', x, y), '', 0);
      // Vẽ tracked char chuẩn
      c.restore();
      c.save();
      c.font = `800 ${bSz}px "${fp.sub}", sans-serif`;
      c.fillStyle = pal.subText;
      c.textBaseline = 'middle';
      const chars = Array.from(tx.badge.toUpperCase());
      const trk = bSz * (fp.badgeTrack || 0.12);
      const ws = chars.map(ch => c.measureText(ch).width);
      const tot = ws.reduce((a, b) => a + b, 0) + trk * Math.max(0, chars.length - 1);
      let bx = w / 2 - tot / 2 + bSlide;
      c.textAlign = 'left';
      for (let i = 0; i < chars.length; i++) { c.fillText(chars[i], bx, cyMain - 48 * S); bx += ws[i] + trk; }
      c.restore();
    }

    // 2. CỤM HIGHLIGHT CHÍNH (hỗ trợ Word-Pop, Typewriter, Highlighter Reveal)
    if (tx.highlight) {
      let hlText = tx.highlight;
      if (d.animIn === 'word-pop') {
        const words = hlText.split(' ');
        const showN = Math.max(1, Math.ceil(easeOutCubic(inP) * words.length));
        hlText = words.slice(0, showN).join(' ');
      } else if (d.animIn === 'typewriter') {
        const nCh = Math.max(1, Math.ceil(inP * hlText.length));
        hlText = hlText.slice(0, nCh);
      }
      const hSz = fitFontSize(c, tx.highlight, fp.main, '900', 54 * S, w * 0.84);
      if (d.animIn === 'highlighter-reveal') {
        c.save();
        c.font = `900 ${hSz}px "${fp.main}", sans-serif`;
        const fullW = c.measureText(tx.highlight).width + 24 * S;
        const revW = fullW * easeOutCubic(inP);
        c.fillStyle = pal.c2;
        c.globalAlpha *= 0.88;
        c.fillRect(w / 2 - fullW / 2, cyMain - hSz * 0.45, revW, hSz * 0.9);
        c.restore();
      }
      renderMainStyledText(c, hlText, w / 2, cyMain, hSz, fp.main, d.surface, pal, localT, globalT, S, true);
    }

    // 3. SUBLINE DƯỚI + GẠCH CHÂN VẼ TAY
    if (tx.subline) {
      const sSlide = d.animIn === 'split-slide' ? (1 - easeOutCubic(inP)) * 120 * S : 0;
      const sSz = fitFontSize(c, tx.subline, fp.sub, '700', 28 * S, w * 0.82);
      c.save();
      c.font = `700 ${sSz}px "${fp.sub}", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.strokeStyle = pal.ink;
      c.lineWidth = 6 * S;
      c.lineJoin = 'round';
      c.strokeText(tx.subline, w / 2 + sSlide, cyMain + 56 * S);
      c.fillStyle = '#FFFDF7';
      c.fillText(tx.subline, w / 2 + sSlide, cyMain + 56 * S);

      // Gạch chân vẽ tay động
      const uw = Math.min(w * 0.62, c.measureText(tx.subline).width * 0.9) * easeOutCubic(inP);
      c.strokeStyle = pal.c1;
      c.lineWidth = 3.5 * S;
      c.beginPath();
      c.moveTo(w / 2 - uw / 2 + sSlide, cyMain + 76 * S);
      c.quadraticCurveTo(w / 2 + sSlide, cyMain + 82 * S, w / 2 + uw / 2 + sSlide, cyMain + 75 * S);
      c.stroke();
      c.restore();
    }

    c.restore();
  }

  function renderCinemaEndFrame(c, w, h, localT, sceneDur, globalT) {
    if (!state.cinemaRenderOn) return;
    ensureGoogleFonts();
    const S = w / 720;
    const d = state.design, tx = state.texts;
    const pal = PALETTES[d.paletteIdx % PALETTES.length];
    const fp = FONT_PAIRS[d.fontPair] || FONT_PAIRS['trailer-cinema'];
    const cy = h * 0.44;
    const inP = Math.min(1, Math.max(0, localT / 0.5));
    const endStyle = d.endStyle || 'trailer-end-title';

    c.save();
    c.globalAlpha = easeOutCubic(inP);

    if (endStyle === 'trailer-end-title') {
      // Thanh điện ảnh mờ rạp phim trên dưới nhẹ nhàng
      const barH = 54 * S * easeOutCubic(inP);
      c.fillStyle = 'rgba(22, 13, 30, 0.72)';
      c.fillRect(0, 0, w, barH);
      c.fillRect(0, h - barH, w, barH);
      if (d.trailerFlare) drawAnamorphicFlare(c, w, h, cy, localT, S);
    } else if (endStyle === 'reply-comment-bubble' || endStyle === 'glass-cinema-cta' || endStyle === 'washi-note-cta') {
      const bw = w * 0.84, bh = 148 * S;
      const bg = endStyle === 'glass-cinema-cta' ? 'rgba(22,13,30,0.68)' : (endStyle === 'washi-note-cta' ? pal.c3 : '#FFFDF7');
      drawWashiPill(c, w / 2 - bw / 2, cy - bh / 2, bw, bh, bg, S, endStyle === 'washi-note-cta');
      if (endStyle === 'reply-comment-bubble') {
        c.fillStyle = pal.c1;
        c.font = `800 ${17 * S}px "${fp.sub}", sans-serif`;
        c.textAlign = 'center';
        c.fillText('💬 Trả lời bình luận ngay', w / 2, cy - 46 * S);
      }
    }

    // Câu hỏi kết chính (dùng 1 màu phẳng dịu mắt đúng luật thân/kết, có hiệu ứng sáng quét/typewriter)
    const eMain = tx.endTitle || 'BẠN CHẤM MẤY ĐIỂM?';
    const eSub = tx.endSub || 'Comment ngay bên dưới nha 👇';
    const mSz = fitFontSize(c, eMain, fp.main, '900', 40 * S, w * 0.78);
    const darkCard = (endStyle === 'trailer-end-title' || endStyle === 'glass-cinema-cta');

    if (endStyle === 'trailer-end-title') {
      renderMainStyledText(c, eMain, w / 2, cy - 12 * S, mSz, fp.main, d.surface === 'pastel-ombre' ? 'shining-sweep' : d.surface, pal, localT, globalT, S, false);
    } else {
      c.font = `900 ${mSz}px "${fp.main}", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = darkCard ? '#FFFDF7' : pal.ink;
      c.fillText(eMain, w / 2, cy - 8 * S);
    }

    // Dòng phụ kết thúc kiểu Typewriter gõ chữ
    const showLen = Math.max(1, Math.ceil(Math.min(1, localT / 0.85) * eSub.length));
    const subTyped = eSub.slice(0, showLen) + (localT < 0.9 ? '|' : '');
    const sSz = fitFontSize(c, eSub, fp.sub, '700', 24 * S, w * 0.76);
    c.font = `700 ${sSz}px "${fp.sub}", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (darkCard) {
      c.strokeStyle = pal.ink; c.lineWidth = 5 * S; c.strokeText(subTyped, w / 2, cy + 36 * S);
      c.fillStyle = pal.c2;
    } else {
      c.fillStyle = '#334155';
    }
    c.fillText(subTyped, w / 2, cy + 36 * S);
    c.restore();
  }

  // ===== ĐẤU NỐI VÀO HOOK RENDER & END POSTER CỦA APP =====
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
        if (state.cinemaRenderOn) {
          const info = getTimeAndScene(arguments);
          if (info.c && info.sceneRole === 'hook') {
            lastHookDrawnTs = Math.round(info.t * 1000);
            renderCinemaHookFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
            return;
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
        if (state.cinemaRenderOn) {
          const info = getTimeAndScene(arguments);
          if (info.c && info.sceneRole === 'end') {
            lastEndDrawnTs = Math.round(info.t * 1000);
            renderCinemaEndFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
            return;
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
        if (state.cinemaRenderOn) {
          const info = getTimeAndScene(arguments);
          if (info.c && info.t >= 0) {
            const ts = Math.round(info.t * 1000);
            if (info.sceneRole === 'hook' && lastHookDrawnTs !== ts) {
              renderCinemaHookFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
            } else if (info.sceneRole === 'end' && lastEndDrawnTs !== ts) {
              renderCinemaEndFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
            }
          }
        }
        return origB.apply(this, arguments);
      };
      wB._cinFb = 1;
      window.drawOmbreFrameBorder = wB;
    }
  }

  // ===== BỘ NÃO AI ART DIRECTOR & COPYWRITER (5 LUẬT VÀNG + 3 PHƯƠNG ÁN) =====
  async function callCinemaGemini(promptText) {
    const api = getApi(), keys = api?.getGeminiKeys ? api.getGeminiKeys() : [];
    if (!keys.length) return null;
    const models = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
    for (const model of models) {
      for (const k of keys) {
        try {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(k)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: promptText }] }],
              generationConfig: { temperature: 0.72, responseMimeType: 'application/json' }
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
    const dish = (document.getElementById('dishGroundTruthInput')?.value || '').trim();
    const idea = (document.getElementById('bossIdeaInput')?.value || '').trim();
    const p = getPlanRef() || [];
    const sceneSummary = p.map((s, i) => `#${i + 1}:${s.subTitle || s.caption || s.note || ''}`).join(' | ');
    const rules = window.KEO_ASSISTANT?.buildPromptRules ? window.KEO_ASSISTANT.buildPromptRules() : '';
    return { dish: dish || 'Món ngon mới', idea, sceneSummary, rules };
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
        trailerFlare: true,
        tiltDeg: Math.random() > 0.5 ? -2 : 0
      };
      const sig = `${cand.fontPair}|${cand.surface}|${cand.animIn}`;
      if (!recentCombos.includes(sig) || t === 7) { next = cand; pushRecent(sig); break; }
    }
    return next;
  }

  async function aiRedesignStyleOnly(silent = false) {
    if (busyAi) return state.design;
    busyAi = true; updatePreviewButtonsState('⏳ Đang thiết kế áo Trailer...');
    try {
      const ctx = getContextInfo();
      const prompt = `Bạn là Siêu Art Director thiết kế Banner Chữ Trailer Rạp Phim cho TikTok nữ 10–20 tuổi.
SẢN PHẨM: "${ctx.dish}". Ý TƯỞNG: "${ctx.idea}". KỊCH BẢN: "${ctx.sceneSummary}".
5 LUẬT VÀNG:
1. Chỉ chọn ĐÚNG mã trong menu sau:
   - fontPair: ${Object.keys(FONT_PAIRS).join(' | ')}
   - surface: ${Object.keys(SURFACES).join(' | ')}
   - animIn: ${Object.keys(ANIM_IN).join(' | ')}
   - animLoop: ${Object.keys(ANIM_LOOP).join(' | ')}
   - endStyle: ${Object.keys(END_STYLES).join(' | ')}
2. CẤM lặp lại 4 combo vừa dùng gần đây: ${JSON.stringify(recentCombos)}.
3. Phối hoành tráng như trailer rạp chiếu phim nhưng vẫn giữ thẩm mỹ Candy-BP sang, dễ thương.
4. KHÔNG thay đổi câu chữ — chỉ trả về JSON thiết kế:
{"fontPair":"...","surface":"...","animIn":"...","animLoop":"...","endStyle":"...","paletteIdx":0,"trailerFlare":true,"tiltDeg":-2,"reason":"..."}`;

      const parsed = await callCinemaGemini(prompt);
      undoStack.push(JSON.parse(JSON.stringify(state)));
      if (parsed && FONT_PAIRS[parsed.fontPair] && SURFACES[parsed.surface]) {
        state.design = {
          fontPair: parsed.fontPair,
          surface: parsed.surface,
          animIn: ANIM_IN[parsed.animIn] ? parsed.animIn : 'trailer-zoom-slam',
          animLoop: ANIM_LOOP[parsed.animLoop] ? parsed.animLoop : 'light-sweep-loop',
          endStyle: END_STYLES[parsed.endStyle] ? parsed.endStyle : 'trailer-end-title',
          paletteIdx: Math.max(0, Math.min(PALETTES.length - 1, parseInt(parsed.paletteIdx, 10) || 0)),
          trailerFlare: parsed.trailerFlare !== false,
          tiltDeg: Number(parsed.tiltDeg) || 0
        };
        pushRecent(`${state.design.fontPair}|${state.design.surface}|${state.design.animIn}`);
      } else {
        state.design = pickOfflineDesign();
      }
      state.cinemaRenderOn = true;
      saveState(); syncActiveHookDna(); renderPreviewPanel(); refreshPreview();
      if (!silent) window.KEO_ASSISTANT?.notify?.('🎨 Đã đổi bộ Kiểu & Hiệu Ứng Trailer!', `${FONT_PAIRS[state.design.fontPair].label} • ${ANIM_IN[state.design.animIn]}`, { durationMs: 3600 });
      return state.design;
    } finally {
      busyAi = false; updatePreviewButtonsState();
    }
  }

  async function aiGenerate3HookOptions(applyFirstImmediately = false) {
    if (busyAi) return null;
    busyAi = true; updatePreviewButtonsState('⏳ AI đang viết 3 câu Trailer...');
    try {
      const ctx = getContextInfo();
      const prompt = `Bạn là Biên Kịch Trailer Phim Ngắn TikTok cho khách nữ 10–20 tuổi.
SẢN PHẨM THẬT (KHÔNG ĐƯỢC BỊA SAI): "${ctx.dish}". Ý TƯỞNG: "${ctx.idea}". KỊCH BẢN CẢNH: "${ctx.sceneSummary}". ${ctx.rules}
LUẬT VIẾT CHỮ CHUẨN TRAILER:
- Viết ĐÚNG 3 phương án khác nhau hoàn toàn (1: Tò mò/Lật kèo, 2: Hờn dỗi/Bắt bẻ đáng yêu Gen Z, 3: Hoành tráng điện ảnh).
- Mỗi phương án gồm CẢ mở đầu & kết thúc CTA câu hỏi bình luận, chữ CỰC NGẮN gọn để không tràn màn hình:
  + badge: 2–4 từ (vd "BÍ MẬT QUÁN XINH")
  + highlight: 2–5 từ đắt giá (vd "MÓN ĐỈNH KHÓ CƯỠNG")
  + subline: 4–7 từ giải thích gọn
  + endTitle: 3–6 từ kết thúc hoành tráng/tò mò
  + endSub: 4–8 từ mời bình luận
Trả JSON thuần: {"options":[{"styleName":"...","badge":"...","highlight":"...","subline":"...","endTitle":"...","endSub":"..."}]}`;

      let parsed = await callCinemaGemini(prompt);
      let opts = (parsed && Array.isArray(parsed.options) && parsed.options.length) ? parsed.options.slice(0, 3) : null;
      if (!opts) {
        opts = [
          { styleName: '🎬 Trailer Tò Mò', badge: 'KHOAN LƯỚT QUA', highlight: ctx.dish.toUpperCase().slice(0, 22), subline: 'Lần đầu thử mà mê chữ ê kéo dài ✨', endTitle: 'CHẤM MẤY ĐIỂM?', endSub: 'Comment ngay cảm nhận của bạn 👇' },
          { styleName: '💖 Gen Z Bắt Bẻ Dễ Thương', badge: 'GIẤU KỸ THẾ QUÁN ƠI', highlight: 'CUỐI CÙNG CŨNG TÌM RA', subline: 'Nhìn góc này là muốn rủ hội bạn đi liền 🌸', endTitle: 'BẠN DÁM THỬ KHÔNG?', endSub: 'Tag nhỏ bạn thân vô đây lẹ 👇' },
          { styleName: '⚡ Điện Ảnh Cao Trào', badge: 'SIÊU PHẨM MỚI LỘ DIỆN', highlight: 'ĐỈNH NÓC KỊCH TRẦN', subline: 'Đừng xem lúc đói kẻo chịu hổng nổi đâu nha 🔥', endTitle: 'BẠN CHỌN TEAM NÀO?', endSub: 'Bình luận phía dưới cho tui biết nha 💬' }
        ];
      }
      if (applyFirstImmediately && opts[0]) {
        applyTextOption(opts[0], false);
      } else {
        render3OptionsBox(opts);
      }
      return opts;
    } finally {
      busyAi = false; updatePreviewButtonsState();
    }
  }

  function applyTextOption(opt, showToast = true) {
    if (!opt) return;
    undoStack.push(JSON.parse(JSON.stringify(state)));
    state.texts = {
      badge: String(opt.badge || '').trim(),
      highlight: String(opt.highlight || '').trim(),
      subline: String(opt.subline || '').trim(),
      endTitle: String(opt.endTitle || '').trim(),
      endSub: String(opt.endSub || '').trim()
    };
    state.cinemaRenderOn = true;
    saveState(); syncActiveHookDna(); renderPreviewPanel(); refreshPreview();
    if (showToast) window.KEO_ASSISTANT?.notify?.('✍️ Đã áp dụng câu Hook & Kết mới!', state.texts.highlight, { durationMs: 3000 });
  }

  // ===== GẮN GIAO DIỆN BƯỚC 5, BƯỚC 6 & PREVIEW =====
  function injectStep5And6Ui() {
    // Tìm ô Mẫu Chữ Hook ở Bước 5
    const allDivs = document.querySelectorAll('div, section');
    for (const el of allDivs) {
      const tx = el.textContent || '';
      if (tx.indexOf('BƯỚC 5') >= 0 && tx.indexOf('Mẫu Chữ Hook') >= 0 && el.querySelector('select') && !document.getElementById('cinStep5Box')) {
        const box = document.createElement('div');
        box.id = 'cinStep5Box';
        box.style.cssText = 'margin:8px 0 4px;padding:8px 10px;border-radius:12px;background:linear-gradient(135deg,#1e112a,#0b1120);border:1.5px solid #ff5ca8;color:#fffdf7;font-size:11.5px;';
        box.innerHTML = `
          <div style="font-weight:900;color:#f5ee9e;margin-bottom:5px;">🎬 Chế Độ Trailer Rạp Phim (Mặc Định AI):</div>
          <label style="display:flex;align-items:center;gap:6px;margin:0 0 4px;cursor:pointer;">
            <input type="checkbox" id="cinS5DesChk" ${state.aiDesignOn ? 'checked' : ''} style="width:15px;height:15px;margin:0;accent-color:#ff5ca8;" />
            <span>🤖 AI Tự Đề Xuất Kiểu Chữ, Mẫu &amp; Hiệu Ứng (Đầu &amp; Cuối)</span>
          </label>
          <label style="display:flex;align-items:center;gap:6px;margin:0;cursor:pointer;">
            <input type="checkbox" id="cinS5CopyChk" ${state.aiCopyOn ? 'checked' : ''} style="width:15px;height:15px;margin:0;accent-color:#34d399;" />
            <span>✍️ AI Tự Phối Tiêu Đề Hook &amp; Kết Theo SP + Kịch Bản</span>
          </label>`;
        const sel = el.querySelector('select');
        const targetCard = sel ? (sel.closest('.card, div[style*="border"]') || sel.parentNode) : el;
        targetCard.parentNode.insertBefore(box, targetCard);
        document.getElementById('cinS5DesChk').onchange = (e) => { state.aiDesignOn = e.target.checked; saveState(); updateStep6SummaryLine(); };
        document.getElementById('cinS5CopyChk').onchange = (e) => { state.aiCopyOn = e.target.checked; saveState(); updateStep6SummaryLine(); };
        break;
      }
    }
    updateStep6SummaryLine();
  }

  function updateStep6SummaryLine() {
    const divs = document.querySelectorAll('div, p, li');
    for (const el of divs) {
      const tx = el.textContent || '';
      if (tx.indexOf('5. Phong cách đã khóa:') >= 0 && el.children.length <= 4 && !document.getElementById('cinS6Badge')) {
        const sp = document.createElement('div');
        sp.id = 'cinS6Badge';
        sp.style.cssText = 'margin-top:4px;color:#f5ee9e;font-weight:800;font-size:11px;';
        el.appendChild(sp);
      }
    }
    const b = document.getElementById('cinS6Badge');
    if (b) {
      b.textContent = `🎬 Trailer AI: ${(state.aiDesignOn ? 'BẬT Đề xuất Kiểu/Hiệu ứng' : 'Tắt')} • ${(state.aiCopyOn ? 'BẬT Phối Hook theo SP' : 'Tắt')}`;
    }
  }

  function render3OptionsBox(opts) {
    const box = document.getElementById('cin3OptsBox');
    if (!box) return;
    box.style.display = 'block';
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;"><b style="color:#f5ee9e;font-size:11.5px;">✨ Chạm 1 trong 3 phương án để áp lên Preview:</b><button type="button" id="cinClose3Btn" style="width:auto;margin:0;padding:2px 7px;border-radius:99px;background:#334155;color:#fff;border:0;font-size:10.5px;">✕</button></div>`;
    document.getElementById('cinClose3Btn').onclick = () => { box.style.display = 'none'; };
    opts.forEach((op, idx) => {
      const card = document.createElement('div');
      card.style.cssText = 'background:#070b14;border:1px solid #ff64a8;border-radius:9px;padding:7px 9px;margin-bottom:5px;cursor:pointer;';
      card.innerHTML = `
        <div style="font-weight:900;color:#ff9ec7;font-size:11px;margin-bottom:2px;">${idx + 1}. ${op.styleName || 'Phương án ' + (idx + 1)}</div>
        <div style="font-size:11.5px;color:#fffdf7;"><b>Mở đầu:</b> [${op.badge}] <span style="color:#f5ee9e;">${op.highlight}</span> — ${op.subline}</div>
        <div style="font-size:11px;color:#a7f3d0;"><b>Kết thúc:</b> ${op.endTitle} — ${op.endSub}</div>`;
      card.onclick = () => { applyTextOption(op, true); box.style.display = 'none'; };
      box.appendChild(card);
    });
  }

  function updatePreviewButtonsState(loadingTxt = '') {
    const b1 = document.getElementById('cinBtnStyle'), b2 = document.getElementById('cinBtn3Opts');
    if (b1) { b1.disabled = !!loadingTxt; b1.textContent = loadingTxt || '🎨 AI Đổi Kiểu & Hiệu Ứng Trailer'; }
    if (b2) { b2.disabled = !!loadingTxt; b2.textContent = loadingTxt ? '⏳ Chờ AI...' : '✍️ AI Phối Lại Tiêu Đề (3 Câu)'; }
  }

  function renderPreviewPanel() {
    const rc = document.getElementById('reviewCard'), cv = document.getElementById('previewCanvas');
    if (!rc || !cv) return;
    let panel = document.getElementById('cinPreviewPanel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'cinPreviewPanel';
      panel.style.cssText = 'margin:6px auto 8px;padding:9px 10px;max-width:440px;background:linear-gradient(135deg,#160d1e,#0f172a);border:1.5px solid #f5ee9e;border-radius:13px;color:#fffdf7;font-size:11.5px;';
      panel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
          <b style="color:#ff9ec7;">🎬 Studio Chữ Trailer (Đầu &amp; Cuối)</b>
          <div style="display:flex;gap:4px;">
            <button type="button" id="cinUndoBtn" style="width:auto;margin:0;padding:3px 8px;border-radius:99px;background:#334155;color:#cbd5e1;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">↩️ Hoàn tác</button>
            <button type="button" id="cinToggleRenderBtn" style="width:auto;margin:0;padding:3px 9px;border-radius:99px;border:0;font-size:10.5px;font-weight:900;cursor:pointer;"></button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
          <button type="button" id="cinBtnStyle" style="flex:1;min-width:170px;margin:0;padding:7px 10px;border-radius:10px;background:linear-gradient(135deg,#db2777,#7c3aed);color:#fff;border:1px solid #f5ee9e;font-size:11.5px;font-weight:900;cursor:pointer;">🎨 AI Đổi Kiểu &amp; Hiệu Ứng Trailer</button>
          <button type="button" id="cinBtn3Opts" style="flex:1;min-width:170px;margin:0;padding:7px 10px;border-radius:10px;background:linear-gradient(135deg,#0284c7,#059669);color:#fff;border:1px solid #a7f3d0;font-size:11.5px;font-weight:900;cursor:pointer;">✍️ AI Phối Lại Tiêu Đề (3 Câu)</button>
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
      tb.textContent = state.cinemaRenderOn ? '✅ Cinema: BẬT' : '⏸️ Cinema: TẮT';
      tb.style.background = state.cinemaRenderOn ? '#059669' : '#475569';
      tb.style.color = '#fff';
    }
    const info = document.getElementById('cinCurStyleLine');
    if (info) {
      const fp = FONT_PAIRS[state.design.fontPair]?.label || state.design.fontPair;
      const sf = SURFACES[state.design.surface] || state.design.surface;
      const an = ANIM_IN[state.design.animIn] || state.design.animIn;
      info.textContent = `Đang dùng: ${fp} • ${sf} • ${an} | Kết: "${state.texts.endTitle}"`;
    }
  }

  // ===== TỰ KÍCH HOẠT KHI AI SIÊU EDITOR DỰNG XONG KỊCH BẢN =====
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
    window.KEO_ASSISTANT?.notify?.('🎬 Trailer Studio đã thiết kế xong Đầu & Cuối!', `"${state.texts.highlight}" • Chưa ưng bấm đổi 3 câu ở Preview nhé!`, { durationMs: 4200 });
  }

  function boot() {
    ensureGoogleFonts();
    installCanvasHooks();
    injectStep5And6Ui();
    renderPreviewPanel();
    syncActiveHookDna();
    setInterval(() => {
      installCanvasHooks();
      injectStep5And6Ui();
      renderPreviewPanel();
      checkAutoTriggerAfterDirector();
    }, 900);

    if (window.KEO_ASSISTANT?.registerTool) {
      window.KEO_ASSISTANT.registerTool(
        { name: 'cinema_change_text_style', description: 'Đổi kiểu chữ, phong cách và hiệu ứng chữ Trailer Rạp Phim (giữ nguyên câu chữ Hook & Kết).', parameters: { type: 'OBJECT', properties: {} } },
        async () => { const d = await aiRedesignStyleOnly(false); return { ok: true, design: d }; }
      );
      window.KEO_ASSISTANT.registerTool(
        { name: 'cinema_rewrite_hook_3_options', description: 'Phối lại danh sách 3 câu tiêu đề Hook mở đầu & kết thúc theo sản phẩm và kịch bản.', parameters: { type: 'OBJECT', properties: {} } },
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