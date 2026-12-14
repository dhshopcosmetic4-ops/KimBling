/* keo-assistant.js — Kẹo V3.0 (lamvideomoi • Gemini 4 Live • AudioWorklet • Smart Patch Router • Sheet-First SSOT) */
(function () {
  'use strict';

  // Nếu muốn Safari xóa sạch bộ nhớ vẫn tự kéo lại Sheet, có thể điền link /exec mặc định vào đây:
  const DEFAULT_GAS_URL = '';
  const DEFAULT_SHEET_ID = '';

  const KEO_STORAGE_KEY = 'lamvideomoi_keo_memory_v1';
  const PIN_KEY = 'lamvideomoi_keo_pin_v1';
  const BACKUP_IDB_NAME = 'LamvideoKeoBackupDB';

  // Model chuẩn cập nhật 12/2026 (Free Tier AI Studio)
  const KEO_CHAT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen'];
  const KEO_LIVE_MODELS = ['gemini-4-live', 'gemini-3.8-live'];
  const LIVE_IDLE_TIMEOUT_MS = 25000;

  const APP_TECH_MAP = `[KIẾN TRÚC APP LAMVIDEOMOI]:
1) 5 Tab: tab1 (Video Thô & Chẩn đoán lỗi vật lý chưa cắt + 4 Chế độ mẫu + Nút A->Z), tab2 (Nhạc TikTok/FB & Mẫu lưu), tab3 (Kho Skill Bong Bóng Skills_33), tab4 (Editor Preview 9:16 + SafeBox + EDL + Back), tab5 (Xuất MP4 1080x1920 Mediabunny WebCodecs -> Share vào Ảnh iPhone).
2) Vùng An Toàn Kép (SafeBox 1080x1920): X:120..900 (rộng max 780px), Y:270..1240 (chừa 35% đáy cho Caption FB Reels & TikTok). Phụ đề đặt ở Y:980..1230.
3) Mọi ô nhập iPhone >= 16px. Tất cả xử lý nặng dùng WakeLock + Đếm ngược.
4) Skill là Bong Bóng ES Module cô lập (Shadow DOM + AbortController), lưu 1 dòng = 1 tệp nén Gzip <=45k/ô trên Sheet Skills_33.`;

  const DEEP_KWS = ['kiểm tra', 'xung đột', 'đá nhau', 'trùng', 'luật', 'gu', 'kiến nghị', 'phân tích', 'lỗi', 'nâng cấp', 'patch', 'skill'];
  const KNOWN_HOOKS = ['APP_HUB', 'operateControl', 'mountBubbleSkill', 'renderFrameToCanvas', 'startExport1080p', 'runAiDirectorAtoZ', 'diagnoseRawVideos', 'WebSocket', 'fetch', 'AudioContext'];
  const KNOWN_DOMS = ['appRoot', 'previewCanvas', 'elasticSkillDock', 'edlTableBody', 'gapReportCard', 'lockOverlay'];

  const DEFAULT_MEMORY = {
    version: 5,
    updatedAt: '',
    bossTaste: {
      styleRule: 'Chỉnh chu, chữ gọn 1-2 dòng nằm trong SafeBox Kép (TikTok & FB), ưu tiên màu tương phản dễ đọc',
      hookRule: '0.5s đầu phải chuyển động, Hook 3-4s từ cảnh đẹp/sáng nhất',
      audioRule: 'Giọng nói -14 LUFS là chính, nhạc nền -16dB đến -22dB (Auto-Ducking), nối cắt êm 20ms'
    },
    teachingRules: [
      'Không tự ý cắt ghép video thô trước khi chẩn đoán ánh sáng, độ nét và ám vàng.',
      'Phụ đề tuyệt đối không vượt xuống vùng 35% đáy (Y > 1240 trên khung 1080x1920).'
    ],
    appPatches: [],
    lastTitlesPack: null
  };

  let keoMem = loadLocalMemory();
  let chatHistory = [];
  let isPopupOpen = false;
  let activeProjectorTab = 'controls';
  let liveWs = null, liveActive = false, liveAudioCtx = null, liveMicStream = null, liveWorkletNode = null, liveScriptNode = null;
  let livePlayCtx = null, liveNextPlayTime = 0, liveModelIdx = 0, liveKeyIdx = 0, liveResumeHandle = '';
  let liveInTranscript = '', liveOutTranscript = '', liveInCommitted = false;
  let liveLastActivityAt = 0, liveIdleTimer = null, livePendingGoodbye = false, liveGoodbyeTimer = null;
  let hasSyncedFromSheet = false, tingAudioCtx = null, toastHideTimer = null, lastSyncSource = 'khởi tạo';

  const executedJsPatchIds = new Set(), executedJsCodeMap = {}, activeJsCleanups = {}, patchRuntimeErrors = {}, customToolRegistry = new Map();

  function getHub() { return window.APP_HUB || null; }
  function getKeoPin() { try { const p = localStorage.getItem(PIN_KEY); return p !== null && p !== '' ? p : '0'; } catch { return '0'; } }
  function requirePinGuard(actionDesc) {
    const curPin = getKeoPin();
    const entered = prompt(`🔒 Nhập mã PIN (mặc định: 0) để xác nhận ${actionDesc}:`);
    if (entered === null) return false;
    if (String(entered).trim() !== curPin) { alert('❌ Sai mã PIN — đã hủy!'); return false; }
    return true;
  }

  /* ============================================================================
     1. BACKUP URL SHEET TRONG INDEXEDDB (CHỐNG SAFARI XÓA LOCALSTORAGE)
     ============================================================================ */
  function openUrlBackupDb() {
    return new Promise((resolve) => {
      try {
        if (!window.indexedDB) return resolve(null);
        const req = indexedDB.open(BACKUP_IDB_NAME, 1);
        req.onupgradeneeded = () => { try { req.result.createObjectStore('cfg'); } catch {} };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }
  async function saveSheetBackupCfg(gasUrl, sheetId) {
    if (!gasUrl) return;
    const db = await openUrlBackupDb(); if (!db) return;
    try { db.transaction('cfg', 'readwrite').objectStore('cfg').put({ gasUrl, sheetId: sheetId || '' }, 'sheet'); } catch {}
  }
  async function readSheetBackupCfg() {
    const db = await openUrlBackupDb(); if (!db) return null;
    return new Promise((resolve) => {
      try {
        const req = db.transaction('cfg', 'readonly').objectStore('cfg').get('sheet');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }
  async function resolveSheetConfigSafe() {
    const hub = getHub();
    const cur = hub ? hub.getSheetConfig() : { sheetUrl: '', sheetId: '' };
    if (cur && cur.sheetUrl) {
      saveSheetBackupCfg(cur.sheetUrl, cur.sheetId);
      return { gasUrl: cur.sheetUrl, sheetId: cur.sheetId || '' };
    }
    const bk = await readSheetBackupCfg();
    const gasUrl = (bk && bk.gasUrl) || DEFAULT_GAS_URL;
    const sheetId = (bk && bk.sheetId) || DEFAULT_SHEET_ID;
    if (gasUrl) {
      const gInp = document.getElementById('inpGasUrl');
      if (gInp && !gInp.value) { gInp.value = gasUrl; gInp.dispatchEvent(new Event('input')); }
      const sInp = document.getElementById('inpSheetUrl');
      if (sInp && sheetId && !sInp.value) { sInp.value = sheetId; sInp.dispatchEvent(new Event('input')); }
    }
    return { gasUrl, sheetId };
  }

  function loadLocalMemory() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEO_STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          ...DEFAULT_MEMORY,
          ...raw,
          bossTaste: { ...DEFAULT_MEMORY.bossTaste, ...(raw.bossTaste || {}) },
          teachingRules: Array.isArray(raw.teachingRules) && raw.teachingRules.length ? raw.teachingRules : [...DEFAULT_MEMORY.teachingRules],
          appPatches: Array.isArray(raw.appPatches) ? raw.appPatches : []
        };
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_MEMORY));
  }

  function saveLocalMemory() {
    keoMem.updatedAt = new Date().toISOString();
    try { localStorage.setItem(KEO_STORAGE_KEY, JSON.stringify(keoMem)); return true; } catch { return false; }
  }

  /* ============================================================================
     2. ÂM THANH TING-TING & THÔNG BÁO
     ============================================================================ */
  function playTingTing() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!tingAudioCtx) tingAudioCtx = new AC();
      if (tingAudioCtx.state === 'suspended') tingAudioCtx.resume().catch(() => {});
      const now = tingAudioCtx.currentTime;
      [1318.5, 1760].forEach((freq, i) => {
        const osc = tingAudioCtx.createOscillator(), g = tingAudioCtx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now + i * 0.11);
        g.gain.setValueAtTime(0.001, now + i * 0.11);
        g.gain.linearRampToValueAtTime(0.16, now + i * 0.11 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.25);
        osc.connect(g); g.connect(tingAudioCtx.destination);
        osc.start(now + i * 0.11); osc.stop(now + i * 0.11 + 0.28);
      });
    } catch {}
  }

  function notifyBoss(title, detail = '', opts = {}) {
    if (!opts.silentSound) playTingTing();
    setKeoStatus(`${title}${detail ? ' — ' + detail : ''}`);
    getHub()?.log?.('AI', `${title}${detail ? ': ' + detail : ''}`);
    let toast = document.getElementById('keoToastAlert');
    if (!toast) {
      toast = document.createElement('div'); toast.id = 'keoToastAlert';
      toast.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:99999;width:calc(100% - 24px);max-width:440px;background:linear-gradient(135deg,#1e112a,#0f172a);color:#fffdf7;border:2px solid #f5ee9e;border-radius:14px;padding:10px 12px;box-shadow:0 14px 36px rgba(236,72,153,.45);display:none;font-size:12.5px;cursor:pointer';
      toast.onclick = () => { toast.style.display = 'none'; window.KEO_ASSISTANT.open(); };
      document.body.appendChild(toast);
    }
    toast.innerHTML = `<b style="color:#f5ee9e;">${String(title).replace(/</g, '&lt;')}</b>${detail ? `<div style="margin-top:3px;color:#e2e8f0;">${String(detail).replace(/</g, '&lt;')}</div>` : ''}`;
    toast.style.display = 'block';
    clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(() => { if (toast) toast.style.display = 'none'; }, opts.durationMs || 4500);
    if (opts.logChat) appendChatMsg('keo', `🔔 **${title}**${detail ? '\n' + detail : ''}`);
  }

  /* ============================================================================
     3. SHEET-FIRST SSOT (keoLoad / keoOp / keoSave) + ĐẨY SKILL VÀO SKILLS_33
     ============================================================================ */
  function applyRemoteSheetData(rem) {
    if (!rem || typeof rem !== 'object') return;
    keoMem = {
      ...keoMem, ...rem,
      bossTaste: { ...DEFAULT_MEMORY.bossTaste, ...(rem.bossTaste || {}) },
      teachingRules: Array.isArray(rem.teachingRules) ? rem.teachingRules : [],
      appPatches: (Array.isArray(rem.appPatches) ? rem.appPatches : []).map(p => (p && p.action === 'run_js' ? { ...p, _trustedManual: true } : p))
    };
    saveLocalMemory();
  }

  async function syncKeoFromSheet(silent = true) {
    const { gasUrl, sheetId } = await resolveSheetConfigSafe();
    if (!gasUrl) { if (!silent) setKeoStatus('⚠️ Chưa nhập URL Apps Script (.../exec).'); return false; }
    try {
      const sep = gasUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${gasUrl}${sep}action=keoLoad&sheetId=${encodeURIComponent(sheetId || '')}&_t=${Date.now()}`);
      const json = await res.json().catch(() => null);
      if (json?.ok && json.data) {
        hasSyncedFromSheet = true;
        applyRemoteSheetData(json.data);
        applyAllKeoPatches('Sheet KeoTroLy');
        if (!silent) notifyBoss('☁️ Kẹo đã đồng bộ Sheet!', `${keoMem.teachingRules.length} luật • ${keoMem.appPatches.length} patch.`);
        return true;
      }
      if (json?.ok && json.data === null) hasSyncedFromSheet = true;
    } catch {}
    if (!silent) setKeoStatus('💾 Chưa nối được Sheet — giữ bản trên máy.');
    return false;
  }

  async function sendKeoOpToSheet(op, payload = {}) {
    saveLocalMemory();
    const { gasUrl, sheetId } = await resolveSheetConfigSafe();
    if (!gasUrl) return false;
    try {
      const res = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'keoOp', sheetId: sheetId || '', op, payload, fallbackData: hasSyncedFromSheet ? null : keoMem })
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && json.data) {
        hasSyncedFromSheet = true;
        applyRemoteSheetData(json.data);
        applyAllKeoPatches('Sheet KeoTroLy');
        setKeoStatus('☁️ Đã lưu chắc chắn lên Sheet!');
        return true;
      }
    } catch (e) { setKeoStatus('⚠️ Lỗi lưu Sheet: ' + e.message); }
    return false;
  }

  // Hỗ trợ Kẹo đẩy thẳng Skill Bong Bóng vào tab Skills_33 của aiediter.html
  async function uint8ToB64(b) { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }
  async function saveBubbleSkillFromKeo(codeText) {
    const hub = getHub();
    if (!hub) throw new Error('Không tìm thấy APP_HUB');
    // Kiểm tra cú pháp bằng Meriyah nếu có mạng
    if (navigator.onLine) {
      const meriyah = await import('https://cdn.jsdelivr.net/npm/meriyah/+esm');
      meriyah.parseModule(codeText, { next: true, loc: true });
    }
    let meta = { id: 'skill_' + Date.now(), name: 'Skill Mới', gpuStage: 'overlay_text', keywords: '' };
    const m = codeText.match(/export\s+const\s+BUBBLE_META\s*=\s*(\{[\s\S]*?\})/);
    if (m) meta = { ...meta, ...Function(`"use strict";return (${m[1]})`)() };

    const st = hub.getState();
    st.skillsCatalog = st.skillsCatalog.filter(x => x.id !== meta.id);
    st.skillsCatalog.push({ ...meta, code: codeText });

    const { gasUrl, sheetId } = await resolveSheetConfigSafe();
    let savedSheet = false;
    if (gasUrl) {
      const buf = new Uint8Array(await new Response(new Blob([codeText]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
      const b64 = await uint8ToB64(buf);
      const shaBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeText));
      const sha = Array.from(new Uint8Array(shaBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
      const chunks = []; for (let i = 0; i < b64.length; i += 45000) chunks.push(b64.slice(i, i + 45000));
      const res = await fetch(gasUrl, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'upsert_skill', sheetId, skill: { ...meta, sha256: sha, encoding: 'gzip+b64', chunks } })
      });
      const j = await res.json().catch(() => null);
      savedSheet = !!(j && j.ok);
    }
    // Tự động lắp thử luôn cho xem
    await hub.mountSkill(meta.id, 'Từ Kẹo');
    return { ok: true, id: meta.id, name: meta.name, savedSheet };
  }

  /* ============================================================================
     4. THỰC THI PATCH + SOI TRÙNG CODE + THẨM ĐỊNH LUẬT
     ============================================================================ */
  function resetPatchRuntime(pId) {
    if (activeJsCleanups[pId]) { try { activeJsCleanups[pId](); } catch {} delete activeJsCleanups[pId]; }
    executedJsPatchIds.delete(pId); delete executedJsCodeMap[pId]; delete patchRuntimeErrors[pId];
  }

  function applyAllKeoPatches(sourceLabel = '') {
    if (sourceLabel) lastSyncSource = sourceLabel;
    const activeCss = new Set(), activeJs = new Set();
    for (const p of (keoMem.appPatches || [])) {
      if (!p || !p.id) continue;
      if (p.enabled === false) { if (p.action === 'run_js') resetPatchRuntime(p.id); continue; }
      if (p.action === 'add_css') {
        const css = String(p.css || p.value || '').trim();
        if (css) {
          activeCss.add(p.id);
          let st = document.querySelector(`style[data-keo-css="${p.id}"]`);
          if (!st) { st = document.createElement('style'); st.dataset.keoCss = p.id; document.head.appendChild(st); }
          if (st.textContent !== css) st.textContent = css;
        }
      } else if (p.action === 'run_js' && p._trustedManual) {
        const code = String(p.code || p.value || '').trim();
        if (executedJsPatchIds.has(p.id) && executedJsCodeMap[p.id] !== code) resetPatchRuntime(p.id);
        activeJs.add(p.id);
        if (!executedJsPatchIds.has(p.id) && code) {
          executedJsPatchIds.add(p.id); executedJsCodeMap[p.id] = code;
          try {
            const fn = new Function('ctx', code);
            const cl = fn({ patch: p, hub: getHub(), keo: window.KEO_ASSISTANT, mem: keoMem, notify: notifyBoss, registerTool: (d, h) => window.KEO_ASSISTANT.registerTool(d, h) });
            if (typeof cl === 'function') activeJsCleanups[p.id] = cl;
            delete patchRuntimeErrors[p.id];
          } catch (e) { patchRuntimeErrors[p.id] = e.message; }
        }
      }
    }
    document.querySelectorAll('style[data-keo-css]').forEach(el => { if (!activeCss.has(el.dataset.keoCss)) el.remove(); });
    Array.from(executedJsPatchIds).forEach(id => { if (!activeJs.has(id)) resetPatchRuntime(id); });
    if (isPopupOpen) renderProjector();
  }

  function analyzePatchesFingerprint() {
    const hookOwners = {};
    const list = (keoMem.appPatches || []).map((p, idx) => {
      const code = String(p.code || p.css || '');
      const hooks = KNOWN_HOOKS.filter(h => code.includes(h));
      if (p.enabled !== false) hooks.forEach(h => { (hookOwners[h] ||= []).push({ id: p.id, name: p.name }); });
      return { order: idx + 1, id: p.id, name: p.name, enabled: p.enabled !== false, action: p.action, hooks };
    });
    const collisions = {};
    Object.entries(hookOwners).forEach(([h, arr]) => { if (arr.length > 1) collisions[h] = arr; });
    return { list, collisions };
  }

  async function callKeoRestSmart(payload, preferModels = KEO_CHAT_MODELS) {
    const hub = getHub(), keys = hub ? hub.getGeminiKeys() : [];
    if (!keys.length) throw new Error('Chưa nhập Gemini API Key!');
    let lastErr = null;
    for (const model of preferModels) {
      for (let i = 0; i < keys.length; i++) {
        setKeoStatus(`🤖 Kẹo xử lý (${model} • Key ${i + 1}/${keys.length})...`);
        const ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 35000);
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': keys[i] },
            signal: ctrl.signal,
            body: JSON.stringify(payload)
          });
          clearTimeout(tm);
          const data = await res.json().catch(() => ({}));
          if (res.ok) return { data, modelUsed: model };
          lastErr = new Error(`${model}: ${data?.error?.message || res.status}`);
        } catch (e) { clearTimeout(tm); lastErr = e; }
      }
    }
    throw lastErr || new Error('Tất cả Key đang quá tải.');
  }

  async function callBrainAi(prompt) {
    const { data, modelUsed } = await callKeoRestSmart({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
    }, ['gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite']);
    const raw = String(data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    const i0 = raw.indexOf('{'), i1 = raw.lastIndexOf('}');
    return { parsed: JSON.parse(i0 >= 0 && i1 > i0 ? raw.slice(i0, i1 + 1) : raw), modelUsed };
  }

  async function applyEvaluatedRuleFlow(rawTxt) {
    const clean = String(rawTxt || '').trim(); if (!clean) return { ok: false, error: 'Thiếu nội dung luật!' };
    const rules = keoMem.teachingRules || [];
    const prompt = `${APP_TECH_MAP}\nLUẬT HIỆN CÓ:\n${rules.map((r, i) => `#${i + 1}: ${r}`).join('\n') || '(Trống)'}\n\nLUẬT MỚI: "${clean}"\nSoi xem có TRÙNG (DUPLICATE), ĐÁ NHAU (CONFLICT), HẠI KỸ THUẬT (TECH_RISK) hay SẠCH (OK). Trả JSON: {"verdict":"OK|DUPLICATE|CONFLICT|TECH_RISK","cleanRule":"...","explanation":"...","mergedSuggestion":"..."}`;
    const { parsed, modelUsed } = await callBrainAi(prompt);
    const v = String(parsed.verdict || 'OK').toUpperCase();
    if (v === 'OK') {
      const fr = String(parsed.cleanRule || clean).trim();
      if (!rules.includes(fr)) rules.push(fr);
      keoMem.teachingRules = rules;
      const savedOk = await sendKeoOpToSheet('addRule', { rule: fr });
      notifyBoss(savedOk ? '☁️ Đã lưu luật sạch lên Sheet!' : '💾 Đã lưu luật trên máy', `${fr} (${modelUsed})`, { logChat: true });
      return { ok: true, verdict: 'OK', savedRule: fr, savedToSheet: savedOk };
    }
    appendChatMsg('sys', `⚠️ Luật bị chặn (${v}): ${parsed.explanation}\n💡 Đề xuất: ${parsed.mergedSuggestion || clean}`);
    if (confirm(`⚠️ Phát hiện ${v}: ${parsed.explanation}\n\nBấm OK để gộp/lưu theo đề xuất:\n"${parsed.mergedSuggestion || clean}"`)) {
      const fr = String(parsed.mergedSuggestion || clean).trim();
      if (!rules.includes(fr)) rules.push(fr);
      keoMem.teachingRules = rules;
      await sendKeoOpToSheet('addRule', { rule: fr });
      notifyBoss('✅ Đã gộp & lưu luật!', fr);
      return { ok: true, merged: true };
    }
    return { ok: false, blocked: true, verdict: v, explanation: parsed.explanation };
  }

  async function runFullAudit(focusId = null) {
    const fp = analyzePatchesFingerprint();
    const prompt = `${APP_TECH_MAP}\n${focusId ? `Vừa nạp Patch "${focusId}". ` : ''}Hãy kiểm tra Luật (${keoMem.teachingRules.length}): ${JSON.stringify(keoMem.teachingRules)} và Patch: ${JSON.stringify(fp.list)} cùng hàm va chạm: ${JSON.stringify(fp.collisions)}.\nTrả JSON Tiếng Việt: {"healthScore":95,"summary":"...","safeToDisablePatches":[{"patchId":"...","reason":"..."}],"devReport":"..."}`;
    const { parsed, modelUsed } = await callBrainAi(prompt);
    const msg = `🩺 Điểm sạch: ${parsed.healthScore || 95}/100 (${modelUsed})\n• ${parsed.summary || ''}${parsed.devReport ? '\n• Kiến nghị Dev: ' + parsed.devReport : ''}`;
    appendChatMsg('keo', msg);
    notifyBoss(`🩺 Khám hệ thống: ${parsed.healthScore || 95}/100`, parsed.summary || '');
    return { ok: true, ...parsed };
  }

  /* ============================================================================
     5. CÔNG CỤ ĐIỀU KHIỂN TOÀN BỘ NGÔI NHÀ (TOOL DECLARATIONS CHO GEMINI 4 LIVE & CHAT)
     ============================================================================ */
  const CORE_TOOLS = [
    { name: 'list_ui_controls', description: 'Liệt kê toàn bộ nút bấm, ô nhập, thanh trượt đang có trên màn hình (gồm cả Skill Bong Bóng).', parameters: { type: 'OBJECT', properties: {} } },
    { name: 'operate_control', description: 'Bấm nút hoặc chỉnh giá trị bất kỳ phần tử nào trên web theo id.', parameters: { type: 'OBJECT', properties: { id: { type: 'STRING' }, value: { type: 'STRING' } }, required: ['id'] } },
    { name: 'switch_tab', description: 'Chuyển tab: tab1 (Video Thô), tab2 (Nhạc & Mẫu), tab3 (33 Skill), tab4 (Editor), tab5 (Xuất 1080p).', parameters: { type: 'OBJECT', properties: { tabId: { type: 'STRING' } }, required: ['tabId'] } },
    { name: 'set_build_mode', description: 'Chọn 1 trong 4 chế độ dựng ngay từ đầu: new_sample | saved_sample | remix_saved | auto_create.', parameters: { type: 'OBJECT', properties: { mode: { type: 'STRING' } }, required: ['mode'] } },
    { name: 'search_and_mount_skill', description: 'Tìm và lắp ngay 1 Skill Bong Bóng vào Editor.', parameters: { type: 'OBJECT', properties: { query: { type: 'STRING' }, targetScene: { type: 'STRING' } }, required: ['query'] } },
    { name: 'edit_scene_edl', description: 'Sửa phụ đề hoặc mốc giây của 1 cảnh (1-based) trên bảng EDL.', parameters: { type: 'OBJECT', properties: { sceneIndex: { type: 'INTEGER' }, subtitle: { type: 'STRING' }, inMs: { type: 'INTEGER' }, outMs: { type: 'INTEGER' } }, required: ['sceneIndex'] } },
    { name: 'capture_fresh_view', description: 'Chụp khung Preview hiện tại gửi lên để Kẹo nhìn trực tiếp.', parameters: { type: 'OBJECT', properties: { sec: { type: 'NUMBER' } } } },
    { name: 'smart_teach_and_audit_rule', description: 'Thẩm định & lưu luật/gu mới vào Sheet KeoTroLy.', parameters: { type: 'OBJECT', properties: { instructionText: { type: 'STRING' } }, required: ['instructionText'] } },
    { name: 'audit_rules_and_patches', description: 'Soi trùng code Patch và luật, xuất kiến nghị cho Dev.', parameters: { type: 'OBJECT', properties: {} } },
    { name: 'end_live_session', description: 'Tắt mic Gemini Live khi người dùng tạm biệt.', parameters: { type: 'OBJECT', properties: {} } }
  ];

  function getAllTools() { return [...CORE_TOOLS, ...Array.from(customToolRegistry.values()).map(x => x.declaration)]; }

  async function executeTool(name, args = {}) {
    const hub = getHub();
    if (!hub) return { ok: false, error: 'APP_HUB chưa sẵn sàng' };
    if (customToolRegistry.has(name)) {
      return await customToolRegistry.get(name).handler(args, { hub, keo: window.KEO_ASSISTANT, mem: keoMem, notify: notifyBoss });
    }
    if (name === 'end_live_session') {
      livePendingGoodbye = true;
      clearTimeout(liveGoodbyeTimer);
      liveGoodbyeTimer = setTimeout(() => { if (liveActive) stopGeminiLive(false, '👋 Kẹo đã tự tắt Mic!'); }, 2200);
      return { ok: true };
    }
    if (name === 'list_ui_controls') return { ok: true, controls: hub.listControls() };
    if (name === 'operate_control') return hub.operateControl(args.id, args.value);
    if (name === 'switch_tab') { hub.switchTab(args.tabId); return { ok: true, tabId: args.tabId }; }
    if (name === 'set_build_mode') { return hub.operateControl(`mode_${args.mode}`); }
    if (name === 'search_and_mount_skill') {
      const q = String(args.query || '').toLowerCase();
      const catalog = hub.getState().skillsCatalog || [];
      const hit = catalog.find(s => (s.name + ' ' + s.id + ' ' + (s.keywords || '')).toLowerCase().includes(q));
      if (!hit) return { ok: false, error: `Không tìm thấy skill khớp "${args.query}"`, available: catalog.map(s => s.id) };
      hub.switchTab('tab4');
      await hub.mountSkill(hit.id, args.targetScene || 'Cảnh 1');
      return { ok: true, mounted: hit.id, name: hit.name };
    }
    if (name === 'edit_scene_edl') {
      const st = hub.getState();
      const idx = Math.max(0, (parseInt(args.sceneIndex, 10) || 1) - 1);
      if (!st.edl[idx]) return { ok: false, error: 'Không có cảnh số ' + args.sceneIndex };
      if (args.subtitle !== undefined) st.edl[idx].subtitle = args.subtitle;
      if (args.inMs !== undefined) st.edl[idx].inMs = Number(args.inMs);
      if (args.outMs !== undefined) st.edl[idx].outMs = Number(args.outMs);
      await hub.seekAndPreview(0);
      return { ok: true, scene: st.edl[idx] };
    }
    if (name === 'capture_fresh_view') {
      if (args.sec !== undefined) await hub.seekAndPreview(args.sec);
      const snap = hub.capturePreviewDataUrl(270, 480);
      if (liveActive && liveWs?.readyState === WebSocket.OPEN && snap) {
        // CHUẨN GEMINI 4 LIVE: Gửi ảnh qua realtimeInput.video (KHÔNG dùng mediaChunks!)
        liveWs.send(JSON.stringify({ realtimeInput: { video: { mimeType: 'image/jpeg', data: snap.split(',')[1] } } }));
      }
      return { ok: true, captured: !!snap };
    }
    if (name === 'smart_teach_and_audit_rule') return await applyEvaluatedRuleFlow(args.instructionText);
    if (name === 'audit_rules_and_patches') return await runFullAudit();
    return { ok: false, error: 'Không rõ lệnh: ' + name };
  }

  function buildSystemInstruction() {
    const hub = getHub();
    const st = hub ? hub.getState() : {};
    const ctrls = hub ? hub.listControls().slice(0, 30) : [];
    return `Bạn là KẸO — Trợ lý AI điều khiển toàn năng cho app "lamvideomoi". Luôn trả lời bằng TIẾNG VIỆT CÓ DẤU ngắn gọn, thân thiện.
${APP_TECH_MAP}
TRẠNG THÁI HIỆN TẠI:
- Chế độ: ${st.mode || 'auto_create'} | Video thô: ${(st.rawVideos || []).length} | Cảnh EDL: ${(st.edl || []).length}
- Skill trong kho: ${(st.skillsCatalog || []).map(s => `${s.id}(${s.name})`).join(', ')}
- Skill đang lắp: ${st.mountedBubbles ? Array.from(st.mountedBubbles.keys()).join(', ') : 'Chưa lắp'}
- Các nút điều khiển sẵn sàng: ${JSON.stringify(ctrls)}
- Luật đã học: ${JSON.stringify(keoMem.teachingRules)}
QUY TẮC: Khi người dùng yêu cầu bấm bất kỳ nút nào, đổi chế độ, chuyển tab, chỉnh slider trong Skill, hoặc dạy luật mới -> GỌI NGAY TOOL TƯƠNG ỨNG.`;
  }

  /* ============================================================================
     6. GEMINI 4 LIVE WEBSOCKET + AUDIOWORKLET MIC (CHUẨN 12/2026)
     ============================================================================ */
  const MIC_WORKLET_CODE = `
    class KeoMicProcessor extends AudioWorkletProcessor {
      process(inputs) {
        const inp = inputs[0];
        if (!inp || !inp[0]) return true;
        const f = inp[0];
        let sq = 0;
        for (let i = 0; i < f.length; i += 4) sq += f[i] * f[i];
        const rms = Math.sqrt(sq / (f.length / 4));
        const ratio = sampleRate / 16000;
        const outLen = Math.max(1, Math.round(f.length / ratio));
        const pcm = new Int16Array(outLen);
        for (let o = 0; o < outLen; o++) {
          const idx = Math.min(f.length - 1, Math.round(o * ratio));
          const s = Math.max(-1, Math.min(1, f[idx]));
          pcm[o] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }
        this.port.postMessage({ rms, buffer: pcm.buffer }, [pcm.buffer]);
        return true;
      }
    }
    registerProcessor('keo-mic-worklet', KeoMicProcessor);
  `;

  function bufToB64(buf) { const bytes = new Uint8Array(buf); let bin = ''; for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return btoa(bin); }
  function b64ToInt16(b64) { const bin = atob(b64), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new Int16Array(bytes.buffer); }
  function playPcm24k(b64) {
    try {
      if (!livePlayCtx) livePlayCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (livePlayCtx.state === 'suspended') livePlayCtx.resume().catch(() => {});
      const pcm = b64ToInt16(b64); if (!pcm.length) return;
      const buf = livePlayCtx.createBuffer(1, pcm.length, 24000), ch = buf.getChannelData(0);
      for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 32768;
      const src = livePlayCtx.createBufferSource(); src.buffer = buf; src.connect(livePlayCtx.destination);
      const now = livePlayCtx.currentTime; if (liveNextPlayTime < now) liveNextPlayTime = now + 0.02;
      src.start(liveNextPlayTime); liveNextPlayTime += buf.duration;
    } catch {}
  }
  function isGoodbyePhrase(t) { let s = String(t || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch {} return /\b(tam biet|bye|ngat di|tat mic|tat live|ngung di)\b/.test(s.replace(/đ/g, 'd')); }
  function flushLiveText() {
    if (liveInTranscript.trim() && !liveInCommitted) { appendChatMsg('user', `🎙️ ${liveInTranscript.trim()}`); liveInCommitted = true; }
    if (liveOutTranscript.trim()) appendChatMsg('keo', liveOutTranscript.trim());
    liveInTranscript = ''; liveOutTranscript = ''; liveInCommitted = false;
  }

  async function startGeminiLive() {
    const hub = getHub(), keys = hub ? hub.getGeminiKeys() : [];
    if (!keys.length) return appendChatMsg('sys', '⚠️ Chưa nhập Gemini API Key ở mục ⚙️ API Key & Kho!');
    const btn = document.getElementById('keoLiveBtn'); btn.textContent = '⏳ Kết nối Gemini 4 Live...'; btn.disabled = true;

    try {
      if (!livePlayCtx) livePlayCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (livePlayCtx.state === 'suspended') await livePlayCtx.resume();
      liveMicStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      liveAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (liveAudioCtx.state === 'suspended') await liveAudioCtx.resume();

      const key = keys[liveKeyIdx % keys.length], modelName = KEO_LIVE_MODELS[liveModelIdx % KEO_LIVE_MODELS.length];
      liveInTranscript = ''; liveOutTranscript = ''; liveInCommitted = false; livePendingGoodbye = false;
      liveWs = new WebSocket(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(key)}`);

      let setupDone = false;
      liveWs.onopen = () => {
        setKeoStatus(`🔗 Đang bắt tay ${modelName}...`);
        const setupObj = {
          model: `models/${modelName}`,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } }
          },
          systemInstruction: { parts: [{ text: buildSystemInstruction() }] },
          tools: [{ functionDeclarations: getAllTools() }],
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        };
        if (liveResumeHandle) setupObj.sessionResumption = { handle: liveResumeHandle };
        else setupObj.sessionResumption = {};
        liveWs.send(JSON.stringify({ setup: setupObj }));
      };

      liveWs.onmessage = async (ev) => {
        let msg = null;
        try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : await ev.data.text()); } catch { return; }

        if (msg.sessionResumptionUpdate?.newHandle) liveResumeHandle = msg.sessionResumptionUpdate.newHandle;

        if (msg.setupComplete) {
          setupDone = true; liveActive = true; liveLastActivityAt = Date.now();
          btn.disabled = false; btn.className = 'keo-live-btn on';
          document.getElementById('btnAiLive')?.classList.add('connected');
          setKeoStatus(`🎙️ ${modelName} sẵn sàng (25s im lặng tự tắt)`);
          await startMicPipeline();
          if (document.getElementById('keoSendVisionChk')?.checked) {
            const snap = hub.capturePreviewDataUrl(270, 480);
            if (snap) liveWs.send(JSON.stringify({ realtimeInput: { video: { mimeType: 'image/jpeg', data: snap.split(',')[1] } } }));
          }
          return;
        }

        if (msg.toolCall?.functionCalls?.length) {
          liveLastActivityAt = Date.now();
          const responses = [];
          for (const fc of msg.toolCall.functionCalls) {
            appendChatMsg('sys', `⚡ Kẹo thực thi: ${fc.name}`);
            responses.push({ id: fc.id, name: fc.name, response: { result: await executeTool(fc.name, fc.args || {}) } });
          }
          if (liveWs?.readyState === WebSocket.OPEN) liveWs.send(JSON.stringify({ toolResponse: { functionResponses: responses } }));
        }

        const sc = msg.serverContent;
        if (sc) {
          if (sc.interrupted) { liveNextPlayTime = 0; flushLiveText(); }
          if (sc.inputTranscription?.text) {
            liveLastActivityAt = Date.now();
            liveInTranscript += sc.inputTranscription.text;
            setKeoStatus(`🗣️ Bạn: ${liveInTranscript.trim()}`);
            if (isGoodbyePhrase(liveInTranscript)) livePendingGoodbye = true;
          }
          if (sc.outputTranscription?.text) {
            liveLastActivityAt = Date.now();
            if (liveInTranscript.trim() && !liveInCommitted) { appendChatMsg('user', `🎙️ ${liveInTranscript.trim()}`); liveInCommitted = true; }
            liveOutTranscript += sc.outputTranscription.text;
            setKeoStatus(`🍬 Kẹo: ${liveOutTranscript.trim()}`);
          }
          if (sc.modelTurn?.parts) {
            liveLastActivityAt = Date.now();
            for (const p of sc.modelTurn.parts) {
              if (p.inlineData?.data && String(p.inlineData.mimeType || '').startsWith('audio/')) playPcm24k(p.inlineData.data);
            }
          }
          if (sc.turnComplete) {
            flushLiveText();
            if (livePendingGoodbye) setTimeout(() => { if (liveActive) stopGeminiLive(false, '👋 Kẹo đã tạm biệt!'); }, 900);
          }
        }
      };

      liveWs.onclose = (ev) => {
        flushLiveText();
        const wasReady = setupDone;
        stopGeminiLive(true);
        if (!wasReady) {
          liveKeyIdx++; if (liveKeyIdx >= keys.length) { liveKeyIdx = 0; liveModelIdx++; }
          appendChatMsg('sys', `⚠️ Live đóng (${ev.code}). Đã xoay Key/Model dự phòng — bấm bật lại hoặc dùng Chat.`);
        } else appendChatMsg('sys', '🔇 Đã tắt Mic Live.');
      };
    } catch (e) {
      stopGeminiLive(true);
      appendChatMsg('sys', '❌ Không mở được Mic: ' + e.message);
    } finally { btn.disabled = false; }
  }

  async function startMicPipeline() {
    const src = liveAudioCtx.createMediaStreamSource(liveMicStream);
    let usedWorklet = false;
    if (liveAudioCtx.audioWorklet) {
      try {
        const wUrl = URL.createObjectURL(new Blob([MIC_WORKLET_CODE], { type: 'application/javascript' }));
        await liveAudioCtx.audioWorklet.addModule(wUrl);
        URL.revokeObjectURL(wUrl);
        liveWorkletNode = new AudioWorkletNode(liveAudioCtx, 'keo-mic-worklet');
        liveWorkletNode.port.onmessage = (e) => {
          if (!liveActive || liveWs?.readyState !== WebSocket.OPEN) return;
          if (e.data.rms > 0.018) liveLastActivityAt = Date.now();
          // CHUẨN GEMINI 4 LIVE: gửi âm thanh qua realtimeInput.audio
          liveWs.send(JSON.stringify({ realtimeInput: { audio: { mimeType: 'audio/pcm;rate=16000', data: bufToB64(e.data.buffer) } } }));
        };
        src.connect(liveWorkletNode);
        liveWorkletNode.connect(liveAudioCtx.destination);
        usedWorklet = true;
      } catch {}
    }
    if (!usedWorklet) {
      liveScriptNode = liveAudioCtx.createScriptProcessor(4096, 1, 1);
      liveScriptNode.onaudioprocess = (e) => {
        if (!liveActive || liveWs?.readyState !== WebSocket.OPEN) return;
        const f = e.inputBuffer.getChannelData(0), ratio = liveAudioCtx.sampleRate / 16000;
        const pcm = new Int16Array(Math.round(f.length / ratio));
        for (let i = 0; i < pcm.length; i++) { const s = Math.max(-1, Math.min(1, f[Math.round(i * ratio)] || 0)); pcm[i] = s < 0 ? s * 0x8000 : s * 0x7FFF; }
        liveWs.send(JSON.stringify({ realtimeInput: { audio: { mimeType: 'audio/pcm;rate=16000', data: bufToB64(pcm.buffer) } } }));
      };
      src.connect(liveScriptNode); liveScriptNode.connect(liveAudioCtx.destination);
    }

    clearInterval(liveIdleTimer);
    liveIdleTimer = setInterval(() => {
      if (!liveActive) return;
      const rem = Math.max(0, Math.ceil((LIVE_IDLE_TIMEOUT_MS - (Date.now() - liveLastActivityAt)) / 1000));
      const b = document.getElementById('keoLiveBtn'); if (b) b.textContent = `⏹️ Tắt Live (${rem}s)`;
      if (rem <= 0) stopGeminiLive(false, '⏳ Im lặng 25s — Kẹo tự tắt Mic tiết kiệm quota!');
    }, 500);
  }

  function stopGeminiLive(silent = false, msg = '') {
    liveActive = false; livePendingGoodbye = false;
    clearInterval(liveIdleTimer); clearTimeout(liveGoodbyeTimer);
    try { liveWorkletNode?.disconnect(); } catch {} liveWorkletNode = null;
    try { liveScriptNode?.disconnect(); } catch {} liveScriptNode = null;
    try { liveMicStream?.getTracks().forEach(t => t.stop()); } catch {} liveMicStream = null;
    try { liveAudioCtx?.close(); } catch {} liveAudioCtx = null;
    try { if (liveWs && liveWs.readyState <= 1) liveWs.close(); } catch {} liveWs = null;
    liveNextPlayTime = 0;
    const btn = document.getElementById('keoLiveBtn');
    if (btn) { btn.disabled = false; btn.className = 'keo-live-btn'; btn.textContent = '🎙️ Bật Gemini 4 Live'; }
    document.getElementById('btnAiLive')?.classList.remove('connected');
    if (!silent) setKeoStatus(msg || '🔇 Đã tắt Mic.');
    if (msg) appendChatMsg('sys', msg);
  }

  /* ============================================================================
     7. CHAT CHỮ & POPUP KẸO (16PX INPUT + SMART PATCH ROUTER)
     ============================================================================ */
  async function sendChatMessage(userText) {
    const hub = getHub();
    if (!hub || !hub.getGeminiKeys().length) return appendChatMsg('sys', '⚠️ Chưa nhập Gemini API Key!');
    appendChatMsg('user', userText);
    const btn = document.getElementById('keoSendBtn'); if (btn) btn.disabled = true;
    const prefer = DEEP_KWS.some(k => userText.toLowerCase().includes(k)) ? ['gemini-3.8-flash', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'] : KEO_CHAT_MODELS;

    try {
      const parts = [{ text: userText }];
      if (document.getElementById('keoSendVisionChk')?.checked) {
        const snap = hub.capturePreviewDataUrl(270, 480);
        if (snap) parts.push({ inline_data: { mime_type: 'image/jpeg', data: snap.split(',')[1] } });
      }
      chatHistory = [...chatHistory, { role: 'user', parts }].slice(-8);

      let reply = '', used = '';
      for (let r = 0; r < 3; r++) {
        const { data, modelUsed } = await callKeoRestSmart({
          systemInstruction: { parts: [{ text: buildSystemInstruction() }] },
          contents: chatHistory,
          tools: [{ functionDeclarations: getAllTools() }],
          generationConfig: { temperature: 0.35 }
        }, prefer);
        used = modelUsed;
        const cParts = data.candidates?.[0]?.content?.parts || [];
        if (cParts.length) chatHistory.push({ role: 'model', parts: cParts });
        const fnCalls = cParts.filter(p => p.functionCall);
        const txt = cParts.filter(p => p.text && !p.thought).map(p => p.text).join('\n').trim();
        if (txt) reply += (reply ? '\n' : '') + txt;
        if (!fnCalls.length) break;

        const fnRes = [];
        for (const fc of fnCalls) {
          appendChatMsg('sys', `⚡ Kẹo thực thi: ${fc.functionCall.name}`);
          fnRes.push({ functionResponse: { name: fc.functionCall.name, response: { result: await executeTool(fc.functionCall.name, fc.functionCall.args || {}) } } });
        }
        chatHistory.push({ role: 'user', parts: fnRes });
      }
      if (reply) appendChatMsg('keo', reply);
      setKeoStatus(`✨ Xong (${used})!`);
    } catch (e) {
      appendChatMsg('sys', '❌ Lỗi: ' + e.message);
    } finally { if (btn) btn.disabled = false; }
  }

  function injectKeoDom() {
    if (document.getElementById('keoPopupOverlay')) return;
    const style = document.createElement('style');
    style.textContent = `
      #keoPopupOverlay{display:none;position:fixed;inset:0;z-index:9995;background:rgba(5,9,18,.86);backdrop-filter:blur(7px);padding:10px;align-items:center;justify-content:center}
      #keoPopupOverlay.open{display:flex}
      .keo-modal{width:100%;max-width:520px;max-height:92dvh;display:flex;flex-direction:column;background:#0f172a;border:2px solid #ec4899;border-radius:18px;overflow:hidden;color:#eef2ff}
      .keo-head{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:linear-gradient(135deg,#1e112a,#0b1120);border-bottom:1px solid #334155}
      .keo-proj{background:#070b14;border-bottom:1px solid #334155;padding:9px 10px;max-height:210px;overflow-y:auto;font-size:12px}
      .keo-tabs{display:flex;gap:5px;margin-bottom:7px;flex-wrap:wrap}
      .keo-ptab{padding:4px 9px;border-radius:99px;background:#1e293b;border:1px solid #475569;color:#cbd5e1;font-size:11px;font-weight:700;cursor:pointer}
      .keo-ptab.active{background:linear-gradient(135deg,#ec4899,#f5ee9e);color:#160d1e;border-color:#fff}
      .keo-quick{display:flex;gap:5px;overflow-x:auto;padding:7px 10px;background:#0b1120}
      .keo-qchip{padding:5px 10px;border-radius:99px;background:#1e293b;border:1px solid #475569;color:#f5ee9e;font-size:11px;font-weight:700;white-space:nowrap;cursor:pointer}
      .keo-chat{flex:1;min-height:130px;max-height:230px;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:7px;background:#0b1120}
      .keo-msg{max-width:88%;padding:8px 10px;border-radius:12px;font-size:13px;line-height:1.4;word-break:break-word}
      .keo-msg.user{align-self:flex-end;background:#1d4ed8;color:#fff}
      .keo-msg.keo{align-self:flex-start;background:#1e112a;border:1px solid #ec4899}
      .keo-msg.sys{align-self:center;background:#0f172a;border:1px dashed #38bdf8;color:#7dd3fc;font-size:11px;text-align:center}
      .keo-foot{padding:9px 10px;background:#070b14;border-top:1px solid #334155;display:flex;flex-direction:column;gap:6px}
      .keo-live-btn{padding:7px 12px;border-radius:99px;border:none;font-size:12px;font-weight:800;background:linear-gradient(135deg,#059669,#10b981);color:#fff;cursor:pointer}
      .keo-live-btn.on{background:linear-gradient(135deg,#dc2626,#ea580c)}
      .keo-in-row{display:flex;gap:6px}
      .keo-in-row input{flex:1;font-size:16px!important;padding:9px 11px;border-radius:10px;border:1px solid #334155;background:#0b1120;color:#fff}
      #keoStatusLine{font-size:11px;color:#34d399;text-align:center}
    `;
    document.head.appendChild(style);

    const ov = document.createElement('div'); ov.id = 'keoPopupOverlay';
    ov.innerHTML = `
      <div class="keo-modal">
        <div class="keo-head">
          <div><b style="color:#f472b6;">🍬 Kẹo V3 — Gemini 4 Live</b><div style="font-size:10.5px;color:#f5ee9e;">Điều khiển toàn nhà • Tự phân loại Vá Skill / Patch</div></div>
          <div style="display:flex;gap:5px;">
            <button id="keoClearBtn" class="keo-ptab">🧹</button>
            <button id="keoCloseBtn" class="keo-ptab">✕</button>
          </div>
        </div>
        <div class="keo-proj">
          <div class="keo-tabs">
            <button class="keo-ptab active" data-t="controls">🎛️ Nút &amp; Trạng thái</button>
            <button class="keo-ptab" data-t="taste">🧠 Luật &amp; Patch (${keoMem.appPatches.length})</button>
          </div>
          <div id="keoProjBody"></div>
        </div>
        <div class="keo-quick">
          <button class="keo-qchip" id="keoSmartPatchBtn" style="background:#0f766e;border-color:#5eead4;">🧩 Nạp Patch / Skill</button>
          <button class="keo-qchip" id="keoTeachBtn" style="background:#6d28d9;border-color:#c4b5fd;">🎓 Dạy Luật</button>
          <button class="keo-qchip" data-q="Kẹo kiểm tra xung đột luật và patch giúp tôi">🩺 Soi Trùng</button>
          <button class="keo-qchip" data-q="Chuyển sang chế độ Tự Sáng Tạo rồi chạy AI A đến Z đi">🪄 Tự chạy A→Z</button>
        </div>
        <div class="keo-chat" id="keoChatLog"></div>
        <div class="keo-foot">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <button class="keo-live-btn" id="keoLiveBtn">🎙️ Bật Gemini 4 Live</button>
            <label style="font-size:11px;display:flex;align-items:center;gap:4px;"><input type="checkbox" id="keoSendVisionChk" style="width:16px;height:16px;" /> 📸 Nhìn Preview</label>
          </div>
          <div class="keo-in-row">
            <input type="text" id="keoTextInput" placeholder="Ra lệnh Kẹo bấm nút, sửa phụ đề, đổi màu..." />
            <button id="keoSendBtn" class="keo-live-btn" style="background:#7c3aed;">Gửi</button>
          </div>
          <div id="keoStatusLine">Sẵn sàng đồng bộ với Sheet lamvideomoi ✨</div>
        </div>
      </div>`;
    document.body.appendChild(ov);

    ov.onclick = (e) => { if (e.target === ov) window.KEO_ASSISTANT.close(); };
    document.getElementById('keoCloseBtn').onclick = () => window.KEO_ASSISTANT.close();
    document.getElementById('keoClearBtn').onclick = () => { chatHistory = []; document.getElementById('keoChatLog').innerHTML = ''; };
    ov.querySelectorAll('.keo-ptab[data-t]').forEach(b => b.onclick = () => {
      activeProjectorTab = b.dataset.t;
      ov.querySelectorAll('.keo-ptab[data-t]').forEach(x => x.classList.toggle('active', x === b));
      renderProjector();
    });
    ov.querySelectorAll('.keo-qchip[data-q]').forEach(b => b.onclick = () => sendChatMessage(b.dataset.q));

    document.getElementById('keoTeachBtn').onclick = async () => {
      const txt = prompt('Nhập luật/gu mới (Kẹo thẩm định trùng trước khi lưu lên Sheet):');
      if (txt?.trim()) await applyEvaluatedRuleFlow(txt);
    };

    // NÚT NẠP PATCH THÔNG MINH 1 CỬA (Tự phân biệt Skill Bong Bóng vs JSON Patch của Kẹo)
    document.getElementById('keoSmartPatchBtn').onclick = async () => {
      const raw = prompt('Dán code Skill Bong Bóng (export function mount...) HOẶC mã JSON Patch của Kẹo:');
      if (!raw?.trim()) return;
      const code = raw.trim();
      try {
        if (/export\s+(async\s+)?function\s+mount\s*\(/.test(code) || /BUBBLE_META/.test(code)) {
          const r = await saveBubbleSkillFromKeo(code);
          notifyBoss(r.savedSheet ? '☁️ Đã lưu Skill vào Skills_33!' : '💾 Đã lắp Skill trên máy!', `${r.name} (${r.id})`, { logChat: true });
        } else {
          const parsed = JSON.parse(code), arr = Array.isArray(parsed) ? parsed : [parsed];
          arr.forEach(p => {
            if (!p?.id) return;
            const clean = { ...p, _trustedManual: p.action === 'run_js' };
            const idx = keoMem.appPatches.findIndex(x => x.id === p.id);
            if (idx >= 0) keoMem.appPatches[idx] = clean; else keoMem.appPatches.push(clean);
          });
          applyAllKeoPatches('nạp JSON Patch');
          const ok = await sendKeoOpToSheet('upsertPatches', { patches: arr });
          notifyBoss(ok ? '☁️ Đã lưu JSON Patch lên KeoTroLy!' : '💾 Đã nạp trên máy!', `${arr.length} patch`, { logChat: true });
          runFullAudit(arr[0]?.id).catch(() => {});
        }
        renderProjector();
      } catch (e) { alert('❌ Lỗi nạp bản vá: ' + e.message); }
    };

    document.getElementById('keoLiveBtn').onclick = () => { if (liveActive) stopGeminiLive(); else startGeminiLive(); };
    document.getElementById('keoSendBtn').onclick = () => { const i = document.getElementById('keoTextInput'), t = i.value.trim(); if (!t) return; i.value = ''; sendChatMessage(t); };
    document.getElementById('keoTextInput').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('keoSendBtn').click(); } };

    appendChatMsg('keo', 'Dạ em là **Kẹo V3 (Gemini 4 Live)**! Bạn có thể ra lệnh bằng giọng nói hoặc dán trực tiếp **Skill Bong Bóng** / **JSON Patch** vào nút `🧩 Nạp Patch`, em tự phân loại lưu đúng Sheet `lamvideomoi` ạ!');
    renderProjector();
  }

  function setKeoStatus(m) { const el = document.getElementById('keoStatusLine'); if (el) el.textContent = m; }
  function appendChatMsg(role, txt) {
    const box = document.getElementById('keoChatLog'); if (!box || !txt) return;
    const d = document.createElement('div'); d.className = `keo-msg ${role}`;
    d.innerHTML = String(txt).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
    box.appendChild(d); box.scrollTop = box.scrollHeight;
  }

  function renderProjector() {
    const box = document.getElementById('keoProjBody'); if (!box) return;
    const hub = getHub(), st = hub ? hub.getState() : {};
    if (activeProjectorTab === 'controls') {
      const ctrls = hub ? hub.listControls() : [];
      box.innerHTML = `<div><b>Chế độ:</b> ${st.mode || 'auto_create'} • <b>Video thô:</b> ${(st.rawVideos || []).length} • <b>Cảnh EDL:</b> ${(st.edl || []).length}</div>
        <div style="margin-top:4px;color:#94a3b8;"><b>Nút AI điều khiển được (${ctrls.length}):</b> ${ctrls.map(c => c.id).join(', ')}</div>`;
      return;
    }
    const rulesHtml = (keoMem.teachingRules || []).map((r, i) => `<li>${r.replace(/</g, '&lt;')} <span data-del-r="${i}" style="color:#f87171;cursor:pointer;font-weight:900;">[✕]</span></li>`).join('');
    const patchHtml = (keoMem.appPatches || []).map(p => `<li>${p.enabled !== false ? '✅' : '⏸️'} ${p.id} <span data-tg-p="${p.id}" style="color:#38bdf8;cursor:pointer;">[Bật/Tắt]</span> <span data-del-p="${p.id}" style="color:#f87171;cursor:pointer;">[✕]</span></li>`).join('');
    box.innerHTML = `
      <div style="display:flex;gap:6px;margin-bottom:6px;">
        <button id="keoSyncNowBtn" class="keo-ptab">☁️ Kéo Sheet</button>
        <button id="keoPinBtn" class="keo-ptab">🔒 PIN: ${getKeoPin()}</button>
      </div>
      <b>📜 Luật (${keoMem.teachingRules.length}):</b><ul style="margin:3px 0 6px 16px;padding:0;">${rulesHtml}</ul>
      <b>🧩 Patch (${keoMem.appPatches.length}):</b><ul style="margin:3px 0 0 16px;padding:0;">${patchHtml || '<li>Trống</li>'}</ul>`;
    box.querySelector('#keoSyncNowBtn').onclick = () => syncKeoFromSheet(false);
    box.querySelector('#keoPinBtn').onclick = () => {
      if (!requirePinGuard('đổi PIN')) return;
      const np = prompt('PIN mới:', getKeoPin()); if (np?.trim()) { localStorage.setItem(PIN_KEY, np.trim()); renderProjector(); }
    };
    box.querySelectorAll('[data-del-r]').forEach(el => el.onclick = async () => {
      if (!requirePinGuard('xóa luật')) return;
      const idx = Number(el.dataset.delR), txt = keoMem.teachingRules[idx];
      keoMem.teachingRules.splice(idx, 1); saveLocalMemory(); renderProjector();
      await sendKeoOpToSheet('deleteRule', { ruleText: txt, index: idx });
    });
    box.querySelectorAll('[data-tg-p]').forEach(el => el.onclick = async () => {
      if (!requirePinGuard('bật/tắt patch')) return;
      const p = keoMem.appPatches.find(x => x.id === el.dataset.tgP);
      if (p) { p.enabled = p.enabled === false; applyAllKeoPatches(); await sendKeoOpToSheet('togglePatches', { patchIds: [p.id], enabled: p.enabled }); }
    });
    box.querySelectorAll('[data-del-p]').forEach(el => el.onclick = async () => {
      if (!requirePinGuard('xóa patch')) return;
      const id = el.dataset.delP; resetPatchRuntime(id);
      keoMem.appPatches = keoMem.appPatches.filter(x => x.id !== id);
      applyAllKeoPatches(); await sendKeoOpToSheet('deletePatch', { patchId: id });
    });
  }

  window.KEO_ASSISTANT = {
    open() { injectKeoDom(); isPopupOpen = true; applyAllKeoPatches(); renderProjector(); document.getElementById('keoPopupOverlay')?.classList.add('open'); },
    close() { isPopupOpen = false; stopGeminiLive(true); document.getElementById('keoPopupOverlay')?.classList.remove('open'); },
    registerTool(declaration, handler) { if (!declaration?.name || typeof handler !== 'function') return false; customToolRegistry.set(declaration.name, { declaration, handler }); return true; },
    syncSheet: syncKeoFromSheet,
    notify: notifyBoss
  };

  function bootKeo() {
    applyAllKeoPatches('bộ nhớ máy');
    setTimeout(() => syncKeoFromSheet(true), 250);
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bootKeo);
  else bootKeo();
})();