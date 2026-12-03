

/* keo-assistant.js — Trợ Lý "Kẹo" (Agent Tự Mở Rộng Qua Patch • Ting-Ting Báo Cáo • Quản Lý Hook Toàn Năng • Đồng Bộ Sheet KeoTroLy) */
(function () {
  'use strict';

  const KEO_STORAGE_KEY = 'catamthanh_keo_memory_v1';
  const KEO_CHAT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
  const KEO_LIVE_MODELS = ['gemini-3.1-flash-live-preview', 'gemini-2.5-flash-native-audio-preview-12-2025'];
  const LIVE_IDLE_TIMEOUT_MS = 25000;

  const PATCH_ALIASES = {
    wakelock_everywhere: 'wakelock_always_and_export',
    default_flash_lite: 'default_model_flash_lite'
  };

  const BUILTIN_PATCH_CATALOG = {
    wakelock_always_and_export: '🔆 Giữ sáng màn hình (Wake Lock) toàn App & khi Xuất MP4',
    hide_facebook_ui: '🚫 Ẩn bỏ phần lấy link Facebook (chỉ giữ TikTok)',
    default_model_flash_lite: '⚡ Đặt mặc định Gemini 3.5 Flash-Lite (500 lượt/ngày)'
  };

  const DEFAULT_MEMORY = {
    version: 3,
    updatedAt: '',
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
    appPatches: [],
    pngStickerNotes: {},
    lastTitlesPack: null,
    recentReviewNotes: []
  };

  let keoMem = loadLocalMemory();
  let chatHistory = [];
  let isPopupOpen = false;
  let activeProjectorTab = 'scenes';
  let liveWs = null, liveActive = false, liveAudioCtx = null, liveMicStream = null, liveProcessor = null;
  let livePlayCtx = null, liveNextPlayTime = 0, liveModelIdx = 0, liveKeyIdx = 0;
  let liveInTranscript = '', liveOutTranscript = '', liveInCommitted = false;
  let liveLastActivityAt = 0, liveIdleTimer = null, livePendingGoodbye = false, liveGoodbyeTimer = null;

  let keoWakeSentinel = null, keoWakeHooksBound = false, fbHooksBound = false, modelHooksBound = false;
  let lastSyncSource = 'khởi tạo';
  let tingAudioCtx = null, toastHideTimer = null;

  // Bộ nhớ Runtime cho Patch & Tool mở rộng từ Patch
  const executedJsPatchIds = new Set();
  const activeJsCleanups = {};
  const patchRuntimeErrors = {};
  const customToolRegistry = new Map();

  function normalizePatchId(id) {
    const raw = String(id || '').trim();
    return PATCH_ALIASES[raw] || raw;
  }

  function loadLocalMemory() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEO_STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        const bt = raw.bossTaste || {};
        const rawPatches = Array.isArray(raw.appPatches) ? raw.appPatches : (Array.isArray(bt._appPatches) ? bt._appPatches : []);
        const patches = rawPatches.map(p => p ? { ...p, id: normalizePatchId(p.id) } : null).filter(Boolean);
        const skills = Array.isArray(raw.installedSkills) && raw.installedSkills.length ? raw.installedSkills : (Array.isArray(bt._installedSkills) ? bt._installedSkills : [...DEFAULT_MEMORY.installedSkills]);
        return {
          ...DEFAULT_MEMORY, ...raw,
          bossTaste: { ...DEFAULT_MEMORY.bossTaste, ...bt },
          teachingRules: Array.isArray(raw.teachingRules) && raw.teachingRules.length ? raw.teachingRules : [...DEFAULT_MEMORY.teachingRules],
          installedSkills: skills, appPatches: patches,
          pngStickerNotes: raw.pngStickerNotes && typeof raw.pngStickerNotes === 'object' ? raw.pngStickerNotes : {}
        };
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_MEMORY));
  }

  function saveLocalMemory() {
    keoMem.updatedAt = new Date().toISOString();
    if (!keoMem.bossTaste || typeof keoMem.bossTaste !== 'object') keoMem.bossTaste = {};
    keoMem.bossTaste._appPatches = keoMem.appPatches;
    keoMem.bossTaste._installedSkills = keoMem.installedSkills;
    try { localStorage.setItem(KEO_STORAGE_KEY, JSON.stringify(keoMem)); } catch {}
  }

  function getApi() { return window.STUDIO_API || null; }
  function getAppPlanRef() { try { if (typeof plan !== 'undefined' && Array.isArray(plan)) return plan; } catch {} return null; }

  // ===== HỆ THỐNG BÁO CÁO "TING-TING" + POPUP TOAST + CHAT CHO ÔNG CHỦ =====
  function playTingTingSound() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!tingAudioCtx) tingAudioCtx = new AC();
      if (tingAudioCtx.state === 'suspended') tingAudioCtx.resume().catch(() => {});
      const now = tingAudioCtx.currentTime;
      [1318.5, 1760].forEach((freq, i) => {
        const osc = tingAudioCtx.createOscillator();
        const gain = tingAudioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.11);
        gain.gain.setValueAtTime(0.001, now + i * 0.11);
        gain.gain.linearRampToValueAtTime(0.18, now + i * 0.11 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.28);
        osc.connect(gain); gain.connect(tingAudioCtx.destination);
        osc.start(now + i * 0.11); osc.stop(now + i * 0.11 + 0.30);
      });
    } catch {}
  }

  function notifyBoss(title, detail = '', opts = {}) {
    if (!opts.silentSound) playTingTingSound();
    const tStr = String(title || '🔔 Kẹo báo cáo Ông Chủ');
    const dStr = String(detail || '');
    setKeoStatus(`${tStr}${dStr ? ' — ' + dStr : ''}`);

    let toast = document.getElementById('keoToastAlert');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'keoToastAlert';
      toast.style.cssText = [
        'position:fixed', 'top:14px', 'left:50%', 'transform:translateX(-50%)', 'z-index:99999',
        'width:calc(100% - 24px)', 'max-width:440px',
        'background:linear-gradient(135deg,#1e112a,#0f172a)', 'color:#fffdf7',
        'border:2px solid #f5ee9e', 'border-radius:14px', 'padding:10px 12px',
        'box-shadow:0 14px 36px rgba(255,92,168,0.45)',
        'display:none', 'font-size:12.5px', 'line-height:1.4', 'cursor:pointer'
      ].join(';');
      toast.onclick = () => { toast.style.display = 'none'; window.KEO_ASSISTANT.open(); };
      document.body.appendChild(toast);
    }
    const safeT = tStr.replace(/</g, '&lt;');
    const safeD = dStr.replace(/</g, '&lt;');
    toast.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="color:#f5ee9e;">${safeT}</b><span style="font-size:11px;color:#ff9ec7;font-weight:800;">Bấm mở Kẹo</span></div>${safeD ? `<div style="margin-top:3px;color:#e2e8f0;">${safeD}</div>` : ''}`;
    toast.style.display = 'block';
    clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(() => { if (toast) toast.style.display = 'none'; }, opts.durationMs || 5500);

    if (opts.logChat) appendChatMsg('keo', `🔔 **${tStr}**${dStr ? '\n' + dStr : ''}`);
  }

  function hasPatch(id) {
    const norm = normalizePatchId(id);
    return (keoMem.appPatches || []).some(p => p && normalizePatchId(p.id) === norm && p.enabled !== false);
  }

  function updateFabWakeBadge(customLabel = '') {
    const fab = document.getElementById('keoFabBtn');
    if (!fab) return;
    if (customLabel) { fab.innerHTML = customLabel; return; }
    const isPatchOn = hasPatch('wakelock_always_and_export');
    const isLocked = !!(keoWakeSentinel && !keoWakeSentinel.released);
    if (liveActive) fab.innerHTML = `🎙️ Kẹo Live (Bấm mở)`;
    else if (isPatchOn) fab.innerHTML = isLocked ? `🍬 Kẹo 🔆` : `🍬 Kẹo (Chạm để giữ sáng)`;
    else fab.innerHTML = `🍬 Kẹo (Chờ lệnh)`;
  }

  function minimizePopupForVisual(fabNote = '') {
    isPopupOpen = false;
    const ov = document.getElementById('keoPopupOverlay');
    if (ov) ov.classList.remove('open');
    updateFabWakeBadge(fabNote || (liveActive ? '🎙️ Kẹo đang Live (Bấm mở)' : '🍬 Kẹo vừa mở mục (Bấm quay lại)'));
    setTimeout(() => { if (!isPopupOpen) updateFabWakeBadge(); }, 4500);
  }

  function flashHighlightEl(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const oldOutline = el.style.outline, oldShadow = el.style.boxShadow;
    el.style.outline = '3px solid #ff5ca8';
    el.style.boxShadow = '0 0 24px rgba(255, 92, 168, 0.72)';
    setTimeout(() => { el.style.outline = oldOutline; el.style.boxShadow = oldShadow; }, 2800);
  }

  // ===== THẺ TRẠNG THÁI ĐỒNG BỘ NGOÀI TRANG CHỦ CATAMTHANH.HTML =====
  function renderMainPageSyncBanner() {
    let bar = document.getElementById('keoMainSyncBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'keoMainSyncBar';
      bar.style.cssText = [
        'display:flex', 'flex-wrap:wrap', 'align-items:center', 'justify-content:space-between', 'gap:8px',
        'margin:8px auto 10px', 'padding:8px 12px', 'max-width:760px',
        'background:linear-gradient(135deg, rgba(30,17,42,0.95), rgba(15,23,42,0.95))',
        'border:1.5px solid #ff64a8', 'border-radius:12px',
        'color:#fffdf7', 'font-size:12px', 'font-weight:700',
        'box-shadow:0 6px 18px rgba(255,92,168,0.18)', 'cursor:pointer'
      ].join(';');
      bar.title = 'Bấm để mở Kẹo & chỉnh Gu / Miếng Vá';
      bar.onclick = (e) => {
        if (e.target && e.target.closest('[data-keo-sync-now]')) {
          e.stopPropagation();
          syncKeoFromSheet(false);
          return;
        }
        window.KEO_ASSISTANT.open('taste');
      };

      const step1 = document.getElementById('step1Card');
      if (step1 && step1.parentNode) {
        step1.parentNode.insertBefore(bar, step1);
      } else {
        const host = document.querySelector('main, .container, .wrap') || document.body;
        if (host.firstChild) host.insertBefore(bar, host.firstChild);
        else host.appendChild(bar);
      }
    }

    const rulesCount = Array.isArray(keoMem.teachingRules) ? keoMem.teachingRules.length : 0;
    const isWakeOn = hasPatch('wakelock_always_and_export');
    const isWakeLocked = !!(keoWakeSentinel && !keoWakeSentinel.released);
    const isHideFb = hasPatch('hide_facebook_ui');
    const isLite = hasPatch('default_model_flash_lite');
    const customActive = (keoMem.appPatches || []).filter(p => p && p.enabled !== false && !BUILTIN_PATCH_CATALOG[normalizePatchId(p.id)]).length;

    const badges = [`<span>📜 ${rulesCount} luật gu</span>`];
    if (isWakeOn) badges.push(`<span style="color:#fde047;">• WakeLock ${isWakeLocked ? '🔆' : '⏳'}</span>`);
    if (isHideFb) badges.push(`<span style="color:#f9a8d4;">• Ẩn FB 🚫</span>`);
    if (isLite) badges.push(`<span style="color:#6ee7b7;">• 3.5 Lite ⚡</span>`);
    if (customActive > 0) badges.push(`<span style="color:#7dd3fc;">• +${customActive} Patch</span>`);
    if (customToolRegistry.size > 0) badges.push(`<span style="color:#e9d5ff;">• +${customToolRegistry.size} Quyền Kẹo</span>`);

    bar.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;line-height:1.35;">
        <span style="color:#ff9ec7;font-weight:900;">🍬 Kẹo đã đồng bộ:</span>
        ${badges.join(' ')}
        <span style="color:#94a3b8;font-size:10.5px;">(${lastSyncSource})</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
        <button type="button" data-keo-sync-now="1" style="width:auto;margin:0;padding:4px 9px;border-radius:99px;border:1px solid #38bdf8;background:#0f172a;color:#7dd3fc;font-size:11px;font-weight:800;cursor:pointer;">🔄 Đồng bộ</button>
        <span style="color:#f5ee9e;font-size:11px;font-weight:800;">⚙️ Mở Kẹo</span>
      </div>
    `;
  }

  function applySystemSyncToMainPage(sourceLabel = '') {
    if (sourceLabel) lastSyncSource = sourceLabel;
    patchStudioApiCapabilities();
    applyAllAppPatches();
    renderMainPageSyncBanner();
    updateFabWakeBadge();
    if (isPopupOpen) renderProjector();
  }

  // ===== ĐIỀU HƯỚNG TRỰC QUAN TỚI MỌI MỤC TRÊN CATAMTHANH.HTML =====
  async function navigateToSection(section, opts = {}) {
    const sec = String(section || '').toLowerCase();
    const api = getApi(), p = getAppPlanRef();
    let targetEl = null;

    if (sec === 'settings') {
      const c = document.getElementById('settingsCard');
      if (c) { c.style.display = 'block'; targetEl = c; }
    } else if (sec === 'theme') {
      targetEl = document.querySelector('.theme-studio-box') || document.getElementById('step1Card');
    } else if (sec === 'music') {
      targetEl = document.getElementById('musicMasterSection');
    } else if (sec === 'music_bank') {
      const c = document.getElementById('musicBankContainer'), b = document.getElementById('toggleMusicBankBtn');
      if (c) { c.style.display = 'block'; if (b) b.textContent = '🙈 Ẩn Kho Nhạc'; targetEl = c; }
    } else if (sec === 'videos') {
      targetEl = document.getElementById('vQueueList') || document.getElementById('step1Card');
    } else if (sec === 'learn' || sec === 'stickers_vault') {
      const c = document.getElementById('learnBoxBody'), b = document.getElementById('toggleLearnBoxBtn');
      if (c) { c.style.display = 'block'; if (b) b.textContent = '🙈 Ẩn Học Mẫu'; targetEl = document.querySelector('.learn-box') || c; }
    } else if (sec === 'topics') {
      const box = document.getElementById('aiTopicSuggestionsBox');
      targetEl = (box && box.style.display !== 'none') ? box : document.getElementById('aiScanTopicsBtn');
    } else if (sec === 'preview') {
      const rc = document.getElementById('reviewCard');
      if (!p || !p.length) return { ok: false, error: 'Chưa dựng video nên chưa có màn hình Preview (Bước 2).' };
      if (rc) rc.style.display = 'block';
      targetEl = document.getElementById('previewCanvas');
    } else if (sec === 'hook') {
      if (!p || !p.length) return { ok: false, error: 'Chưa dựng video nên chưa mở được phần chỉnh Hook.' };
      document.getElementById('reviewCard').style.display = 'block';
      const hs = p.find(s => s.isHook) || p[0];
      if (hs && api) await api.seekAndPreview(hs.start + 0.35);
      targetEl = document.getElementById('visualHookBar') || document.getElementById('previewCanvas');
    } else if (sec === 'titles') {
      if (!p || !p.length) return { ok: false, error: 'Chưa dựng video nên chưa có phần Tiêu đề.' };
      document.getElementById('reviewCard').style.display = 'block';
      targetEl = document.getElementById('titlesHashtagsBox');
    } else if (sec === 'scene') {
      if (!p || !p.length) return { ok: false, error: 'Chưa dựng video nên chưa có danh sách cảnh.' };
      document.getElementById('reviewCard').style.display = 'block';
      const idxNum = Math.max(1, Math.min(p.length, parseInt(opts.sceneIdx, 10) || 1));
      const seg = p.find(s => s.idx === idxNum) || p[0];
      if (seg) {
        seg._expanded = true;
        try { if (typeof window.renderBeatsUI === 'function') window.renderBeatsUI(); } catch {}
        if (api) await api.seekAndPreview(seg.start + Math.min(0.25, (seg.dur || 1) * 0.3));
        targetEl = document.querySelectorAll('#beatsContainer .scene-card')[seg.idx - 1] || document.getElementById('beatsContainer');
      }
    } else if (sec === 'export') {
      const ec = document.getElementById('exportCard');
      if (!p || !p.length) return { ok: false, error: 'Cần dựng video xong mới xuất MP4 được ạ!' };
      if (ec) { ec.style.display = 'block'; targetEl = ec; }
    }

    if (!targetEl) return { ok: false, error: `Không tìm thấy mục "${section}" trên trang.` };
    if (opts.minimize !== false) minimizePopupForVisual(`🍬 Đã mở mục "${sec}" (Bấm quay lại)`);
    setTimeout(() => flashHighlightEl(targetEl), 120);
    return { ok: true, navigatedTo: sec };
  }

  // ===== WAKE LOCK TOÀN APP & XUẤT MP4 =====
  async function acquireKeoWakeLock() {
    if (!hasPatch('wakelock_always_and_export')) return false;
    if (!('wakeLock' in navigator) || !navigator.wakeLock?.request) return false;
    try {
      if (keoWakeSentinel && !keoWakeSentinel.released) {
        updateFabWakeBadge();
        renderMainPageSyncBanner();
        return true;
      }
      keoWakeSentinel = await navigator.wakeLock.request('screen');
      keoWakeSentinel.addEventListener('release', () => {
        keoWakeSentinel = null;
        updateFabWakeBadge();
        renderMainPageSyncBanner();
      });
      updateFabWakeBadge();
      renderMainPageSyncBanner();
      return true;
    } catch {
      updateFabWakeBadge();
      return false;
    }
  }

  function bindWakeLockEverywhere() {
    if (keoWakeHooksBound) { acquireKeoWakeLock(); return; }
    keoWakeHooksBound = true;
    try {
      if (typeof WAKE_LOCK_MGR !== 'undefined' && WAKE_LOCK_MGR && !WAKE_LOCK_MGR._keoWrapped) {
        const origRelease = WAKE_LOCK_MGR.release.bind(WAKE_LOCK_MGR);
        WAKE_LOCK_MGR.release = async function () { if (hasPatch('wakelock_always_and_export')) return; return origRelease(); };
        WAKE_LOCK_MGR._keoWrapped = true;
      }
    } catch {}
    const tryAcquire = () => { if (hasPatch('wakelock_always_and_export')) acquireKeoWakeLock(); };
    document.addEventListener('pointerdown', tryAcquire, { passive: true });
    const expBtn = document.getElementById('exportFinalBtn');
    if (expBtn) expBtn.addEventListener('click', tryAcquire, true);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tryAcquire(); });
    acquireKeoWakeLock();
  }

  function resetPatchDomRuntime(pId) {
    if (activeJsCleanups[pId]) {
      try { activeJsCleanups[pId](); } catch {}
      delete activeJsCleanups[pId];
    }
    executedJsPatchIds.delete(pId);
    delete patchRuntimeErrors[pId];
  }

  function applyAllAppPatches() {
    const patches = Array.isArray(keoMem.appPatches) ? keoMem.appPatches : [];

    // 1. Wake Lock toàn App & khi Xuất MP4
    if (hasPatch('wakelock_always_and_export')) bindWakeLockEverywhere();
    else { try { if (keoWakeSentinel && !keoWakeSentinel.released) keoWakeSentinel.release(); } catch {} keoWakeSentinel = null; }

    // 2. Ẩn bỏ phần lấy link Facebook (có khôi phục sạch khi tắt patch)
    const tkInp = document.getElementById('tkUrlInput'), fetchBtn = document.getElementById('fetchTkBtn');
    const fb1 = document.getElementById('fbAltLink1'), fb2 = document.getElementById('fbAltLink2');
    const hideFbOn = hasPatch('hide_facebook_ui');

    if (tkInp) {
      if (!tkInp.dataset.keoOrigPlaceholder) tkInp.dataset.keoOrigPlaceholder = tkInp.placeholder || '';
      tkInp.placeholder = hideFbOn ? 'Dán link TikTok...' : tkInp.dataset.keoOrigPlaceholder;
    }
    if (fetchBtn) {
      if (!fetchBtn.dataset.keoOrigText) fetchBtn.dataset.keoOrigText = fetchBtn.textContent || '';
      fetchBtn.textContent = hideFbOn ? '⚡ Lấy Nhạc/Vid (TikTok)' : fetchBtn.dataset.keoOrigText;
      if (!fbHooksBound) {
        fbHooksBound = true;
        fetchBtn.addEventListener('click', (ev) => {
          if (!hasPatch('hide_facebook_ui')) return;
          const v = (document.getElementById('tkUrlInput')?.value || '').trim();
          if (/facebook\.com|fb\.watch|fb\.com/i.test(v)) {
            ev.stopImmediatePropagation(); ev.preventDefault();
            const st = document.getElementById('tkStatus');
            if (st) st.textContent = '⚠️ Đã tắt lấy link Facebook theo miếng vá Kẹo — hãy dán link TikTok hoặc chọn tệp!';
          }
        }, true);
      }
    }
    [fb1, fb2].forEach(el => {
      if (!el) return;
      if (el.dataset.keoOrigDisplay === undefined) el.dataset.keoOrigDisplay = el.style.display || '';
      el.style.display = hideFbOn ? 'none' : el.dataset.keoOrigDisplay;
    });
    document.querySelectorAll('#musicMasterSection label, #step1Card label').forEach(lb => {
      if (!lb.dataset.keoOrigText && lb.textContent && lb.textContent.includes('TikTok & Facebook')) {
        lb.dataset.keoOrigText = lb.textContent;
      }
      if (lb.dataset.keoOrigText) {
        lb.textContent = hideFbOn ? lb.dataset.keoOrigText.replace('TikTok & Facebook', 'TikTok') : lb.dataset.keoOrigText;
      }
    });

    // 3. Đặt mặc định Gemini 3.5 Flash-Lite
    const mSel = document.getElementById('geminiModelSelect');
    if (mSel && !modelHooksBound) {
      modelHooksBound = true;
      mSel.addEventListener('change', (ev) => {
        if (ev.isTrusted) mSel.dataset.keoUserPicked = '1';
      });
    }
    if (hasPatch('default_model_flash_lite') && mSel) {
      const targetOpt = Array.from(mSel.options).find(o => o.value === 'gemini-3.5-flash-lite')
        || Array.from(mSel.options).find(o => o.value.includes('3.5-flash-lite'));
      if (targetOpt && mSel.dataset.keoUserPicked !== '1') {
        if (mSel.value !== targetOpt.value) {
          mSel.value = targetOpt.value;
          mSel.dispatchEvent(new Event('change'));
        }
        try { localStorage.setItem('catamthanh_gemini_model', targetOpt.value); } catch {}
      }
    }

    // 4. Patch Engine mở rộng (CSS + DOM + Tính năng JS / Tool mới của Kẹo)
    const activeCssIds = new Set();
    const activeJsIds = new Set();

    for (const p of patches) {
      if (!p || !p.id) continue;
      const pId = normalizePatchId(p.id);
      if (BUILTIN_PATCH_CATALOG[pId]) continue;

      if (p.enabled === false) {
        if (p.action === 'run_js') resetPatchDomRuntime(pId);
        if (p.selector) {
          try {
            document.querySelectorAll(p.selector).forEach(el => {
              if (p.action === 'hide_el' && el.dataset.keoPatchOrigDisplay !== undefined) el.style.display = el.dataset.keoPatchOrigDisplay;
              else if (p.action === 'set_text' && el.dataset.keoPatchOrigText !== undefined) el.textContent = el.dataset.keoPatchOrigText;
              else if (p.action === 'set_placeholder' && el.dataset.keoPatchOrigPh !== undefined) el.placeholder = el.dataset.keoPatchOrigPh;
            });
          } catch {}
        }
        continue;
      }

      if (p.action === 'add_css') {
        const cssText = String(p.css || p.value || '').trim();
        if (cssText) {
          activeCssIds.add(pId);
          let stEl = document.querySelector(`style[data-keo-patch-css="${CSS.escape ? CSS.escape(pId) : pId}"]`);
          if (!stEl) {
            stEl = document.createElement('style');
            stEl.dataset.keoPatchCss = pId;
            document.head.appendChild(stEl);
          }
          if (stEl.textContent !== cssText) stEl.textContent = cssText;
        }
        continue;
      }

      if (p.action === 'run_js') {
        if (!p._trustedManual) continue;
        activeJsIds.add(pId);
        if (!executedJsPatchIds.has(pId)) {
          executedJsPatchIds.add(pId);
          const code = String(p.code || p.value || '').trim();
          if (code) {
            try {
              const fn = new Function('ctx', code);
              const cleanup = fn({
                patch: p,
                api: getApi(),
                keo: window.KEO_ASSISTANT,
                mem: keoMem,
                notify: notifyBoss,
                registerTool: (decl, handler) => window.KEO_ASSISTANT.registerTool(decl, handler),
                unregisterTool: (name) => window.KEO_ASSISTANT.unregisterTool(name),
                reloadSync: () => applySystemSyncToMainPage('patch js')
              });
              if (typeof cleanup === 'function') activeJsCleanups[pId] = cleanup;
              delete patchRuntimeErrors[pId];
            } catch (err) {
              patchRuntimeErrors[pId] = err.message || String(err);
            }
          }
        }
        continue;
      }

      if (!p.selector) continue;
      try {
        document.querySelectorAll(p.selector).forEach(el => {
          if (p.action === 'hide_el') {
            if (el.dataset.keoPatchOrigDisplay === undefined) el.dataset.keoPatchOrigDisplay = el.style.display || '';
            el.style.display = 'none';
          } else if (p.action === 'show_el') {
            el.style.display = '';
          } else if (p.action === 'set_text' && p.value !== undefined) {
            if (el.dataset.keoPatchOrigText === undefined) el.dataset.keoPatchOrigText = el.textContent || '';
            el.textContent = String(p.value);
          } else if (p.action === 'set_placeholder' && p.value !== undefined) {
            if (el.dataset.keoPatchOrigPh === undefined) el.dataset.keoPatchOrigPh = el.placeholder || '';
            el.placeholder = String(p.value);
          } else if (p.action === 'set_value' && p.value !== undefined) {
            if (el.type === 'checkbox') el.checked = !!p.value; else el.value = String(p.value);
            el.dispatchEvent(new Event('change'));
          } else if (p.action === 'set_style' && p.value && typeof p.value === 'object') {
            Object.assign(el.style, p.value);
          }
        });
      } catch {}
    }

    document.querySelectorAll('style[data-keo-patch-css]').forEach(el => {
      if (!activeCssIds.has(el.dataset.keoPatchCss)) el.remove();
    });
    Object.keys(activeJsCleanups).forEach(id => {
      if (!activeJsIds.has(id)) resetPatchDomRuntime(id);
    });

    updateFabWakeBadge();
  }

  function upsertAppPatch(patchObj, opts = {}) {
    if (!patchObj || !patchObj.id) return { ok: false, error: 'Thiếu id patch.' };
    const normId = normalizePatchId(patchObj.id);
    const isJsAction = patchObj.action === 'run_js';
    if (isJsAction && !opts.fromManualImport) {
      return { ok: false, error: 'Bảo mật: Patch chạy JS (run_js) chỉ được nạp trực tiếp qua nút "🧩 Nạp Patch".' };
    }

    const idx = keoMem.appPatches.findIndex(x => x && normalizePatchId(x.id) === normId);
    const prev = idx >= 0 ? keoMem.appPatches[idx] : null;
    const clean = {
      id: normId,
      kind: patchObj.kind || (BUILTIN_PATCH_CATALOG[normId] ? 'builtin' : (isJsAction ? 'custom_feature_patch' : 'custom_ui_patch')),
      name: String(patchObj.name || BUILTIN_PATCH_CATALOG[normId] || normId),
      enabled: patchObj.enabled !== false,
      selector: patchObj.selector || '',
      action: patchObj.action || '',
      value: patchObj.value,
      css: patchObj.css || '',
      code: patchObj.code || '',
      _trustedManual: isJsAction ? true : !!(prev && prev._trustedManual)
    };
    if (isJsAction) resetPatchDomRuntime(normId);
    if (idx >= 0) keoMem.appPatches[idx] = clean; else keoMem.appPatches.push(clean);
    return { ok: true, id: normId, name: clean.name };
  }

  // ===== KẸO QUẢN LÝ HOOK TOÀN NĂNG (ĐỔI MẪU + THÊM / SỬA / XÓA LỚP HOOK MỚI) =====
  async function manageHookByKeo(args = {}) {
    const api = getApi();
    const p = getAppPlanRef();
    const sel = document.getElementById('templateSelect');
    const act = String(args.action || 'edit_layer').toLowerCase();

    // 1. Đổi sang mẫu Hook khác nếu có yêu cầu (VD: 'gu-chi-hien' hoặc 'dynamic-ai-dna')
    if (args.templateId && sel) {
      const targetId = String(args.templateId).trim();
      if (Array.from(sel.options).some(o => o.value === targetId)) {
        if (sel.value !== targetId) {
          sel.value = targetId;
          sel.dispatchEvent(new Event('change'));
        }
      } else {
        return { ok: false, error: `Chưa tìm thấy mẫu Hook "${targetId}" trong App.` };
      }
    }

    const curTplId = sel ? sel.value : 'dynamic-ai-dna';

    // 2. Nếu là mẫu có Bridge riêng (như 💖 Gu của chị Hiền v2) -> giao cho Bridge xử lý
    if (curTplId !== 'dynamic-ai-dna' && window.CHI_HIEN_HOOK_BRIDGE && curTplId === 'gu-chi-hien') {
      const res = await window.CHI_HIEN_HOOK_BRIDGE.handle(args);
      if (res && res.ok) {
        await navigateToSection('hook', { minimize: true });
        notifyBoss('🔔 Kẹo đã chỉnh Hook (Gu chị Hiền)!', res.summary || 'Đã cập nhật lên Preview & sẵn sàng xuất MP4.');
      }
      return res;
    }

    // 3. Nếu là mẫu Hook AI mặc định (dynamic-ai-dna)
    if (curTplId === 'dynamic-ai-dna') {
      if (!window.ACTIVE_HOOK_DNA || !Array.isArray(window.ACTIVE_HOOK_DNA.layers)) {
        window.ACTIVE_HOOK_DNA = { version: 2, layers: [] };
      }
      const layers = window.ACTIVE_HOOK_DNA.layers;

      if (act === 'switch_template') {
        if (p && p.length) await navigateToSection('hook', { minimize: true });
        notifyBoss('🔔 Kẹo đã đổi mẫu Hook!', `Đang dùng mẫu: ${curTplId}`);
        return { ok: true, templateId: curTplId };
      }

      if (act === 'add_layer') {
        const newLayer = {
          id: `k_lay_${Date.now().toString(36)}`,
          role: ['badge', 'headline', 'highlight', 'subline', 'tag', 'decor'].includes(args.role) ? args.role : 'subline',
          text: String(args.text || '').trim(),
          x: Math.max(0.14, Math.min(0.86, Number(args.x ?? 0.5))),
          y: Math.max(0.12, Math.min(0.75, Number(args.y ?? (0.54 + Math.min(3, layers.length) * 0.04)))),
          scale: Math.max(0.45, Math.min(1.85, Number(args.scale ?? 0.86))),
          font: args.font || 'bold',
          color: args.color || '#FFFDF7',
          bg: args.bg || '#160D1E',
          bgStyle: args.bgStyle || (args.bg === 'none' ? 'none' : 'torn-sticker'),
          underlineStyle: 'none',
          anim: args.anim || 'pop',
          curved: 0,
          glowColor: '',
          stroke: args.stroke || '#160D1E',
          strokeW: Number(args.strokeW ?? (args.bg === 'none' ? 8 : 0)),
          shadowColor: 'rgba(0,0,0,0.45)',
          rotate: Number(args.rotate ?? 0),
          zIndex: layers.length + 1,
          userEdited: true
        };
        if (!newLayer.text) return { ok: false, error: 'Chưa có nội dung chữ cho lớp mới!' };
        layers.push(newLayer);
      } else if (act === 'remove_layer') {
        if (!layers.length) return { ok: false, error: 'Không có lớp nào để xóa!' };
        const q = String(args.matchText || args.layerId || '').toLowerCase().trim();
        let rmIdx = -1;
        if (q) rmIdx = layers.findIndex(l => l.id === args.layerId || l.role === q || String(l.text || '').toLowerCase().includes(q));
        else rmIdx = layers.length - 1;
        if (rmIdx < 0) return { ok: false, error: 'Không tìm thấy lớp cần xóa.' };
        layers.splice(rmIdx, 1);
      } else {
        // edit_layer
        const q = String(args.matchText || args.layerId || args.role || '').toLowerCase().trim();
        const target = layers.find(l => l.id === args.layerId || l.role === q || (q && String(l.text || '').toLowerCase().includes(q))) || layers[0];
        if (!target) return { ok: false, error: 'Không tìm thấy lớp để sửa.' };
        if (args.text !== undefined) target.text = String(args.text);
        if (args.color) target.color = args.color;
        if (args.bg !== undefined) target.bg = args.bg;
        if (args.bgStyle) target.bgStyle = args.bgStyle;
        if (args.stroke) target.stroke = args.stroke;
        if (args.scale !== undefined) target.scale = Math.max(0.45, Math.min(1.85, Number(args.scale)));
        if (args.y !== undefined) target.y = Math.max(0.12, Math.min(0.75, Number(args.y)));
        if (args.x !== undefined) target.x = Math.max(0.14, Math.min(0.86, Number(args.x)));
        target.userEdited = true;
      }

      try { if (typeof window.renderTemplateFields === 'function') window.renderTemplateFields(); } catch {}
      const dnaInp = document.getElementById('hookDnaJsonInput');
      if (dnaInp) dnaInp.value = JSON.stringify(window.ACTIVE_HOOK_DNA, null, 2);
      try { if (typeof window.scheduleAutoSave === 'function') window.scheduleAutoSave(); } catch {}
      if (p && p.length) {
        const hs = p.find(s => s.isHook) || p[0];
        if (api) await api.seekAndPreview(hs.start + 0.35);
        await navigateToSection('hook', { minimize: true });
      }
      const desc = `${act === 'add_layer' ? 'Đã thêm lớp mới' : (act === 'remove_layer' ? 'Đã xóa lớp' : 'Đã sửa lớp')}: "${args.text || args.matchText || curTplId}"`;
      notifyBoss('🔔 Kẹo đã cập nhật Hook!', desc);
      return { ok: true, templateId: curTplId, totalLayers: layers.length, summary: desc };
    }

    // 4. Mẫu template truyền thống khác -> cập nhật ô .tpl-field theo tên trường
    const fields = Array.from(document.querySelectorAll('#dynamicFields .tpl-field'));
    if (fields.length && args.text !== undefined) {
      const targetInp = fields.find(inp => inp.dataset.key === args.role || inp.dataset.key === args.layerId) || fields[0];
      targetInp.value = String(args.text);
      targetInp.dispatchEvent(new Event('input'));
      if (p && p.length) await navigateToSection('hook', { minimize: true });
      notifyBoss('🔔 Kẹo đã sửa chữ Hook!', `${targetInp.dataset.key}: "${args.text}"`);
      return { ok: true, templateId: curTplId };
    }
    return { ok: false, error: `Mẫu "${curTplId}" chưa có Bridge hỗ trợ thêm lớp động.` };
  }

  function patchStudioApiCapabilities() {
    const api = getApi();
    if (!api) return false;
    api.navigateToSection = navigateToSection;

    if (typeof api.reorderScenes !== 'function') {
      api.reorderScenes = async function ({ mode = 'move', fromIdx = 1, toIdx = -1 } = {}) {
        const p = getAppPlanRef();
        if (!p || !p.length) return { ok: false, error: 'Chưa có cảnh nào được dựng!' };
        const fromPos = Math.max(0, Math.min(p.length - 1, (parseInt(fromIdx, 10) || 1) - 1));
        let targetPos = parseInt(toIdx, 10);
        if (isNaN(targetPos) || targetPos <= 0 || targetPos > p.length) targetPos = p.length - 1;
        else targetPos = Math.max(0, Math.min(p.length - 1, targetPos - 1));

        if (mode === 'delete') { if (p.length <= 1) return { ok: false, error: 'Video phải còn ít nhất 1 cảnh!' }; p.splice(fromPos, 1); }
        else if (mode === 'swap') { if (fromPos === targetPos) return { ok: false, error: '2 vị trí giống nhau!' }; const tmp = p[fromPos]; p[fromPos] = p[targetPos]; p[targetPos] = tmp; }
        else { const movedArr = p.splice(fromPos, 1); if (movedArr.length) p.splice(targetPos, 0, movedArr[0]); }

        p.forEach(s => { s.userEdited = true; });
        try { if (typeof window.rebalancePlanDurations === 'function') window.rebalancePlanDurations(); } catch {}
        try { if (typeof window.renderBeatsUI === 'function') window.renderBeatsUI(); } catch {}
        try { if (typeof window.scheduleAutoSave === 'function') window.scheduleAutoSave(); } catch {}

        const focusSeg = mode === 'delete' ? p[Math.min(fromPos, p.length - 1)] : p[targetPos];
        if (focusSeg) await navigateToSection('scene', { sceneIdx: focusSeg.idx, minimize: true });
        return { ok: true, mode, totalScenes: p.length, newOrder: p.map(s => `#${s.numStr}(${s.dur.toFixed(1)}s)`).join(' ➔ ') };
      };
    }

    if (typeof api.focusVisualTarget !== 'function') {
      api.focusVisualTarget = async function ({ sceneIdx = null, focusHookBar = false, minimize = true } = {}) {
        if (focusHookBar) return await navigateToSection('hook', { minimize });
        if (sceneIdx) return await navigateToSection('scene', { sceneIdx, minimize });
        return { ok: true };
      };
    }
    return true;
  }

  function wrapRestoreDraftHook() {
    try {
      if (typeof window.restoreDraftOnLoad === 'function' && !window.restoreDraftOnLoad._keoWrapped) {
        const origRestore = window.restoreDraftOnLoad;
        window.restoreDraftOnLoad = async function (...args) {
          const res = await origRestore.apply(this, args);
          setTimeout(() => applySystemSyncToMainPage('sau restoreDraft'), 80);
          return res;
        };
        window.restoreDraftOnLoad._keoWrapped = true;
      }
    } catch {}
  }

  async function teachKeoNewSkill(instructionText) {
    const clean = String(instructionText || '').trim();
    if (!clean) return { ok: false, error: 'Chưa có nội dung!' };
    let ruleToSave = clean;
    const api = getApi();
    if (api && api.getGeminiKeys().length) {
      try {
        const prompt = `Ông Chủ vừa dạy Kẹo yêu cầu mới: "${clean}". Rút gọn thành 1 câu chỉ thị rõ ràng bằng Tiếng Việt để lưu vào bộ não Kẹo và truyền cho các AI dựng video. Trả JSON: { "rule": "..." }`;
        const { data } = await callKeoRestSmart({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } }, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
        const parsed = JSON.parse((data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}').replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim());
        if (parsed.rule) ruleToSave = String(parsed.rule).trim();
      } catch {}
    }
    if (!keoMem.teachingRules.includes(ruleToSave)) keoMem.teachingRules.push(ruleToSave);
    applySystemSyncToMainPage('vừa học luật mới');
    await saveKeoToSheet();
    notifyBoss('🔔 Kẹo đã ghi nhớ & dạy AI Thợ!', ruleToSave);
    return { ok: true, learnedRule: ruleToSave, totalRules: keoMem.teachingRules.length };
  }

  function isEnglishThinkingBlock(txt) {
    const s = String(txt || '').trim(); if (!s) return true;
    const hasVi = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(s);
    return !hasVi && (/^\*\*[^*]+\*\*/.test(s) || /\b(I've|I'm|I am|My goal|The user|Let me|Confirming|Acknowledging)\b/.test(s));
  }
  function isGoodbyePhrase(txt) {
    let s = String(txt || '').toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch {}
    return /\b(tam biet|bye|bye bye|pai pai|ngat di|tat mic|tat live|ngung di|thoi nghi|het roi)\b/.test(s.replace(/đ/g, 'd'));
  }
  function isPureUserTurn(turn) { return !!(turn && turn.role === 'user' && Array.isArray(turn.parts) && turn.parts.some(p => !p.functionResponse)); }
  function trimChatHistorySafely(arr, maxItems = 8) {
    if (!Array.isArray(arr) || !arr.length) return [];
    let startIdx = 0;
    if (arr.length > maxItems) {
      const targetStart = arr.length - maxItems; let found = -1;
      for (let i = targetStart; i < arr.length; i++) { if (isPureUserTurn(arr[i])) { found = i; break; } }
      if (found < 0) { for (let i = targetStart - 1; i >= 0; i--) { if (isPureUserTurn(arr[i])) { found = i; break; } } }
      startIdx = found >= 0 ? found : arr.length;
    }
    const sliced = arr.slice(startIdx);
    while (sliced.length && !isPureUserTurn(sliced[0])) sliced.shift();
    return sliced;
  }

  async function syncKeoFromSheet(silent = true) {
    const api = getApi(); if (!api) return false;
    const { sheetUrl, sheetId } = api.getSheetConfig(); if (!sheetUrl) return false;
    try {
      const sep = sheetUrl.includes('?') ? '&' : '?', ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch(`${sheetUrl}${sep}action=keoLoad&sheetId=${encodeURIComponent(sheetId || '')}&_t=${Date.now()}`, { signal: ctrl.signal });
      clearTimeout(tm);
      const json = await res.json().catch(() => null);
      if (json && json.ok && json.data) {
        const rem = json.data, rBt = rem.bossTaste || {};
        const remPatches = Array.isArray(rem.appPatches) ? rem.appPatches : (Array.isArray(rBt._appPatches) ? rBt._appPatches : keoMem.appPatches);
        keoMem = {
          ...keoMem, ...rem,
          bossTaste: { ...keoMem.bossTaste, ...rBt },
          teachingRules: Array.isArray(rem.teachingRules) && rem.teachingRules.length ? rem.teachingRules : keoMem.teachingRules,
          installedSkills: Array.isArray(rem.installedSkills) && rem.installedSkills.length ? rem.installedSkills : (Array.isArray(rBt._installedSkills) ? rBt._installedSkills : keoMem.installedSkills),
          appPatches: (remPatches || []).map(p => p ? { ...p, id: normalizePatchId(p.id) } : null).filter(Boolean),
          pngStickerNotes: { ...keoMem.pngStickerNotes, ...(rem.pngStickerNotes || {}) }
        };
        saveLocalMemory();
        applySystemSyncToMainPage('Sheet KeoTroLy');
        if (!silent) notifyBoss('☁️ Kẹo đã đồng bộ xong từ Sheet KeoTroLy!', `${keoMem.teachingRules.length} luật gu • ${(keoMem.appPatches || []).filter(x => x.enabled !== false).length} bản vá đang chạy.`);
        return true;
      }
    } catch {}
    if (!silent) setKeoStatus('💾 Đang dùng bộ nhớ Kẹo cục bộ.');
    return false;
  }

  async function saveKeoToSheet() {
    saveLocalMemory();
    const api = getApi(); if (!api) return false;
    const { sheetUrl, sheetId } = api.getSheetConfig(); if (!sheetUrl) return false;
    try {
      const res = await fetch(sheetUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'keoSave', sheetId: sheetId || '', data: keoMem }) });
      const json = await res.json().catch(() => null);
      if (json && json.ok) { setKeoStatus('☁️ Đã đồng bộ lên tab "KeoTroLy"!'); return true; }
    } catch {}
    return false;
  }

  async function callKeoRestSmart(payload, preferModels = KEO_CHAT_MODELS) {
    const api = getApi(), keys = api ? api.getGeminiKeys() : [];
    if (!keys.length) throw new Error('Chưa nhập Gemini API Key hợp lệ!');
    let lastErr = null;
    for (const model of preferModels) {
      for (let kIdx = 0; kIdx < keys.length; kIdx++) {
        setKeoStatus(`🤖 Kẹo đang xử lý (${model} • Key ${kIdx + 1}/${keys.length})...`);
        const ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 35000);
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keys[kIdx])}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal, body: JSON.stringify(payload)
          });
          clearTimeout(tm);
          const data = await res.json().catch(() => ({}));
          if (res.ok) return { data, modelUsed: model };
          lastErr = new Error(`${model} (Key #${kIdx + 1}): ${data?.error?.message || res.status}`);
        } catch (e) { clearTimeout(tm); lastErr = e; }
      }
    }
    throw lastErr || new Error('Tất cả Key và Model đều đang hết lượt.');
  }

  function injectKeoDom() {
    if (document.getElementById('keoFabBtn')) return;
    const style = document.createElement('style');
    style.textContent = `
      #keoFabBtn{position:fixed;right:14px;bottom:16px;z-index:9990;width:auto;margin:0;padding:11px 15px;border-radius:99px;background:linear-gradient(135deg,#ff5ca8,#160d1e);color:#fffdf7;border:2px solid #f5ee9e;box-shadow:0 10px 28px rgba(255,92,168,0.45);font-size:13.5px;font-weight:900;display:flex;align-items:center;gap:6px;cursor:pointer}
      #keoPopupOverlay{display:none;position:fixed;inset:0;z-index:9995;background:rgba(5,9,18,0.86);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);padding:10px;align-items:center;justify-content:center}
      #keoPopupOverlay.open{display:flex}
      .keo-modal{width:100%;max-width:520px;max-height:94vh;display:flex;flex-direction:column;background:#0f172a;border:2px solid #ff64a8;border-radius:18px;overflow:hidden;box-shadow:0 24px 64px rgba(255,92,168,0.32)}
      .keo-head{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:9px 11px;background:linear-gradient(135deg,#1e112a,#0b1120);border-bottom:1px solid #334155}
      .keo-head-title{font-size:14px;font-weight:900;color:#ff9ec7}
      .keo-head-sub{font-size:10.5px;color:#f5ee9e;font-weight:700}
      .keo-head-btns{display:flex;gap:5px;flex-shrink:0}
      .keo-mini-btn{width:auto;margin:0;padding:6px 9px;border-radius:99px;background:#334155;color:#fff;font-size:11px;font-weight:800}
      .keo-projector{background:#070b14;border-bottom:1px solid #334155;padding:9px 10px;max-height:240px;overflow-y:auto}
      .keo-proj-tabs{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:7px}
      .keo-ptab{width:auto;margin:0;padding:4px 9px;font-size:11px;border-radius:99px;background:#1e293b;border:1px solid #475569;color:#cbd5e1;font-weight:800}
      .keo-ptab.active{background:linear-gradient(135deg,#f4a7bb,#f5ee9e);color:#160d1e;border-color:#fffdf7}
      .keo-proj-body{font-size:11.5px;color:#e2e8f0;line-height:1.45}
      .keo-stk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px}
      .keo-stk-card{background:#11192b;border:1px solid #334155;border-radius:9px;padding:6px;text-align:center;font-size:10.5px}
      .keo-stk-card img{width:52px;height:52px;object-fit:contain;display:block;margin:0 auto 4px}
      .keo-scene-strip{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}
      .keo-scene-mini{flex:0 0 74px;background:#11192b;border:1px solid #334155;border-radius:8px;padding:4px;text-align:center;font-size:10px;cursor:pointer}
      .keo-scene-mini img{width:64px;height:112px;object-fit:cover;border-radius:5px;display:block;margin:0 auto 3px}
      .keo-title-box{background:#11192b;border:1px solid #334155;border-radius:9px;padding:7px 9px;margin-bottom:6px}
      .keo-patch-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-bottom:1px dashed #1e293b}
      .keo-patch-row:last-child{border-bottom:none}
      .keo-switch-btn{width:auto;margin:0;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:900;cursor:pointer;border:1px solid transparent}
      .keo-switch-btn.on{background:#059669;color:#fff;border-color:#6ee7b7}
      .keo-switch-btn.off{background:#1e293b;color:#94a3b8;border-color:#475569}
      .keo-copy-btn{width:auto;margin:4px 0 0;padding:4px 9px;font-size:11px;border-radius:99px;background:#0284c7;color:#fff}
      .keo-quick-row{display:flex;gap:5px;overflow-x:auto;padding:7px 10px 4px;background:#0b1120}
      .keo-qchip{width:auto;margin:0;padding:5px 10px;font-size:11px;border-radius:99px;background:#1e293b;border:1px solid #475569;color:#f5ee9e;white-space:nowrap;flex-shrink:0}
      .keo-chat{flex:1;min-height:120px;max-height:220px;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:7px;background:#0b1120}
      .keo-msg{max-width:88%;padding:8px 10px;border-radius:12px;font-size:12.5px;line-height:1.45;word-break:break-word}
      .keo-msg.user{align-self:flex-end;background:#1d4ed8;color:#fff;border-bottom-right-radius:3px}
      .keo-msg.keo{align-self:flex-start;background:#1e112a;border:1px solid #ff64a8;color:#fffdf7;border-bottom-left-radius:3px}
      .keo-msg.sys{align-self:center;background:#0f172a;border:1px dashed #38bdf8;color:#7dd3fc;font-size:11px;text-align:center;max-width:96%}
      .keo-foot{padding:8px 10px;background:#070b14;border-top:1px solid #334155}
      .keo-live-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap}
      .keo-live-btn{width:auto;margin:0;padding:7px 12px;border-radius:99px;font-size:12px;background:linear-gradient(135deg,#059669,#10b981);color:#fff}
      .keo-live-btn.on{background:linear-gradient(135deg,#dc2626,#ea580c);animation:keoPulse 1.3s infinite}
      @keyframes keoPulse{0%{box-shadow:0 0 0 0 rgba(239,68,68,0.6)}70%{box-shadow:0 0 0 10px rgba(239,68,68,0)}100%{box-shadow:0 0 0 0 rgba(239,68,68,0)}}
      .keo-input-row{display:grid;grid-template-columns:1fr auto;gap:6px;align-items:center}
      .keo-input-row input{margin:0;padding:9px 11px;font-size:16px;border-radius:10px}
      .keo-input-row button{width:auto;margin:0;padding:9px 14px;font-size:13px;border-radius:10px}
      #keoStatusLine{font-size:11px;color:#34d399;min-height:15px;margin-top:4px;text-align:center}
    `;
    document.head.appendChild(style);

    const fab = document.createElement('button');
    fab.id = 'keoFabBtn'; fab.type = 'button';
    fab.onclick = () => window.KEO_ASSISTANT.open();
    document.body.appendChild(fab);
    updateFabWakeBadge();

    const overlay = document.createElement('div');
    overlay.id = 'keoPopupOverlay';
    overlay.innerHTML = `
      <div class="keo-modal" role="dialog" aria-modal="true">
        <div class="keo-head">
          <div>
            <div class="keo-head-title">🍬 Kẹo — Quản Lý Trực Tiếp App</div>
            <div class="keo-head-sub">Mở rộng quyền qua Patch • Ting-Ting báo cáo • Sheet KeoTroLy</div>
          </div>
          <div class="keo-head-btns">
            <button type="button" class="keo-mini-btn" id="keoClearChatBtn" style="background:#475569;">🧹 Mới</button>
            <button type="button" class="keo-mini-btn" id="keoPeekAppBtn" style="background:#0284c7;">👁️ Xem App</button>
            <button type="button" class="keo-mini-btn" id="keoCloseBtn">✕</button>
          </div>
        </div>

        <div class="keo-projector">
          <div class="keo-proj-tabs">
            <button type="button" class="keo-ptab active" data-ptab="scenes">🎬 Máy chiếu Video</button>
            <button type="button" class="keo-ptab" data-ptab="titles_hashtags">✍️ Tiêu đề &amp; 5 Hashtag</button>
            <button type="button" class="keo-ptab" data-ptab="stickers">🎀 Sticker đã học</button>
            <button type="button" class="keo-ptab" data-ptab="taste">🧠 Gu &amp; Miếng Vá</button>
          </div>
          <div class="keo-proj-body" id="keoProjectorBody"></div>
        </div>

        <div class="keo-quick-row">
          <button type="button" class="keo-qchip" id="keoImportPatchBtn" style="background:#0f766e;border-color:#5eead4;">🧩 Nạp Patch</button>
          <button type="button" class="keo-qchip" id="keoTeachBtn" style="background:#6d28d9;border-color:#c4b5fd;">🎓 Dạy Kẹo</button>
          <button type="button" class="keo-qchip" data-q="Kẹo gắn Wake Lock giữ sáng màn hình vào cả Xuất MP4 và toàn App, lưu lên Sheet luôn">🔆 WakeLock MP4</button>
          <button type="button" class="keo-qchip" data-q="Kẹo ẩn bỏ phần lấy link Facebook trên App đi, lưu lên Sheet luôn">🚫 Bỏ Link FB</button>
          <button type="button" class="keo-qchip" data-q="Kẹo đặt model mặc định sang gemini-3.5-flash-lite và lưu lên Sheet">⚡ Mặc định 3.5 Lite</button>
          <button type="button" class="keo-qchip" data-q="Chuyển cảnh 1 xuống cuối và mở lên cho tôi xem">🔀 Đưa cảnh 1 ra sau</button>
        </div>

        <div class="keo-chat" id="keoChatLog"></div>

        <div class="keo-foot">
          <div class="keo-live-bar">
            <button type="button" class="keo-live-btn" id="keoLiveBtn">🎙️ Bật Kẹo Live (25s tự tắt)</button>
            <label style="display:inline-flex;align-items:center;gap:5px;margin:0;font-size:11px;color:#cbd5e1;cursor:pointer;">
              <input type="checkbox" id="keoSendVisionChk" style="width:15px;height:15px;margin:0;accent-color:#ff64a8;" />
              <span>📸 Gửi kèm ảnh (khi soi hình)</span>
            </label>
          </div>
          <div class="keo-input-row">
            <input type="text" id="keoTextInput" placeholder="Ra lệnh Kẹo đổi Hook, thêm lớp, mở mục, dạy AI..." />
            <button type="button" id="keoSendBtn" class="purple">Gửi</button>
          </div>
          <div id="keoStatusLine">Sẵn sàng nhận lệnh Ông Chủ ✨</div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById('keoCloseBtn').onclick = () => window.KEO_ASSISTANT.close();
    document.getElementById('keoClearChatBtn').onclick = () => {
      chatHistory = [];
      const log = document.getElementById('keoChatLog'); if (log) log.innerHTML = '';
      appendChatMsg('keo', '✨ Em đã làm mới cuộc trò chuyện rồi ạ! Ông Chủ cần em chỉnh Hook, nạp Patch hay dạy AI Thợ gì nào?');
      setKeoStatus('🧹 Đã làm mới lịch sử chat.');
    };
    document.getElementById('keoPeekAppBtn').onclick = () => minimizePopupForVisual();

    document.getElementById('keoTeachBtn').onclick = async () => {
      const txt = prompt('Nhập luật/gu muốn dạy Kẹo (lưu lên Sheet KeoTroLy để truyền cho AI Thợ):');
      if (!txt || !txt.trim()) return;
      const res = await teachKeoNewSkill(txt);
      if (res.ok) appendChatMsg('keo', `🎓 Em đã học, ting-ting báo Ông Chủ & đồng bộ Sheet: **"${res.learnedRule}"**!`);
    };

    document.getElementById('keoImportPatchBtn').onclick = async () => {
      const raw = prompt('Dán mã JSON Miếng Vá (CSS / Giao diện / Tính năng / Quyền mới cho Kẹo) vào đây:');
      if (!raw || !raw.trim()) return;
      try {
        const parsed = JSON.parse(raw.trim());
        const list = Array.isArray(parsed) ? parsed : [parsed];
        let cnt = 0;
        const names = [];
        for (const item of list) {
          if (item && item.id) {
            const res = upsertAppPatch(item, { fromManualImport: true });
            if (res.ok) { cnt++; names.push(res.name); }
          }
        }
        if (!cnt) throw new Error('JSON thiếu trường "id" hợp lệ.');
        applySystemSyncToMainPage('nạp JSON Patch');
        await saveKeoToSheet();
        switchProjectorTab('taste');
        const msg = `Đã cài xong ${cnt} bản vá (${names.join(', ')}) và lưu lên Sheet KeoTroLy!`;
        notifyBoss('🔔 Kẹo đã nạp Patch thành công!', msg);
        appendChatMsg('keo', `🧩 ${msg}`);
      } catch (e) {
        alert('❌ JSON Patch chưa đúng định dạng: ' + e.message);
      }
    };

    overlay.addEventListener('click', (e) => { if (e.target === overlay) window.KEO_ASSISTANT.close(); });
    overlay.querySelectorAll('.keo-ptab').forEach(btn => { btn.onclick = () => switchProjectorTab(btn.dataset.ptab); });
    overlay.querySelectorAll('.keo-qchip[data-q]').forEach(btn => { btn.onclick = () => sendChatMessageToKeo(btn.dataset.q); });
    document.getElementById('keoSendBtn').onclick = () => {
      const inp = document.getElementById('keoTextInput'), txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      sendChatMessageToKeo(txt);
    };
    document.getElementById('keoTextInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); document.getElementById('keoSendBtn').click(); }
    });
    document.getElementById('keoLiveBtn').onclick = () => { if (liveActive) stopGeminiLive(); else startGeminiLive(); };

    appendChatMsg('keo', 'Dạ em là **Kẹo** — Quản lý trực tiếp App! Em có thể **đổi mẫu Hook, thêm/sửa/xóa lớp mới**, **tự nâng cấp quyền qua `🧩 Nạp Patch`**, **dạy lại AI Thợ**, và luôn **Ting-Ting + bật thông báo** báo cáo Ông Chủ ngay khi làm xong ạ!');
    renderProjector();
  }

  function setKeoStatus(msg) { const el = document.getElementById('keoStatusLine'); if (el) el.textContent = msg; }

  function appendChatMsg(role, text) {
    const log = document.getElementById('keoChatLog'); if (!log || !String(text || '').trim()) return;
    const div = document.createElement('div'); div.className = `keo-msg ${role}`;
    div.innerHTML = String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
    log.appendChild(div); log.scrollTop = log.scrollHeight;
  }

  function switchProjectorTab(mode) {
    if (!['titles_hashtags', 'scenes', 'stickers', 'taste'].includes(mode)) return;
    activeProjectorTab = mode;
    const overlay = document.getElementById('keoPopupOverlay');
    if (overlay) overlay.querySelectorAll('.keo-ptab').forEach(b => b.classList.toggle('active', b.dataset.ptab === mode));
    renderProjector();
  }

  function renderProjector() {
    const body = document.getElementById('keoProjectorBody'); if (!body) return;
    const api = getApi(), state = api ? api.getStateSummary() : null;

    if (activeProjectorTab === 'titles_hashtags') {
      const pack = keoMem.lastTitlesPack;
      if (!pack) { body.innerHTML = `<div style="color:#94a3b8;">Chưa tạo Tiêu đề AI. Khi nào cần, hãy bấm hoặc nói Kẹo viết Tiêu đề &amp; 5 Hashtag!</div>`; return; }
      const tagsLine = (pack.hashtags || []).join(' ');
      let html = `<div style="font-size:11px;color:#f5ee9e;margin-bottom:5px;">⏰ <b>Giờ vàng TikTok:</b> 6h30–8h30 • 11h30–13h30 • 20h30–22h30</div>`;
      (pack.titles || []).forEach((t, idx) => {
        const safeT = String(t).replace(/</g, '&lt;'), fullCopy = `${t}\n\n${tagsLine}`;
        html += `<div class="keo-title-box"><div><b style="color:#ff9ec7;">Mẫu ${idx + 1}:</b> ${safeT}</div><button type="button" class="keo-copy-btn" data-copy="${encodeURIComponent(fullCopy)}">📋 Copy Tiêu đề + 5 Hashtag</button></div>`;
      });
      html += `<div class="keo-title-box" style="border-color:#10b981;"><b style="color:#6ee7b7;">#️⃣ 5 Hashtag:</b><div style="color:#7dd3fc;margin-top:2px;font-weight:800;">${tagsLine}</div><button type="button" class="keo-copy-btn" style="background:#059669;" data-copy="${encodeURIComponent(tagsLine)}">📋 Copy 5 Hashtag</button></div>`;
      body.innerHTML = html;
      body.querySelectorAll('[data-copy]').forEach(btn => {
        btn.onclick = async () => { const txt = decodeURIComponent(btn.dataset.copy); try { await navigator.clipboard.writeText(txt); btn.textContent = '✅ Đã Copy!'; setTimeout(() => { btn.textContent = '📋 Copy'; }, 1400); } catch { alert(txt); } };
      });
      return;
    }

    if (activeProjectorTab === 'scenes') {
      if (!state || !state.scenes?.length) { body.innerHTML = '<div style="color:#94a3b8;">Chưa có video nào được dựng. Hãy nạp nhạc &amp; video rồi bấm AI Dựng!</div>'; return; }
      const snap = api.capturePreviewDataUrl(224, 398), thumbs = api.getSceneThumbs();
      let html = `<div style="display:grid;grid-template-columns:86px 1fr;gap:8px;align-items:start;margin-bottom:7px;">`;
      html += snap ? `<img src="${snap}" style="width:86px;height:152px;object-fit:cover;border-radius:8px;border:2px solid #ff64a8;" />` : '';
      html += `<div><b style="color:#fde047;">🎬 ${state.scenes.length} cảnh (${state.totalDur.toFixed(1)}s)</b><div style="margin-top:3px;">• Theme: <b>${state.themeMode}</b><br>• Khung: <b>${state.ombreBorder}</b><br>• Hook: <span style="color:#ff9ec7;">${state.hookText}</span></div></div></div><div class="keo-scene-strip">`;
      state.scenes.forEach((sc, i) => {
        html += `<div class="keo-scene-mini" data-seek="${sc.start}"><img src="${thumbs[i] || ''}" /><b>#${sc.numStr}</b><div>${sc.dur.toFixed(1)}s${sc.origVol > 0 ? ' 🎧' : ''}${sc.stickersCount ? ' 🎀' : ''}</div></div>`;
      });
      body.innerHTML = html + `</div>`;
      body.querySelectorAll('[data-seek]').forEach(el => {
        el.onclick = () => { api.seekAndPreview(parseFloat(el.dataset.seek) || 0); renderProjector(); };
      });
      return;
    }

    if (activeProjectorTab === 'stickers') {
      const pngs = api ? api.getPngStickers() : [], jsonStks = api ? api.getJsonStickers() : [];
      let html = `<div style="margin-bottom:6px;"><b style="color:#f5ee9e;">🖼️ Sticker PNG Đã Nạp/Học (${pngs.length}):</b></div>`;
      if (!pngs.length) html += `<div style="color:#94a3b8;margin-bottom:8px;">Chưa có Sticker PNG nào.</div>`;
      else {
        html += `<div class="keo-stk-grid" style="margin-bottom:8px;">`;
        pngs.forEach((p, idx) => { html += `<div class="keo-stk-card"><img src="${p.dataUrl}" /><b style="color:#f5ee9e;">#${idx + 1}</b><div style="color:#cbd5e1;">${String(keoMem.pngStickerNotes[p.id] || p.learnedNote || p.name || '').slice(0, 32)}</div></div>`; });
        html += `</div>`;
      }
      html += `<div style="margin-bottom:4px;"><b style="color:#ff9ec7;">🎀 Sticker JSON (${jsonStks.length}):</b></div><div class="keo-stk-grid">`;
      jsonStks.forEach(js => { html += `<div class="keo-stk-card" style="background:${js.bg || '#F4A7BB'};color:${js.color || '#160D1E'};border:2px solid #FFFDF7;"><div style="font-size:20px;">${js.icon || '🌸'}</div><b>${js.text || js.label || js.id}</b></div>`; });
      body.innerHTML = html + `</div>`;
      return;
    }

    if (activeProjectorTab === 'taste') {
      const t = keoMem.bossTaste;
      const customPatches = (keoMem.appPatches || []).filter(p => p && !BUILTIN_PATCH_CATALOG[normalizePatchId(p.id)]);
      const builtinRows = Object.keys(BUILTIN_PATCH_CATALOG).map(pid => {
        const active = hasPatch(pid);
        return `
          <div class="keo-patch-row">
            <span style="flex:1;">${BUILTIN_PATCH_CATALOG[pid]}</span>
            <button type="button" class="keo-switch-btn ${active ? 'on' : 'off'}" data-builtin-toggle="${pid}">${active ? '✅ Đang bật' : '⏸️ Đang tắt'}</button>
          </div>`;
      }).join('');

      const customHtml = customPatches.length
        ? `<div style="margin-top:6px;border-top:1px solid #334155;padding-top:5px;">
            <b style="color:#7dd3fc;">🧩 Patch Nâng Cấp Kẹo &amp; Giao Diện (${customPatches.length}):</b>
            <ul style="margin:4px 0 0 16px;padding:0;">
              ${customPatches.map(p => {
                const err = patchRuntimeErrors[normalizePatchId(p.id)];
                const tag = p.action === 'run_js' ? '⚙️ JS' : (p.action === 'add_css' ? '🎨 CSS' : '🪄 UI');
                return `<li>${p.enabled !== false ? '✅' : '⏸️'} [${tag}] ${p.name} <span data-tg-custom="${p.id}" style="color:#38bdf8;cursor:pointer;font-weight:900;">[${p.enabled !== false ? 'Tắt' : 'Bật'}]</span> <span data-del-custom="${p.id}" style="color:#f87171;cursor:pointer;font-weight:900;">[✕]</span>${err ? `<div style="color:#fca5a5;font-size:10.5px;">⚠️ Lỗi patch: ${err}</div>` : ''}</li>`;
              }).join('')}
            </ul>
          </div>`
        : '';

      const extraToolHtml = customToolRegistry.size
        ? `<div style="margin-top:6px;border-top:1px solid #334155;padding-top:5px;"><b style="color:#f5ee9e;">🛠️ Quyền Kẹo mở rộng qua Patch (${customToolRegistry.size}):</b> <span style="color:#cbd5e1;">${Array.from(customToolRegistry.keys()).join(', ')}</span></div>`
        : '';

      body.innerHTML = `
      <div class="keo-title-box" style="border-color:#10b981;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <b style="color:#6ee7b7;">⚙️ Công Tắc Hệ Thống (Đồng Bộ Sheet KeoTroLy):</b>
          <button type="button" id="keoForceSyncBtn" class="keo-copy-btn" style="margin:0;background:#0f766e;">☁️ Tải Sheet</button>
        </div>
        ${builtinRows}
        ${customHtml}
        ${extraToolHtml}
      </div>
      <div class="keo-title-box"><b style="color:#ff9ec7;">💖 Gu Ông Chủ:</b><div>• Khách xem: ${t.audience || 'Nữ 10-20t'}</div><div>• Màu: ${t.themePreference}</div><div>• Hook: ${t.hookShockLevel}</div><div>• Giọng văn: ${t.captionVoice}</div></div>
      <div class="keo-title-box" style="border-color:#a855f7;"><b style="color:#e9d5ff;">📜 Luật đã học truyền cho AI Thợ (${keoMem.teachingRules.length}):</b><ul style="margin:4px 0 0 16px;padding:0;">${keoMem.teachingRules.map((r, i) => `<li>${r} <span data-del-rule="${i}" style="color:#f87171;cursor:pointer;font-weight:900;">[✕]</span></li>`).join('')}</ul></div>`;

      const fBtn = document.getElementById('keoForceSyncBtn');
      if (fBtn) fBtn.onclick = async () => { await syncKeoFromSheet(false); };

      body.querySelectorAll('[data-builtin-toggle]').forEach(btn => {
        btn.onclick = async () => {
          const pid = btn.dataset.builtinToggle;
          const nextState = !hasPatch(pid);
          upsertAppPatch({ id: pid, kind: 'builtin', name: BUILTIN_PATCH_CATALOG[pid], enabled: nextState });
          applySystemSyncToMainPage('công tắc popup');
          await saveKeoToSheet();
          notifyBoss(`🔔 Đã ${nextState ? 'BẬT' : 'TẮT'} ${pid}`, BUILTIN_PATCH_CATALOG[pid]);
        };
      });
      body.querySelectorAll('[data-tg-custom]').forEach(el => {
        el.onclick = async () => {
          const p = keoMem.appPatches.find(x => x && x.id === el.dataset.tgCustom);
          if (p) { p.enabled = p.enabled === false; applySystemSyncToMainPage('công tắc popup'); await saveKeoToSheet(); notifyBoss(`🔔 Đã ${p.enabled ? 'BẬT' : 'TẮT'} Patch`, p.name); }
        };
      });
      body.querySelectorAll('[data-del-custom]').forEach(el => {
        el.onclick = async () => {
          const id = el.dataset.delCustom;
          const idx = keoMem.appPatches.findIndex(x => x && x.id === id);
          if (idx >= 0) {
            resetPatchDomRuntime(normalizePatchId(id));
            keoMem.appPatches.splice(idx, 1);
            applySystemSyncToMainPage('xóa patch');
            await saveKeoToSheet();
            notifyBoss('🔔 Đã gỡ bỏ Patch', id);
          }
        };
      });
      body.querySelectorAll('[data-del-rule]').forEach(el => {
        el.onclick = async () => {
          keoMem.teachingRules.splice(parseInt(el.dataset.delRule, 10), 1);
          applySystemSyncToMainPage('sửa luật gu');
          await saveKeoToSheet();
        };
      });
    }
  }

  function toHashtagSlug(str) { let s = String(str || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch {} return s.replace(/đ/g, 'd').replace(/[^a-z0-9]/g, ''); }
  function normalizeViSimple(str) { let s = String(str || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch {} return s.replace(/đ/g, 'd'); }

  function buildOfflineTitlesAndHashtags(state) {
    const dish = (state?.dishTruth || state?.topic || 'video mới').trim(), normDish = normalizeViSimple(dish);
    const isSpace = /khong gian|quan|menu|view|goc|decor|tiem|checkin|duong di|dia chi/.test(normDish);
    const slug = toHashtagSlug(dish).slice(0, 18) || (isSpace ? 'quandep' : 'douongngon');
    const titles = isSpace
      ? [`Góc chill cực xinh tại ${dish} ✨ Bạn thích ngồi góc nào nhất? 👇`, `Ai mê vibe ${dish} giơ tay coi 💖`, `Review nhanh ${dish} 🌸 Chấm mấy điểm trên 10?`]
      : [`Khoan lướt qua! ${dish} nhìn đã mắt chưa nè? 👇✨`, `Ai ghiền ${dish} giống mình giơ tay 💖`, `Thử ngay ${dish} chuẩn gu 🌸 Chấm mấy điểm trên 10?`];
    const pack = { titles, hashtags: [`#${slug}`, isSpace ? '#quancafe' : '#reviewdoan', '#viral', '#xh', '#lenxuhuong'], createdAt: Date.now() };
    keoMem.lastTitlesPack = pack; saveLocalMemory(); return pack;
  }

  // ===== KHO TOOL CỐT LÕI + TỰ MỞ RỘNG QUA PATCH =====
  const CORE_TOOL_DECLARATIONS = [
    { name: 'get_app_state', description: 'Đọc tóm tắt trạng thái App, mẫu Hook hiện tại và danh sách miếng vá đang chạy.', parameters: { type: 'OBJECT', properties: {} } },
    { name: 'navigate_and_highlight', description: 'Mở và đưa Ông Chủ tới trực quan bất kỳ mục nào trên App.', parameters: { type: 'OBJECT', properties: { section: { type: 'STRING', description: 'settings | theme | music | music_bank | videos | learn | topics | preview | hook | titles | scene | export' }, sceneIdx: { type: 'INTEGER' } }, required: ['section'] } },
    { name: 'apply_app_patch', description: 'Cài, bật hoặc gỡ Miếng Vá UI/CSS/Builtin vào App và đồng bộ lên Sheet KeoTroLy.', parameters: { type: 'OBJECT', properties: { patchId: { type: 'STRING' }, enabled: { type: 'BOOLEAN' }, kind: { type: 'STRING' }, name: { type: 'STRING' }, selector: { type: 'STRING' }, action: { type: 'STRING' }, value: { type: 'STRING' }, css: { type: 'STRING' } }, required: ['patchId'] } },
    { name: 'toggle_app_patch', description: 'Bật hoặc tắt nhanh 1 miếng vá có sẵn và đồng bộ trang chủ + Sheet.', parameters: { type: 'OBJECT', properties: { patchId: { type: 'STRING' }, enabled: { type: 'BOOLEAN' } }, required: ['patchId', 'enabled'] } },
    { name: 'manage_hook', description: 'Đổi mẫu Hook (templateId: gu-chi-hien | dynamic-ai-dna | ...) và THÊM / SỬA / XÓA lớp Hook mới trực tiếp trên App rồi báo cáo Ting-Ting.', parameters: { type: 'OBJECT', properties: { action: { type: 'STRING', description: 'switch_template | add_layer | edit_layer | remove_layer' }, templateId: { type: 'STRING', description: 'ID mẫu Hook nếu muốn đổi mẫu, vd: gu-chi-hien hoặc dynamic-ai-dna' }, layerId: { type: 'STRING' }, role: { type: 'STRING', description: 'badge | headline | highlight | subline | subBox | address' }, matchText: { type: 'STRING' }, text: { type: 'STRING' }, color: { type: 'STRING' }, bg: { type: 'STRING' }, bgStyle: { type: 'STRING' }, stroke: { type: 'STRING' }, strokeW: { type: 'NUMBER' }, y: { type: 'NUMBER', description: '0.12 đến 0.75' }, x: { type: 'NUMBER', description: '0.15 đến 0.85' }, scale: { type: 'NUMBER' } }, required: ['action'] } },
    { name: 'update_hook_layers', description: 'Sửa nhanh chữ/cỡ/nền Hook AI có sẵn và mở trực quan phần Hook.', parameters: { type: 'OBJECT', properties: { badgeText: { type: 'STRING' }, headlineText: { type: 'STRING' }, highlightText: { type: 'STRING' }, sublineText: { type: 'STRING' }, highlightScale: { type: 'NUMBER' }, highlightBgStyle: { type: 'STRING' } } } },
    { name: 'capture_fresh_view', description: 'Chụp ảnh màn hình Preview hiện tại để nhìn video.', parameters: { type: 'OBJECT', properties: { sceneIdx: { type: 'INTEGER' } } } },
    { name: 'project_on_screen', description: 'Mở tab Máy Chiếu bên trong popup Kẹo (scenes | titles_hashtags | stickers | taste).', parameters: { type: 'OBJECT', properties: { mode: { type: 'STRING' } }, required: ['mode'] } },
    { name: 'set_theme_and_border', description: 'Đổi Theme hoặc Khung Viền và đưa tới màn hình Preview cho Ông Chủ xem.', parameters: { type: 'OBJECT', properties: { themeMode: { type: 'STRING' }, ombreBorder: { type: 'STRING' }, fxStyleMode: { type: 'STRING' } } } },
    { name: 'edit_scene', description: 'Sửa 1 cảnh (1-based), tự nhảy Preview & mở card cảnh đó cho Ông Chủ xem.', parameters: { type: 'OBJECT', properties: { sceneIdx: { type: 'INTEGER' }, subTitle: { type: 'STRING' }, transIn: { type: 'STRING' }, sfx: { type: 'STRING' }, sfxDelay: { type: 'NUMBER' }, asmrOn: { type: 'BOOLEAN' }, addStickerKind: { type: 'STRING' }, addStickerText: { type: 'STRING' }, pngStickerIdx: { type: 'INTEGER' }, clearStickers: { type: 'BOOLEAN' }, posterText: { type: 'STRING' } }, required: ['sceneIdx'] } },
    { name: 'reorder_scenes', description: 'Đổi chỗ, dời cảnh đầu ra sau hoặc xóa cảnh (mode: move | swap | delete; fromIdx, toIdx 1-based; toIdx=-1 là cuối).', parameters: { type: 'OBJECT', properties: { mode: { type: 'STRING' }, fromIdx: { type: 'INTEGER' }, toIdx: { type: 'INTEGER' } }, required: ['mode', 'fromIdx'] } },
    { name: 'teach_keo_skill', description: 'Học 1 quy tắc / kỹ năng mới để dạy lại AI Thợ và lưu đồng bộ lên Sheet KeoTroLy.', parameters: { type: 'OBJECT', properties: { instructionText: { type: 'STRING' } }, required: ['instructionText'] } },
    { name: 'set_titles_and_hashtags', description: 'Lưu và chiếu 3 Tiêu đề theo Hook + 5 Hashtag đăng TikTok.', parameters: { type: 'OBJECT', properties: { titles: { type: 'ARRAY', items: { type: 'STRING' } }, hashtags: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['titles', 'hashtags'] } },
    { name: 'save_boss_taste_and_rule', description: 'Ghi nhớ Gu & Luật mới dạy cho AI Thợ, lưu lên Sheet KeoTroLy.', parameters: { type: 'OBJECT', properties: { hookShockLevel: { type: 'STRING' }, themePreference: { type: 'STRING' }, colorStyle: { type: 'STRING' }, captionVoice: { type: 'STRING' }, newTeachingRule: { type: 'STRING' } } } },
    { name: 'run_app_action', description: 'Chạy nút App (scan_topics | run_pro_director | design_new_hook | regrade_colors | play_preview | stop_preview | seek_scene).', parameters: { type: 'OBJECT', properties: { action: { type: 'STRING' }, sceneIdx: { type: 'INTEGER' } }, required: ['action'] } },
    { name: 'end_live_session', description: 'Tắt mic & kết thúc phiên Gemini Live khi Ông Chủ nói tạm biệt / bye.', parameters: { type: 'OBJECT', properties: {} } }
  ];

  function getAllToolDeclarations() {
    const extra = Array.from(customToolRegistry.values()).map(x => x.declaration);
    return [...CORE_TOOL_DECLARATIONS, ...extra];
  }

  async function executeKeoTool(name, args = {}) {
    patchStudioApiCapabilities();
    const api = getApi();
    if (!api) return { ok: false, error: 'STUDIO_API chưa sẵn sàng.' };

    // Kiểm tra Tool mở rộng từ Patch JS trước
    if (customToolRegistry.has(name)) {
      try {
        const entry = customToolRegistry.get(name);
        const res = await entry.handler(args, { api, keo: window.KEO_ASSISTANT, mem: keoMem, notify: notifyBoss });
        if (res && res.ok !== false) notifyBoss(`🔔 Kẹo đã xong (${name})!`, res.summary || 'Đã thực thi quyền mở rộng từ Patch.');
        return res;
      } catch (e) {
        return { ok: false, error: e.message || String(e) };
      }
    }

    if (name === 'end_live_session') {
      livePendingGoodbye = true; clearTimeout(liveGoodbyeTimer);
      liveGoodbyeTimer = setTimeout(() => { if (liveActive) stopGeminiLive(false, '👋 Kẹo đã tạm biệt và tự tắt Mic!'); }, 2500);
      return { ok: true, closing: true };
    }
    if (name === 'get_app_state') {
      const sel = document.getElementById('templateSelect');
      return {
        ok: true,
        state: api.getStateSummary(),
        currentTemplateId: sel ? sel.value : '',
        availableTemplates: sel ? Array.from(sel.options).map(o => ({ id: o.value, name: o.textContent })) : [],
        appPatches: keoMem.appPatches,
        customTools: Array.from(customToolRegistry.keys()),
        bossTaste: keoMem.bossTaste
      };
    }
    if (name === 'navigate_and_highlight') return await navigateToSection(args.section, { sceneIdx: args.sceneIdx, minimize: true });
    if (name === 'apply_app_patch' || name === 'toggle_app_patch') {
      const patchRes = upsertAppPatch({ ...args, id: args.patchId }, { fromManualImport: false });
      if (!patchRes.ok) return patchRes;
      applySystemSyncToMainPage('lệnh Kẹo');
      await saveKeoToSheet();
      switchProjectorTab('taste');
      if (patchRes.id === 'hide_facebook_ui') await navigateToSection('music', { minimize: true });
      else if (patchRes.id === 'default_model_flash_lite') await navigateToSection('settings', { minimize: true });
      notifyBoss(`🔔 Kẹo đã ${args.enabled === false ? 'tắt' : 'bật'} miếng vá!`, patchRes.name);
      return { ok: true, appliedPatch: patchRes.id, enabled: args.enabled !== false, totalPatches: keoMem.appPatches.length };
    }
    if (name === 'manage_hook') return await manageHookByKeo(args);
    if (name === 'update_hook_layers') {
      const res = api.updateHookLayers(args);
      await navigateToSection('hook', { minimize: true });
      if (res && res.ok !== false) notifyBoss('🔔 Kẹo đã sửa xong Hook!', 'Đã cập nhật chữ/cỡ Hook lên màn hình Preview.');
      return res;
    }
    if (name === 'capture_fresh_view') {
      if (args.sceneIdx) { const s = api.getStateSummary().scenes.find(x => x.idx === parseInt(args.sceneIdx, 10)); if (s) await api.seekAndPreview(s.start + 0.25); }
      switchProjectorTab('scenes');
      const snap = api.capturePreviewDataUrl(224, 398);
      if (liveActive && liveWs && liveWs.readyState === WebSocket.OPEN && snap) liveWs.send(JSON.stringify({ realtimeInput: { mediaChunks: [{ mimeType: 'image/jpeg', data: snap.split(',')[1] }] } }));
      return { ok: true, captured: !!snap };
    }
    if (name === 'project_on_screen') { switchProjectorTab(args.mode || 'scenes'); return { ok: true, projected: activeProjectorTab }; }
    if (name === 'set_theme_and_border') {
      api.setThemeAndBorder(args);
      await navigateToSection('preview', { minimize: true });
      notifyBoss('🔔 Kẹo đã đổi Theme & Khung!', `${args.themeMode || ''} ${args.ombreBorder || ''}`.trim());
      return { ok: true, applied: args };
    }
    if (name === 'edit_scene') {
      const res = await api.editScene(args);
      await navigateToSection('scene', { sceneIdx: args.sceneIdx, minimize: true });
      if (res && res.ok !== false) notifyBoss(`🔔 Kẹo đã sửa xong Cảnh #${args.sceneIdx}!`, 'Đã lưu & mở cảnh trực quan.');
      return res;
    }
    if (name === 'reorder_scenes') {
      const res = await api.reorderScenes(args);
      if (res && res.ok) notifyBoss('🔔 Kẹo đã sắp xếp lại cảnh!', res.newOrder || '');
      return res;
    }
    if (name === 'teach_keo_skill') return await teachKeoNewSkill(args.instructionText);
    if (name === 'set_titles_and_hashtags') {
      const tags = (Array.isArray(args.hashtags) ? args.hashtags : []).slice(0, 5).map(t => t.startsWith('#') ? t : `#${toHashtagSlug(t)}`);
      while (tags.length < 5) tags.push(['#viral', '#xh', '#lenxuhuong', '#review', '#xuhuong'].find(f => !tags.includes(f)) || `#tiktok${tags.length}`);
      keoMem.lastTitlesPack = { titles: (Array.isArray(args.titles) ? args.titles : []).slice(0, 3), hashtags: tags.slice(0, 5), createdAt: Date.now() };
      saveKeoToSheet(); switchProjectorTab('titles_hashtags');
      api.renderExternalTitlesPack && api.renderExternalTitlesPack(keoMem.lastTitlesPack);
      notifyBoss('🔔 Kẹo đã viết xong Tiêu đề & 5 Hashtag!', keoMem.lastTitlesPack.titles[0] || '');
      return { ok: true, savedPack: keoMem.lastTitlesPack };
    }
    if (name === 'save_boss_taste_and_rule') {
      if (args.hookShockLevel) keoMem.bossTaste.hookShockLevel = args.hookShockLevel;
      if (args.themePreference) keoMem.bossTaste.themePreference = args.themePreference;
      if (args.colorStyle) keoMem.bossTaste.colorStyle = args.colorStyle;
      if (args.captionVoice) keoMem.bossTaste.captionVoice = args.captionVoice;
      if (args.newTeachingRule) { const rule = String(args.newTeachingRule).trim(); if (rule && !keoMem.teachingRules.includes(rule)) keoMem.teachingRules.push(rule); }
      applySystemSyncToMainPage('cập nhật gu');
      await saveKeoToSheet(); switchProjectorTab('taste');
      notifyBoss('🔔 Kẹo đã cập nhật Gu dạy AI Thợ!', args.newTeachingRule || 'Đã lưu lên Sheet KeoTroLy.');
      return { ok: true, bossTaste: keoMem.bossTaste, teachingRules: keoMem.teachingRules };
    }
    if (name === 'run_app_action') {
      const act = args.action, st = api.getStateSummary();
      if (act === 'scan_topics' && !st.videoCount) return { ok: false, error: 'Chưa nạp Video thô ở Bước 1!' };
      if (act === 'run_pro_director' && (!st.hasAudio || !st.videoCount)) return { ok: false, error: 'Cần nạp đủ Nhạc và Video thô ở Bước 1 trước!' };
      if ((act === 'design_new_hook' || act === 'regrade_colors') && !st.scenes?.length) return { ok: false, error: 'Chưa có bản dựng nào để chỉnh!' };
      if (['scan_topics', 'run_pro_director', 'design_new_hook', 'regrade_colors'].includes(act)) setTimeout(() => { window.KEO_ASSISTANT.close(); }, 350);
      if (act === 'play_preview') minimizePopupForVisual('▶️ Đang phát xem thử...');
      return await api.runAction(act, args);
    }
    return { ok: false, error: `Tool không tồn tại: ${name}` };
  }

  function buildKeoSystemInstruction(compact = false) {
    const api = getApi(), state = api ? api.getStateSummary() : {};
    const sel = document.getElementById('templateSelect');
    const shortState = {
      dishTruth: state.dishTruth,
      currentTemplateId: sel ? sel.value : '',
      themeMode: state.themeMode,
      ombreBorder: state.ombreBorder,
      hookText: state.hookText,
      hasAudio: state.hasAudio,
      videoCount: state.videoCount,
      sceneCount: state.scenes?.length || 0,
      totalDur: state.totalDur,
      activePatches: (keoMem.appPatches || []).filter(p => p && p.enabled !== false).map(p => p.id),
      extraTools: Array.from(customToolRegistry.keys())
    };
    return `Bạn tên KẸO — Quản lý trực tiếp App catamthanh cho Ông Chủ (nữ 10–20 tuổi là tệp khách xem chính).
⚠️ LUÔN nói & viết 100% TIẾNG VIỆT CÓ DẤU (xưng "em", gọi "Ông Chủ"), báo cáo rõ ràng mỗi khi làm xong!
NGUYÊN TẮC VÀNG:
1. Kêu đổi mẫu Hook ("đổi sang gu chị Hiền", "thêm 1 lớp mới...", "xóa lớp...", "sửa dòng địa chỉ...") -> GỌI NGAY "manage_hook" (hoặc "update_hook_layers"). Làm xong hệ thống tự Ting-Ting báo Ông Chủ!
2. Kêu đưa tới mục nào ("mở cài đặt", "mở cảnh 3", "mở xuất mp4"...) -> GỌI NGAY "navigate_and_highlight".
3. Kêu bật/tắt Wake Lock, bỏ FB, mặc định 3.5 Lite, cài Patch UI/CSS -> GỌI NGAY "apply_app_patch" hoặc "toggle_app_patch". (Nếu Ông Chủ muốn nạp Patch JS/quyền mới, nhắc bấm "🧩 Nạp Patch").
4. Kêu sửa cảnh / đảo cảnh -> gọi tool thực thi ngay.
5. Kêu dạy luật cho AI Thợ -> gọi "teach_keo_skill" hoặc "save_boss_taste_and_rule".
6. Nói "tạm biệt / bye / tắt mic" -> chào ngắn rồi gọi "end_live_session".
GU: ${JSON.stringify(keoMem.bossTaste)}
LUẬT DẠY AI THỢ: ${JSON.stringify(keoMem.teachingRules)}
APP: ${JSON.stringify(compact ? shortState : state)}`;
  }

  async function sendChatMessageToKeo(userText) {
    const api = getApi(); if (!api) return;
    if (!api.getGeminiKeys().length) { appendChatMsg('sys', '⚠️ Chưa có Gemini API Key!'); return; }
    appendChatMsg('user', userText);
    const sendBtn = document.getElementById('keoSendBtn'); if (sendBtn) sendBtn.disabled = true;
    const backupHistory = chatHistory.slice();

    try {
      const parts = [{ text: `${userText}\n(Trả lời hoàn toàn bằng Tiếng Việt có dấu)` }];
      if (document.getElementById('keoSendVisionChk')?.checked) {
        const snap = api.capturePreviewDataUrl(224, 398);
        if (snap) parts.push({ inline_data: { mime_type: 'image/jpeg', data: snap.split(',')[1] } });
      }
      chatHistory = trimChatHistorySafely([...chatHistory, { role: 'user', parts }], 8);

      let finalReply = '', usedModelLabel = '';
      for (let round = 0; round < 3; round++) {
        const { data, modelUsed } = await callKeoRestSmart({
          systemInstruction: { parts: [{ text: buildKeoSystemInstruction(true) }] },
          contents: chatHistory,
          tools: [{ functionDeclarations: getAllToolDeclarations() }],
          generationConfig: { temperature: 0.4 }
        }, KEO_CHAT_MODELS);
        usedModelLabel = modelUsed;

        const candParts = data.candidates?.[0]?.content?.parts || [];
        if (candParts.length) chatHistory.push({ role: 'model', parts: candParts });
        const fnCalls = candParts.filter(p => p.functionCall);
        const textParts = candParts.filter(p => p.text && !p.thought && !isEnglishThinkingBlock(p.text)).map(p => p.text).join('\n').trim();
        if (textParts) finalReply += (finalReply ? '\n' : '') + textParts;
        if (!fnCalls.length) break;

        const fnResponses = [];
        for (const fc of fnCalls) {
          const call = fc.functionCall;
          appendChatMsg('sys', `⚡ Kẹo thực thi: ${call.name}`);
          const result = await executeKeoTool(call.name, call.args || {});
          fnResponses.push({ functionResponse: { name: call.name, response: { result } } });
        }
        chatHistory.push({ role: 'user', parts: fnResponses });
      }
      chatHistory = trimChatHistorySafely(chatHistory, 8);
      if (finalReply) appendChatMsg('keo', finalReply);
      setKeoStatus(`✨ Xong (${usedModelLabel})!`);
    } catch (err) {
      chatHistory = trimChatHistorySafely(backupHistory, 8);
      appendChatMsg('sys', '❌ Lỗi Kẹo: ' + err.message);
      setKeoStatus('⚠️ Đã khôi phục lịch sử chat sạch.');
    } finally { if (sendBtn) sendBtn.disabled = false; }
  }

  function arrayBufferToB64(buf) { const bytes = new Uint8Array(buf); let bin = ''; const chunk = 0x8000; for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)); return btoa(bin); }
  function b64ToInt16(b64) { const bin = atob(b64), len = bin.length, bytes = new Uint8Array(len); for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i); return new Int16Array(bytes.buffer); }
  function downsampleFloatToInt16(floatArr, inRate, outRate = 16000) {
    if (inRate === outRate) { const out = new Int16Array(floatArr.length); for (let i = 0; i < floatArr.length; i++) { const s = Math.max(-1, Math.min(1, floatArr[i])); out[i] = s < 0 ? s * 0x8000 : s * 0x7FFF; } return out; }
    const ratio = inRate / outRate, newLen = Math.round(floatArr.length / ratio), res = new Int16Array(newLen); let offsetResult = 0, offsetBuffer = 0;
    while (offsetResult < res.length) { const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio); let accum = 0, count = 0; for (let i = offsetBuffer; i < nextOffsetBuffer && i < floatArr.length; i++) { accum += floatArr[i]; count++; } const s = Math.max(-1, Math.min(1, count ? accum / count : 0)); res[offsetResult] = s < 0 ? s * 0x8000 : s * 0x7FFF; offsetResult++; offsetBuffer = nextOffsetBuffer; }
    return res;
  }
  function playLivePcm24k(b64Audio) {
    try {
      if (!livePlayCtx) livePlayCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (livePlayCtx.state === 'suspended') livePlayCtx.resume().catch(() => {});
      const pcm = b64ToInt16(b64Audio); if (!pcm.length) return;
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
    const btn = document.getElementById('keoLiveBtn'); btn.textContent = '⏳ Đang kết nối Live...'; btn.disabled = true;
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
        liveWs.send(JSON.stringify({
          setup: {
            model: `models/${modelName}`,
            generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } } },
            systemInstruction: { parts: [{ text: buildKeoSystemInstruction(true) }] },
            tools: [{ functionDeclarations: getAllToolDeclarations() }],
            inputAudioTranscription: {}, outputAudioTranscription: {}
          }
        }));
      };

      liveWs.onmessage = async (ev) => {
        let msg = null; try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : await ev.data.text()); } catch { return; }
        if (msg.setupComplete) {
          setupDone = true; liveActive = true; touchLiveActivity(); btn.disabled = false; btn.className = 'keo-live-btn on';
          updateFabWakeBadge();
          setKeoStatus('🎙️ Kẹo Live đang bật — im lặng 25s hoặc nói "bye" sẽ tự tắt!');
          appendChatMsg('sys', `🎙️ Đã bật Live (${modelName}). Im lặng 25s hoặc nói "tạm biệt/bye" sẽ tự tắt!`);
          startMicAndIdleWatch();
          if (document.getElementById('keoSendVisionChk')?.checked) {
            const snap = api.capturePreviewDataUrl(224, 398);
            if (snap) liveWs.send(JSON.stringify({ realtimeInput: { mediaChunks: [{ mimeType: 'image/jpeg', data: snap.split(',')[1] }] } }));
          }
          return;
        }
        if (msg.toolCall?.functionCalls?.length) {
          touchLiveActivity();
          const responses = [];
          for (const fc of msg.toolCall.functionCalls) {
            appendChatMsg('sys', `⚡ Kẹo thực thi: ${fc.name}`);
            const res = await executeKeoTool(fc.name, fc.args || {});
            responses.push({ id: fc.id, name: fc.name, response: { result: res } });
          }
          if (liveWs && liveWs.readyState === WebSocket.OPEN) liveWs.send(JSON.stringify({ toolResponse: { functionResponses: responses } }));
        }
        const sc = msg.serverContent;
        if (sc) {
          if (sc.interrupted) { liveNextPlayTime = 0; flushLiveTranscripts(); }
          if (sc.inputTranscription?.text) { touchLiveActivity(); liveInTranscript += sc.inputTranscription.text; setKeoStatus(`🗣️ Bạn: ${liveInTranscript.trim()}`); if (isGoodbyePhrase(liveInTranscript)) livePendingGoodbye = true; }
          if (sc.outputTranscription?.text) { touchLiveActivity(); if (liveInTranscript.trim() && !liveInCommitted) { appendChatMsg('user', `🎙️ ${liveInTranscript.trim()}`); liveInCommitted = true; } liveOutTranscript += sc.outputTranscription.text; setKeoStatus(`🍬 Kẹo: ${liveOutTranscript.trim()}`); }
          if (sc.modelTurn?.parts) {
            touchLiveActivity();
            for (const p of sc.modelTurn.parts) {
              if (p.inlineData?.data && String(p.inlineData.mimeType || '').startsWith('audio/')) playLivePcm24k(p.inlineData.data);
              if (p.text && !p.thought && !isEnglishThinkingBlock(p.text) && !liveOutTranscript) liveOutTranscript += p.text;
            }
          }
          if (sc.turnComplete) { flushLiveTranscripts(); if (livePendingGoodbye) setTimeout(() => { if (liveActive) stopGeminiLive(false, '👋 Kẹo đã tạm biệt & tự tắt Mic!'); }, 900); }
        }
      };

      liveWs.onerror = () => setKeoStatus('❌ Lỗi WebSocket Live — hãy dùng khung Chat chữ!');
      liveWs.onclose = (ev) => {
        flushLiveTranscripts();
        const wasSetup = setupDone; stopGeminiLive(true);
        if (!wasSetup) { liveKeyIdx++; if (liveKeyIdx >= keys.length) { liveKeyIdx = 0; liveModelIdx++; } appendChatMsg('sys', `⚠️ Kết nối Live đóng (${ev.code}). Hãy thử lại hoặc dùng Chat Flash-Lite!`); }
        else appendChatMsg('sys', `🔇 Đã tắt Mic Gemini Live.`);
      };
    } catch (err) { stopGeminiLive(true); appendChatMsg('sys', '❌ Không mở được Mic: ' + err.message); }
    finally { btn.disabled = false; }
  }

  function startMicAndIdleWatch() {
    if (!liveAudioCtx || !liveMicStream || !liveWs) return;
    const source = liveAudioCtx.createMediaStreamSource(liveMicStream);
    liveProcessor = liveAudioCtx.createScriptProcessor(4096, 1, 1);
    liveProcessor.onaudioprocess = (e) => {
      if (!liveActive || !liveWs || liveWs.readyState !== WebSocket.OPEN) return;
      const inBuf = e.inputBuffer.getChannelData(0);
      let sumSq = 0; for (let i = 0; i < inBuf.length; i += 8) sumSq += inBuf[i] * inBuf[i];
      if (Math.sqrt(sumSq / (inBuf.length / 8)) > 0.018) touchLiveActivity();
      const pcm16 = downsampleFloatToInt16(inBuf, liveAudioCtx.sampleRate, 16000);
      liveWs.send(JSON.stringify({ realtimeInput: { mediaChunks: [{ mimeType: 'audio/pcm;rate=16000', data: arrayBufferToB64(pcm16.buffer) }] } }));
    };
    source.connect(liveProcessor); liveProcessor.connect(liveAudioCtx.destination);
    clearInterval(liveIdleTimer);
    liveIdleTimer = setInterval(() => {
      if (!liveActive) return;
      const idleMs = Date.now() - liveLastActivityAt, remainSec = Math.max(0, Math.ceil((LIVE_IDLE_TIMEOUT_MS - idleMs) / 1000));
      const btn = document.getElementById('keoLiveBtn');
      if (btn) btn.textContent = `⏹️ Tắt Live (Im lặng tự tắt: ${remainSec}s)`;
      if (idleMs >= LIVE_IDLE_TIMEOUT_MS) stopGeminiLive(false, '⏳ Im lặng 25 giây — Kẹo tự tắt Mic để tiết kiệm Token!');
    }, 500);
  }

  function stopGeminiLive(silent = false, customMsg = '') {
    liveActive = false; livePendingGoodbye = false;
    clearInterval(liveIdleTimer); liveIdleTimer = null;
    clearTimeout(liveGoodbyeTimer); liveGoodbyeTimer = null;
    try { if (liveProcessor) liveProcessor.disconnect(); } catch {} liveProcessor = null;
    try { if (liveMicStream) liveMicStream.getTracks().forEach(t => t.stop()); } catch {} liveMicStream = null;
    try { if (liveAudioCtx) liveAudioCtx.close(); } catch {} liveAudioCtx = null;
    try { if (liveWs && liveWs.readyState <= 1) liveWs.close(); } catch {} liveWs = null;
    liveNextPlayTime = 0;
    const btn = document.getElementById('keoLiveBtn');
    if (btn) { btn.disabled = false; btn.className = 'keo-live-btn'; btn.textContent = '🎙️ Bật Kẹo Live (25s tự tắt)'; }
    updateFabWakeBadge();
    if (!silent) setKeoStatus(customMsg || '🔇 Đã tắt Mic Gemini Live (tiết kiệm quota).');
    if (customMsg) appendChatMsg('sys', customMsg);
  }

  window.KEO_ASSISTANT = {
    open(tabMode = null) {
      injectKeoDom();
      isPopupOpen = true;
      applySystemSyncToMainPage();
      if (tabMode) switchProjectorTab(tabMode); else renderProjector();
      document.getElementById('keoPopupOverlay').classList.add('open');
    },
    close() {
      isPopupOpen = false;
      stopGeminiLive(true);
      const ov = document.getElementById('keoPopupOverlay'); if (ov) ov.classList.remove('open');
      updateFabWakeBadge();
    },
    minimize: minimizePopupForVisual,
    notify: notifyBoss,
    registerTool(declaration, handler) {
      if (!declaration || !declaration.name || typeof handler !== 'function') return false;
      customToolRegistry.set(declaration.name, { declaration, handler });
      renderMainPageSyncBanner();
      if (isPopupOpen && activeProjectorTab === 'taste') renderProjector();
      return true;
    },
    unregisterTool(name) {
      const ok = customToolRegistry.delete(name);
      renderMainPageSyncBanner();
      if (isPopupOpen && activeProjectorTab === 'taste') renderProjector();
      return ok;
    },
    teachSkill: teachKeoNewSkill,
    applyPatches: applyAllAppPatches,
    syncMainPage: applySystemSyncToMainPage,
    buildPromptRules() {
      const t = keoMem.bossTaste;
      return `\n🍬 CHỈ THỊ TỪ KẸO (KHÁCH XEM LÀ NỮ 10–20 TUỔI):\n- Đối tượng: ${t.audience || 'Nữ 10-20 tuổi'}\n- Màu ưu tiên: ${t.themePreference}\n- Luật Ông Chủ dạy:\n  + ${keoMem.teachingRules.join('\n  + ')}`;
    },
    savePngStickerNotes(notesMap) {
      if (!notesMap || typeof notesMap !== 'object') return;
      keoMem.pngStickerNotes = { ...keoMem.pngStickerNotes, ...notesMap };
      saveKeoToSheet(); if (isPopupOpen) renderProjector();
    },
    getPngStickerNote(id) { return keoMem.pngStickerNotes[id] || ''; },
    async generateTitlesAndHashtags(useAi = false) {
      const api = getApi(), state = api ? api.getStateSummary() : {};
      const offlinePack = buildOfflineTitlesAndHashtags(state);
      if (!useAi || !api || !api.getGeminiKeys().length) {
        api?.renderExternalTitlesPack && api.renderExternalTitlesPack(offlinePack);
        return offlinePack;
      }
      try {
        const prompt = `Bạn là KẸO — chuyên gia TikTok cho tệp khách nữ 10–20 tuổi.
Dựa vào câu Hook hiện tại: "${state.hookText || ''}" và chủ đề thật: "${state.dishTruth || state.topic || ''}".
Tạo 100% TIẾNG VIỆT tự nhiên:
- 3 Tiêu đề ăn theo Hook V2 (ít nhất 1 câu hỏi mở kéo bình luận).
- ĐÚNG 5 Hashtag: 2-3 hashtag ngách + #viral #xh #lenxuhuong.
Trả JSON: { "titles": ["...", "...", "..."], "hashtags": ["#...", "#...", "#viral", "#xh", "#lenxuhuong"] }`;
        const { data } = await callKeoRestSmart({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.55, responseMimeType: 'application/json' } }, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const parsed = JSON.parse(raw.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim());
        if (Array.isArray(parsed.titles) && parsed.titles.length) {
          const tags = (parsed.hashtags || []).slice(0, 5).map(t => t.startsWith('#') ? t : `#${toHashtagSlug(t)}`);
          while (tags.length < 5) tags.push(['#viral', '#xh', '#lenxuhuong'][tags.length % 3]);
          keoMem.lastTitlesPack = { titles: parsed.titles.slice(0, 3), hashtags: tags.slice(0, 5), createdAt: Date.now() };
          saveKeoToSheet(); api.renderExternalTitlesPack && api.renderExternalTitlesPack(keoMem.lastTitlesPack);
          if (isPopupOpen) renderProjector();
          return keoMem.lastTitlesPack;
        }
      } catch {}
      api?.renderExternalTitlesPack && api.renderExternalTitlesPack(offlinePack);
      return offlinePack;
    },
    async presentReview() {
      const api = getApi(), state = api ? api.getStateSummary() : {};
      const offlinePack = buildOfflineTitlesAndHashtags(state);
      api?.renderExternalTitlesPack && api.renderExternalTitlesPack(offlinePack);
    },
    syncSheet: syncKeoFromSheet
  };

  window.addEventListener('DOMContentLoaded', () => {
    injectKeoDom();
    wrapRestoreDraftHook();
    applySystemSyncToMainPage('bộ nhớ cục bộ');

    setTimeout(() => {
      wrapRestoreDraftHook();
      applySystemSyncToMainPage('nhịp 1');
      syncKeoFromSheet(true);
    }, 900);

    setTimeout(() => {
      wrapRestoreDraftHook();
      applySystemSyncToMainPage();
    }, 2200);

    setTimeout(() => {
      applySystemSyncToMainPage();
    }, 3800);
  });
})();

