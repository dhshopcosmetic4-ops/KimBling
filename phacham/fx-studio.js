// ============================================================================
// FX STUDIO ENGINE — MODULE KỸ XẢO ĐỘC LẬP (PLUG & PLAY CHO CATAMTHANH.HTML)
// Sau này thêm kỹ xảo mới chỉ cần nâng cấp file này -> AI tự đọc FX_CATALOG để biết & dùng!
// Tối ưu 100% Canvas 2D siêu nhẹ, không tràn RAM trên iPhone Safari.
// ============================================================================
window.FX_STUDIO = {
  _cupCanvas: null,
  _f2Canvas: null,

  // 1. TỪ ĐIỂN KỸ XẢO (AI TỰ ĐỌC ĐỂ HỌC VIDEO MẪU & ÁP VÀO VIDEO THÔ)
  FX_CATALOG: [
    {
      type: 'orbit-3d-text',
      name: 'Chữ Xoay 3D Quanh Ly/Vật Thể',
      whenToUse: 'Cảnh quay ly nước/chai đặt trên bàn hoặc cầm giữ ổn định ở giữa khung hình (giống hiệu ứng Cô Ba Edit). Nửa chữ sau tự chui ra sau thân ly!',
      params: {
        text: 'Tên món in hoa ngắn (VD: TRÀ SEN Ô LONG)',
        cx: '0.50 (tâm X thân ly 0.25..0.75)',
        cy: '0.56 (tâm Y thân ly 0.30..0.75)',
        topW: '0.26 (bề rộng miệng ly 0.14..0.55)',
        botW: '0.18 (bề rộng đáy ly 0.10..0.48)',
        h: '0.38 (chiều cao thân ly 0.20..0.65)',
        maskRotate: '0 (độ nghiêng ly -15..15)',
        tiltDeg: '12 (độ nghiêng vòng chữ 3D: 5..22)',
        speed: '1.3 (tốc độ xoay rad/s)',
        color: '#FFFFFF',
        scale: '1.0'
      }
    },
    {
      type: 'ingredient-hand',
      name: 'Thanh Nguyên Liệu + Bàn Tay Chỉ Từng Bước',
      whenToUse: 'Chuỗi cảnh pha chế từng bước (bỏ trà/bột -> đường/sốt -> đá -> rót sữa/kem), giống video @thayduyedit. Bàn tay 👆 tự trượt sang icon tiếp theo kèm tiếng pop!',
      params: {
        steps: 'Mảng 3-5 bước chung cho cả chuỗi: [{ "icon": "🍵", "label": "Trà" }, { "icon": "🧊", "label": "Đá" }, ...]',
        activeStep: 'Số thứ tự bước hiện tại (0..N-1)',
        prevStep: 'Số thứ tự bước ở cảnh liền trước (0..N-1)'
      }
    },
    {
      type: 'split-top-bottom',
      name: 'Chia 2 Khung Trên / Dưới Chạy Song Song',
      whenToUse: 'So sánh 2 món, hoặc Khung trên quá trình pha chế / Khung dưới thành phẩm chạy cùng lúc.',
      params: {
        imageIdx2: 'Số thứ tự ảnh khung hình cho video thứ 2 trong kho gallery',
        label1: 'Nhãn khung trên (VD: QUÁ TRÌNH)',
        label2: 'Nhãn khung dưới (VD: THÀNH PHẨM)'
      }
    },
    {
      type: 'split-left-right',
      name: 'Chia 2 Khung Trái / Phải Chạy Song Song',
      whenToUse: 'So sánh Trái/Phải (Trước/Sau, Raw/Edit, Món A/Món B).',
      params: {
        imageIdx2: 'Số thứ tự ảnh khung hình cho video thứ 2 trong kho gallery',
        label1: 'Nhãn trái',
        label2: 'Nhãn phải'
      }
    },
    {
      type: 'pip-corner',
      name: 'Khung Lồng Khung Ở Góc (PiP)',
      whenToUse: 'Toàn cảnh quán/người pha chế làm nền + 1 khung nhỏ bo góc quay cận cảnh ly nước chạy cùng lúc.',
      params: {
        imageIdx2: 'Số thứ tự ảnh cho khung nhỏ PiP',
        corner: '"top-right" | "bottom-right" | "top-left" | "bottom-left"',
        label2: 'Nhãn nhỏ (tùy chọn)'
      }
    },
    {
      type: 'step-bar',
      name: 'Thanh Tiến Trình Bước (1/4 -> 4/4)',
      whenToUse: 'Video hướng dẫn hoặc review nhiều món để giữ chân người xem đến bước cuối.',
      params: {
        stepIdx: 'Bước hiện tại (1..totalSteps)',
        totalSteps: 'Tổng số bước (3..6)',
        stepLabel: 'Tên ngắn gọn của bước này'
      }
    },
    {
      type: 'shutter-freeze',
      name: 'Chớp Ảnh Chụp Polaroid Thành Phẩm',
      whenToUse: 'Cảnh khoe ly thành phẩm cuối video (tự kích hoạt tiếng chụp ảnh shutter + chớp flash khung ảnh).',
      params: {
        caption: 'Chữ nhỏ dưới viền ảnh (VD: CHUẨN GU NHÀ LÀM)'
      }
    }
  ],

  getAiCatalogPrompt: function () {
    return this.FX_CATALOG.map(fx => {
      return `- "${fx.type}" (${fx.name}): ${fx.whenToUse} | Tham số fx: ${JSON.stringify(fx.params)}`;
    }).join('\n');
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

  _drawCoverInBox: function (ctx, srcCanvas, bx, by, bw, bh) {
    const sw = srcCanvas.width, sh = srcCanvas.height;
    if (!sw || !sh) return;
    const sc = Math.max(bw / sw, bh / sh);
    const dw = sw * sc, dh = sh * sc;
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx, by, bw, bh);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(srcCanvas, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
    ctx.restore();
  },

  _drawFrameTag: function (ctx, text, x, y, sc, align = 'left') {
    const t = String(text || '').trim();
    if (!t) return;
    ctx.save();
    ctx.font = `900 ${Math.round(22 * sc)}px "Be Vietnam Pro", sans-serif`;
    const padX = 14 * sc, tw = ctx.measureText(t).width + padX * 2, th = 36 * sc;
    const bx = align === 'right' ? x - tw : (align === 'center' ? x - tw / 2 : x);
    ctx.fillStyle = 'rgba(9, 9, 11, 0.78)';
    this._roundRect(ctx, bx, y, tw, th, 10 * sc);
    ctx.fill();
    ctx.lineWidth = 1.5 * sc;
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t, bx + tw / 2, y + th / 2 + 1 * sc);
    ctx.restore();
  },

  // 2. BỘ VẼ WORK LAYER (CHẠY TRÊN WORKCANVAS CÙNG HỆ TỌA ĐỘ VIDEO TRƯỚC CHUYỂN CẢNH)
  renderWorkLayer: function (wCtx, workCanvas, seg, dt, W, H, motionFx, drawFn2) {
    const fx = seg && seg.fx;
    if (!fx || !fx.type || fx.type === 'none') return;
    const sc = W / 720;

    // --- A. CHIA 2 KHUNG TRÊN / DƯỚI HOẶC TRÁI / PHẢI ---
    if ((fx.type === 'split-top-bottom' || fx.type === 'split-left-right') && drawFn2) {
      const cupCache = this._ensureCanvas('_cupCanvas', W, H);
      cupCache.getContext('2d').drawImage(workCanvas, 0, 0, W, H);

      const f2Canvas = this._ensureCanvas('_f2Canvas', W, H);
      const f2Ctx = f2Canvas.getContext('2d', { alpha: false });
      f2Ctx.fillStyle = '#000';
      f2Ctx.fillRect(0, 0, W, H);
      drawFn2(f2Ctx, W, H);

      wCtx.fillStyle = '#000';
      wCtx.fillRect(0, 0, W, H);

      if (fx.type === 'split-top-bottom') {
        this._drawCoverInBox(wCtx, cupCache, 0, 0, W, H / 2);
        this._drawCoverInBox(wCtx, f2Canvas, 0, H / 2, W, H / 2);
        wCtx.fillStyle = '#FFFFFF';
        wCtx.fillRect(0, H / 2 - 3 * sc, W, 6 * sc);
        if (fx.label1) this._drawFrameTag(wCtx, fx.label1, 24 * sc, H * 0.08, sc, 'left');
        if (fx.label2) this._drawFrameTag(wCtx, fx.label2, 24 * sc, H / 2 + 20 * sc, sc, 'left');
      } else {
        this._drawCoverInBox(wCtx, cupCache, 0, 0, W / 2, H);
        this._drawCoverInBox(wCtx, f2Canvas, W / 2, 0, W / 2, H);
        wCtx.fillStyle = '#FFFFFF';
        wCtx.fillRect(W / 2 - 3 * sc, 0, 6 * sc, H);
        if (fx.label1) this._drawFrameTag(wCtx, fx.label1, W * 0.25, H * 0.14, sc, 'center');
        if (fx.label2) this._drawFrameTag(wCtx, fx.label2, W * 0.75, H * 0.14, sc, 'center');
      }
      return;
    }

    // --- B. KHUNG LỒNG KHUNG GÓC (PiP) ---
    if (fx.type === 'pip-corner' && drawFn2) {
      const f2Canvas = this._ensureCanvas('_f2Canvas', W, H);
      const f2Ctx = f2Canvas.getContext('2d', { alpha: false });
      f2Ctx.fillStyle = '#000';
      f2Ctx.fillRect(0, 0, W, H);
      drawFn2(f2Ctx, W, H);

      const pw = W * 0.35, ph = H * 0.31;
      const corner = fx.corner || 'top-right';
      const px = corner.includes('left') ? 28 * sc : (W - pw - 28 * sc);
      const py = corner.includes('bottom') ? (H - ph - 140 * sc) : 145 * sc;
      const popP = Math.min(1, dt / 0.22);
      const pScale = popP < 1 ? (0.72 + 0.32 * Math.sin(popP * Math.PI * 0.7)) : 1.0;

      wCtx.save();
      wCtx.translate(px + pw / 2, py + ph / 2);
      wCtx.scale(pScale, pScale);
      wCtx.shadowColor = 'rgba(0,0,0,0.55)';
      wCtx.shadowBlur = 18 * sc;
      wCtx.fillStyle = '#FFFFFF';
      this._roundRect(wCtx, -pw / 2 - 4 * sc, -ph / 2 - 4 * sc, pw + 8 * sc, ph + 8 * sc, 22 * sc);
      wCtx.fill();
      wCtx.shadowBlur = 0;

      this._roundRect(wCtx, -pw / 2, -ph / 2, pw, ph, 18 * sc);
      wCtx.clip();
      this._drawCoverInBox(wCtx, f2Canvas, -pw / 2, -ph / 2, pw, ph);
      wCtx.restore();

      if (fx.label2) this._drawFrameTag(wCtx, fx.label2, px + pw / 2, py + ph + 10 * sc, sc, 'center');
      return;
    }

    // --- C. CHỮ XOAY 3D QUANH LY / VẬT THỂ (4 LỚP CHE KHUẤT SAU THÂN LY) ---
    if (fx.type === 'orbit-3d-text') {
      this._drawOrbit3dText(wCtx, workCanvas, seg, dt, W, H, motionFx || { zoom: 1, tx: 0, ty: 0 });
    }
  },

  _drawOrbit3dText: function (wCtx, workCanvas, seg, dt, W, H, mFx) {
    const fx = seg.fx || {}, sc = W / 720;
    const cupCache = this._ensureCanvas('_cupCanvas', W, H);
    cupCache.getContext('2d').drawImage(workCanvas, 0, 0, W, H);

    // Tọa độ ly đi cùng zoom/pan của camera để không bao giờ bị trượt khỏi ly
    const zoom = mFx.zoom || 1, tx = mFx.tx || 0, ty = mFx.ty || 0;
    const mapX = (nx) => W / 2 + (nx * W - W / 2) * zoom + tx;
    const mapY = (ny) => H / 2 + (ny * H - H / 2) * zoom + ty;

    const cx = mapX(Number(fx.cx ?? seg.focusX ?? 0.50));
    const cy = mapY(Number(fx.cy ?? seg.focusY ?? 0.56));
    const topW = Number(fx.topW ?? 0.27) * W * zoom;
    const botW = Number(fx.botW ?? 0.19) * W * zoom;
    const maskH = Number(fx.h ?? 0.38) * H * zoom;
    const maskRotRad = ((Number(fx.maskRotate ?? 0)) * Math.PI) / 180;

    let rawTxt = String(fx.text || 'MATCHA LATTE').trim().toUpperCase();
    if (!rawTxt) return;
    if (rawTxt.length < 13) rawTxt = `${rawTxt} • ${rawTxt} • `;
    else rawTxt = `${rawTxt} • `;
    const chars = Array.from(rawTxt);

    const ringRx = Math.max(topW * 0.72, 118 * sc * (Number(fx.scale) || 1) * zoom);
    const tiltRad = ((Number(fx.tiltDeg ?? 12)) * Math.PI) / 180;
    const ringRy = ringRx * Math.sin(tiltRad) * 1.45;
    const spinSpeed = Number(fx.speed ?? 1.35);
    const ringCy = cy - maskH * 0.04;
    const fontPx = Math.round(62 * sc * (Number(fx.scale) || 1) * Math.min(1.25, zoom));
    const txtColor = fx.color || '#FFFFFF';

    const items = chars.map((ch, idx) => {
      const baseAngle = (idx / chars.length) * Math.PI * 2;
      let theta = (baseAngle - dt * spinSpeed) % (Math.PI * 2);
      if (theta > Math.PI) theta -= Math.PI * 2;
      if (theta < -Math.PI) theta += Math.PI * 2;
      const cosT = Math.cos(theta), sinT = Math.sin(theta);
      return { ch, theta, cosT, sinT };
    }).sort((a, b) => a.cosT - b.cosT);

    const drawChar = (item, isFront) => {
      if (item.ch === ' ') return;
      const absCos = Math.abs(item.cosT);
      if (absCos < 0.07) return;
      const px = cx + ringRx * item.sinT;
      const py = ringCy + ringRy * item.cosT;
      const depthScale = 0.82 + 0.24 * ((item.cosT + 1) / 2);

      wCtx.save();
      wCtx.translate(px, py);
      if (isFront) {
        const tanAng = Math.atan2(-ringRy * item.sinT, ringRx * absCos);
        wCtx.rotate(tanAng);
        wCtx.scale(absCos * depthScale, depthScale);
        wCtx.globalAlpha = Math.min(1, 0.75 + absCos * 0.35);
        wCtx.shadowColor = 'rgba(0,0,0,0.48)';
        wCtx.shadowBlur = 10 * sc;
        wCtx.shadowOffsetY = 4 * sc;
      } else {
        const tanAng = Math.atan2(ringRy * item.sinT, ringRx * absCos);
        wCtx.rotate(tanAng);
        wCtx.scale(-absCos * depthScale, depthScale);
        wCtx.globalAlpha = 0.72;
      }
      wCtx.font = `900 ${fontPx}px "Oswald", "Be Vietnam Pro", sans-serif`;
      wCtx.textAlign = 'center';
      wCtx.textBaseline = 'middle';
      wCtx.lineWidth = 5 * sc;
      wCtx.lineJoin = 'round';
      wCtx.strokeStyle = 'rgba(0,0,0,0.28)';
      wCtx.strokeText(item.ch, 0, 0);
      wCtx.fillStyle = txtColor;
      wCtx.fillText(item.ch, 0, 0);
      wCtx.restore();
    };

    // Lớp 2: Vẽ nửa vòng chữ PHÍA SAU thân ly
    for (const it of items) { if (it.cosT < 0) drawChar(it, false); }

    // Lớp 3: Cắt mặt nạ hình thang bo góc khớp thân ly vẽ đè lên nửa chữ sau (vẫn giữ đá/nước chuyển động thật!)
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

    // Lớp 4: Vẽ nửa vòng chữ PHÍA TRƯỚC đè lên thân ly
    for (const it of items) { if (it.cosT >= 0) drawChar(it, true); }
  },

  // 3. BỘ VẼ OVERLAY TRÊN CÙNG (THANH NGUYÊN LIỆU + BÀN TAY CHỈ, STEP BAR, CHỚP ẢNH)
  renderOverlay: function (ctx, seg, dt, W, H) {
    const fx = seg && seg.fx;
    if (!fx || !fx.type || fx.type === 'none') return;
    const sc = W / 720;

    // --- D. THANH NGUYÊN LIỆU + BÀN TAY CHỈ TỪNG BƯỚC (VIDEO 4 @thayduyedit) ---
    if (fx.type === 'ingredient-hand' && Array.isArray(fx.steps) && fx.steps.length) {
      const steps = fx.steps.slice(0, 6);
      const count = steps.length;
      const activeIdx = Math.max(0, Math.min(count - 1, parseInt(fx.activeStep ?? 0, 10)));
      const prevIdx = Math.max(0, Math.min(count - 1, parseInt(fx.prevStep ?? activeIdx, 10)));

      const barW = Math.min(W - 44 * sc, count * 108 * sc);
      const stepW = barW / count;
      const startX = (W - barW) / 2;
      const centerY = H * 0.21;

      // Dải nền mờ nhẹ giúp icon nổi trên mọi nền
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      this._roundRect(ctx, startX - 10 * sc, centerY - 48 * sc, barW + 20 * sc, 102 * sc, 24 * sc);
      ctx.fill();
      ctx.restore();

      const popP = Math.min(1, dt / 0.26);
      const activePulse = popP < 1 ? (1.0 + 0.22 * Math.sin(popP * Math.PI)) : 1.12;

      steps.forEach((st, idx) => {
        const ix = startX + stepW * (idx + 0.5);
        const isDone = idx < activeIdx, isCur = idx === activeIdx;
        ctx.save();
        ctx.translate(ix, centerY);
        const scale = isCur ? activePulse : (isDone ? 0.92 : 0.96);
        ctx.scale(scale, scale);

        if (isCur) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
          ctx.beginPath(); ctx.arc(0, -4 * sc, 34 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = 3 * sc; ctx.strokeStyle = '#FDE047'; ctx.stroke();
        }
        ctx.globalAlpha = isDone ? 0.55 : 1.0;
        ctx.font = `${Math.round(46 * sc)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(st.icon || '🧋', 0, -2 * sc);

        if (st.label) {
          ctx.font = `800 ${Math.round(16 * sc)}px "Be Vietnam Pro", sans-serif`;
          ctx.lineWidth = 4 * sc; ctx.strokeStyle = '#000000';
          ctx.strokeText(String(st.label).slice(0, 10), 0, 34 * sc);
          ctx.fillStyle = isCur ? '#FDE047' : '#FFFFFF';
          ctx.fillText(String(st.label).slice(0, 10), 0, 34 * sc);
        }
        ctx.restore();
      });

      // Bàn tay 👆 trượt mượt từ bước trước sang bước hiện tại & nhún nhấn
      const slideP = Math.min(1, dt / 0.24);
      const easeOut = 1 - Math.pow(1 - slideP, 3);
      const handX = startX + stepW * (prevIdx + (activeIdx - prevIdx) * easeOut + 0.5) + 10 * sc;
      const tapBounce = dt < 0.34 ? Math.sin(Math.min(1, dt / 0.34) * Math.PI) * 12 * sc : Math.sin(dt * 6) * 3 * sc;
      const handY = centerY + 46 * sc - tapBounce;

      ctx.save();
      ctx.translate(handX, handY);
      ctx.rotate(-0.22);
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 8 * sc;
      ctx.font = `${Math.round(46 * sc)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('👆', 0, 0);
      ctx.restore();
      return;
    }

    // --- E. THANH TIẾN TRÌNH BƯỚC (STEP BAR) ---
    if (fx.type === 'step-bar') {
      const cur = Math.max(1, parseInt(fx.stepIdx ?? 1, 10));
      const tot = Math.max(cur, parseInt(fx.totalSteps ?? 4, 10));
      const label = fx.stepLabel ? `Bước ${cur}/${tot}: ${fx.stepLabel}` : `Bước ${cur}/${tot}`;
      const barW = W * 0.62, bx = (W - barW) / 2, by = H * 0.115;

      ctx.save();
      ctx.fillStyle = 'rgba(9, 9, 11, 0.72)';
      this._roundRect(ctx, bx - 14 * sc, by - 22 * sc, barW + 28 * sc, 52 * sc, 16 * sc);
      ctx.fill();
      ctx.font = `800 ${Math.round(21 * sc)}px "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = '#FDE047';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, W / 2, by - 4 * sc, barW);

      const progW = barW, py = by + 16 * sc;
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      this._roundRect(ctx, bx, py, progW, 7 * sc, 4 * sc); ctx.fill();
      ctx.fillStyle = '#10B981';
      this._roundRect(ctx, bx, py, progW * (cur / tot), 7 * sc, 4 * sc); ctx.fill();
      ctx.restore();
      return;
    }

    // --- F. CHỚP ẢNH POLAROID (SHUTTER FREEZE) ---
    if (fx.type === 'shutter-freeze') {
      if (dt < 0.22) {
        const a = (1 - dt / 0.22) * 0.72;
        ctx.save();
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 14 * sc;
      ctx.strokeRect(20 * sc, 20 * sc, W - 40 * sc, H - 40 * sc);
      if (fx.caption) this._drawFrameTag(ctx, fx.caption, W / 2, H - 96 * sc, sc, 'center');
      ctx.restore();
    }
  },

  // 4. BỘ HỌC KỸ XẢO TỪ VIDEO MẪU (TRÍCH XUẤT THÀNH FX BLUEPRINT LƯU KHO 600)
  analyzeSampleFx: async function ({ frames, sampleName, callFreeAiSmart, onStatus }) {
    if (!frames || !frames.length) throw new Error('Chưa có khung hình video mẫu.');
    const parts = [];
    const pickFrames = frames.filter((_, i) => i % Math.max(1, Math.floor(frames.length / 10)) === 0).slice(0, 10);
    pickFrames.forEach(fr => {
      parts.push({ text: `[VIDEO MẪU ${fr.t.toFixed(2)}s]` });
      parts.push({ inline_data: { mime_type: 'image/jpeg', data: fr.b64 } });
    });

    parts.push({
      text: `Bạn là Giám đốc Kỹ xảo (VFX & Motion Graphics). Hãy soi kỹ chuỗi khung hình Video Mẫu trên và bóc tách CÁC KỸ XẢO ĐÃ DÙNG theo đúng Từ điển Kỹ xảo của App:
${this.getAiCatalogPrompt()}

Hãy trả về JSON:
{
  "blueprintName": "Tên ngắn gọn công thức kỹ xảo học được (VD: Chữ xoay 3D quanh ly + Drop ASMR)",
  "category": "Kỹ xảo / Pha chế / Review / So sánh",
  "detectedFxTypes": ["orbit-3d-text"],
  "layoutStyle": "Mô tả bố cục (full / split-top-bottom / split-left-right / pip-corner)",
  "speedAndCutGrammar": "Mô tả nhịp cắt & slow/fast (VD: 1.5x chuẩn bị -> 0.75x slow đoạn rót)",
  "soundDropPattern": "Có ngắt/giảm nhạc để nhấn ASMR hay chêm pop/shutter không?",
  "fxTemplates": [ { "type": "orbit-3d-text", "sampleParams": { "tiltDeg": 12, "speed": 1.3, "color": "#FFFFFF" } } ],
  "oneLineRule": "Tóm tắt 1 câu công thức dựng & kỹ xảo để AI tái áp dụng cho video thô mới."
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