/* saly-academy-dna2.js V2 — Tích Hợp Thẳng Vào Dropdown Mẫu Hook DNA V2 (Cạnh U50 • Không Tạo Hộp Riêng • Tự Phối Theo Chủ Đề) */
(function () {
  'use strict';

  const KEY = 'catamthanh_saly_dna2_v2';
  let state = loadState();
  let inDraw = false, inSub = false, lastAutoSig = '';

  function loadState() {
    try {
      const r = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (r && typeof r === 'object') return { active: true, callouts: {}, accentCol: '#F59E0B', ...r };
    } catch {}
    return { active: true, callouts: {}, accentCol: '#F59E0B' };
  }
  function saveState() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
  function getApi() { return window.STUDIO_API || null; }
  function getPlan() { try { if (typeof plan !== 'undefined' && Array.isArray(plan)) return plan; } catch {} return null; }

  // Tự động tạo chú thích ■──┐ & Hook 2 tầng theo đúng Tên SP + Kịch bản hiện tại
  async function applySalyByTopic(useAi = true, refresh = true) {
    state.active = true;
    const dishRaw = (document.getElementById('dishGroundTruthInput')?.value || '').trim();
    const dish = (dishRaw || 'MÓN NGON MỚI').toUpperCase();
    const idea = (document.getElementById('bossIdeaInput')?.value || '').trim();
    const p = getPlan() || [];

    // 1. Cập nhật sẵn Hook 2 tầng vào Canva Hook DNA V2 ngay lập tức
    if (window.CINEMA_TEXT_STUDIO?.getState) {
      const cst = window.CINEMA_TEXT_STUDIO.getState();
      cst.layers = [
        { id: 'saly_1', role: 'highlight', text: `✨ ${dish.slice(0, 20)} ✨`, x: 0.5, y: 0.25, scale: 1.28, font: 'Montserrat', color: '#F5EE9E', hiColor: '#FF4D6D', hiScale: 1.12, ombre: false, stroke: '#160D1E', strokeW: 8, bg: '#160D1E', bgStyle: 'none', surface: 'extrude-3d', underlineStyle: 'none', anim: 'trailer-zoom-slam', curved: 0, rotate: 0 },
        { id: 'saly_2', role: 'subline', text: 'Chuẩn vị ngon!', x: 0.5, y: 0.34, scale: 1.28, font: 'Dancing Script', color: '#FFFDF7', hiColor: state.accentCol, hiScale: 1.08, ombre: false, stroke: '#160D1E', strokeW: 6, bg: '#160D1E', bgStyle: 'none', surface: 'clean', underlineStyle: 'none', anim: 'spring-pop', curved: 0, rotate: -3 }
      ];
      cst.endTitle = 'CHÚC CẢ NHÀ *THÀNH CÔNG*';
      cst.endSub = 'Comment món bạn muốn làm tiếp theo nha';
      cst.endFont = 'Montserrat';
      cst.endSubFont = 'Dancing Script';
      cst.cinemaRenderOn = true;
    }

    // 2. Tạo chú thích nhanh cho các cảnh thân bài (offline trước cho tức thì)
    const fastCallouts = {};
    p.forEach((s, i) => {
      if (i === 0) return;
      const ws = String(s.subTitle || s.caption || '').replace(/\*/g, '').trim().split(' ').filter(Boolean);
      if (ws.length >= 2) {
        fastCallouts[s.idx || (i + 1)] = { top: ws.slice(0, 2).join(' ').toUpperCase(), sub: ws.slice(2, 5).join(' '), x: i % 2 === 0 ? 0.36 : 0.62, y: 0.54 };
      }
    });
    state.callouts = fastCallouts;
    saveState();
    if (refresh) getApi()?.seekAndPreview?.(0.5);

    // 3. Nếu có Gemini Key và cho phép AI -> tự biến tấu Hook + màu + chú thích khớp sâu theo chủ đề
    const keys = getApi()?.getGeminiKeys ? getApi().getGeminiKeys() : [];
    if (!useAi || !keys.length || !p.length) return;
    try {
      const scenesStr = p.map((s, i) => `#${s.idx || (i + 1)}: ${s.subTitle || s.caption || ''}`).join(' | ');
      const prompt = `Bạn là Designer phong cách Saly Academy. Sản phẩm: "${dishRaw || dish}". Ý tưởng: "${idea}". Các cảnh: ${scenesStr}.
Hãy chọn màu nhấn (accentCol hex hợp với món, vd vàng cam #F59E0B, hồng #FF5CA8, xanh ngọc #2DD4BF) + viết Hook 2 tầng (hookTop: 2-4 từ IN HOA, hookScript: 2-3 từ cảm xúc viết tay) + Gắn chú thích ■──┐ (top: 1-2 từ/số liệu ngắn, sub: 2-4 từ) cho các cảnh thân (trừ #1)!
Trả JSON thuần: {"accentCol":"#F59E0B","hookTop":"...","hookScript":"...","callouts":{"2":{"top":"...","sub":"...","x":0.42,"y":0.56}}}`;
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(keys[0])}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.72, responseMimeType: 'application/json' } })
      });
      if (!r.ok) return;
      const jd = await r.json(), raw = String(jd?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      const i0 = raw.indexOf('{'), i1 = raw.lastIndexOf('}');
      const parsed = JSON.parse(i0 >= 0 && i1 > i0 ? raw.slice(i0, i1 + 1) : raw);
      if (parsed.accentCol) state.accentCol = parsed.accentCol;
      if (parsed.callouts) state.callouts = parsed.callouts;
      if (window.CINEMA_TEXT_STUDIO?.getState && parsed.hookTop) {
        const cst = window.CINEMA_TEXT_STUDIO.getState();
        cst.layers[0].text = `✨ ${parsed.hookTop.toUpperCase()} ✨`;
        if (cst.layers[1]) cst.layers[1].text = parsed.hookScript || 'Hoàng kim!';
      }
      saveState();
      if (refresh) getApi()?.seekAndPreview?.(0.5);
    } catch {}
  }

  function drawCalloutAnnotation(c, w, h, callout, localT, S) {
    if (!callout || (!callout.top && !callout.sub)) return;
    const p = Math.min(1, Math.max(0, localT / 0.45));
    const px = (Number(callout.x) || 0.44) * w, py = (Number(callout.y) || 0.56) * h;
    const dir = px > w * 0.52 ? -1 : 1;
    const elbowX = px + dir * 42 * S, endX = elbowX + dir * 95 * S, endY = py - 34 * S;

    c.save();
    c.globalAlpha = Math.min(1, p * 2.5);
    const sq = 12 * S;
    c.fillStyle = state.accentCol || '#F59E0B';
    c.strokeStyle = '#160D1E'; c.lineWidth = 2.5 * S;
    c.fillRect(px - sq / 2, py - sq / 2, sq, sq);
    c.strokeRect(px - sq / 2, py - sq / 2, sq, sq);

    const lineP = Math.min(1, Math.max(0, (p - 0.15) / 0.55));
    if (lineP > 0) {
      c.strokeStyle = '#F5EE9E'; c.lineWidth = 3 * S; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(px, py);
      if (lineP < 0.4) { const k = lineP / 0.4; c.lineTo(px + (elbowX - px) * k, py + (endY - py) * k); }
      else { const k = (lineP - 0.4) / 0.6; c.lineTo(elbowX, endY); c.lineTo(elbowX + (endX - elbowX) * k, endY); }
      c.stroke();
    }

    if (p > 0.45) {
      c.globalAlpha = Math.min(1, (p - 0.45) / 0.4);
      c.textAlign = dir > 0 ? 'left' : 'right';
      const txX = dir > 0 ? (elbowX + 8 * S) : (elbowX - 8 * S);
      c.textBaseline = 'bottom';
      c.font = `900 ${Math.round(30 * S)}px "Montserrat", sans-serif`;
      c.strokeStyle = '#160D1E'; c.lineWidth = 6 * S; c.lineJoin = 'round';
      c.strokeText(callout.top || '', txX, endY - 6 * S);
      c.fillStyle = state.accentCol || '#F5EE9E'; c.fillText(callout.top || '', txX, endY - 6 * S);
      if (callout.sub) {
        c.textBaseline = 'top';
        c.font = `800 ${Math.round(19 * S)}px "Be Vietnam Pro", sans-serif`;
        c.lineWidth = 4.5 * S;
        c.strokeText(callout.sub, txX, endY + 6 * S);
        c.fillStyle = '#FFFDF7'; c.fillText(callout.sub, txX, endY + 6 * S);
      }
    }
    c.restore();
  }

  function drawSalySubtitle(c, w, h, seg, localT, sceneDur) {
    if (window.__KEO_SUB_ON === false || !seg) return;
    const raw = String(seg.subTitle || seg.caption || '').replace(/\*/g, '').trim();
    if (!raw) return;
    const S = w / 720, sz = Math.round(25 * S), maxW = w * 0.84;
    let active = raw;
    const ws = raw.split(' ').filter(Boolean);
    if (ws.length > 10 && sceneDur > 2.2) {
      const chs = raw.split(/[,.;!?]+/).map(x => x.trim()).filter(Boolean);
      if (chs.length >= 2) active = chs[Math.min(chs.length - 1, Math.max(0, Math.floor((localT / Math.max(0.5, sceneDur)) * chs.length)))];
    }
    c.save();
    c.font = `800 ${sz}px "Be Vietnam Pro", -apple-system, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const words = active.split(' '), lines = [''];
    for (const wd of words) {
      const test = lines[lines.length - 1] ? (lines[lines.length - 1] + ' ' + wd) : wd;
      if (c.measureText(test).width > maxW && lines.length < 2) lines.push(wd); else lines[lines.length - 1] = test;
    }
    const baseY = h * 0.83, lh = sz * 1.28, startY = baseY - ((lines.length - 1) * lh) / 2;
    c.shadowBlur = 0;
    for (let i = 0; i < lines.length; i++) {
      const y = startY + i * lh;
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillText(lines[i], w / 2 + 2 * S, y + 2.5 * S);
      c.strokeStyle = '#111827'; c.lineWidth = 6 * S; c.lineJoin = 'round'; c.strokeText(lines[i], w / 2, y);
      c.fillStyle = '#FFFFFF'; c.fillText(lines[i], w / 2, y);
    }
    c.restore();
  }

  function installHooks() {
    if (typeof window.drawOmbreFrameBorder === 'function' && !window.drawOmbreFrameBorder._salyWrap) {
      const origB = window.drawOmbreFrameBorder;
      const wB = function () {
        if (!inDraw && state.active) {
          inDraw = true;
          try {
            let c = null, t = -1;
            for (const a of arguments) { if (!c && a?.save && a?.canvas) c = a; if (t < 0 && typeof a === 'number' && isFinite(a) && a >= 0 && a < 300) t = a; }
            if (t < 0) t = document.querySelector('video')?.currentTime ?? -1;
            const p = getPlan();
            if (c && p?.length && t >= 0) {
              const S = c.canvas.width / 720;
              for (let i = 1; i < p.length; i++) {
                const sg = p[i], st = Number(sg.start || 0), du = Number(sg.dur || 0);
                if (t >= st && t <= st + du + 0.05) {
                  const co = state.callouts[sg.idx || (i + 1)];
                  if (co) drawCalloutAnnotation(c, c.canvas.width, c.canvas.height, co, t - st, S);
                  break;
                }
              }
            }
          } finally { inDraw = false; }
        }
        return origB.apply(this, arguments);
      };
      wB._salyWrap = 1; window.drawOmbreFrameBorder = wB;
    }

    if (typeof window.drawPerBeatSubtitle === 'function' && !window.drawPerBeatSubtitle._salySub) {
      const origS = window.drawPerBeatSubtitle;
      const wS = function () {
        if (window.__KEO_SUB_ON === false) return;
        if (!inSub && state.active) {
          let c = null, t = -1, segArg = null;
          for (const a of arguments) {
            if (!c && a?.save && a?.canvas) c = a;
            if (t < 0 && typeof a === 'number' && isFinite(a) && a >= 0 && a < 300) t = a;
            if (!segArg && a && typeof a === 'object' && !a.canvas && (a.subTitle !== undefined || a.dur !== undefined)) segArg = a;
          }
          if (t < 0) t = document.querySelector('video')?.currentTime ?? 0;
          const p = getPlan();
          if (!segArg && p?.length) segArg = p.find(s => t >= Number(s.start || 0) && t <= Number(s.start || 0) + Number(s.dur || 0) + 0.05);
          if (c && segArg && (segArg.subTitle || segArg.caption)) {
            inSub = true;
            try {
              drawSalySubtitle(c, c.canvas.width, c.canvas.height, segArg, Math.max(0, t - Number(segArg.start || 0)), Number(segArg.dur || 3));
              return;
            } finally { inSub = false; }
          }
        }
        return origS.apply(this, arguments);
      };
      wS._salySub = 1; if (origS._kSub) wS._kSub = 1;
      window.drawPerBeatSubtitle = wS;
    }
  }

  // GẮN THẲNG VÀO DROPDOWN #cinPresetSel CỦA HOOK DNA 2 (CẠNH U50)
  function injectIntoCinemaPresetDropdown() {
    const sel = document.getElementById('cinPresetSel');
    if (!sel) return;
    if (!sel.querySelector('option[value="saly-academy"]')) {
      const opt = document.createElement('option');
      opt.value = 'saly-academy';
      opt.textContent = '🌟 Kiểu Saly Academy (Mặc Định • ■──┐ + Phụ Đề Sạch)';
      if (sel.firstChild) sel.insertBefore(opt, sel.firstChild);
      else sel.appendChild(opt);
    }
    if (sel.dataset.salyHooked !== '1') {
      sel.dataset.salyHooked = '1';
      sel.addEventListener('change', (ev) => {
        if (sel.value === 'saly-academy') {
          ev.stopImmediatePropagation();
          applySalyByTopic(true, true);
        } else {
          state.active = false;
          saveState();
        }
      }, true);
    }
    if (state.active && sel.value !== 'saly-academy') sel.value = 'saly-academy';
  }

  function checkNewPlanAutoSaly() {
    if (!state.active) return;
    const p = getPlan(), rc = document.getElementById('reviewCard');
    if (!p?.length || !rc || rc.style.display === 'none') return;
    const sig = p.length + '_' + Number(p[0].dur || 0).toFixed(1) + '_' + (document.getElementById('dishGroundTruthInput')?.value || '');
    if (sig === lastAutoSig) return;
    lastAutoSig = sig;
    applySalyByTopic(true, true);
  }

  function boot() {
    installHooks();
    injectIntoCinemaPresetDropdown();
    if (state.active) setTimeout(() => applySalyByTopic(false, false), 1000);
    setInterval(() => {
      installHooks();
      injectIntoCinemaPresetDropdown();
      checkNewPlanAutoSaly();
    }, 1800);
  }

  window.SALY_DNA2 = { applyByTopic: () => applySalyByTopic(true, true), getState: () => state };
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else boot();
})();