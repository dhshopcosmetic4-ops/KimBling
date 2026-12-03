// ============================================================================
// FX STUDIO ENGINE — CANDY BLACKPINK PASTEL & MACARON
// Tối ưu 100% Canvas 2D siêu nhẹ cho iPhone Safari, không tràn RAM.
// ============================================================================
window.FX_STUDIO = {
  _cupCanvas: null,
  _f2Canvas: null,

  // BẢNG MÀU CANDY BLACKPINK PASTEL (70% PASTEL DỊU + 30% BLACKPINK CHIC)
  CANDY_PALETTE: {
    pink: '#F4A7BB',       // Hồng dâu pastel
    pinkSoft: '#FCDCE5',   // Hồng phấn nhạt
    pinkDeep: '#FF5CA8',   // Hồng BlackPink nhấn
    pinkNeon: '#FF85B3',   // Hồng K-Pop
    butter: '#F5EE9E',     // Vàng bơ kem
    lavender: '#C4B5FD',   // Tím Lavender
    sky: '#73B9F0',        // Xanh trời baby
    mint: '#C2E5E2',       // Xanh bạc hà Mint
    cream: '#FFFDF7',      // Trắng kem sữa (Viền sticker)
    ink: '#160D1E'         // Đen Berry BlackPink (Chữ & viền đọc siêu nét)
  },

  // 1. TỪ ĐIỂN KỸ XẢO
  FX_CATALOG: [
    {
      type: 'cute-sticker-tag',
      name: 'Nhãn Sticker Giấy Xé Candy (Rất dễ thương)',
      whenToUse: 'Cảnh khoe sản phẩm đẹp, thành phẩm, giá/ưu đãi hoặc điểm nhấn. Đặt gọn ở góc tránh che chủ thể.',
      params: {
        text: 'Chữ ngắn 2-4 chữ ĐÚNG VỚI SẢN PHẨM/NỘI DUNG đang thấy trong ảnh video (CẤM bịa món khác)',
        subText: 'Chữ phụ nhỏ (tùy chọn, VD: 29K, CHUẨN GU)',
        pos: '"bottom-left" | "bottom-right" | "top-left" | "top-right"',
        bgColor: '"#F4A7BB" | "#F5EE9E" | "#C4B5FD" | "#C2E5E2" | "#73B9F0"',
        tapeColor: '"#F5EE9E" | "#C4B5FD" | "#C2E5E2" | "none"',
        rotateDeg: '-4..4'
      }
    },
    {
      type: 'orbit-3d-text',
      name: 'Chữ Kẹo To Xoay 3D Giữa Thân Chủ Thể',
      whenToUse: 'Cảnh quay ly nước/sản phẩm đặt trên bàn hoặc cầm giữ ổn định ở giữa khung hình. Vòng chữ to xoay ôm đúng giữa thân vật thể, nửa sau tự chui ra sau!',
      params: {
        text: 'BẮT BUỘC điền TÊN SẢN PHẨM THẬT đang thấy trong ảnh video này (tự nhận diện từ video, KHÔNG dùng tên mẫu cố định)',
        cx: '0.50', cy: '0.63', topW: '0.34', botW: '0.25', h: '0.40',
        maskRotate: '0', tiltDeg: '10', speed: '1.35',
        color: '"#FFFDF7" | "#F4A7BB" | "#F5EE9E"',
        strokeColor: '"#160D1E"',
        scale: '1.25'
      }
    },
    {
      type: 'polaroid-pastel',
      name: 'Khung Nhật Ký Polaroid Pastel + Washi Tape',
      whenToUse: 'Cảnh thành phẩm cuối video hoặc khoảnh khắc chụp hình chốt đơn.',
      params: {
        caption: 'Lời nhắn dễ thương khớp nội dung video (VD: Ghé thử ngay nhé ♡)',
        tapeColor1: '"#F4A7BB" | "#C4B5FD"',
        tapeColor2: '"#F5EE9E" | "#C2E5E2"',
        borderColor: '"#FFFDF7"'
      }
    },
    {
      type: 'split-top-bottom',
      name: 'Chia 2 Khung Bo Tròn Trên / Dưới (Viền Pastel)',
      whenToUse: 'Khi thực sự có 2 cảnh đối chiếu đẹp (VD: Lúc làm & Thành phẩm, hoặc 2 sản phẩm khác nhau).',
      params: {
        imageIdx2: 'Số thứ tự ảnh cho khung dưới trong kho gallery',
        label1: 'Nhãn nhỏ khung trên',
        label2: 'Nhãn nhỏ khung dưới',
        frameBg: '"#FCDCE5" | "#C2E5E2" | "#F5EE9E"'
      }
    },
    {
      type: 'split-left-right',
      name: 'Chia 2 Khung Bo Tròn Trái / Phải (Viền Pastel)',
      whenToUse: 'So sánh 2 sản phẩm hoặc Trước / Sau theo chiều ngang.',
      params: {
        imageIdx2: 'Số thứ tự ảnh cho khung phải trong kho gallery',
        label1: 'Nhãn trái',
        label2: 'Nhãn phải',
        frameBg: '"#FCDCE5" | "#C2E5E2"'
      }
    },
    {
      type: 'pip-corner',
      name: 'Khung Bong Bóng Lồng Góc (PiP Candy)',
      whenToUse: 'Nền quay không gian/người làm + 1 khung bo tròn góc quay cận sản phẩm.',
      params: {
        imageIdx2: 'Số thứ tự ảnh cho khung nhỏ PiP',
        corner: '"top-right" | "bottom-right" | "top-left" | "bottom-left"',
        label2: 'Nhãn nhỏ dễ thương (tùy chọn)',
        borderColor: '"#F4A7BB" | "#C4B5FD" | "#73B9F0"'
      }
    },
    {
      type: 'step-bar',
      name: 'Thanh Tiến Trình Kẹo Ngọt (1/4 -> 4/4)',
      whenToUse: 'CHỈ dùng khi làm video hướng dẫn nhiều bước hoặc review nhiều món/sản phẩm rõ rệt.',
      params: {
        stepIdx: '1..totalSteps',
        totalSteps: '3..5',
        stepLabel: 'Tên ngắn gọn của bước',
        barColor: '"#F4A7BB" | "#C4B5FD" | "#73B9F0"'
      }
    },
    {
      type: 'ingredient-hand',
      name: 'Thanh Nguyên Liệu + Bàn Tay Chỉ (Chế độ Hướng Dẫn)',
      whenToUse: 'CHỈ dùng khi User chọn gu Hướng dẫn từng bước ("step-by-step") hoặc yêu cầu rõ.',
      params: {
        steps: 'Mảng object [{ "icon": "...", "label": "..." }, ...]',
        activeStep: '0..N-1',
        prevStep: '0..N-1'
      }
    }
  ],

  getAiCatalogPrompt: function (styleMode = 'candy-lively') {
    const P = this.CANDY_PALETTE;
    let rule = 'Chọn tinh tế 2–4 cảnh phù hợp gắn FX ("cute-sticker-tag", "orbit-3d-text" với cy=0.63 giữa thân ly/vật thể, "polaroid-pastel", hoặc "split-*"). CẤM lạm dụng "ingredient-hand" khi không phải video hướng dẫn!';
    if (styleMode === 'step-by-step' || styleMode === 'step-guide') {
      rule = 'Gu Hướng dẫn từng bước: Có thể dùng "ingredient-hand" hoặc "step-bar" + "split-*" / "pip-corner" cho chuỗi cảnh quy trình.';
    } else if (styleMode === 'candy-minimal') {
      rule = 'Gu Tối giản: Giữ 90% cảnh tự nhiên sắc nét ("fx": null), tối đa 1 cảnh đắt giá dùng "polaroid-pastel" hoặc "orbit-3d-text" (cy=0.63).';
    }
    const listTxt = this.FX_CATALOG.map(fx => `- "${fx.type}" (${fx.name}): ${fx.whenToUse} | Tham số fx: ${JSON.stringify(fx.params)}`).join('\n');
    return `BẢNG MÀU CANDY BLACKPINK PASTEL (70% Pastel + 30% Chic): Hồng dâu ${P.pink}, Hồng sữa ${P.pinkSoft}, Vàng bơ ${P.butter}, Lavender ${P.lavender}, Xanh trời ${P.sky}, Mint ${P.mint}, Kem ${P.cream}, Đen Berry ${P.ink}, Hồng BP ${P.pinkDeep}.
${rule}
⚠️ BẮT BUỘC: Với "orbit-3d-text", "cute-sticker-tag", "polaroid-pastel", hãy nhìn ảnh video thô của đúng cảnh đó để điền TÊN SẢN PHẨM / NỘI DUNG THẬT đang xuất hiện trong video (nếu chủ đề để trống, tự nhận diện từ hình ảnh video).
DANH SÁCH KỸ XẢO:\n${listTxt}`;
  },

  _ensureCanvas: function (prop, W, H) {
    if (!this[prop]) this[prop] = document.createElement('canvas');
    if (this[prop].width !== W || this[prop].height !== H) {
      this[prop].width = W;
      this[prop].height = H;
    }
    return this[prop];
  },

  _roundRect: function (ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  },

  _pickCandyColor: function (c, fallback) {
    const P = this.CANDY_PALETTE;
    const allowed = [P.pink, P.pinkSoft, P.pinkDeep, P.pinkNeon, P.butter, P.lavender, P.sky, P.mint, P.cream, P.ink, '#A89BE8'];
    if (!c || c === 'none') return fallback || P.pink;
    const up = String(c).toUpperCase();
    return allowed.find(x => x.toUpperCase() === up) || fallback || P.pink;
  },

  _drawSparkle: function (ctx, x, y, r, color, alpha = 1) {
    if (r <= 1 || alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.fillStyle = color || this.CANDY_PALETTE.cream;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      const b = a + Math.PI / 4;
      ctx.lineTo(Math.cos(b) * r * 0.28, Math.sin(b) * r * 0.28);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  _drawWashiTape: function (ctx, x, y, w, h, rotRad, color, sc) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotRad);
    ctx.globalAlpha *= 0.90;
    ctx.fillStyle = color || this.CANDY_PALETTE.butter;
    ctx.shadowColor = 'rgba(22, 13, 30, 0.20)';
    ctx.shadowBlur = 5 * sc;
    ctx.shadowOffsetY = 2 * sc;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4 * sc, -h / 2);
    ctx.lineTo(w / 2 - 4 * sc, -h / 2);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w / 2 - 4 * sc, h / 2);
    ctx.lineTo(-w / 2 + 4 * sc, h / 2);
    ctx.lineTo(-w / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  _drawCandyStickerPill: function (ctx, text, cx, cy, sc, bgColor, rotRad = 0, subText = '') {
    const t = String(text || '').trim();
    if (!t) return;
    const P = this.CANDY_PALETTE;
    const fill = this._pickCandyColor(bgColor, P.pink);
    const textCol = fill === P.ink ? P.pinkNeon : P.ink;

    ctx.save();
    ctx.translate(cx, cy);
    if (rotRad) ctx.rotate(rotRad);

    ctx.font = `800 ${Math.round(28 * sc)}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
    const padX = 24 * sc, padY = 12 * sc;
    const tw = ctx.measureText(t).width;
    const bw = Math.max(110 * sc, tw + padX * 2);
    const bh = 46 * sc + padY;

    ctx.shadowColor = 'rgba(22, 13, 30, 0.30)';
    ctx.shadowBlur = 12 * sc;
    ctx.shadowOffsetY = 5 * sc;
    ctx.fillStyle = P.cream;
    this._roundRect(ctx, -bw / 2 - 5 * sc, -bh / 2 - 5 * sc, bw + 10 * sc, bh + 10 * sc, (bh + 10 * sc) / 2);
    ctx.fill();

    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = fill;
    this._roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
    ctx.fill();

    ctx.strokeStyle = (fill === P.cream || fill === P.butter || fill === P.pinkSoft) ? P.pinkDeep : 'rgba(255, 253, 247, 0.78)';
    ctx.lineWidth = 2 * sc;
    ctx.setLineDash([5 * sc, 4 * sc]);
    this._roundRect(ctx, -bw / 2 + 5 * sc, -bh / 2 + 5 * sc, bw - 10 * sc, bh - 10 * sc, (bh - 10 * sc) / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = textCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t, 0, 1 * sc);

    if (subText) {
      const st = String(subText).trim();
      ctx.font = `800 ${Math.round(18 * sc)}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
      const sw = ctx.measureText(st).width + 24 * sc, sh = 28 * sc;
      const sx = bw * 0.28, sy = -bh / 2 - 4 * sc;
      ctx.fillStyle = P.cream;
      this._roundRect(ctx, sx - sw / 2 - 3 * sc, sy - sh / 2 - 3 * sc, sw + 6 * sc, sh + 6 * sc, (sh + 6 * sc) / 2);
      ctx.fill();
      ctx.fillStyle = fill === P.butter ? P.pink : P.butter;
      this._roundRect(ctx, sx - sw / 2, sy - sh / 2, sw, sh, sh / 2);
      ctx.fill();
      ctx.fillStyle = P.ink;
      ctx.fillText(st, sx, sy + 1 * sc);
    }
    ctx.restore();
  },

  _drawCoverInBox: function (ctx, srcCanvas, bx, by, bw, bh, radius = 0) {
    const sw = srcCanvas.width, sh = srcCanvas.height;
    if (!sw || !sh) return;
    const sc = Math.max(bw / sw, bh / sh);
    const dw = sw * sc, dh = sh * sc;
    ctx.save();
    if (radius > 0) this._roundRect(ctx, bx, by, bw, bh, radius);
    else { ctx.beginPath(); ctx.rect(bx, by, bw, bh); }
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(srcCanvas, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
    ctx.restore();
  },

  // 2. BỘ VẼ WORK LAYER (SPLIT-SCREEN CANDY, PIP CANDY, CHỮ XOAY 3D GIỮA THÂN LY)
  renderWorkLayer: function (wCtx, workCanvas, seg, dt, W, H, motionFx, drawFn2) {
    const fx = seg && seg.fx;
    if (!fx || !fx.type || fx.type === 'none') return;
    const sc = W / 720, P = this.CANDY_PALETTE;

    // --- A. CHIA 2 KHUNG BO TRÒN CANDY PASTEL ---
    if ((fx.type === 'split-top-bottom' || fx.type === 'split-left-right') && drawFn2) {
      const cupCache = this._ensureCanvas('_cupCanvas', W, H);
      cupCache.getContext('2d').drawImage(workCanvas, 0, 0, W, H);

      const f2Canvas = this._ensureCanvas('_f2Canvas', W, H);
      const f2Ctx = f2Canvas.getContext('2d', { alpha: false });
      f2Ctx.fillStyle = '#000';
      f2Ctx.fillRect(0, 0, W, H);
      drawFn2(f2Ctx, W, H);

      wCtx.fillStyle = this._pickCandyColor(fx.frameBg, P.pinkSoft);
      wCtx.fillRect(0, 0, W, H);

      const pad = 22 * sc, gap = 18 * sc, rad = 30 * sc;
      const drawFramedSlot = (src, bx, by, bw, bh, tapeCol) => {
        wCtx.save();
        wCtx.shadowColor = 'rgba(22, 13, 30, 0.24)';
        wCtx.shadowBlur = 16 * sc;
        wCtx.shadowOffsetY = 6 * sc;
        wCtx.fillStyle = P.cream;
        this._roundRect(wCtx, bx - 5 * sc, by - 5 * sc, bw + 10 * sc, bh + 10 * sc, rad + 4 * sc);
        wCtx.fill();
        wCtx.restore();
        this._drawCoverInBox(wCtx, src, bx, by, bw, bh, rad);
        this._drawWashiTape(wCtx, bx + bw / 2, by - 2 * sc, 96 * sc, 24 * sc, -0.04, tapeCol, sc);
      };

      if (fx.type === 'split-top-bottom') {
        const bw = W - pad * 2, bh = (H - pad * 2 - gap - 90 * sc) / 2;
        const y1 = pad + 44 * sc, y2 = y1 + bh + gap;
        drawFramedSlot(cupCache, pad, y1, bw, bh, P.butter);
        drawFramedSlot(f2Canvas, pad, y2, bw, bh, P.mint);
        if (fx.label1) this._drawCandyStickerPill(wCtx, fx.label1, W / 2, y1 + bh - 12 * sc, sc * 0.85, P.butter, -0.03);
        if (fx.label2) this._drawCandyStickerPill(wCtx, fx.label2, W / 2, y2 + bh - 12 * sc, sc * 0.85, P.pink, 0.03);
      } else {
        const bw = (W - pad * 2 - gap) / 2, bh = H * 0.64, yTop = (H - bh) / 2;
        drawFramedSlot(cupCache, pad, yTop, bw, bh, P.butter);
        drawFramedSlot(f2Canvas, pad + bw + gap, yTop, bw, bh, P.lavender);
        if (fx.label1) this._drawCandyStickerPill(wCtx, fx.label1, pad + bw / 2, yTop + bh + 22 * sc, sc * 0.82, P.mint, -0.04);
        if (fx.label2) this._drawCandyStickerPill(wCtx, fx.label2, pad + bw + gap + bw / 2, yTop + bh + 22 * sc, sc * 0.82, P.pink, 0.04);
      }
      return;
    }

    // --- B. KHUNG BONG BÓNG LỒNG GÓC (PiP CANDY) ---
    if (fx.type === 'pip-corner' && drawFn2) {
      const f2Canvas = this._ensureCanvas('_f2Canvas', W, H);
      const f2Ctx = f2Canvas.getContext('2d', { alpha: false });
      f2Ctx.fillStyle = '#000';
      f2Ctx.fillRect(0, 0, W, H);
      drawFn2(f2Ctx, W, H);

      const pw = W * 0.34, ph = H * 0.30;
      const corner = fx.corner || 'top-right';
      const px = corner.includes('left') ? 28 * sc : (W - pw - 28 * sc);
      const py = corner.includes('bottom') ? (H - ph - 145 * sc) : 145 * sc;
      const popP = Math.min(1, dt / 0.24);
      const pScale = popP < 1 ? (0.72 + 0.32 * Math.sin(popP * Math.PI * 0.7)) : 1.0;
      const borderCol = this._pickCandyColor(fx.borderColor, P.pink);

      wCtx.save();
      wCtx.translate(px + pw / 2, py + ph / 2);
      wCtx.scale(pScale, pScale);
      wCtx.shadowColor = 'rgba(22, 13, 30, 0.32)';
      wCtx.shadowBlur = 16 * sc;
      wCtx.fillStyle = P.cream;
      this._roundRect(wCtx, -pw / 2 - 8 * sc, -ph / 2 - 8 * sc, pw + 16 * sc, ph + 16 * sc, 28 * sc);
      wCtx.fill();
      wCtx.shadowBlur = 0;
      wCtx.fillStyle = borderCol;
      this._roundRect(wCtx, -pw / 2 - 4 * sc, -ph / 2 - 4 * sc, pw + 8 * sc, ph + 8 * sc, 24 * sc);
      wCtx.fill();

      this._roundRect(wCtx, -pw / 2, -ph / 2, pw, ph, 20 * sc);
      wCtx.clip();
      this._drawCoverInBox(wCtx, f2Canvas, -pw / 2, -ph / 2, pw, ph, 0);
      wCtx.restore();

      const twk = 0.65 + 0.35 * Math.sin(dt * 7);
      this._drawSparkle(wCtx, px + pw - 6 * sc, py + 4 * sc, 13 * sc, P.butter, twk);
      if (fx.label2) this._drawCandyStickerPill(wCtx, fx.label2, px + pw / 2, py + ph + 18 * sc, sc * 0.72, borderCol, -0.03);
      return;
    }

    // --- C. CHỮ KẸO TO XOAY 3D NGAY GIỮA THÂN LY ---
    if (fx.type === 'orbit-3d-text') {
      this._drawOrbit3dText(wCtx, workCanvas, seg, dt, W, H, motionFx || { zoom: 1, tx: 0, ty: 0 });
    }
  },

  _drawOrbit3dText: function (wCtx, workCanvas, seg, dt, W, H, mFx) {
    const fx = seg.fx || {}, sc = W / 720, P = this.CANDY_PALETTE;
    const cupCache = this._ensureCanvas('_cupCanvas', W, H);
    cupCache.getContext('2d').drawImage(workCanvas, 0, 0, W, H);

    const zoom = mFx.zoom || 1, tx = mFx.tx || 0, ty = mFx.ty || 0;
    const mapX = (nx) => W / 2 + (nx * W - W / 2) * zoom + tx;
    const mapY = (ny) => H / 2 + (ny * H - H / 2) * zoom + ty;

    const userScale = Math.max(0.85, Math.min(1.85, Number(fx.scale ?? 1.25)));
    const cx = mapX(Number(fx.cx ?? seg.focusX ?? 0.50));
    const cy = mapY(Number(fx.cy ?? (seg.focusY && seg.focusY > 0.55 ? seg.focusY : 0.63)));
    const topW = Number(fx.topW ?? 0.34) * W * zoom;
    const botW = Number(fx.botW ?? 0.25) * W * zoom;
    const maskH = Number(fx.h ?? 0.40) * H * zoom;
    const maskRotRad = ((Number(fx.maskRotate ?? 0)) * Math.PI) / 180;

    // Không gán cứng tên sản phẩm cố định; chỉ fallback theo tên món thật user đã nhập hoặc nhãn trung tính
    let rawTxt = String(fx.text || '').trim().toUpperCase();
    if (!rawTxt) {
      const truth = (window.STUDIO_API && window.STUDIO_API.getStateSummary && window.STUDIO_API.getStateSummary().dishTruth) || '';
      rawTxt = String(truth || 'BEST CHOICE').trim().toUpperCase();
    }
    if (!rawTxt) return;
    if (rawTxt.length < 12) rawTxt = `${rawTxt} ♡ ${rawTxt} ♡ `;
    else rawTxt = `${rawTxt} ♡ `;
    const chars = Array.from(rawTxt);

    const ringRx = Math.max(topW * 0.88, 152 * sc * userScale * zoom);
    const tiltRad = ((Number(fx.tiltDeg ?? 10)) * Math.PI) / 180;
    const ringRy = ringRx * Math.sin(tiltRad) * 1.38;
    const spinSpeed = Number(fx.speed ?? 1.30);
    const ringCy = cy + maskH * 0.02;
    const fontPx = Math.round(68 * sc * userScale * Math.min(1.25, zoom));
    const txtColor = this._pickCandyColor(fx.color, P.cream);
    const strokeCol = fx.strokeColor || P.ink;

    const items = chars.map((ch, idx) => {
      const baseAngle = (idx / chars.length) * Math.PI * 2;
      let theta = (baseAngle - dt * spinSpeed) % (Math.PI * 2);
      if (theta > Math.PI) theta -= Math.PI * 2;
      if (theta < -Math.PI) theta += Math.PI * 2;
      return { ch, theta, cosT: Math.cos(theta), sinT: Math.sin(theta) };
    }).sort((a, b) => a.cosT - b.cosT);

    const drawChar = (item, isFront) => {
      if (item.ch === ' ') return;
      const absCos = Math.abs(item.cosT);
      if (absCos < 0.07) return;
      const px = cx + ringRx * item.sinT;
      const py = ringCy + ringRy * item.cosT;
      const depthScale = 0.85 + 0.25 * ((item.cosT + 1) / 2);

      wCtx.save();
      wCtx.translate(px, py);
      if (isFront) {
        wCtx.rotate(Math.atan2(-ringRy * item.sinT, ringRx * absCos));
        wCtx.scale(absCos * depthScale, depthScale);
        wCtx.globalAlpha = Math.min(1, 0.84 + absCos * 0.24);
        wCtx.shadowColor = 'rgba(255, 92, 168, 0.48)';
        wCtx.shadowBlur = 12 * sc;
        wCtx.shadowOffsetY = 4 * sc;
      } else {
        wCtx.rotate(Math.atan2(ringRy * item.sinT, ringRx * absCos));
        wCtx.scale(-absCos * depthScale, depthScale);
        wCtx.globalAlpha = 0.72;
      }
      wCtx.font = `900 ${fontPx}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
      wCtx.textAlign = 'center';
      wCtx.textBaseline = 'middle';
      wCtx.lineWidth = 10 * sc;
      wCtx.lineJoin = 'round';
      wCtx.strokeStyle = strokeCol;
      wCtx.strokeText(item.ch, 0, 0);
      wCtx.fillStyle = item.ch === '♡' ? P.pinkNeon : txtColor;
      wCtx.fillText(item.ch, 0, 0);
      wCtx.restore();
    };

    for (const it of items) { if (it.cosT < 0) drawChar(it, false); }

    wCtx.save();
    wCtx.translate(cx, cy);
    if (maskRotRad) wCtx.rotate(maskRotRad);
    const hwTop = topW / 2, hwBot = botW / 2, hh = maskH / 2, rBot = Math.min(26 * sc, hwBot * 0.45);
    wCtx.beginPath();
    wCtx.moveTo(-hwTop, -hh);
    wCtx.quadraticCurveTo(0, -hh - 10 * sc, hwTop, -hh);
    wCtx.lineTo(hwBot, hh - rBot);
    wCtx.quadraticCurveTo(hwBot, hh, hwBot - rBot, hh);
    wCtx.lineTo(-hwBot + rBot, hh);
    wCtx.quadraticCurveTo(-hwBot, hh, -hwBot, hh - rBot);
    wCtx.closePath();
    wCtx.clip();
    if (maskRotRad) wCtx.rotate(-maskRotRad);
    wCtx.translate(-cx, -cy);
    wCtx.drawImage(cupCache, 0, 0, W, H);
    wCtx.restore();

    for (const it of items) { if (it.cosT >= 0) drawChar(it, true); }
  },

  // 3. BỘ VẼ OVERLAY DỄ THƯƠNG TRÊN CÙNG
  renderOverlay: function (ctx, seg, dt, W, H) {
    const fx = seg && seg.fx;
    if (!fx || !fx.type || fx.type === 'none') return;
    const sc = W / 720, P = this.CANDY_PALETTE;

    if (fx.type === 'cute-sticker-tag') {
      const popP = Math.min(1, dt / 0.28);
      const jellyScale = popP < 1 ? (0.62 + 0.48 * Math.sin(popP * Math.PI * 0.68)) : (1.0 + Math.sin(dt * 4.2) * 0.015);
      const pos = fx.pos || fx.corner || 'bottom-left';
      const cx = pos.includes('right') ? W * 0.70 : W * 0.30;
      const cy = pos.includes('top') ? H * 0.22 : H * 0.66;
      const rotRad = ((Number(fx.rotateDeg ?? (pos.includes('right') ? 3 : -3))) * Math.PI) / 180;
      const bgCol = this._pickCandyColor(fx.bgColor || fx.bg, P.pink);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(jellyScale, jellyScale);
      ctx.translate(-cx, -cy);
      this._drawCandyStickerPill(ctx, fx.text || fx.label || 'CHUẨN GU ♡', cx, cy, sc, bgCol, rotRad, fx.subText || '');
      if (fx.tapeColor !== 'none') {
        this._drawWashiTape(ctx, cx - 28 * sc, cy - 32 * sc, 64 * sc, 18 * sc, rotRad - 0.12, this._pickCandyColor(fx.tapeColor, P.butter), sc);
      }
      const spA = 0.65 + 0.35 * Math.sin(dt * 6.5);
      this._drawSparkle(ctx, cx - 95 * sc, cy - 24 * sc, 11 * sc, P.butter, spA);
      this._drawSparkle(ctx, cx + 98 * sc, cy + 20 * sc, 9 * sc, P.cream, 1.3 - spA);
      ctx.restore();
      return;
    }

    if (fx.type === 'polaroid-pastel' || fx.type === 'shutter-freeze') {
      if (dt < 0.18) {
        const a = (1 - dt / 0.18) * 0.52;
        ctx.save();
        ctx.fillStyle = `rgba(255, 253, 247, ${a.toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      const borderCol = this._pickCandyColor(fx.borderColor || fx.frameColor, P.cream);
      const tape1 = this._pickCandyColor(fx.tapeColor1 || fx.tapeColor, P.pink);
      const tape2 = this._pickCandyColor(fx.tapeColor2, P.mint);
      const side = 22 * sc, botH = 128 * sc;

      ctx.save();
      ctx.fillStyle = borderCol;
      ctx.shadowColor = 'rgba(22, 13, 30, 0.25)';
      ctx.shadowBlur = 16 * sc;
      ctx.fillRect(0, 0, W, side + 18 * sc);
      ctx.fillRect(0, 0, side, H);
      ctx.fillRect(W - side, 0, side, H);
      ctx.fillRect(0, H - botH, W, botH);
      ctx.shadowBlur = 0;

      ctx.strokeStyle = P.pink;
      ctx.lineWidth = 4 * sc;
      ctx.strokeRect(side, side + 18 * sc, W - side * 2, H - side - 18 * sc - botH);
      ctx.restore();

      this._drawWashiTape(ctx, 74 * sc, 48 * sc, 108 * sc, 26 * sc, -0.45, tape1, sc);
      this._drawWashiTape(ctx, W - 74 * sc, 48 * sc, 108 * sc, 26 * sc, 0.45, tape2, sc);

      const twk = 0.6 + 0.4 * Math.sin(dt * 6);
      this._drawSparkle(ctx, side + 36 * sc, H - botH - 26 * sc, 12 * sc, P.butter, twk);
      this._drawSparkle(ctx, W - side - 36 * sc, H - botH - 30 * sc, 10 * sc, P.pinkSoft, 1.2 - twk);

      if (fx.caption) {
        ctx.save();
        ctx.font = `700 ${Math.round(36 * sc)}px "Dancing Script", "Baloo 2", cursive`;
        ctx.fillStyle = P.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(fx.caption), W / 2, H - botH * 0.52, W - 80 * sc);
        ctx.restore();
      }
      return;
    }

    if (fx.type === 'step-bar') {
      const cur = Math.max(1, parseInt(fx.stepIdx ?? 1, 10));
      const tot = Math.max(cur, parseInt(fx.totalSteps ?? 4, 10));
      const label = fx.stepLabel ? `Bước ${cur}/${tot} ♡ ${fx.stepLabel}` : `Bước ${cur}/${tot}`;
      const barW = W * 0.64, bx = (W - barW) / 2, by = H * 0.115;
      const fillCol = this._pickCandyColor(fx.barColor, P.pink);

      ctx.save();
      ctx.shadowColor = 'rgba(22, 13, 30, 0.22)';
      ctx.shadowBlur = 10 * sc;
      ctx.fillStyle = 'rgba(255, 253, 247, 0.92)';
      this._roundRect(ctx, bx - 16 * sc, by - 24 * sc, barW + 32 * sc, 58 * sc, 29 * sc);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3 * sc;
      ctx.strokeStyle = fillCol;
      ctx.stroke();

      ctx.font = `800 ${Math.round(22 * sc)}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = P.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, W / 2, by - 4 * sc, barW);

      const py = by + 16 * sc;
      ctx.fillStyle = P.pinkSoft;
      this._roundRect(ctx, bx, py, barW, 9 * sc, 5 * sc);
      ctx.fill();
      const grad = ctx.createLinearGradient(bx, py, bx + barW, py);
      grad.addColorStop(0, P.pink);
      grad.addColorStop(0.5, P.lavender);
      grad.addColorStop(1, P.sky);
      ctx.fillStyle = grad;
      this._roundRect(ctx, bx, py, barW * (cur / tot), 9 * sc, 5 * sc);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (fx.type === 'ingredient-hand' && Array.isArray(fx.steps) && fx.steps.length) {
      const steps = fx.steps.slice(0, 6), count = steps.length;
      const activeIdx = Math.max(0, Math.min(count - 1, parseInt(fx.activeStep ?? 0, 10)));
      const prevIdx = Math.max(0, Math.min(count - 1, parseInt(fx.prevStep ?? activeIdx, 10)));
      const barW = Math.min(W - 44 * sc, count * 108 * sc), stepW = barW / count, startX = (W - barW) / 2, centerY = H * 0.21;
      const bubbleCols = [P.pink, P.butter, P.mint, P.lavender, P.sky, P.pinkSoft];

      ctx.save();
      ctx.fillStyle = 'rgba(255, 253, 247, 0.86)';
      ctx.shadowColor = 'rgba(22, 13, 30, 0.18)';
      ctx.shadowBlur = 12 * sc;
      this._roundRect(ctx, startX - 12 * sc, centerY - 48 * sc, barW + 24 * sc, 104 * sc, 32 * sc);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3 * sc;
      ctx.strokeStyle = P.pink;
      ctx.stroke();
      ctx.restore();

      const popP = Math.min(1, dt / 0.26), activePulse = popP < 1 ? (1.0 + 0.20 * Math.sin(popP * Math.PI)) : 1.12;
      steps.forEach((st, idx) => {
        const iconStr = typeof st === 'string' ? st.split(/\s+/)[0] : (st.icon || '✨');
        const labelStr = typeof st === 'string' ? st.split(/\s+/).slice(1).join(' ') : (st.label || '');
        const ix = startX + stepW * (idx + 0.5), isDone = idx < activeIdx, isCur = idx === activeIdx;
        ctx.save();
        ctx.translate(ix, centerY);
        ctx.scale(isCur ? activePulse : (isDone ? 0.90 : 0.96), isCur ? activePulse : (isDone ? 0.90 : 0.96));

        ctx.fillStyle = isCur ? bubbleCols[idx % bubbleCols.length] : 'rgba(244, 167, 187, 0.18)';
        ctx.beginPath(); ctx.arc(0, -4 * sc, 32 * sc, 0, Math.PI * 2); ctx.fill();
        if (isCur) { ctx.lineWidth = 3 * sc; ctx.strokeStyle = P.ink; ctx.stroke(); }

        ctx.globalAlpha = isDone ? 0.55 : 1.0;
        ctx.font = `${Math.round(42 * sc)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(iconStr, 0, -3 * sc);

        if (labelStr) {
          ctx.font = `800 ${Math.round(16 * sc)}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
          ctx.fillStyle = P.ink;
          ctx.fillText(String(labelStr).slice(0, 10), 0, 36 * sc);
        }
        ctx.restore();
      });

      const slideP = Math.min(1, dt / 0.24), easeOut = 1 - Math.pow(1 - slideP, 3);
      const handX = startX + stepW * (prevIdx + (activeIdx - prevIdx) * easeOut + 0.5) + 10 * sc;
      const tapBounce = dt < 0.34 ? Math.sin(Math.min(1, dt / 0.34) * Math.PI) * 12 * sc : Math.sin(dt * 6) * 3 * sc;
      ctx.save();
      ctx.translate(handX, centerY + 46 * sc - tapBounce);
      ctx.rotate(-0.22);
      ctx.shadowColor = 'rgba(22, 13, 30, 0.35)'; ctx.shadowBlur = 6 * sc;
      ctx.font = `${Math.round(44 * sc)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('👆', 0, 0);
      ctx.restore();
    }
  },

  // 4. BỘ HỌC KỸ XẢO TỪ VIDEO MẪU
  analyzeSampleFx: async function ({ frames, sampleName, callFreeAiSmart, onStatus }) {
    if (!frames || !frames.length) throw new Error('Chưa có khung hình video mẫu.');
    const parts = [];
    const pickFrames = frames.filter((_, i) => i % Math.max(1, Math.floor(frames.length / 10)) === 0).slice(0, 10);
    pickFrames.forEach(fr => {
      parts.push({ text: `[VIDEO MẪU ${fr.t.toFixed(2)}s]` });
      parts.push({ inline_data: { mime_type: 'image/jpeg', data: fr.b64 } });
    });

    parts.push({
      text: `Bạn là Giám đốc Kỹ xảo phong cách Candy BlackPink Pastel dễ thương. Soi kỹ chuỗi khung hình Video Mẫu và bóc tách các kỹ xảo theo Từ điển FX:
${this.getAiCatalogPrompt('candy-lively')}

Trả JSON:
{
  "blueprintName": "Tên ngắn gọn công thức kỹ xảo học được",
  "category": "Kỹ xảo / Candy Cute / Review / So sánh",
  "detectedFxTypes": ["cute-sticker-tag"],
  "layoutStyle": "Mô tả bố cục",
  "speedAndCutGrammar": "Mô tả nhịp cắt & slow/fast",
  "soundDropPattern": "Có chêm pop/wink/kiss/shutter không?",
  "fxTemplates": [ { "type": "cute-sticker-tag", "sampleParams": { "bgColor": "#F4A7BB" } } ],
  "oneLineRule": "Tóm tắt 1 câu công thức kỹ xảo để AI áp dụng tinh tế."
}`
    });

    const { parsed, modelUsed } = await callFreeAiSmart({
      parts,
      temperature: 0.25,
      preferMode: 'director',
      timeoutMs: 45000,
      onTick: (m, ki, kt) => { if (onStatus) onStatus(`🧬 Đang bóc tách kỹ xảo Video Mẫu (${m} • Key ${ki}/${kt})...`); }
    });
    return { parsed, modelUsed };
  }
};