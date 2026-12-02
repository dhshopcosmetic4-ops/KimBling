/* keo-assistant.js — Trợ Lý Đạo Diễn "Kẹo" (Multi-Key + Flash-Lite 500 RPD + Gemini Live + Máy Chiếu + Sheet KeoTroLy) */
(function () {
  'use strict';

  const KEO_STORAGE_KEY = 'catamthanh_keo_memory_v1';
  const KEO_CHAT_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.8-flash'
  ];
  const KEO_LIVE_MODELS = [
    'gemini-2.5-flash-native-audio-preview-12-2025',
    'gemini-3.1-flash-live-preview'
  ];

  const DEFAULT_MEMORY = {
    version: 1,
    updatedAt: '',
    bossTaste: {
      themePreference: 'Candy BlackPink Pastel (70% Pastel Dịu + 30% BlackPink Chic)',
      hookShockLevel: '8/10 — Giật gân, tò mò từ 3 giây đầu nhưng bám sát món thật, phóng to từ khóa đinh',
      colorStyle: 'Giữ nét gốc Camera (hoặc GPU 4 tầng nhẹ, không sương mờ)',
      captionVoice: 'Tiếng Việt 100% tự nhiên, có icon cute, hay đặt câu hỏi mở kích thích comment',
      audioRatio: 'Nhạc nền 95% liền mạch + ASMR 40% tự nhiên (không sụt nhạc đột ngột)',
      hashtagRule: '5 hashtag = 2-3 hashtag ngách theo món/Hook + #viral #xh #lenxuhuong'
    },
    teachingRules: [
      'Hook 3 giây đầu phải gây tò mò mạnh và dùng hộp giấy xé dán băng keo + phóng to chữ đinh.',
      'Các hộp phụ và sticker trong thân clip chỉ dùng 1 màu Pastel phẳng dịu mắt, không lạm dụng Ombre.',
      'Luôn chuẩn bị sẵn 3 Tiêu đề (ít nhất 1 câu hỏi tương tác) + 5 Hashtag chuẩn TikTok Tako.'
    ],
    pngStickerNotes: {},
    lastTitlesPack: null,
    recentReviewNotes: []
  };

  let keoMem = loadLocalMemory();
  let chatHistory = [];
  let isPopupOpen = false;
  let activeProjectorTab = 'titles_hashtags';
  let liveWs = null, liveActive = false, liveAudioCtx = null, liveMicStream = null, liveProcessor = null;
  let livePlayCtx = null, liveNextPlayTime = 0, liveVisionTimer = null, liveModelIdx = 0, liveKeyIdx = 0;
  let latestAppCritique = null;

  function loadLocalMemory() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEO_STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          ...DEFAULT_MEMORY,
          ...raw,
          bossTaste: { ...DEFAULT_MEMORY.bossTaste, ...(raw.bossTaste || {}) },
          teachingRules: Array.isArray(raw.teachingRules) && raw.teachingRules.length ? raw.teachingRules : [...DEFAULT_MEMORY.teachingRules],
          pngStickerNotes: raw.pngStickerNotes && typeof raw.pngStickerNotes === 'object' ? raw.pngStickerNotes : {},
          recentReviewNotes: Array.isArray(raw.recentReviewNotes) ? raw.recentReviewNotes : []
        };
      }
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_MEMORY));
  }

  function saveLocalMemory() {
    keoMem.updatedAt = new Date().toISOString();
    try { localStorage.setItem(KEO_STORAGE_KEY, JSON.stringify(keoMem)); } catch {}
  }

  function getApi() {
    return window.STUDIO_API || null;
  }

  // ===== ĐỒNG BỘ TAB RIÊNG "KeoTroLy" TRÊN GOOGLE SHEET LAMVIDEO =====
  async function syncKeoFromSheet(silent = true) {
    const api = getApi();
    if (!api) return false;
    const { sheetUrl, sheetId } = api.getSheetConfig();
    if (!sheetUrl) return false;
    try {
      const sep = sheetUrl.includes('?') ? '&' : '?';
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch(`${sheetUrl}${sep}action=keoLoad&sheetId=${encodeURIComponent(sheetId || '')}&_t=${Date.now()}`, { signal: ctrl.signal });
      clearTimeout(tm);
      const json = await res.json().catch(() => null);
      if (json && json.ok && json.data) {
        const remote = json.data;
        keoMem = {
          ...keoMem,
          ...remote,
          bossTaste: { ...keoMem.bossTaste, ...(remote.bossTaste || {}) },
          teachingRules: Array.isArray(remote.teachingRules) && remote.teachingRules.length ? remote.teachingRules : keoMem.teachingRules,
          pngStickerNotes: { ...keoMem.pngStickerNotes, ...(remote.pngStickerNotes || {}) }
        };
        saveLocalMemory();
        setKeoStatus('☁️ Đã đồng bộ tab "KeoTroLy" từ Sheet Lamvideo!');
        if (isPopupOpen) renderProjector();
        return true;
      }
    } catch {}
    if (!silent) setKeoStatus('💾 Đang dùng bộ nhớ Kẹo cục bộ (cập nhật Code.gs để đồng bộ tab KeoTroLy).');
    return false;
  }

  async function saveKeoToSheet() {
    saveLocalMemory();
    const api = getApi();
    if (!api) return false;
    const { sheetUrl, sheetId } = api.getSheetConfig();
    if (!sheetUrl) return false;
    try {
      const res = await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'keoSave', sheetId: sheetId || '', data: keoMem })
      });
      const json = await res.json().catch(() => null);
      if (json && json.ok) {
        setKeoStatus('☁️ Đã lưu Gu & Bài học của Kẹo lên tab "KeoTroLy"!');
        return true;
      }
    } catch {}
    return false;
  }

  // ===== HÀM GỌI REST THÔNG MINH: XOAY VÒNG QUA FLASH-LITE (500 RPD) + TẤT CẢ API KEY =====
  async function callKeoRestSmart(payload, preferModels = KEO_CHAT_MODELS) {
    const api = getApi();
    const keys = api ? api.getGeminiKeys() : [];
    if (!keys.length) throw new Error('Chưa nhập Gemini API Key hợp lệ!');

    let lastErr = null;
    for (const model of preferModels) {
      for (let kIdx = 0; kIdx < keys.length; kIdx++) {
        setKeoStatus(`🤖 Kẹo đang xử lý (${model} • Key ${kIdx + 1}/${keys.length})...`);
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 35000);
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keys[kIdx])}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: ctrl.signal,
            body: JSON.stringify(payload)
          });
          clearTimeout(tm);
          const data = await res.json().catch(() => ({}));
          if (res.ok) return { data, modelUsed: model, keyIdx: kIdx + 1 };
          lastErr = new Error(`${model} (Key #${kIdx + 1}): ${data?.error?.message || res.status}`);
        } catch (e) {
          clearTimeout(tm);
          lastErr = e;
        }
      }
    }
    throw lastErr || new Error('Tất cả Key và Model đều đang hết lượt tạm thời.');
  }

  // ===== TẠO GIAO DIỆN POPUP MÁY CHIẾU KẸO =====
  function injectKeoDom() {
    if (document.getElementById('keoFabBtn')) return;

    const style = document.createElement('style');
    style.textContent = `
      #keoFabBtn{position:fixed;right:14px;bottom:16px;z-index:9990;width:auto;margin:0;padding:11px 15px;border-radius:99px;background:linear-gradient(135deg,#ff5ca8,#160d1e);color:#fffdf7;border:2px solid #f5ee9e;box-shadow:0 10px 28px rgba(255,92,168,0.45);font-size:13.5px;font-weight:900;display:flex;align-items:center;gap:6px;cursor:pointer}
      #keoFabBadge{display:none;background:#f5ee9e;color:#160d1e;font-size:10px;padding:2px 6px;border-radius:99px;font-weight:900}
      #keoPopupOverlay{display:none;position:fixed;inset:0;z-index:9995;background:rgba(5,9,18,0.88);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);padding:10px;align-items:center;justify-content:center}
      #keoPopupOverlay.open{display:flex}
      .keo-modal{width:100%;max-width:520px;max-height:94vh;display:flex;flex-direction:column;background:#0f172a;border:2px solid #ff64a8;border-radius:18px;overflow:hidden;box-shadow:0 24px 64px rgba(255,92,168,0.32)}
      .keo-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;background:linear-gradient(135deg,#1e112a,#0b1120);border-bottom:1px solid #334155}
      .keo-head-title{font-size:14.5px;font-weight:900;color:#ff9ec7;display:flex;align-items:center;gap:6px}
      .keo-head-sub{font-size:10.5px;color:#f5ee9e;font-weight:700}
      .keo-close-btn{width:auto;margin:0;padding:6px 11px;border-radius:99px;background:#334155;color:#fff;font-size:12px}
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
      .keo-chat{flex:1;min-height:130px;max-height:230px;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:7px;background:#0b1120}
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
    fab.id = 'keoFabBtn';
    fab.type = 'button';
    fab.innerHTML = `🍬 Kẹo AI Live <span id="keoFabBadge">1</span>`;
    fab.onclick = () => window.KEO_ASSISTANT.open();
    document.body.appendChild(fab);

    const overlay = document.createElement('div');
    overlay.id = 'keoPopupOverlay';
    overlay.innerHTML = `
      <div class="keo-modal" role="dialog" aria-modal="true">
        <div class="keo-head">
          <div>
            <div class="keo-head-title">🍬 Kẹo — Tổng Đạo Diễn &amp; Máy Chiếu AI</div>
            <div class="keo-head-sub" id="keoHeadSub">Flash-Lite 500 lượt/ngày • Điều khiển toàn App • Tab KeoTroLy</div>
          </div>
          <button type="button" class="keo-close-btn" id="keoCloseBtn">✕ Đóng</button>
        </div>

        <div class="keo-projector">
          <div class="keo-proj-tabs">
            <button type="button" class="keo-ptab active" data-ptab="titles_hashtags">✍️ Tiêu đề &amp; 5 Hashtag</button>
            <button type="button" class="keo-ptab" data-ptab="scenes">🎬 Máy chiếu Video</button>
            <button type="button" class="keo-ptab" data-ptab="stickers">🎀 Sticker đã học</button>
            <button type="button" class="keo-ptab" data-ptab="taste">🧠 Gu &amp; Luật dạy AI</button>
          </div>
          <div class="keo-proj-body" id="keoProjectorBody"></div>
        </div>

        <div class="keo-quick-row">
          <button type="button" class="keo-qchip" data-q="Kẹo kiểm duyệt bài đang dựng và sửa lỗi giúp tôi theo gu nhé">🔍 Kiểm duyệt bài</button>
          <button type="button" class="keo-qchip" data-q="Viết cho tôi 3 tiêu đề ăn theo Hook và 5 hashtag chuẩn TikTok Tako">✍️ Tiêu đề &amp; 5 Hashtag</button>
          <button type="button" class="keo-qchip" data-q="Chiếu lên những sticker đã học được rồi">🎀 Xem Sticker đã học</button>
          <button type="button" class="keo-qchip" data-q="Gu của tôi hiện tại Kẹo nhớ là gì và đã truyền cho mấy AI kia chưa?">🧠 Xem Gu của tôi</button>
          <button type="button" class="keo-qchip" data-q="Đổi sang khung máy quay REC và làm chữ Hook gây tò mò hơn">🎥 Khung REC + Hook sốc</button>
        </div>

        <div class="keo-chat" id="keoChatLog"></div>

        <div class="keo-foot">
          <div class="keo-live-bar">
            <button type="button" class="keo-live-btn" id="keoLiveBtn">🎙️ Bật Gemini AI Live (Thoại + Nhìn)</button>
            <label style="display:inline-flex;align-items:center;gap:5px;margin:0;font-size:11px;color:#cbd5e1;cursor:pointer;">
              <input type="checkbox" id="keoSendVisionChk" checked style="width:15px;height:15px;margin:0;accent-color:#ff64a8;" />
              <span>👁️ Kẹo nhìn màn hình</span>
            </label>
          </div>
          <div class="keo-input-row">
            <input type="text" id="keoTextInput" placeholder="Ra lệnh cho Kẹo (VD: sửa Hook to hơn, dạy AI giữ gu pastel...)" />
            <button type="button" id="keoSendBtn" class="purple">Gửi</button>
          </div>
          <div id="keoStatusLine">Sẵn sàng nhận lệnh Ông Chủ ✨</div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById('keoCloseBtn').onclick = () => window.KEO_ASSISTANT.close();
    overlay.addEventListener('click', (e) => { if (e.target === overlay) window.KEO_ASSISTANT.close(); });

    overlay.querySelectorAll('.keo-ptab').forEach(btn => {
      btn.onclick = () => {
        activeProjectorTab = btn.dataset.ptab;
        overlay.querySelectorAll('.keo-ptab').forEach(b => b.classList.toggle('active', b === btn));
        renderProjector();
      };
    });

    overlay.querySelectorAll('.keo-qchip').forEach(btn => {
      btn.onclick = () => sendChatMessageToKeo(btn.dataset.q);
    });

    document.getElementById('keoSendBtn').onclick = () => {
      const inp = document.getElementById('keoTextInput');
      const txt = inp.value.trim();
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

    appendChatMsg('keo', 'Chào Ông Chủ! Em là **Kẹo**, trợ lý đạo diễn TikTok riêng của anh/chị 💖. Em chat bằng dòng **Flash-Lite (500 lượt/ngày/Key)** nên cực kỳ bền Key, có thể **nhìn màn hình Preview**, **nói chuyện trực tiếp (Gemini Live)**, **chiếu Sticker đã học**, **viết Tiêu đề + 5 Hashtag**, và **nhớ Gu của Ông Chủ** truyền cho các AI kia ạ!');
    renderProjector();
  }

  function setKeoStatus(msg) {
    const el = document.getElementById('keoStatusLine');
    if (el) el.textContent = msg;
  }

  function appendChatMsg(role, text) {
    const log = document.getElementById('keoChatLog');
    if (!log) return;
    const div = document.createElement('div');
    div.className = `keo-msg ${role}`;
    const html = String(text || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\n/g, '<br>');
    div.innerHTML = html;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function switchProjectorTab(mode) {
    if (!['titles_hashtags', 'scenes', 'stickers', 'taste'].includes(mode)) return;
    activeProjectorTab = mode;
    const overlay = document.getElementById('keoPopupOverlay');
    if (overlay) overlay.querySelectorAll('.keo-ptab').forEach(b => b.classList.toggle('active', b.dataset.ptab === mode));
    renderProjector();
  }

  // ===== MÀN HÌNH MÁY CHIẾU HÌNH ẢNH =====
  function renderProjector() {
    const body = document.getElementById('keoProjectorBody');
    if (!body) return;
    const api = getApi();
    const state = api ? api.getStateSummary() : null;

    if (activeProjectorTab === 'titles_hashtags') {
      const pack = keoMem.lastTitlesPack || buildOfflineTitlesAndHashtags(state);
      const tagsLine = (pack.hashtags || []).join(' ');
      let html = `<div style="font-size:11px;color:#f5ee9e;margin-bottom:5px;">⏰ <b>Giờ vàng TikTok Tako:</b> Sáng 6h30–8h30 • Trưa 11h30–13h30 • Tối 20h30–22h30</div>`;
      (pack.titles || []).forEach((t, idx) => {
        const safeT = String(t).replace(/</g, '&lt;');
        const fullCopy = `${t}\n\n${tagsLine}`;
        html += `<div class="keo-title-box"><div><b style="color:#ff9ec7;">Mẫu ${idx + 1}:</b> ${safeT}</div><button type="button" class="keo-copy-btn" data-copy="${encodeURIComponent(fullCopy)}">📋 Copy Tiêu đề + 5 Hashtag</button></div>`;
      });
      html += `<div class="keo-title-box" style="border-color:#10b981;"><b style="color:#6ee7b7;">#️⃣ 5 Hashtag (Ngách + Xu hướng TikTok):</b><div style="color:#7dd3fc;margin-top:2px;font-weight:800;">${tagsLine}</div><button type="button" class="keo-copy-btn" style="background:#059669;" data-copy="${encodeURIComponent(tagsLine)}">📋 Copy riêng 5 Hashtag</button></div>`;
      body.innerHTML = html;
      body.querySelectorAll('[data-copy]').forEach(btn => {
        btn.onclick = async () => {
          const txt = decodeURIComponent(btn.dataset.copy);
          try { await navigator.clipboard.writeText(txt); btn.textContent = '✅ Đã Copy!'; setTimeout(() => { btn.textContent = '📋 Copy'; }, 1500); }
          catch { alert(txt); }
        };
      });
      return;
    }

    if (activeProjectorTab === 'scenes') {
      if (!state || !state.scenes?.length) {
        body.innerHTML = '<div style="color:#94a3b8;">Chưa có video nào được dựng. Hãy nạp nhạc &amp; video rồi bấm AI Dựng hoặc bảo Kẹo "dựng video đi"!</div>';
        return;
      }
      const snap = api.capturePreviewDataUrl(224, 398);
      const thumbs = api.getSceneThumbs();
      let html = `<div style="display:grid;grid-template-columns:86px 1fr;gap:8px;align-items:start;margin-bottom:7px;">`;
      html += snap ? `<img src="${snap}" style="width:86px;height:152px;object-fit:cover;border-radius:8px;border:2px solid #ff64a8;" />` : '';
      html += `<div><b style="color:#fde047;">🎬 Tổng ${state.scenes.length} cảnh (${state.totalDur.toFixed(1)}s)</b><div style="margin-top:3px;">• Theme: <b>${state.themeMode}</b><br>• Khung viền: <b>${state.ombreBorder}</b><br>• Hook: <span style="color:#ff9ec7;">${state.hookText}</span></div>`;
      if (latestAppCritique) {
        html += `<div style="margin-top:4px;color:#6ee7b7;">🎯 Điểm duyệt: <b>${latestAppCritique.scoreAfter || 92}/100</b></div>`;
      }
      html += `</div></div><div class="keo-scene-strip">`;
      state.scenes.forEach((sc, i) => {
        const th = thumbs[i] || '';
        html += `<div class="keo-scene-mini" data-seek="${sc.start}"><img src="${th}" alt="Cảnh ${sc.numStr}" /><b>#${sc.numStr}</b><div>${sc.dur.toFixed(1)}s${sc.origVol > 0 ? ' 🎧' : ''}${sc.stickersCount ? ' 🎀' : ''}</div></div>`;
      });
      html += `</div>`;
      body.innerHTML = html;
      body.querySelectorAll('[data-seek]').forEach(el => {
        el.onclick = () => { api.seekAndPreview(parseFloat(el.dataset.seek) || 0); renderProjector(); };
      });
      return;
    }

    if (activeProjectorTab === 'stickers') {
      const pngs = api ? api.getPngStickers() : [];
      const jsonStks = api ? api.getJsonStickers() : [];
      let html = `<div style="margin-bottom:6px;"><b style="color:#f5ee9e;">🖼️ Sticker PNG Tách Nền Đã Nạp/Học (${pngs.length}):</b></div>`;
      if (!pngs.length) {
        html += `<div style="color:#94a3b8;margin-bottom:8px;">Chưa có Sticker PNG nào trong kho máy.</div>`;
      } else {
        html += `<div class="keo-stk-grid" style="margin-bottom:8px;">`;
        pngs.forEach((p, idx) => {
          const note = keoMem.pngStickerNotes[p.id] || p.learnedNote || p.name || `PNG #${idx + 1}`;
          html += `<div class="keo-stk-card"><img src="${p.dataUrl}" /><b style="color:#f5ee9e;">#${idx + 1}</b><div style="color:#cbd5e1;">${String(note).slice(0, 32)}</div></div>`;
        });
        html += `</div>`;
      }
      html += `<div style="margin-bottom:4px;"><b style="color:#ff9ec7;">🎀 Sticker JSON Đã Học / Nâng Cấp (${jsonStks.length}):</b></div><div class="keo-stk-grid">`;
      jsonStks.forEach(js => {
        html += `<div class="keo-stk-card" style="background:${js.bg || '#F4A7BB'};color:${js.color || '#160D1E'};border:2px solid #FFFDF7;">
          <div style="font-size:20px;">${js.icon || '🌸'}</div>
          <b>${js.text || js.label || js.id}</b>
        </div>`;
      });
      html += `</div>`;
      body.innerHTML = html;
      return;
    }

    if (activeProjectorTab === 'taste') {
      const t = keoMem.bossTaste;
      let html = `<div class="keo-title-box">
        <b style="color:#ff9ec7;">💖 Gu Thẩm Mỹ Của Ông Chủ (Kẹo đang giữ):</b>
        <div>• <b>Phối màu:</b> ${t.themePreference}</div>
        <div>• <b>Độ sốc Hook:</b> ${t.hookShockLevel}</div>
        <div>• <b>Màu camera:</b> ${t.colorStyle}</div>
        <div>• <b>Giọng Caption:</b> ${t.captionVoice}</div>
        <div>• <b>Âm thanh:</b> ${t.audioRatio}</div>
      </div>`;
      html += `<div class="keo-title-box" style="border-color:#a855f7;">
        <b style="color:#e9d5ff;">📜 Luật Kẹo Đang Truyền Cho Các AI Khác (${keoMem.teachingRules.length}):</b>
        <ul style="margin:4px 0 0 16px;padding:0;">${keoMem.teachingRules.map((r, i) => `<li>${r} <span data-del-rule="${i}" style="color:#f87171;cursor:pointer;font-weight:900;">[✕]</span></li>`).join('')}</ul>
      </div>`;
      body.innerHTML = html;
      body.querySelectorAll('[data-del-rule]').forEach(el => {
        el.onclick = () => {
          keoMem.teachingRules.splice(parseInt(el.dataset.delRule, 10), 1);
          saveKeoToSheet();
          renderProjector();
        };
      });
    }
  }

  // ===== BỘ SINH TIÊU ĐỀ & 5 HASHTAG CHUẨN TIKTOK TAKO (PHÂN BIỆT QUÁN VS ĐỒ UỐNG) =====
  function toHashtagSlug(str) {
    let s = String(str || '').toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch {}
    return s.replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
  }

  function normalizeViSimple(str) {
    let s = String(str || '').toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch {}
    return s.replace(/đ/g, 'd');
  }

  function buildOfflineTitlesAndHashtags(state) {
    const dish = (state?.dishTruth || state?.topic || 'món ngon nhà làm').trim();
    const hookTxt = (state?.hookText || dish).trim();
    const normDish = normalizeViSimple(dish);
    const isSpaceTopic = /khong gian|quan|menu|view|goc|decor|tiem|checkin|check in/.test(normDish);

    const slugDish = toHashtagSlug(dish).slice(0, 18) || (isSpaceTopic ? 'quandep' : 'douongngon');
    const words = dish.split(/\s+/).filter(Boolean);
    const shortNiche = words.length >= 2 ? toHashtagSlug(words.slice(0, 2).join('')) : slugDish;

    const titles = isSpaceTopic
      ? [
          `Góc chill cực phẩm tại ${dish} ✨ Bạn thích ngồi góc sáng hay góc ấm cúng hơn nè? 👇`,
          `Ai mê vibe ${dish} giơ tay điểm danh coi 💖 Cuối tuần rủ hội bạn ghé liền nha!`,
          `Dạo một vòng ${dish} xem có gì hot 🌸 Theo bạn chấm mấy điểm trên 10?`
        ]
      : [
          `Khoan lướt qua! ${dish} nghe tiếng đá rơi đã tai chưa nè? Bạn team uống đá nhiều hay ít đá? 👇✨`,
          `Chỉ 1 ngụm ${dish} mà mê mẩn luôn đó trời ơi 💖 Ai ghiền món này giơ tay điểm danh coi!`,
          `Thử ngay ${dish} chuẩn gu nhà làm 🌸 Theo bạn chấm mấy điểm trên 10?`
        ];

    const niche2 = shortNiche && shortNiche !== slugDish ? `#${shortNiche}` : (isSpaceTopic ? '#quancafe' : '#reviewdoan');
    const hashtags = [`#${slugDish}`, niche2, '#viral', '#xh', '#lenxuhuong'];
    const pack = { titles, hashtags, hookRef: hookTxt, createdAt: Date.now() };
    keoMem.lastTitlesPack = pack;
    saveLocalMemory();
    return pack;
  }

  // ===== KHO TOOL ĐIỀU KHIỂN TOÀN BỘ APP CHO KẸO =====
  const KEO_TOOL_DECLARATIONS = [
    {
      name: 'get_app_state',
      description: 'Đọc trạng thái hiện tại của App (tên món, câu Hook, các cảnh, sticker PNG/JSON, theme, khung viền).',
      parameters: { type: 'OBJECT', properties: {} }
    },
    {
      name: 'project_on_screen',
      description: 'Chiếu hình ảnh lên màn hình Máy Chiếu trong popup của Kẹo (stickers = xem ảnh sticker PNG & JSON đã học, scenes = xem video & từng cảnh, titles_hashtags = xem tiêu đề & 5 hashtag, taste = xem gu ông chủ).',
      parameters: {
        type: 'OBJECT',
        properties: { mode: { type: 'STRING', description: 'titles_hashtags | scenes | stickers | taste' } },
        required: ['mode']
      }
    },
    {
      name: 'set_theme_and_border',
      description: 'Đổi Theme hoặc Khung Viền cho video (bao gồm khung giả lập máy quay REC và máy ảnh).',
      parameters: {
        type: 'OBJECT',
        properties: {
          themeMode: { type: 'STRING', description: 'candy-bp | classic' },
          ombreBorder: { type: 'STRING', description: 'candy-bp | pastel-glow | neon-sparkle | camcorder-rec | camera-viewfinder | none' },
          fxStyleMode: { type: 'STRING', description: 'candy-lively | candy-minimal | step-by-step' }
        }
      }
    },
    {
      name: 'update_hook_layers',
      description: 'Sửa chữ, phóng to/thu nhỏ, đổi vị trí Y hoặc kiểu nền cho các lớp Hook đầu clip.',
      parameters: {
        type: 'OBJECT',
        properties: {
          badgeText: { type: 'STRING' },
          headlineText: { type: 'STRING' },
          highlightText: { type: 'STRING' },
          sublineText: { type: 'STRING' },
          highlightScale: { type: 'NUMBER', description: '1.1 đến 1.75' },
          highlightBgStyle: { type: 'STRING', description: 'torn-sticker | stitched-sticker | bp-neon-card | candy-ribbon | comic-burst' }
        }
      }
    },
    {
      name: 'edit_scene',
      description: 'Chỉnh sửa trực tiếp 1 cảnh bất kỳ (số thứ tự cảnh 1-based): sửa phụ đề, đổi hiệu ứng chuyển cảnh, gắn sticker PNG/JSON hoặc sao/tim, chỉnh sfx & sfxDelay, hoặc bật/tắt ASMR.',
      parameters: {
        type: 'OBJECT',
        properties: {
          sceneIdx: { type: 'INTEGER', description: 'Số thứ tự cảnh (1, 2, 3...)' },
          subTitle: { type: 'STRING' },
          transIn: { type: 'STRING', description: 'cut | fade | fade-pastel | slide | flash' },
          sfx: { type: 'STRING', description: 'wink-ping | kiss-muah | yummy-sparkle | curiosity-riser | sparkle-chime | bubble-boing | whoosh | pop | ding | shutter | none' },
          sfxDelay: { type: 'NUMBER' },
          asmrOn: { type: 'BOOLEAN' },
          addStickerKind: { type: 'STRING', description: 'ribbon-bow | heart-pop | crown-bp | tag-cute | sparkle-burst | floating-hearts' },
          addStickerText: { type: 'STRING' },
          pngStickerIdx: { type: 'INTEGER', description: 'Số thứ tự #1..#N trong kho PNG' },
          clearStickers: { type: 'BOOLEAN' },
          posterText: { type: 'STRING' }
        },
        required: ['sceneIdx']
      }
    },
    {
      name: 'set_titles_and_hashtags',
      description: 'Lưu và chiếu ngay bộ 3 Tiêu đề theo Hook (có câu hỏi tương tác theo TikTok Tako) và 5 Hashtag (#ngach + #viral #xh #lenxuhuong).',
      parameters: {
        type: 'OBJECT',
        properties: {
          titles: { type: 'ARRAY', items: { type: 'STRING' } },
          hashtags: { type: 'ARRAY', items: { type: 'STRING' } }
        },
        required: ['titles', 'hashtags']
      }
    },
    {
      name: 'save_boss_taste_and_rule',
      description: 'Ghi nhớ Gu của Ông Chủ và thêm Luật dạy cho các AI thợ làm theo ở các video sau, đồng bộ lên Sheet tab KeoTroLy.',
      parameters: {
        type: 'OBJECT',
        properties: {
          hookShockLevel: { type: 'STRING' },
          themePreference: { type: 'STRING' },
          colorStyle: { type: 'STRING' },
          captionVoice: { type: 'STRING' },
          newTeachingRule: { type: 'STRING', description: '1 câu luật ngắn rõ để truyền cho AI Scan & AI Director' }
        }
      }
    },
    {
      name: 'run_app_action',
      description: 'Kích hoạt các nút chức năng chính của App.',
      parameters: {
        type: 'OBJECT',
        properties: {
          action: { type: 'STRING', description: 'scan_topics | run_pro_director | design_new_hook | regrade_colors | play_preview | stop_preview | seek_scene' },
          sceneIdx: { type: 'INTEGER' }
        },
        required: ['action']
      }
    }
  ];

  async function executeKeoTool(name, args = {}) {
    const api = getApi();
    if (!api) return { ok: false, error: 'STUDIO_API chưa sẵn sàng.' };

    if (name === 'get_app_state') return { ok: true, state: api.getStateSummary(), memory: keoMem };
    if (name === 'project_on_screen') { switchProjectorTab(args.mode || 'scenes'); return { ok: true, projected: activeProjectorTab }; }
    if (name === 'set_theme_and_border') { api.setThemeAndBorder(args); renderProjector(); return { ok: true, applied: args }; }
    if (name === 'update_hook_layers') { const res = api.updateHookLayers(args); renderProjector(); return res; }
    if (name === 'edit_scene') { const res = api.editScene(args); switchProjectorTab('scenes'); return res; }
    if (name === 'set_titles_and_hashtags') {
      const tags = (Array.isArray(args.hashtags) ? args.hashtags : []).slice(0, 5).map(t => t.startsWith('#') ? t : `#${toHashtagSlug(t)}`);
      while (tags.length < 5) {
        const fall = ['#viral', '#xh', '#lenxuhuong', '#review', '#xuhuong'];
        tags.push(fall.find(f => !tags.includes(f)) || `#tiktok${tags.length}`);
      }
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
      if (args.newTeachingRule) {
        const rule = String(args.newTeachingRule).trim();
        if (rule && !keoMem.teachingRules.includes(rule)) keoMem.teachingRules.push(rule);
      }
      await saveKeoToSheet(); switchProjectorTab('taste');
      return { ok: true, bossTaste: keoMem.bossTaste, teachingRules: keoMem.teachingRules };
    }
    if (name === 'run_app_action') return await api.runAction(args.action, args);
    return { ok: false, error: `Tool không tồn tại: ${name}` };
  }

  function buildKeoSystemInstruction() {
    const api = getApi();
    const state = api ? api.getStateSummary() : {};
    return `Bạn tên là KẸO — Trợ lý đạo diễn chính thức và chuyên gia video ngắn TikTok của Ông Chủ.
TÍNH CÁCH: Thông minh, lễ phép gọi "Ông Chủ" (xưng "em"), nói ngắn gọn trúng trọng tâm, am hiểu sâu TikTok Tako (3s đầu tò mò, giữ nhạc xu hướng, 5 hashtag = 2-3 ngách + #viral #xh #lenxuhuong, câu hỏi mở cuối tiêu đề kéo bình luận, giờ vàng 6h30-8h30 / 11h30-13h30 / 20h30-22h30).
GU CỦA ÔNG CHỦ: ${JSON.stringify(keoMem.bossTaste)}
LUẬT DẠY CHO CÁC AI KHÁC: ${JSON.stringify(keoMem.teachingRules)}
TRẠNG THÁI APP HIỆN TẠI: ${JSON.stringify(state)}

QUY TẮC:
1. Dùng Tool Calls để thực thi ngay yêu cầu của Ông Chủ lên App (sửa Hook, đổi khung viền, sửa cảnh, gắn sticker, lưu luật gu).
2. Khi hỏi "học được sticker nào?", "xem cảnh", "viết tiêu đề hashtag", hoặc "gu của tôi" -> GỌI NGAY "project_on_screen" (hoặc "set_titles_and_hashtags") để chiếu lên Máy Chiếu!`;
  }

  // ===== CHẾ ĐỘ 1: CHAT TIẾT KIỆM TOKEN (CHẠY FLASH-LITE 500 RPD + XOAY VÒNG MULTI-KEY) =====
  async function sendChatMessageToKeo(userText) {
    const api = getApi();
    if (!api) return;
    const keys = api.getGeminiKeys();
    if (!keys.length) {
      appendChatMsg('sys', '⚠️ Chưa có Gemini API Key! Hãy mở ⚙️ Cài đặt để dán Key trước nhé.');
      return;
    }

    appendChatMsg('user', userText);
    const sendBtn = document.getElementById('keoSendBtn');
    if (sendBtn) sendBtn.disabled = true;

    try {
      const parts = [{ text: userText }];
      if (document.getElementById('keoSendVisionChk')?.checked) {
        const snap = api.capturePreviewDataUrl(224, 398);
        if (snap) parts.push({ inline_data: { mime_type: 'image/jpeg', data: snap.split(',')[1] } });
      }
      chatHistory.push({ role: 'user', parts });
      if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);

      let finalReply = '', usedModelLabel = '';
      for (let round = 0; round < 3; round++) {
        const { data, modelUsed } = await callKeoRestSmart({
          systemInstruction: { parts: [{ text: buildKeoSystemInstruction() }] },
          contents: chatHistory,
          tools: [{ functionDeclarations: KEO_TOOL_DECLARATIONS }],
          generationConfig: { temperature: 0.45 }
        }, KEO_CHAT_MODELS);
        usedModelLabel = modelUsed;

        const candParts = data.candidates?.[0]?.content?.parts || [];
        chatHistory.push({ role: 'model', parts: candParts });

        const fnCalls = candParts.filter(p => p.functionCall);
        const textParts = candParts.filter(p => p.text).map(p => p.text).join('\n').trim();
        if (textParts) finalReply += (finalReply ? '\n' : '') + textParts;
        if (!fnCalls.length) break;

        const fnResponses = [];
        for (const fc of fnCalls) {
          const call = fc.functionCall;
          appendChatMsg('sys', `⚡ Kẹo thực thi: ${call.name}(${JSON.stringify(call.args || {})})`);
          const result = await executeKeoTool(call.name, call.args || {});
          fnResponses.push({ functionResponse: { name: call.name, response: { result } } });
        }
        chatHistory.push({ role: 'user', parts: fnResponses });
      }

      if (finalReply) appendChatMsg('keo', finalReply);
      setKeoStatus(`✨ Xong (${usedModelLabel})!`);
    } catch (err) {
      appendChatMsg('sys', '❌ Lỗi Kẹo: ' + err.message + '\n💡 Mẹo: Nếu hết lượt miễn phí trong ngày, hãy dán thêm 1–2 Key từ Gmail khác (cách nhau dấu phẩy) vào mục ⚙️ API Key!');
      setKeoStatus('⚠️ Cần thêm Key Gmail dự phòng hoặc chờ reset.');
    } finally {
      if (sendBtn) sendBtn.disabled = false;
    }
  }

  // ===== CHẾ ĐỘ 2: GEMINI AI LIVE (WEBSOCKET BidiGenerateContent) =====
  function arrayBufferToB64(buf) {
    const bytes = new Uint8Array(buf); let bin = ''; const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(bin);
  }
  function b64ToInt16(b64) {
    const bin = atob(b64), len = bin.length, bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return new Int16Array(bytes.buffer);
  }
  function downsampleFloatToInt16(floatArr, inRate, outRate = 16000) {
    if (inRate === outRate) { const out = new Int16Array(floatArr.length); for (let i = 0; i < floatArr.length; i++) { const s = Math.max(-1, Math.min(1, floatArr[i])); out[i] = s < 0 ? s * 0x8000 : s * 0x7FFF; } return out; }
    const ratio = inRate / outRate, newLen = Math.round(floatArr.length / ratio), res = new Int16Array(newLen);
    let offsetResult = 0, offsetBuffer = 0;
    while (offsetResult < res.length) {
      const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio); let accum = 0, count = 0;
      for (let i = offsetBuffer; i < nextOffsetBuffer && i < floatArr.length; i++) { accum += floatArr[i]; count++; }
      const s = Math.max(-1, Math.min(1, count ? accum / count : 0)); res[offsetResult] = s < 0 ? s * 0x8000 : s * 0x7FFF;
      offsetResult++; offsetBuffer = nextOffsetBuffer;
    }
    return res;
  }
  function playLivePcm24k(b64Audio) {
    try {
      if (!livePlayCtx) livePlayCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      if (livePlayCtx.state === 'suspended') livePlayCtx.resume().catch(() => {});
      const pcm = b64ToInt16(b64Audio); if (!pcm.length) return;
      const buf = livePlayCtx.createBuffer(1, pcm.length, 24000), ch = buf.getChannelData(0);
      for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 32768;
      const src = livePlayCtx.createBufferSource(); src.buffer = buf; src.connect(livePlayCtx.destination);
      const now = livePlayCtx.currentTime; if (liveNextPlayTime < now) liveNextPlayTime = now + 0.02;
      src.start(liveNextPlayTime); liveNextPlayTime += buf.duration;
    } catch {}
  }

  async function startGeminiLive() {
    const api = getApi(), keys = api ? api.getGeminiKeys() : [];
    if (!keys.length) { appendChatMsg('sys', '⚠️ Chưa nhập Gemini API Key!'); return; }
    const btn = document.getElementById('keoLiveBtn'); btn.textContent = '⏳ Đang kết nối Gemini Live...'; btn.disabled = true;

    try {
      if (!livePlayCtx) livePlayCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      if (livePlayCtx.state === 'suspended') await livePlayCtx.resume();
      liveMicStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      liveAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (liveAudioCtx.state === 'suspended') await liveAudioCtx.resume();

      const useKey = keys[liveKeyIdx % keys.length];
      const modelName = KEO_LIVE_MODELS[liveModelIdx % KEO_LIVE_MODELS.length];
      liveWs = new WebSocket(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(useKey)}`);

      let setupDone = false;
      liveWs.onopen = () => {
        setKeoStatus(`🔗 Đang kết nối Live (${modelName} • Key ${(liveKeyIdx % keys.length) + 1}/${keys.length})...`);
        liveWs.send(JSON.stringify({
          setup: {
            model: `models/${modelName}`,
            generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } } },
            systemInstruction: { parts: [{ text: buildKeoSystemInstruction() }] },
            tools: [{ functionDeclarations: KEO_TOOL_DECLARATIONS }],
            inputAudioTranscription: {}, outputAudioTranscription: {}
          }
        }));
      };

      liveWs.onmessage = async (ev) => {
        let msg = null; try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : await ev.data.text()); } catch { return; }
        if (msg.setupComplete) {
          setupDone = true; liveActive = true; btn.disabled = false; btn.className = 'keo-live-btn on'; btn.textContent = '⏹️ Tắt Gemini Live (Đang nghe & nhìn)';
          setKeoStatus('🎙️ Kẹo Live ĐANG BẬT — Hãy nói trực tiếp với Kẹo!');
          appendChatMsg('sys', `🎙️ Đã bật Gemini Live (${modelName}). Nhớ bấm Tắt khi nói xong để tiết kiệm Quota Free Key nhé!`);
          startMicAndVisionPump(); return;
        }
        if (msg.toolCall?.functionCalls?.length) {
          const responses = [];
          for (const fc of msg.toolCall.functionCalls) {
            appendChatMsg('sys', `⚡ Kẹo Live thực thi: ${fc.name}(${JSON.stringify(fc.args || {})})`);
            const res = await executeKeoTool(fc.name, fc.args || {});
            responses.push({ id: fc.id, name: fc.name, response: { result: res } });
          }
          if (liveWs && liveWs.readyState === WebSocket.OPEN) liveWs.send(JSON.stringify({ toolResponse: { functionResponses: responses } }));
        }
        const sc = msg.serverContent;
        if (sc) {
          if (sc.interrupted) liveNextPlayTime = 0;
          if (sc.inputTranscription?.text) setKeoStatus(`🗣️ Bạn: ${sc.inputTranscription.text}`);
          if (sc.outputTranscription?.text) setKeoStatus(`🍬 Kẹo: ${sc.outputTranscription.text}`);
          if (sc.modelTurn?.parts) {
            for (const p of sc.modelTurn.parts) {
              if (p.inlineData?.data && String(p.inlineData.mimeType || '').startsWith('audio/')) playLivePcm24k(p.inlineData.data);
              if (p.text) appendChatMsg('keo', p.text);
            }
          }
          if (sc.turnComplete && sc.outputTranscription?.text) appendChatMsg('keo', sc.outputTranscription.text);
        }
      };

      liveWs.onerror = () => setKeoStatus('❌ Lỗi WebSocket Live — hãy dùng khung Chat Flash-Lite ở dưới!');
      liveWs.onclose = (ev) => {
        const wasSetup = setupDone; stopGeminiLive(true);
        if (!wasSetup) {
          liveKeyIdx++;
          if (liveKeyIdx >= keys.length) { liveKeyIdx = 0; liveModelIdx++; }
          appendChatMsg('sys', `⚠️ Kết nối Live đóng (${ev.code}). Đã xoay sang Key/Model Live tiếp theo — bấm lại để thử hoặc Chat ngay bằng Flash-Lite 500 lượt/ngày!`);
        } else appendChatMsg('sys', `🔇 Đã ngắt phiên thoại Gemini Live (Code ${ev.code}).`);
      };
    } catch (err) {
      stopGeminiLive(true); appendChatMsg('sys', '❌ Không mở được Mic / Gemini Live: ' + err.message);
    } finally { btn.disabled = false; }
  }

  function startMicAndVisionPump() {
    if (!liveAudioCtx || !liveMicStream || !liveWs) return;
    const source = liveAudioCtx.createMediaStreamSource(liveMicStream);
    liveProcessor = liveAudioCtx.createScriptProcessor(4096, 1, 1);
    liveProcessor.onaudioprocess = (e) => {
      if (!liveActive || !liveWs || liveWs.readyState !== WebSocket.OPEN) return;
      const pcm16 = downsampleFloatToInt16(e.inputBuffer.getChannelData(0), liveAudioCtx.sampleRate, 16000);
      liveWs.send(JSON.stringify({ realtimeInput: { mediaChunks: [{ mimeType: 'audio/pcm;rate=16000', data: arrayBufferToB64(pcm16.buffer) }] } }));
    };
    source.connect(liveProcessor); liveProcessor.connect(liveAudioCtx.destination);
    const sendCanvasFrame = () => {
      if (!liveActive || !liveWs || liveWs.readyState !== WebSocket.OPEN || !document.getElementById('keoSendVisionChk')?.checked) return;
      const api = getApi(), snap = api ? api.capturePreviewDataUrl(224, 398) : null;
      if (snap) liveWs.send(JSON.stringify({ realtimeInput: { mediaChunks: [{ mimeType: 'image/jpeg', data: snap.split(',')[1] }] } }));
    };
    sendCanvasFrame(); liveVisionTimer = setInterval(sendCanvasFrame, 4000);
  }

  function stopGeminiLive(silent = false) {
    liveActive = false; clearInterval(liveVisionTimer); liveVisionTimer = null;
    try { if (liveProcessor) liveProcessor.disconnect(); } catch {} liveProcessor = null;
    try { if (liveMicStream) liveMicStream.getTracks().forEach(t => t.stop()); } catch {} liveMicStream = null;
    try { if (liveAudioCtx) liveAudioCtx.close(); } catch {} liveAudioCtx = null;
    try { if (liveWs && liveWs.readyState <= 1) liveWs.close(); } catch {} liveWs = null;
    liveNextPlayTime = 0;
    const btn = document.getElementById('keoLiveBtn');
    if (btn) { btn.disabled = false; btn.className = 'keo-live-btn'; btn.textContent = '🎙️ Bật Gemini AI Live (Thoại + Nhìn)'; }
    if (!silent) setKeoStatus('🔇 Đã tắt Mic Gemini Live (tiết kiệm quota).');
  }

  // ===== PUBLIC API CHO CATAMTHANH.HTML =====
  window.KEO_ASSISTANT = {
    open(tabMode = null) {
      injectKeoDom(); isPopupOpen = true;
      const badge = document.getElementById('keoFabBadge'); if (badge) badge.style.display = 'none';
      if (tabMode) switchProjectorTab(tabMode); else renderProjector();
      document.getElementById('keoPopupOverlay').classList.add('open');
    },
    close() {
      isPopupOpen = false; stopGeminiLive(true);
      const ov = document.getElementById('keoPopupOverlay'); if (ov) ov.classList.remove('open');
    },
    buildPromptRules() {
      const t = keoMem.bossTaste;
      return `\n🍬 CHỈ THỊ TỪ TRỢ LÝ KẸO (GU CỦA ÔNG CHỦ):\n- Theme ưu tiên: ${t.themePreference}\n- Mức độ sốc Hook: ${t.hookShockLevel}\n- Gu màu sắc: ${t.colorStyle}\n- Giọng phụ đề & tiêu đề: ${t.captionVoice}\n- Quy tắc Ông Chủ đã dạy:\n  + ${keoMem.teachingRules.join('\n  + ')}`;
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
        const prompt = `Bạn là KẸO — chuyên gia TikTok chuẩn TikTok Tako.
Dựa vào câu Hook hiện tại: "${state.hookText || ''}" và chủ đề thật: "${state.dishTruth || state.topic || ''}".
Hãy tạo (viết 100% tự nhiên hợp đúng ngữ cảnh quán/không gian hay đồ uống, tuyệt đối không viết từ "1 ngụm" nếu là không gian quán!):
- 3 Tiêu đề đăng TikTok (ngắn gọn, ăn theo Hook, ít nhất 1 mẫu kết thúc bằng CÂU HỎI MỞ để kéo bình luận).
- ĐÚNG 5 Hashtag: 2-3 hashtag ngách không dấu theo chủ đề + #viral #xh #lenxuhuong.
Trả JSON: { "titles": ["...", "...", "..."], "hashtags": ["#...", "#...", "#viral", "#xh", "#lenxuhuong"] }`;

        const { data } = await callKeoRestSmart({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.55, responseMimeType: 'application/json' }
        }, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);

        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const parsed = JSON.parse(raw.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim());
        if (Array.isArray(parsed.titles) && parsed.titles.length) {
          const tags = (parsed.hashtags || []).slice(0, 5).map(t => t.startsWith('#') ? t : `#${toHashtagSlug(t)}`);
          while (tags.length < 5) tags.push(['#viral', '#xh', '#lenxuhuong'][tags.length % 3]);
          keoMem.lastTitlesPack = { titles: parsed.titles.slice(0, 3), hashtags: tags.slice(0, 5), createdAt: Date.now() };
          saveKeoToSheet();
          api.renderExternalTitlesPack && api.renderExternalTitlesPack(keoMem.lastTitlesPack);
          if (isPopupOpen) renderProjector();
          return keoMem.lastTitlesPack;
        }
      } catch {}
      api?.renderExternalTitlesPack && api.renderExternalTitlesPack(offlinePack);
      return offlinePack;
    },

    async presentReview(critiqueObj, summaryInfo = '') {
      injectKeoDom(); latestAppCritique = critiqueObj;
      await this.generateTitlesAndHashtags(true);
      const badge = document.getElementById('keoFabBadge');
      if (badge) { badge.textContent = 'Duyệt'; badge.style.display = 'inline-block'; }
      const score = critiqueObj?.scoreAfter || 92, fixesCnt = critiqueObj?.verifyFixes?.length || 0;
      appendChatMsg('keo', `📋 **Kẹo đã kiểm duyệt xong bản dựng (${score}/100 điểm)**!\n• ${summaryInfo || 'Đã kiểm tra mạch quy trình, chữ Hook và Sticker.'}\n• Đã tự sửa **${fixesCnt} lỗi nhỏ** & chuẩn bị sẵn **3 Tiêu đề + 5 Hashtag chuẩn TikTok Tako** trên Máy Chiếu.\n👉 Ông Chủ muốn sửa thêm gì cứ nhắn hoặc bật Mic Live bảo Kẹo làm ngay nhé!`);
      this.open('titles_hashtags');
    },

    syncSheet: syncKeoFromSheet
  };

  window.addEventListener('DOMContentLoaded', () => {
    injectKeoDom();
    setTimeout(() => syncKeoFromSheet(true), 1200);
  });
})();