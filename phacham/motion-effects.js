// FILE RIÊNG XỬ LÝ CHUYỂN ĐỘNG & CHUYỂN CẢNH CHO TỪNG CẢNH ĐỘC LẬP
window.MOTION_FX = {
  compute: function (mode, seg, t, W, H, breath, hookTotal) {
    const dt = Math.max(0, t - seg.start);
    const dur = Math.max(0.15, seg.dur);
    const prog = Math.min(1, dt / dur);
    const hitPulse = dt < 0.18 ? (1 - dt / 0.18) : 0;

    let zoom = 1.0, tx = 0, ty = 0, rotRad = 0;
    let flashAlpha = 0, introDarkness = 0;
    const easeInOut = prog < 0.5 ? 2 * prog * prog : 1 - Math.pow(-2 * prog + 2, 2) / 2;

    if (mode === 'dolly-in') {
      // Quay tiến sát vào mượt mà (1.02 -> 1.24)
      zoom = 1.02 + easeInOut * 0.22 + breath * 0.02;
    } else if (mode === 'dolly-out') {
      // Quay lùi từ cận ra toàn cảnh mượt mà (1.24 -> 1.02)
      zoom = 1.24 - easeInOut * 0.22 + breath * 0.02;
    } else if (mode === 'gimbal-sway') {
      const dollyWave = (1 - Math.cos(t * 0.55)) * 0.5;
      zoom = 1.08 + dollyWave * 0.16 + (seg.isHook ? breath * 0.015 : breath * 0.035 + hitPulse * 0.015);
      tx = Math.sin(t * 1.1) * (W * 0.024);
      ty = Math.sin(t * 2.2) * (H * 0.012);
      rotRad = Math.sin(t * 0.9) * 1.05 * (Math.PI / 180);
      if (seg.isHook) introDarkness = Math.max(0, (1 - Math.min(1, t / Math.max(0.5, hookTotal))) * 0.18);
      else flashAlpha = breath * 0.04 + hitPulse * 0.03;
    } else if (mode === 'breath-all') {
      if (seg.isHook) {
        introDarkness = Math.max(0, (1 - Math.min(1, t / Math.max(0.5, hookTotal))) * 0.20);
        zoom = 1.0 + breath * 0.018;
      } else {
        zoom = 1.0 + breath * 0.058 + hitPulse * 0.02;
        flashAlpha = breath * 0.05 + hitPulse * 0.04;
      }
    } else if (mode === 'auto-pan' || mode === 'pan-breath') {
      const baseZoom = 1.18, panRangeX = W * 0.065, panRangeY = H * 0.035;
      const pattern = (seg.idx - 1) % 4;
      if (pattern === 0) { tx = (0.5 - easeInOut) * 2 * panRangeX; rotRad = (-0.8 + easeInOut * 1.6) * (Math.PI / 180); }
      else if (pattern === 1) { tx = (easeInOut - 0.5) * 2 * panRangeX; rotRad = (0.8 - easeInOut * 1.6) * (Math.PI / 180); }
      else if (pattern === 2) { ty = (0.5 - easeInOut) * 2 * panRangeY; zoom = baseZoom + prog * 0.06; }
      else { tx = (0.5 - easeInOut) * 1.4 * panRangeX; ty = (easeInOut - 0.5) * 1.2 * panRangeY; zoom = baseZoom + (1 - prog) * 0.05; }
      if (zoom === 1.0) zoom = baseZoom;
      if (mode === 'pan-breath') {
        zoom += (seg.isHook ? breath * 0.015 : breath * 0.045 + hitPulse * 0.02);
        flashAlpha = seg.isHook ? 0 : (breath * 0.04 + hitPulse * 0.03);
      }
    } else if (mode === 'beat-hit') {
      zoom = 1.0 + hitPulse * 0.06; flashAlpha = hitPulse * 0.10;
    } else if (mode === 'ai-stabilize') {
      // Chống rung thông minh: bù chuyển động rung cầm tay + zoom biên an toàn 1.08x + lướt êm
      zoom = 1.08 + easeInOut * 0.07 + breath * 0.012;
      tx = -Math.sin(t * 7.5) * (W * 0.008) + Math.sin(t * 1.3) * (W * 0.018);
      ty = -Math.cos(t * 8.2) * (H * 0.006) + Math.cos(t * 1.1) * (H * 0.010);
      rotRad = -Math.sin(t * 6.4) * 0.35 * (Math.PI / 180);
    } else if (mode === 'smart-reframe') {
      // Căn khung thông minh: zoom & dịch nhẹ vào vùng trung tâm/thao tác để giảm vùng tay/mép che khuất
      zoom = 1.16 + easeInOut * 0.08;
      tx = Math.sin(t * 0.8 + seg.idx) * (W * 0.032);
      ty = -H * 0.025 + Math.cos(t * 0.7) * (H * 0.018);
    } else {
      zoom = 1.0 + prog * 0.03;
    }

    return { zoom, tx, ty, rotRad, flashAlpha, introDarkness };
  },

  drawTransition: function (ctx, transMode, dt, transDur, W, H, prevCanvas, currCanvas) {
    if (!prevCanvas || dt >= transDur || transMode === 'cut') {
      ctx.drawImage(currCanvas, 0, 0, W, H);
      if (transMode === 'flash' && dt < 0.18) {
        ctx.fillStyle = `rgba(255,255,255,${((1 - dt / 0.18) * 0.72).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }
      return;
    }
    const rawP = Math.max(0, Math.min(1, dt / transDur));
    if (transMode === 'fade') {
      ctx.drawImage(currCanvas, 0, 0, W, H);
      ctx.save(); ctx.globalAlpha = 1 - rawP; ctx.drawImage(prevCanvas, 0, 0, W, H); ctx.restore();
    } else if (transMode === 'slide') {
      const p = 1 - Math.pow(1 - rawP, 3);
      ctx.drawImage(prevCanvas, -p * W, 0, W, H);
      ctx.drawImage(currCanvas, (1 - p) * W, 0, W, H);
    } else if (transMode === 'flash') {
      ctx.drawImage(currCanvas, 0, 0, W, H);
      ctx.fillStyle = `rgba(255,255,255,${((1 - rawP) * 0.75).toFixed(2)})`;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.drawImage(currCanvas, 0, 0, W, H);
    }
  }
};
