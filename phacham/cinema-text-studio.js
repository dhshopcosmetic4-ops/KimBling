/* cinema-text-studio.js V4 — Canva Touch Editor 60fps cho Hook DNA V2 • Mẫu Editorial U50 • Sửa/Copy/Phối Màu/Font/Hiệu Ứng Từng Dòng • Phụ Đề Sạch Nét */
(function () {
  'use strict';

  const STORAGE_KEY = 'catamthanh_cinema_text_v4';
  const RECENT_KEY = 'catamthanh_recent_cinema_combos_v4';

  const FONTS = [
    { id: 'Oswald', label: '🎬 Oswald (Cao Đậm Poster)' },
    { id: 'Montserrat', label: '💥 Montserrat (Đậm Hiện Đại)' },
    { id: 'Dancing Script', label: '✍️ Dancing Script (Viết Tay Mềm)' },
    { id: 'Pacifico', label: '🎀 Pacifico (Thư Pháp Tròn)' },
    { id: 'Baloo 2', label: '🧋 Baloo 2 (Tròn Cute F&B)' },
    { id: 'Mali', label: '🌸 Mali (Dễ Thương Tự Nhiên)' },
    { id: 'Playfair Display', label: '👑 Playfair (Tạp Chí Sang)' },
    { id: 'Space Grotesk', label: '⚡ Space Grotesk (BlackPink Chic)' },
    { id: 'Be Vietnam Pro', label: '✨ Be Vietnam Pro (Sạch Nét)' }
  ];

  const SURFACES = {
    'clean': '🤍 Sạch Sắc Nét',
    'extrude-3d': '🧊 3D Nổi Khối Dày',
    'shining-sweep': '✨ Quét Sáng CapCut Shine',
    'multi-outline': '🖊️ Viền Kép Tam Lớp',
    'neon-glow': '💡 Phát Sáng Neon Rạp Phim',
    'hollow-back': '📰 Chữ Rỗng Tạp Chí Sau Lưng'
  };

  const ANIMS = {
    'word-pop': '💥 Nảy Từng Từ (Word-Pop)',
    'trailer-zoom-slam': '🎬 Trailer Zoom Dập',
    'spring-pop': '🎈 Nảy Lò Xo',
    'split-left': '⬅️ Trượt Từ Trái Vào',
    'split-right': '➡️ Trượt Từ Phải Vào',
    'highlighter-reveal': '🖍️ Quẹt Dạ Quang Lộ Chữ',
    'typewriter': '⌨️ Gõ Từng Chữ',
    'none': '— Hiện Sẵn Không Chuyển Động'
  };

  const BG_STYLES = {
    'none': '— Không Nền',
    'pill': '💊 Hộp Bo Tròn Pastel',
    'torn-sticker': '🎀 Giấy Xé + Băng Keo Washi',
    'highlighter': '🖍️ Vệt Bút Dạ Quang'
  };

  const UNDERLINES = {
    'none': '— Không Gạch',
    'hand-wave': '〰️ Gạch Lượn Sóng',
    'double-line': '═ Gạch Đôi Điện Ảnh',
    'glow-bar': '━ Thanh Sáng Gradient'
  };

  const END_STYLES = {
    'clean-cinema-float': '🎬 Chữ Nổi Rạp Phim (Không Khung)',
    'pastel-underline-cta': '✨ Chữ Sắc + Thanh Pastel Ngang',
    'soft-tilt-title': '💫 Chữ Nghiêng Nhẹ + Tia Sáng',
    'lyric-typewriter': '⌨️ Gõ Chữ Mời Bình Luận'
  };

  const SUB_DNA_STYLES = {
    'dna-clean-outline': '✨ Phụ Đề DNA V2 Sạch Nét',
    'dna-pastel-pill': '🎀 Phụ Đề Hộp Pastel 1 Màu',
    'dna-torn-washi': '📄 Phụ Đề Giấy Xé Washi',
    'app-default': '⚙️ Phụ Đề Gốc App'
  };

  const PRESET_TEMPLATES = {
    'editorial-u50': {
      label: '🔥 Kiểu U50 Poster (Đa Tầng Lệch Góc Giống Ảnh Mẫu)',
      layers: [
        { id: 'l_u1', role: 'highlight', text: 'U50', x: 0.25, y: 0.53, scale: 1.85, font: 'Oswald', color: '#38F2E2', hiColor: '#F5EE9E', hiScale: 1.15, ombre: false, ombre2: '#F5EE9E', stroke: '#160D1E', strokeW: 8, bg: '#160D1E', bgStyle: 'none', surface: 'extrude-3d', underlineStyle: 'none', anim: 'trailer-zoom-slam', curved: 0, rotate: 0 },
        { id: 'l_u2', role: 'headline', text: 'Si Mê *Trà Sữa*', x: 0.58, y: 0.63, scale: 1.12, font: 'Montserrat', color: '#FFFDF7', hiColor: '#7FFFD4', hiScale: 1.06, ombre: false, ombre2: '#FF9EC7', stroke: '#160D1E', strokeW: 7, bg: '#160D1E', bgStyle: 'none', surface: 'clean', underlineStyle: 'none', anim: 'split-right', curved: 0, rotate: 0 },
        { id: 'l_u3', role: 'subline', text: 'Khởi Nghiệp', x: 0.36, y: 0.71, scale: 1.10, font: 'Dancing Script', color: '#FFFDF7', hiColor: '#FF9EC7', hiScale: 1.1, ombre: false, ombre2: '#F5EE9E', stroke: '#160D1E', strokeW: 5, bg: '#160D1E', bgStyle: 'none', surface: 'clean', underlineStyle: 'none', anim: 'typewriter', curved: 0, rotate: -3 },
        { id: 'l_u4', role: 'subline', text: 'Với *20Tr* Như Thế Nào...', x: 0.56, y: 0.80, scale: 0.98, font: 'Oswald', color: '#FFFDF7', hiColor: '#38F2E2', hiScale: 1.26, ombre: false, ombre2: '#F5EE9E', stroke: '#160D1E', strokeW: 7, bg: '#160D1E', bgStyle: 'none', surface: 'clean', underlineStyle: 'none', anim: 'word-pop', curved: 0, rotate: 0 }
      ]
    },
    'candy-trailer': {
      label: '💖 Candy-BP Trailer (Giấy Xé Washi + Ombre + Gạch Chân)',
      layers: [
        { id: 'l_c1', role: 'badge', text: 'QUÁN NÀY GIẤU KỸ GHÊ', x: 0.5, y: 0.22, scale: 0.56, font: 'Be Vietnam Pro', color: '#FFFDF7', hiColor: '#F5EE9E', hiScale: 1.05, ombre: false, ombre2: '#F5EE9E', stroke: '#160D1E', strokeW: 0, bg: '#160D1E', bgStyle: 'torn-sticker', surface: 'clean', underlineStyle: 'none', anim: 'split-left', curved: 0, rotate: -2 },
        { id: 'l_c2', role: 'highlight', text: 'SAO GIỜ TUI *MỚI BIẾT*', x: 0.5, y: 0.34, scale: 1.38, font: 'Montserrat', color: '#FF5CA8', hiColor: '#F5EE9E', hiScale: 1.12, ombre: true, ombre2: '#F5EE9E', stroke: '#160D1E', strokeW: 8, bg: '#160D1E', bgStyle: 'none', surface: 'shining-sweep', underlineStyle: 'none', anim: 'word-pop', curved: 0, rotate: 0 },
        { id: 'l_c3', role: 'subline', text: 'Nhìn topping đầy ụ là thấy có tâm rồi đó', x: 0.5, y: 0.46, scale: 0.64, font: 'Be Vietnam Pro', color: '#FFFDF7', hiColor: '#FF9EC7', hiScale: 1.1, ombre: false, ombre2: '#F5EE9E', stroke: '#160D1E', strokeW: 5, bg: '#160D1E', bgStyle: 'none', surface: 'clean', underlineStyle: 'hand-wave', anim: 'spring-pop', curved: 0, rotate: 0 }
      ]
    },
    'magazine-chic': {
      label: '📰 Tạp Chí Hàn Quốc (Chữ Rỗng Sau + Viết Tay)',
      layers: [
        { id: 'l_m1', role: 'badge', text: 'GÓC NHỎ QUÁN QUEN', x: 0.5, y: 0.24, scale: 0.52, font: 'Playfair Display', color: '#160D1E', hiColor: '#FF5CA8', hiScale: 1.05, ombre: false, ombre2: '#F5EE9E', stroke: '#FFFDF7', strokeW: 0, bg: '#F4A7BB', bgStyle: 'pill', surface: 'clean', underlineStyle: 'none', anim: 'split-right', curved: 0, rotate: 0 },
        { id: 'l_m2', role: 'highlight', text: 'NGON XỈU *LUÔN Á*', x: 0.5, y: 0.35, scale: 1.35, font: 'Playfair Display', color: '#FFFDF7', hiColor: '#F5EE9E', hiScale: 1.12, ombre: false, ombre2: '#F4A7BB', stroke: '#160D1E', strokeW: 7, bg: '#160D1E', bgStyle: 'none', surface: 'hollow-back', underlineStyle: 'double-line', anim: 'trailer-zoom-slam', curved: 0, rotate: 0 },
        { id: 'l_m3', role: 'subline', text: 'Chiều nay rủ bạn thân ghé liền', x: 0.5, y: 0.47, scale: 0.72, font: 'Dancing Script', color: '#F5EE9E', hiColor: '#FF9EC7', hiScale: 1.1, ombre: false, ombre2: '#FFFDF7', stroke: '#160D1E', strokeW: 5, bg: '#160D1E', bgStyle: 'none', surface: 'clean', underlineStyle: 'none', anim: 'typewriter', curved: 0, rotate: -2 }
      ]
    },
    'cute-arc': {
      label: '🌈 Vòm Cung Cute F&B (Chữ Uốn Cong + Baloo 2)',
      layers: [
        { id: 'l_a1', role: 'highlight', text: 'TRÀ TRÁI CÂY *TƯƠI*', x: 0.5, y: 0.31, scale: 1.35, font: 'Baloo 2', color: '#FF9EC7', hiColor: '#F5EE9E', hiScale: 1.15, ombre: true, ombre2: '#F5EE9E', stroke: '#160D1E', strokeW: 8, bg: '#160D1E', bgStyle: 'none', surface: 'multi-outline', underlineStyle: 'none', anim: 'spring-pop', curved: -0.35, rotate: 0 },
        { id: 'l_a2', role: 'subline', text: 'Uống một ngụm là mát rượi liền ✨', x: 0.5, y: 0.43, scale: 0.65, font: 'Mali', color: '#FFFDF7', hiColor: '#A7F3D0', hiScale: 1.1, ombre: false, ombre2: '#F5EE9E', stroke: '#160D1E', strokeW: 5, bg: '#160D1E', bgStyle: 'none', surface: 'clean', underlineStyle: 'glow-bar', anim: 'word-pop', curved: 0, rotate: 0 }
      ]
    }
  };

  const SWATCHES = ['#FFFDF7', '#FF5CA8', '#38F2E2', '#F5EE9E', '#F4A7BB', '#A7F3D0', '#E9D5FF', '#160D1E'];

  const DEFAULT_STATE = {
    aiDesignOn: true,
    aiCopyOn: true,
    cinemaRenderOn: true,
    subDnaMode: 'dna-clean-outline',
    presetKey: 'editorial-u50',
    endStyle: 'clean-cinema-float',
    endFont: 'Montserrat',
    endSubFont: 'Be Vietnam Pro',
    endTitle: 'Mấy bà chấm mấy điểm?',
    endSub: 'Ở đây có ai ghiền món này giống tui hông',
    layers: JSON.parse(JSON.stringify(PRESET_TEMPLATES['editorial-u50'].layers))
  };

  let state = loadState();
  let selectedLayerIdx = 0;
  let canvaEditing = false;
  let inspectorCollapsed = true;
  let undoStack = [];
  let recentCombos = loadRecent();
  let fontsInjected = false;
  let busyAi = false;
  let lastAutoPlanSig = '';
  let lastHookDrawnTs = -1;
  let lastEndDrawnTs = -1;
  let inHookDraw = false, inEndDraw = false, inBorderDraw = false, inSubDraw = false;
  let suppressHookForOverlay = false;
  let step6TargetEl = null;
  let lastLayerBoxes = [];
  let overlayRafPending = false;
  let dragMode = null; // 'move' | 'resize' | 'pinch'
  let dragStart = null;

  function loadState() {
    try {
      const r = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (r && typeof r === 'object' && Array.isArray(r.layers) && r.layers.length) {
        return { ...DEFAULT_STATE, ...r };
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }
  function loadRecent() {
    try { const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(a) ? a.slice(-6) : []; } catch { return []; }
  }
  function pushRecent(str) {
    recentCombos = [...recentCombos.filter(x => x !== str), str].slice(-5);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recentCombos)); } catch {}
  }
  function cleanStr(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  function ensureGoogleFonts() {
    if (fontsInjected) return;
    fontsInjected = true;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Be+Vietnam+Pro:wght@600;800;900&family=Dancing+Script:wght@700&family=Mali:wght@600;700&family=Montserrat:wght@700;900&family=Oswald:wght@700&family=Pacifico&family=Playfair+Display:wght@700;900&family=Space+Grotesk:wght@700&display=swap';
    document.head.appendChild(link);
    try {
      if (document.fonts && document.fonts.load) {
        Promise.all(FONTS.map(f => document.fonts.load(`700 44px "${f.id}"`).catch(() => {}))).then(() => refreshPreview());
        document.fonts.ready.then(() => refreshPreview());
      }
    } catch {}
  }

  function getApi() { return window.STUDIO_API || null; }
  function getPlanRef() { try { if (typeof plan !== 'undefined' && Array.isArray(plan)) return plan; } catch {} return null; }

  // ĐỒNG BỘ 1:1 VỚI HOOK DNA V2 GỐC CỦA APP
  function syncToActiveHookDna() {
    try {
      if (!window.ACTIVE_HOOK_DNA || !Array.isArray(window.ACTIVE_HOOK_DNA.layers)) {
        window.ACTIVE_HOOK_DNA = { version: 2, layers: [] };
      }
      window.ACTIVE_HOOK_DNA.layers = state.layers.map((l, idx) => ({
        id: l.id, role: l.role || 'headline', text: String(l.text || '').replace(/\*/g, ''),
        x: l.x, y: l.y, scale: l.scale, font: l.font, color: l.color,
        bg: l.bgStyle === 'none' ? 'none' : l.bg, bgStyle: l.bgStyle || 'none',
        underlineStyle: l.underlineStyle || 'none', anim: l.anim || 'pop',
        curved: l.curved || 0, stroke: l.stroke || '#160D1E', strokeW: l.strokeW ?? 7,
        rotate: l.rotate || 0, zIndex: idx + 1, userEdited: true
      }));
      const dInp = document.getElementById('hookDnaJsonInput');
      if (dInp) dInp.value = JSON.stringify(window.ACTIVE_HOOK_DNA, null, 2);
      try { window.scheduleAutoSave?.(); } catch {}
    } catch {}
  }

  function refreshPreview() {
    try {
      const api = getApi();
      if (!api || typeof api.seekAndPreview !== 'function') return;
      const vid = document.querySelector('video');
      const st = api.getStateSummary ? api.getStateSummary() : null;
      let t = 0.55;
      if (vid && isFinite(vid.currentTime) && vid.currentTime > 0) t = vid.currentTime;
      else if (st && typeof st.currentTime === 'number') t = st.currentTime;
      else if (st && st.scenes && st.scenes[0]) t = Number(st.scenes[0].start || 0) + 0.55;
      api.seekAndPreview(t);
    } catch {}
  }

  // ===== TOKENIZER *TỪ KHÓA* & CANVAS 2D RENDERER CHO MỌI LAYER =====
  function easeOutBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }

  function parseInlineTokens(rawText) {
    const clean = cleanStr(rawText);
    if (!clean) return [];
    const tokens = [], segs = clean.split(/(\*[^*]+\*)/g);
    for (const seg of segs) {
      if (!seg) continue;
      const isHi = seg.length >= 2 && seg.startsWith('*') && seg.endsWith('*');
      const txt = isHi ? seg.slice(1, -1) : seg;
      const words = txt.split(' ').filter(Boolean);
      for (const w of words) tokens.push({ text: w, hi: isHi });
    }
    return tokens;
  }

  function drawBgShape(c, x, y, w, h, bg, S, styleKind) {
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
      c.fillStyle = 'rgba(245, 238, 158, 0.85)';
      c.translate(x + w * 0.5, y);
      c.rotate(-0.07);
      c.fillRect(-18 * S, -5 * S, 36 * S, 9 * S);
    } else if (styleKind === 'highlighter') {
      c.globalAlpha *= 0.85;
      c.fillRect(x, y + h * 0.12, w, h * 0.78);
    } else {
      const r = Math.min(h / 2, 14 * S);
      c.beginPath();
      if (c.roundRect) c.roundRect(x, y, w, h, r);
      else c.rect(x, y, w, h);
      c.fill();
    }
    c.restore();
  }

  function drawUnderline(c, styleKind, cx, y, width, layer, inP, S) {
    if (!styleKind || styleKind === 'none') return;
    const uw = width * easeOutCubic(inP);
    if (uw < 8 * S) return;
    c.save();
    if (styleKind === 'double-line') {
      c.strokeStyle = layer.hiColor || '#F5EE9E'; c.lineWidth = 3 * S;
      c.beginPath(); c.moveTo(cx - uw / 2, y); c.lineTo(cx + uw / 2, y); c.stroke();
      c.strokeStyle = layer.color || '#FF5CA8'; c.lineWidth = 2.5 * S;
      c.beginPath(); c.moveTo(cx - uw * 0.38, y + 7 * S); c.lineTo(cx + uw * 0.38, y + 7 * S); c.stroke();
    } else if (styleKind === 'glow-bar') {
      const g = c.createLinearGradient(cx - uw / 2, y, cx + uw / 2, y);
      g.addColorStop(0, layer.color || '#FF5CA8'); g.addColorStop(1, layer.hiColor || '#F5EE9E');
      c.fillStyle = g;
      drawBgShape(c, cx - uw / 2, y - 2 * S, uw, 5 * S, g, S, 'pill');
    } else {
      c.strokeStyle = layer.hiColor || '#FF5CA8'; c.lineWidth = 4 * S; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - uw / 2, y); c.quadraticCurveTo(cx, y + 8 * S, cx + uw / 2, y - 1 * S); c.stroke();
    }
    c.restore();
  }

  function drawTokenStyled(c, txt, x, y, sz, fontName, layer, isHi, globalT, S, isStatic) {
    c.save();
    const isItalicFont = fontName === 'Dancing Script' || fontName === 'Pacifico';
    const weight = isItalicFont ? '700' : '900';
    c.font = `${weight} ${sz}px "${fontName}", -apple-system, sans-serif`;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    const tw = c.measureText(txt).width;
    const surf = layer.surface || 'clean';
    const strokeCol = layer.stroke || '#160D1E';
    const baseStrokeW = (layer.strokeW !== undefined ? Number(layer.strokeW) : 7) * S;

    if (surf === 'hollow-back') {
      c.save();
      c.font = `${weight} ${Math.round(sz * 1.32)}px "${fontName}", sans-serif`;
      c.strokeStyle = 'rgba(245, 238, 158, 0.32)'; c.lineWidth = 2.5 * S;
      c.strokeText(txt, x - tw * 0.12, y - 6 * S);
      c.restore();
    }
    if (surf === 'neon-glow') {
      c.strokeStyle = 'rgba(255, 92, 168, 0.25)'; c.lineWidth = (baseStrokeW + 11 * S); c.lineJoin = 'round'; c.strokeText(txt, x, y);
      c.strokeStyle = 'rgba(245, 238, 158, 0.35)'; c.lineWidth = (baseStrokeW + 5 * S); c.strokeText(txt, x, y);
    }
    if (surf === 'extrude-3d') {
      for (let d = 6; d >= 1; d--) {
        c.fillStyle = d > 2 ? strokeCol : (isHi ? (layer.hiColor || '#38F2E2') : (layer.color || '#FF5CA8'));
        c.fillText(txt, x + d * 1.3 * S, y + d * 1.4 * S);
      }
    } else if (baseStrokeW > 0) {
      c.fillStyle = 'rgba(22, 13, 30, 0.56)';
      c.fillText(txt, x + 2.5 * S, y + 3.5 * S);
    }

    if (surf === 'multi-outline' && baseStrokeW > 0) {
      c.strokeStyle = isHi ? (layer.hiColor || '#FF5CA8') : (layer.color || '#FF5CA8');
      c.lineWidth = baseStrokeW + 6 * S; c.lineJoin = 'round'; c.strokeText(txt, x, y);
    }
    if (baseStrokeW > 0) {
      c.strokeStyle = strokeCol; c.lineWidth = baseStrokeW; c.lineJoin = 'round';
      c.strokeText(txt, x, y);
    }

    if (layer.ombre && !isHi) {
      const grad = c.createLinearGradient(x, y - sz * 0.4, x + tw, y + sz * 0.4);
      grad.addColorStop(0, layer.color || '#FF5CA8');
      grad.addColorStop(1, layer.ombre2 || '#F5EE9E');
      c.fillStyle = grad;
    } else {
      c.fillStyle = isHi ? (layer.hiColor || '#38F2E2') : (layer.color || '#FFFDF7');
    }
    c.fillText(txt, x, y);

    if (!isStatic && surf === 'shining-sweep') {
      const cycle = (globalT * 0.78) % 1.4;
      if (cycle <= 1.0) {
        const sx = (x - tw * 0.1) + cycle * (tw * 1.2);
        const sg = c.createLinearGradient(sx - 28 * S, y, sx + 28 * S, y);
        sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.88)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = sg; c.fillText(txt, x, y);
      }
    }
    c.restore();
  }

  function drawSingleLayer(c, w, h, layer, localT, sceneDur, globalT, isStatic) {
    const tokens = parseInlineTokens(layer.text);
    if (!tokens.length) return null;
    const S = w / 720;
    const basePx = 46 * S * (Number(layer.scale) || 1);
    const fontName = layer.font || 'Montserrat';
    const isItalicFont = fontName === 'Dancing Script' || fontName === 'Pacifico';
    const weight = isItalicFont ? '700' : '900';
    const hiScale = Number(layer.hiScale) || 1.18;

    // Đo chiều rộng tổng (tự thu nếu dài quá 90% chiều ngang để không tràn mép)
    const measureTotal = (fitRatio) => {
      let tot = 0;
      const ws = [];
      for (let i = 0; i < tokens.length; i++) {
        const tk = tokens[i];
        const sz = basePx * fitRatio * (tk.hi ? hiScale : 1);
        c.font = `${weight} ${sz}px "${fontName}", -apple-system, sans-serif`;
        const tw = c.measureText(tk.text).width;
        const sp = i < tokens.length - 1 ? c.measureText(' ').width * 0.95 : 0;
        ws.push({ sz, tw, sp });
        tot += tw + sp;
      }
      return { tot, ws };
    };
    let m = measureTotal(1);
    const maxW = w * 0.90;
    const fitRatio = m.tot > maxW ? (maxW / m.tot) : 1;
    if (fitRatio < 1) m = measureTotal(fitRatio);

    const maxFontSz = Math.max(...m.ws.map(x => x.sz));
    const cx = (Number(layer.x) || 0.5) * w;
    const cy = (Number(layer.y) || 0.35) * h;

    // Animation
    const anim = isStatic ? 'none' : (layer.anim || 'none');
    const inP = isStatic ? 1 : Math.min(1, Math.max(0, localT / 0.58));
    const outP = (!isStatic && sceneDur > 0.6 && localT > sceneDur - 0.22) ? Math.max(0, (sceneDur - localT) / 0.22) : 1;

    let sc = 1, dx = 0, dy = 0, alpha = Math.min(1, inP * 2.2) * outP;
    if (anim === 'trailer-zoom-slam') sc = inP < 1 ? (1.75 - 0.75 * easeOutCubic(inP)) : 1;
    else if (anim === 'spring-pop') sc = 0.5 + 0.5 * easeOutBack(inP);
    else if (anim === 'split-left') dx = (1 - easeOutCubic(inP)) * -120 * S;
    else if (anim === 'split-right') dx = (1 - easeOutCubic(inP)) * 120 * S;

    c.save();
    c.globalAlpha = alpha;
    c.translate(cx + dx, cy + dy);
    c.rotate(((Number(layer.rotate) || 0) * Math.PI) / 180);
    c.scale(sc, sc);

    const padX = (layer.bgStyle && layer.bgStyle !== 'none') ? 18 * S : 8 * S;
    const padY = (layer.bgStyle && layer.bgStyle !== 'none') ? 10 * S : 6 * S;
    const boxW = m.tot + padX * 2;
    const boxH = maxFontSz * 1.18 + padY * 2;

    if (layer.bgStyle && layer.bgStyle !== 'none') {
      const revealW = anim === 'highlighter-reveal' ? boxW * easeOutCubic(inP) : boxW;
      drawBgShape(c, -boxW / 2, -boxH / 2, revealW, boxH, layer.bg || '#160D1E', S, layer.bgStyle);
    }

    // Vẽ chữ cong vòng cung nếu curved != 0
    if (Math.abs(layer.curved || 0) >= 0.05) {
      const fullTxt = tokens.map(t => t.text).join(' ');
      const chars = Array.from(fullTxt);
      const sz = basePx * fitRatio;
      c.font = `${weight} ${sz}px "${fontName}", -apple-system, sans-serif`;
      const cws = chars.map(ch => c.measureText(ch).width);
      const totC = cws.reduce((a, b) => a + b, 0);
      const rad = Math.max(250 * S, (totC * 1.15) / Math.max(0.25, Math.abs(layer.curved) * 1.4));
      const sign = layer.curved >= 0 ? 1 : -1;
      const ctrY = sign * rad;
      let ang = -((totC / rad) / 2) * sign;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 0; i < chars.length; i++) {
        const ha = ((cws[i] / 2) / rad) * sign;
        ang += ha;
        c.save();
        c.translate(Math.sin(ang) * rad * sign, ctrY - Math.cos(ang) * rad * sign);
        c.rotate(ang);
        if ((layer.strokeW ?? 7) > 0) { c.strokeStyle = layer.stroke || '#160D1E'; c.lineWidth = (layer.strokeW ?? 7) * S; c.lineJoin = 'round'; c.strokeText(chars[i], 0, 0); }
        c.fillStyle = layer.color || '#FFFDF7'; c.fillText(chars[i], 0, 0);
        c.restore();
        ang += ha;
      }
    } else {
      let curX = -m.tot / 2;
      const fullCharLen = tokens.reduce((a, t) => a + t.text.length + 1, 0);
      let passedChars = 0;
      for (let i = 0; i < tokens.length; i++) {
        const tk = tokens[i], info = m.ws[i];
        let drawStr = tk.text;
        if (anim === 'typewriter') {
          const allowC = Math.max(0, Math.ceil(inP * fullCharLen) - passedChars);
          passedChars += tk.text.length + 1;
          if (allowC <= 0) { curX += info.tw + info.sp; continue; }
          drawStr = tk.text.slice(0, allowC);
        }
        if (anim === 'word-pop') {
          const ws = (i / Math.max(1, tokens.length)) * 0.45;
          const wp = Math.min(1, Math.max(0, (inP - ws) / 0.30));
          if (wp > 0.01) {
            const wsc = wp < 1 ? (1.36 - 0.36 * easeOutBack(wp)) : 1;
            c.save();
            c.globalAlpha *= Math.min(1, wp * 2.2);
            c.translate(curX + info.tw / 2, 0);
            c.scale(wsc, wsc);
            drawTokenStyled(c, drawStr, -info.tw / 2, 0, info.sz, fontName, layer, tk.hi, globalT, S, isStatic);
            c.restore();
          }
        } else {
          drawTokenStyled(c, drawStr, curX, 0, info.sz, fontName, layer, tk.hi, globalT, S, isStatic);
        }
        curX += info.tw + info.sp;
      }
    }

    if (layer.underlineStyle && layer.underlineStyle !== 'none') {
      drawUnderline(c, layer.underlineStyle, 0, maxFontSz * 0.62, m.tot * 0.92, layer, inP, S);
    }

    c.restore();

    return {
      cx, cy, w: Math.max(60 * S, boxW), h: Math.max(36 * S, boxH),
      left: cx - Math.max(60 * S, boxW) / 2,
      top: cy - Math.max(36 * S, boxH) / 2,
      right: cx + Math.max(60 * S, boxW) / 2,
      bottom: cy + Math.max(36 * S, boxH) / 2
    };
  }

  function renderCinemaHookFrame(c, w, h, localT, sceneDur, globalT, isStatic = false) {
    if (!state.cinemaRenderOn) return;
    ensureGoogleFonts();
    const boxes = [];
    for (let i = 0; i < state.layers.length; i++) {
      boxes.push(drawSingleLayer(c, w, h, state.layers[i], localT, sceneDur, globalT, isStatic));
    }
    lastLayerBoxes = boxes;
  }

  function renderCinemaEndFrame(c, w, h, localT, sceneDur, globalT) {
    if (!state.cinemaRenderOn) return;
    ensureGoogleFonts();
    const S = w / 720, cy = h * 0.45, inP = Math.min(1, Math.max(0, localT / 0.48));
    const endStyle = state.endStyle || 'clean-cinema-float';
    const mainLay = {
      text: state.endTitle || 'Mấy bà chấm mấy điểm?',
      x: 0.5, y: 0.41, scale: 1.08, font: state.endFont || 'Montserrat',
      color: '#FFFDF7', hiColor: '#F5EE9E', hiScale: 1.12,
      ombre: false, stroke: '#160D1E', strokeW: 7, bgStyle: 'none',
      surface: 'shining-sweep', underlineStyle: endStyle === 'pastel-underline-cta' ? 'glow-bar' : 'none',
      anim: 'word-pop', curved: 0, rotate: endStyle === 'soft-tilt-title' ? -2 : 0
    };
    drawSingleLayer(c, w, h, mainLay, localT, sceneDur, globalT, false);

    const eSub = cleanStr(state.endSub) || 'Comment bên dưới cho tui biết nha';
    const showLen = (endStyle === 'lyric-typewriter' || endStyle === 'clean-cinema-float') ? Math.max(1, Math.ceil(Math.min(1, localT / 0.78) * eSub.length)) : eSub.length;
    const subTxt = eSub.slice(0, showLen) + (localT < 0.82 && endStyle === 'lyric-typewriter' ? '|' : '');
    const subLay = {
      text: subTxt, x: 0.5, y: 0.51, scale: 0.56, font: state.endSubFont || 'Be Vietnam Pro',
      color: '#F5EE9E', hiColor: '#FF9EC7', hiScale: 1.05,
      ombre: false, stroke: '#160D1E', strokeW: 5, bgStyle: 'none',
      surface: 'clean', underlineStyle: 'none', anim: 'none', curved: 0, rotate: 0
    };
    c.save();
    c.globalAlpha = easeOutCubic(inP);
    drawSingleLayer(c, w, h, subLay, localT, sceneDur, globalT, true);
    c.restore();
  }

  // ===== PHỤ ĐỀ HOOK DNA V2 SẠCH NÉT =====
  function renderDnaV2SubtitleFrame(c, w, h, seg, localT, sceneDur) {
    if (window.__KEO_SUB_ON === false || !seg) return;
    const raw = String(seg.subTitle || seg.caption || '').trim();
    if (!raw) return;
    const subSel = document.getElementById('subStyleSelect');
    if (subSel && subSel.value === 'none') return;
    ensureGoogleFonts();
    const S = w / 720, fontName = state.endSubFont || 'Be Vietnam Pro', subMode = state.subDnaMode || 'dna-clean-outline';
    let activeText = raw;
    const allWords = raw.replace(/\*/g, '').split(' ').filter(Boolean);
    if (allWords.length > 11 && sceneDur > 2.2) {
      const chunks = raw.split(/[,.;!?]+/).map(x => x.trim()).filter(Boolean);
      if (chunks.length >= 2) {
        activeText = chunks[Math.min(chunks.length - 1, Math.max(0, Math.floor((localT / Math.max(0.5, sceneDur)) * chunks.length)))];
      }
    }
    const tokens = parseInlineTokens(activeText);
    if (!tokens.length) return;
    const posVal = document.getElementById('subPosSelect')?.value || 'bottom';
    const baseY = posVal === 'top' ? h * 0.21 : (posVal === 'middle' ? h * 0.55 : h * 0.77);
    const sz = Math.round(28 * S), maxW = w * 0.84;

    c.save();
    c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
    c.font = `800 ${sz}px "${fontName}", -apple-system, sans-serif`;
    const spW = c.measureText(' ').width;
    const lines = [[]];
    let curW = 0;
    for (const tk of tokens) {
      const tw = c.measureText(tk.text).width;
      if (lines[lines.length - 1].length > 0 && curW + spW + tw > maxW && lines.length < 2) { lines.push([tk]); curW = tw; }
      else { if (lines[lines.length - 1].length > 0) curW += spW; lines[lines.length - 1].push(tk); curW += tw; }
    }
    const lineWidths = lines.map(ln => ln.reduce((a, t, idx) => a + c.measureText(t.text).width + (idx > 0 ? spW : 0), 0));
    const maxLineW = Math.max(...lineWidths, 40 * S), lineH = sz * 1.32, totalH = lines.length * lineH;
    const startY = baseY - totalH / 2 + lineH / 2;
    c.globalAlpha = Math.min(1, Math.max(0, localT / 0.16));

    if (subMode === 'dna-pastel-pill' || subMode === 'dna-torn-washi') {
      drawBgShape(c, w / 2 - maxLineW / 2 - 22 * S, startY - lineH / 2 - 6 * S, maxLineW + 44 * S, totalH + 12 * S, '#160D1E', S, subMode === 'dna-torn-washi' ? 'torn-sticker' : 'pill');
    }
    c.textAlign = 'left'; c.textBaseline = 'middle';
    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li], lw = lineWidths[li];
      let x = w / 2 - lw / 2, y = startY + li * lineH;
      for (const tk of ln) {
        c.font = `${tk.hi ? '900' : '800'} ${sz}px "${fontName}", -apple-system, sans-serif`;
        const wTok = c.measureText(tk.text).width;
        if (subMode === 'dna-clean-outline') {
          c.fillStyle = 'rgba(22, 13, 30, 0.58)'; c.fillText(tk.text, x + 2 * S, y + 2.5 * S);
          c.strokeStyle = '#160D1E'; c.lineWidth = 5.8 * S; c.lineJoin = 'round'; c.strokeText(tk.text, x, y);
          c.fillStyle = tk.hi ? '#FF9EC7' : '#FFFDF7'; c.fillText(tk.text, x, y);
        } else {
          c.fillStyle = tk.hi ? '#F5EE9E' : '#FFFDF7'; c.fillText(tk.text, x, y);
        }
        x += wTok + spW;
      }
    }
    c.restore();
  }

  // ===== CANVA DIRECT OVERLAY (KÉO + PHÓNG TO/THU NHỎ 60FPS KHÔNG LAG) =====
  function paintCanvaOverlay() {
    overlayRafPending = false;
    const ov = document.getElementById('cinCanvaOverlay');
    if (!ov || !canvaEditing) return;
    const c = ov.getContext('2d');
    const w = ov.width, h = ov.height, S = w / 720;
    c.clearRect(0, 0, w, h);

    renderCinemaHookFrame(c, w, h, 1, 3, 0.4, true);

    const sel = state.layers[selectedLayerIdx];
    const box = lastLayerBoxes[selectedLayerIdx];
    if (!sel || !box) return;

    // Đường hít căn giữa giống Canva
    c.save();
    if (Math.abs(sel.x - 0.5) < 0.015) {
      c.strokeStyle = 'rgba(255, 92, 168, 0.85)'; c.lineWidth = 2 * S; c.setLineDash([6 * S, 6 * S]);
      c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
    }
    if (Math.abs(sel.y - 0.5) < 0.015) {
      c.strokeStyle = 'rgba(56, 189, 248, 0.85)'; c.lineWidth = 2 * S; c.setLineDash([6 * S, 6 * S]);
      c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
    }
    c.restore();

    // Khung chọn Canva quanh dòng đang chọn + nút kéo góc ⤢
    c.save();
    c.translate(box.cx, box.cy);
    c.rotate(((Number(sel.rotate) || 0) * Math.PI) / 180);
    c.strokeStyle = '#F5EE9E'; c.lineWidth = 2.5 * S; c.setLineDash([7 * S, 5 * S]);
    c.strokeRect(-box.w / 2, -box.h / 2, box.w, box.h);
    c.setLineDash([]);
    // 4 chấm góc + nút phóng to góc dưới phải
    const corners = [[-box.w / 2, -box.h / 2], [box.w / 2, -box.h / 2], [-box.w / 2, box.h / 2]];
    c.fillStyle = '#FFFDF7'; c.strokeStyle = '#FF5CA8'; c.lineWidth = 2 * S;
    for (const [gx, gy] of corners) {
      c.beginPath(); c.arc(gx, gy, 6 * S, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    // Nút phóng to/thu nhỏ rõ ở góc dưới phải
    c.fillStyle = '#FF5CA8'; c.strokeStyle = '#FFFDF7'; c.lineWidth = 2.5 * S;
    c.beginPath(); c.arc(box.w / 2, box.h / 2, 13 * S, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#FFFDF7'; c.font = `900 ${13 * S}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('⤢', box.w / 2, box.h / 2 + 1 * S);
    c.restore();
  }

  function requestOverlayPaint() {
    if (overlayRafPending) return;
    overlayRafPending = true;
    requestAnimationFrame(paintCanvaOverlay);
  }

  function getCanvasCoords(ov, clientX, clientY) {
    const r = ov.getBoundingClientRect();
    return {
      px: (clientX - r.left) * (ov.width / Math.max(1, r.width)),
      py: (clientY - r.top) * (ov.height / Math.max(1, r.height))
    };
  }

  function enterCanvaEditMode() {
    const cv = document.getElementById('previewCanvas');
    if (!cv) return;
    try { document.querySelectorAll('video').forEach(v => { if (!v.paused) v.pause(); }); } catch {}
    canvaEditing = true;
    suppressHookForOverlay = true;
    // Seek tới Hook mở đầu (chỉ 1 lần để đóng băng nền video)
    try {
      const api = getApi(), p = getPlanRef();
      const ht = p && p[0] ? (Number(p[0].start || 0) + Math.min(0.55, Number(p[0].dur || 2) * 0.4)) : 0.55;
      if (api?.seekAndPreview) api.seekAndPreview(ht);
    } catch {}

    const parent = cv.parentNode;
    if (parent && getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
    let ov = document.getElementById('cinCanvaOverlay');
    if (!ov) {
      ov = document.createElement('canvas');
      ov.id = 'cinCanvaOverlay';
      parent.insertBefore(ov, cv.nextSibling);
      bindCanvaPointerEvents(ov);
    }
    ov.width = cv.width || 720;
    ov.height = cv.height || 1280;
    ov.style.cssText = `position:absolute;left:${cv.offsetLeft}px;top:${cv.offsetTop}px;width:${cv.clientWidth}px;height:${cv.clientHeight}px;z-index:50;touch-action:none;cursor:move;border-radius:10px;`;
    ov.style.display = 'block';
    inspectorCollapsed = false;
    renderPreviewPanel();
    setTimeout(requestOverlayPaint, 80);
  }

  function lockCanvaEditMode() {
    canvaEditing = false;
    suppressHookForOverlay = false;
    const ov = document.getElementById('cinCanvaOverlay');
    if (ov) ov.style.display = 'none';
    saveState(); syncToActiveHookDna(); renderPreviewPanel(); refreshPreview();
    window.KEO_ASSISTANT?.notify?.('🔒 Đã khóa & lưu vị trí Hook DNA V2!', 'Preview và Xuất MP4 đã đồng bộ chuẩn.', { silentSound: true, durationMs: 2400 });
  }

  function bindCanvaPointerEvents(ov) {
    const onStart = (pts) => {
      if (!canvaEditing) return;
      if (pts.length >= 2) {
        const p1 = getCanvasCoords(ov, pts[0].clientX, pts[0].clientY);
        const p2 = getCanvasCoords(ov, pts[1].clientX, pts[1].clientY);
        const dist = Math.hypot(p2.px - p1.px, p2.py - p1.py);
        dragMode = 'pinch';
        dragStart = { dist: Math.max(10, dist), origScale: Number(state.layers[selectedLayerIdx]?.scale || 1) };
        return;
      }
      const pt = getCanvasCoords(ov, pts[0].clientX, pts[0].clientY);
      const S = ov.width / 720;
      // Kiểm tra chạm vào nút phóng to ⤢ của layer đang chọn trước
      const curBox = lastLayerBoxes[selectedLayerIdx];
      if (curBox) {
        const rot = ((Number(state.layers[selectedLayerIdx]?.rotate) || 0) * Math.PI) / 180;
        const hx = curBox.cx + (curBox.w / 2) * Math.cos(rot) - (curBox.h / 2) * Math.sin(rot);
        const hy = curBox.cy + (curBox.w / 2) * Math.sin(rot) + (curBox.h / 2) * Math.cos(rot);
        if (Math.hypot(pt.px - hx, pt.py - hy) <= 32 * S) {
          dragMode = 'resize';
          dragStart = { px: pt.px, py: pt.py, origScale: Number(state.layers[selectedLayerIdx].scale || 1), origDist: Math.max(20, Math.hypot(pt.px - curBox.cx, pt.py - curBox.cy)) };
          return;
        }
      }
      // Hit-test chọn layer từ trên xuống dưới
      let hit = -1;
      for (let i = lastLayerBoxes.length - 1; i >= 0; i--) {
        const b = lastLayerBoxes[i];
        if (b && pt.px >= b.left - 14 * S && pt.px <= b.right + 14 * S && pt.py >= b.top - 14 * S && pt.py <= b.bottom + 14 * S) {
          hit = i; break;
        }
      }
      if (hit >= 0) {
        if (hit !== selectedLayerIdx) {
          selectedLayerIdx = hit;
          syncInspectorInputs();
        }
        const lay = state.layers[selectedLayerIdx];
        dragMode = 'move';
        dragStart = { px: pt.px, py: pt.py, origX: lay.x, origY: lay.y };
        requestOverlayPaint();
      }
    };

    const onMove = (pts) => {
      if (!canvaEditing || !dragMode || !dragStart) return;
      const lay = state.layers[selectedLayerIdx];
      if (!lay) return;
      if (dragMode === 'pinch' && pts.length >= 2) {
        const p1 = getCanvasCoords(ov, pts[0].clientX, pts[0].clientY);
        const p2 = getCanvasCoords(ov, pts[1].clientX, pts[1].clientY);
        const d = Math.hypot(p2.px - p1.px, p2.py - p1.py);
        lay.scale = Number(Math.max(0.35, Math.min(2.8, dragStart.origScale * (d / dragStart.dist))).toFixed(2));
        requestOverlayPaint();
        return;
      }
      const pt = getCanvasCoords(ov, pts[0].clientX, pts[0].clientY);
      if (dragMode === 'resize') {
        const b = lastLayerBoxes[selectedLayerIdx];
        if (b) {
          const curD = Math.max(15, Math.hypot(pt.px - b.cx, pt.py - b.cy));
          lay.scale = Number(Math.max(0.35, Math.min(2.8, dragStart.origScale * (curD / dragStart.origDist))).toFixed(2));
          const scEl = document.getElementById('cinLayScale');
          if (scEl) scEl.value = lay.scale;
          requestOverlayPaint();
        }
      } else if (dragMode === 'move') {
        let nx = dragStart.origX + (pt.px - dragStart.px) / ov.width;
        let ny = dragStart.origY + (pt.py - dragStart.py) / ov.height;
        if (Math.abs(nx - 0.5) < 0.015) nx = 0.5;
        if (Math.abs(ny - 0.5) < 0.015) ny = 0.5;
        lay.x = Number(Math.max(0.08, Math.min(0.92, nx)).toFixed(3));
        lay.y = Number(Math.max(0.08, Math.min(0.88, ny)).toFixed(3));
        requestOverlayPaint();
      }
    };

    const onEnd = () => {
      if (!dragMode) return;
      dragMode = null; dragStart = null;
      saveState(); syncToActiveHookDna(); syncInspectorInputs();
    };

    ov.addEventListener('touchstart', (e) => { if (e.touches.length) { e.preventDefault(); onStart(e.touches); } }, { passive: false });
    ov.addEventListener('touchmove', (e) => { if (e.touches.length) { e.preventDefault(); onMove(e.touches); } }, { passive: false });
    ov.addEventListener('touchend', onEnd);
    ov.addEventListener('mousedown', (e) => { onStart([e]); });
    window.addEventListener('mousemove', (e) => { if (dragMode && canvaEditing) onMove([e]); });
    window.addEventListener('mouseup', () => { if (dragMode && canvaEditing) onEnd(); });
  }

  // ===== ĐẤU NỐI VÀO HOOK RENDER & END POSTER CỦA APP =====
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
        for (const s of p) { const stS = Number(s.start || 0), dS = Number(s.dur || 0); if (t >= stS && t <= stS + dS + 0.05) { activeSeg = s; break; } }
      }
      const s0 = p[0], s0Start = Number(s0.start || 0), s0Dur = Number(s0.dur || 2.8);
      if (t >= s0Start && t <= s0Start + s0Dur + 0.04) { sceneRole = 'hook'; localT = t - s0Start; sceneDur = s0Dur; }
      else if (p.length >= 2) {
        const sL = p[p.length - 1], sLStart = Number(sL.start || 0), sLDur = Number(sL.dur || 2.8);
        if (t >= sLStart && t <= sLStart + sLDur + 0.08) { sceneRole = 'end'; localT = t - sLStart; sceneDur = sLDur; }
      }
    }
    if (activeSeg) {
      const segS = Number(activeSeg.start || 0); sceneDur = Number(activeSeg.dur || sceneDur);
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
            lastHookDrawnTs = Math.round(info.t * 1000);
            if (suppressHookForOverlay) return;
            inHookDraw = true;
            try { renderCinemaHookFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t, false); return; } finally { inHookDraw = false; }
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
      wS._cinSubWrap = 1; if (origS._kSub) wS._kSub = 1; window.drawPerBeatSubtitle = wS;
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
              if (info.sceneRole === 'hook' && lastHookDrawnTs !== ts && !suppressHookForOverlay) {
                renderCinemaHookFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t, false);
              } else if (info.sceneRole === 'end' && lastEndDrawnTs !== ts) {
                renderCinemaEndFrame(info.c, info.c.canvas.width, info.c.canvas.height, info.localT, info.sceneDur, info.t);
              }
            }
          } finally { inBorderDraw = false; }
        }
        return origB.apply(this, arguments);
      };
      wB._cinFb = 1; window.drawOmbreFrameBorder = wB;
    }
  }

  // ===== AI ART DIRECTOR & COPYWRITER (HỖ TRỢ ĐA TẦNG EDITORIAL KIỂU U50 + 3 PHƯƠNG ÁN) =====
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
            body: JSON.stringify({ contents: [{ parts }], generationConfig: { temperature: 0.85, responseMimeType: 'application/json' } })
          });
          if (!r.ok) continue;
          const jd = await r.json(), raw = String(jd?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
          const i0 = raw.indexOf('{'), i1 = raw.lastIndexOf('}');
          return JSON.parse(i0 >= 0 && i1 > i0 ? raw.slice(i0, i1 + 1) : raw);
        } catch {}
      }
    }
    return null;
  }

  function getContextInfo() {
    const dish = cleanStr(document.getElementById('dishGroundTruthInput')?.value || '');
    const idea = cleanStr(document.getElementById('bossIdeaInput')?.value || '');
    const p = getPlanRef() || [];
    const sceneSummary = cleanStr(p.map((s, i) => `#${i + 1}:${s.subTitle || s.caption || s.note || ''}`).join(' | '));
    const rules = window.KEO_ASSISTANT?.buildPromptRules ? window.KEO_ASSISTANT.buildPromptRules() : '';
    const api = getApi(), thumbs = (api?.getSceneThumbs ? api.getSceneThumbs() : []).filter(Boolean), imgs = [];
    if (thumbs.length) { imgs.push(thumbs[0]); if (thumbs.length > 2) imgs.push(thumbs[Math.floor(thumbs.length / 2)]); }
    else if (api?.capturePreviewDataUrl) { const snap = api.capturePreviewDataUrl(224, 398); if (snap) imgs.push(snap); }
    return { dish: dish || 'Món này', idea, sceneSummary, rules, imgs };
  }

  function applyPreset(presetKey, keepCurrentTexts = false) {
    const tpl = PRESET_TEMPLATES[presetKey];
    if (!tpl) return;
    undoStack.push(JSON.parse(JSON.stringify(state)));
    const newLayers = JSON.parse(JSON.stringify(tpl.layers));
    if (keepCurrentTexts) {
      for (let i = 0; i < newLayers.length; i++) {
        if (state.layers[i] && state.layers[i].text) newLayers[i].text = state.layers[i].text;
      }
    }
    state.presetKey = presetKey;
    state.layers = newLayers;
    selectedLayerIdx = 0;
    state.cinemaRenderOn = true;
    saveState(); syncToActiveHookDna(); renderPreviewPanel();
    if (canvaEditing) requestOverlayPaint(); else refreshPreview();
  }

  async function aiRedesignStyleOnly(silent = false) {
    if (busyAi) return;
    busyAi = true; updatePreviewButtonsState('⏳ Đang phối mẫu mới...');
    try {
      const keys = Object.keys(PRESET_TEMPLATES).filter(k => k !== state.presetKey);
      const nextKey = keys[Math.floor(Math.random() * keys.length)] || 'editorial-u50';
      const tpl = PRESET_TEMPLATES[nextKey];
      const ctx = getContextInfo();
      const fontsList = FONTS.map(f => f.id).join(' | ');
      const prompt = `Bạn là Art Director thiết kế Poster Hook Canva / CapCut Pro cho TikTok nữ 10–20 tuổi.
Giữ nguyên nội dung chữ từng lớp hiện có: ${JSON.stringify(state.layers.map(l => l.text))}.
SẢN PHẨM: "${ctx.dish}". Hãy phối lại vị trí (x:0.2..0.8, y:0.18..0.82), cỡ (scale:0.55..1.85), font (${fontsList}), màu (color, hiColor), surface (clean|extrude-3d|shining-sweep|multi-outline|neon-glow|hollow-back), anim (word-pop|trailer-zoom-slam|spring-pop|split-left|split-right|typewriter), bgStyle (none|pill|torn-sticker), underlineStyle (none|hand-wave|double-line|glow-bar) cho TỪNG LỚP sao cho khác hẳn kiểu hiện tại (${state.presetKey})!
Trả JSON: {"styleLabel":"...","layers":[{"x":0.28,"y":0.52,"scale":1.65,"font":"Oswald","color":"#38F2E2","hiColor":"#F5EE9E","hiScale":1.18,"surface":"extrude-3d","anim":"trailer-zoom-slam","bgStyle":"none","underlineStyle":"none","rotate":0,"curved":0}]}`;

      const parsed = await callCinemaGemini(prompt);
      undoStack.push(JSON.parse(JSON.stringify(state)));
      if (parsed && Array.isArray(parsed.layers) && parsed.layers.length) {
        for (let i = 0; i < state.layers.length; i++) {
          const src = parsed.layers[i] || parsed.layers[0];
          const cur = state.layers[i];
          if (src.x) cur.x = Math.max(0.15, Math.min(0.85, Number(src.x)));
          if (src.y) cur.y = Math.max(0.14, Math.min(0.84, Number(src.y)));
          if (src.scale) cur.scale = Math.max(0.45, Math.min(2.1, Number(src.scale)));
          if (src.font && FONTS.some(f => f.id === src.font)) cur.font = src.font;
          if (src.color) cur.color = src.color;
          if (src.hiColor) cur.hiColor = src.hiColor;
          if (src.hiScale) cur.hiScale = Math.max(1.0, Math.min(1.4, Number(src.hiScale)));
          if (SURFACES[src.surface]) cur.surface = src.surface;
          if (ANIMS[src.anim]) cur.anim = src.anim;
          if (BG_STYLES[src.bgStyle]) cur.bgStyle = src.bgStyle;
          if (UNDERLINES[src.underlineStyle]) cur.underlineStyle = src.underlineStyle;
          cur.rotate = Math.max(-18, Math.min(18, Number(src.rotate) || 0));
          cur.curved = Math.max(-0.45, Math.min(0.45, Number(src.curved) || 0));
        }
        state.presetKey = nextKey;
      } else {
        // Fallback giữ chữ cũ, áp layout preset mới
        const newL = JSON.parse(JSON.stringify(tpl.layers));
        for (let i = 0; i < newL.length; i++) if (state.layers[i]) newL[i].text = state.layers[i].text;
        state.layers = newL; state.presetKey = nextKey;
      }
      state.cinemaRenderOn = true;
      saveState(); syncToActiveHookDna(); renderPreviewPanel();
      if (canvaEditing) requestOverlayPaint(); else refreshPreview();
      if (!silent) window.KEO_ASSISTANT?.notify?.('🎨 Đã đổi mẫu & hiệu ứng mới!', 'Bấm ✏️ Sửa Hook (Canva) để chỉnh thêm bằng tay nhé.', { durationMs: 3200 });
    } finally {
      busyAi = false; updatePreviewButtonsState();
    }
  }

  async function aiGenerate3HookOptions(applyFirstImmediately = false) {
    if (busyAi) return null;
    busyAi = true; updatePreviewButtonsState('⏳ AI đang nghĩ 3 câu tự nhiên...');
    try {
      const ctx = getContextInfo();
      const prompt = `Bạn là cô gái Gen Z 19 tuổi quay clip review TikTok kể chuyện thật (KHÔNG phải dân marketing).
Nhìn kỹ ảnh và bám ĐÚNG món/quán: "${ctx.dish}". Ý tưởng: "${ctx.idea}". Kịch bản: "${ctx.sceneSummary}". ${ctx.rules}
LUẬT BẮT BUỘC:
1. CẤM từ sáo rỗng AI ("đỉnh nóc kịch trần", "siêu phẩm", "mê chữ ê kéo dài", "khoan lướt qua", "hoàn hảo", "tuyệt vời", "bùng nổ", "chân ái", "cuốn bất ngờ").
2. Dùng khẩu ngữ thật tự nhiên ("tưởng đâu...", "thiệt sự...", "ưng ghê", "mấy bà", "tui", "giấu kỹ vậy"). Dùng *từ khóa* bọc quanh đúng 1 từ đắt nhất để tô màu nổi.
3. Tạo ĐÚNG 3 phương án, mỗi phương án chia sẵn 3–4 dòng ngắn (giống bố cục poster ${state.layers.length} dòng):
   - lines: mảng 3 hoặc 4 câu ngắn (vd ["U50", "Si Mê *Trà Sữa*", "Khởi Nghiệp", "Với *20Tr* Như Thế Nào..."] hoặc ["TƯỞNG DỞ", "Mà *Ngon Xỉu* Thiệt", "Topping ngập ly luôn á"])
   - endTitle: 3–6 từ kết tự nhiên
   - endSub: 4–8 từ mời bình luận
Trả JSON thuần: {"options":[{"styleName":"...","lines":["..."],"endTitle":"...","endSub":"..."}]}`;

      const parsed = await callCinemaGemini(prompt, ctx.imgs);
      let opts = (parsed && Array.isArray(parsed.options) && parsed.options.length) ? parsed.options.slice(0, 3) : null;
      if (!opts) {
        opts = [
          { styleName: '🔥 Kiểu Poster Hỏi Thẳng', lines: ['TƯỞNG ĐÂU', `Mê *${ctx.dish.slice(0, 14)}*`, 'Quá Chừng', 'Uống *1 Ly* Là Ghiền Luôn...'], endTitle: 'Mấy bà chấm mấy điểm?', endSub: 'Ai thử rồi vô xác nhận tui cái nha' },
          { styleName: '🥺 Bắt Bẻ Dễ Thương', lines: ['QUÁN ƠI', 'Giấu Kỹ *Quá À*', 'Giờ Mới Biết', 'Topping *Đầy Ụ* Thấy Thương'], endTitle: 'Chiều nay đi thử hông?', endSub: 'Tag nhỏ bạn thân vô đây lẹ' },
          { styleName: '😋 Kể Chuyện Thật', lines: ['NẮNG NÓNG', `Làm Ly *${ctx.dish.slice(0, 14)}*`, 'Mát Rượi', 'Ngọt Thanh *Hổng Bị Gắt*'], endTitle: 'Team nào giơ tay coi?', endSub: 'Mấy bà thích ngọt vừa hay đậm vị' }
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
    const lines = Array.isArray(opt.lines) ? opt.lines : [opt.badge, opt.highlight, opt.subline].filter(Boolean);
    // Cập nhật chữ vào các layer hiện có (giữ nguyên vị trí/font/hiệu ứng đang chọn!)
    for (let i = 0; i < state.layers.length; i++) {
      if (lines[i] !== undefined) state.layers[i].text = cleanStr(lines[i]);
    }
    if (lines.length > state.layers.length) {
      for (let j = state.layers.length; j < lines.length; j++) {
        const tmpl = JSON.parse(JSON.stringify(state.layers[state.layers.length - 1]));
        tmpl.id = 'l_' + Date.now().toString(36) + '_' + j;
        tmpl.text = cleanStr(lines[j]);
        tmpl.y = Math.min(0.84, tmpl.y + 0.08);
        state.layers.push(tmpl);
      }
    }
    if (opt.endTitle) state.endTitle = cleanStr(opt.endTitle).replace(/\*/g, '');
    if (opt.endSub) state.endSub = cleanStr(opt.endSub).replace(/\*/g, '');
    state.cinemaRenderOn = true;
    saveState(); syncToActiveHookDna(); renderPreviewPanel();
    if (canvaEditing) requestOverlayPaint(); else refreshPreview();
    if (showToast) window.KEO_ASSISTANT?.notify?.('✍️ Đã đổi câu Hook & Kết!', state.layers[0]?.text || '', { durationMs: 2800 });
  }

  // ===== BƯỚC 5 & BƯỚC 6 UI =====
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
            <div style="font-weight:900;color:#f5ee9e;margin-bottom:5px;">🎬 Chế Độ Canva Hook DNA V2 &amp; Poster (Mặc Định AI):</div>
            <label style="display:flex;align-items:center;gap:6px;margin:0 0 4px;cursor:pointer;">
              <input type="checkbox" id="cinS5DesChk" ${state.aiDesignOn ? 'checked' : ''} style="width:15px;height:15px;margin:0;accent-color:#ff5ca8;" />
              <span>🤖 AI Tự Phối Mẫu Poster/Trailer Đa Tầng (Đầu, Phụ Đề &amp; Cuối)</span>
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
        ? `🎨 Canva Hook DNA V2 nắm quyền: ${(state.aiDesignOn ? 'BẬT Đề xuất Mẫu' : 'Tắt')} • ${(state.aiCopyOn ? 'BẬT Viết Hook tự nhiên' : 'Tắt')}`
        : '🎨 Đang dùng Mẫu Chữ Hook chọn tay ở Bước 5';
      if (b.textContent !== nextTxt) b.textContent = nextTxt;
    }
  }

  // ===== BẢNG CHỈNH CANVA THU GỌN ĐƯỢC Ở PREVIEW =====
  function render3OptionsBox(opts) {
    const box = document.getElementById('cin3OptsBox'); if (!box) return;
    box.style.display = 'block';
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;"><b style="color:#f5ee9e;font-size:11.5px;">✨ Chạm 1 trong 3 phương án để áp lên Preview:</b><button type="button" id="cinClose3Btn" style="width:auto;margin:0;padding:2px 7px;border-radius:99px;background:#334155;color:#fff;border:0;font-size:10.5px;">✕</button></div>`;
    document.getElementById('cinClose3Btn').onclick = () => { box.style.display = 'none'; };
    opts.forEach((op, idx) => {
      const lines = Array.isArray(op.lines) ? op.lines : [op.badge, op.highlight, op.subline].filter(Boolean);
      const card = document.createElement('div');
      card.style.cssText = 'background:#070b14;border:1px solid #ff64a8;border-radius:9px;padding:7px 9px;margin-bottom:5px;cursor:pointer;';
      card.innerHTML = `
        <div style="font-weight:900;color:#ff9ec7;font-size:11px;margin-bottom:2px;">${idx + 1}. ${cleanStr(op.styleName || 'Phương án ' + (idx + 1))}</div>
        <div style="font-size:11.5px;color:#fffdf7;"><b>Mở đầu:</b> ${lines.map(x => `<span style="color:#f5ee9e;">${cleanStr(x)}</span>`).join(' • ')}</div>
        <div style="font-size:11px;color:#a7f3d0;"><b>Kết thúc:</b> ${cleanStr(op.endTitle)} — ${cleanStr(op.endSub)}</div>`;
      card.onclick = () => { applyTextOption(op, true); box.style.display = 'none'; };
      box.appendChild(card);
    });
  }

  function updatePreviewButtonsState(loadingTxt = '') {
    const b1 = document.getElementById('cinBtnStyle'), b2 = document.getElementById('cinBtn3Opts');
    if (b1) { b1.disabled = !!loadingTxt; b1.textContent = loadingTxt || '🎨 AI Đổi Mẫu & Hiệu Ứng'; }
    if (b2) { b2.disabled = !!loadingTxt; b2.textContent = loadingTxt ? '⏳ Chờ AI...' : '✍️ AI Viết 3 Câu Mới'; }
  }

  function syncInspectorInputs() {
    if (selectedLayerIdx >= state.layers.length) selectedLayerIdx = Math.max(0, state.layers.length - 1);
    const lay = state.layers[selectedLayerIdx];
    if (!lay) return;

    const strip = document.getElementById('cinLayStrip');
    if (strip) {
      strip.innerHTML = '';
      state.layers.forEach((l, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        const isSel = i === selectedLayerIdx;
        b.textContent = `D${i + 1}: ${cleanStr(l.text).replace(/\*/g, '').slice(0, 12)}`;
        b.style.cssText = `width:auto;margin:0;padding:4px 8px;border-radius:99px;font-size:10.5px;font-weight:800;cursor:pointer;border:1px solid ${isSel ? '#f5ee9e' : '#334155'};background:${isSel ? '#db2777' : '#1e293b'};color:#fff;`;
        b.onclick = () => { selectedLayerIdx = i; syncInspectorInputs(); if (canvaEditing) requestOverlayPaint(); };
        strip.appendChild(b);
      });
      const addB = document.createElement('button');
      addB.type = 'button'; addB.textContent = '+ Thêm Dòng';
      addB.style.cssText = 'width:auto;margin:0;padding:4px 9px;border-radius:99px;font-size:10.5px;font-weight:900;cursor:pointer;border:1px dashed #34d399;background:#064e3b;color:#a7f3d0;';
      addB.onclick = () => {
        undoStack.push(JSON.parse(JSON.stringify(state)));
        state.layers.push({ id: 'l_' + Date.now().toString(36), role: 'subline', text: 'Dòng *chữ* mới', x: 0.5, y: Math.min(0.84, (lay.y || 0.5) + 0.08), scale: 0.9, font: 'Montserrat', color: '#FFFDF7', hiColor: '#38F2E2', hiScale: 1.15, ombre: false, ombre2: '#F5EE9E', stroke: '#160D1E', strokeW: 6, bg: '#160D1E', bgStyle: 'none', surface: 'clean', underlineStyle: 'none', anim: 'word-pop', curved: 0, rotate: 0 });
        selectedLayerIdx = state.layers.length - 1;
        saveState(); syncToActiveHookDna(); syncInspectorInputs();
        if (canvaEditing) requestOverlayPaint(); else refreshPreview();
      };
      strip.appendChild(addB);
    }

    const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    setV('cinLayTxt', lay.text || '');
    setV('cinLayFont', lay.font || 'Montserrat');
    setV('cinLaySurf', lay.surface || 'clean');
    setV('cinLayAnim', lay.anim || 'word-pop');
    setV('cinLayBgStyle', lay.bgStyle || 'none');
    setV('cinLayUnd', lay.underlineStyle || 'none');
    setV('cinLayScale', lay.scale || 1);
    setV('cinLayRot', lay.rotate || 0);
    setV('cinLayCurve', lay.curved || 0);
    setV('cinLayCol', lay.color || '#FFFDF7');
    setV('cinLayHiCol', lay.hiColor || '#38F2E2');
    setV('cinLayStroke', lay.stroke || '#160D1E');
    setV('cinLayBgCol', lay.bg || '#160D1E');
    const omChk = document.getElementById('cinLayOmbre');
    if (omChk) omChk.checked = !!lay.ombre;
    const scLbl = document.getElementById('cinLayScaleVal');
    if (scLbl) scLbl.textContent = Number(lay.scale || 1).toFixed(2) + 'x';
  }

  function fixStickyNavOverlap() {
    const nb = document.getElementById('ktabNavBar');
    if (nb && nb.style.position === 'sticky') { nb.style.position = 'relative'; nb.style.top = 'auto'; }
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
        <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;margin-bottom:6px;flex-wrap:wrap;">
          <b style="color:#ff9ec7;">🎨 Canva Hook DNA V2</b>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            <button type="button" id="cinCanvaEditBtn" style="width:auto;margin:0;padding:4px 10px;border-radius:99px;border:1.5px solid #f5ee9e;font-size:11px;font-weight:900;cursor:pointer;"></button>
            <button type="button" id="cinCollapseEdBtn" style="width:auto;margin:0;padding:4px 8px;border-radius:99px;background:#1e293b;color:#7dd3fc;border:1px solid #38bdf8;font-size:10.5px;font-weight:800;cursor:pointer;"></button>
            <button type="button" id="cinUndoBtn" style="width:auto;margin:0;padding:4px 8px;border-radius:99px;background:#334155;color:#cbd5e1;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">↩️</button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px;">
          <select id="cinPresetSel" style="width:100%;margin:0;padding:6px 8px;border-radius:9px;background:#070b14;color:#f5ee9e;border:1px solid #ff5ca8;font-size:11.5px;font-weight:800;"></select>
          <button type="button" id="cinBtnStyle" style="flex:1;min-width:155px;margin:0;padding:7px 9px;border-radius:9px;background:linear-gradient(135deg,#db2777,#7c3aed);color:#fff;border:1px solid #f5ee9e;font-size:11px;font-weight:900;cursor:pointer;">🎨 AI Đổi Mẫu &amp; Hiệu Ứng</button>
          <button type="button" id="cinBtn3Opts" style="flex:1;min-width:155px;margin:0;padding:7px 9px;border-radius:9px;background:linear-gradient(135deg,#0284c7,#059669);color:#fff;border:1px solid #a7f3d0;font-size:11px;font-weight:900;cursor:pointer;">✍️ AI Viết 3 Câu Mới</button>
        </div>
        <div id="cinCanvaHint" style="display:none;padding:5px 8px;margin-bottom:6px;border-radius:8px;background:#064e3b;color:#a7f3d0;font-size:10.5px;font-weight:700;">✨ Đang mở Sửa Trực Quan: Chạm dòng để chọn • Kéo 1 ngón dời vị trí • Kéo góc ⤢ hoặc chụm 2 ngón phóng to/thu nhỏ • Xong bấm 🔒 Khóa Lại!</div>
        <div id="cin3OptsBox" style="display:none;margin-bottom:6px;"></div>
        <div id="cinInspectorWrap" style="display:none;background:#070b14;border:1px solid #334155;border-radius:10px;padding:7px;">
          <div id="cinLayStrip" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;"></div>
          <input id="cinLayTxt" placeholder="Sửa chữ dòng này (bọc *từ* để tô màu nổi)..." style="width:100%;margin:0 0 6px;padding:7px 8px;border-radius:8px;background:#11192b;color:#fff;border:1px solid #475569;font-size:13px;font-weight:800;" />
          <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px;">
            <button type="button" id="cinLayDupBtn" style="flex:1;margin:0;padding:5px;border-radius:8px;background:#0284c7;color:#fff;border:0;font-size:11px;font-weight:800;cursor:pointer;">📄 Nhân bản (Copy)</button>
            <button type="button" id="cinLayUpBtn" style="width:auto;margin:0;padding:5px 9px;border-radius:8px;background:#334155;color:#fff;border:0;font-size:11px;cursor:pointer;">⬆️</button>
            <button type="button" id="cinLayDnBtn" style="width:auto;margin:0;padding:5px 9px;border-radius:8px;background:#334155;color:#fff;border:0;font-size:11px;cursor:pointer;">⬇️</button>
            <button type="button" id="cinLayDelBtn" style="width:auto;margin:0;padding:5px 9px;border-radius:8px;background:#7f1d1d;color:#fca5a5;border:0;font-size:11px;font-weight:900;cursor:pointer;">🗑️ Xóa</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:6px;">
            <select id="cinLayFont" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;"></select>
            <select id="cinLaySurf" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;"></select>
            <select id="cinLayAnim" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;"></select>
            <select id="cinLayBgStyle" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;"></select>
            <select id="cinLayUnd" style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;"></select>
            <label style="display:flex;align-items:center;gap:5px;margin:0;padding:4px 6px;border-radius:7px;background:#11192b;border:1px solid #334155;font-size:11px;cursor:pointer;"><input type="checkbox" id="cinLayOmbre" style="width:14px;height:14px;margin:0;accent-color:#ff5ca8;" /><span>🌈 Ombre Pastel</span></label>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;font-size:10.5px;">
            <div>Cỡ chữ (<span id="cinLayScaleVal">1.0x</span>):<input type="range" id="cinLayScale" min="0.35" max="2.6" step="0.05" style="width:100%;margin:2px 0;" /></div>
            <div>Xoay / Cong:<div style="display:flex;gap:4px;"><input type="range" id="cinLayRot" min="-20" max="20" step="1" style="flex:1;margin:2px 0;" /><input type="range" id="cinLayCurve" min="-0.5" max="0.5" step="0.05" style="flex:1;margin:2px 0;" /></div></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:10.5px;margin-bottom:6px;">
            <label style="display:flex;align-items:center;gap:3px;margin:0;">Chữ:<input type="color" id="cinLayCol" style="width:28px;height:24px;padding:0;border:0;" /></label>
            <label style="display:flex;align-items:center;gap:3px;margin:0;">Từ *nổi*:<input type="color" id="cinLayHiCol" style="width:28px;height:24px;padding:0;border:0;" /></label>
            <label style="display:flex;align-items:center;gap:3px;margin:0;">Viền:<input type="color" id="cinLayStroke" style="width:28px;height:24px;padding:0;border:0;" /></label>
            <label style="display:flex;align-items:center;gap:3px;margin:0;">Nền:<input type="color" id="cinLayBgCol" style="width:28px;height:24px;padding:0;border:0;" /></label>
          </div>
          <div id="cinSwatches" style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px;"></div>
          <div style="border-top:1px dashed #334155;padding-top:6px;display:grid;grid-template-columns:1fr 1fr;gap:5px;">
            <select id="cinPickEnd" style="margin:0;padding:5px;font-size:10.5px;border-radius:7px;background:#11192b;color:#f5ee9e;border:1px solid #334155;"></select>
            <select id="cinPickSub" style="margin:0;padding:5px;font-size:10.5px;border-radius:7px;background:#1e112a;color:#a7f3d0;border:1px solid #ff5ca8;"></select>
            <input id="cinEndTitleInp" placeholder="Câu kết thúc..." style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;" />
            <input id="cinEndSubInp" placeholder="Mời bình luận..." style="margin:0;padding:5px;font-size:11px;border-radius:7px;background:#11192b;color:#fff;border:1px solid #334155;" />
          </div>
        </div>`;
      (cv.parentNode || rc).insertBefore(panel, cv);

      const fillSel = (id, list, isObj) => {
        const el = document.getElementById(id); if (!el) return;
        if (isObj) Object.keys(list).forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = list[k].label || list[k]; el.appendChild(o); });
        else list.forEach(it => { const o = document.createElement('option'); o.value = it.id; o.textContent = it.label; el.appendChild(o); });
      };
      fillSel('cinPresetSel', PRESET_TEMPLATES, true);
      fillSel('cinLayFont', FONTS, false);
      fillSel('cinLaySurf', SURFACES, true);
      fillSel('cinLayAnim', ANIMS, true);
      fillSel('cinLayBgStyle', BG_STYLES, true);
      fillSel('cinLayUnd', UNDERLINES, true);
      fillSel('cinPickEnd', END_STYLES, true);
      fillSel('cinPickSub', SUB_DNA_STYLES, true);

      const swBox = document.getElementById('cinSwatches');
      SWATCHES.forEach(hex => {
        const b = document.createElement('button'); b.type = 'button';
        b.style.cssText = `width:20px;height:20px;margin:0;padding:0;border-radius:99px;background:${hex};border:1.5px solid #fff;cursor:pointer;`;
        b.onclick = () => {
          const l = state.layers[selectedLayerIdx]; if (!l) return;
          l.color = hex; syncInspectorInputs(); saveState(); syncToActiveHookDna();
          if (canvaEditing) requestOverlayPaint(); else refreshPreview();
        };
        swBox.appendChild(b);
      });

      document.getElementById('cinCanvaEditBtn').onclick = () => { if (canvaEditing) lockCanvaEditMode(); else enterCanvaEditMode(); };
      document.getElementById('cinCollapseEdBtn').onclick = () => { inspectorCollapsed = !inspectorCollapsed; renderPreviewPanel(); };
      document.getElementById('cinPresetSel').onchange = (e) => applyPreset(e.target.value, false);
      document.getElementById('cinBtnStyle').onclick = () => aiRedesignStyleOnly(false);
      document.getElementById('cinBtn3Opts').onclick = () => aiGenerate3HookOptions(false);
      document.getElementById('cinUndoBtn').onclick = () => {
        if (!undoStack.length) return;
        state = undoStack.pop(); saveState(); syncToActiveHookDna(); renderPreviewPanel();
        if (canvaEditing) requestOverlayPaint(); else refreshPreview();
      };

      const onLayerChange = () => {
        const l = state.layers[selectedLayerIdx]; if (!l) return;
        l.text = document.getElementById('cinLayTxt').value;
        l.font = document.getElementById('cinLayFont').value;
        l.surface = document.getElementById('cinLaySurf').value;
        l.anim = document.getElementById('cinLayAnim').value;
        l.bgStyle = document.getElementById('cinLayBgStyle').value;
        l.underlineStyle = document.getElementById('cinLayUnd').value;
        l.ombre = document.getElementById('cinLayOmbre').checked;
        l.scale = parseFloat(document.getElementById('cinLayScale').value) || 1;
        l.rotate = parseFloat(document.getElementById('cinLayRot').value) || 0;
        l.curved = parseFloat(document.getElementById('cinLayCurve').value) || 0;
        l.color = document.getElementById('cinLayCol').value;
        l.hiColor = document.getElementById('cinLayHiCol').value;
        l.stroke = document.getElementById('cinLayStroke').value;
        l.bg = document.getElementById('cinLayBgCol').value;
        const scLbl = document.getElementById('cinLayScaleVal');
        if (scLbl) scLbl.textContent = l.scale.toFixed(2) + 'x';
        saveState(); syncToActiveHookDna();
        if (canvaEditing) requestOverlayPaint(); else refreshPreview();
      };
      ['cinLayTxt', 'cinLayScale', 'cinLayRot', 'cinLayCurve', 'cinLayCol', 'cinLayHiCol', 'cinLayStroke', 'cinLayBgCol'].forEach(id => {
        document.getElementById(id).oninput = onLayerChange;
      });
      ['cinLayFont', 'cinLaySurf', 'cinLayAnim', 'cinLayBgStyle', 'cinLayUnd', 'cinLayOmbre'].forEach(id => {
        document.getElementById(id).onchange = onLayerChange;
      });

      document.getElementById('cinLayDupBtn').onclick = () => {
        const l = state.layers[selectedLayerIdx]; if (!l) return;
        undoStack.push(JSON.parse(JSON.stringify(state)));
        const cp = JSON.parse(JSON.stringify(l));
        cp.id = 'l_' + Date.now().toString(36);
        cp.y = Math.min(0.84, (cp.y || 0.5) + 0.08);
        state.layers.splice(selectedLayerIdx + 1, 0, cp);
        selectedLayerIdx++;
        saveState(); syncToActiveHookDna(); syncInspectorInputs();
        if (canvaEditing) requestOverlayPaint(); else refreshPreview();
      };
      document.getElementById('cinLayDelBtn').onclick = () => {
        if (state.layers.length <= 1) return;
        undoStack.push(JSON.parse(JSON.stringify(state)));
        state.layers.splice(selectedLayerIdx, 1);
        selectedLayerIdx = Math.max(0, selectedLayerIdx - 1);
        saveState(); syncToActiveHookDna(); syncInspectorInputs();
        if (canvaEditing) requestOverlayPaint(); else refreshPreview();
      };
      document.getElementById('cinLayUpBtn').onclick = () => {
        if (selectedLayerIdx <= 0) return;
        const tmp = state.layers[selectedLayerIdx]; state.layers[selectedLayerIdx] = state.layers[selectedLayerIdx - 1]; state.layers[selectedLayerIdx - 1] = tmp;
        selectedLayerIdx--; saveState(); syncToActiveHookDna(); syncInspectorInputs();
        if (canvaEditing) requestOverlayPaint(); else refreshPreview();
      };
      document.getElementById('cinLayDnBtn').onclick = () => {
        if (selectedLayerIdx >= state.layers.length - 1) return;
        const tmp = state.layers[selectedLayerIdx]; state.layers[selectedLayerIdx] = state.layers[selectedLayerIdx + 1]; state.layers[selectedLayerIdx + 1] = tmp;
        selectedLayerIdx++; saveState(); syncToActiveHookDna(); syncInspectorInputs();
        if (canvaEditing) requestOverlayPaint(); else refreshPreview();
      };

      const onEndSubChange = () => {
        state.endStyle = document.getElementById('cinPickEnd').value;
        state.subDnaMode = document.getElementById('cinPickSub').value;
        state.endTitle = document.getElementById('cinEndTitleInp').value;
        state.endSub = document.getElementById('cinEndSubInp').value;
        saveState(); refreshPreview();
      };
      ['cinPickEnd', 'cinPickSub'].forEach(id => document.getElementById(id).onchange = onEndSubChange);
      ['cinEndTitleInp', 'cinEndSubInp'].forEach(id => document.getElementById(id).oninput = onEndSubChange);
    }

    const eb = document.getElementById('cinCanvaEditBtn');
    if (eb) {
      eb.textContent = canvaEditing ? '🔒 Khóa Lại' : '✏️ Sửa Hook (Canva)';
      eb.style.background = canvaEditing ? '#059669' : '#db2777';
      eb.style.color = '#fff';
    }
    const cb = document.getElementById('cinCollapseEdBtn');
    if (cb) cb.textContent = inspectorCollapsed ? '🎛️ Sửa Dòng' : '⚡ Thu Gọn';
    const wrap = document.getElementById('cinInspectorWrap');
    if (wrap) wrap.style.display = inspectorCollapsed ? 'none' : 'block';
    const hint = document.getElementById('cinCanvaHint');
    if (hint) hint.style.display = canvaEditing ? 'block' : 'none';

    const ps = document.getElementById('cinPresetSel');
    if (ps && PRESET_TEMPLATES[state.presetKey]) ps.value = state.presetKey;
    const pe = document.getElementById('cinPickEnd'); if (pe) pe.value = state.endStyle || 'clean-cinema-float';
    const psub = document.getElementById('cinPickSub'); if (psub) psub.value = state.subDnaMode || 'dna-clean-outline';
    const et = document.getElementById('cinEndTitleInp'); if (et) et.value = state.endTitle || '';
    const es = document.getElementById('cinEndSubInp'); if (es) es.value = state.endSub || '';
    syncInspectorInputs();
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
    window.KEO_ASSISTANT?.notify?.('🎨 Đã thiết kế xong Hook DNA V2!', 'Bấm ✏️ Sửa Hook (Canva) nếu muốn kéo/phóng to bằng tay nha!', { durationMs: 3600 });
  }

  function boot() {
    ensureGoogleFonts();
    installCanvasHooks();
    injectStep5And6Ui();
    renderPreviewPanel();
    syncToActiveHookDna();
    setInterval(() => {
      installCanvasHooks();
      fixStickyNavOverlap();
      if (!document.getElementById('cinStep5Box') || !document.getElementById('cinS6Badge')) injectStep5And6Ui();
      if (!document.getElementById('cinPreviewPanel')) renderPreviewPanel();
      checkAutoTriggerAfterDirector();
    }, 2500);

    if (window.KEO_ASSISTANT?.registerTool) {
      window.KEO_ASSISTANT.registerTool(
        { name: 'cinema_change_text_style', description: 'Đổi mẫu Hook DNA V2, font, chất liệu và hiệu ứng chữ (giữ nguyên câu chữ).', parameters: { type: 'OBJECT', properties: {} } },
        async () => { await aiRedesignStyleOnly(false); return { ok: true, preset: state.presetKey }; }
      );
      window.KEO_ASSISTANT.registerTool(
        { name: 'cinema_rewrite_hook_3_options', description: 'Soi ảnh thật và viết lại danh sách 3 phương án Hook đa dòng tự nhiên như người thật.', parameters: { type: 'OBJECT', properties: {} } },
        async () => { const opts = await aiGenerate3HookOptions(false); return { ok: !!opts, options: opts }; }
      );
    }
  }

  window.CINEMA_TEXT_STUDIO = {
    getState: () => state,
    applyPreset,
    redesignStyle: () => aiRedesignStyleOnly(false),
    rewrite3Options: () => aiGenerate3HookOptions(false),
    applyOption: applyTextOption,
    enterCanvaEdit: enterCanvaEditMode,
    lockCanvaEdit: lockCanvaEditMode
  };

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else boot();
})();