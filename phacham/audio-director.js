/* audio-director.js — Kho Âm Thanh Đa Nguồn (Xóa Mọi Bài • Cắt Khoảng Lặng Đầu/Đuôi • Auto Bước 4 -> Chốt Nhạc Mở Khóa Bước 6) */
(function () {
  'use strict';

  const DB_NAME = 'KeoAudioVaultDB';
  const STORE = 'tracks';
  const AUTO_KEY = 'catamthanh_keo_vault_auto';
  const DUR_KEY = 'catamthanh_keo_vault_dur';
  const HIDDEN_KEY = 'catamthanh_keo_vault_hidden_v1';

  const BUILTIN_SFX = [
    { id: 'sfx_trailer_braam', role: 'sfx', title: '🎬 Trailer Braam (Kèn Rạp Phim)', notes: 'Trầm hùng hoành tráng mở đầu/kết trailer', builtin: 'braam' },
    { id: 'sfx_cinema_riser', role: 'sfx', title: '⚡ Cinema Riser (Dẫn Cao Trào)', notes: 'Kéo căng thẳng tăng dần trước khi lật kèo', builtin: 'riser' },
    { id: 'sfx_boom_impact', role: 'sfx', title: '💥 Sub Boom Impact', notes: 'Trống dập mạnh lúc hiện chữ Hook hoặc đổi cảnh', builtin: 'boom' },
    { id: 'sfx_whoosh_air', role: 'sfx', title: '💨 Whoosh Điện Ảnh', notes: 'Lướt gió chuyển cảnh mượt', builtin: 'whoosh' },
    { id: 'sfx_sparkle_magic', role: 'sfx', title: '✨ Chuông Sao Pastel', notes: 'Lấp lánh dễ thương cho đồ ăn/trà sữa/spa', builtin: 'sparkle' },
    { id: 'sfx_vinyl_stop', role: 'sfx', title: '🛑 Khựng Đĩa Vinyl', notes: 'Dừng nhạc đột ngột tạo điểm nhấn hài/bất ngờ', builtin: 'vinyl' }
  ];

  let catalog = null;
  let vaultItems = [];
  let hiddenIds = loadHiddenIds();
  const bufCache = {};
  let curMix = null;
  let busy = false;
  let autoVaultOn = true;
  let lastScriptSig = '';
  let playCtx = null;
  let playSrc = null;

  try { autoVaultOn = localStorage.getItem(AUTO_KEY) !== '0'; } catch {}

  function loadHiddenIds() {
    try {
      const a = JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch { return []; }
  }
  function saveHiddenIds() {
    try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(hiddenIds)); } catch {}
  }

  function getApi() { return window.STUDIO_API || null; }
  function getPlan() { try { if (typeof plan !== 'undefined' && Array.isArray(plan)) return plan; } catch {} return null; }
  function setSt(m) { const el = document.getElementById('kadStatus'); if (el) el.textContent = m; }
  function ensurePlayAc() {
    if (!playCtx) playCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (playCtx.state === 'suspended') playCtx.resume().catch(() => {});
    return playCtx;
  }
  function stopPlayNow() { if (playSrc) { try { playSrc.stop(); } catch {} playSrc = null; } }

  function openDb() {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => { try { req.result.createObjectStore(STORE, { keyPath: 'id' }); } catch {} };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }
  async function dbGetAll() {
    const db = await openDb(); if (!db) return [];
    return new Promise((resolve) => {
      try {
        const rq = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
        rq.onsuccess = () => resolve(Array.isArray(rq.result) ? rq.result : []);
        rq.onerror = () => resolve([]);
      } catch { resolve([]); }
    });
  }
  async function dbPut(item) {
    const db = await openDb(); if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(item);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch { resolve(false); }
    });
  }
  async function dbDel(id) {
    const db = await openDb(); if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch { resolve(false); }
    });
  }

  function renderOffline(off) {
    return new Promise((resolve, reject) => {
      let done = false;
      off.oncomplete = (ev) => { if (!done) { done = true; resolve(ev.renderedBuffer); } };
      try {
        const p = off.startRendering();
        if (p && typeof p.then === 'function') {
          p.then((b) => { if (!done) { done = true; resolve(b); } }, (e) => { if (!done) { done = true; reject(e); } });
        }
      } catch (e) { if (!done) { done = true; reject(e); } }
    });
  }
  function decodeSafe(ac, ab) {
    return new Promise((resolve, reject) => {
      try {
        const p = ac.decodeAudioData(ab.slice(0), (b) => resolve(b), (e) => reject(e || new Error('Lỗi giải mã âm thanh')));
        if (p && typeof p.then === 'function') p.then(resolve, reject);
      } catch (e) { reject(e); }
    });
  }

  // TÌM VÙNG ÂM THANH THẬT (CẮT BỎ KHOẢNG LẶNG ĐẦU & ĐUÔI CỦA MỌI FILE)
  function getActiveRange(buf) {
    const d = buf.getChannelData(0), sr = buf.sampleRate;
    const step = Math.max(1, Math.floor(sr * 0.02));
    const thr = 0.015;
    let s0 = 0, s1 = buf.duration;
    for (let i = 0; i < d.length; i += step) {
      let mx = 0;
      for (let j = 0; j < step && i + j < d.length; j += 4) { const a = Math.abs(d[i + j]); if (a > mx) mx = a; }
      if (mx >= thr) { s0 = Math.max(0, (i / sr) - 0.02); break; }
    }
    for (let k = d.length - 1; k >= 0; k -= step) {
      let mx2 = 0;
      for (let m = 0; m < step && k - m >= 0; m += 4) { const a2 = Math.abs(d[k - m]); if (a2 > mx2) mx2 = a2; }
      if (mx2 >= thr) { s1 = Math.min(buf.duration, (k / sr) + 0.04); break; }
    }
    if (s1 - s0 < 0.6) { s0 = 0; s1 = buf.duration; }
    return { offset: s0, dur: s1 - s0 };
  }

  // Xuất WAV đã tự cắt sạch khoảng lặng đầu/đuôi
  function abToCleanWavBytes(ab, maxSec) {
    const rng = getActiveRange(ab);
    const sr = 44100, inSr = ab.sampleRate, chC = Math.min(2, ab.numberOfChannels);
    const startIdx = Math.floor(rng.offset * inSr);
    const availIn = Math.max(1, Math.floor(rng.dur * inSr));
    const maxIn = maxSec ? Math.min(availIn, Math.floor(maxSec * inSr)) : availIn;
    const ratio = inSr / sr, outLen = Math.max(1, Math.floor(maxIn / ratio));
    const chans = [], fade = Math.min(Math.floor(sr * 0.015), Math.floor(outLen / 4));
    let peak = 0.001;

    for (let c = 0; c < chC; c++) {
      const sd = ab.getChannelData(c), out = new Float32Array(outLen);
      for (let i = 0; i < outLen; i++) {
        const pos = startIdx + i * ratio;
        const idx = Math.min(ab.length - 1, Math.floor(pos)), frac = pos - idx, nxt = Math.min(ab.length - 1, idx + 1);
        let v = sd[idx] * (1 - frac) + sd[nxt] * frac;
        if (i < fade) v *= (i / fade);
        else if (i > outLen - fade) v *= ((outLen - i) / fade);
        out[i] = v;
        const av = Math.abs(v); if (av > peak) peak = av;
      }
      chans.push(out);
    }
    const norm = Math.min(2.0, 0.89 / peak), db = outLen * chC * 2, buf = new ArrayBuffer(44 + db), vw = new DataView(buf);
    const ws = (off, str) => { for (let i = 0; i < str.length; i++) vw.setUint8(off + i, str.charCodeAt(i)); };
    ws(0, 'RIFF'); vw.setUint32(4, 36 + db, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    vw.setUint32(16, 16, true); vw.setUint16(20, 1, true); vw.setUint16(22, chC, true);
    vw.setUint32(24, sr, true); vw.setUint32(28, sr * chC * 2, true); vw.setUint16(32, chC * 2, true);
    vw.setUint16(34, 16, true); ws(36, 'data'); vw.setUint32(40, db, true);
    let off = 44;
    for (let k = 0; k < outLen; k++) {
      for (let m = 0; m < chC; m++) {
        const s = Math.max(-1, Math.min(1, chans[m][k] * norm));
        vw.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        off += 2;
      }
    }
    return { bytes: new Uint8Array(buf), durationSec: Number((outLen / sr).toFixed(2)) };
  }

  function addCinemaSfx(off, kind, tAt, vol) {
    if (!kind || kind === 'none') return;
    const sr = off.sampleRate, g = off.createGain();
    g.connect(off.destination);
    if (kind === 'boom' || kind === 'boom-slam') {
      const o = off.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(140, tAt); o.frequency.exponentialRampToValueAtTime(35, tAt + 0.48);
      g.gain.setValueAtTime(0.001, tAt); g.gain.linearRampToValueAtTime(vol, tAt + 0.02); g.gain.exponentialRampToValueAtTime(0.001, tAt + 0.52);
      o.connect(g); o.start(tAt); o.stop(tAt + 0.55); return;
    }
    if (kind === 'braam') {
      const fqs = [55, 110, 165];
      g.gain.setValueAtTime(0.001, tAt); g.gain.linearRampToValueAtTime(vol * 0.55, tAt + 0.12);
      g.gain.setValueAtTime(vol * 0.55, tAt + 0.9); g.gain.exponentialRampToValueAtTime(0.001, tAt + 1.45);
      const fl = off.createBiquadFilter(); fl.type = 'lowpass';
      fl.frequency.setValueAtTime(650, tAt); fl.frequency.linearRampToValueAtTime(220, tAt + 1.4); fl.connect(g);
      fqs.forEach(fq => { const ob = off.createOscillator(); ob.type = 'sawtooth'; ob.frequency.setValueAtTime(fq, tAt); ob.connect(fl); ob.start(tAt); ob.stop(tAt + 1.5); });
      return;
    }
    if (kind === 'vinyl') {
      const ov = off.createOscillator(); ov.type = 'triangle';
      ov.frequency.setValueAtTime(420, tAt); ov.frequency.exponentialRampToValueAtTime(48, tAt + 0.36);
      g.gain.setValueAtTime(vol * 0.7, tAt); g.gain.exponentialRampToValueAtTime(0.001, tAt + 0.38);
      ov.connect(g); ov.start(tAt); ov.stop(tAt + 0.4); return;
    }
    if (kind === 'sparkle' || kind === 'sparkle-chime') {
      const fs = [1046.5, 1318.5, 1568, 2093];
      g.gain.setValueAtTime(vol * 0.45, tAt); g.gain.exponentialRampToValueAtTime(0.001, tAt + 0.65);
      fs.forEach((fq, i) => { const oc = off.createOscillator(); oc.type = 'sine'; oc.frequency.setValueAtTime(fq, tAt + i * 0.045); oc.connect(g); oc.start(tAt + i * 0.045); oc.stop(tAt + 0.68); });
      return;
    }
    const dur = (kind === 'riser' || kind === 'curiosity-riser') ? 0.65 : 0.42;
    const len = Math.floor(sr * dur), nb = off.createBuffer(1, len, sr), nd = nb.getChannelData(0);
    for (let j = 0; j < len; j++) nd[j] = Math.random() * 2 - 1;
    const ns = off.createBufferSource(); ns.buffer = nb;
    const flt = off.createBiquadFilter(); flt.type = 'bandpass'; flt.Q.value = 2.2;
    if (kind === 'riser' || kind === 'curiosity-riser') {
      flt.frequency.setValueAtTime(260, tAt); flt.frequency.exponentialRampToValueAtTime(2300, tAt + dur);
      g.gain.setValueAtTime(0.001, tAt); g.gain.linearRampToValueAtTime(vol * 0.65, tAt + dur - 0.06); g.gain.exponentialRampToValueAtTime(0.001, tAt + dur);
      const o2 = off.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(220, tAt); o2.frequency.exponentialRampToValueAtTime(820, tAt + dur - 0.04);
      o2.connect(g); o2.start(tAt); o2.stop(tAt + dur);
    } else {
      flt.frequency.setValueAtTime(350, tAt); flt.frequency.exponentialRampToValueAtTime(1900, tAt + dur * 0.45); flt.frequency.exponentialRampToValueAtTime(320, tAt + dur);
      g.gain.setValueAtTime(0.001, tAt); g.gain.linearRampToValueAtTime(vol * 0.7, tAt + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.001, tAt + dur);
    }
    ns.connect(flt); flt.connect(g); ns.start(tAt); ns.stop(tAt + dur + 0.02);
  }

  async function loadAllVault() {
    try {
      if (!catalog) {
        const res = await fetch('./audio/catalog.json?_t=' + Date.now());
        if (res.ok) catalog = await res.json();
      }
    } catch {}
    vaultItems = await dbGetAll();
    renderVaultList();
  }

  function getCombinedTracks(includeHidden = false) {
    const all = [];
    if (catalog && Array.isArray(catalog.tracks)) {
      for (const t of catalog.tracks) {
        if (!includeHidden && hiddenIds.includes(t.id)) continue;
        all.push({ id: t.id, file: t.file, role: t.role || 'bgm', title: t.title, mood: t.mood || [], bpm: t.bpm || 120, durationSec: t.durationSec || 5, notes: t.notes || '', source: 'github' });
      }
    }
    for (const v of vaultItems) {
      all.push({ id: v.id, role: v.role || 'bgm', title: v.title, mood: [], bpm: 120, durationSec: v.durationSec || 10, notes: v.notes || '', source: v.source || 'local', wavBuffer: v.wavBuffer });
    }
    return all;
  }

  async function loadTrackBuf(tr, ac) {
    if (bufCache[tr.id]) return bufCache[tr.id];
    if (tr.wavBuffer) {
      const b1 = await decodeSafe(ac, tr.wavBuffer);
      bufCache[tr.id] = b1; return b1;
    }
    let base = (catalog && catalog.basePath) ? catalog.basePath : './audio/';
    if (!base.endsWith('/')) base += '/';
    const r = await fetch(base + tr.file);
    if (!r.ok) throw new Error('Không tải được ' + tr.file);
    const b2 = await decodeSafe(ac, await r.arrayBuffer());
    bufCache[tr.id] = b2; return b2;
  }

  async function previewItem(item) {
    stopPlayNow();
    const c = ensurePlayAc();
    if (item.builtin) {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const dur = item.builtin === 'braam' ? 1.55 : 0.75;
      const off = new OAC(2, Math.ceil(dur * 44100), 44100);
      addCinemaSfx(off, item.builtin, 0.02, 0.8);
      const rb = await renderOffline(off);
      const s1 = c.createBufferSource(); s1.buffer = rb; s1.connect(c.destination); s1.start();
      playSrc = s1; setSt('🔊 Đang nghe thử: ' + item.title); return;
    }
    setSt('⏳ Đang mở: ' + item.title + '...');
    const buf = await loadTrackBuf(item, c);
    const rng = getActiveRange(buf);
    const s2 = c.createBufferSource(); s2.buffer = buf; s2.connect(c.destination);
    s2.start(0, rng.offset, Math.min(rng.dur, 10));
    playSrc = s2;
    setSt(`🔊 Đang phát thử: ${item.title} (${rng.dur.toFixed(1)}s sạch khoảng lặng)`);
  }

  function renderVaultList() {
    const box = document.getElementById('kadVaultList'), cntEl = document.getElementById('kadCount'), rstEl = document.getElementById('kadRestoreHiddenBtn');
    if (!box) return;
    const all = getCombinedTracks(false);
    const sfxVis = BUILTIN_SFX.filter(s => !hiddenIds.includes(s.id));
    if (cntEl) cntEl.textContent = `(${all.length} bài + ${sfxVis.length} SFX)`;
    if (rstEl) {
      rstEl.style.display = hiddenIds.length ? 'inline-block' : 'none';
      rstEl.textContent = `↺ Khôi phục ${hiddenIds.length} bài đã ẩn`;
    }
    box.innerHTML = '';

    const mkRow = (it) => {
      const r = document.createElement('div');
      r.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 7px;border-radius:8px;background:#070b14;border:1px solid #1e293b;margin-bottom:4px;font-size:11px;';
      const left = document.createElement('div');
      left.style.cssText = 'flex:1;min-width:0;';
      const ic = it.role === 'hook' ? '🔥' : (it.role === 'sfx' ? '⚡' : '🎵');
      const tg = it.source === 'github' ? '[Kho gốc]' : (it.source === 'tiktok' ? '[TikTok]' : (it.source === 'iphone' ? '[iPhone]' : '[Rạp Phim]'));
      const nm = document.createElement('div');
      nm.textContent = `${ic} ${it.title}`;
      nm.style.cssText = 'font-weight:800;color:#fffdf7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      const nt = document.createElement('div');
      nt.textContent = `${tg} ${it.notes || ''}`;
      nt.style.cssText = 'font-size:10px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      left.appendChild(nm); left.appendChild(nt);

      const btns = document.createElement('div');
      btns.style.cssText = 'display:flex;gap:4px;flex-shrink:0;';
      const bp = document.createElement('button');
      bp.type = 'button'; bp.textContent = '▶';
      bp.style.cssText = 'width:auto;margin:0;padding:4px 8px;border-radius:99px;background:#0284c7;color:#fff;border:0;font-size:10.5px;font-weight:900;cursor:pointer;';
      bp.onclick = () => previewItem(it).catch(e => setSt('❌ ' + e.message));
      btns.appendChild(bp);

      const bd = document.createElement('button');
      bd.type = 'button'; bd.textContent = '✕';
      bd.title = 'Xóa âm thanh này khỏi Kho';
      bd.style.cssText = 'width:auto;margin:0;padding:4px 7px;border-radius:99px;background:#7f1d1d;color:#fca5a5;border:0;font-size:10.5px;font-weight:900;cursor:pointer;';
      bd.onclick = async () => {
        stopPlayNow();
        if (it.source === 'tiktok' || it.source === 'iphone' || it.source === 'local') {
          await dbDel(it.id);
        } else {
          if (!hiddenIds.includes(it.id)) hiddenIds.push(it.id);
          saveHiddenIds();
        }
        delete bufCache[it.id];
        await loadAllVault();
        setSt(`🗑️ Đã bỏ "${it.title}" khỏi Kho.`);
      };
      btns.appendChild(bd);
      r.appendChild(left); r.appendChild(btns);
      return r;
    };

    all.forEach(it => box.appendChild(mkRow(it)));
    sfxVis.forEach(it => box.appendChild(mkRow(it)));
  }

  function readApprovedStep6Script() {
    const divs = document.querySelectorAll('div, section');
    let s6Txt = '', approved = false;
    for (const el of divs) {
      const tx = el.textContent || '';
      if (tx.indexOf('BƯỚC 6') >= 0 && tx.indexOf('4. Kịch bản:') >= 0 && tx.length < 4000) {
        if (tx.indexOf('Đã duyệt') >= 0) {
          approved = true;
          const idx4 = tx.indexOf('4. Kịch bản:');
          const idx5 = tx.indexOf('5. Phong cách');
          s6Txt = tx.slice(idx4, idx5 > idx4 ? idx5 : idx4 + 800).split(' ').filter(Boolean).join(' ');
        }
        break;
      }
    }
    return { approved, text: s6Txt };
  }

  function readStep4Script() {
    const dish = (document.getElementById('dishGroundTruthInput')?.value || '').trim();
    const idea = (document.getElementById('bossIdeaInput')?.value || '').trim();
    const s6 = readApprovedStep6Script();
    let s4Txt = s6.text || '';
    if (!s4Txt) {
      const cards = document.querySelectorAll('.card, div, section');
      for (const el of cards) {
        const tx = el.textContent || '';
        if (tx.indexOf('BƯỚC 4') >= 0 && tx.length < 2500) {
          const tas = el.querySelectorAll('textarea');
          if (tas.length) {
            tas.forEach(ta => { if (ta.value.trim()) s4Txt += ' ' + ta.value.trim(); });
          } else {
            s4Txt = tx.split(' ').filter(Boolean).join(' ').slice(0, 700);
          }
          break;
        }
      }
    }
    const p = getPlan();
    let pTxt = '';
    if (p && p.length) {
      pTxt = p.map((s, k) => `Cảnh ${k + 1} [${Number(s.start || 0).toFixed(1)}->${(Number(s.start || 0) + Number(s.dur || 0)).toFixed(1)}s, spd ${Number(s.speed || 1).toFixed(1)}x${s.asmrOn ? ', ASMR' : ''}]: ${s.subTitle || s.caption || s.note || ''}`).join(' | ');
    }
    return { dish, idea, script4: s4Txt, planText: pTxt };
  }

  function getDesiredDur() {
    const dInp = document.getElementById('kadDurInp');
    const custom = dInp ? parseFloat(dInp.value) : NaN;
    if (isFinite(custom) && custom >= 6) return Math.min(90, custom);
    const p = getPlan();
    if (p && p.length) {
      const sum = p.reduce((a, s) => a + Number(s.dur || 0), 0);
      if (sum >= 6) return Math.min(90, Math.max(8, sum));
    }
    return 20;
  }

  function getMusicOnlyTracks(all) {
    const m = all.filter(t => t.role !== 'sfx');
    return m.length ? m : all;
  }

  function findTrack(pool, id) {
    return pool.find(t => t.id === id) || pool[0];
  }

  function normalizeSegs(rawSegs, musicPool, totalDur) {
    const out = [], p = getPlan();
    let curT = 0;
    for (let i = 0; i < rawSegs.length; i++) {
      const rs = rawSegs[i]; if (!rs) continue;
      const tr = findTrack(musicPool, rs.trackId);
      let wantEnd = Number(rs.endSec);
      if (!isFinite(wantEnd) || wantEnd <= curT + 1.6) {
        wantEnd = curT + (i === 0 ? 2.8 : Math.max(3.5, (totalDur - curT) / Math.max(1, rawSegs.length - i)));
      }
      if (i === 0 && p && p[0] && Number(p[0].dur) >= 1.6) wantEnd = Math.min(5.5, Number(p[0].dur));
      if (p && p.length > 1 && i > 0 && i < rawSegs.length - 1) {
        let bestCut = wantEnd, bestD = 1.2;
        for (let k = 1; k < p.length; k++) {
          const cs = Number(p[k].start || 0), df = Math.abs(cs - wantEnd);
          if (df < bestD && cs > curT + 2.0 && cs < totalDur - 2.2) { bestD = df; bestCut = cs; }
        }
        wantEnd = bestCut;
      }
      if (totalDur - wantEnd < 2.2) wantEnd = totalDur;
      out.push({
        track: tr,
        startSec: Number(curT.toFixed(2)),
        endSec: Number(Math.min(totalDur, wantEnd).toFixed(2)),
        bridgeAfter: rs.bridgeAfter || 'whoosh',
        note: rs.note || tr.title
      });
      curT = out[out.length - 1].endSec;
      if (curT >= totalDur - 0.1) break;
    }
    if (!out.length) out.push({ track: musicPool[0], startSec: 0, endSec: totalDur, bridgeAfter: 'none', note: musicPool[0].title });
    out[out.length - 1].endSec = Number(totalDur.toFixed(2));
    out[out.length - 1].bridgeAfter = 'none';
    return out;
  }

  function offlinePick(musicPool, ctxInfo, totalDur) {
    let hooks = musicPool.filter(t => t.role === 'hook');
    let bgms = musicPool.filter(t => t.role !== 'hook');
    if (!hooks.length) hooks = musicPool;
    if (!bgms.length) bgms = musicPool;
    const txt = (ctxInfo.dish + ' ' + ctxInfo.idea + ' ' + ctxInfo.script4).toLowerCase();
    const segs = [], hDur = 2.8;
    let h0 = hooks[0];
    if (txt.includes('trailer') || txt.includes('hoành tráng') || txt.includes('rạp')) h0 = hooks[2] || hooks[0];
    else if (txt.includes('lật kèo')) h0 = hooks[1] || hooks[0];
    segs.push({ trackId: h0.id, startSec: 0, endSec: hDur, bridgeAfter: 'boom', note: 'Mở đầu Hook' });
    const cnt = totalDur >= 22 ? 3 : (totalDur >= 14 ? 2 : 1), rem = totalDur - hDur, step = rem / cnt;
    for (let j = 0; j < cnt; j++) {
      const pk = bgms[(j + 2) % bgms.length] || bgms[0];
      segs.push({
        trackId: pk.id,
        startSec: hDur + j * step,
        endSec: j === cnt - 1 ? totalDur : (hDur + (j + 1) * step),
        bridgeAfter: j === cnt - 1 ? 'none' : (j % 2 === 0 ? 'riser' : 'sparkle'),
        note: 'Chặng ' + (j + 1)
      });
    }
    return { summary: `Phối tự động ${segs.length} bài liền mạch (không khoảng lặng).`, segments: segs };
  }

  async function aiPickFromVault(musicPool, totalDur) {
    const a = getApi(), keys = a?.getGeminiKeys ? a.getGeminiKeys() : [], ctxInfo = readStep4Script();
    if (!keys.length) return offlinePick(musicPool, ctxInfo, totalDur);
    const menu = musicPool.map(t => ({ id: t.id, role: t.role, title: t.title, mood: t.mood, notes: t.notes }));
    const sfxAvail = BUILTIN_SFX.filter(s => !hiddenIds.includes(s.id)).map(s => s.builtin);
    const prompt = `Bạn là Đạo Diễn Âm Thanh phim ngắn. Hãy tự do chọn các bài nhạc trong KHO NHẠC để bù hợp lý vào từng cảnh theo kịch bản (TUYỆT ĐỐI liền mạch không có khoảng lặng)!
Tổng thời lượng: ${totalDur.toFixed(1)}s. Sản phẩm: "${ctxInfo.dish}". Ý tưởng: "${ctxInfo.idea}". Kịch bản: "${ctxInfo.script4}". ${ctxInfo.planText ? 'Chi tiết cảnh: ' + ctxInfo.planText + '. ' : ''}
Kho bài nhạc (chỉ chọn trackId từ danh sách này): ${JSON.stringify(menu)}.
SFX cầu nối được phép đặt giữa các đoạn: ${sfxAvail.join('|')}|none.
Trả JSON thuần: {"summary":"tóm tắt cách bù nhạc","segments":[{"trackId":"...","startSec":0,"endSec":2.8,"bridgeAfter":"boom","note":"..."}]}`;
    const models = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
    for (const model of models) {
      for (const k of keys) {
        try {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(k)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7, responseMimeType: 'application/json' } })
          });
          if (!r.ok) continue;
          const jd = await r.json(), raw = String(jd?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
          const i0 = raw.indexOf('{'), i1 = raw.lastIndexOf('}');
          const p = JSON.parse(i0 >= 0 && i1 > i0 ? raw.slice(i0, i1 + 1) : raw);
          if (p && Array.isArray(p.segments) && p.segments.length) return p;
        } catch {}
      }
    }
    return offlinePick(musicPool, ctxInfo, totalDur);
  }

  // MIX LIỀN MẠCH KHÔNG KHOẢNG LẶNG (Sửa lỗi NaN + cắt khoảng lặng từng nguồn + chồng crossfade)
  function scheduleSegContinuous(off, buf, tStart, tEnd, isFirst, isLast, totalDur) {
    const rng = getActiveRange(buf);
    const xfIn = isFirst ? 0.04 : 0.42;
    const xfOut = isLast ? 0.35 : 0.42;
    const wStart = isFirst ? 0 : Math.max(0, tStart - 0.21);
    const wEnd = isLast ? totalDur : Math.min(totalDur, tEnd + 0.21);
    const segDur = Math.max(0.6, rng.dur);
    const lxf = Math.min(0.32, segDur * 0.28);
    let pos = wStart;

    while (pos < wEnd - 0.02) {
      const isHead = pos === wStart;
      const rem = wEnd - pos;
      const playLen = Math.min(segDur, rem + (rem > segDur ? lxf : 0));
      const endAt = Math.min(wEnd, pos + playLen);
      const isTail = endAt >= wEnd - 0.02;
      const fi = isHead ? Math.min(xfIn, playLen * 0.4) : Math.min(lxf, playLen * 0.4);
      const fo = isTail ? Math.min(xfOut, playLen * 0.4) : Math.min(lxf, playLen * 0.4);

      const g = off.createGain();
      g.gain.setValueAtTime(0.001, pos);
      g.gain.linearRampToValueAtTime(0.95, pos + fi);
      g.gain.setValueAtTime(0.95, Math.max(pos + fi, endAt - fo));
      g.gain.linearRampToValueAtTime(0.001, endAt);

      const s = off.createBufferSource();
      s.buffer = buf;
      s.connect(g);
      g.connect(off.destination);
      s.start(pos, rng.offset, Math.min(segDur, endAt - pos + 0.02));
      if (isTail) break;
      pos += Math.max(0.25, segDur - lxf);
    }
  }

  function clickChotNhacBtn() {
    return new Promise((resolve) => {
      let tries = 0;
      const tmr = setInterval(() => {
        tries++;
        const sec = document.getElementById('musicMasterSection') || document.body;
        let hit = null;
        for (const b of sec.querySelectorAll('button')) {
          if ((b.textContent || '').includes('Chốt Đoạn Nhạc') && !b.disabled) { hit = b; break; }
        }
        if (hit) { clearInterval(tmr); try { hit.click(); } catch {} resolve(true); return; }
        if (tries >= 18) { clearInterval(tmr); resolve(false); }
      }, 250);
    });
  }

  async function composeAndLoadIntoStep3(existingSegs) {
    await loadAllVault();
    const all = getCombinedTracks(false);
    const musicPool = getMusicOnlyTracks(all);
    if (!musicPool.length) throw new Error('Kho đang không còn bài nhạc nào (hãy bấm Khôi phục hoặc thêm bài mới)!');
    const totalDur = getDesiredDur();
    let segs = existingSegs, summary = '';
    if (!segs) {
      const pick = await aiPickFromVault(musicPool, totalDur);
      segs = normalizeSegs(pick.segments, musicPool, totalDur);
      summary = pick.summary || '';
    } else {
      segs = normalizeSegs(segs, musicPool, totalDur);
      summary = curMix ? curMix.summary : '';
    }

    const sr = 44100, tmpAc = ensurePlayAc(), bufs = [];
    for (const sg of segs) bufs.push(await loadTrackBuf(sg.track, tmpAc));

    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(2, Math.ceil(totalDur * sr), sr);

    for (let j = 0; j < segs.length; j++) {
      const sg = segs[j];
      scheduleSegContinuous(off, bufs[j], sg.startSec, sg.endSec, j === 0, j === segs.length - 1, totalDur);
      if (j < segs.length - 1 && sg.bridgeAfter && sg.bridgeAfter !== 'none') {
        addCinemaSfx(off, sg.bridgeAfter, Math.max(0.1, sg.endSec - 0.28), 0.52);
      }
    }

    const p = getPlan();
    if (p && p.length > 1) {
      for (let k = 1; k < p.length; k++) {
        const stT = Number(p[k].start || 0);
        const near = segs.some((x, idx) => idx < segs.length - 1 && Math.abs(x.endSec - stT) < 0.5);
        if (!near && stT > 0.8 && stT < totalDur - 0.5) {
          addCinemaSfx(off, k % 2 === 0 ? 'sparkle' : 'whoosh', stT - 0.08, 0.22);
        }
      }
    }

    const rendered = await renderOffline(off);
    const wv = abToCleanWavBytes(rendered, 0);
    const inp = document.querySelector('#musicMasterSection input[type="file"]');
    if (!inp) throw new Error('Không thấy ô nạp nhạc Bước 3!');

    const dt = new DataTransfer();
    dt.items.add(new File([wv.bytes], `ai_mix_${segs.length}bai_${totalDur.toFixed(0)}s.wav`, { type: 'audio/wav' }));
    inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true }));

    curMix = { segments: segs, totalDur, hookDur: segs[0].endSec, summary };
    setSt(`⏳ Đang tự Chốt Đoạn Nhạc (${totalDur.toFixed(1)}s) để mở khóa Bước 6...`);
    const chotOk = await clickChotNhacBtn();
    const infoEl = document.getElementById('kadMixSummary');
    if (infoEl) {
      infoEl.style.display = 'block';
      infoEl.textContent = `🎬 Đã bù liền mạch ${segs.length} bài (${totalDur.toFixed(1)}s, sạch khoảng lặng): ${summary}`;
    }
    setSt(chotOk ? '✅ Đã phối liền mạch & Chốt nhạc xong — Bước 6 đã sẵn sàng bấm!' : '✅ Đã nạp nhạc — bấm Chốt Đoạn Nhạc nếu Bước 6 chưa mở.');
    return curMix;
  }

  function checkAutoTriggerAfterStep4() {
    if (busy || !autoVaultOn) return;
    const s6 = readApprovedStep6Script();
    if (!s6.approved || !s6.text || s6.text === lastScriptSig) return;
    lastScriptSig = s6.text;
    busy = true;
    setSt('🤖 Bước 4 vừa ra kịch bản — đang tự phối Kho (cắt sạch khoảng lặng) & chốt nhạc...');
    composeAndLoadIntoStep3(null).then((m) => {
      busy = false;
      window.KEO_ASSISTANT?.notify?.('🎵 Đã tự phối & Chốt nhạc Bước 3!', `${m.segments.length} bài liền mạch (${m.totalDur.toFixed(1)}s) — Bước 6 đã mở khóa!`, { durationMs: 4200 });
    }).catch((e) => {
      busy = false;
      setSt('❌ Tự phối nhạc lỗi: ' + e.message);
    });
  }

  async function addFromTiktok() {
    const inp = document.getElementById('kadTkInp'), nm = document.getElementById('kadNameInp'), rl = document.getElementById('kadRoleSel'), nt = document.getElementById('kadNoteInp');
    const u = inp ? inp.value.trim() : '';
    if (!u) { setSt('⚠️ Hãy dán link TikTok!'); return; }
    ensurePlayAc();
    setSt('⏳ Đang tải & cắt sạch khoảng lặng nhạc TikTok...');
    try {
      const r = await fetch('https://www.tikwm.com/api/?url=' + encodeURIComponent(u) + '&hd=1');
      const j = await r.json();
      const mu = j?.data?.music || j?.data?.play || '';
      if (!mu) throw new Error('Không bóc được link TikTok này.');
      const mr = await fetch(mu);
      if (!mr.ok) throw new Error('Lỗi tải HTTP ' + mr.status);
      const buf = await decodeSafe(ensurePlayAc(), await mr.arrayBuffer());
      const wv = abToCleanWavBytes(buf, 40);
      const title = (nm && nm.value.trim()) || (j.data.music_info && j.data.music_info.title) || (j.data.title || 'Nhạc TikTok').slice(0, 36);
      await dbPut({ id: 'tk_' + Date.now().toString(36), title, role: rl ? rl.value : 'bgm', notes: nt ? nt.value.trim() : 'Nhạc TikTok thêm tay', source: 'tiktok', durationSec: wv.durationSec, wavBuffer: wv.bytes.buffer, createdAt: Date.now() });
      if (inp) inp.value = ''; if (nm) nm.value = ''; if (nt) nt.value = '';
      await loadAllVault();
      setSt(`✅ Đã cắt sạch khoảng lặng & lưu "${title}" (${wv.durationSec}s) vào Kho!`);
    } catch (e) { setSt('❌ ' + e.message); }
  }

  function stripExt(n) {
    const pts = String(n || 'Nhạc iPhone').split('.');
    if (pts.length > 1) pts.pop();
    return pts.join('.').slice(0, 36) || 'Nhạc iPhone';
  }

  async function addFromIphone(file) {
    if (!file) return;
    const nm = document.getElementById('kadNameInp'), rl = document.getElementById('kadRoleSel'), nt = document.getElementById('kadNoteInp');
    ensurePlayAc();
    setSt('⏳ Đang giải mã & cắt sạch khoảng lặng file iPhone...');
    try {
      const buf = await decodeSafe(ensurePlayAc(), await file.arrayBuffer());
      const wv = abToCleanWavBytes(buf, 40);
      const title = (nm && nm.value.trim()) || stripExt(file.name);
      await dbPut({ id: 'ip_' + Date.now().toString(36), title, role: rl ? rl.value : 'bgm', notes: nt ? nt.value.trim() : 'Nhạc iPhone thêm tay', source: 'iphone', durationSec: wv.durationSec, wavBuffer: wv.bytes.buffer, createdAt: Date.now() });
      if (nm) nm.value = ''; if (nt) nt.value = '';
      await loadAllVault();
      setSt(`✅ Đã cắt sạch khoảng lặng & lưu "${title}" (${wv.durationSec}s) vào Kho!`);
    } catch (e) { setSt('❌ ' + e.message); }
  }

  function ensureUi() {
    const sec = document.getElementById('musicMasterSection');
    if (!sec || document.getElementById('keoAudioDirBox')) return;
    const box = document.createElement('div');
    box.id = 'keoAudioDirBox';
    box.style.cssText = 'margin:10px 0;padding:10px 12px;border-radius:14px;background:linear-gradient(135deg,#160d1e,#0b1120);border:2px solid #38bdf8;color:#fffdf7;font-size:12px;';
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
        <b style="color:#7dd3fc;">🎵 Kho Âm Thanh Đa Nguồn <span id="kadCount" style="color:#f5ee9e;font-size:11px;"></span></b>
        <div style="display:flex;gap:5px;align-items:center;">
          <span style="font-size:12px;">⏱️</span>
          <input id="kadDurInp" type="number" min="6" max="90" placeholder="Giây (vd 20)" style="width:82px;margin:0;padding:4px 6px;border-radius:99px;background:#070b14;color:#f5ee9e;border:1px solid #475569;font-size:11px;font-weight:800;text-align:center;" />
          <button type="button" id="kadMixNowBtn" style="width:auto;margin:0;padding:4px 9px;border-radius:99px;background:#059669;color:#fff;border:0;font-size:10.5px;font-weight:900;cursor:pointer;">🎚️ Phối &amp; Chốt</button>
          <button type="button" id="kadStopBtn" style="width:auto;margin:0;padding:4px 9px;border-radius:99px;background:#334155;color:#fff;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">⏹️ Dừng</button>
        </div>
      </div>
      <label style="display:flex;align-items:flex-start;gap:6px;margin:0 0 8px;padding:6px 8px;border-radius:9px;background:#0b1120;border:1px solid #0284c7;font-size:11px;color:#e2e8f0;cursor:pointer;">
        <input type="checkbox" id="kadAutoChk" ${autoVaultOn ? 'checked' : ''} style="width:15px;height:15px;margin:1px 0 0;accent-color:#10b981;flex-shrink:0;" />
        <span>Khi Bước 4 ra kịch bản xong: tự phối liền mạch (không khoảng lặng) từ Kho &amp; tự Chốt Đoạn Nhạc để mở khóa Bước 6!</span>
      </label>
      <div style="background:#070b14;border:1px dashed #475569;border-radius:10px;padding:7px;margin-bottom:8px;">
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:5px;">
          <input id="kadNameInp" placeholder="Tên bài (bỏ trống tự lấy)..." style="flex:1;min-width:120px;margin:0;padding:6px 8px;border-radius:8px;background:#11192b;color:#fff;border:1px solid #334155;font-size:12px;" />
          <select id="kadRoleSel" style="width:auto;margin:0;padding:6px 7px;border-radius:8px;background:#11192b;color:#f5ee9e;border:1px solid #334155;font-size:11.5px;">
            <option value="bgm">🎵 Nhạc Nền</option>
            <option value="hook">🔥 Nhạc Hook</option>
            <option value="sfx">⚡ Hiệu ứng</option>
          </select>
        </div>
        <input id="kadNoteInp" placeholder="Ghi chú mood cho AI (vd: chill spa, remix sang)..." style="width:100%;margin:0 0 5px;padding:6px 8px;border-radius:8px;background:#11192b;color:#cbd5e1;border:1px solid #334155;font-size:11.5px;" />
        <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
          <input id="kadTkInp" placeholder="Dán link TikTok..." style="flex:1;min-width:130px;margin:0;padding:6px 8px;border-radius:8px;background:#11192b;color:#fff;border:1px solid #334155;font-size:12px;" />
          <button type="button" id="kadAddTkBtn" style="width:auto;margin:0;padding:6px 10px;border-radius:8px;background:#db2777;color:#fff;border:0;font-size:11px;font-weight:900;cursor:pointer;">➕ Thêm TikTok</button>
          <label style="margin:0;padding:6px 10px;border-radius:8px;background:#0284c7;color:#fff;font-size:11px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;">📁 Thêm iPhone<input type="file" id="kadIpInp" accept="audio/*,video/*" style="display:none;" /></label>
        </div>
      </div>
      <div id="kadVaultList" style="max-height:185px;overflow-y:auto;padding-right:2px;margin-bottom:6px;"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
        <div id="kadStatus" style="font-size:11px;color:#7dd3fc;flex:1;">Bấm ✕ để bỏ bài không thích — tự động cắt sạch khoảng lặng mọi bài!</div>
        <button type="button" id="kadRestoreHiddenBtn" style="display:none;width:auto;margin:0;padding:3px 8px;border-radius:99px;background:#1e293b;color:#f5ee9e;border:1px solid #475569;font-size:10px;font-weight:800;cursor:pointer;"></button>
      </div>
      <div id="kadMixSummary" style="display:none;margin-top:6px;padding:6px 8px;border-radius:8px;background:#064e3b;color:#a7f3d0;font-size:11px;"></div>`;

    const trimBox = document.getElementById('audioTrimBox');
    if (trimBox && trimBox.parentNode) trimBox.parentNode.insertBefore(box, trimBox);
    else sec.appendChild(box);

    const dInp = document.getElementById('kadDurInp');
    try { dInp.value = localStorage.getItem(DUR_KEY) || ''; } catch {}
    dInp.onchange = () => { try { localStorage.setItem(DUR_KEY, dInp.value.trim()); } catch {} };
    document.getElementById('kadStopBtn').onclick = stopPlayNow;
    document.getElementById('kadAutoChk').onchange = (e) => { autoVaultOn = e.target.checked; try { localStorage.setItem(AUTO_KEY, autoVaultOn ? '1' : '0'); } catch {} };
    document.getElementById('kadAddTkBtn').onclick = addFromTiktok;
    document.getElementById('kadIpInp').onchange = (ev) => { const f = ev.target.files?.[0]; if (f) addFromIphone(f); ev.target.value = ''; };
    document.getElementById('kadMixNowBtn').onclick = () => {
      if (busy) return;
      ensurePlayAc(); busy = true;
      setSt('🤖 Đang phối liền mạch từ Kho & Chốt nhạc...');
      composeAndLoadIntoStep3(null).then(() => { busy = false; }).catch(e => { busy = false; setSt('❌ ' + e.message); });
    };
    document.getElementById('kadRestoreHiddenBtn').onclick = () => {
      hiddenIds = []; saveHiddenIds(); loadAllVault();
      setSt('✅ Đã khôi phục lại toàn bộ bài gốc & SFX!');
    };
    loadAllVault();
  }

  function boot() {
    ensureUi();
    setInterval(() => {
      ensureUi();
      checkAutoTriggerAfterStep4();
    }, 900);

    if (window.KEO_ASSISTANT?.registerTool) {
      window.KEO_ASSISTANT.registerTool(
        { name: 'ai_compose_from_audio_vault', description: 'Đọc kịch bản hiện có và tự chọn nhạc từ Kho Âm Thanh Đa Nguồn (./audio/ + TikTok + iPhone + SFX) phối liền mạch không khoảng lặng rồi Chốt Đoạn Nhạc.', parameters: { type: 'OBJECT', properties: {} } },
        async () => { const m = await composeAndLoadIntoStep3(null); return { ok: !!m, summary: m.summary, tracksCount: m.segments.length }; }
      );
    }
  }

  window.AUDIO_VAULT_DIRECTOR = {
    composeNow: () => composeAndLoadIntoStep3(null),
    reloadVault: loadAllVault
  };

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else boot();
})();