Bước 2: Patch Gu của chị Hiền v2 (Cho Kẹo tự thêm/sửa/xóa lớp mới & gắn cầu nối với Kẹo)

Sau khi up keo-assistant.js mới ở Bước 1, bạn dán cục JSON này vào 🧩 Nạp Patch
của Kẹo (dùng luôn ID hook_gu_chi_hien_v1 để tự nâng cấp đè lên bản cũ):

{
  "id": "hook_gu_chi_hien_v1",
  "name": "💖 Gu của chị Hiền v2 (Kẹo tự thêm/sửa/xóa lớp mới)",
  "action": "run_js",
  "code": "const ADDR_KEY='catamthanh_chihien_address',EXT_KEY='catamthanh_chihien_extras',TPL_ID='gu-chi-hien';const loadExtras=()=>{try{const a=JSON.parse(localStorage.getItem(EXT_KEY)||'[]');return Array.isArray(a)?a:[];}catch{return[];}};const saveExtras=(arr)=>{try{localStorage.setItem(EXT_KEY,JSON.stringify(arr));}catch{}};const baseFields=()=>[{key:'headline',label:'🔥 Dòng chính (Trắng viền đỏ)',default:'1 vốn 4 lời'},{key:'subBox',label:'🤍 Hộp nền trắng chữ đen',default:'Kinh doanh trà sữa'},{key:'address',label:'📍 Địa chỉ quán:',default:localStorage.getItem(ADDR_KEY)||''}];const buildFields=()=>{const ex=loadExtras().map((e,i)=>({key:e.key,label:'➕ Lớp mới #'+(i+1),default:e.text||''}));return[...baseFields(),...ex];};const tplObj={id:TPL_ID,name:'💖 Gu của chị Hiền (Viền đỏ + Hộp trắng + Địa chỉ)',hookDuration:2.8,fields:buildFields(),render:function(ctx,t,W,H,data,hookTotal){const dur=Math.max(0.4,hookTotal||2.8);if(t>dur)return;const sc=W/720,exitA=t>dur-0.16?Math.max(0,(dur-t)/0.16):1;function fitFont(text,basePx,maxW,weight,fam){let px=Math.round(basePx*sc);ctx.font=weight+' '+px+'px '+fam;const tw=ctx.measureText(text).width;if(tw>maxW)px=Math.max(Math.round(18*sc),Math.floor(px*(maxW/tw)));ctx.font=weight+' '+px+'px '+fam;return px;}function rRect(c,x,y,w,h,r){const rad=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+rad,y);c.lineTo(x+w-rad,y);c.quadraticCurveTo(x+w,y,x+w,y+rad);c.lineTo(x+w,y+h-rad);c.quadraticCurveTo(x+w,y+h,x+w-rad,y+h);c.lineTo(x+rad,y+h);c.quadraticCurveTo(x,y+h,x,y+h-rad);c.lineTo(x,y+rad);c.quadraticCurveTo(x,y,x+rad,y);c.closePath();}const headTxt=String(data.headline||'').trim();if(headTxt){const p1=Math.min(1,t/0.18),pop1=p1<1?(0.72+0.36*Math.sin(p1*Math.PI*0.65)):1.0;ctx.save();ctx.globalAlpha=Math.min(1,t/0.08)*exitA;ctx.translate(W/2,H*0.375);ctx.scale(pop1,pop1);fitFont(headTxt,78,W*0.86,'900','\"Be Vietnam Pro\", \"Baloo 2\", sans-serif');ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='rgba(0,0,0,0.55)';ctx.shadowBlur=12*sc;ctx.shadowOffsetY=5*sc;ctx.lineWidth=18*sc;ctx.lineJoin='round';ctx.strokeStyle='#DC2626';ctx.strokeText(headTxt,0,0);ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle='#FFFFFF';ctx.fillText(headTxt,0,0);ctx.restore();}const subTxt=String(data.subBox||'').trim();if(subTxt){const lt2=Math.max(0,t-0.08),p2=Math.min(1,lt2/0.20),pop2=p2<1?(0.82+0.22*Math.sin(p2*Math.PI*0.65)):1.0;ctx.save();ctx.globalAlpha=Math.min(1,lt2/0.08)*exitA;ctx.translate(W/2,H*0.648);ctx.scale(pop2,pop2);const px2=fitFont(subTxt,35,W*0.78,'700','\"Be Vietnam Pro\", sans-serif'),tw2=ctx.measureText(subTxt).width,bw2=Math.min(W*0.88,tw2+68*sc),bh2=px2*1.35+34*sc;ctx.shadowColor='rgba(0,0,0,0.38)';ctx.shadowBlur=14*sc;ctx.shadowOffsetY=5*sc;rRect(ctx,-bw2/2,-bh2/2,bw2,bh2,18*sc);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle='#111827';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(subTxt,0,1.5*sc,bw2-28*sc);ctx.restore();}const rawAddr=String(data.address||'').trim();if(rawAddr){const addrTxt=rawAddr.toLowerCase().includes('địa chỉ')?rawAddr:('📍 Địa chỉ quán: '+rawAddr);const lt3=Math.max(0,t-0.14);ctx.save();ctx.globalAlpha=Math.min(1,lt3/0.10)*exitA;ctx.translate(W/2,H*0.722);const px3=fitFont(addrTxt,24,W*0.80,'800','\"Be Vietnam Pro\", sans-serif'),tw3=ctx.measureText(addrTxt).width,bw3=Math.min(W*0.88,tw3+40*sc),bh3=px3*1.35+20*sc;rRect(ctx,-bw3/2,-bh3/2,bw3,bh3,999);ctx.fillStyle='rgba(22,13,30,0.82)';ctx.fill();ctx.lineWidth=2*sc;ctx.strokeStyle='rgba(255,253,247,0.85)';ctx.stroke();ctx.fillStyle='#FFFDF7';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(addrTxt,0,1*sc,bw3-22*sc);ctx.restore();}loadExtras().forEach((ex,idx)=>{const et=String(data[ex.key]!==undefined?data[ex.key]:(ex.text||'')).trim();if(!et)return;const yPos=Math.max(0.12,Math.min(0.76,Number(ex.y??(0.55+idx*0.065))));const xPos=Math.max(0.16,Math.min(0.84,Number(ex.x??0.5)));const scEx=Math.max(0.5,Math.min(1.6,Number(ex.scale??0.9)));ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,t-0.12)/0.10)*exitA;ctx.translate(xPos*W,yPos*H);const pxE=fitFont(et,Math.round(30*scEx),W*0.80,'800','\"Be Vietnam Pro\", sans-serif');if(ex.bg&&ex.bg!=='none'){const bwE=Math.min(W*0.88,ctx.measureText(et).width+42*sc),bhE=pxE*1.35+20*sc;rRect(ctx,-bwE/2,-bhE/2,bwE,bhE,16*sc);ctx.fillStyle=ex.bg;ctx.fill();}if(ex.stroke&&ex.stroke!=='none'&&(!ex.bg||ex.bg==='none')){ctx.lineWidth=10*sc;ctx.lineJoin='round';ctx.strokeStyle=ex.stroke;ctx.strokeText(et,0,0);}ctx.fillStyle=ex.color||'#FFFDF7';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(et,0,1*sc,W*0.84);ctx.restore();});}};const syncTplUI=(preserveMap={})=>{tplObj.fields=buildFields();tplObj.fields.forEach(f=>{if(preserveMap[f.key]!==undefined)f.default=preserveMap[f.key];});const list=window.HOOK_TEMPLATES||(window.HOOK_TEMPLATES=[]);const idx=list.findIndex(x=>x&&x.id===TPL_ID);if(idx>=0)list[idx]=tplObj;else list.push(tplObj);const sel=document.getElementById('templateSelect');if(sel){const cur=sel.value;sel.innerHTML=list.map(t=>'<option value=\"'+t.id+'\">'+t.name+'</option>').join('');if(cur&&list.some(t=>t.id===cur))sel.value=cur;if(typeof window.renderTemplateFields==='function')window.renderTemplateFields();}};window.CHI_HIEN_HOOK_BRIDGE={handle:async(args)=>{const snap={};document.querySelectorAll('#dynamicFields .tpl-field').forEach(i=>{snap[i.dataset.key]=i.value;});const act=String(args.action||'edit_layer').toLowerCase(),extras=loadExtras();let summary='';if(act==='switch_template'){summary='Đã chuyển sang mẫu Gu của chị Hiền';}else if(act==='add_layer'){const txt=String(args.text||'').trim();if(!txt)return{ok:false,error:'Thiếu chữ lớp mới'};const k='extra_'+(Date.now().toString(36));const item={key:k,text:txt,color:args.color||'#111827',bg:args.bg||'#F5EE9E',stroke:args.stroke||'none',y:args.y??0.55,x:args.x??0.5,scale:args.scale??0.92};extras.push(item);saveExtras(extras);snap[k]=txt;summary='Đã thêm lớp mới: \"'+txt+'\"';}else if(act==='remove_layer'){const q=String(args.matchText||args.layerId||'').toLowerCase().trim();let rIdx=q?extras.findIndex(e=>e.key===args.layerId||e.text.toLowerCase().includes(q)):extras.length-1;if(rIdx<0)return{ok:false,error:'Không thấy lớp phụ cần xóa'};const removed=extras.splice(rIdx,1)[0];saveExtras(extras);summary='Đã xóa lớp: \"'+removed.text+'\"';}else{const role=args.role||args.layerId||'';if(role==='headline'||role==='subBox'||role==='address'){if(args.text!==undefined){snap[role]=String(args.text);if(role==='address')localStorage.setItem(ADDR_KEY,snap[role]);summary='Đã sửa '+role+': \"'+snap[role]+'\"';}}else{const q=String(args.matchText||role).toLowerCase();const ex=extras.find(e=>e.key===role||(q&&e.text.toLowerCase().includes(q)))||extras[0];if(!ex)return{ok:false,error:'Không thấy lớp để sửa'};if(args.text!==undefined){ex.text=String(args.text);snap[ex.key]=ex.text;}if(args.color)ex.color=args.color;if(args.bg!==undefined)ex.bg=args.bg;if(args.y!==undefined)ex.y=args.y;if(args.scale!==undefined)ex.scale=args.scale;saveExtras(extras);summary='Đã cập nhật lớp: \"'+ex.text+'\"';}}syncTplUI(snap);if(ctx.api&&ctx.api.seekAndPreview){const p=typeof plan!=='undefined'?plan:null;const hs=p&&p.length?(p.find(x=>x.isHook)||p[0]):null;await ctx.api.seekAndPreview(hs?hs.start+0.35:0.35);}if(typeof window.scheduleAutoSave==='function')window.scheduleAutoSave();return{ok:true,summary,extrasCount:extras.length};}};syncTplUI();const dynBox=document.getElementById('dynamicFields');if(dynBox&&!dynBox.dataset.chiHienBound){dynBox.dataset.chiHienBound='1';dynBox.addEventListener('input',ev=>{if(ev.target&&ev.target.dataset){if(ev.target.dataset.key==='address'){localStorage.setItem(ADDR_KEY,ev.target.value);const qi=document.getElementById('chiHienAddrQuickInput');if(qi&&qi!==ev.target)qi.value=ev.target.value;}if(String(ev.target.dataset.key||'').startsWith('extra_')){const ex=loadExtras();const hit=ex.find(x=>x.key===ev.target.dataset.key);if(hit){hit.text=ev.target.value;saveExtras(ex);}}}});}const hookBar=document.getElementById('visualHookBar');if(hookBar&&!document.getElementById('chiHienQuickBox')){const box=document.createElement('div');box.id='chiHienQuickBox';box.style.cssText='display:grid;grid-template-columns:1fr auto;gap:6px;align-items:center;background:rgba(220,38,38,0.12);border:1px solid #fb7185;border-radius:10px;padding:8px;margin-bottom:8px;';const inp=document.createElement('input');inp.id='chiHienAddrQuickInput';inp.type='text';inp.placeholder='📍 Địa chỉ quán quen (tự lưu cho mọi video)...';inp.value=localStorage.getItem(ADDR_KEY)||'';inp.style.cssText='margin:0;padding:8px 10px;font-size:14px;';inp.addEventListener('input',()=>{localStorage.setItem(ADDR_KEY,inp.value);const fAddr=document.querySelector('#dynamicFields .tpl-field[data-key=\"address\"]');if(fAddr){fAddr.value=inp.value;fAddr.dispatchEvent(new Event('input'));}});const btn=document.createElement('button');btn.type='button';btn.textContent='💖 Áp dụng Gu chị Hiền';btn.style.cssText='width:auto;margin:0;padding:8px 12px;font-size:12px;border-radius:10px;background:linear-gradient(135deg,#dc2626,#ff5ca8);color:#fff;font-weight:900;';btn.onclick=async()=>{const s=document.getElementById('templateSelect');if(s){s.value=TPL_ID;s.dispatchEvent(new Event('change'));}const fAddr=document.querySelector('#dynamicFields .tpl-field[data-key=\"address\"]');if(fAddr){fAddr.value=inp.value;fAddr.dispatchEvent(new Event('input'));}try{const p=typeof plan!=='undefined'?plan:null;const pngs=ctx.api&&ctx.api.getPngStickers?ctx.api.getPngStickers():[];if(p&&p.length&&pngs.length){const hs=p.find(x=>x.isHook)||p[0];if(hs&&!(hs.stickers||[]).some(st=>st.pngStickerIdx)){hs.stickers=hs.stickers||[];hs.stickers.unshift({kind:'png-custom',pngStickerIdx:1,anim:'tape-dangle',x:0.5,y:0.21,scale:1.35,delaySec:0});if(typeof window.renderBeatsUI==='function')window.renderBeatsUI();}}}catch{}if(ctx.api&&ctx.api.seekAndPreview){const p=typeof plan!=='undefined'?plan:null;const hs=p&&p.length?(p.find(x=>x.isHook)||p[0]):null;await ctx.api.seekAndPreview(hs?hs.start+0.35:0.35);}if(typeof window.scheduleAutoSave==='function')window.scheduleAutoSave();if(ctx.notify)ctx.notify('🔔 Đã bật Gu của chị Hiền!','Sẵn sàng chỉnh chữ & xuất MP4.');};box.append(inp,btn);hookBar.insertBefore(box,hookBar.firstChild);}return function(){delete window.CHI_HIEN_HOOK_BRIDGE;const b=document.getElementById('chiHienQuickBox');if(b)b.remove();if(Array.isArray(window.HOOK_TEMPLATES)){const i=window.HOOK_TEMPLATES.findIndex(x=>x&&x.id===TPL_ID);if(i>=0)window.HOOK_TEMPLATES.splice(i,1);const s=document.getElementById('templateSelect');if(s){const p=s.value;s.innerHTML=window.HOOK_TEMPLATES.map(t=>'<option value=\"'+t.id+'\">'+t.name+'</option>').join('');if(p!==TPL_ID&&window.HOOK_TEMPLATES.some(t=>t.id===p))s.value=p;if(typeof window.renderTemplateFields==='function')window.renderTemplateFields();}}};"
}


