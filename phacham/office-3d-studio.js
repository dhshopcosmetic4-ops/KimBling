/* office-3d-studio.js — Tòa Nhà Cắt Lát 3D Isometric Kiểu SOZO + Màu Pastel/Neon • Zoom In Từng Phòng • Popup Thu Nhỏ • Kẹo QC • 1-Chạm B4->B7 */
(function () {
  'use strict';

  const THEME_KEY = 'catamthanh_o3d_theme';
  const SND_KEY = 'catamthanh_o3d_snd';
  const AUTO1_KEY = 'catamthanh_o3d_auto1';
  const S3_PICKED = 'catamthanh_keo_vault_user_picked';

  const THEMES = {
    pastel: {
      name: '🌸 Hồng Pastel',
      bg: '#FCE7F3', grid: 'rgba(219,39,119,0.08)',
      baseTop: '#F9D5E5', baseL: '#F4A7BB', baseR: '#E28AA3',
      wallTop: '#FFFDF7', wallL: '#F3E8FF', wallR: '#E9D5FF',
      glass: 'rgba(255,255,255,0.45)', glassEdge: '#FF5CA8',
      corr: '#FFF5F8', deskTop: '#F5EE9E', deskFront: '#D97706',
      text: '#160D1E', subText: '#6B21A8', ledBg: '#160D1E', ledText: '#F5EE9E'
    },
    neon: {
      name: '🌃 Đêm Neon SOZO',
      bg: '#070B14', grid: 'rgba(56,189,248,0.08)',
      baseTop: '#11192B', baseL: '#0B1120', baseR: '#070B14',
      wallTop: '#334155', wallL: '#1E293B', wallR: '#0F172A',
      glass: 'rgba(56,189,248,0.18)', glassEdge: '#38BDF8',
      corr: '#162036', deskTop: '#7C4A2D', deskFront: '#4A2C1B',
      text: '#FFFDF7', subText: '#7DD3FC', ledBg: '#070B14', ledText: '#38BDF8'
    }
  };

  const ROOMS = [
    { key: 'boss', tab: 'settings', label: '👑 SẾP & KẸO', x1: 0.5, y1: 0.5, x2: 8.5, y2: 5.0, door: [4.5, 5.0], spot: [4.5, 2.7], col: '#FF5CA8', floorTint: 'rgba(255,92,168,0.16)' },
    { key: 'qc', tab: 'review', label: '🛡️ KẸO QC DUYỆT', x1: 9.5, y1: 0.5, x2: 17.5, y2: 5.0, door: [13.5, 5.0], spot: [13.5, 2.7], col: '#F59E0B', floorTint: 'rgba(245,158,11,0.15)' },
    { key: 'idea', tab: 'step2', label: '💡 B2: Ý TƯỞNG', x1: 0.5, y1: 6.5, x2: 5.6, y2: 11.2, door: [3.0, 6.5], spot: [3.0, 9.0], col: '#EC4899', floorTint: 'rgba(244,167,187,0.22)' },
    { key: 'video', tab: 'step1', label: '🎬 B1: VIDEO THÔ', x1: 6.4, y1: 6.5, x2: 11.6, y2: 11.2, door: [9.0, 6.5], spot: [9.0, 9.0], col: '#0EA5E9', floorTint: 'rgba(56,189,248,0.18)' },
    { key: 'audio', tab: 'step3', label: '🎵 B3: ÂM THANH', x1: 12.4, y1: 6.5, x2: 17.5, y2: 11.2, door: [15.0, 6.5], spot: [15.0, 9.0], col: '#10B981', floorTint: 'rgba(52,211,153,0.18)' },
    { key: 'editor', tab: 'step4', label: '🤖 B4-6: AI EDITOR', x1: 0.5, y1: 12.8, x2: 6.0, y2: 17.5, door: [3.2, 12.8], spot: [3.2, 15.2], col: '#8B5CF6', floorTint: 'rgba(168,85,247,0.20)' },
    { key: 'preview', tab: 'review', label: '🎨 B7: PREVIEW', x1: 6.6, y1: 12.8, x2: 11.8, y2: 17.5, door: [9.2, 12.8], spot: [9.2, 15.2], col: '#F43F5E', floorTint: 'rgba(255,92,168,0.18)' },
    { key: 'export', tab: 'export', label: '💾 B8: XUẤT MP4', x1: 12.4, y1: 12.8, x2: 17.5, y2: 17.5, door: [15.0, 12.8], spot: [15.0, 15.2], col: '#06B6D4', floorTint: 'rgba(6,182,212,0.22)' }
  ];

  const AGENTS = {
    boss:   { name: 'Ông Chủ', gx: 3.6, gy: 2.3, wp: [], col: '#38BDF8', hat: '#1E293B', msg: 'Điều hành', doc: false, state: 'sit', room: 'boss' },
    keo:    { name: 'Kẹo QC',  gx: 13.5, gy: 2.8, wp: [], col: '#FF5CA8', hat: '#160D1E', msg: 'Kiểm duyệt', doc: false, state: 'idle', room: 'qc' },
    idea:   { name: 'Ý Tưởng', gx: 3.0, gy: 8.8, wp: [], col: '#F472B6', hat: '#BE185D', msg: 'Chờ SP', doc: false, state: 'work', room: 'idea' },
    video:  { name: 'Quay Clip', gx: 9.0, gy: 8.8, wp: [], col: '#38BDF8', hat: '#0369A1', msg: 'Chờ video', doc: false, state: 'work', room: 'video' },
    audio:  { name: 'DJ Nhạc', gx: 15.0, gy: 8.8, wp: [], col: '#34D399', hat: '#047857', msg: 'Chờ nhạc', doc: false, state: 'work', room: 'audio' },
    editor: { name: 'AI Editor', gx: 3.2, gy: 15.0, wp: [], col: '#A855F7', hat: '#581C87', msg: 'Chờ lệnh', doc: false, state: 'idle', room: 'editor' },
    prev:   { name: 'Canva 2', gx: 9.2, gy: 15.0, wp: [], col: '#FB7185', hat: '#9F1239', msg: 'DNA V2', doc: false, state: 'idle', room: 'preview' },
    exp:    { name: 'Xuất MP4', gx: 15.0, gy: 15.4, wp: [], col: '#22D3EE', hat: '#0E7490', msg: 'Sẵn sàng', doc: false, state: 'idle', room: 'export' }
  };

  let themeMode = 'pastel', sndOn = true, auto1On = true;
  try { themeMode = localStorage.getItem(THEME_KEY) || 'pastel'; } catch {}
  try { sndOn = localStorage.getItem(SND_KEY) !== '0'; } catch {}
  try { auto1On = localStorage.getItem(AUTO1_KEY) !== '0'; } catch {}

  let openPopupTab = null; // null = full 3D view; 'step1'..'export' = zoomed into room + popup open
  let qcAlertData = null;
  let cam = { zoom: 1, tx: 0, ty: 0, tZoom: 1, tTx: 0, tTy: 0 };
  let activeRoomKey = null;
  let pipeState = 'idle', pipeStartedAt = 0, pipeLogs = [], exportRunning = false, lastSnap = {}, lastChoreoKey = '', lastB4ClickAt = 0;
  let rafId = null, lastRafT = 0, ac = null, demoStep = 0;
  let pointerState = null;

  function getApi() { return window.STUDIO_API || null; }
  function findRoom(k) { return ROOMS.find(r => r.key === k || r.tab === k); }
  function nowTime() { const d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => (n < 10 ? '0' : '') + n).join(':'); }
  function pushLog(tag, msg) {
    pipeLogs.unshift(`[${nowTime()}] [${tag}] ${msg}`);
    if (pipeLogs.length > 6) pipeLogs.length = 6;
    const f = document.getElementById('o3dFeed');
    if (f) f.innerHTML = pipeLogs.map(l => `<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${l.replace(/</g, '&lt;')}</div>`).join('');
  }

  function playChime(ok) {
    if (!sndOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!ac) ac = new AC();
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      const n = ac.currentTime, fs = ok ? [987.7, 1318.5] : [783.9, 987.7];
      fs.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, n + i * 0.08);
        g.gain.setValueAtTime(0.001, n + i * 0.08); g.gain.linearRampToValueAtTime(0.07, n + i * 0.08 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, n + i * 0.08 + 0.2);
        o.connect(g); g.connect(ac.destination); o.start(n + i * 0.08); o.stop(n + i * 0.08 + 0.22);
      });
    } catch {}
  }

  // ===== TOÁN HỌC ISOMETRIC & CAMERA ZOOM =====
  const CW = 420, CH = 365, OX = 210, OY = 76, TW = 11.2, TH = 6.8;
  function iso(gx, gy, gz = 0) {
    return { x: OX + (gx - gy) * TW, y: OY + (gx + gy) * TH - gz };
  }
  function screenToIsoFloor(sx, sy) {
    const wx = (sx - CW / 2 - cam.tx) / cam.zoom + CW / 2;
    const wy = (sy - CH / 2 - cam.ty) / cam.zoom + CH / 2;
    const dx = (wx - OX) / TW, dy = (wy - OY) / TH;
    return { gx: (dx + dy) / 2, gy: (dy - dx) / 2 };
  }
  function zoomToRoom(roomKey) {
    const rm = findRoom(roomKey);
    if (!rm) { cam.tZoom = 1; cam.tTx = 0; cam.tTy = 0; activeRoomKey = null; return; }
    activeRoomKey = rm.key;
    const ctr = iso((rm.x1 + rm.x2) / 2, (rm.y1 + rm.y2) / 2, 10);
    cam.tZoom = 2.05;
    cam.tTx = (CW / 2 - ctr.x) * cam.tZoom;
    cam.tTy = (CH / 2 - ctr.y) * cam.tZoom;
  }
  function zoomOutAll() {
    activeRoomKey = null;
    cam.tZoom = 1; cam.tTx = 0; cam.tTy = 0;
  }

  // ===== ĐƯỜNG ĐI HÀNH LANG & HOẠT CẢNH NHÂN VIÊN =====
  function corridorPath(fromRoomKey, toRoomKey, endSpot) {
    const r1 = findRoom(fromRoomKey), r2 = findRoom(toRoomKey);
    if (!r1 || !r2) return [endSpot];
    const pts = [r1.door];
    const yCorr1 = r1.y1 < 5 ? 5.8 : (r1.y1 < 12 ? (r2.y1 < 6 ? 5.8 : 12.0) : 12.0);
    const yCorr2 = r2.y1 < 5 ? 5.8 : (r2.y1 < 12 ? (r1.y1 < 6 ? 5.8 : 12.0) : 12.0);
    pts.push([r1.door[0], yCorr1]);
    if (Math.abs(yCorr1 - yCorr2) > 0.5) {
      pts.push([9.0, yCorr1]);
      pts.push([9.0, yCorr2]);
    }
    pts.push([r2.door[0], yCorr2]);
    pts.push(r2.door);
    pts.push(endSpot || r2.spot);
    return pts;
  }

  function sendAgent(id, roomKey, spot, msg, hasDoc, endState = 'work') {
    const a = AGENTS[id]; if (!a) return;
    a.wp = corridorPath(a.room, roomKey, spot);
    a.room = roomKey;
    a.msg = msg || '';
    a.doc = !!hasDoc;
    a.endState = endState;
  }

  function runChoreography(phase) {
    if (phase === lastChoreoKey) return;
    lastChoreoKey = phase;
    if (phase === 'idea') {
      sendAgent('idea', 'video', [8.0, 9.2], 'Kêu Video Thô!', true, 'think');
      pushLog('Ý Tưởng', '💡 NV Ý Tưởng chạy sang phòng Video Thô gọi nhận việc!');
    } else if (phase === 'audio_work') {
      sendAgent('audio', 'boss', [5.2, 3.2], 'Nhận việc Sếp!', true, 'idle');
      sendAgent('idea', 'idea', [3.0, 8.8], 'Đang viết ý', false, 'work');
      sendAgent('video', 'video', [9.0, 8.8], 'Đang lọc clip', false, 'work');
      setTimeout(() => { if (pipeState === 'idle') sendAgent('audio', 'audio', [15.0, 8.8], 'Làm nhạc', false, 'work'); }, 2200);
      pushLog('Đội Ngũ', '🎵 NV Âm Thanh lên phòng Sếp nhận việc rồi 3 bạn về phòng làm!');
    } else if (phase === 'one_touch') {
      sendAgent('idea', 'editor', [2.2, 14.5], 'Giao ý tưởng!', true, 'idle');
      sendAgent('video', 'editor', [4.2, 14.5], 'Giao video!', true, 'idle');
      sendAgent('audio', 'editor', [3.2, 16.0], 'Giao nhạc!', true, 'idle');
      AGENTS.editor.msg = '⚡ Đang dựng!'; AGENTS.editor.state = 'work';
      pushLog('AI Editor', '💡 Đèn phòng AI Editor sáng rực — 3 NV mang tài liệu sang!');
    } else if (phase === 'qc_review') {
      sendAgent('idea', 'idea', [3.0, 8.8], '✅ Xong!', false, 'work');
      sendAgent('video', 'video', [9.0, 8.8], '✅ Xong!', false, 'work');
      sendAgent('audio', 'audio', [15.0, 8.8], '✅ Xong!', false, 'work');
      sendAgent('editor', 'qc', [12.5, 3.2], 'Trình duyệt!', true, 'idle');
      AGENTS.keo.msg = '🛡️ Đang chấm...';
      pushLog('Kẹo QC', '🛡️ AI Editor mang bản dựng sang Trạm Kẹo Kiểm Duyệt!');
    } else if (phase === 'preview') {
      sendAgent('editor', 'boss', [5.4, 3.2], '📱 Xem Preview!', true, 'idle');
      sendAgent('prev', 'preview', [9.2, 15.0], 'Canva DNA2', false, 'work');
      sendAgent('exp', 'export', [14.2, 13.6], '⏳ Đợi Sếp xuất', false, 'think');
      pushLog('Phòng Sếp', '🎬 Trình Preview lên Ông Chủ — NV Xuất đang đợi lệnh!');
    } else if (phase === 'exporting') {
      sendAgent('editor', 'editor', [3.2, 15.0], '✅ Đã giao', false, 'idle');
      sendAgent('exp', 'export', [15.0, 15.4], '💾 Đang xuất MP4!', true, 'work');
      pushLog('Xuất MP4', '💾 NV Xuất chạy về bục server bấm render MP4!');
    } else if (phase === 'exported') {
      sendAgent('exp', 'boss', [5.2, 3.2], '✅ Xuất xong!', true, 'idle');
      pushLog('Xuất MP4', '🎉 Đã xuất xong MP4 — báo cáo Ông Chủ!');
    }
  }

  function stepAgents(dt, ts) {
    const spd = 4.2; // grid units / sec
    for (const k in AGENTS) {
      const a = AGENTS[k];
      if (a.wp.length) {
        const tg = a.wp[0], dx = tg[0] - a.gx, dy = tg[1] - a.gy, d = Math.hypot(dx, dy);
        if (d < 0.14) {
          a.gx = tg[0]; a.gy = tg[1]; a.wp.shift();
          a.state = a.wp.length ? 'walk' : (a.endState || 'work');
        } else {
          a.gx += (dx / d) * spd * dt; a.gy += (dy / d) * spd * dt;
          a.state = 'walk';
        }
      } else if (a.state === 'think') {
        // Đi tới đi lui nhẹ suy nghĩ
        a.gx += Math.sin(ts * 0.0022) * 0.006;
      }
    }
  }

  // ===== VẼ KHỐI 3D ISOMETRIC (TƯỜNG CẮT LÁT, VÁCH KÍNH, TỦ SERVER, HOLOGRAM, AGENT) =====
  function fillPoly(c, pts, col, strokeCol, lw = 1) {
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    c.closePath();
    c.fillStyle = col; c.fill();
    if (strokeCol) { c.strokeStyle = strokeCol; c.lineWidth = lw; c.stroke(); }
  }

  function drawIsoBox(c, gx, gy, gz, sx, sy, sz, cTop, cLeft, cRight, strokeCol) {
    const p001 = iso(gx, gy, gz + sz), p101 = iso(gx + sx, gy, gz + sz), p111 = iso(gx + sx, gy + sy, gz + sz), p011 = iso(gx, gy + sy, gz + sz);
    const p100 = iso(gx + sx, gy, gz), p110 = iso(gx + sx, gy + sy, gz), p010 = iso(gx, gy + sy, gz);
    fillPoly(c, [p011, p111, p110, p010], cLeft, strokeCol, 0.7);
    fillPoly(c, [p101, p111, p110, p100], cRight, strokeCol, 0.7);
    fillPoly(c, [p001, p101, p111, p011], cTop, strokeCol, 0.7);
  }

  function drawIsoWall(c, x1, y1, x2, y2, h, thk, pal, isGlass = false) {
    if (isGlass) {
      const a = iso(x1, y1, 0), b = iso(x2, y2, 0), b2 = iso(x2, y2, h), a2 = iso(x1, y1, h);
      fillPoly(c, [a, b, b2, a2], pal.glass, pal.glassEdge, 1.1);
      return;
    }
    const dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
    drawIsoBox(c, Math.min(x1, x2), Math.min(y1, y2), 0, Math.max(thk, dx), Math.max(thk, dy), h, pal.wallTop, pal.wallL, pal.wallR, 'rgba(0,0,0,0.12)');
  }

  function drawAgentIso(c, a, ts) {
    const p = iso(a.gx, a.gy, 0);
    const walkBob = a.state === 'walk' ? Math.abs(Math.sin(ts * 0.015)) * 4.5 : (a.state === 'work' ? Math.sin(ts * 0.018) * 1.2 : Math.sin(ts * 0.004) * 0.8);
    const legSwing = a.state === 'walk' ? Math.sin(ts * 0.02) * 3 : 0;
    const ax = p.x, ay = p.y - walkBob;

    c.save();
    c.fillStyle = 'rgba(0,0,0,0.32)';
    c.beginPath(); c.ellipse(p.x, p.y + 2, 7.5, 3.8, 0, 0, Math.PI * 2); c.fill();

    // Chân cử động
    c.fillStyle = '#1E293B';
    c.beginPath(); c.arc(ax - 3, ay + 1 + legSwing * 0.5, 2.2, 0, Math.PI * 2); c.arc(ax + 3, ay + 1 - legSwing * 0.5, 2.2, 0, Math.PI * 2); c.fill();

    // Thân 3D capsule
    const bg = c.createLinearGradient(ax - 7, ay - 12, ax + 7, ay);
    bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(0.3, a.col); bg.addColorStop(1, '#0F172A');
    c.fillStyle = bg;
    c.beginPath();
    if (c.roundRect) c.roundRect(ax - 6.5, ay - 11, 13, 11, 5);
    else c.rect(ax - 6.5, ay - 11, 13, 11);
    c.fill();

    // Đầu cầu 3D
    const hg = c.createRadialGradient(ax - 2, ay - 19, 1.5, ax, ay - 17, 7);
    hg.addColorStop(0, '#FFF5EB'); hg.addColorStop(1, '#DFAA82');
    c.fillStyle = hg;
    c.beginPath(); c.arc(ax, ay - 17, 6.2, 0, Math.PI * 2); c.fill();

    // Mũ / Tóc phân biệt vai trò
    c.fillStyle = a.hat;
    c.beginPath(); c.arc(ax, ay - 19.5, 6.2, Math.PI, 0); c.fill();

    // Tài liệu cầm tay hoặc suy nghĩ 💭 / gõ phím ⌨️
    if (a.doc) {
      c.fillStyle = '#F5EE9E'; c.fillRect(ax + 6, ay - 12, 6, 7.5);
      c.strokeStyle = '#160D1E'; c.lineWidth = 0.8; c.strokeRect(ax + 6, ay - 12, 6, 7.5);
    }

    // Bảng tên & trạng thái nhỏ nổi trên đầu
    const txt = a.state === 'think' ? '💭 ' + a.msg : (a.state === 'work' ? '⌨️ ' + a.msg : a.msg);
    if (txt) {
      c.font = 'bold 7.5px -apple-system,sans-serif';
      const tw = c.measureText(txt).width + 10;
      c.fillStyle = 'rgba(15,23,42,0.88)';
      c.beginPath();
      if (c.roundRect) c.roundRect(ax - tw / 2, ay - 35, tw, 12, 6);
      else c.rect(ax - tw / 2, ay - 35, tw, 12);
      c.fill();
      c.strokeStyle = a.col; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#FFFDF7'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(txt, ax, ay - 29);
    }
    c.restore();
  }

  function readLiveState() {
    let st = null;
    try { st = getApi()?.getStateSummary?.(); } catch {}
    const dish = (document.getElementById('dishGroundTruthInput')?.value || '').trim() || (st?.dishTruth || '');
    const vCnt = st?.videoCount || 0, hasAud = !!(st?.hasAudio), scCnt = st?.scenes?.length || 0, totDur = st?.totalDur || 0;
    let approved = false;
    const ds = document.querySelectorAll('div,section');
    for (const el of ds) {
      const t = el.textContent || '';
      if (t.indexOf('BƯỚC 6') >= 0 && t.indexOf('4. Kịch bản:') >= 0 && t.length < 4000) { approved = t.indexOf('Đã duyệt') >= 0; break; }
    }
    const b6 = findBtnByText('AI Siêu Editor'), b6Ready = !!(b6 && !b6.disabled);
    const exBtn = document.getElementById('exportFinalBtn'), exDis = !!(exBtn && exBtn.disabled);
    return { dish, vCnt, hasAud, approved, scCnt, totDur, b6Ready, exDis };
  }

  function drawBuildingFrame(ts) {
    const cv = document.getElementById('o3dCanvas');
    if (!cv || openPopupTab === 'hidden' || document.visibilityState !== 'visible') { rafId = null; return; }
    const dt = lastRafT ? Math.min(0.05, (ts - lastRafT) / 1000) : 0.016;
    lastRafT = ts;
    stepAgents(dt, ts);

    // Smooth camera lerp
    cam.zoom += (cam.tZoom - cam.zoom) * 0.14;
    cam.tx += (cam.tTx - cam.tx) * 0.14;
    cam.ty += (cam.tTy - cam.ty) * 0.14;

    const pal = THEMES[themeMode] || THEMES.pastel;
    const s = readLiveState();
    const c = cv.getContext('2d');
    c.clearRect(0, 0, CW, CH);
    c.fillStyle = pal.bg; c.fillRect(0, 0, CW, CH);

    c.save();
    c.translate(CW / 2 + cam.tx, CH / 2 + cam.ty);
    c.scale(cam.zoom, cam.zoom);
    c.translate(-CW / 2, -CH / 2);

    // 1. Nền khối 3D của cả Tòa Nhà Cắt Lát
    drawIsoBox(c, 0, 0, -6, 18, 18, 6, pal.baseTop, pal.baseL, pal.baseR, 'rgba(0,0,0,0.12)');

    // 2. Đường gạch hành lang & sàn màu từng phòng
    for (const r of ROOMS) {
      const p1 = iso(r.x1, r.y1, 0), p2 = iso(r.x2, r.y1, 0), p3 = iso(r.x2, r.y2, 0), p4 = iso(r.x1, r.y2, 0);
      const isLit = (r.key === 'editor' && (pipeState !== 'idle' && pipeState !== 'done')) || (r.key === activeRoomKey);
      fillPoly(c, [p1, p2, p3, p4], isLit ? 'rgba(255,92,168,0.28)' : r.floorTint, r.col, isLit ? 2.0 : 0.9);
    }

    // 3. Tường hậu cắt lát 3D cao (gy = 0 & gx = 0) + Bảng LED khổng lồ trên tường Phòng Sếp
    drawIsoWall(c, 0, 0, 18, 0, 26, 0.35, pal, false);
    drawIsoWall(c, 0, 0, 0, 18, 26, 0.35, pal, false);

    // Bảng LED trên tường Phòng Sếp
    const l1 = iso(1.5, 0.45, 22), l2 = iso(7.5, 0.45, 22), l3 = iso(7.5, 0.45, 7), l4 = iso(1.5, 0.45, 7);
    fillPoly(c, [l1, l2, l3, l4], pal.ledBg, '#FF5CA8', 1.5);
    const lCtr = iso(4.5, 0.45, 16);
    c.save(); c.fillStyle = pal.ledText; c.font = 'bold 7px sans-serif'; c.textAlign = 'center';
    c.fillText(s.dish ? s.dish.slice(0, 14) : 'STUDIO 24/7', lCtr.x, lCtr.y);
    c.fillStyle = '#FF9EC7'; c.font = 'bold 6px sans-serif';
    c.fillText(`${s.vCnt}V • ${s.hasAud ? 'NhạcOK' : 'Chờ'} • ${s.scCnt}C`, lCtr.x, lCtr.y + 8);
    c.restore();

    // 4. Sắp xếp Z-Order nội thất + vách kính + nhân vật theo (gx + gy)
    const drawables = [];

    // Bàn làm việc & cây xanh từng phòng
    ROOMS.forEach(r => {
      if (r.key === 'export') {
        // Bục tròn Hologram AI & 2 tủ server nhấp nháy kiểu SOZO!
        drawables.push({
          z: 15.2 + 15.2,
          fn: () => {
            const hp = iso(15.0, 15.2, 1);
            const pulse = 0.65 + 0.35 * Math.sin(ts * 0.006);
            c.save();
            c.strokeStyle = `rgba(34,211,238,${pulse.toFixed(2)})`; c.lineWidth = 2;
            c.beginPath(); c.ellipse(hp.x, hp.y, 18, 10, 0, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = `rgba(255,92,168,${(pulse * 0.8).toFixed(2)})`; c.lineWidth = 1.4;
            c.beginPath(); c.ellipse(hp.x, hp.y - 4, 12, 6.5, 0, 0, Math.PI * 2); c.stroke();
            // 2 tủ Server đen đèn nhấp nháy
            drawIsoBox(c, 13.0, 13.4, 0, 1.0, 1.0, 18, '#334155', '#1E293B', '#0F172A', '#38BDF8');
            drawIsoBox(c, 16.0, 13.4, 0, 1.0, 1.0, 18, '#334155', '#1E293B', '#0F172A', '#FF5CA8');
            c.restore();
          }
        });
      } else {
        const cx = (r.x1 + r.x2) / 2, cy = (r.y1 + r.y2) / 2;
        drawables.push({
          z: cx + cy - 0.8,
          fn: () => {
            drawIsoBox(c, cx - 1.1, cy - 1.1, 0, 2.2, 1.0, 6.5, pal.deskTop, pal.deskFront, pal.deskFront, 'rgba(0,0,0,0.2)');
            // Màn hình máy tính phát sáng
            drawIsoBox(c, cx - 0.5, cy - 1.0, 6.5, 1.0, 0.25, 6.5, '#0F172A', r.col, r.col, '#FFFDF7');
            // Cây hoa anh đào nhỏ góc phòng
            const tp = iso(r.x1 + 0.7, r.y1 + 0.7, 0);
            c.fillStyle = '#92400E'; c.fillRect(tp.x - 1.5, tp.y - 8, 3, 8);
            c.fillStyle = themeMode === 'pastel' ? '#FF9EC7' : '#10B981';
            c.beginPath(); c.arc(tp.x, tp.y - 11, 5.5, 0, Math.PI * 2); c.fill();
          }
        });
      }
    });

    // Vách kính cắt lát trong suốt ngăn các phòng (hở cửa ở giữa)
    const glassSegs = [
      [8.9, 0.5, 8.9, 4.8], [0.5, 5.1, 3.6, 5.1], [5.4, 5.1, 8.5, 5.1], [9.5, 5.1, 12.6, 5.1], [14.4, 5.1, 17.5, 5.1],
      [6.0, 6.5, 6.0, 11.2], [12.0, 6.5, 12.0, 11.2],
      [6.3, 12.8, 6.3, 17.5], [12.1, 12.8, 12.1, 17.5]
    ];
    glassSegs.forEach(g => {
      drawables.push({ z: (g[0] + g[2]) / 2 + (g[1] + g[3]) / 2, fn: () => drawIsoWall(c, g[0], g[1], g[2], g[3], 14, 0.12, pal, true) });
    });

    // Nhân vật 3D
    for (const k in AGENTS) {
      const a = AGENTS[k];
      drawables.push({ z: a.gx + a.gy + 0.2, fn: () => drawAgentIso(c, a, ts) });
    }

    drawables.sort((a, b) => a.z - b.z);
    for (const d of drawables) d.fn();

    // 5. Biển tên từng phòng nổi nét trên mái cắt
    ROOMS.forEach(r => {
      const p = iso((r.x1 + r.x2) / 2, r.y1 + 0.3, 19);
      c.save();
      c.font = 'bold 7.2px -apple-system,sans-serif';
      const tw = c.measureText(r.label).width + 10;
      c.fillStyle = activeRoomKey === r.key ? r.col : 'rgba(15,23,42,0.85)';
      c.beginPath();
      if (c.roundRect) c.roundRect(p.x - tw / 2, p.y - 6, tw, 12, 6);
      else c.rect(p.x - tw / 2, p.y - 6, tw, 12);
      c.fill();
      c.strokeStyle = r.col; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#FFFDF7'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(r.label, p.x, p.y);
      c.restore();
    });

    c.restore();
    rafId = requestAnimationFrame(drawBuildingFrame);
  }

  function startCanvasLoop() {
    if (!rafId && document.visibilityState === 'visible') {
      lastRafT = 0;
      rafId = requestAnimationFrame(drawBuildingFrame);
    }
  }

  // ===== MỞ POPUP PHÒNG & THU NHỎ XEM HOẠT ĐỘNG =====
  function findBtnByText(sub) {
    for (const b of document.querySelectorAll('button')) {
      if (b.closest && b.closest('#keoPopupOverlay,#o3dRoot,#o3dQcModal')) continue;
      if ((b.textContent || '').indexOf(sub) >= 0) return b;
    }
    return null;
  }

  function hideOldTabsAndOffices() {
    const hideIds = ['ktabNavBar', 'koffRoot'];
    hideIds.forEach(id => { const el = document.getElementById(id); if (el) el.style.setProperty('display', 'none', 'important'); });
    for (const el of document.querySelectorAll('div,section,button')) {
      if (el.closest && el.closest('#keoPopupOverlay,#o3dRoot,#o3dQcModal')) continue;
      const tx = el.textContent || '';
      if (el.tagName === 'BUTTON' && tx.indexOf('Về VP •') >= 0 && tx.length < 50) el.style.setProperty('display', 'none', 'important');
      if (el.tagName !== 'BUTTON' && tx.indexOf('Chế độ hiển thị:') >= 0 && tx.indexOf('Văn Phòng 2.5D') >= 0 && tx.length < 260) el.style.setProperty('display', 'none', 'important');
      if (el.tagName !== 'BUTTON' && tx.indexOf('Nhân viên Quay Phim') >= 0 && tx.indexOf('Up Video Thô') >= 0 && tx.length < 550) el.style.setProperty('display', 'none', 'important');
    }
  }

  function showOnlyTabContent(tabKey) {
    openPopupTab = tabKey;
    const tb = tabKey ? document.querySelector(`#ktabNavBar [data-ktab="${tabKey}"]`) : null;
    if (tb) tb.click();

    if (!document.getElementById('o3dHideCss')) {
      const st = document.createElement('style'); st.id = 'o3dHideCss';
      st.textContent = 'body.o3d-zoom-overview .koff-step-card, body.o3d-zoom-overview #step1Card, body.o3d-zoom-overview #reviewCard, body.o3d-zoom-overview #exportCard, body.o3d-zoom-overview #settingsCard{display:none !important;}';
      document.head.appendChild(st);
    }
    if (!tabKey) {
      document.body.classList.add('o3d-zoom-overview');
    } else {
      document.body.classList.remove('o3d-zoom-overview');
      if (tabKey === 'review') setTimeout(reorderStep7Center, 120);
    }
    updatePopupHeaderBar();
  }

  function openRoomPopup(room) {
    if (!room) return;
    zoomToRoom(room.key);
    if (room.key === 'qc') {
      showQcPopup('🛡️ Trạm Kẹo Kiểm Duyệt', 'Kẹo đang theo dõi toàn bộ dự án. Bấm 🚀 1 Chạm hoặc mở Tab 7 Preview để duyệt kết quả!', 'review');
      return;
    }
    showOnlyTabContent(room.tab);
    const cv = document.getElementById('o3dCanvas');
    if (cv) cv.style.maxHeight = '210px';
  }

  function minimizeRoomPopup() {
    showOnlyTabContent(null);
    const cv = document.getElementById('o3dCanvas');
    if (cv) cv.style.maxHeight = '380px';
  }

  function updatePopupHeaderBar() {
    const bar = document.getElementById('o3dPopupBar');
    if (!bar) return;
    if (!openPopupTab) { bar.style.display = 'none'; return; }
    bar.style.display = 'flex';
    const rm = findRoom(openPopupTab);
    document.getElementById('o3dPopupTitle').textContent = rm ? `🔍 Đang ở ${rm.label}` : '🔍 Đang mở phòng';
  }

  function showQcPopup(title, detail, nextTab) {
    qcAlertData = { title, detail, nextTab };
    let modal = document.getElementById('o3dQcModal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'o3dQcModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:9988;background:rgba(7,11,20,0.75);display:flex;align-items:center;justify-content:center;padding:14px;';
      modal.innerHTML = `
        <div style="width:100%;max-width:410px;background:#160d1e;border:2px solid #f5ee9e;border-radius:16px;padding:14px;color:#fffdf7;box-shadow:0 18px 40px rgba(255,92,168,0.4);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <b id="o3dQcTtl" style="color:#ff9ec7;font-size:14px;"></b>
            <button type="button" id="o3dQcMinBtn" style="width:auto;margin:0;padding:4px 9px;border-radius:99px;background:#334155;color:#f5ee9e;border:0;font-size:11px;font-weight:800;cursor:pointer;">➖ Thu nhỏ ngắm 3D</button>
          </div>
          <div id="o3dQcBody" style="font-size:12.5px;color:#e2e8f0;line-height:1.45;margin-bottom:12px;"></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="o3dQcOkBtn" style="flex:1;margin:0;padding:9px 12px;border-radius:10px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;border:0;font-size:12.5px;font-weight:900;cursor:pointer;">✅ Duyệt &amp; Mở Phòng</button>
            <button type="button" id="o3dQcCloseBtn" style="width:auto;margin:0;padding:9px 12px;border-radius:10px;background:#334155;color:#fff;border:0;font-size:12px;font-weight:800;cursor:pointer;">Đóng</button>
          </div>
        </div>`;
      document.body.appendChild(modal);
      document.getElementById('o3dQcCloseBtn').onclick = () => { modal.style.display = 'none'; };
      document.getElementById('o3dQcMinBtn').onclick = () => {
        modal.style.display = 'none';
        minimizeRoomPopup();
        const mini = document.getElementById('o3dQcMiniPill');
        if (mini) mini.style.display = 'inline-flex';
      };
      document.getElementById('o3dQcOkBtn').onclick = () => {
        modal.style.display = 'none';
        const mini = document.getElementById('o3dQcMiniPill'); if (mini) mini.style.display = 'none';
        const rm = findRoom(qcAlertData?.nextTab || 'review');
        if (rm) openRoomPopup(rm);
      };
    }
    document.getElementById('o3dQcTtl').textContent = title;
    document.getElementById('o3dQcBody').textContent = detail;
    modal.style.display = 'flex';
  }

  // ===== PIPELINE 1 CHẠM B4 -> B5 -> B6 -> PREVIEW B7 =====
  function findAndClickOkDraftBtn() {
    for (const b of document.querySelectorAll('button')) {
      if (b.disabled || b.closest?.('#keoPopupOverlay,#o3dRoot,#o3dQcModal')) continue;
      const cs = getComputedStyle(b); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const t = (b.textContent || '').replace(/\s+/g, ' ').trim();
      if (t.length < 48 && (t.includes('OK Duyệt') || t.includes('Duyệt kịch bản') || t.includes('Chốt kịch bản') || (t === 'OK' && b.closest?.('[role=dialog],.modal,.popup')))) {
        b.click(); return t;
      }
    }
    return '';
  }

  function ensureStep5AiEnabled() {
    const d = document.getElementById('cinS5DesChk'), c = document.getElementById('cinS5CopyChk');
    if (d && !d.checked) { d.checked = true; d.dispatchEvent(new Event('change')); }
    if (c && !c.checked) { c.checked = true; c.dispatchEvent(new Event('change')); }
  }

  function enforceStep3UncheckedDefault() {
    const chk = document.getElementById('kadAutoChk');
    if (!chk || chk.dataset.o3dDef === '1') return;
    chk.dataset.o3dDef = '1';
    chk.addEventListener('change', (ev) => {
      if (ev.isTrusted) try { localStorage.setItem(S3_PICKED, chk.checked ? '1' : '0'); } catch {}
    });
    if (localStorage.getItem(S3_PICKED) !== '1' && chk.checked) {
      chk.checked = false; chk.dispatchEvent(new Event('change'));
    }
  }

  function startOneTouchPipeline(skipClickB4 = false) {
    const s = readLiveState();
    if (!s.vCnt) { openRoomPopup(findRoom('video')); return; }
    ensureStep5AiEnabled();
    pipeStartedAt = Date.now(); pipeLogs = [];
    minimizeRoomPopup(); zoomOutAll();
    runChoreography('one_touch');

    if (!skipClickB4 && !s.approved) {
      const b4 = findBtnByText('AI Quét Sâu Video') || findBtnByText('Lên 1 Kịch Bản Duy Nhất');
      if (!b4) { pushLog('Lỗi', 'Không tìm thấy nút Bước 4!'); return; }
      pipeState = 'wait_b4_ok'; lastB4ClickAt = Date.now(); b4.click();
    } else if (s.approved && (!s.hasAud || !s.b6Ready)) {
      pipeState = 'wait_audio';
      window.AUDIO_VAULT_DIRECTOR?.composeNow?.().catch(() => {});
    } else if (s.approved && s.b6Ready) {
      pipeState = 'click_step6';
    } else {
      pipeState = 'wait_b4_ok';
    }
    updateMainButtons();
  }

  function tickPipeline(s) {
    if (pipeState === 'idle') return;
    if (Date.now() - pipeStartedAt > 240000) { pipeState = 'idle'; pushLog('Hệ thống', '⏱️ Hết giờ chờ (4 phút).'); updateMainButtons(); return; }
    if (pipeState === 'wait_b4_ok') {
      const ok = findAndClickOkDraftBtn();
      if (ok) pushLog('Biên Kịch', `✅ Tự bấm "${ok}"!`);
      if (s.approved) {
        pushLog('Biên Kịch', '✅ Đã duyệt kịch bản!');
        if (s.hasAud && s.b6Ready) pipeState = 'click_step6';
        else {
          pipeState = 'wait_audio';
          pushLog('DJ Nhạc', '🎵 Tự phối & Chốt nhạc Bước 3...');
          window.AUDIO_VAULT_DIRECTOR?.composeNow?.().catch(() => {});
        }
      }
      return;
    }
    if (pipeState === 'wait_audio') {
      if (s.hasAud && s.b6Ready) { pushLog('DJ Nhạc', '✅ Đã chốt nhạc — mở Bước 6!'); pipeState = 'click_step6'; }
      return;
    }
    if (pipeState === 'click_step6') {
      ensureStep5AiEnabled();
      const b6 = findBtnByText('AI Siêu Editor');
      if (b6 && !b6.disabled) {
        pushLog('Bước 5', '🎨 Khóa mặc định AI Hook DNA 2 + AI Tiêu đề!');
        pushLog('AI Editor', '🚀 Bấm Bước 6 Bắt Đầu Dựng...');
        pipeState = 'wait_preview'; b6.click();
      }
      return;
    }
    if (pipeState === 'wait_preview') {
      const rv = document.getElementById('reviewCard');
      if (s.scCnt > 0 && rv) {
        pipeState = 'done';
        runChoreography('qc_review');
        playChime(true);
        setTimeout(() => {
          pipeState = 'idle';
          runChoreography('preview');
          updateMainButtons();
          openRoomPopup(findRoom('preview'));
          showQcPopup('🛡️ Kẹo QC Trình Duyệt Bản Dựng!', `Đã dựng xong ${s.scCnt} cảnh (${Number(s.totDur || 0).toFixed(1)}s) + Hook DNA V2! Bấm "Duyệt & Mở Phòng" để chỉnh sửa ở Bước 7 hoặc thu nhỏ để ngắm team 3D!`, 'review');
        }, 1600);
      }
    }
  }

  function reorderStep7Center() {
    const rc = document.getElementById('reviewCard'); if (!rc) return;
    if (!document.getElementById('o3dHook1Div')) {
      const dv = document.createElement('div'); dv.id = 'o3dHook1Div';
      dv.textContent = '📦 Hook DNA 1 & Công Cụ Phụ (Đẩy xuống cuối Bước 7)';
      dv.style.cssText = 'margin:14px 0 6px;padding-top:8px;border-top:1px dashed #334155;font-size:10.5px;color:#94a3b8;font-weight:800;text-align:center;';
      rc.appendChild(dv);
    }
    ['o3dHook1Div', 'kprevBarA', 'kprevBarB', 'titlesHashtagsBox', 'ktabBeatsBtn', 'beatsContainer'].forEach(id => {
      const el = document.getElementById(id); if (el && el.parentNode === rc) rc.appendChild(el);
    });
    rc.querySelectorAll('[data-kprev-disp]').forEach(el => { if (el.parentNode === rc) rc.appendChild(el); });
  }

  function updateMainButtons() {
    const b1 = document.getElementById('o3dOneTouchBtn');
    if (b1) {
      const working = pipeState !== 'idle' && pipeState !== 'done';
      b1.disabled = working;
      b1.textContent = working ? '⏳ Tòa nhà đang chạy quy trình tự động...' : '🚀 1 CHẠM LÀM HẾT (B4 → B5 → B6 → PREVIEW B7)';
    }
    const thB = document.getElementById('o3dThemeBtn');
    if (thB) thB.textContent = (THEMES[themeMode] || THEMES.pastel).name;
    const snB = document.getElementById('o3dSndBtn');
    if (snB) snB.textContent = sndOn ? '🔊' : '🔇';
  }

  function bindCanvasInteractions(cv) {
    cv.addEventListener('touchstart', (e) => {
      if (e.touches.length >= 2) {
        const d = Math.hypot(e.touches[1].clientX - e.touches[0].clientX, e.touches[1].clientY - e.touches[0].clientY);
        pointerState = { mode: 'pinch', dist: Math.max(10, d), origZ: cam.tZoom };
        e.preventDefault();
      } else if (e.touches.length === 1) {
        const t = e.touches[0];
        pointerState = { mode: 'tap', sx: t.clientX, sy: t.clientY, origTx: cam.tTx, origTy: cam.tTy, moved: false };
      }
    }, { passive: false });

    cv.addEventListener('touchmove', (e) => {
      if (!pointerState) return;
      if (pointerState.mode === 'pinch' && e.touches.length >= 2) {
        const d = Math.hypot(e.touches[1].clientX - e.touches[0].clientX, e.touches[1].clientY - e.touches[0].clientY);
        cam.tZoom = Math.max(0.85, Math.min(2.7, pointerState.origZ * (d / pointerState.dist)));
        e.preventDefault();
      } else if (e.touches.length === 1) {
        const t = e.touches[0], dx = t.clientX - pointerState.sx, dy = t.clientY - pointerState.sy;
        if (Math.hypot(dx, dy) > 8) {
          pointerState.moved = true;
          cam.tTx = Math.max(-280, Math.min(280, pointerState.origTx + dx * 1.4));
          cam.tTy = Math.max(-240, Math.min(240, pointerState.origTy + dy * 1.4));
          e.preventDefault();
        }
      }
    }, { passive: false });

    const handleTap = (clientX, clientY) => {
      const r = cv.getBoundingClientRect();
      const sx = (clientX - r.left) * (CW / Math.max(1, r.width));
      const sy = (clientY - r.top) * (CH / Math.max(1, r.height));
      const g = screenToIsoFloor(sx, sy);
      let hit = null;
      for (const rm of ROOMS) {
        if (g.gx >= rm.x1 && g.gx <= rm.x2 && g.gy >= rm.y1 && g.gy <= rm.y2) { hit = rm; break; }
      }
      if (hit) openRoomPopup(hit);
      else { zoomOutAll(); minimizeRoomPopup(); }
    };

    cv.addEventListener('touchend', (e) => {
      if (pointerState && !pointerState.moved && pointerState.mode === 'tap' && e.changedTouches[0]) {
        handleTap(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
      pointerState = null;
    });
    cv.addEventListener('click', (e) => {
      if (e.pointerType === 'touch') return;
      handleTap(e.clientX, e.clientY);
    });
  }

  function ensureRootUi() {
    hideOldTabsAndOffices();
    enforceStep3UncheckedDefault();
    if (document.getElementById('o3dRoot')) return;

    const root = document.createElement('div');
    root.id = 'o3dRoot';
    root.style.cssText = 'max-width:760px;margin:6px auto 8px;padding:9px;border-radius:16px;background:linear-gradient(135deg,#160d1e,#0f172a);border:2px solid #ff64a8;color:#fffdf7;';
    root.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;margin-bottom:7px;flex-wrap:wrap;">
        <b style="color:#f5ee9e;font-size:12.5px;">🏢 Tòa Nhà Agent 3D (Chạm Phòng Để Zoom)</b>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          <button type="button" id="o3dQcMiniPill" style="display:none;width:auto;margin:0;padding:4px 9px;border-radius:99px;background:#f59e0b;color:#160d1e;border:0;font-size:10.5px;font-weight:900;cursor:pointer;">🛡️ Mở QC</button>
          <button type="button" id="o3dZoomOutBtn" style="width:auto;margin:0;padding:4px 9px;border-radius:99px;background:#0284c7;color:#fff;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">🔍 Toàn cảnh</button>
          <button type="button" id="o3dThemeBtn" style="width:auto;margin:0;padding:4px 9px;border-radius:99px;background:#334155;color:#f5ee9e;border:1px solid #f4a7bb;font-size:10.5px;font-weight:800;cursor:pointer;"></button>
          <button type="button" id="o3dDemoBtn" style="width:auto;margin:0;padding:4px 8px;border-radius:99px;background:#334155;color:#7dd3fc;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">🎬</button>
          <button type="button" id="o3dSndBtn" style="width:auto;margin:0;padding:4px 8px;border-radius:99px;background:#059669;color:#fff;border:0;font-size:10.5px;font-weight:800;cursor:pointer;"></button>
        </div>
      </div>
      <canvas id="o3dCanvas" width="${CW}" height="${CH}" style="width:100%;max-height:380px;object-fit:contain;display:block;border-radius:12px;margin-bottom:7px;cursor:pointer;touch-action:pan-y;"></canvas>
      <div id="o3dFeed" style="padding:5px 8px;border-radius:9px;background:#070b14;border:1px solid #334155;color:#a7f3d0;font-family:monospace;font-size:10px;line-height:1.35;margin-bottom:7px;max-height:56px;overflow-y:auto;"></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button type="button" id="o3dOneTouchBtn" style="flex:1;min-width:200px;margin:0;padding:9px 12px;border-radius:11px;background:linear-gradient(135deg,#db2777,#7c3aed);color:#fffdf7;border:1.5px solid #f5ee9e;font-size:12.5px;font-weight:900;cursor:pointer;">🚀 1 CHẠM LÀM HẾT (B4 → B5 → B6 → PREVIEW B7)</button>
        <label style="display:inline-flex;align-items:center;gap:4px;margin:0;font-size:10.5px;color:#cbd5e1;cursor:pointer;"><input type="checkbox" id="o3dAuto1Chk" ${auto1On ? 'checked' : ''} style="width:14px;height:14px;margin:0;accent-color:#ff5ca8;" /><span>Bấm B4 tự chạy hết</span></label>
      </div>
      <div id="o3dPopupBar" style="display:none;justify-content:space-between;align-items:center;gap:6px;margin-top:8px;padding:7px 10px;border-radius:10px;background:#1e112a;border:1.5px solid #f5ee9e;">
        <b id="o3dPopupTitle" style="color:#f5ee9e;font-size:12px;"></b>
        <button type="button" id="o3dMinPopBtn" style="width:auto;margin:0;padding:5px 11px;border-radius:99px;background:#0284c7;color:#fff;border:0;font-size:11px;font-weight:900;cursor:pointer;">➖ Thu nhỏ xem 3D</button>
      </div>`;

    const anchor = document.getElementById('keoMainSyncBar') || document.getElementById('step1Card');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(root, anchor.nextSibling);
    else document.body.insertBefore(root, document.body.firstChild);

    bindCanvasInteractions(document.getElementById('o3dCanvas'));
    document.getElementById('o3dZoomOutBtn').onclick = () => { zoomOutAll(); minimizeRoomPopup(); };
    document.getElementById('o3dMinPopBtn').onclick = () => { zoomOutAll(); minimizeRoomPopup(); };
    document.getElementById('o3dOneTouchBtn').onclick = () => startOneTouchPipeline(false);
    document.getElementById('o3dThemeBtn').onclick = () => { themeMode = themeMode === 'pastel' ? 'neon' : 'pastel'; try { localStorage.setItem(THEME_KEY, themeMode); } catch {} updateMainButtons(); };
    document.getElementById('o3dSndBtn').onclick = () => { sndOn = !sndOn; try { localStorage.setItem(SND_KEY, sndOn ? '1' : '0'); } catch {} updateMainButtons(); };
    document.getElementById('o3dAuto1Chk').onchange = (e) => { auto1On = e.target.checked; try { localStorage.setItem(AUTO1_KEY, auto1On ? '1' : '0'); } catch {} };
    document.getElementById('o3dDemoBtn').onclick = () => {
      const phs = ['idea', 'audio_work', 'one_touch', 'qc_review', 'preview', 'exporting', 'exported'];
      demoStep = (demoStep + 1) % phs.length;
      runChoreography(phs[demoStep]);
    };
    document.getElementById('o3dQcMiniPill').onclick = () => {
      if (qcAlertData) showQcPopup(qcAlertData.title, qcAlertData.detail, qcAlertData.nextTab);
    };

    const b4 = findBtnByText('AI Quét Sâu Video') || findBtnByText('Lên 1 Kịch Bản Duy Nhất');
    if (b4 && b4.dataset.o3dB4 !== '1') {
      b4.dataset.o3dB4 = '1';
      b4.addEventListener('click', () => {
        if (!auto1On || pipeState !== 'idle' || Date.now() - lastB4ClickAt < 1500) return;
        setTimeout(() => { if (pipeState === 'idle') startOneTouchPipeline(true); }, 180);
      });
    }

    showOnlyTabContent(null);
    updateMainButtons();
    startCanvasLoop();
  }

  function tick() {
    ensureRootUi();
    startCanvasLoop();
    const s = readLiveState();
    tickPipeline(s);
    if (s.exDis && !exportRunning) { exportRunning = true; runChoreography('exporting'); }
    if (!s.exDis && exportRunning) {
      exportRunning = false;
      runChoreography('exported');
      playChime(true);
      showQcPopup('🎉 Đã Xuất Xong Video MP4!', 'Phòng Xuất đã hoàn tất render và báo cáo lên Ông Chủ!', 'export');
    }
    if (pipeState === 'idle') {
      if (s.dish && !lastSnap.dish) runChoreography('idea');
      if (s.vCnt > 0 && !(lastSnap.vCnt > 0)) runChoreography('audio_work');
    }
    if (openPopupTab === 'review') reorderStep7Center();
    lastSnap = s;
  }

  window.OFFICE_3D_STUDIO = {
    openRoom: (k) => openRoomPopup(findRoom(k)),
    minimize: minimizeRoomPopup,
    zoomOut: zoomOutAll,
    run1Touch: () => startOneTouchPipeline(false)
  };

  function boot() {
    ensureRootUi();
    setInterval(tick, 900);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') startCanvasLoop(); });
  }

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else boot();
})();