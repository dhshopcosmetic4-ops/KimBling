// FILE RIÊNG XỬ LÝ PHỔ SÓNG NHẠC (AUDIO SPECTRUM) & HIỆU ỨNG REMIX NHẢY THEO TẦN SỐ BASS - MID - TREBLE
window.AUDIO_VIZ = {
  data: null, // { hopSec: 0.02, numBands: 32, frames: Array<Float32Array>, bassCurve: Float32Array }

  // Phân tích 32 dải tần số (từ Bass trầm -> Giọng hát -> Treble) bằng FFT 1024 điểm
  analyze: function (audioBuffer) {
    if (!audioBuffer) return;
    const N = 1024;
    const sr = audioBuffer.sampleRate;
    const len = audioBuffer.length;
    const hop = Math.floor(sr * 0.02); // 50 khung/giây
    const numFrames = Math.max(1, Math.floor((len - N) / hop));
    const numBands = 32;

    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;

    const hann = new Float32Array(N);
    for (let i = 0; i < N; i++) hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));

    const rev = new Uint16Array(N);
    for (let i = 0; i < N; i++) {
      let x = i, r = 0;
      for (let b = 0; b < 10; b++) { r = (r << 1) | (x & 1); x >>= 1; }
      rev[i] = r;
    }

    const re = new Float32Array(N), im = new Float32Array(N);
    const rawBands = Array.from({ length: numFrames }, () => new Float32Array(numBands));
    const allValues = [];

    for (let f = 0; f < numFrames; f++) {
      const offset = f * hop;
      for (let i = 0; i < N; i++) {
        const s = ch1 ? 0.5 * (ch0[offset + i] + ch1[offset + i]) : ch0[offset + i];
        re[rev[i]] = s * hann[i];
        im[rev[i]] = 0;
      }

      for (let size = 2; size <= N; size <<= 1) {
        const half = size >> 1;
        const step = (-2 * Math.PI) / size;
        const wReStep = Math.cos(step), wImStep = Math.sin(step);
        for (let i = 0; i < N; i += size) {
          let wRe = 1, wIm = 0;
          for (let j = 0; j < half; j++) {
            const k = i + j, l = k + half;
            const tRe = wRe * re[l] - wIm * im[l];
            const tIm = wRe * im[l] + wIm * re[l];
            re[l] = re[k] - tRe; im[l] = im[k] - tIm;
            re[k] += tRe; im[k] += tIm;
            const nxtRe = wRe * wReStep - wIm * wImStep;
            wIm = wRe * wImStep + wIm * wReStep; wRe = nxtRe;
          }
        }
      }

      for (let b = 0; b < numBands; b++) {
        const bStart = Math.max(1, Math.floor(Math.pow(210, b / numBands)));
        const bEnd = Math.max(bStart + 1, Math.floor(Math.pow(210, (b + 1) / numBands)));
        let sum = 0;
        for (let k = bStart; k < bEnd; k++) sum += Math.hypot(re[k], im[k]) / N;
        const val = Math.pow(sum / (bEnd - bStart), 0.54);
        rawBands[f][b] = val;
        allValues.push(val);
      }
    }

    allValues.sort((a, b) => a - b);
    const p96 = allValues[Math.floor(allValues.length * 0.96)] || 0.05;

    const smoothed = Array.from({ length: numFrames }, () => new Float32Array(numBands));
    const bassCurve = new Float32Array(numFrames);
    const prev = new Float32Array(numBands);
    let prevBass = 0;

    for (let f = 0; f < numFrames; f++) {
      let bSum = 0;
      for (let b = 0; b < numBands; b++) {
        const target = Math.min(1, rawBands[f][b] / (p96 + 1e-6));
        prev[b] = target > prev[b]
          ? prev[b] + (target - prev[b]) * 0.68
          : prev[b] * 0.78 + target * 0.22;
        smoothed[f][b] = Math.max(0.05, Math.min(1, prev[b]));
        if (b < 6) bSum += smoothed[f][b];
      }
      const bTarget = Math.min(1, bSum / 6);
      prevBass = bTarget > prevBass ? prevBass + (bTarget - prevBass) * 0.65 : prevBass * 0.8 + bTarget * 0.2;
      bassCurve[f] = prevBass;
    }

    this.data = { hopSec: 0.02, numBands, frames: smoothed, bassCurve };
  },

  _getBandsAt: function (t, count) {
    const out = new Float32Array(count);
    if (!this.data || !this.data.frames.length) {
      for (let i = 0; i < count; i++) out[i] = 0.22 + 0.16 * Math.sin(t * 6 + i * 0.4);
      return out;
    }
    const pos = Math.max(0, t / this.data.hopSec);
    const i0 = Math.min(this.data.frames.length - 1, Math.floor(pos));
    const i1 = Math.min(this.data.frames.length - 1, i0 + 1);
    const frac = pos - i0;
    const f0 = this.data.frames[i0], f1 = this.data.frames[i1];
    for (let i = 0; i < count; i++) {
      const srcIdx = Math.min(this.data.numBands - 1, Math.floor((i / count) * this.data.numBands));
      out[i] = f0[srcIdx] * (1 - frac) + f1[srcIdx] * frac;
    }
    return out;
  },

  getBassAt: function (t) {
    if (!this.data || !this.data.bassCurve || !this.data.bassCurve.length) {
      return 0.25 + 0.2 * Math.max(0, Math.sin(t * 7));
    }
    const pos = Math.max(0, t / this.data.hopSec);
    const i0 = Math.min(this.data.bassCurve.length - 1, Math.floor(pos));
    const i1 = Math.min(this.data.bassCurve.length - 1, i0 + 1);
    const frac = pos - i0;
    return this.data.bassCurve[i0] * (1 - frac) + this.data.bassCurve[i1] * frac;
  },

  _roundRect: function (ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y); ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad); ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h); ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad); ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y); ctx.closePath();
  },

  _getRemixCenter: function (W, H, posKey) {
    if (posKey === 'top-left') return { cx: W * 0.21, cy: H * 0.16 };
    if (posKey === 'top-center') return { cx: W * 0.50, cy: H * 0.17 };
    if (posKey === 'bottom-center') return { cx: W * 0.50, cy: H * 0.74 };
    if (posKey === 'bottom-left') return { cx: W * 0.21, cy: H * 0.72 };
    return { cx: W * 0.50, cy: H * 0.54 };
  },

  drawFallingNeonSparks: function (ctx, t, W, H, bass) {
    const sc = W / 720;
    const SPARK_COLORS = ['#38BDF8', '#FB7185', '#FDE047', '#FB923C', '#22D3EE'];
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const seedX = ((i * 197 + 43) % 100) / 100, seedY = ((i * 313 + 79) % 100) / 100;
      const speed = (0.16 + ((i * 37) % 10) * 0.022) * H, tailLen = (34 + ((i * 23) % 30)) * sc;
      const x = (0.05 + seedX * 0.90) * W, y = ((seedY * (H + 200 * sc) + t * speed) % (H + 200 * sc)) - 60 * sc;
      const col = SPARK_COLORS[i % SPARK_COLORS.length];
      const grad = ctx.createLinearGradient(x, y - tailLen, x, y);
      grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(0.8, col); grad.addColorStop(1, '#FFFFFF');
      ctx.globalAlpha = 0.34 + 0.28 * bass; ctx.strokeStyle = grad; ctx.lineWidth = 1.8 * sc;
      ctx.beginPath(); ctx.moveTo(x, y - tailLen); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x, y, (2.2 + bass * 1.4) * sc, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },

  // Vòng Tròn Remix gọn nhẹ + 5 vị trí tùy chọn (đã tách khỏi catamthanh.html)
  drawRemixCircle: function (ctx, t, W, H, opts) {
    const cfg = opts || {};
    const withSparks = !!cfg.withSparks;
    const baseSc = W / 720;
    const scalePct = Math.max(0.4, Math.min(1.15, (parseFloat(cfg.scalePct ?? 58) / 100)));
    const sc = baseSc * scalePct;
    const { cx, cy } = this._getRemixCenter(W, H, cfg.posKey || 'top-left');

    const bins = this._getBandsAt(t, 32);
    const breath = typeof cfg.breath === 'number' ? cfg.breath : this.getBassAt(t);
    let bass = 0;
    for (let i = 0; i < 6; i++) bass += bins[i];
    bass = Math.min(1.0, (bass / 6) * 0.75 + breath * 0.55);

    if (withSparks) this.drawFallingNeonSparks(ctx, t, W, H, bass);

    const baseR = (92 + bass * 8) * sc;
    ctx.save();

    const totalPts = 64, pts = [];
    for (let i = 0; i < totalPts; i++) {
      const angle = -Math.PI / 2 + (i / totalPts) * Math.PI * 2;
      const mirrorIdx = i <= 32 ? i : (64 - i);
      const bVal = bins[Math.min(31, mirrorIdx)];
      const lobeBoost = (mirrorIdx >= 2 && mirrorIdx <= 10) ? (bass * 0.6 + bVal * 0.8) : bVal;
      const r = baseR + 4 * sc + Math.pow(Math.max(0, lobeBoost), 1.25) * (95 * sc) + bass * 10 * sc;
      pts.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
    }

    const auraGrad = ctx.createLinearGradient(cx, cy - baseR - 105 * sc, cx, cy + baseR + 95 * sc);
    auraGrad.addColorStop(0, '#FB923C'); auraGrad.addColorStop(0.32, '#FACC15');
    auraGrad.addColorStop(0.58, '#22D3EE'); auraGrad.addColorStop(0.82, '#EC4899'); auraGrad.addColorStop(1, '#3B82F6');

    ctx.save();
    ctx.shadowColor = bass > 0.55 ? '#F97316' : '#22D3EE'; ctx.shadowBlur = (16 + bass * 12) * sc;
    ctx.globalAlpha = 0.42 + bass * 0.30; ctx.fillStyle = auraGrad;
    ctx.beginPath();
    for (let i = 0; i < totalPts; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % totalPts], mx = (p0.x + p1.x) / 2, my = (p0.y + p1.y) / 2;
      if (i === 0) ctx.moveTo(mx, my); else ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
    }
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.90; ctx.lineWidth = (3 + bass * 1.5) * sc; ctx.strokeStyle = auraGrad; ctx.stroke();
    ctx.restore();

    const barCount = 60;
    for (let i = 0; i < barCount; i++) {
      const angle = -Math.PI / 2 + (i / barCount) * Math.PI * 2;
      const sym = i <= barCount / 2 ? i : barCount - i;
      const bIdx = Math.min(31, Math.floor((sym / (barCount / 2)) * 31));
      const r0 = baseR + 3 * sc, r1 = r0 + (8 + Math.pow(bins[bIdx], 1.15) * 72 + bass * 9) * sc;
      const hue = (180 + (sym / (barCount / 2)) * 190 + t * 25) % 360;
      ctx.strokeStyle = `hsla(${hue}, 95%, 64%, 0.90)`; ctx.lineWidth = Math.max(1.5, 2.8 * sc); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
      ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1); ctx.stroke();
    }

    const discGrad = ctx.createRadialGradient(cx, cy - 16 * sc, 6 * sc, cx, cy, baseR);
    discGrad.addColorStop(0, '#1e1b4b'); discGrad.addColorStop(0.65, '#090d1a'); discGrad.addColorStop(1, '#020617');
    ctx.fillStyle = discGrad; ctx.beginPath(); ctx.arc(cx, cy, baseR, 0, Math.PI * 2); ctx.fill();

    const ringGrad = ctx.createLinearGradient(cx - baseR, cy - baseR, cx + baseR, cy + baseR);
    ringGrad.addColorStop(0, '#22D3EE'); ringGrad.addColorStop(0.5, '#F472B6'); ringGrad.addColorStop(1, '#FACC15');
    ctx.lineWidth = Math.max(2, 4.5 * sc); ctx.strokeStyle = ringGrad;
    ctx.beginPath(); ctx.arc(cx, cy, baseR - 2 * sc, 0, Math.PI * 2); ctx.stroke();

    const miniBars = 7, mbW = 4 * sc, mbGap = 3.5 * sc, mbTotal = miniBars * mbW + (miniBars - 1) * mbGap;
    for (let m = 0; m < miniBars; m++) {
      const mv = bins[Math.min(31, m * 4)], mh = (5 + mv * 18 + bass * 7) * sc;
      const mx = cx - mbTotal / 2 + m * (mbW + mbGap), my = cy - 40 * sc - mh / 2;
      ctx.fillStyle = m % 2 === 0 ? '#38BDF8' : '#FB7185';
      this._roundRect(ctx, mx, my, mbW, mh, 2 * sc); ctx.fill();
    }

    const rawCenter = String(cfg.centerText || 'Nhạc TikTok | Remix Pro').trim();
    const parts = rawCenter.split('|').map(s => s.trim()).filter(Boolean);
    const l1 = parts[0] || 'Nhạc TikTok', l2 = parts[1] || '';

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const maxTxtW = baseR * 1.66;
    let sz1 = Math.round((l2 ? 22 : 26) * sc);
    ctx.font = `900 ${sz1}px "Be Vietnam Pro", sans-serif`;
    while (ctx.measureText(l1).width > maxTxtW && sz1 > 9 * baseSc) { sz1 -= 1; ctx.font = `900 ${sz1}px "Be Vietnam Pro", sans-serif`; }
    ctx.lineJoin = 'round'; ctx.lineWidth = 3.5 * sc; ctx.strokeStyle = '#000000';
    const y1 = l2 ? (cy + 2 * sc) : (cy + 12 * sc);
    ctx.strokeText(l1, cx, y1); ctx.fillStyle = '#FFFFFF'; ctx.fillText(l1, cx, y1);

    if (l2) {
      let sz2 = Math.round(23 * sc);
      ctx.font = `900 ${sz2}px "Be Vietnam Pro", sans-serif`;
      while (ctx.measureText(l2).width > maxTxtW && sz2 > 9 * baseSc) { sz2 -= 1; ctx.font = `900 ${sz2}px "Be Vietnam Pro", sans-serif`; }
      const y2 = cy + 28 * sc;
      ctx.strokeText(l2, cx, y2); ctx.fillStyle = '#22D3EE'; ctx.fillText(l2, cx, y2);
    }
    ctx.restore();
  },

  // Hiệu ứng chớp ánh sáng mềm theo beat nhạc (Flash Beat Pulse)
  drawBeatFlashOverlay: function (ctx, t, W, H, intensity) {
    const bass = this.getBassAt(t);
    if (bass < 0.62) return;
    const strength = Math.min(0.22, ((bass - 0.62) / 0.38) * (intensity || 0.16));
    ctx.save();
    const grad = ctx.createRadialGradient(W / 2, H / 2, W * 0.15, W / 2, H / 2, H * 0.72);
    grad.addColorStop(0, `rgba(255, 255, 255, ${(strength * 0.55).toFixed(3)})`);
    grad.addColorStop(1, `rgba(253, 224, 71, ${strength.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  },

  // Vẽ Sóng Nhạc tinh tế không che chủ thể
  draw: function (ctx, t, W, H, style, colorHex, opts) {
    if (!style || style === 'none') return;
    if (style === 'tiktok-remix-ring' || style === 'tiktok-remix-clean') {
      this.drawRemixCircle(ctx, t, W, H, {
        ...(opts || {}),
        withSparks: style === 'tiktok-remix-ring'
      });
      return;
    }
    if (!this.data) return;
    const sc = W / 720;
    const color = colorHex || '#FFFFFF';

    ctx.save();

    if (style === 'mini-top-left') {
      const bars = this._getBandsAt(t, 14);
      const boxX = 36 * sc, boxY = 44 * sc, boxW = 216 * sc, boxH = 44 * sc;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
      this._roundRect(ctx, boxX, boxY, boxW, boxH, 22 * sc);
      ctx.fill();
      ctx.lineWidth = 1.5 * sc;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.stroke();

      const bassPulse = bars[0];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(boxX + 22 * sc, boxY + boxH / 2, (4.5 + bassPulse * 3) * sc, 0, Math.PI * 2);
      ctx.fill();

      const startX = boxX + 40 * sc, bw = 5 * sc, gap = 6.5 * sc, maxH = 24 * sc;
      for (let i = 0; i < bars.length; i++) {
        const bh = Math.max(4 * sc, bars[i] * maxH);
        const bx = startX + i * (bw + gap);
        const by = boxY + (boxH - bh) / 2;
        this._roundRect(ctx, bx, by, bw, bh, 2.5 * sc);
        ctx.fill();
      }
    } else if (style === 'top-slim') {
      const bars = this._getBandsAt(t, 24);
      const bw = 7 * sc, gap = 8 * sc;
      const totalW = bars.length * bw + (bars.length - 1) * gap;
      const startX = (W - totalW) / 2, baseY = 78 * sc, maxH = 38 * sc;

      ctx.globalAlpha = 0.85;
      ctx.shadowColor = color; ctx.shadowBlur = 8 * sc;
      ctx.fillStyle = color;
      for (let i = 0; i < bars.length; i++) {
        const bh = Math.max(4 * sc, bars[i] * maxH);
        this._roundRect(ctx, startX + i * (bw + gap), baseY - bh, bw, bh, 3.5 * sc);
        ctx.fill();
      }
    } else if (style === 'bottom-mirror') {
      const bars = this._getBandsAt(t, 26);
      const bw = 6 * sc, gap = 8 * sc;
      const totalW = bars.length * bw + (bars.length - 1) * gap;
      const startX = (W - totalW) / 2, centerY = H * 0.89, maxH = 36 * sc;

      ctx.globalAlpha = 0.72;
      ctx.shadowColor = color; ctx.shadowBlur = 10 * sc;
      ctx.fillStyle = color;
      for (let i = 0; i < bars.length; i++) {
        const bh = Math.max(4 * sc, bars[i] * maxH);
        this._roundRect(ctx, startX + i * (bw + gap), centerY - bh / 2, bw, bh, 3 * sc);
        ctx.fill();
      }
    } else if (style === 'left-edge') {
      const bars = this._getBandsAt(t, 18);
      const bh = 6 * sc, gap = 7 * sc;
      const totalH = bars.length * bh + (bars.length - 1) * gap;
      const startY = H * 0.72 - totalH / 2, baseX = 20 * sc, maxW = 34 * sc;

      ctx.globalAlpha = 0.78;
      ctx.shadowColor = color; ctx.shadowBlur = 8 * sc;
      ctx.fillStyle = color;
      for (let i = 0; i < bars.length; i++) {
        const bw = Math.max(4 * sc, bars[i] * maxW);
        this._roundRect(ctx, baseX, startY + i * (bh + gap), bw, bh, 3 * sc);
        ctx.fill();
      }
    }

    ctx.restore();
  }
};
