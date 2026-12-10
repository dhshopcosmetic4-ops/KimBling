/* keo-assistant.js — Trợ Lý "Kẹo" (Não Kẹo V2.2: Sheet-First SSOT • Atomic keoOp • Auto-Recover URL • Chép/Xóa Trực Tiếp Trên Sheet) */
(function () {
  'use strict';

  // 👉 DÁN LINK WEBAPP GOOGLE APPS SCRIPT (Code.gs) VÀO ĐÂY ĐỂ SAFARI XÓA SẠCH VẪN TỰ KÉO LẠI ĐƯỢC:
  const DEFAULT_SHEET_URL = '';
  const DEFAULT_SHEET_ID = '';

  const KEO_STORAGE_KEY = 'catamthanh_keo_memory_v1';
  const PIN_KEY = 'catamthanh_keo_pin_v1';
  const BACKUP_IDB_NAME = 'KeoUrlBackupDB';
  const KEO_CHAT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
  const KEO_LIVE_MODELS = ['gemini-3.1-flash-live-preview', 'gemini-2.5-flash-native-audio-preview-12-2025'];
  const LIVE_IDLE_TIMEOUT_MS = 25000;
  const PATCH_ALIASES = { default_flash_lite: 'default_model_flash_lite' };
  const REMOVED_PATCH_IDS = new Set(['wakelock_always_and_export', 'wakelock_everywhere', 'keo_ios_wakelock_pro_v1', 'keo_brain_pro_v1']);
  const BUILTIN_PATCH_CATALOG = {
    hide_facebook_ui: '🚫 Ẩn bỏ phần lấy link Facebook (chỉ giữ TikTok)',
    default_model_flash_lite: '⚡ Đặt mặc định Gemini 3.5 Flash-Lite (500 lượt/ngày)'
  };

  const APP_TECH_MAP = '[HỒ SƠ KIẾN TRÚC THẬT CỦA APP CATAMTHANH — KHÔNG ĐƯỢC KIẾN NGHỊ TRÁI]: 1) Preview 720x1280 phát từ <video> gốc; Export MP4 dùng Mediabunny đọc video thô 4K gốc để zoom cận 1.6x giữ 100% nét -> CẤM kiến nghị nén video thô thành proxy 720p trên Safari iPhone. 2) GPU 4 tầng chạy WebGL trước chuyển cảnh, còn Chữ/Sticker/FX chạy Canvas 2D sau -> CẤM gộp WebGL & Canvas 2D thành single-pass. 3) Nhạc dùng link TikTok, Facebook (qua Code.gs) & Kho Beat máy. 4) Âm thanh chuẩn: nhạc 95% liền mạch + tối đa 1-2 cảnh ASMR ÂM LƯỢNG 40% (speed 1.0x). 5) Cảnh 1 (Hook) CẤM gắn sticker/cute-sticker-tag; CẤM sticker nơ/tim cục súc; ưu tiên sparkle-burst/floating-hearts; vòng xoay 3D <=14 ký tự; phụ đề tự xuống dòng cỡ chữ đồng nhất; cảnh cuối đặt câu hỏi comment; tua nhanh nén tối đa 8x; Quy trình 7 bước (boss_director_flow_v1).';
  const DEEP_KWS = ['kiểm tra', 'xung đột', 'đá nhau', 'trùng', 'luật', 'gu', 'kiến nghị', 'phân tích', 'tại sao', 'kỹ thuật', 'dev', 'lỗi', 'nâng cấp', 'tối ưu', 'góp ý', 'patch'];
  const KNOWN_HOOKS = ['callFreeAiSmart', 'postProcessAiScenes', 'verifyAndAutoFixWholeVideo', 'validateBlueprintConstraints', 'renderBeatsUI', 'renderTemplateFields', 'renderTopicSuggestionsUI', 'renderBlueprintBanner', 'applyHookDnaToUi', 'drawLayerBgShape', 'drawCuteStickerItem', 'drawPerBeatSubtitle', 'renderHookWithVisualStyle', 'renderSceneStickers', 'drawWaveformTrimmer', 'applyTrimmedMusicToApp', 'buildExtendedMusicBuffer', 'buildMixedExportAudio', 'resolveSocialMediaLink', 'drawOmbreFrameBorder', 'getHookData', 'WebSocket', 'fetch', 'AudioContext', 'FX_STUDIO', 'HOOK_TEMPLATES'];
  const KNOWN_DOMS = ['step1Card', 'beatsContainer', 'audioTrimBox', 'visualHookBar', 'keoPopupOverlay', 'clearDraftBtn', 'exportCard', 'musicMasterSection'];

  const DEFAULT_MEMORY = {
    version: 4, updatedAt: '',
    bossTaste: {
      audience: 'Nữ trẻ 10–20 tuổi (thích dễ thương, trend Hàn Quốc, cảm xúc tự nhiên, không sến sáo rỗng)',
      themePreference: 'Candy BlackPink Pastel (70% Pastel Dịu + 30% BlackPink Chic)',
      hookShockLevel: 'Linh hoạt theo video thô — tò mò/dễ thương/đánh đúng tâm lý giới trẻ',
      colorStyle: 'Giữ nét gốc Camera (hoặc GPU 4 tầng nhẹ)',
      captionVoice: 'Tiếng Việt 100% tự nhiên như bạn bè kể chuyện, có icon cute',
      audioRatio: 'Nhạc nền 95% liền mạch + ASMR 40%',
      hashtagRule: '5 hashtag = 2-3 hashtag ngách theo món/nội dung + #viral #xh #lenxuhuong'
    },
    teachingRules: [
      'Không rập khuôn 1 kiểu chữ/hiệu ứng cho mọi video; phải xem kỹ video thô có gì để chọn cốt truyện và FX phù hợp nhất cho khách nữ 10–20 tuổi.',
      'Các hộp phụ và sticker trong thân clip chỉ dùng 1 màu Pastel phẳng dịu mắt.'
    ],
    installedSkills: [
      { id: 'reorderScenes', name: 'Đổi chỗ / Dời / Xóa cảnh', enabled: true },
      { id: 'focusVisualTarget', name: 'Tự nhảy Preview & Mở cảnh trực quan', enabled: true },
      { id: 'navigateToSection', name: 'Đưa trực quan tới mọi mục trên App', enabled: true },
      { id: 'manage_hook', name: 'Đổi mẫu Hook, thêm/sửa/xóa lớp Hook mới', enabled: true }
    ],
    appPatches: [], pngStickerNotes: {}, lastTitlesPack: null, recentReviewNotes: []
  };

  let keoMem = loadLocalMemory(), chatHistory = [], isPopupOpen = false, activeProjectorTab = 'scenes';
  let liveWs = null, liveActive = false, liveAudioCtx = null, liveMicStream = null, liveProcessor = null;
  let livePlayCtx = null, liveNextPlayTime = 0, liveModelIdx = 0, liveKeyIdx = 0;
  let liveInTranscript = '', liveOutTranscript = '', liveInCommitted = false;
  let liveLastActivityAt = 0, liveIdleTimer = null, livePendingGoodbye = false, liveGoodbyeTimer = null;
  let fbHooksBound = false, modelHooksBound = false, lastSyncSource = 'khởi tạo', tingAudioCtx = null, toastHideTimer = null;
  let localQuotaError = false, hasSyncedFromSheet = false;

  const executedJsPatchIds = new Set(), executedJsCodeMap = {}, activeJsCleanups = {}, patchRuntimeErrors = {}, customToolRegistry = new Map();

  function normalizePatchId(id) { const r = String(id || '').trim(); return PATCH_ALIASES[r] || r; }
  function filterActivePatches(arr) {
    return (Array.isArray(arr) ? arr : []).map(p => p ? { ...p, id: normalizePatchId(p.id) } : null).filter(p => p && p.id && !REMOVED_PATCH_IDS.has(p.id));
  }
  function getKeoPin() { try { const p = localStorage.getItem(PIN_KEY); return p !== null && p !== '' ? p : '0'; } catch { return '0'; } }
  function requirePinGuard(actionDesc) {
    const curPin = getKeoPin(), entered = prompt(`🔒 Nhập mã PIN (mặc định: 0) để xác nhận ${actionDesc}:`);
    if (entered === null) return false;
    if (String(entered).trim() !== curPin) { alert('❌ Sai mã PIN — đã hủy thao tác!'); return false; }
    return true;
  }

  // ===== SAO LƯU & KHÔI PHỤC LINK SHEET KHI SAFARI XÓA LOCALSTORAGE =====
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
  async function saveSheetBackupCfg(sheetUrl, sheetId) {
    if (!sheetUrl) return;
    const db = await openUrlBackupDb(); if (!db) return;
    try {
      const tx = db.transaction('cfg', 'readwrite');
      tx.objectStore('cfg').put({ sheetUrl, sheetId: sheetId || '' }, 'sheet');
    } catch {}
  }
  async function readSheetBackupCfg() {
    const db = await openUrlBackupDb(); if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction('cfg', 'readonly');
        const req = tx.objectStore('cfg').get('sheet');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }
  async function resolveSheetConfigSafe() {
    const api = getApi();
    let cfg = api ? api.getSheetConfig() : { sheetUrl: '', sheetId: '' };
    if (cfg && cfg.sheetUrl) {
      saveSheetBackupCfg(cfg.sheetUrl, cfg.sheetId);
      return cfg;
    }
    let recUrl = '', recId = '';
    try {
      const h = String(location.hash || '');
      const m = h.match(/sheet=([^&]+)/);
      if (m && m[1]) recUrl = decodeURIComponent(m[1]).trim();
    } catch {}
    if (!recUrl) {
      const bk = await readSheetBackupCfg();
      if (bk && bk.sheetUrl) { recUrl = bk.sheetUrl; recId = bk.sheetId || ''; }
    }
    if (!recUrl && DEFAULT_SHEET_URL) {
      recUrl = DEFAULT_SHEET_URL.trim();
      recId = DEFAULT_SHEET_ID.trim();
    }
    if (recUrl) {
      try { localStorage.setItem('catamthanh_sheet_url', recUrl); } catch {}
      if (recId) { try { localStorage.setItem('catamthanh_sheet_file_id', recId); } catch {} }
      const uInp = document.getElementById('sheetUrlInput');
      if (uInp && !uInp.value) { uInp.value = recUrl; uInp.dispatchEvent(new Event('change')); }
      const idInp = document.getElementById('sheetFileIdInput');
      if (idInp && recId && !idInp.value) { idInp.value = recId; idInp.dispatchEvent(new Event('change')); }
      return { sheetUrl: recUrl, sheetId: recId };
    }
    return cfg || { sheetUrl: '', sheetId: '' };
  }

  function loadLocalMemory() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEO_STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        const bt = { ...(raw.bossTaste || {}) };
        const rawP = Array.isArray(raw.appPatches) ? raw.appPatches : (Array.isArray(bt._appPatches) ? bt._appPatches : []);
        const rawS = Array.isArray(raw.installedSkills) && raw.installedSkills.length ? raw.installedSkills : (Array.isArray(bt._installedSkills) ? bt._installedSkills : [...DEFAULT_MEMORY.installedSkills]);
        delete bt._appPatches; delete bt._installedSkills;
        return { ...DEFAULT_MEMORY, ...raw, bossTaste: { ...DEFAULT_MEMORY.bossTaste, ...bt }, teachingRules: Array.isArray(raw.teachingRules) && raw.teachingRules.length ? raw.teachingRules : [...DEFAULT_MEMORY.teachingRules], installedSkills: rawS, appPatches: filterActivePatches(rawP), pngStickerNotes: raw.pngStickerNotes && typeof raw.pngStickerNotes === 'object' ? raw.pngStickerNotes : {} };
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_MEMORY));
  }

  function saveLocalMemory() {
    keoMem.updatedAt = new Date().toISOString();
    keoMem.appPatches = filterActivePatches(keoMem.appPatches);
    if (!keoMem.bossTaste || typeof keoMem.bossTaste !== 'object') keoMem.bossTaste = {};
    delete keoMem.bossTaste._appPatches;
    delete keoMem.bossTaste._installedSkills;
    try {
      localStorage.setItem(KEO_STORAGE_KEY, JSON.stringify(keoMem));
      localQuotaError = false;
      return true;
    } catch {
      try {
        const trimmed = { ...keoMem, lastTitlesPack: null, recentReviewNotes: [] };
        localStorage.setItem(KEO_STORAGE_KEY, JSON.stringify(trimmed));
        localQuotaError = false;
        return true;
      } catch {
        localQuotaError = true;
        setKeoStatus('⚠️ Bộ nhớ Safari đầy — nhưng mọi thứ vẫn an toàn trên Sheet!');
        return false;
      }
    }
  }

  function getApi() { return window.STUDIO_API || null; }
  function getAppPlanRef() { try { if (typeof plan !== 'undefined' && Array.isArray(plan)) return plan; } catch {} return null; }

  function playTingTingSound() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!tingAudioCtx) tingAudioCtx = new AC();
      if (tingAudioCtx.state === 'suspended') tingAudioCtx.resume().catch(() => {});
      const now = tingAudioCtx.currentTime;
      [1318.5, 1760].forEach((freq, i) => {
        const osc = tingAudioCtx.createOscillator(), g = tingAudioCtx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now + i * 0.11);
        g.gain.setValueAtTime(0.001, now + i * 0.11); g.gain.linearRampToValueAtTime(0.18, now + i * 0.11 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.28);
        osc.connect(g); g.connect(tingAudioCtx.destination); osc.start(now + i * 0.11); osc.stop(now + i * 0.11 + 0.30);
      });
    } catch {}
  }

  function notifyBoss(title, detail = '', opts = {}) {
    if (!opts.silentSound) playTingTingSound();
    const tStr = String(title || '🔔 Kẹo báo cáo'), dStr = String(detail || '');
    setKeoStatus(`${tStr}${dStr ? ' — ' + dStr : ''}`);
    let toast = document.getElementById('keoToastAlert');
    if (!toast) {
      toast = document.createElement('div'); toast.id = 'keoToastAlert';
      toast.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:99999;width:calc(100% - 24px);max-width:440px;background:linear-gradient(135deg,#1e112a,#0f172a);color:#fffdf7;border:2px solid #f5ee9e;border-radius:14px;padding:10px 12px;box-shadow:0 14px 36px rgba(255,92,168,0.45);display:none;font-size:12.5px;line-height:1.4;cursor:pointer';
      toast.onclick = () => { toast.style.display = 'none'; window.KEO_ASSISTANT.open(); };
      document.body.appendChild(toast);
    }
    toast.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="color:#f5ee9e;">${tStr.replace(/</g, '&lt;')}</b><span style="font-size:11px;color:#ff9ec7;font-weight:800;">Mở Kẹo</span></div>${dStr ? `<div style="margin-top:3px;color:#e2e8f0;">${dStr.replace(/</g, '&lt;')}</div>` : ''}`;
    toast.style.display = 'block'; clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(() => { if (toast) toast.style.display = 'none'; }, opts.durationMs || 5000);
    if (opts.logChat) appendChatMsg('keo', `🔔 **${tStr}**${dStr ? '\n' + dStr : ''}`);
  }

  function hasPatch(id) { const norm = normalizePatchId(id); return (keoMem.appPatches || []).some(p => p && normalizePatchId(p.id) === norm && p.enabled !== false); }
  function updateFabWakeBadge(customLabel = '') { const fab = document.getElementById('keoFabBtn'); if (!fab) return; if (customLabel) { fab.innerHTML = customLabel; return; } fab.innerHTML = liveActive ? `🎙️ Kẹo Live (Bấm mở)` : `🍬 Kẹo (Chờ lệnh)`; }
  function minimizePopupForVisual(fabNote = '') { isPopupOpen = false; document.getElementById('keoPopupOverlay')?.classList.remove('open'); updateFabWakeBadge(fabNote || (liveActive ? '🎙️ Kẹo đang Live (Bấm mở)' : '🍬 Kẹo vừa mở mục (Bấm quay lại)')); setTimeout(() => { if (!isPopupOpen) updateFabWakeBadge(); }, 4500); }
  function flashHighlightEl(el) { if (!el) return; el.scrollIntoView({ behavior: 'smooth', block: 'center' }); const o1 = el.style.outline, o2 = el.style.boxShadow; el.style.outline = '3px solid #ff5ca8'; el.style.boxShadow = '0 0 24px rgba(255,92,168,0.72)'; setTimeout(() => { el.style.outline = o1; el.style.boxShadow = o2; }, 2800); }

  function renderMainPageSyncBanner() {
    try {
      let bar = document.getElementById('keoMainSyncBar');
      if (!bar) {
        bar = document.createElement('div'); bar.id = 'keoMainSyncBar';
        bar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:8px auto 10px;padding:8px 12px;max-width:760px;background:linear-gradient(135deg,rgba(30,17,42,0.95),rgba(15,23,42,0.95));border:1.5px solid #ff64a8;border-radius:12px;color:#fffdf7;font-size:12px;font-weight:700;box-shadow:0 6px 18px rgba(255,92,168,0.18);cursor:pointer';
        bar.onclick = (e) => { if (e.target?.closest('[data-keo-sync-now]')) { e.stopPropagation(); syncKeoFromSheet(false); return; } window.KEO_ASSISTANT.open('taste'); };
        const step1 = document.getElementById('step1Card');
        if (step1?.parentNode) step1.parentNode.insertBefore(bar, step1);
        else { const h = document.querySelector('main,.container,.wrap') || document.body; if (h.firstChild) h.insertBefore(bar, h.firstChild); else h.appendChild(bar); }
      }
      const rc = Array.isArray(keoMem.teachingRules) ? keoMem.teachingRules.length : 0, fb = hasPatch('hide_facebook_ui'), lt = hasPatch('default_model_flash_lite');
      const cust = (keoMem.appPatches || []).filter(p => p && p.enabled !== false && !BUILTIN_PATCH_CATALOG[normalizePatchId(p.id)]).length;
      const badges = [`<span>📜 ${rc} luật gu</span>`];
      if (fb) badges.push(`<span style="color:#f9a8d4;">• Ẩn FB 🚫</span>`);
      if (lt) badges.push(`<span style="color:#6ee7b7;">• 3.5 Lite ⚡</span>`);
      if (cust > 0) badges.push(`<span style="color:#7dd3fc;">• +${cust} Patch</span>`);
      if (customToolRegistry.size > 0) badges.push(`<span style="color:#e9d5ff;">• +${customToolRegistry.size} Quyền</span>`);
      bar.innerHTML = `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;line-height:1.35;"><span style="color:#ff9ec7;font-weight:900;">🍬 Kẹo đã đồng bộ:</span>${badges.join(' ')}<span style="color:#94a3b8;font-size:10.5px;">(${lastSyncSource})</span></div><div style="display:flex;align-items:center;gap:6px;flex-shrink:0;"><button type="button" data-keo-sync-now="1" style="width:auto;margin:0;padding:4px 9px;border-radius:99px;border:1px solid #38bdf8;background:#0f172a;color:#7dd3fc;font-size:11px;font-weight:800;cursor:pointer;">🔄 Kéo Sheet</button><span style="color:#f5ee9e;font-size:11px;font-weight:800;">⚙️ Mở Kẹo</span></div>`;
    } catch {}
  }

  function applySystemSyncToMainPage(sourceLabel = '') {
    if (sourceLabel) lastSyncSource = sourceLabel;
    try { patchStudioApiCapabilities(); } catch {}
    try { applyAllAppPatches(); } catch {}
    renderMainPageSyncBanner(); updateFabWakeBadge();
    if (isPopupOpen) { try { renderProjector(); } catch {} }
  }

  // ===== NÃO KẸO: SOI CODE PATCH TRÙNG & THẨM ĐỊNH LUẬT =====
  function analyzePatchesFingerprint() {
    const ps = Array.isArray(keoMem.appPatches) ? keoMem.appPatches : [], hookOwners = {};
    const list = ps.map((p, idx) => {
      const code = String(p.code || p.css || '');
      const hooks = KNOWN_HOOKS.filter(h => code.includes(h)), doms = KNOWN_DOMS.filter(d => code.includes(d));
      if (p.enabled !== false) hooks.forEach(h => { if (!hookOwners[h]) hookOwners[h] = []; hookOwners[h].push({ order: idx + 1, id: p.id, name: p.name }); });
      return { order: idx + 1, id: p.id, name: p.name, enabled: p.enabled !== false, action: p.action || 'builtin', len: code.length, hooks, doms };
    });
    const collisions = {};
    Object.entries(hookOwners).forEach(([h, arr]) => { if (arr.length > 1) collisions[h] = arr; });
    return { list, collisions };
  }

  async function callBrainAi(promptText) {
    const api = getApi(), pref = api?.getSelectedModel ? api.getSelectedModel() : 'gemini-3.8-flash';
    const models = [...new Set(['gemini-3.8-flash', pref, 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'])];
    const { data, modelUsed } = await callKeoRestSmart({ contents: [{ parts: [{ text: promptText }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } }, models);
    const raw = String(data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    const i0 = raw.indexOf('{'), i1 = raw.lastIndexOf('}');
    return { parsed: JSON.parse(i0 >= 0 && i1 > i0 ? raw.slice(i0, i1 + 1) : raw), modelUsed };
  }

  function showBrainCard(htmlBuilder) {
    const modal = document.querySelector('#keoPopupOverlay .keo-modal'), proj = document.querySelector('#keoPopupOverlay .keo-projector');
    if (!modal || !proj) return null;
    let box = document.getElementById('keoBrainCardBox');
    if (!box) {
      box = document.createElement('div'); box.id = 'keoBrainCardBox';
      box.style.cssText = 'background:#160d1e;border:2px solid #f5ee9e;border-radius:12px;padding:9px 10px;margin:6px 10px;font-size:11.5px;color:#fffdf7;max-height:220px;overflow-y:auto;line-height:1.45;box-shadow:0 8px 24px rgba(0,0,0,0.45);flex-shrink:0;';
      modal.insertBefore(box, proj.nextSibling);
    }
    box.innerHTML = ''; htmlBuilder(box);
    try { box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch {}
    return box;
  }

  async function disablePatchesSafely(patchIds) {
    const ids = Array.isArray(patchIds) ? patchIds : [patchIds]; let cnt = 0;
    ids.forEach(pid => { const hit = (keoMem.appPatches || []).find(x => x && x.id === pid && x.enabled !== false); if (hit) { hit.enabled = false; cnt++; } });
    if (cnt) {
      applySystemSyncToMainPage(`Tạm tắt ${cnt} Patch trùng`);
      const ok = await sendKeoOpToSheet('togglePatches', { patchIds: ids, enabled: false });
      notifyBoss(ok ? `⏸️ Đã tạm tắt ${cnt} Patch trùng trên Sheet!` : `⚠️ Đã tắt trên máy (${cnt} Patch) nhưng CHƯA lên Sheet!`, ok ? 'Dữ liệu vẫn giữ nguyên, cần vẫn bật lại được.' : 'Hãy bấm 🔄 Kéo Sheet lại.');
    }
    return cnt;
  }

  async function applyEvaluatedRuleFlow(rawTxt, autoSaveIfOk = true) {
    const clean = String(rawTxt || '').trim(); if (!clean) return { ok: false, error: 'Chưa có nội dung luật!' };
    const rules = Array.isArray(keoMem.teachingRules) ? keoMem.teachingRules : [], fp = analyzePatchesFingerprint();
    const numbered = rules.map((r, i) => `#${i + 1}: ${r}`).join('\n');
    const prompt = `${APP_TECH_MAP}\n\nBẠN LÀ KẸO — BỘ NÃO THẨM ĐỊNH LUẬT CẤP CAO (95/100) cho Ông Chủ.\nBỘ GU: ${JSON.stringify(keoMem.bossTaste)}\nLUẬT HIỆN CÓ:\n${numbered || '(Trống)'}\nDẤU CHÂN PATCH: ${JSON.stringify(fp.list.filter(x => x.enabled).map(x => ({ id: x.id, name: x.name, hooks: x.hooks })))}\n\nLUẬT MỚI: "${clean}"\nSoi xem có TRÙNG (DUPLICATE), ĐÁ NHAU (CONFLICT), HẠI KỸ THUẬT (TECH_RISK) hay SẠCH (OK). Trả JSON Tiếng Việt 100%: {"verdict":"OK|DUPLICATE|CONFLICT|TECH_RISK","matchedIndices":[1],"cleanRule":"...","explanation":"...","mergedSuggestion":"...","devBrief":"..."}`;
    const { parsed, modelUsed } = await callBrainAi(prompt);
    const v = String(parsed.verdict || 'OK').toUpperCase(), idxs = Array.isArray(parsed.matchedIndices) ? parsed.matchedIndices.map(n => parseInt(n, 10)).filter(n => n >= 1 && n <= rules.length) : [];
    if (v === 'OK' && autoSaveIfOk) {
      const finalR = String(parsed.cleanRule || clean).trim();
      if (!rules.includes(finalR)) rules.push(finalR);
      keoMem.teachingRules = rules; applySystemSyncToMainPage('Thêm luật sạch');
      const savedOk = await sendKeoOpToSheet('addRule', { rule: finalR });
      if (savedOk) {
        notifyBoss('☁️ Kẹo đã kiểm tra & lưu luật lên Sheet!', `${finalR} (${modelUsed})`, { logChat: true });
      } else {
        notifyBoss('⚠️ CHƯA lên được Google Sheet!', `${finalR} — mới lưu tạm trên máy, bấm 🔄 Kéo Sheet lại!`, { logChat: true });
      }
      return { ok: true, verdict: 'OK', savedRule: finalR, savedToSheet: savedOk, explanation: parsed.explanation || '' };
    }
    showBrainCard((box) => {
      const badgeClr = v === 'CONFLICT' ? '#dc2626' : (v === 'TECH_RISK' ? '#ea580c' : '#0284c7');
      const badgeTxt = v === 'CONFLICT' ? '⚔️ XUNG ĐỘT LUẬT' : (v === 'TECH_RISK' ? '⚠️ RỦI RO KỸ THUẬT' : (v === 'DUPLICATE' ? '🔁 TRÙNG LUẬT CŨ' : '✅ HỢP LỆ'));
      box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;"><span style="background:${badgeClr};color:#fff;font-weight:900;padding:2px 8px;border-radius:99px;font-size:10.5px;">${badgeTxt} (${modelUsed})</span><button type="button" id="kbCloseBtn" style="width:auto;margin:0;padding:2px 7px;background:#334155;font-size:11px;border-radius:99px;">✕</button></div><div style="margin-bottom:4px;"><b>📥 Luật đưa vào:</b> ${clean.replace(/</g, '&lt;')}</div><div style="color:#fde047;margin-bottom:5px;"><b>🧠 Phân tích:</b> ${String(parsed.explanation || '').replace(/</g, '&lt;')}</div>${parsed.mergedSuggestion ? `<div style="background:#0b1120;border:1px dashed #34d399;border-radius:7px;padding:5px 7px;margin-bottom:6px;color:#a7f3d0;"><b>💡 Khuyên sửa thành:</b> ${String(parsed.mergedSuggestion).replace(/</g, '&lt;')}</div>` : ''}<div style="display:flex;gap:5px;flex-wrap:wrap;"><button type="button" id="kbMergeBtn" class="green small-btn" style="padding:5px 9px;">🔀 Gộp/Sửa theo Kẹo</button><button type="button" id="kbForceBtn" class="orange small-btn" style="padding:5px 9px;">⚡ Vẫn ép lưu</button><button type="button" id="kbCopyDevBtn" class="dark small-btn" style="padding:5px 9px;">📋 Copy gửi Dev</button></div>`;
      document.getElementById('kbCloseBtn').onclick = () => box.remove();
      document.getElementById('kbMergeBtn').onclick = async () => {
        const newText = String(parsed.mergedSuggestion || parsed.cleanRule || clean).trim();
        const keep = rules.filter((_, i) => !idxs.includes(i + 1)); keep.push(newText);
        keoMem.teachingRules = keep; applySystemSyncToMainPage('Kẹo gộp luật sạch');
        const savedOk = await sendKeoOpToSheet('replaceRules', { rules: keep }); box.remove();
        if (savedOk) notifyBoss('☁️ Đã gộp & lưu luật lên Sheet!', newText, { logChat: true });
        else notifyBoss('⚠️ Đã gộp trên máy nhưng CHƯA lên Sheet!', newText, { logChat: true });
      };
      document.getElementById('kbForceBtn').onclick = async () => {
        const fText = String(parsed.cleanRule || clean).trim(); if (!rules.includes(fText)) rules.push(fText);
        keoMem.teachingRules = rules; applySystemSyncToMainPage('Ép lưu luật');
        const savedOk = await sendKeoOpToSheet('addRule', { rule: fText }); box.remove();
        if (savedOk) notifyBoss('☁️ Đã ép lưu luật lên Sheet!', fText, { logChat: true });
        else notifyBoss('⚠️ Đã ép lưu trên máy nhưng CHƯA lên Sheet!', fText, { logChat: true });
      };
      document.getElementById('kbCopyDevBtn').onclick = async () => {
        const txt = `[KIẾN NGHỊ TỪ KẸO]\n- Luật đưa vào: ${clean}\n- Vấn đề (${v}): ${parsed.explanation || ''}\n- Đề xuất: ${parsed.devBrief || parsed.mergedSuggestion || ''}`;
        try { await navigator.clipboard.writeText(txt); document.getElementById('kbCopyDevBtn').textContent = '✅ Đã Copy!'; } catch { alert(txt); }
      };
    });
    appendChatMsg('sys', `⚠️ Luật mới CHƯA được lưu vì ${v === 'DUPLICATE' ? 'trùng luật cũ' : (v === 'CONFLICT' ? 'đá luật cũ' : 'rủi ro kỹ thuật')} — hãy bấm [🔀 Gộp/Sửa] hoặc [⚡ Vẫn ép lưu] ở khung viền vàng phía trên!`);
    notifyBoss(`🛡️ Kẹo phát hiện ${v === 'DUPLICATE' ? 'trùng luật' : (v === 'CONFLICT' ? 'đá luật cũ' : 'rủi ro kỹ thuật')}!`, 'Chưa lưu — bấm Gộp hoặc Vẫn ép lưu trong khung Kẹo ạ.', { logChat: false });
    return { ok: false, blocked: true, verdict: v, matchedIndices: idxs, explanation: parsed.explanation, mergedSuggestion: parsed.mergedSuggestion, devBrief: parsed.devBrief };
  }

  async function runFullAudit(focusPatchId = null) {
    const rules = Array.isArray(keoMem.teachingRules) ? keoMem.teachingRules : [], fp = analyzePatchesFingerprint();
    const prompt = `${APP_TECH_MAP}\n\nBẠN LÀ KẸO — KỸ SƯ TRƯỞNG KIỂM ĐỊNH LUẬT & CHỒNG LẤN CODE PATCH (95/100).\n${focusPatchId ? `🎯 Ông Chủ vừa nạp Patch "${focusPatchId}" — soi kỹ xem Patch cũ nào trùng/bị thay thế hoàn toàn!\n` : ''}- GU: ${JSON.stringify(keoMem.bossTaste)}\n- LUẬT (${rules.length} điều):\n${rules.map((r, i) => `#${i + 1}: ${r}`).join('\n')}\n- BẢN ĐỒ CODE & HOOK CÁC PATCH: ${JSON.stringify(fp.list)}\n- HÀM ĐANG BỊ NHIỀU PATCH GHI ĐÈ: ${JSON.stringify(fp.collisions)}\n\nNHIỆM VỤ:\n1. Soi trùng/xung đột LUẬT.\n2. Phân loại PATCH ĐANG BẬT:\n   - "safeToDisablePatches": Patch CŨ bị Patch mới bao trọn hoặc thừa hoàn toàn (tắt được không mất tính năng).\n   - "partialOverlapPatches": Patch CŨ đụng hàm nhưng CÓ TÍNH NĂNG RIÊNG cần giữ.\n   - Không đề xuất tắt nhóm Patch bổ trợ nhau (audio_studio_pro_v1, standalone_reply_comment_v1, keo_max_authority_pack_v1, keo_time_machine_and_brain_v1, boss_director_flow_v1).\nTrả JSON Tiếng Việt: {"healthScore":90,"summary":"...","ruleIssues":[{"type":"CONFLICT|DUPLICATE|TECH_RISK","detail":"...","fix":"..."}],"cleanSuggestedRules":["..."],"safeToDisablePatches":[{"patchId":"...","name":"...","replacedBy":"...","reason":"..."}],"partialOverlapPatches":[{"patchId":"...","name":"...","conflictWith":"...","uniqueFeature":"..."}],"devReport":"..."}`;
    const { parsed, modelUsed } = await callBrainAi(prompt);
    const rIssues = Array.isArray(parsed.ruleIssues) ? parsed.ruleIssues : [], cleanR = Array.isArray(parsed.cleanSuggestedRules) ? parsed.cleanSuggestedRules : [];
    const safeDis = (Array.isArray(parsed.safeToDisablePatches) ? parsed.safeToDisablePatches : []).filter(x => x && keoMem.appPatches.some(p => p.id === x.patchId && p.enabled !== false));
    const partOv = (Array.isArray(parsed.partialOverlapPatches) ? parsed.partialOverlapPatches : []).filter(x => x && keoMem.appPatches.some(p => p.id === x.patchId && p.enabled !== false));
    const sc = parseInt(parsed.healthScore, 10) || 88;
    showBrainCard((box) => {
      let html = `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;"><b style="color:#6ee7b7;">🩺 Điểm Sạch: ${sc}/100 (${modelUsed})</b><button type="button" id="kaCloseBtn" style="width:auto;margin:0;padding:2px 7px;background:#334155;font-size:11px;border-radius:99px;">✕</button></div><div style="margin-bottom:5px;">${String(parsed.summary || '').replace(/</g, '&lt;')}</div>`;
      if (safeDis.length) {
        html += `<div style="background:rgba(16,185,129,0.12);border:1px solid #10b981;border-radius:8px;padding:6px;margin-bottom:5px;"><b style="color:#6ee7b7;">🟢 Patch cũ trùng hoàn toàn — Tắt được (${safeDis.length}):</b>` + safeDis.map(sd => `<div style="margin-top:4px;display:flex;justify-content:space-between;align-items:center;gap:6px;"><span>• <b>${String(sd.name || sd.patchId).replace(/</g, '&lt;')}</b> (trùng ${String(sd.replacedBy || '').replace(/</g, '&lt;')}): ${String(sd.reason || '').replace(/</g, '&lt;')}</span><button type="button" class="orange small-btn ka-dis-one" data-pid="${String(sd.patchId).replace(/"/g, '&quot;')}" style="padding:3px 8px;flex-shrink:0;">⏸️ Tắt</button></div>`).join('') + (safeDis.length > 1 ? `<button type="button" id="kaDisAllSafeBtn" class="orange small-btn" style="margin-top:5px;padding:4px 9px;">⏸️ Tắt hết ${safeDis.length} Patch trùng (PIN)</button>` : '') + `</div>`;
      }
      if (partOv.length) {
        html += `<div style="background:rgba(234,179,8,0.12);border:1px solid #eab308;border-radius:8px;padding:6px;margin-bottom:5px;"><b style="color:#fde047;">🟡 Đụng hàm nhưng CÓ TÍNH NĂNG RIÊNG:</b><ul style="margin:3px 0 0 15px;padding:0;">${partOv.map(po => `<li><b>${String(po.name || po.patchId).replace(/</g, '&lt;')}</b> (đụng ${String(po.conflictWith || '').replace(/</g, '&lt;')}) ➔ Giữ riêng: <span style="color:#a7f3d0;">${String(po.uniqueFeature || '').replace(/</g, '&lt;')}</span></li>`).join('')}</ul></div>`;
      }
      if (rIssues.length) html += `<ul style="margin:0 0 6px 16px;padding:0;color:#fca5a5;">${rIssues.map(it => `<li><b>[${it.type}]</b> ${String(it.detail || '').replace(/</g, '&lt;')} ➔ <span style="color:#a7f3d0;">${String(it.fix || '').replace(/</g, '&lt;')}</span></li>`).join('')}</ul>`;
      if (!safeDis.length && !partOv.length && !rIssues.length) html += `<div style="color:#6ee7b7;margin-bottom:6px;">✅ Luật &amp; các Patch đang bật rất sạch, không chồng lấn thừa!</div>`;
      html += `<div style="display:flex;gap:5px;flex-wrap:wrap;">${cleanR.length && rIssues.length ? `<button type="button" id="kaApplyCleanBtn" class="green small-btn" style="padding:5px 9px;">✨ Tối ưu ${cleanR.length} luật sạch</button>` : ''}<button type="button" id="kaCopyDevBtn" class="dark small-btn" style="padding:5px 9px;">📋 Copy Kiến Nghị Gửi Dev</button></div>`;
      box.innerHTML = html;
      document.getElementById('kaCloseBtn').onclick = () => box.remove();
      box.querySelectorAll('.ka-dis-one').forEach(b => { b.onclick = async () => { if (!requirePinGuard('tạm tắt Patch ' + b.dataset.pid)) return; await disablePatchesSafely(b.dataset.pid); b.disabled = true; b.textContent = '✅ Đã tắt'; }; });
      document.getElementById('kaDisAllSafeBtn')?.addEventListener('click', async () => { if (!requirePinGuard(`tạm tắt ${safeDis.length} Patch trùng`)) return; await disablePatchesSafely(safeDis.map(x => x.patchId)); box.remove(); });
      document.getElementById('kaApplyCleanBtn')?.addEventListener('click', async () => {
        if (!requirePinGuard('tối ưu lại danh sách Luật')) return;
        keoMem.teachingRules = cleanR; applySystemSyncToMainPage('Kẹo tối ưu bộ luật');
        const ok = await sendKeoOpToSheet('replaceRules', { rules: cleanR }); box.remove();
        notifyBoss(ok ? `☁️ Đã tối ưu ${cleanR.length} luật sạch lên Sheet!` : `⚠️ Đã tối ưu trên máy nhưng CHƯA lên Sheet!`, '', { logChat: true });
      });
      document.getElementById('kaCopyDevBtn').onclick = async () => {
        const txt = `[KHÁM LUẬT & PATCH — ${sc}/100]\n- Tóm tắt: ${parsed.summary || ''}\n${safeDis.length ? `- Patch trùng tắt được: ${safeDis.map(x => x.patchId).join(', ')}\n` : ''}${partOv.length ? `- Patch có tính năng riêng: ${partOv.map(x => x.patchId + ': ' + x.uniqueFeature).join('; ')}\n` : ''}${rIssues.length ? `- Vấn đề luật: ${rIssues.map(it => `[${it.type}] ${it.detail}`).join('; ')}\n` : ''}- Kiến nghị Dev: ${parsed.devReport || ''}`;
        try { await navigator.clipboard.writeText(txt); document.getElementById('kaCopyDevBtn').textContent = '✅ Đã Copy!'; } catch { alert(txt); }
      };
    });
    const totW = safeDis.length + partOv.length + rIssues.length;
    notifyBoss(`🩺 Kẹo khám xong (${sc}/100)!`, totW ? `${safeDis.length} Patch tắt được • ${partOv.length} đụng có tính năng riêng • ${rIssues.length} lỗi luật.` : 'Hệ thống sạch đẹp!', { logChat: false });
    return { ok: true, healthScore: sc, safeToDisablePatches: safeDis, partialOverlapPatches: partOv, ruleIssues: rIssues, devReport: parsed.devReport };
  }

  async function navigateToSection(section, opts = {}) {
    const sec = String(section || '').toLowerCase(), api = getApi(), p = getAppPlanRef(); let targetEl = null;
    if (sec === 'settings') { const c = document.getElementById('settingsCard'); if (c) { c.style.display = 'block'; targetEl = c; } }
    else if (sec === 'theme') targetEl = document.querySelector('.theme-studio-box') || document.getElementById('step1Card');
    else if (sec === 'music') targetEl = document.getElementById('musicMasterSection');
    else if (sec === 'music_bank') { const c = document.getElementById('musicBankContainer'), b = document.getElementById('toggleMusicBankBtn'); if (c) { c.style.display = 'block'; if (b) b.textContent = '🙈 Ẩn Kho Nhạc'; targetEl = c; } }
    else if (sec === 'videos') targetEl = document.getElementById('vQueueList') || document.getElementById('step1Card');
    else if (sec === 'learn' || sec === 'stickers_vault') { const c = document.getElementById('learnBoxBody'), b = document.getElementById('toggleLearnBoxBtn'); if (c) { c.style.display = 'block'; if (b) b.textContent = '🙈 Ẩn Học Mẫu'; targetEl = document.querySelector('.learn-box') || c; } }
    else if (sec === 'topics') { const box = document.getElementById('aiTopicSuggestionsBox'); targetEl = (box && box.style.display !== 'none') ? box : document.getElementById('aiScanTopicsBtn'); }
    else if (sec === 'preview') { if (!p || !p.length) return { ok: false, error: 'Chưa dựng video.' }; const rc = document.getElementById('reviewCard'); if (rc) rc.style.display = 'block'; targetEl = document.getElementById('previewCanvas'); }
    else if (sec === 'hook') { if (!p || !p.length) return { ok: false, error: 'Chưa dựng video.' }; document.getElementById('reviewCard').style.display = 'block'; const hs = p.find(s => s.isHook) || p[0]; if (hs && api) await api.seekAndPreview(hs.start + 0.35); targetEl = document.getElementById('visualHookBar') || document.getElementById('previewCanvas'); }
    else if (sec === 'titles') { if (!p || !p.length) return { ok: false, error: 'Chưa dựng video.' }; document.getElementById('reviewCard').style.display = 'block'; targetEl = document.getElementById('titlesHashtagsBox'); }
    else if (sec === 'scene') {
      if (!p || !p.length) return { ok: false, error: 'Chưa dựng video.' };
      document.getElementById('reviewCard').style.display = 'block';
      const idxNum = Math.max(1, Math.min(p.length, parseInt(opts.sceneIdx, 10) || 1)), seg = p.find(s => s.idx === idxNum) || p[0];
      if (seg) { seg._expanded = true; try { window.renderBeatsUI?.(); } catch {} if (api) await api.seekAndPreview(seg.start + Math.min(0.25, (seg.dur || 1) * 0.3)); targetEl = document.querySelectorAll('#beatsContainer .scene-card')[seg.idx - 1] || document.getElementById('beatsContainer'); }
    } else if (sec === 'export') { if (!p || !p.length) return { ok: false, error: 'Cần dựng video xong mới xuất MP4 được ạ!' }; const ec = document.getElementById('exportCard'); if (ec) { ec.style.display = 'block'; targetEl = ec; } }
    if (!targetEl) return { ok: false, error: `Không tìm thấy mục "${section}".` };
    if (opts.minimize !== false) minimizePopupForVisual(`🍬 Đã mở mục "${sec}" (Bấm quay lại)`);
    setTimeout(() => flashHighlightEl(targetEl), 120);
    return { ok: true, navigatedTo: sec };
  }

  function resetPatchDomRuntime(pId) {
    if (activeJsCleanups[pId]) { try { activeJsCleanups[pId](); } catch {} delete activeJsCleanups[pId]; }
    executedJsPatchIds.delete(pId);
    delete executedJsCodeMap[pId];
    delete patchRuntimeErrors[pId];
  }

  function applyAllAppPatches() {
    keoMem.appPatches = filterActivePatches(keoMem.appPatches);
    const patches = keoMem.appPatches;
    const tkInp = document.getElementById('tkUrlInput'), fetchBtn = document.getElementById('fetchTkBtn');
    const fb1 = document.getElementById('fbAltLink1'), fb2 = document.getElementById('fbAltLink2'), hideFbOn = hasPatch('hide_facebook_ui');
    if (tkInp) { if (!tkInp.dataset.keoOrigPlaceholder) tkInp.dataset.keoOrigPlaceholder = tkInp.placeholder || ''; tkInp.placeholder = hideFbOn ? 'Dán link TikTok...' : tkInp.dataset.keoOrigPlaceholder; }
    if (fetchBtn) {
      if (!fetchBtn.dataset.keoOrigText) fetchBtn.dataset.keoOrigText = fetchBtn.textContent || '';
      fetchBtn.textContent = hideFbOn ? '⚡ Lấy Nhạc/Vid (TikTok)' : fetchBtn.dataset.keoOrigText;
      if (!fbHooksBound) {
        fbHooksBound = true;
        fetchBtn.addEventListener('click', (ev) => {
          if (!hasPatch('hide_facebook_ui')) return;
          if (/facebook\.com|fb\.watch|fb\.com/i.test((document.getElementById('tkUrlInput')?.value || '').trim())) {
            ev.stopImmediatePropagation(); ev.preventDefault();
            const st = document.getElementById('tkStatus'); if (st) st.textContent = '⚠️ Đã tắt lấy link Facebook — hãy dán link TikTok!';
          }
        }, true);
      }
    }
    [fb1, fb2].forEach(el => { if (!el) return; if (el.dataset.keoOrigDisplay === undefined) el.dataset.keoOrigDisplay = el.style.display || ''; el.style.display = hideFbOn ? 'none' : el.dataset.keoOrigDisplay; });
    document.querySelectorAll('#musicMasterSection label, #step1Card label').forEach(lb => {
      if (!lb.dataset.keoOrigText && lb.textContent?.includes('TikTok & Facebook')) lb.dataset.keoOrigText = lb.textContent;
      if (lb.dataset.keoOrigText) lb.textContent = hideFbOn ? lb.dataset.keoOrigText.replace('TikTok & Facebook', 'TikTok') : lb.dataset.keoOrigText;
    });

    const mSel = document.getElementById('geminiModelSelect');
    if (mSel && !modelHooksBound) { modelHooksBound = true; mSel.addEventListener('change', (ev) => { if (ev.isTrusted) mSel.dataset.keoUserPicked = '1'; }); }
    if (hasPatch('default_model_flash_lite') && mSel) {
      const opt = Array.from(mSel.options).find(o => o.value === 'gemini-3.5-flash-lite') || Array.from(mSel.options).find(o => o.value.includes('3.5-flash-lite'));
      if (opt && mSel.dataset.keoUserPicked !== '1') { if (mSel.value !== opt.value) { mSel.value = opt.value; mSel.dispatchEvent(new Event('change')); } try { localStorage.setItem('catamthanh_gemini_model', opt.value); } catch {} }
    }

    const activeCssIds = new Set(), activeJsIds = new Set();
    for (const p of patches) {
      if (!p || !p.id) continue; const pId = normalizePatchId(p.id); if (BUILTIN_PATCH_CATALOG[pId]) continue;
      if (p.enabled === false) {
        if (p.action === 'run_js') resetPatchDomRuntime(pId);
        if (p.selector) { try { document.querySelectorAll(p.selector).forEach(el => { if (p.action === 'hide_el' && el.dataset.keoPatchOrigDisplay !== undefined) el.style.display = el.dataset.keoPatchOrigDisplay; else if (p.action === 'set_text' && el.dataset.keoPatchOrigText !== undefined) el.textContent = el.dataset.keoPatchOrigText; }); } catch {} }
        continue;
      }
      if (p.action === 'add_css') {
        const cssText = String(p.css || p.value || '').trim();
        if (cssText) { activeCssIds.add(pId); let stEl = document.querySelector(`style[data-keo-patch-css="${CSS.escape ? CSS.escape(pId) : pId}"]`); if (!stEl) { stEl = document.createElement('style'); stEl.dataset.keoPatchCss = pId; document.head.appendChild(stEl); } if (stEl.textContent !== cssText) stEl.textContent = cssText; }
        continue;
      }
      if (p.action === 'run_js') {
        if (!p._trustedManual) continue;
        const code = String(p.code || p.value || '').trim();
        // Nếu người dùng sửa code patch trực tiếp trên Sheet -> tự reset để chạy code mới
        if (executedJsPatchIds.has(pId) && executedJsCodeMap[pId] !== code) {
          resetPatchDomRuntime(pId);
        }
        activeJsIds.add(pId);
        if (!executedJsPatchIds.has(pId)) {
          executedJsPatchIds.add(pId);
          executedJsCodeMap[pId] = code;
          if (code) {
            try {
              const fn = new Function('ctx', code);
              const cl = fn({ patch: p, api: getApi(), keo: window.KEO_ASSISTANT, mem: keoMem, notify: notifyBoss, registerTool: (d, h) => window.KEO_ASSISTANT.registerTool(d, h), unregisterTool: (n) => window.KEO_ASSISTANT.unregisterTool(n), reloadSync: () => applySystemSyncToMainPage('patch js') });
              if (typeof cl === 'function') activeJsCleanups[pId] = cl;
              delete patchRuntimeErrors[pId];
            } catch (err) { patchRuntimeErrors[pId] = err.message || String(err); }
          }
        }
        continue;
      }
      if (!p.selector) continue;
      try {
        document.querySelectorAll(p.selector).forEach(el => {
          if (p.action === 'hide_el') { if (el.dataset.keoPatchOrigDisplay === undefined) el.dataset.keoPatchOrigDisplay = el.style.display || ''; el.style.display = 'none'; }
          else if (p.action === 'show_el') el.style.display = '';
          else if (p.action === 'set_text' && p.value !== undefined) { if (el.dataset.keoPatchOrigText === undefined) el.dataset.keoPatchOrigText = el.textContent || ''; el.textContent = String(p.value); }
          else if (p.action === 'set_placeholder' && p.value !== undefined) el.placeholder = String(p.value);
          else if (p.action === 'set_value' && p.value !== undefined) { if (el.type === 'checkbox') el.checked = !!p.value; else el.value = String(p.value); el.dispatchEvent(new Event('change')); }
        });
      } catch {}
    }
    document.querySelectorAll('style[data-keo-patch-css]').forEach(el => { if (!activeCssIds.has(el.dataset.keoPatchCss)) el.remove(); });
    // Dọn sạch các Patch JS vừa bị xóa trực tiếp trên Sheet
    Array.from(executedJsPatchIds).forEach(id => { if (!activeJsIds.has(id)) resetPatchDomRuntime(id); });
    Object.keys(activeJsCleanups).forEach(id => { if (!activeJsIds.has(id)) resetPatchDomRuntime(id); });
    updateFabWakeBadge();
  }

  function upsertAppPatch(patchObj, opts = {}) {
    if (!patchObj || !patchObj.id) return { ok: false, error: 'Thiếu id patch.' };
    const normId = normalizePatchId(patchObj.id), isJs = patchObj.action === 'run_js';
    if (REMOVED_PATCH_IDS.has(normId)) return { ok: false, error: 'Tính năng này đã tích hợp sẵn hoặc không tương thích.' };
    if (isJs && !opts.fromManualImport) return { ok: false, error: 'Patch JS chỉ được nạp qua nút "🧩 Nạp Patch" hoặc dán trực tiếp lên Sheet.' };
    const idx = keoMem.appPatches.findIndex(x => x && normalizePatchId(x.id) === normId), prev = idx >= 0 ? keoMem.appPatches[idx] : null;
    const clean = { id: normId, kind: patchObj.kind || (BUILTIN_PATCH_CATALOG[normId] ? 'builtin' : (isJs ? 'custom_feature_patch' : 'custom_ui_patch')), name: String(patchObj.name || BUILTIN_PATCH_CATALOG[normId] || normId), enabled: patchObj.enabled !== false, selector: patchObj.selector || '', action: patchObj.action || '', value: patchObj.value, css: patchObj.css || '', code: patchObj.code || '', _trustedManual: isJs ? true : !!(prev && prev._trustedManual) };
    if (isJs) resetPatchDomRuntime(normId);
    if (idx >= 0) keoMem.appPatches[idx] = clean; else keoMem.appPatches.push(clean);
    return { ok: true, id: normId, name: clean.name, clean };
  }

  async function manageHookByKeo(args = {}) {
    const api = getApi(), p = getAppPlanRef(), sel = document.getElementById('templateSelect'), act = String(args.action || 'edit_layer').toLowerCase();
    if (args.templateId && sel) {
      const tid = String(args.templateId).trim();
      if (Array.from(sel.options).some(o => o.value === tid)) { if (sel.value !== tid) { sel.value = tid; sel.dispatchEvent(new Event('change')); } }
      else return { ok: false, error: `Không thấy mẫu Hook "${tid}".` };
    }
    const curTplId = sel ? sel.value : 'dynamic-ai-dna';
    if (curTplId === 'gu-chi-hien' && window.CHI_HIEN_HOOK_BRIDGE) {
      const res = await window.CHI_HIEN_HOOK_BRIDGE.handle(args);
      if (res?.ok) { await navigateToSection('hook', { minimize: true }); notifyBoss('🔔 Kẹo đã chỉnh Hook (Gu chị Hiền)!', res.summary || ''); }
      return res;
    }
    if (curTplId === 'dynamic-ai-dna') {
      if (!window.ACTIVE_HOOK_DNA || !Array.isArray(window.ACTIVE_HOOK_DNA.layers)) window.ACTIVE_HOOK_DNA = { version: 2, layers: [] };
      const layers = window.ACTIVE_HOOK_DNA.layers;
      if (act === 'switch_template') { if (p?.length) await navigateToSection('hook', { minimize: true }); notifyBoss('🔔 Đã đổi mẫu Hook!', curTplId); return { ok: true, templateId: curTplId }; }
      if (act === 'add_layer') {
        const txt = String(args.text || '').trim(); if (!txt) return { ok: false, error: 'Thiếu chữ lớp mới!' };
        layers.push({ id: `k_lay_${Date.now().toString(36)}`, role: ['badge', 'headline', 'highlight', 'subline', 'tag', 'decor'].includes(args.role) ? args.role : 'subline', text: txt, x: Math.max(0.14, Math.min(0.86, Number(args.x ?? 0.5))), y: Math.max(0.12, Math.min(0.75, Number(args.y ?? (0.54 + Math.min(3, layers.length) * 0.04)))), scale: Math.max(0.45, Math.min(1.85, Number(args.scale ?? 0.86))), font: args.font || 'bold', color: args.color || '#FFFDF7', bg: args.bg || '#160D1E', bgStyle: args.bgStyle || (args.bg === 'none' ? 'none' : 'torn-sticker'), underlineStyle: 'none', anim: args.anim || 'pop', curved: 0, glowColor: '', stroke: args.stroke || '#160D1E', strokeW: Number(args.strokeW ?? (args.bg === 'none' ? 8 : 0)), shadowColor: 'rgba(0,0,0,0.45)', rotate: 0, zIndex: layers.length + 1, userEdited: true });
      } else if (act === 'remove_layer') {
        if (!layers.length) return { ok: false, error: 'Không có lớp để xóa!' };
        const q = String(args.matchText || args.layerId || '').toLowerCase().trim();
        const rIdx = q ? layers.findIndex(l => l.id === args.layerId || l.role === q || String(l.text || '').toLowerCase().includes(q)) : (layers.length - 1);
        if (rIdx < 0) return { ok: false, error: 'Không tìm thấy lớp.' };
        layers.splice(rIdx, 1);
      } else {
        const q = String(args.matchText || args.layerId || args.role || '').toLowerCase().trim();
        const t = layers.find(l => l.id === args.layerId || l.role === q || (q && String(l.text || '').toLowerCase().includes(q))) || layers[0];
        if (!t) return { ok: false, error: 'Không thấy lớp cần sửa.' };
        if (args.text !== undefined) t.text = String(args.text); if (args.color) t.color = args.color; if (args.bg !== undefined) t.bg = args.bg; if (args.bgStyle) t.bgStyle = args.bgStyle;
        if (args.scale !== undefined) t.scale = Math.max(0.45, Math.min(1.85, Number(args.scale)));
        if (args.y !== undefined) t.y = Math.max(0.12, Math.min(0.75, Number(args.y)));
        t.userEdited = true;
      }
      try { window.renderTemplateFields?.(); } catch {}
      const dInp = document.getElementById('hookDnaJsonInput'); if (dInp) dInp.value = JSON.stringify(window.ACTIVE_HOOK_DNA, null, 2);
      try { window.scheduleAutoSave?.(); } catch {}
      if (p?.length) { const hs = p.find(s => s.isHook) || p[0]; if (api) await api.seekAndPreview(hs.start + 0.35); await navigateToSection('hook', { minimize: true }); }
      notifyBoss('🔔 Kẹo đã cập nhật Hook!', `${act}: ${args.text || args.matchText || curTplId}`);
      return { ok: true, templateId: curTplId, totalLayers: layers.length };
    }
    const fields = Array.from(document.querySelectorAll('#dynamicFields .tpl-field'));
    if (fields.length && args.text !== undefined) {
      const inp = fields.find(i => i.dataset.key === args.role || i.dataset.key === args.layerId) || fields[0];
      inp.value = String(args.text); inp.dispatchEvent(new Event('input'));
      if (p?.length) await navigateToSection('hook', { minimize: true });
      notifyBoss('🔔 Kẹo đã sửa chữ Hook!', `${inp.dataset.key}: "${args.text}"`);
      return { ok: true, templateId: curTplId };
    }
    return { ok: false, error: `Mẫu "${curTplId}" chưa hỗ trợ thêm lớp động.` };
  }

  function patchStudioApiCapabilities() {
    const api = getApi(); if (!api) return false;
    api.navigateToSection = navigateToSection;
    if (typeof api.reorderScenes !== 'function') {
      api.reorderScenes = async function ({ mode = 'move', fromIdx = 1, toIdx = -1 } = {}) {
        const p = getAppPlanRef(); if (!p || !p.length) return { ok: false, error: 'Chưa có cảnh nào!' };
        const fromPos = Math.max(0, Math.min(p.length - 1, (parseInt(fromIdx, 10) || 1) - 1));
        let targetPos = parseInt(toIdx, 10); targetPos = (isNaN(targetPos) || targetPos <= 0 || targetPos > p.length) ? p.length - 1 : Math.max(0, Math.min(p.length - 1, targetPos - 1));
        if (mode === 'delete') { if (p.length <= 1) return { ok: false, error: 'Phải còn ít nhất 1 cảnh!' }; p.splice(fromPos, 1); }
        else if (mode === 'swap') { const tmp = p[fromPos]; p[fromPos] = p[targetPos]; p[targetPos] = tmp; }
        else { const m = p.splice(fromPos, 1); if (m.length) p.splice(targetPos, 0, m[0]); }
        p.forEach(s => { s.userEdited = true; });
        try { window.rebalancePlanDurations?.(); window.renderBeatsUI?.(); window.scheduleAutoSave?.(); } catch {}
        const seg = mode === 'delete' ? p[Math.min(fromPos, p.length - 1)] : p[targetPos];
        if (seg) await navigateToSection('scene', { sceneIdx: seg.idx, minimize: true });
        return { ok: true, mode, totalScenes: p.length, newOrder: p.map(s => `#${s.numStr}(${s.dur.toFixed(1)}s)`).join(' ➔ ') };
      };
    }
    if (typeof api.focusVisualTarget !== 'function') {
      api.focusVisualTarget = async ({ sceneIdx = null, focusHookBar = false, minimize = true } = {}) => focusHookBar ? navigateToSection('hook', { minimize }) : (sceneIdx ? navigateToSection('scene', { sceneIdx, minimize }) : { ok: true });
    }
    return true;
  }

  function wrapRestoreDraftHook() {
    try {
      if (typeof window.restoreDraftOnLoad === 'function' && !window.restoreDraftOnLoad._keoWrapped) {
        const orig = window.restoreDraftOnLoad;
        window.restoreDraftOnLoad = async function (...args) { const r = await orig.apply(this, args); setTimeout(() => applySystemSyncToMainPage('sau restoreDraft'), 80); return r; };
        window.restoreDraftOnLoad._keoWrapped = true;
      }
    } catch {}
  }

  function isEnglishThinkingBlock(txt) { const s = String(txt || '').trim(); if (!s) return true; const vi = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(s); return !vi && (/^\*\*[^*]+\*\*/.test(s) || /\b(I've|I'm|I am|My goal|The user|Let me|Confirming)\b/.test(s)); }
  function isGoodbyePhrase(txt) { let s = String(txt || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch {} return /\b(tam biet|bye|bye bye|pai pai|ngat di|tat mic|tat live|ngung di|thoi nghi|het roi)\b/.test(s.replace(/đ/g, 'd')); }
  function isPureUserTurn(turn) { return !!(turn && turn.role === 'user' && Array.isArray(turn.parts) && turn.parts.some(p => !p.functionResponse)); }
  function trimChatHistorySafely(arr, max = 8) { if (!Array.isArray(arr) || !arr.length) return []; let st = 0; if (arr.length > max) { const t = arr.length - max; let f = -1; for (let i = t; i < arr.length; i++) if (isPureUserTurn(arr[i])) { f = i; break; } if (f < 0) for (let i = t - 1; i >= 0; i--) if (isPureUserTurn(arr[i])) { f = i; break; } st = f >= 0 ? f : arr.length; } const sl = arr.slice(st); while (sl.length && !isPureUserTurn(sl[0])) sl.shift(); return sl; }

  function applyRemoteSheetDataToLocal(rem) {
    if (!rem || typeof rem !== 'object') return;
    const rBt = { ...(rem.bossTaste || {}) };
    const rawRemP = Array.isArray(rem.appPatches) ? rem.appPatches : (Array.isArray(rBt._appPatches) ? rBt._appPatches : []);
    delete rBt._appPatches; delete rBt._installedSkills;
    // Patch JS nằm sẵn trên Sheet chính chủ -> tự tin cậy chạy lại kể cả sau khi Safari reset
    const cleanPatches = filterActivePatches(rawRemP).map(p => (
      p && p.action === 'run_js' ? { ...p, _trustedManual: true } : p
    ));
    keoMem = {
      ...keoMem,
      ...rem,
      bossTaste: { ...DEFAULT_MEMORY.bossTaste, ...rBt },
      teachingRules: Array.isArray(rem.teachingRules) ? rem.teachingRules : [],
      installedSkills: Array.isArray(rem.installedSkills) && rem.installedSkills.length ? rem.installedSkills : [...DEFAULT_MEMORY.installedSkills],
      appPatches: cleanPatches,
      pngStickerNotes: (rem.pngStickerNotes && typeof rem.pngStickerNotes === 'object') ? rem.pngStickerNotes : {}
    };
    saveLocalMemory();
  }

  // SHEET-FIRST: Kéo từ Google Sheet luôn thắng tuyệt đối — KHÔNG BAO GIỜ đẩy bộ nhớ rỗng từ máy lên đè Sheet!
  async function syncKeoFromSheet(silent = true) {
    const { sheetUrl, sheetId } = await resolveSheetConfigSafe();
    if (!sheetUrl) {
      if (!silent) setKeoStatus('⚠️ Chưa có link Google Sheet (cài ở Cài đặt hoặc DEFAULT_SHEET_URL).');
      return false;
    }
    try {
      const sep = sheetUrl.includes('?') ? '&' : '?', ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 11000);
      const res = await fetch(`${sheetUrl}${sep}action=keoLoad&sheetId=${encodeURIComponent(sheetId || '')}&_t=${Date.now()}`, { signal: ctrl.signal });
      clearTimeout(tm);
      const json = await res.json().catch(() => null);
      if (json?.ok && json.data) {
        hasSyncedFromSheet = true;
        applyRemoteSheetDataToLocal(json.data);
        applySystemSyncToMainPage('Sheet KeoTroLy');
        if (Array.isArray(json.warnings) && json.warnings.length) {
          notifyBoss('⚠️ Sheet KeoTroLy có dòng bị lỗi JSON!', json.warnings.slice(0, 2).join(' | '), { logChat: true });
        } else if (!silent) {
          notifyBoss('☁️ Đã kéo chuẩn từ Sheet KeoTroLy!', `${keoMem.teachingRules.length} luật gu • ${keoMem.appPatches.filter(x => x.enabled !== false).length} bản vá.`);
        }
        return true;
      }
      if (json?.ok && json.data === null) {
        // Sheet thực sự trống hoàn toàn -> chỉ đánh dấu đã kiểm tra, giữ nguyên mặc định trên máy
        hasSyncedFromSheet = true;
      }
    } catch {}
    if (!silent) setKeoStatus('💾 Chưa kết nối được Sheet — đang giữ bản cục bộ.');
    return false;
  }

  // GỬI THAO TÁC NGUYÊN TỬ LÊN SHEET (Server tự đọc Sheet mới nhất rồi mới ghép lệnh)
  async function sendKeoOpToSheet(op, payload = {}) {
    saveLocalMemory();
    const { sheetUrl, sheetId } = await resolveSheetConfigSafe();
    if (!sheetUrl) {
      setKeoStatus('💾 Đã lưu tạm trên máy (chưa có link Google Sheet).');
      return false;
    }
    try {
      const res = await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'keoOp',
          sheetId: sheetId || '',
          op,
          payload,
          fallbackData: hasSyncedFromSheet ? null : keoMem
        })
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && json.data) {
        hasSyncedFromSheet = true;
        applyRemoteSheetDataToLocal(json.data);
        applySystemSyncToMainPage('Sheet KeoTroLy');
        setKeoStatus('☁️ Đã lưu chắc chắn lên Sheet "KeoTroLy"!');
        return true;
      }
      // Fallback nếu Code.gs chưa cập nhật action keoOp
      return await saveKeoToSheet();
    } catch (e) {
      setKeoStatus('⚠️ Lỗi mạng khi lưu Sheet: ' + e.message);
      notifyBoss('⚠️ Lỗi mạng khi lưu Sheet!', e.message, { silentSound: true });
      return false;
    }
  }

  async function saveKeoToSheet(forceOverwrite = false) {
    const localOk = saveLocalMemory();
    const { sheetUrl, sheetId } = await resolveSheetConfigSafe();
    if (!sheetUrl) {
      setKeoStatus(localOk ? '💾 Đã lưu trên máy (chưa cài link Google Sheet).' : '❌ Bộ nhớ máy đầy & chưa có link Sheet!');
      return false;
    }
    if (!hasSyncedFromSheet && !forceOverwrite) {
      // Bảo vệ: chưa tải Sheet lần nào thì kéo về trước để không đè nhầm
      await syncKeoFromSheet(true);
    }
    try {
      const res = await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'keoSave', sheetId: sheetId || '', forceOverwrite: !!forceOverwrite, data: keoMem })
      });
      const json = await res.json().catch(() => null);
      if (json?.ok) {
        if (json.data) { applyRemoteSheetDataToLocal(json.data); applySystemSyncToMainPage('Sheet KeoTroLy'); }
        setKeoStatus('☁️ Đã đồng bộ từng dòng lên tab "KeoTroLy"!');
        return true;
      }
      const errMsg = json?.error || `HTTP ${res.status}`;
      setKeoStatus('⚠️ Lỗi lưu Sheet: ' + errMsg);
      notifyBoss('⚠️ Chưa lưu được lên Sheet!', errMsg, { silentSound: true });
    } catch (e) {
      setKeoStatus('⚠️ Lỗi mạng khi lưu Sheet: ' + e.message);
      notifyBoss('⚠️ Lỗi mạng khi lưu Sheet!', e.message, { silentSound: true });
    }
    return false;
  }

  async function callKeoRestSmart(payload, preferModels = KEO_CHAT_MODELS) {
    const api = getApi(), keys = api ? api.getGeminiKeys() : [];
    if (!keys.length) throw new Error('Chưa nhập Gemini API Key hợp lệ!');
    let lastErr = null;
    for (const model of preferModels) {
      for (let kIdx = 0; kIdx < keys.length; kIdx++) {
        setKeoStatus(`🤖 Kẹo xử lý (${model} • Key ${kIdx + 1}/${keys.length})...`);
        const ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 38000);
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keys[kIdx])}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal, body: JSON.stringify(payload) });
          clearTimeout(tm); const data = await res.json().catch(() => ({}));
          if (res.ok) return { data, modelUsed: model };
          lastErr = new Error(`${model} (Key #${kIdx + 1}): ${data?.error?.message || res.status}`);
        } catch (e) { clearTimeout(tm); lastErr = e; }
      }
    }
    throw lastErr || new Error('Tất cả Key/Model đang hết lượt.');
  }

  function injectKeoDom() {
    if (document.getElementById('keoFabBtn')) return;
    const style = document.createElement('style');
    style.textContent = `#keoFabBtn{position:fixed;right:14px;bottom:16px;z-index:9990;width:auto;margin:0;padding:11px 15px;border-radius:99px;background:linear-gradient(135deg,#ff5ca8,#160d1e);color:#fffdf7;border:2px solid #f5ee9e;box-shadow:0 10px 28px rgba(255,92,168,0.45);font-size:13.5px;font-weight:900;display:flex;align-items:center;gap:6px;cursor:pointer}#keoPopupOverlay{display:none;position:fixed;inset:0;z-index:9995;background:rgba(5,9,18,0.86);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);padding:10px;align-items:center;justify-content:center}#keoPopupOverlay.open{display:flex}.keo-modal{width:100%;max-width:520px;max-height:94vh;display:flex;flex-direction:column;background:#0f172a;border:2px solid #ff64a8;border-radius:18px;overflow:hidden;box-shadow:0 24px 64px rgba(255,92,168,0.32)}.keo-head{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:9px 11px;background:linear-gradient(135deg,#1e112a,#0b1120);border-bottom:1px solid #334155}.keo-head-title{font-size:14px;font-weight:900;color:#ff9ec7}.keo-head-sub{font-size:10.5px;color:#f5ee9e;font-weight:700}.keo-head-btns{display:flex;gap:5px;flex-shrink:0}.keo-mini-btn{width:auto;margin:0;padding:6px 9px;border-radius:99px;background:#334155;color:#fff;font-size:11px;font-weight:800}.keo-projector{background:#070b14;border-bottom:1px solid #334155;padding:9px 10px;max-height:240px;overflow-y:auto}.keo-proj-tabs{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:7px}.keo-ptab{width:auto;margin:0;padding:4px 9px;font-size:11px;border-radius:99px;background:#1e293b;border:1px solid #475569;color:#cbd5e1;font-weight:800}.keo-ptab.active{background:linear-gradient(135deg,#f4a7bb,#f5ee9e);color:#160d1e;border-color:#fffdf7}.keo-proj-body{font-size:11.5px;color:#e2e8f0;line-height:1.45}.keo-stk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px}.keo-stk-card{background:#11192b;border:1px solid #334155;border-radius:9px;padding:6px;text-align:center;font-size:10.5px}.keo-stk-card img{width:52px;height:52px;object-fit:contain;display:block;margin:0 auto 4px}.keo-scene-strip{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}.keo-scene-mini{flex:0 0 74px;background:#11192b;border:1px solid #334155;border-radius:8px;padding:4px;text-align:center;font-size:10px;cursor:pointer}.keo-scene-mini img{width:64px;height:112px;object-fit:cover;border-radius:5px;display:block;margin:0 auto 3px}.keo-title-box{background:#11192b;border:1px solid #334155;border-radius:9px;padding:7px 9px;margin-bottom:6px}.keo-patch-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-bottom:1px dashed #1e293b}.keo-patch-row:last-child{border-bottom:none}.keo-switch-btn{width:auto;margin:0;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:900;cursor:pointer;border:1px solid transparent}.keo-switch-btn.on{background:#059669;color:#fff;border-color:#6ee7b7}.keo-switch-btn.off{background:#1e293b;color:#94a3b8;border-color:#475569}.keo-copy-btn{width:auto;margin:4px 0 0;padding:4px 9px;font-size:11px;border-radius:99px;background:#0284c7;color:#fff}.keo-quick-row{display:flex;gap:5px;overflow-x:auto;padding:7px 10px 4px;background:#0b1120}.keo-qchip{width:auto;margin:0;padding:5px 10px;font-size:11px;border-radius:99px;background:#1e293b;border:1px solid #475569;color:#f5ee9e;white-space:nowrap;flex-shrink:0}.keo-chat{flex:1;min-height:120px;max-height:220px;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:7px;background:#0b1120}.keo-msg{max-width:88%;padding:8px 10px;border-radius:12px;font-size:12.5px;line-height:1.45;word-break:break-word}.keo-msg.user{align-self:flex-end;background:#1d4ed8;color:#fff;border-bottom-right-radius:3px}.keo-msg.keo{align-self:flex-start;background:#1e112a;border:1px solid #ff64a8;color:#fffdf7;border-bottom-left-radius:3px}.keo-msg.sys{align-self:center;background:#0f172a;border:1px dashed #38bdf8;color:#7dd3fc;font-size:11px;text-align:center;max-width:96%}.keo-foot{padding:8px 10px;background:#070b14;border-top:1px solid #334155}.keo-live-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap}.keo-live-btn{width:auto;margin:0;padding:7px 12px;border-radius:99px;font-size:12px;background:linear-gradient(135deg,#059669,#10b981);color:#fff}.keo-live-btn.on{background:linear-gradient(135deg,#dc2626,#ea580c);animation:keoPulse 1.3s infinite}@keyframes keoPulse{0%{box-shadow:0 0 0 0 rgba(239,68,68,0.6)}70%{box-shadow:0 0 0 10px rgba(239,68,68,0)}100%{box-shadow:0 0 0 0 rgba(239,68,68,0)}}.keo-input-row{display:grid;grid-template-columns:1fr auto;gap:6px;align-items:center}.keo-input-row input{margin:0;padding:9px 11px;font-size:16px;border-radius:10px}.keo-input-row button{width:auto;margin:0;padding:9px 14px;font-size:13px;border-radius:10px}#keoStatusLine{font-size:11px;color:#34d399;min-height:15px;margin-top:4px;text-align:center}`;
    document.head.appendChild(style);

    const fab = document.createElement('button'); fab.id = 'keoFabBtn'; fab.type = 'button';
    fab.onclick = () => window.KEO_ASSISTANT.open(); document.body.appendChild(fab); updateFabWakeBadge();

    const overlay = document.createElement('div'); overlay.id = 'keoPopupOverlay';
    overlay.innerHTML = `<div class="keo-modal" role="dialog" aria-modal="true"><div class="keo-head"><div><div class="keo-head-title">🍬 Kẹo — Não V2.2 (Sheet Gốc • Chống Reset)</div><div class="keo-head-sub">Kéo chuẩn từ Sheet • Chép/Xóa thẳng trên Sheet • Ting-Ting</div></div><div class="keo-head-btns"><button type="button" class="keo-mini-btn" id="keoClearChatBtn" style="background:#475569;">🧹 Mới</button><button type="button" class="keo-mini-btn" id="keoPeekAppBtn" style="background:#0284c7;">👁️ Xem App</button><button type="button" class="keo-mini-btn" id="keoCloseBtn">✕</button></div></div><div class="keo-projector"><div class="keo-proj-tabs"><button type="button" class="keo-ptab active" data-ptab="scenes">🎬 Máy chiếu Video</button><button type="button" class="keo-ptab" data-ptab="titles_hashtags">✍️ Tiêu đề &amp; 5 Hashtag</button><button type="button" class="keo-ptab" data-ptab="stickers">🎀 Sticker đã học</button><button type="button" class="keo-ptab" data-ptab="taste">🧠 Gu &amp; Miếng Vá</button></div><div class="keo-proj-body" id="keoProjectorBody"></div></div><div class="keo-quick-row"><button type="button" class="keo-qchip" id="keoImportPatchBtn" style="background:#0f766e;border-color:#5eead4;">🧩 Nạp Patch</button><button type="button" class="keo-qchip" id="keoTeachBtn" style="background:#6d28d9;border-color:#c4b5fd;">🎓 Dạy Kẹo</button><button type="button" class="keo-qchip" data-q="Kẹo ẩn bỏ phần lấy link Facebook trên App đi, lưu lên Sheet luôn">🚫 Bỏ Link FB</button><button type="button" class="keo-qchip" data-q="Kẹo đặt model mặc định sang gemini-3.5-flash-lite và lưu lên Sheet">⚡ Mặc định 3.5 Lite</button><button type="button" class="keo-qchip" data-q="Chuyển cảnh 1 xuống cuối và mở lên cho tôi xem">🔀 Đưa cảnh 1 ra sau</button></div><div class="keo-chat" id="keoChatLog"></div><div class="keo-foot"><div class="keo-live-bar"><button type="button" class="keo-live-btn" id="keoLiveBtn">🎙️ Bật Kẹo Live (25s tự tắt)</button><label style="display:inline-flex;align-items:center;gap:5px;margin:0;font-size:11px;color:#cbd5e1;cursor:pointer;"><input type="checkbox" id="keoSendVisionChk" style="width:15px;height:15px;margin:0;accent-color:#ff64a8;" /><span>📸 Gửi kèm ảnh</span></label></div><div class="keo-input-row"><input type="text" id="keoTextInput" placeholder="Ra lệnh Kẹo đổi Hook, chỉnh mèo, khám luật..." /><button type="button" id="keoSendBtn" class="purple">Gửi</button></div><div id="keoStatusLine">Sẵn sàng nhận lệnh Ông Chủ ✨</div></div></div>`;
    document.body.appendChild(overlay);

    document.getElementById('keoCloseBtn').onclick = () => window.KEO_ASSISTANT.close();
    document.getElementById('keoClearChatBtn').onclick = () => { chatHistory = []; const l = document.getElementById('keoChatLog'); if (l) l.innerHTML = ''; appendChatMsg('keo', '✨ Đã làm mới cuộc trò chuyện! Ông Chủ cần em làm gì nào?'); };
    document.getElementById('keoPeekAppBtn').onclick = () => minimizePopupForVisual();
    document.getElementById('keoTeachBtn').onclick = async () => {
      const txt = prompt('Nhập luật/gu mới (Kẹo sẽ thẩm định trùng/đá nhau trước khi lưu):'); if (!txt?.trim()) return;
      const tb = document.getElementById('keoTeachBtn'), old = tb.textContent; tb.disabled = true; tb.textContent = '⏳ Đang thẩm định...';
      try { await applyEvaluatedRuleFlow(txt, true); } catch (e) { alert('❌ Lỗi thẩm định: ' + e.message); }
      finally { tb.disabled = false; tb.textContent = old; }
    };
    document.getElementById('keoImportPatchBtn').onclick = async () => {
      const raw = prompt('Dán mã JSON Miếng Vá vào đây:'); if (!raw || !raw.trim()) return;
      try {
        const parsed = JSON.parse(raw.trim()), list = Array.isArray(parsed) ? parsed : [parsed];
        const cleanList = [], names = []; let lastId = null;
        for (const item of list) {
          if (item && item.id) {
            const r = upsertAppPatch(item, { fromManualImport: true });
            if (r.ok) { cleanList.push(r.clean); names.push(r.name); lastId = r.id; }
          }
        }
        if (!cleanList.length) throw new Error('JSON thiếu trường "id" hợp lệ.');
        applySystemSyncToMainPage('nạp JSON Patch');
        const savedOk = await sendKeoOpToSheet('upsertPatches', { patches: cleanList });
        switchProjectorTab('taste');
        const msg = `Đã cài ${cleanList.length} bản vá (${names.join(', ')}) ${savedOk ? '& lưu lên Sheet KeoTroLy!' : '(CHƯA lưu được Sheet — hãy bấm 🔄 Kéo Sheet lại).'}`;
        notifyBoss(savedOk ? '☁️ Kẹo đã nạp & lưu Patch lên Sheet!' : '⚠️ Nạp Patch trên máy (chưa lên Sheet)!', msg);
        appendChatMsg('keo', `🧩 ${msg}`);
        if (lastId) setTimeout(() => { runFullAudit(lastId).catch(() => {}); }, 500);
      } catch (e) { alert('❌ JSON Patch lỗi: ' + e.message); }
    };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) window.KEO_ASSISTANT.close(); });
    overlay.querySelectorAll('.keo-ptab').forEach(b => { b.onclick = () => switchProjectorTab(b.dataset.ptab); });
    overlay.querySelectorAll('.keo-qchip[data-q]').forEach(b => { b.onclick = () => sendChatMessageToKeo(b.dataset.q); });
    document.getElementById('keoSendBtn').onclick = () => { const i = document.getElementById('keoTextInput'), t = i.value.trim(); if (!t) return; i.value = ''; sendChatMessageToKeo(t); };
    document.getElementById('keoTextInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('keoSendBtn').click(); } });
    document.getElementById('keoLiveBtn').onclick = () => { if (liveActive) stopGeminiLive(); else startGeminiLive(); };
    appendChatMsg('keo', 'Dạ em là **Kẹo V2.2**! Sheet `KeoTroLy` là bản gốc duy nhất — Safari có xóa bộ nhớ lúc 12h đêm em vẫn kéo đủ Patch & Gu/Luật từ Sheet về, không bao giờ đẩy ngược rỗng đè mất đồ trên Sheet ạ!');
    renderProjector();
  }

  function setKeoStatus(msg) { const el = document.getElementById('keoStatusLine'); if (el) el.textContent = msg; }
  function appendChatMsg(role, text) { const log = document.getElementById('keoChatLog'); if (!log || !String(text || '').trim()) return; const d = document.createElement('div'); d.className = `keo-msg ${role}`; d.innerHTML = String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); log.appendChild(d); log.scrollTop = log.scrollHeight; }
  function switchProjectorTab(mode) { if (!['titles_hashtags', 'scenes', 'stickers', 'taste'].includes(mode)) return; activeProjectorTab = mode; document.querySelectorAll('#keoPopupOverlay .keo-ptab').forEach(b => b.classList.toggle('active', b.dataset.ptab === mode)); renderProjector(); }

  function renderProjector() {
    const body = document.getElementById('keoProjectorBody'); if (!body) return;
    try {
      const api = getApi(), state = api ? api.getStateSummary() : null;
      if (activeProjectorTab === 'titles_hashtags') {
        const pack = keoMem.lastTitlesPack; if (!pack) { body.innerHTML = `<div style="color:#94a3b8;">Chưa tạo Tiêu đề AI.</div>`; return; }
        const tags = (pack.hashtags || []).join(' ');
        let html = `<div style="font-size:11px;color:#f5ee9e;margin-bottom:5px;">⏰ <b>Giờ vàng:</b> 6h30–8h30 • 11h30–13h30 • 20h30–22h30</div>`;
        (pack.titles || []).forEach((t, idx) => { html += `<div class="keo-title-box"><div><b style="color:#ff9ec7;">Mẫu ${idx + 1}:</b> ${String(t).replace(/</g, '&lt;')}</div><button type="button" class="keo-copy-btn" data-copy="${encodeURIComponent(t + '\n\n' + tags)}">📋 Copy</button></div>`; });
        html += `<div class="keo-title-box" style="border-color:#10b981;"><b style="color:#6ee7b7;">#️⃣ 5 Hashtag:</b><div style="color:#7dd3fc;font-weight:800;">${tags}</div><button type="button" class="keo-copy-btn" style="background:#059669;" data-copy="${encodeURIComponent(tags)}">📋 Copy Tag</button></div>`;
        body.innerHTML = html;
        body.querySelectorAll('[data-copy]').forEach(b => { b.onclick = async () => { const tx = decodeURIComponent(b.dataset.copy); try { await navigator.clipboard.writeText(tx); b.textContent = '✅ Đã Copy!'; } catch { alert(tx); } }; });
        return;
      }
      if (activeProjectorTab === 'scenes') {
        if (!state?.scenes?.length) { body.innerHTML = '<div style="color:#94a3b8;">Chưa có video nào được dựng.</div>'; return; }
        const snap = api.capturePreviewDataUrl(224, 398), thumbs = api.getSceneThumbs();
        let html = `<div style="display:grid;grid-template-columns:86px 1fr;gap:8px;margin-bottom:7px;">${snap ? `<img src="${snap}" style="width:86px;height:152px;object-fit:cover;border-radius:8px;border:2px solid #ff64a8;" />` : ''}<div><b style="color:#fde047;">🎬 ${state.scenes.length} cảnh (${state.totalDur.toFixed(1)}s)</b><div style="margin-top:3px;">• Theme: <b>${state.themeMode}</b><br>• Khung: <b>${state.ombreBorder}</b><br>• Hook: <span style="color:#ff9ec7;">${state.hookText}</span></div></div></div><div class="keo-scene-strip">`;
        state.scenes.forEach((sc, i) => { html += `<div class="keo-scene-mini" data-seek="${sc.start}"><img src="${thumbs[i] || ''}" /><b>#${sc.numStr}</b><div>${sc.dur.toFixed(1)}s</div></div>`; });
        body.innerHTML = html + `</div>`;
        body.querySelectorAll('[data-seek]').forEach(el => { el.onclick = () => { api.seekAndPreview(parseFloat(el.dataset.seek) || 0); renderProjector(); }; });
        return;
      }
      if (activeProjectorTab === 'stickers') {
        const pngs = api ? api.getPngStickers() : [], js = api ? api.getJsonStickers() : [];
        let html = `<div style="margin-bottom:6px;"><b style="color:#f5ee9e;">🖼️ Sticker PNG (${pngs.length}):</b></div>`;
        if (pngs.length) html += `<div class="keo-stk-grid" style="margin-bottom:8px;">` + pngs.map((p, i) => `<div class="keo-stk-card"><img src="${p.dataUrl}" /><b style="color:#f5ee9e;">#${i + 1}</b><div>${String(keoMem.pngStickerNotes[p.id] || p.learnedNote || p.name || '').slice(0, 24)}</div></div>`).join('') + `</div>`;
        html += `<div><b style="color:#ff9ec7;">🎀 Sticker JSON (${js.length}):</b></div><div class="keo-stk-grid">` + js.map(j => `<div class="keo-stk-card" style="background:${j.bg || '#F4A7BB'};color:${j.color || '#160D1E'};"><div style="font-size:20px;">${j.icon || '🌸'}</div><b>${j.text || j.label || j.id}</b></div>`).join('') + `</div>`;
        body.innerHTML = html; return;
      }
      if (activeProjectorTab === 'taste') {
        const t = keoMem.bossTaste, customP = (keoMem.appPatches || []).filter(p => p && !BUILTIN_PATCH_CATALOG[normalizePatchId(p.id)]);
        const bRows = Object.keys(BUILTIN_PATCH_CATALOG).map(pid => `<div class="keo-patch-row"><span style="flex:1;">${BUILTIN_PATCH_CATALOG[pid]}</span><button type="button" class="keo-switch-btn ${hasPatch(pid) ? 'on' : 'off'}" data-builtin-toggle="${pid}">${hasPatch(pid) ? '✅ Đang bật' : '⏸️ Đang tắt'}</button></div>`).join('');
        const cHtml = customP.length ? `<div style="margin-top:6px;border-top:1px solid #334155;padding-top:5px;"><b style="color:#7dd3fc;">🧩 Patch mở rộng (${customP.length}):</b><ul style="margin:4px 0 0 16px;padding:0;">${customP.map(p => { const err = patchRuntimeErrors[normalizePatchId(p.id)], tag = p.action === 'run_js' ? 'JS' : (p.action === 'add_css' ? 'CSS' : 'UI'); return `<li>${p.enabled !== false ? '✅' : '⏸️'} [${tag}] ${String(p.name || p.id).replace(/</g, '&lt;')} <span data-tg-custom="${p.id}" style="color:#38bdf8;cursor:pointer;font-weight:900;">[${p.enabled !== false ? 'Tắt' : 'Bật'}]</span> <span data-del-custom="${p.id}" style="color:#f87171;cursor:pointer;font-weight:900;">[✕]</span>${err ? `<div style="color:#fca5a5;font-size:10.5px;">⚠️ ${err}</div>` : ''}</li>`; }).join('')}</ul></div>` : '';
        const tHtml = customToolRegistry.size ? `<div style="margin-top:5px;color:#f5ee9e;">🛠️ Quyền Kẹo mở rộng: ${Array.from(customToolRegistry.keys()).join(', ')}</div>` : '';
        const auditBarHtml = `<div id="keoBrainAuditBar" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;"><button type="button" id="keoRunAuditBtn" class="keo-copy-btn" style="margin:0;background:linear-gradient(135deg,#7c3aed,#db2777);padding:6px 10px;font-weight:900;">🩺 Khám Luật &amp; Patch (Soi Trùng Code)</button><button type="button" id="keoPinSetBtn" class="keo-copy-btn" style="margin:0;background:#1e293b;border:1px solid #f5ee9e;color:#f5ee9e;padding:6px 9px;">🔒 PIN: ${getKeoPin()}</button></div>`;
        body.innerHTML = `${auditBarHtml}<div class="keo-title-box" style="border-color:#10b981;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><b style="color:#6ee7b7;">⚙️ Công Tắc Hệ Thống:</b><button type="button" id="keoForceSyncBtn" class="keo-copy-btn" style="margin:0;background:#0f766e;">☁️ Kéo Sheet</button></div>${bRows}${cHtml}${tHtml}</div><div class="keo-title-box"><b style="color:#ff9ec7;">💖 Gu:</b> ${t.audience} • ${t.themePreference}</div><div class="keo-title-box" style="border-color:#a855f7;"><b style="color:#e9d5ff;">📜 Luật dạy AI Thợ (${keoMem.teachingRules.length}):</b><ul style="margin:4px 0 0 16px;padding:0;">${keoMem.teachingRules.map((r, i) => `<li>${r} <span data-del-rule="${i}" style="color:#f87171;cursor:pointer;font-weight:900;">[✕]</span></li>`).join('')}</ul></div>`;

        document.getElementById('keoRunAuditBtn').onclick = async () => { const b = document.getElementById('keoRunAuditBtn'); b.disabled = true; b.textContent = '⏳ Kẹo đang soi code mọi Patch & Luật...'; try { await runFullAudit(); } catch (e) { alert('❌ Lỗi khám: ' + e.message); } finally { b.disabled = false; b.textContent = '🩺 Khám Luật & Patch (Soi Trùng Code)'; } };
        document.getElementById('keoPinSetBtn').onclick = () => { if (!requirePinGuard('đổi mã PIN')) return; const np = prompt('Nhập mã PIN mới (mặc định là 0):', getKeoPin()); if (np === null || !String(np).trim()) return; try { localStorage.setItem(PIN_KEY, String(np).trim()); } catch {} renderProjector(); notifyBoss('🔑 Đã đổi mã PIN bảo vệ!', 'Mã mới: ' + getKeoPin()); };
        document.getElementById('keoForceSyncBtn').onclick = () => syncKeoFromSheet(false);
        body.querySelectorAll('[data-builtin-toggle]').forEach(btn => {
          btn.onclick = async () => {
            if (!requirePinGuard('BẬT/TẮT công tắc')) return;
            const pid = btn.dataset.builtinToggle, ns = !hasPatch(pid);
            const r = upsertAppPatch({ id: pid, kind: 'builtin', name: BUILTIN_PATCH_CATALOG[pid], enabled: ns });
            applySystemSyncToMainPage('công tắc');
            const ok = await sendKeoOpToSheet('upsertPatches', { patches: [r.clean] });
            notifyBoss(ok ? `☁️ Đã ${ns ? 'BẬT' : 'TẮT'} ${pid} trên Sheet` : `⚠️ Đã chỉnh trên máy nhưng CHƯA lên Sheet!`, BUILTIN_PATCH_CATALOG[pid]);
          };
        });
        body.querySelectorAll('[data-tg-custom]').forEach(el => {
          el.onclick = async () => {
            if (!requirePinGuard('BẬT/TẮT Patch')) return;
            const p = keoMem.appPatches.find(x => x && x.id === el.dataset.tgCustom);
            if (p) {
              const ns = p.enabled === false;
              p.enabled = ns;
              applySystemSyncToMainPage('công tắc');
              await sendKeoOpToSheet('togglePatches', { patchIds: [p.id], enabled: ns });
            }
          };
        });
        body.querySelectorAll('[data-del-custom]').forEach(el => {
          el.onclick = async () => {
            if (!requirePinGuard('XÓA vĩnh viễn Patch')) return;
            const id = el.dataset.delCustom, i = keoMem.appPatches.findIndex(x => x && x.id === id);
            if (i >= 0) {
              resetPatchDomRuntime(normalizePatchId(id));
              keoMem.appPatches.splice(i, 1);
              applySystemSyncToMainPage('xóa patch');
              await sendKeoOpToSheet('deletePatch', { patchId: id });
            }
          };
        });
        body.querySelectorAll('[data-del-rule]').forEach(el => {
          el.onclick = async () => {
            if (!requirePinGuard('XÓA Luật')) return;
            const idx = parseInt(el.dataset.delRule, 10);
            const rTxt = keoMem.teachingRules[idx] || '';
            keoMem.teachingRules.splice(idx, 1);
            applySystemSyncToMainPage('sửa luật');
            await sendKeoOpToSheet('deleteRule', { ruleText: rTxt, index: idx });
          };
        });
      }
    } catch (err) { body.innerHTML = `<div style="color:#fca5a5;">⚠️ Lỗi hiển thị tab: ${err.message}</div>`; }
  }

  function toHashtagSlug(str) { let s = String(str || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch {} return s.replace(/đ/g, 'd').replace(/[^a-z0-9]/g, ''); }
  function normalizeViSimple(str) { let s = String(str || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch {} return s.replace(/đ/g, 'd'); }
  function buildOfflineTitlesAndHashtags(state) {
    const dish = (state?.dishTruth || state?.topic || 'video mới').trim(), isSpace = /khong gian|quan|menu|view|goc|decor/.test(normalizeViSimple(dish));
    const slug = toHashtagSlug(dish).slice(0, 18) || (isSpace ? 'quandep' : 'douongngon');
    const pack = { titles: isSpace ? [`Góc chill cực xinh tại ${dish} ✨ Bạn thích góc nào nhất? 👇`, `Ai mê vibe ${dish} giơ tay coi 💖`, `Review nhanh ${dish} 🌸 Chấm mấy điểm trên 10?`] : [`Khoan lướt qua! ${dish} nhìn đã mắt chưa nè? 👇✨`, `Ai ghiền ${dish} giống mình giơ tay 💖`, `Thử ngay ${dish} chuẩn gu 🌸 Chấm mấy điểm trên 10?`], hashtags: [`#${slug}`, isSpace ? '#quancafe' : '#reviewdoan', '#viral', '#xh', '#lenxuhuong'], createdAt: Date.now() };
    keoMem.lastTitlesPack = pack; return pack;
  }

  const CORE_TOOL_DECLARATIONS = [
    { name: 'get_app_state', description: 'Đọc trạng thái App, mẫu Hook và danh sách miếng vá.', parameters: { type: 'OBJECT', properties: {} } },
    { name: 'navigate_and_highlight', description: 'Mở và đưa Ông Chủ tới mục trên App.', parameters: { type: 'OBJECT', properties: { section: { type: 'STRING' }, sceneIdx: { type: 'INTEGER' } }, required: ['section'] } },
    { name: 'apply_app_patch', description: 'Cài/bật/tắt Miếng Vá UI/CSS/Builtin và lưu Sheet.', parameters: { type: 'OBJECT', properties: { patchId: { type: 'STRING' }, enabled: { type: 'BOOLEAN' }, kind: { type: 'STRING' }, name: { type: 'STRING' }, selector: { type: 'STRING' }, action: { type: 'STRING' }, value: { type: 'STRING' }, css: { type: 'STRING' } }, required: ['patchId'] } },
    { name: 'toggle_app_patch', description: 'Bật hoặc tắt nhanh miếng vá.', parameters: { type: 'OBJECT', properties: { patchId: { type: 'STRING' }, enabled: { type: 'BOOLEAN' } }, required: ['patchId', 'enabled'] } },
    { name: 'manage_hook', description: 'Đổi mẫu Hook (gu-chi-hien | dynamic-ai-dna) và thêm/sửa/xóa lớp Hook mới.', parameters: { type: 'OBJECT', properties: { action: { type: 'STRING' }, templateId: { type: 'STRING' }, layerId: { type: 'STRING' }, role: { type: 'STRING' }, matchText: { type: 'STRING' }, text: { type: 'STRING' }, color: { type: 'STRING' }, bg: { type: 'STRING' }, bgStyle: { type: 'STRING' }, stroke: { type: 'STRING' }, y: { type: 'NUMBER' }, x: { type: 'NUMBER' }, scale: { type: 'NUMBER' } }, required: ['action'] } },
    { name: 'update_hook_layers', description: 'Sửa nhanh chữ/cỡ/nền Hook AI.', parameters: { type: 'OBJECT', properties: { badgeText: { type: 'STRING' }, headlineText: { type: 'STRING' }, highlightText: { type: 'STRING' }, sublineText: { type: 'STRING' }, highlightScale: { type: 'NUMBER' }, highlightBgStyle: { type: 'STRING' } } } },
    { name: 'capture_fresh_view', description: 'Chụp ảnh màn hình Preview hiện tại.', parameters: { type: 'OBJECT', properties: { sceneIdx: { type: 'INTEGER' } } } },
    { name: 'project_on_screen', description: 'Mở tab Máy Chiếu Kẹo.', parameters: { type: 'OBJECT', properties: { mode: { type: 'STRING' } }, required: ['mode'] } },
    { name: 'set_theme_and_border', description: 'Đổi Theme hoặc Khung Viền.', parameters: { type: 'OBJECT', properties: { themeMode: { type: 'STRING' }, ombreBorder: { type: 'STRING' }, fxStyleMode: { type: 'STRING' } } } },
    { name: 'edit_scene', description: 'Sửa 1 cảnh (1-based).', parameters: { type: 'OBJECT', properties: { sceneIdx: { type: 'INTEGER' }, subTitle: { type: 'STRING' }, transIn: { type: 'STRING' }, sfx: { type: 'STRING' }, sfxDelay: { type: 'NUMBER' }, asmrOn: { type: 'BOOLEAN' }, addStickerKind: { type: 'STRING' }, addStickerText: { type: 'STRING' }, pngStickerIdx: { type: 'INTEGER' }, clearStickers: { type: 'BOOLEAN' }, posterText: { type: 'STRING' } }, required: ['sceneIdx'] } },
    { name: 'reorder_scenes', description: 'Đổi chỗ/dời/xóa cảnh.', parameters: { type: 'OBJECT', properties: { mode: { type: 'STRING' }, fromIdx: { type: 'INTEGER' }, toIdx: { type: 'INTEGER' } }, required: ['mode', 'fromIdx'] } },
    { name: 'smart_teach_and_audit_rule', description: 'Thẩm định luật/gu mới xem có TRÙNG, ĐÁ NHAU với luật cũ hoặc HẠI KỸ THUẬT không trước khi lưu.', parameters: { type: 'OBJECT', properties: { instructionText: { type: 'STRING' } }, required: ['instructionText'] } },
    { name: 'audit_rules_and_patches', description: 'Soi code bên trong toàn bộ Patch & Luật để tìm Patch cũ trùng lặp/đè nhau (kiến nghị tạm tắt) và xuất bản báo cáo gửi Dev.', parameters: { type: 'OBJECT', properties: {} } },
    { name: 'set_titles_and_hashtags', description: 'Lưu 3 Tiêu đề + 5 Hashtag.', parameters: { type: 'OBJECT', properties: { titles: { type: 'ARRAY', items: { type: 'STRING' } }, hashtags: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['titles', 'hashtags'] } },
    { name: 'save_boss_taste_and_rule', description: 'Ghi nhớ Gu lên Sheet.', parameters: { type: 'OBJECT', properties: { hookShockLevel: { type: 'STRING' }, themePreference: { type: 'STRING' }, colorStyle: { type: 'STRING' }, captionVoice: { type: 'STRING' }, newTeachingRule: { type: 'STRING' } } } },
    { name: 'run_app_action', description: 'Chạy nút App.', parameters: { type: 'OBJECT', properties: { action: { type: 'STRING' }, sceneIdx: { type: 'INTEGER' } }, required: ['action'] } },
    { name: 'end_live_session', description: 'Tắt mic Gemini Live khi tạm biệt.', parameters: { type: 'OBJECT', properties: {} } }
  ];

  function getAllToolDeclarations() { return [...CORE_TOOL_DECLARATIONS, ...Array.from(customToolRegistry.values()).map(x => x.declaration)]; }

  async function executeKeoTool(name, args = {}) {
    patchStudioApiCapabilities(); const api = getApi();
    if (!api) return { ok: false, error: 'STUDIO_API chưa sẵn sàng.' };
    if (customToolRegistry.has(name)) {
      try { const res = await customToolRegistry.get(name).handler(args, { api, keo: window.KEO_ASSISTANT, mem: keoMem, notify: notifyBoss }); if (res && res.ok !== false) notifyBoss(`🔔 Kẹo đã xong (${name})!`, res.summary || ''); return res; } catch (e) { return { ok: false, error: e.message }; }
    }
    if (name === 'end_live_session') { livePendingGoodbye = true; clearTimeout(liveGoodbyeTimer); liveGoodbyeTimer = setTimeout(() => { if (liveActive) stopGeminiLive(false, '👋 Kẹo đã tự tắt Mic!'); }, 2500); return { ok: true, closing: true }; }
    if (name === 'get_app_state') { const sel = document.getElementById('templateSelect'); return { ok: true, state: api.getStateSummary(), currentTemplateId: sel ? sel.value : '', appPatches: keoMem.appPatches, customTools: Array.from(customToolRegistry.keys()), bossTaste: keoMem.bossTaste }; }
    if (name === 'navigate_and_highlight') return await navigateToSection(args.section, { sceneIdx: args.sceneIdx, minimize: true });
    if (name === 'apply_app_patch' || name === 'toggle_app_patch') {
      const r = upsertAppPatch({ ...args, id: args.patchId }, { fromManualImport: false }); if (!r.ok) return r;
      applySystemSyncToMainPage('lệnh Kẹo');
      const savedOk = await sendKeoOpToSheet('upsertPatches', { patches: [r.clean] });
      switchProjectorTab('taste');
      notifyBoss(savedOk ? `☁️ Kẹo đã ${args.enabled === false ? 'tắt' : 'bật'} miếng vá!` : `⚠️ Đã chỉnh trên máy nhưng CHƯA lên Sheet!`, r.name);
      return { ok: true, appliedPatch: r.id, enabled: args.enabled !== false, savedToSheet: savedOk };
    }
    if (name === 'manage_hook') return await manageHookByKeo(args);
    if (name === 'update_hook_layers') { const r = api.updateHookLayers(args); await navigateToSection('hook', { minimize: true }); if (r?.ok !== false) notifyBoss('🔔 Kẹo đã sửa Hook!', 'Đã cập nhật Preview.'); return r; }
    if (name === 'capture_fresh_view') { if (args.sceneIdx) { const s = api.getStateSummary().scenes.find(x => x.idx === parseInt(args.sceneIdx, 10)); if (s) await api.seekAndPreview(s.start + 0.25); } switchProjectorTab('scenes'); const snap = api.capturePreviewDataUrl(224, 398); if (liveActive && liveWs?.readyState === WebSocket.OPEN && snap) liveWs.send(JSON.stringify({ realtimeInput: { mediaChunks: [{ mimeType: 'image/jpeg', data: snap.split(',')[1] }] } })); return { ok: true, captured: !!snap }; }
    if (name === 'project_on_screen') { switchProjectorTab(args.mode || 'scenes'); return { ok: true, projected: activeProjectorTab }; }
    if (name === 'set_theme_and_border') { api.setThemeAndBorder(args); await navigateToSection('preview', { minimize: true }); notifyBoss('🔔 Đã đổi Theme/Khung!', ''); return { ok: true }; }
    if (name === 'edit_scene') { const r = await api.editScene(args); await navigateToSection('scene', { sceneIdx: args.sceneIdx, minimize: true }); if (r?.ok !== false) notifyBoss(`🔔 Đã sửa Cảnh #${args.sceneIdx}!`, ''); return r; }
    if (name === 'reorder_scenes') { const r = await api.reorderScenes(args); if (r?.ok) notifyBoss('🔔 Đã đổi thứ tự cảnh!', r.newOrder || ''); return r; }
    if (name === 'smart_teach_and_audit_rule' || name === 'teach_keo_skill') {
      const r = await applyEvaluatedRuleFlow(args.instructionText, true);
      if (r && r.blocked) return { ok: false, blocked: true, verdict: r.verdict, message: 'LUẬT CHƯA LƯU vì phát hiện trùng/đá luật cũ! Hãy nhắc Ông Chủ bấm nút [Gộp/Sửa] hoặc [Vẫn ép lưu] trong khung vàng phía trên khung chat.' };
      return r;
    }
    if (name === 'audit_rules_and_patches') return await runFullAudit();
    if (name === 'set_titles_and_hashtags') {
      const tags = (Array.isArray(args.hashtags) ? args.hashtags : []).slice(0, 5).map(t => t.startsWith('#') ? t : `#${toHashtagSlug(t)}`);
      while (tags.length < 5) tags.push(['#viral', '#xh', '#lenxuhuong', '#review', '#xuhuong'].find(f => !tags.includes(f)) || `#tt${tags.length}`);
      keoMem.lastTitlesPack = { titles: (args.titles || []).slice(0, 3), hashtags: tags.slice(0, 5), createdAt: Date.now() };
      sendKeoOpToSheet('setTitlesPack', { pack: keoMem.lastTitlesPack });
      switchProjectorTab('titles_hashtags'); api.renderExternalTitlesPack?.(keoMem.lastTitlesPack);
      notifyBoss('🔔 Đã tạo Tiêu đề & 5 Hashtag!', '');
      return { ok: true };
    }
    if (name === 'save_boss_taste_and_rule') {
      let ruleRes = null;
      const tastePatch = {};
      if (args.hookShockLevel) { keoMem.bossTaste.hookShockLevel = args.hookShockLevel; tastePatch.hookShockLevel = args.hookShockLevel; }
      if (args.themePreference) { keoMem.bossTaste.themePreference = args.themePreference; tastePatch.themePreference = args.themePreference; }
      if (args.colorStyle) { keoMem.bossTaste.colorStyle = args.colorStyle; tastePatch.colorStyle = args.colorStyle; }
      if (args.captionVoice) { keoMem.bossTaste.captionVoice = args.captionVoice; tastePatch.captionVoice = args.captionVoice; }
      if (args.newTeachingRule) ruleRes = await applyEvaluatedRuleFlow(args.newTeachingRule, true);
      applySystemSyncToMainPage('cập nhật gu');
      const savedOk = Object.keys(tastePatch).length
        ? await sendKeoOpToSheet('updateTaste', { bossTaste: tastePatch })
        : (ruleRes && ruleRes.ok ? ruleRes.savedToSheet !== false : true);
      switchProjectorTab('taste');
      if (ruleRes && ruleRes.blocked) {
        return { ok: false, blocked: true, verdict: ruleRes.verdict, message: 'LUẬT CHƯA ĐƯỢC LƯU vì trùng hoặc xung đột luật cũ — nhắc Ông Chủ bấm [Gộp/Sửa] hoặc [Vẫn ép lưu] ở khung cảnh báo phía trên!' };
      }
      if (!savedOk) {
        notifyBoss('⚠️ Đã lưu tạm trên máy nhưng CHƯA lên Sheet!', 'Hãy bấm 🔄 Kéo Sheet lại.');
        return { ok: true, savedToSheet: false, message: 'Đã lưu tạm trên máy nhưng CHƯA lên được Google Sheet!' };
      }
      notifyBoss('☁️ Đã cập nhật Gu lên Sheet!', '');
      return { ok: true, savedToSheet: true };
    }
    if (name === 'run_app_action') { const act = args.action, st = api.getStateSummary(); if (act === 'scan_topics' && !st.videoCount) return { ok: false, error: 'Chưa nạp Video thô!' }; if (act === 'run_pro_director' && (!st.hasAudio || !st.videoCount)) return { ok: false, error: 'Cần nạp Nhạc & Video!' }; if (['scan_topics', 'run_pro_director', 'design_new_hook', 'regrade_colors'].includes(act)) setTimeout(() => { window.KEO_ASSISTANT.close(); }, 350); if (act === 'play_preview') minimizePopupForVisual('▶️ Đang phát...'); return await api.runAction(act, args); }
    return { ok: false, error: `Tool không tồn tại: ${name}` };
  }

  function buildKeoSystemInstruction(compact = false) {
    const api = getApi(), state = api ? api.getStateSummary() : {}, sel = document.getElementById('templateSelect'), fp = analyzePatchesFingerprint();
    const shortState = { dishTruth: state.dishTruth, currentTemplateId: sel ? sel.value : '', themeMode: state.themeMode, hookText: state.hookText, hasAudio: state.hasAudio, videoCount: state.videoCount, sceneCount: state.scenes?.length || 0, extraTools: Array.from(customToolRegistry.keys()) };
    return `Bạn tên KẸO — Quản lý trực tiếp App catamthanh cho Ông Chủ (khách xem nữ 10–20 tuổi).
⚠️ LUÔN dùng 100% TIẾNG VIỆT CÓ DẤU (xưng "em", gọi "Ông Chủ").
⚠️ Nếu tool trả về blocked:true hoặc savedToSheet:false thì TUYỆT ĐỐI KHÔNG được nói là đã lưu xong; phải báo rõ tình trạng thật cho Ông Chủ biết!
${APP_TECH_MAP}
QUY TẮC THÔNG MINH 95/100:
- Dạy/thêm/sửa gu hoặc luật mới -> BẮT BUỘC gọi "smart_teach_and_audit_rule".
- Hỏi kiểm tra xung đột, soi trùng Patch cũ/mới, soạn kiến nghị gửi Dev -> gọi "audit_rules_and_patches".
- Đổi mẫu Hook / thêm-sửa-xóa lớp Hook -> gọi "manage_hook". Mở mục -> gọi "navigate_and_highlight".
- Bỏ FB/3.5 Lite -> gọi "toggle_app_patch". Nói tạm biệt -> gọi "end_live_session".
- DẤU CHÂN PATCH: ${JSON.stringify(fp.list.map(x => ({ id: x.id, name: x.name, on: x.enabled, hooks: x.hooks })))}
GU: ${JSON.stringify(keoMem.bossTaste)} | LUẬT: ${JSON.stringify(keoMem.teachingRules)} | APP: ${JSON.stringify(compact ? shortState : state)}`;
  }

  async function sendChatMessageToKeo(userText) {
    const api = getApi(); if (!api) return;
    if (!api.getGeminiKeys().length) { appendChatMsg('sys', '⚠️ Chưa có Gemini API Key!'); return; }
    appendChatMsg('user', userText); const sendBtn = document.getElementById('keoSendBtn'); if (sendBtn) sendBtn.disabled = true;
    const backup = chatHistory.slice(), low = userText.toLowerCase();
    const preferModels = DEEP_KWS.some(k => low.includes(k)) ? ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'] : KEO_CHAT_MODELS;
    try {
      const parts = [{ text: `${userText}\n(Trả lời Tiếng Việt có dấu)` }];
      if (document.getElementById('keoSendVisionChk')?.checked) { const snap = api.capturePreviewDataUrl(224, 398); if (snap) parts.push({ inline_data: { mime_type: 'image/jpeg', data: snap.split(',')[1] } }); }
      chatHistory = trimChatHistorySafely([...chatHistory, { role: 'user', parts }], 8);
      let finalReply = '', usedModel = '';
      for (let r = 0; r < 3; r++) {
        const { data, modelUsed } = await callKeoRestSmart({ systemInstruction: { parts: [{ text: buildKeoSystemInstruction(true) }] }, contents: chatHistory, tools: [{ functionDeclarations: getAllToolDeclarations() }], generationConfig: { temperature: 0.4 } }, preferModels);
        usedModel = modelUsed;
        const cParts = data.candidates?.[0]?.content?.parts || []; if (cParts.length) chatHistory.push({ role: 'model', parts: cParts });
        const fnCalls = cParts.filter(p => p.functionCall), txt = cParts.filter(p => p.text && !p.thought && !isEnglishThinkingBlock(p.text)).map(p => p.text).join('\n').trim();
        if (txt) finalReply += (finalReply ? '\n' : '') + txt;
        if (!fnCalls.length) break;
        const fnRes = [];
        for (const fc of fnCalls) { const c = fc.functionCall; appendChatMsg('sys', `⚡ Kẹo thực thi: ${c.name}`); fnRes.push({ functionResponse: { name: c.name, response: { result: await executeKeoTool(c.name, c.args || {}) } } }); }
        chatHistory.push({ role: 'user', parts: fnRes });
      }
      chatHistory = trimChatHistorySafely(chatHistory, 8);
      if (finalReply) appendChatMsg('keo', finalReply);
      setKeoStatus(`✨ Xong (${usedModel})!`);
    } catch (err) { chatHistory = trimChatHistorySafely(backup, 8); appendChatMsg('sys', '❌ Lỗi: ' + err.message); }
    finally { if (sendBtn) sendBtn.disabled = false; }
  }

  function arrayBufferToB64(buf) { const bytes = new Uint8Array(buf); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); }
  function b64ToInt16(b64) { const bin = atob(b64), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new Int16Array(bytes.buffer); }
  function downsampleFloatToInt16(f, inR, outR = 16000) {
    if (inR === outR) { const o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const s = Math.max(-1, Math.min(1, f[i])); o[i] = s < 0 ? s * 0x8000 : s * 0x7FFF; } return o; }
    const ratio = inR / outR, res = new Int16Array(Math.round(f.length / ratio)); let or = 0, ob = 0;
    while (or < res.length) { const nob = Math.round((or + 1) * ratio); let ac = 0, c = 0; for (let i = ob; i < nob && i < f.length; i++) { ac += f[i]; c++; } const s = Math.max(-1, Math.min(1, c ? ac / c : 0)); res[or++] = s < 0 ? s * 0x8000 : s * 0x7FFF; ob = nob; }
    return res;
  }
  function playLivePcm24k(b64) {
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
  function touchLiveActivity() { liveLastActivityAt = Date.now(); }
  function flushLiveTranscripts() {
    if (liveInTranscript.trim() && !liveInCommitted) { appendChatMsg('user', `🎙️ ${liveInTranscript.trim()}`); liveInCommitted = true; }
    if (liveOutTranscript.trim()) appendChatMsg('keo', liveOutTranscript.trim());
    liveInTranscript = ''; liveOutTranscript = ''; liveInCommitted = false;
  }

  async function startGeminiLive() {
    const api = getApi(), keys = api ? api.getGeminiKeys() : [];
    if (!keys.length) { appendChatMsg('sys', '⚠️ Chưa nhập Gemini API Key!'); return; }
    const btn = document.getElementById('keoLiveBtn'); btn.textContent = '⏳ Kết nối Live...'; btn.disabled = true;
    try {
      if (!livePlayCtx) livePlayCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (livePlayCtx.state === 'suspended') await livePlayCtx.resume();
      liveMicStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      liveAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (liveAudioCtx.state === 'suspended') await liveAudioCtx.resume();
      const useKey = keys[liveKeyIdx % keys.length], modelName = KEO_LIVE_MODELS[liveModelIdx % KEO_LIVE_MODELS.length];
      liveInTranscript = ''; liveOutTranscript = ''; liveInCommitted = false; livePendingGoodbye = false;
      liveWs = new WebSocket(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(useKey)}`);
      let setupDone = false;
      liveWs.onopen = () => {
        setKeoStatus(`🔗 Kết nối Live (${modelName})...`);
        liveWs.send(JSON.stringify({ setup: { model: `models/${modelName}`, generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } } }, systemInstruction: { parts: [{ text: buildKeoSystemInstruction(true) }] }, tools: [{ functionDeclarations: getAllToolDeclarations() }], inputAudioTranscription: {}, outputAudioTranscription: {} } }));
      };
      liveWs.onmessage = async (ev) => {
        let msg = null; try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : await ev.data.text()); } catch { return; }
        if (msg.setupComplete) { setupDone = true; liveActive = true; touchLiveActivity(); btn.disabled = false; btn.className = 'keo-live-btn on'; updateFabWakeBadge(); setKeoStatus('🎙️ Live bật — im lặng 25s hoặc nói "bye" sẽ tự tắt!'); startMicAndIdleWatch(); if (document.getElementById('keoSendVisionChk')?.checked) { const snap = api.capturePreviewDataUrl(224, 398); if (snap) liveWs.send(JSON.stringify({ realtimeInput: { mediaChunks: [{ mimeType: 'image/jpeg', data: snap.split(',')[1] }] } })); } return; }
        if (msg.toolCall?.functionCalls?.length) { touchLiveActivity(); const responses = []; for (const fc of msg.toolCall.functionCalls) { appendChatMsg('sys', `⚡ Kẹo: ${fc.name}`); responses.push({ id: fc.id, name: fc.name, response: { result: await executeKeoTool(fc.name, fc.args || {}) } }); } if (liveWs?.readyState === WebSocket.OPEN) liveWs.send(JSON.stringify({ toolResponse: { functionResponses: responses } })); }
        const sc = msg.serverContent;
        if (sc) {
          if (sc.interrupted) { liveNextPlayTime = 0; flushLiveTranscripts(); }
          if (sc.inputTranscription?.text) { touchLiveActivity(); liveInTranscript += sc.inputTranscription.text; setKeoStatus(`🗣️ Bạn: ${liveInTranscript.trim()}`); if (isGoodbyePhrase(liveInTranscript)) livePendingGoodbye = true; }
          if (sc.outputTranscription?.text) { touchLiveActivity(); if (liveInTranscript.trim() && !liveInCommitted) { appendChatMsg('user', `🎙️ ${liveInTranscript.trim()}`); liveInCommitted = true; } liveOutTranscript += sc.outputTranscription.text; setKeoStatus(`🍬 Kẹo: ${liveOutTranscript.trim()}`); }
          if (sc.modelTurn?.parts) { touchLiveActivity(); for (const p of sc.modelTurn.parts) { if (p.inlineData?.data && String(p.inlineData.mimeType || '').startsWith('audio/')) playLivePcm24k(p.inlineData.data); if (p.text && !p.thought && !isEnglishThinkingBlock(p.text) && !liveOutTranscript) liveOutTranscript += p.text; } }
          if (sc.turnComplete) { flushLiveTranscripts(); if (livePendingGoodbye) setTimeout(() => { if (liveActive) stopGeminiLive(false, '👋 Kẹo đã tạm biệt & tự tắt Mic!'); }, 900); }
        }
      };
      liveWs.onerror = () => setKeoStatus('❌ Lỗi WebSocket Live — dùng Chat chữ!');
      liveWs.onclose = (ev) => { flushLiveTranscripts(); const w = setupDone; stopGeminiLive(true); if (!w) { liveKeyIdx++; if (liveKeyIdx >= keys.length) { liveKeyIdx = 0; liveModelIdx++; } appendChatMsg('sys', `⚠️ Live đóng (${ev.code}). Hãy thử lại hoặc dùng Chat!`); } else appendChatMsg('sys', `🔇 Đã tắt Mic Live.`); };
    } catch (err) { stopGeminiLive(true); appendChatMsg('sys', '❌ Không mở được Mic: ' + err.message); }
    finally { btn.disabled = false; }
  }

  function startMicAndIdleWatch() {
    if (!liveAudioCtx || !liveMicStream || !liveWs) return;
    const src = liveAudioCtx.createMediaStreamSource(liveMicStream);
    liveProcessor = liveAudioCtx.createScriptProcessor(4096, 1, 1);
    liveProcessor.onaudioprocess = (e) => {
      if (!liveActive || !liveWs || liveWs.readyState !== WebSocket.OPEN) return;
      const inB = e.inputBuffer.getChannelData(0); let sSq = 0; for (let i = 0; i < inB.length; i += 8) sSq += inB[i] * inB[i];
      if (Math.sqrt(sSq / (inB.length / 8)) > 0.018) touchLiveActivity();
      liveWs.send(JSON.stringify({ realtimeInput: { mediaChunks: [{ mimeType: 'audio/pcm;rate=16000', data: arrayBufferToB64(downsampleFloatToInt16(inB, liveAudioCtx.sampleRate, 16000).buffer) }] } }));
    };
    sourceNodeSafe(src);
    function sourceNodeSafe(s) { s.connect(liveProcessor); liveProcessor.connect(liveAudioCtx.destination); }
    clearInterval(liveIdleTimer);
    liveIdleTimer = setInterval(() => {
      if (!liveActive) return;
      const idleMs = Date.now() - liveLastActivityAt, rem = Math.max(0, Math.ceil((LIVE_IDLE_TIMEOUT_MS - idleMs) / 1000));
      const btn = document.getElementById('keoLiveBtn'); if (btn) btn.textContent = `⏹️ Tắt Live (${rem}s)`;
      if (idleMs >= LIVE_IDLE_TIMEOUT_MS) stopGeminiLive(false, '⏳ Im lặng 25s — Kẹo tự tắt Mic!');
    }, 500);
  }

  function stopGeminiLive(silent = false, customMsg = '') {
    liveActive = false; livePendingGoodbye = false; clearInterval(liveIdleTimer); liveIdleTimer = null; clearTimeout(liveGoodbyeTimer); liveGoodbyeTimer = null;
    try { liveProcessor?.disconnect(); } catch {} liveProcessor = null;
    try { liveMicStream?.getTracks().forEach(t => t.stop()); } catch {} liveMicStream = null;
    try { liveAudioCtx?.close(); } catch {} liveAudioCtx = null;
    try { if (liveWs && liveWs.readyState <= 1) liveWs.close(); } catch {} liveWs = null; liveNextPlayTime = 0;
    const btn = document.getElementById('keoLiveBtn'); if (btn) { btn.disabled = false; btn.className = 'keo-live-btn'; btn.textContent = '🎙️ Bật Kẹo Live (25s tự tắt)'; }
    updateFabWakeBadge();
    if (!silent) setKeoStatus(customMsg || '🔇 Đã tắt Mic Gemini Live.');
    if (customMsg) appendChatMsg('sys', customMsg);
  }

  window.KEO_ASSISTANT = {
    open(tabMode = null) { injectKeoDom(); isPopupOpen = true; applySystemSyncToMainPage(); if (tabMode) switchProjectorTab(tabMode); else renderProjector(); document.getElementById('keoPopupOverlay')?.classList.add('open'); },
    close() { isPopupOpen = false; stopGeminiLive(true); document.getElementById('keoPopupOverlay')?.classList.remove('open'); updateFabWakeBadge(); },
    minimize: minimizePopupForVisual,
    notify: notifyBoss,
    registerTool(declaration, handler) { if (!declaration?.name || typeof handler !== 'function') return false; customToolRegistry.set(declaration.name, { declaration, handler }); renderMainPageSyncBanner(); if (isPopupOpen && activeProjectorTab === 'taste') renderProjector(); return true; },
    unregisterTool(name) { const ok = customToolRegistry.delete(name); renderMainPageSyncBanner(); if (isPopupOpen && activeProjectorTab === 'taste') renderProjector(); return ok; },
    teachSkill: (txt) => applyEvaluatedRuleFlow(txt, true),
    auditAll: runFullAudit,
    applyPatches: applyAllAppPatches,
    syncMainPage: applySystemSyncToMainPage,
    buildPromptRules() { const t = keoMem.bossTaste; return `\n🍬 CHỈ THỊ TỪ KẸO (NỮ 10–20 TUỔI):\n- Đối tượng: ${t.audience}\n- Màu: ${t.themePreference}\n- Luật Ông Chủ dạy:\n  + ${keoMem.teachingRules.join('\n  + ')}`; },
    savePngStickerNotes(notesMap) { if (!notesMap || typeof notesMap !== 'object') return; keoMem.pngStickerNotes = { ...keoMem.pngStickerNotes, ...notesMap }; sendKeoOpToSheet('mergeStickerNotes', { notes: notesMap }); if (isPopupOpen) renderProjector(); },
    getPngStickerNote(id) { return keoMem.pngStickerNotes[id] || ''; },
    async generateTitlesAndHashtags(useAi = false) {
      const api = getApi(), state = api ? api.getStateSummary() : {}, offline = buildOfflineTitlesAndHashtags(state);
      if (!useAi || !api || !api.getGeminiKeys().length) { api?.renderExternalTitlesPack?.(offline); return offline; }
      try {
        const prompt = `Bạn là KẸO (chuyên TikTok nữ 10–20t). Hook: "${state.hookText || ''}", chủ đề: "${state.dishTruth || state.topic || ''}". Tạo 3 tiêu đề + đúng 5 hashtag. Trả JSON: {"titles":["...","...","..."],"hashtags":["#...","#...","#viral","#xh","#lenxuhuong"]}`;
        const { data } = await callKeoRestSmart({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.55, responseMimeType: 'application/json' } }, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
        const parsed = JSON.parse((data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim());
        if (Array.isArray(parsed.titles) && parsed.titles.length) {
          const tags = (parsed.hashtags || []).slice(0, 5).map(t => t.startsWith('#') ? t : `#${toHashtagSlug(t)}`);
          while (tags.length < 5) tags.push(['#viral', '#xh', '#lenxuhuong'][tags.length % 3]);
          keoMem.lastTitlesPack = { titles: parsed.titles.slice(0, 3), hashtags: tags.slice(0, 5), createdAt: Date.now() };
          sendKeoOpToSheet('setTitlesPack', { pack: keoMem.lastTitlesPack });
          api.renderExternalTitlesPack?.(keoMem.lastTitlesPack); if (isPopupOpen) renderProjector(); return keoMem.lastTitlesPack;
        }
      } catch {}
      api?.renderExternalTitlesPack?.(offline); return offline;
    },
    async presentReview() { const api = getApi(), state = api ? api.getStateSummary() : {}; api?.renderExternalTitlesPack?.(buildOfflineTitlesAndHashtags(state)); },
    syncSheet: syncKeoFromSheet
  };

  window.addEventListener('DOMContentLoaded', () => {
    injectKeoDom(); wrapRestoreDraftHook(); applySystemSyncToMainPage('bộ nhớ cục bộ');
    setTimeout(() => { wrapRestoreDraftHook(); applySystemSyncToMainPage('nhịp 1'); syncKeoFromSheet(true); }, 250);
    setTimeout(() => { wrapRestoreDraftHook(); applySystemSyncToMainPage(); }, 1800);
    setTimeout(() => { applySystemSyncToMainPage(); }, 3500);
  });
})();
