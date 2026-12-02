/* keo-assistant.js — Trợ Lý "Kẹo" Theo Lệnh (Fix chatHistory Rollback • Auto-close chống đơ • reorder_scenes • 25s/Bye Auto-Off • Flash-Lite 500 RPD) */
(function () {
  'use strict';

  const KEO_STORAGE_KEY = 'catamthanh_keo_memory_v1';
  const KEO_CHAT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
  const KEO_LIVE_MODELS = ['gemini-3.1-flash-live-preview', 'gemini-2.5-flash-native-audio-preview-12-2025'];
  const LIVE_IDLE_TIMEOUT_MS = 25000;

  const DEFAULT_MEMORY = {
    version: 1,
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

  function loadLocalMemory() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEO_STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          ...DEFAULT_MEMORY,
          ...raw,
          bossTaste: { ...DEFAULT_MEMORY.bossTaste, ...(raw.bossTaste || {}) },
          teachingRules: Array.isArray(raw.teachingRules) && raw.teachingRules.length ? raw.teachingRules : [...DEFAULT_MEMORY.teachingRules],
          pngStickerNotes: raw.pngStickerNotes && typeof raw.pngStickerNotes === 'object' ? raw.pngStickerNotes : {}
        };
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_MEMORY));
  }

  function saveLocalMemory() {
    keoMem.updatedAt = new Date().toISOString();
    try { localStorage.setItem(KEO_STORAGE_KEY, JSON.stringify(keoMem)); } catch {}
  }

  function getApi() { return window.STUDIO_API || null; }

  function isEnglishThinkingBlock(txt) {
    const s = String(txt || '').trim();
    if (!s) return true;
    const hasVi = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(s);
    return !hasVi && (/^\*\*[^*]+\*\*/.test(s) || /\b(I've|I'm|I am|My goal|The user|Let me|Confirming|Acknowledging)\b/.test(s));
  }

  function isGoodbyePhrase(txt) {
    let s = String(txt || '').toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch {}
    s = s.replace(/đ/g, 'd');
    return /\b(tam biet|bye|bye bye|pai pai|ngat di|tat mic|tat live|ngung di|thoi nghi|het roi)\b/.test(s);
  }

  // ===== BẢO VỆ LỊCH SỬ CHAT: KHÔNG BAO GIỜ CẮT NGANG CẶP functionCall <-> functionResponse =====
  function isPureUserTurn(turn) {
    return !!(turn && turn.role === 'user' && Array.isArray(turn.parts) && turn.parts.some(p => !p.functionResponse));
  }

  function trimChatHistorySafely(arr, maxItems = 8) {
    if (!Array.isArray(arr) || !arr.length) return [];
    let startIdx = 0;
    if (arr.length > maxItems) {
      const targetStart = arr.length - maxItems;
      let found = -1;
      for (let i = targetStart; i < arr.length; i++) {
        if (isPureUserTurn(arr[i])) { found = i; break; }
      }
      if (found < 0) {
        for (let i = targetStart - 1; i >= 0; i--) {
          if (isPureUserTurn(arr[i])) { found = i; break; }
        }
      }
      startIdx = found >= 0 ? found : arr.length;
    }
    const sliced = arr.slice(startIdx);
    // Đảm bảo phần tử đầu luôn là pure user turn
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
        keoMem = {
          ...keoMem,
          ...json.data,
          bossTaste: { ...keoMem.bossTaste, ...(json.data.bossTaste || {}) },
          teachingRules: Array.isArray(json.data.teachingRules) && json.data.teachingRules.length ? json.data.teachingRules : keoMem.teachingRules,
          pngStickerNotes: { ...keoMem.pngStickerNotes, ...(json.data.pngStickerNotes || {}) }
        };
        saveLocalMemory();
        if (isPopupOpen) renderProjector();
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
      if (json && json.ok) { setKeoStatus('☁️ Đã lưu lên tab "KeoTroLy"!'); return true; }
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
      .keo-projector{background:#070b14;border-bottom:1px solid #334155;padding:9px 10px;max-height:245px;overflow-y:auto}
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
      .keo-copy-btn{width:auto;margin:4px 0 0;padding:4px 9px;font-size:11px;border-radius:99px;background:#0284c7;color:#fff}
      .keo-quick-row{display:flex;gap:5px;overflow-x:auto;padding:7px 10px 4px;background:#0b1120}
      .keo-qchip{width:auto;margin:0;padding:5px 10px;font-size:11px;border-radius:99px;background:#1e293b;border:1px solid #475569;color:#f5ee9e;white-space:nowrap;flex-shrink:0}
      .keo-chat{flex:1;min-height:125px;max-height:220px;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:7px;background:#0b1120}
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
    fab.innerHTML = `🍬 Kẹo (Chờ lệnh)`;
    fab.onclick = () => window.KEO_ASSISTANT.open();
    document.body.appendChild(fab);

    const overlay = document.createElement('div');
    overlay.id = 'keoPopupOverlay';
    overlay.innerHTML = `
      <div class="keo-modal" role="dialog" aria-modal="true">
        <div class="keo-head">
          <div>
            <div class="keo-head-title">🍬 Kẹo — Trợ Lý Theo Lệnh</div>
            <div class="keo-head-sub">Kêu gì làm nấy • Im lặng 25s tự tắt • Nói "bye" tự tắt</div>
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
            <button type="button" class="keo-ptab" data-ptab="taste">🧠 Gu &amp; Luật dạy AI</button>
          </div>
          <div class="keo-proj-body" id="keoProjectorBody"></div>
        </div>

        <div class="keo-quick-row">
          <button type="button" class="keo-qchip" data-q="Hãy nhìn màn hình video đang làm rồi góp ý và sửa giúp tôi">👁️ Soi &amp; sửa bài</button>
          <button type="button" class="keo-qchip" data-q="Viết cho tôi 3 tiêu đề theo Hook V2 và 5 hashtag đăng TikTok">✍️ Viết Tiêu đề + 5 Hashtag</button>
          <button type="button" class="keo-qchip" data-q="Chiếu lên các sticker đã học được rồi">🎀 Chiếu Sticker</button>
          <button type="button" class="keo-qchip" data-q="Xem gu của tôi hiện tại">🧠 Xem Gu</button>
        </div>

        <div class="keo-chat" id="keoChatLog"></div>

        <div class="keo-foot">
          <div class="keo-live-bar">
            <button type="button" class="keo-live-btn" id="keoLiveBtn">🎙️ Bật Kẹo Live (25s tự tắt)</button>
            <label style="display:inline-flex;align-items:center;gap:5px;margin:0;font-size:11px;color:#cbd5e1;cursor:pointer;">
              <input type="checkbox" id="keoSendVisionChk" style="width:15px;height:15px;margin:0;accent-color:#ff64a8;" />
              <span>📸 Gửi kèm ảnh (khi cần soi hình)</span>
            </label>
          </div>
          <div class="keo-input-row">
            <input type="text" id="keoTextInput" placeholder="Kêu gì làm nấy (VD: viết tiêu đề Hook V2, sửa cảnh 3...)..." />
            <button type="button" id="keoSendBtn" class="purple">Gửi</button>
          </div>
          <div id="keoStatusLine">Kẹo đang nghỉ tiết kiệm Token — Kêu gì làm nấy ✨</div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById('keoCloseBtn').onclick = () => window.KEO_ASSISTANT.close();
    document.getElementById('keoClearChatBtn').onclick = () => {
      chatHistory = [];
      const log = document.getElementById('keoChatLog');
      if (log) log.innerHTML = '';
      appendChatMsg('keo', '✨ Em đã làm mới cuộc trò chuyện rồi ạ! Ông Chủ cần em làm gì tiếp nào?');
      setKeoStatus('🧹 Đã làm mới lịch sử chat Kẹo.');
    };
    document.getElementById('keoPeekAppBtn').onclick = () => {
      isPopupOpen = false;
      document.getElementById('keoPopupOverlay').classList.remove('open');
      setKeoStatus('👁️ Đang thu gọn để Ông Chủ xem trực tiếp ngoài App...');
    };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) window.KEO_ASSISTANT.close(); });

    overlay.querySelectorAll('.keo-ptab').forEach(btn => { btn.onclick = () => switchProjectorTab(btn.dataset.ptab); });
    overlay.querySelectorAll('.keo-qchip').forEach(btn => { btn.onclick = () => sendChatMessageToKeo(btn.dataset.q); });
    document.getElementById('keoSendBtn').onclick = () => {
      const inp = document.getElementById('keoTextInput'), txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      sendChatMessageToKeo(txt);
    };
    document.getElementById('keoTextInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); document.getElementById('keoSendBtn').click(); }
    });
    document.getElementById('keoLiveBtn').onclick = () => {
      if (liveActive) stopGeminiLive();
      else startGeminiLive();
    };

    appendChatMsg('keo', 'Dạ em là **Kẹo**! Em sẽ **im lặng tiết kiệm Token** cho tới khi Ông Chủ gọi. Kêu gì em làm nấy, chỉnh mục nào em chiếu trực quan lên cho Ông Chủ xem ngay ạ!');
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
      if (!pack) {
        body.innerHTML = `<div style="color:#94a3b8;">Chưa tạo Tiêu đề AI. Khi nào cần, hãy bấm chip <b>"✍️ Viết Tiêu đề + 5 Hashtag"</b> hoặc nói với Kẹo!</div>`;
        return;
      }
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
      if (!state || !state.scenes?.length) {
        body.innerHTML = '<div style="color:#94a3b8;">Chưa có video nào được dựng. Hãy nạp nhạc &amp; video rồi bấm AI Dựng!</div>';
        return;
      }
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
      body.innerHTML = `<div class="keo-title-box"><b style="color:#ff9ec7;">💖 Gu Ông Chủ:</b><div>• Khách mục tiêu: ${t.audience || 'Nữ 10-20t'}</div><div>• Màu: ${t.themePreference}</div><div>• Hook: ${t.hookShockLevel}</div><div>• Giọng văn: ${t.captionVoice}</div></div>
      <div class="keo-title-box" style="border-color:#a855f7;"><b style="color:#e9d5ff;">📜 Luật truyền cho AI khác (${keoMem.teachingRules.length}):</b><ul style="margin:4px 0 0 16px;padding:0;">${keoMem.teachingRules.map((r, i) => `<li>${r} <span data-del-rule="${i}" style="color:#f87171;cursor:pointer;font-weight:900;">[✕]</span></li>`).join('')}</ul></div>`;
      body.querySelectorAll('[data-del-rule]').forEach(el => { el.onclick = () => { keoMem.teachingRules.splice(parseInt(el.dataset.delRule, 10), 1); saveKeoToSheet(); renderProjector(); }; });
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

  // ===== KHO TOOL ĐIỀU KHIỂN TRỰC QUAN + ĐẢO CẢNH + TỰ ĐÓNG POPUP KHI DỰNG VIDEO =====
  const KEO_TOOL_DECLARATIONS = [
    { name: 'get_app_state', description: 'Đọc tóm tắt trạng thái App hiện tại.', parameters: { type: 'OBJECT', properties: {} } },
    { name: 'capture_fresh_view', description: 'Chụp ảnh màn hình Preview hiện tại để nhìn video (chỉ gọi khi Ông Chủ yêu cầu soi/xem hình).', parameters: { type: 'OBJECT', properties: { sceneIdx: { type: 'INTEGER' } } } },
    { name: 'project_on_screen', description: 'Mở tab Máy Chiếu trực quan (scenes | titles_hashtags | stickers | taste).', parameters: { type: 'OBJECT', properties: { mode: { type: 'STRING' } }, required: ['mode'] } },
    { name: 'set_theme_and_border', description: 'Đổi Theme hoặc Khung Viền (camcorder-rec, camera-viewfinder, candy-bp, none) và chiếu kết quả.', parameters: { type: 'OBJECT', properties: { themeMode: { type: 'STRING' }, ombreBorder: { type: 'STRING' }, fxStyleMode: { type: 'STRING' } } } },
    { name: 'update_hook_layers', description: 'Sửa chữ/cỡ/nền lớp Hook đầu clip và chiếu kết quả lên màn hình.', parameters: { type: 'OBJECT', properties: { badgeText: { type: 'STRING' }, headlineText: { type: 'STRING' }, highlightText: { type: 'STRING' }, sublineText: { type: 'STRING' }, highlightScale: { type: 'NUMBER' }, highlightBgStyle: { type: 'STRING' } } } },
    { name: 'edit_scene', description: 'Sửa 1 cảnh (1-based), tự nhảy tới cảnh đó & mở trực quan cho Ông Chủ xem.', parameters: { type: 'OBJECT', properties: { sceneIdx: { type: 'INTEGER' }, subTitle: { type: 'STRING' }, transIn: { type: 'STRING' }, sfx: { type: 'STRING' }, sfxDelay: { type: 'NUMBER' }, asmrOn: { type: 'BOOLEAN' }, addStickerKind: { type: 'STRING' }, addStickerText: { type: 'STRING' }, pngStickerIdx: { type: 'INTEGER' }, clearStickers: { type: 'BOOLEAN' }, posterText: { type: 'STRING' } }, required: ['sceneIdx'] } },
    { name: 'reorder_scenes', description: 'Đổi chỗ, dời cảnh đầu ra sau hoặc xóa cảnh (mode: move | swap | delete; fromIdx, toIdx là số thứ tự cảnh 1-based).', parameters: { type: 'OBJECT', properties: { mode: { type: 'STRING', description: 'move | swap | delete' }, fromIdx: { type: 'INTEGER' }, toIdx: { type: 'INTEGER' } }, required: ['mode', 'fromIdx'] } },
    { name: 'set_titles_and_hashtags', description: 'Lưu và chiếu 3 Tiêu đề theo Hook V2 + 5 Hashtag đăng TikTok.', parameters: { type: 'OBJECT', properties: { titles: { type: 'ARRAY', items: { type: 'STRING' } }, hashtags: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['titles', 'hashtags'] } },
    { name: 'save_boss_taste_and_rule', description: 'Ghi nhớ Gu & Luật mới dạy cho các AI khác, lưu lên Sheet KeoTroLy.', parameters: { type: 'OBJECT', properties: { hookShockLevel: { type: 'STRING' }, themePreference: { type: 'STRING' }, colorStyle: { type: 'STRING' }, captionVoice: { type: 'STRING' }, newTeachingRule: { type: 'STRING' } } } },
    { name: 'run_app_action', description: 'Chạy nút App (scan_topics | run_pro_director | design_new_hook | regrade_colors | play_preview | stop_preview | seek_scene). Lưu ý: scan_topics / run_pro_director sẽ tự đóng popup Kẹo để App dựng mượt.', parameters: { type: 'OBJECT', properties: { action: { type: 'STRING' }, sceneIdx: { type: 'INTEGER' } }, required: ['action'] } },
    { name: 'end_live_session', description: 'Tắt mic & kết thúc phiên Gemini Live khi Ông Chủ nói tạm biệt / bye / xong rồi.', parameters: { type: 'OBJECT', properties: {} } }
  ];

  async function executeKeoTool(name, args = {}) {
    const api = getApi();
    if (!api) return { ok: false, error: 'STUDIO_API chưa sẵn sàng.' };

    if (name === 'end_live_session') {
      livePendingGoodbye = true; clearTimeout(liveGoodbyeTimer);
      liveGoodbyeTimer = setTimeout(() => { if (liveActive) stopGeminiLive(false, '👋 Kẹo đã tạm biệt và tự tắt Mic!'); }, 2500);
      return { ok: true, closing: true };
    }
    if (name === 'get_app_state') return { ok: true, state: api.getStateSummary(), memory: keoMem };
    if (name === 'capture_fresh_view') {
      if (args.sceneIdx) { const s = api.getStateSummary().scenes.find(x => x.idx === parseInt(args.sceneIdx, 10)); if (s) await api.seekAndPreview(s.start + 0.25); }
      switchProjectorTab('scenes');
      const snap = api.capturePreviewDataUrl(224, 398);
      if (liveActive && liveWs && liveWs.readyState === WebSocket.OPEN && snap) {
        liveWs.send(JSON.stringify({ realtimeInput: { mediaChunks: [{ mimeType: 'image/jpeg', data: snap.split(',')[1] }] } }));
      }
      return { ok: true, captured: !!snap };
    }
    if (name === 'project_on_screen') { switchProjectorTab(args.mode || 'scenes'); return { ok: true, projected: activeProjectorTab }; }
    if (name === 'set_theme_and_border') { api.setThemeAndBorder(args); switchProjectorTab('scenes'); return { ok: true, applied: args }; }
    if (name === 'update_hook_layers') {
      const res = api.updateHookLayers(args);
      api.focusVisualTarget && api.focusVisualTarget({ sceneIdx: 1, focusHookBar: true });
      switchProjectorTab('scenes');
      return res;
    }
    if (name === 'edit_scene') {
      const res = await api.editScene(args);
      api.focusVisualTarget && api.focusVisualTarget({ sceneIdx: args.sceneIdx });
      switchProjectorTab('scenes');
      return res;
    }
    if (name === 'reorder_scenes') {
      if (typeof api.reorderScenes !== 'function') {
        return { ok: false, error: 'Bản catamthanh.html hiện tại chưa có hàm api.reorderScenes (cần cập nhật catamthanh.html ở phiên AI Studio tiếp theo hoặc chỉnh trực tiếp ở Bước 2).' };
      }
      const res = await api.reorderScenes(args);
      switchProjectorTab('scenes');
      return res;
    }
    if (name === 'set_titles_and_hashtags') {
      const tags = (Array.isArray(args.hashtags) ? args.hashtags : []).slice(0, 5).map(t => t.startsWith('#') ? t : `#${toHashtagSlug(t)}`);
      while (tags.length < 5) tags.push(['#viral', '#xh', '#lenxuhuong', '#review', '#xuhuong'].find(f => !tags.includes(f)) || `#tiktok${tags.length}`);
      keoMem.lastTitlesPack = { titles: (Array.isArray(args.titles) ? args.titles : []).slice(0, 3), hashtags: tags.slice(0, 5), createdAt: Date.now() };
      saveKeoToSheet(); switchProjectorTab('titles_hashtags');
      api.renderExternalTitlesPack && api.renderExternalTitlesPack(keoMem.lastTitlesPack);
      return { ok: true, savedPack: keoMem.lastTitlesPack };
    }
    if (name === 'save_boss_taste_and_rule') {
      if (args.hookShockLevel) keoMem.bossTaste.hookShockLevel = args.hookShockLevel;
      if (args.themePreference) keoMem.bossTaste.themePreference = args.themePreference;
      if (args.colorStyle) keoMem.bossTaste.colorStyle = args.colorStyle;
      if (args.captionVoice) keoMem.bossTaste.captionVoice = args.captionVoice;
      if (args.newTeachingRule) { const rule = String(args.newTeachingRule).trim(); if (rule && !keoMem.teachingRules.includes(rule)) keoMem.teachingRules.push(rule); }
      await saveKeoToSheet(); switchProjectorTab('taste');
      return { ok: true, bossTaste: keoMem.bossTaste, teachingRules: keoMem.teachingRules };
    }
    if (name === 'run_app_action') {
      const act = args.action, st = api.getStateSummary();
      if (act === 'scan_topics' && !st.videoCount) return { ok: false, error: 'Chưa nạp Video thô ở Bước 1!' };
      if (act === 'run_pro_director' && (!st.hasAudio || !st.videoCount)) return { ok: false, error: 'Cần nạp đủ Nhạc và Video thô ở Bước 1 trước khi dựng lại!' };
      if ((act === 'design_new_hook' || act === 'regrade_colors') && !st.scenes?.length) return { ok: false, error: 'Chưa có bản dựng nào để chỉnh!' };

      // Tự đóng popup Kẹo ngay khi chạy tiến trình AI nặng để tránh kẹt/đơ màn hình trên iPhone Safari!
      if (['scan_topics', 'run_pro_director', 'design_new_hook', 'regrade_colors'].includes(act)) {
        setTimeout(() => { window.KEO_ASSISTANT.close(); }, 350);
      }
      return await api.runAction(act, args);
    }
    return { ok: false, error: `Tool không tồn tại: ${name}` };
  }

  function buildKeoSystemInstruction(compact = false) {
    const api = getApi(), state = api ? api.getStateSummary() : {};
    const shortState = { dishTruth: state.dishTruth, themeMode: state.themeMode, ombreBorder: state.ombreBorder, hookText: state.hookText, hasAudio: state.hasAudio, videoCount: state.videoCount, sceneCount: state.scenes?.length || 0, totalDur: state.totalDur };
    return `Bạn tên KẸO — trợ lý theo lệnh của Ông Chủ (khách xem video là nữ 10–20 tuổi thích dễ thương).
⚠️ LUÔN giao tiếp 100% TIẾNG VIỆT CÓ DẤU (xưng "em", gọi "Ông Chủ").
NGUYÊN TẮC:
1. Kêu gì làm nấy. Sửa mục nào gọi tool để hiển thị trực quan lên Máy Chiếu & App.
2. Nếu Ông Chủ kêu "xem/soi hình" -> gọi "capture_fresh_view".
3. Nếu Ông Chủ kêu "đổi chỗ / dời cảnh" -> gọi "reorder_scenes" (nếu App trả lỗi chưa hỗ trợ thì báo thật cho Ông Chủ biết).
4. Nếu Ông Chủ kêu "làm lại video / dựng lại" -> gọi "run_app_action({ action: 'run_pro_director' })" (popup Kẹo sẽ tự thu để App dựng mượt).
5. Nếu Ông Chủ nói "tạm biệt / bye / tắt mic" -> chào ngắn rồi gọi "end_live_session".
GU: ${JSON.stringify(keoMem.bossTaste)}
LUẬT: ${JSON.stringify(keoMem.teachingRules)}
APP: ${JSON.stringify(compact ? shortState : state)}`;
  }

  // ===== CHAT CHỮ AN TOÀN (AUTO ROLLBACK + SAFE SLICE) =====
  async function sendChatMessageToKeo(userText) {
    const api = getApi(); if (!api) return;
    if (!api.getGeminiKeys().length) { appendChatMsg('sys', '⚠️ Chưa có Gemini API Key!'); return; }
    appendChatMsg('user', userText);
    const sendBtn = document.getElementById('keoSendBtn'); if (sendBtn) sendBtn.disabled = true;

    // Lưu snapshot an toàn để rollback nếu có bất kỳ lỗi nào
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
          tools: [{ functionDeclarations: KEO_TOOL_DECLARATIONS }],
          generationConfig: { temperature: 0.45 }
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
      // Rollback lại lịch sử sạch trước lượt bị lỗi để không bao giờ kẹt lỗi dây chuyền!
      chatHistory = trimChatHistorySafely(backupHistory, 8);
      appendChatMsg('sys', '❌ Lỗi Kẹo: ' + err.message);
      setKeoStatus('⚠️ Đã tự khôi phục lịch sử chat sạch.');
    } finally { if (sendBtn) sendBtn.disabled = false; }
  }

  // ===== GEMINI AI LIVE: IM LẶNG 25S TỰ TẮT • BYE TỰ TẮT • KHÔNG SPAM ẢNH 4S =====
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
            tools: [{ functionDeclarations: KEO_TOOL_DECLARATIONS }],
            inputAudioTranscription: {}, outputAudioTranscription: {}
          }
        }));
      };

      liveWs.onmessage = async (ev) => {
        let msg = null; try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : await ev.data.text()); } catch { return; }
        if (msg.setupComplete) {
          setupDone = true; liveActive = true; touchLiveActivity(); btn.disabled = false; btn.className = 'keo-live-btn on';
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
          if (sc.inputTranscription?.text) {
            touchLiveActivity(); liveInTranscript += sc.inputTranscription.text;
            setKeoStatus(`🗣️ Bạn: ${liveInTranscript.trim()}`);
            if (isGoodbyePhrase(liveInTranscript)) livePendingGoodbye = true;
          }
          if (sc.outputTranscription?.text) {
            touchLiveActivity();
            if (liveInTranscript.trim() && !liveInCommitted) { appendChatMsg('user', `🎙️ ${liveInTranscript.trim()}`); liveInCommitted = true; }
            liveOutTranscript += sc.outputTranscription.text;
            setKeoStatus(`🍬 Kẹo: ${liveOutTranscript.trim()}`);
          }
          if (sc.modelTurn?.parts) {
            touchLiveActivity();
            for (const p of sc.modelTurn.parts) {
              if (p.inlineData?.data && String(p.inlineData.mimeType || '').startsWith('audio/')) playLivePcm24k(p.inlineData.data);
              if (p.text && !p.thought && !isEnglishThinkingBlock(p.text) && !liveOutTranscript) liveOutTranscript += p.text;
            }
          }
          if (sc.turnComplete) {
            flushLiveTranscripts();
            if (livePendingGoodbye) setTimeout(() => { if (liveActive) stopGeminiLive(false, '👋 Kẹo đã tạm biệt & tự tắt Mic!'); }, 900);
          }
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
    if (!silent) setKeoStatus(customMsg || '🔇 Đã tắt Mic Gemini Live (tiết kiệm quota).');
    if (customMsg) appendChatMsg('sys', customMsg);
  }

  window.KEO_ASSISTANT = {
    open(tabMode = null) {
      injectKeoDom(); isPopupOpen = true;
      if (tabMode) switchProjectorTab(tabMode); else renderProjector();
      document.getElementById('keoPopupOverlay').classList.add('open');
    },
    close() {
      isPopupOpen = false; stopGeminiLive(true);
      const ov = document.getElementById('keoPopupOverlay'); if (ov) ov.classList.remove('open');
    },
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
    setTimeout(() => syncKeoFromSheet(true), 1200);
  });
})();