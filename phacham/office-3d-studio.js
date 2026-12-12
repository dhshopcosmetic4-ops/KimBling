/* office-3d-studio.js V4 — True Sequential Living 3D Office • Step-Lock Enforcement • On-Canvas Interactive Bubble Form • 90° Camera & Agent Follow */
(function () {
  'use strict';

  const THEME_KEY = 'catamthanh_o3d_theme';
  const SND_KEY = 'catamthanh_o3d_snd';
  const AUTO1_KEY = 'catamthanh_o3d_auto1';

  const STEP_ORDER = ['idea', 'video', 'audio', 'editor', 'preview', 'export'];
  const STEP_LABELS = {
    idea: '💡 1. Ý Tưởng', video: '🎬 2. Video Thô', audio: '🎵 3. Âm Nhạc',
    editor: '🤖 4. B4-6 Editor', preview: '🎨 5. B7 Preview', export: '💾 6. B8 Xuất'
  };
  const STEP_AGENT = { idea: 'idea', video: 'video', audio: 'audio', editor: 'editor', preview: 'prev', export: 'exp' };

  const ROOMS = [
    { key: 'boss',    tab: 'settings', label: '👑 Sếp & Kẹo',     x: -10, z: -8.5, w: 11, d: 8,  col: 0x38bdf8, hex: '#38BDF8', door: [-10, -3.5], seat: [-10, -9.2] },
    { key: 'qc',      tab: 'review',   label: '🛡️ Kẹo QC',        x: 10,  z: -8.5, w: 11, d: 8,  col: 0xf59e0b, hex: '#F59E0B', door: [10, -3.5],  seat: [10, -9.2] },
    { key: 'idea',    tab: 'step2',    label: '💡 B2: Ý Tưởng',   x: -12, z: 2.0,  w: 8,  d: 7,  col: 0xf472b6, hex: '#F472B6', door: [-8.5, 2.0], seat: [-12.5, 2.0] },
    { key: 'video',   tab: 'step1',    label: '🎬 B1: Video Thô', x: 0,   z: 2.0,  w: 8.5,d: 7,  col: 0x0ea5e9, hex: '#0EA5E9', door: [0, -2.0],   seat: [0, 2.5] },
    { key: 'audio',   tab: 'step3',    label: '🎵 B3: Âm Thanh',  x: 12,  z: 2.0,  w: 8,  d: 7,  col: 0x10b981, hex: '#10B981', door: [8.5, 2.0],  seat: [12.5, 2.0] },
    { key: 'editor',  tab: 'step4',    label: '🤖 B4-6: Editor',  x: -10, z: 10.5, w: 11, d: 7,  col: 0xa855f7, hex: '#A855F7', door: [-10, 6.2],  seat: [-10, 10.8] },
    { key: 'preview', tab: 'review',   label: '🎨 B7: Preview',   x: 0,   z: 10.5, w: 7,  d: 7,  col: 0xff5ca8, hex: '#FF5CA8', door: [0, 6.2],    seat: [0, 10.8] },
    { key: 'export',  tab: 'export',   label: '💾 B8: Xuất/Chill',x: 10,  z: 10.5, w: 11, d: 7,  col: 0x22d3ee, hex: '#22D3EE', door: [10, 6.2],   seat: [10, 11.2] }
  ];

  const TABS = [
    ['idea', '💡 1. Ý Tưởng'], ['video', '🎬 2. Video'], ['audio', '🎵 3. Nhạc'], ['editor', '🤖 4. B4-6'],
    ['preview', '🎨 5. B7 Xem'], ['export', '💾 6. B8 Xuất'], ['boss', '👑 Sếp'], ['qc', '🛡️ Kẹo QC']
  ];

  let themeMode = 'neon', sndOn = true, auto1On = true, followCamOn = true;
  try { themeMode = localStorage.getItem(THEME_KEY) || 'neon'; } catch {}
  try { sndOn = localStorage.getItem(SND_KEY) !== '0'; } catch {}
  try { auto1On = localStorage.getItem(AUTO1_KEY) !== '0'; } catch {}

  let THREE = null, scene = null, camera = null, renderer = null, controls = null, raycaster = null;
  let rafId = null, openPopupTab = null, qcAlertData = null, activeRoomKey = null, activeBubbleStep = null;
  let pipeState = 'idle', pipeStartedAt = 0, pipeLogs = [], exportRunning = false, lastSnap = {}, lastB4ClickAt = 0;
  let camTargetPos = null, camTargetLook = null, followAgentId = null, followMode = '3rd', ac = null;
  let holoRings = [], serverLeds = [], ledTexture = null, ledCtx = null, roomLightEditor = null;
  let partyGroup = null, discoLight = null, isPartyMode = false, stepTimer = null, hideAgTm = null;
  let lastLedDraw = 0, prevAnimT = 0;
  const agents = {}, clickTargets = [], roomHudEls = {}, agentHudEls = {};

  function getApi() { return window.STUDIO_API || null; }
  function findRoom(k) { return ROOMS.find(r => r.key === k || r.tab === k); }
  function nowTime() { const d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => (n < 10 ? '0' : '') + n).join(':'); }
  function pushLog(tag, msg) {
    pipeLogs.unshift(`[${nowTime()}] [${tag}] ${msg}`);
    if (pipeLogs.length > 5) pipeLogs.length = 5;
    const f = document.getElementById('o3dFeed');
    if (f) f.innerHTML = pipeLogs.map(l => `<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${l.replace(/</g, '&lt;')}</div>`).join('');
  }
  function playChime(ok) {
    if (!sndOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!ac) ac = new AC(); if (ac.state === 'suspended') ac.resume().catch(() => {});
      const n = ac.currentTime;
      (ok ? [987.7, 1318.5] : [440, 349.2]).forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = ok ? 'sine' : 'triangle'; o.frequency.setValueAtTime(f, n + i * 0.09);
        g.gain.setValueAtTime(0.001, n + i * 0.09); g.gain.linearRampToValueAtTime(0.07, n + i * 0.09 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, n + i * 0.09 + 0.22);
        o.connect(g); g.connect(ac.destination); o.start(n + i * 0.09); o.stop(n + i * 0.09 + 0.24);
      });
    } catch {}
  }

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('Load fail ' + src));
      document.head.appendChild(s);
    });
  }

  function createHumanAgent(cfg) {
    const g = new THREE.Group();
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);

    const bodyRoot = new THREE.Group(); bodyRoot.position.y = 0.72; g.add(bodyRoot);
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: cfg.col, roughness: 0.45 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdfc4, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.6 });

    function makeLeg(side) {
      const lp = new THREE.Group(); lp.position.set(side * 0.14, 0, 0);
      const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.64, 10), pantsMat); lm.position.y = -0.32; lm.castShadow = true;
      const sm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), shoeMat); sm.position.set(0, -0.66, 0.04); sm.castShadow = true;
      lp.add(lm, sm); return lp;
    }
    const leftLeg = makeLeg(-1), rightLeg = makeLeg(1);
    bodyRoot.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.68, 12), shirtMat);
    torso.position.y = 0.34; torso.castShadow = true; bodyRoot.add(torso);

    function makeArm(side) {
      const ap = new THREE.Group(); ap.position.set(side * 0.30, 0.62, 0);
      const am = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.52, 8), shirtMat); am.position.y = -0.24; am.castShadow = true;
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat); hm.position.y = -0.52;
      ap.add(am, hm); return ap;
    }
    const leftArm = makeArm(-1), rightArm = makeArm(1);
    bodyRoot.add(leftArm, rightArm);

    const micMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xff5ca8, emissiveIntensity: 0.7 }));
    micMesh.position.set(0, -0.52, 0.10); micMesh.rotation.x = Math.PI / 3; micMesh.visible = false;
    leftArm.add(micMesh);

    const docMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.42), new THREE.MeshStandardMaterial({ color: 0xf5ee9e, emissive: 0xf59e0b, emissiveIntensity: 0.3 }));
    docMesh.position.set(0, 0.38, 0.38); docMesh.visible = false;
    bodyRoot.add(docMesh);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), skinMat); head.position.y = 0.90; head.castShadow = true;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat); hair.position.y = 0.92;
    bodyRoot.add(head, hair);

    const agentObj = {
      id: cfg.id, name: cfg.name, room: cfg.room, hex: cfg.hex,
      group: g, bodyRoot, leftLeg, rightLeg, leftArm, rightArm, docMesh, micMesh,
      wp: [], state: cfg.initState || 'sit', endState: cfg.initState || 'sit',
      msg: cfg.msg || '', bubble: '', bubbleUntil: 0,
      doc: false, singing: false, toasting: false,
      walkSpd: 3.4, x: cfg.x, z: cfg.z, rotY: 0, phase: Math.random() * 6
    };
    g.position.set(cfg.x, 0, cfg.z); scene.add(g);
    return agentObj;
  }

  function setAgentBubble(id, text, durationMs = 4200, isWarn = false) {
    const a = agents[id]; if (!a) return;
    a.bubble = text; a.bubbleUntil = Date.now() + durationMs; a.bubbleWarn = !!isWarn;
    a.msg = text;
  }

  function addDeskAndChair(x, z, rotY, accentCol, monitorsCount = 1) {
    const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = rotY;
    const wood = new THREE.MeshStandardMaterial({ color: 0xe2c799, roughness: 0.6 });
    const legM = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.5 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.2), wood); top.position.y = 0.85; top.castShadow = true; top.receiveShadow = true; grp.add(top);
    [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6), legM); leg.position.set(lx, 0.425, lz); grp.add(leg);
    });
    const scrMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: accentCol, emissiveIntensity: 0.55 });
    for (let i = 0; i < monitorsCount; i++) {
      const mx = monitorsCount === 1 ? 0 : (i - (monitorsCount - 1) / 2) * 0.95;
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.06), scrMat); mon.position.set(mx, 1.25, -0.35);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.1), legM); stand.position.set(mx, 0.98, -0.35);
      grp.add(mon, stand);
    }
    const chairM = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), chairM); seat.position.set(0, 0.48, 0.68);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.08), chairM); back.position.set(0, 0.82, 0.96);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 0.45, 8), legM); pole.position.set(0, 0.24, 0.68);
    grp.add(seat, back, pole); scene.add(grp);
  }

  function addPlant(x, z) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.45, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
    pot.position.set(x, 0.225, z); pot.castShadow = true;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), new THREE.MeshStandardMaterial({ color: themeMode === 'pastel' ? 0xf9a8d4 : 0x10b981, roughness: 0.7 }));
    crown.position.set(x, 0.78, z); crown.castShadow = true; scene.add(pot, crown);
  }

  function addGlassWall(x1, z1, x2, z2, h = 2.6) {
    const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, len), new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.22, roughness: 0.1 }));
    glass.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2); glass.rotation.y = ang;
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, len), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5 }));
    frameTop.position.set((x1 + x2) / 2, h, (z1 + z2) / 2); frameTop.rotation.y = ang;
    scene.add(glass, frameTop);
  }

  function build3DWorld() {
    while (scene.children.length) scene.remove(scene.children[0]);
    clickTargets.length = 0; holoRings = []; serverLeds = [];

    const isPastel = themeMode === 'pastel';
    scene.background = new THREE.Color(isPastel ? 0xfce7f3 : 0x0b1120);
    scene.add(new THREE.HemisphereLight(0xffffff, isPastel ? 0xf4a7bb : 0x1e293b, 0.98));
    const dir = new THREE.DirectionalLight(0xfffdf7, 0.92);
    dir.position.set(12, 28, 18); dir.castShadow = true; dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -22; dir.shadow.camera.right = 22; dir.shadow.camera.top = 20; dir.shadow.camera.bottom = -20;
    scene.add(dir);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.6, 28), new THREE.MeshStandardMaterial({ color: isPastel ? 0xfdf2f8 : 0x111827, roughness: 0.85 }));
    floor.position.set(0, -0.3, 1); floor.receiveShadow = true; scene.add(floor);
    const grid = new THREE.GridHelper(34, 34, isPastel ? 0xf9a8d4 : 0x1e293b, isPastel ? 0xfce7f3 : 0x0f172a);
    grid.position.set(0, 0.01, 1); scene.add(grid);

    const wallM = new THREE.MeshStandardMaterial({ color: isPastel ? 0xf5f3ff : 0x1e293b, roughness: 0.7 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 3.6, 0.4), wallM); backWall.position.set(0, 1.8, -12.8);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.6, 28), wallM); leftWall.position.set(-17.8, 1.8, 1);
    scene.add(backWall, leftWall);

    const ledCv = document.createElement('canvas'); ledCv.width = 512; ledCv.height = 192;
    ledCtx = ledCv.getContext('2d'); ledTexture = new THREE.CanvasTexture(ledCv);
    const ledBoard = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.5, 0.2), new THREE.MeshStandardMaterial({ map: ledTexture, emissive: 0x111827 }));
    ledBoard.position.set(-10, 2.2, -12.5); scene.add(ledBoard);

    ROOMS.forEach(r => {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.06, r.d), new THREE.MeshStandardMaterial({ color: isPastel ? 0xffffff : 0x162036, roughness: 0.6 }));
      pad.position.set(r.x, 0.03, r.z); pad.receiveShadow = true; pad.userData = { roomKey: r.key };
      scene.add(pad); clickTargets.push(pad);
      const border = new THREE.LineLoop(new THREE.EdgesGeometry(new THREE.BoxGeometry(r.w, 0.07, r.d)), new THREE.LineBasicMaterial({ color: r.col }));
      border.position.set(r.x, 0.035, r.z); scene.add(border);
    });

    addGlassWall(-4.2, -12.5, -4.2, -4.5); addGlassWall(4.2, -12.5, 4.2, -4.5);
    addGlassWall(-15.5, -4.5, -11.5, -4.5); addGlassWall(-8.5, -4.5, -4.5, -4.5);
    addGlassWall(4.5, -4.5, 8.5, -4.5); addGlassWall(11.5, -4.5, 15.5, -4.5);
    addGlassWall(-5.8, -1.5, -5.8, 5.5); addGlassWall(5.8, -1.5, 5.8, 5.5);
    addGlassWall(-4.2, 7.0, -4.2, 14.0); addGlassWall(4.2, 7.0, 4.2, 14.0);

    addDeskAndChair(-10, -10.0, 0, 0x38bdf8, 2);
    addDeskAndChair(10, -10.0, 0, 0xf59e0b, 1);
    addDeskAndChair(-12.5, 1.2, 0, 0xf472b6, 1);
    addDeskAndChair(0, 1.8, 0, 0x0ea5e9, 2);
    addDeskAndChair(12.5, 1.2, 0, 0x10b981, 2);
    addDeskAndChair(-10, 11.4, Math.PI, 0xa855f7, 3);
    addDeskAndChair(0, 11.4, Math.PI, 0xff5ca8, 1);

    roomLightEditor = new THREE.PointLight(0xff5ca8, 0.2, 12);
    roomLightEditor.position.set(-10, 4.2, 10.5); scene.add(roomLightEditor);

    const podBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.3, 24), new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0ea5e9, emissiveIntensity: 0.35 }));
    podBase.position.set(10, 0.18, 10.8); scene.add(podBase);
    [1.9, 1.35].forEach((rad, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: i === 0 ? 0x22d3ee : 0xff5ca8 }));
      ring.rotation.x = Math.PI / 2; ring.position.set(10, 0.4 + i * 0.25, 10.8); scene.add(ring); holoRings.push(ring);
    });

    // Bàn nhậu & Karaoke khi chưa có bài mới
    partyGroup = new THREE.Group(); partyGroup.position.set(10, 0, 10.8);
    const pTbl = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.10, 20), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.5 })); pTbl.position.y = 0.72;
    const pLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 0.72, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b })); pLeg.position.y = 0.36;
    const foodPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0xfef08a })); foodPlate.position.set(0, 0.80, 0);
    partyGroup.add(pTbl, pLeg, foodPlate);
    for (let c = 0; c < 6; c++) {
      const ang = (c / 6) * Math.PI * 2;
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8), new THREE.MeshStandardMaterial({ color: c % 2 === 0 ? 0x10b981 : 0xf59e0b }));
      can.position.set(Math.cos(ang) * 0.85, 0.88, Math.sin(ang) * 0.85); partyGroup.add(can);
    }
    const kCv = document.createElement('canvas'); kCv.width = 256; kCv.height = 128;
    const kc = kCv.getContext('2d'); kc.fillStyle = '#1e112a'; kc.fillRect(0, 0, 256, 128);
    kc.strokeStyle = '#ff5ca8'; kc.lineWidth = 6; kc.strokeRect(4, 4, 248, 120);
    kc.fillStyle = '#fde047'; kc.font = 'bold 28px sans-serif'; kc.textAlign = 'center'; kc.fillText('🎤 KARAOKE ♪', 128, 54);
    kc.fillStyle = '#7dd3fc'; kc.font = 'bold 20px sans-serif'; kc.fillText('CHỜ BÀI MỚI!', 128, 92);
    const kTv = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.7, 0.14), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(kCv), emissive: 0x3b0764, emissiveIntensity: 0.7 }));
    kTv.position.set(0, 2.2, 2.7);
    discoLight = new THREE.PointLight(0xff5ca8, 1.8, 11); discoLight.position.set(0, 3.6, 0);
    partyGroup.add(kTv, discoLight); partyGroup.visible = false; scene.add(partyGroup);

    const srvM = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });
    [[6.8, 9.0], [6.8, 12.2], [13.2, 9.0], [13.2, 12.2]].forEach(([sx, sz], si) => {
      const srv = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, 1.1), srvM); srv.position.set(sx, 1.3, sz); srv.castShadow = true; scene.add(srv);
      for (let l = 0; l < 4; l++) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.07, 0.08), new THREE.MeshBasicMaterial({ color: (si + l) % 2 === 0 ? 0x22d3ee : 0xff5ca8 }));
        led.position.set(sx, 0.6 + l * 0.45, sz + 0.56); scene.add(led); serverLeds.push(led);
      }
    });
    [[-15.2, -11.5], [15.2, -11.5], [-15.2, 4.5], [15.2, 4.5], [-15.2, 13.5], [5.0, 13.5]].forEach(([px, pz]) => addPlant(px, pz));

    const agDefs = {
      boss:   { id: 'boss',   name: 'Sếp',      room: 'boss',    x: -10,  z: -9.2, col: 0x38bdf8, hair: 0x1e293b, hex: '#38BDF8', initState: 'sit',  msg: 'Điều hành' },
      keo:    { id: 'keo',    name: 'Kẹo QC',   room: 'qc',      x: 10,   z: -9.2, col: 0xff5ca8, hair: 0x160d1e, hex: '#FF5CA8', initState: 'sit',  msg: 'Kiểm duyệt' },
      idea:   { id: 'idea',   name: 'Ý Tưởng',  room: 'idea',    x: -12.5,z: 2.0,  col: 0xf472b6, hair: 0x4a2c1d, hex: '#F472B6', initState: 'sit',  msg: 'Chờ SP' },
      video:  { id: 'video',  name: 'Video Thô',room: 'video',   x: 0,    z: 2.6,  col: 0x0ea5e9, hair: 0x0f172a, hex: '#0EA5E9', initState: 'sit',  msg: 'Chờ clip' },
      audio:  { id: 'audio',  name: 'Âm Thanh', room: 'audio',   x: 12.5, z: 2.0,  col: 0x10b981, hair: 0x1e293b, hex: '#10B981', initState: 'sit',  msg: 'Chờ nhạc' },
      editor: { id: 'editor', name: 'Editor',   room: 'editor',  x: -10,  z: 10.6, col: 0xa855f7, hair: 0x312e81, hex: '#A855F7', initState: 'sit',  msg: 'Chờ lệnh' },
      prev:   { id: 'prev',   name: 'Canva 2',  room: 'preview', x: 0,    z: 10.6, col: 0xfb7185, hair: 0x7c2d12, hex: '#FB7185', initState: 'sit',  msg: 'DNA V2' },
      exp:    { id: 'exp',    name: 'Xuất MP4', room: 'export',  x: 10,   z: 8.2,  col: 0x22d3ee, hair: 0x0f172a, hex: '#22D3EE', initState: 'idle', msg: 'Đợi xuất' }
    };
    for (const k in agDefs) agents[k] = createHumanAgent(agDefs[k]);
  }

  function corridorPath(fromKey, toKey, endSpot) {
    const r1 = findRoom(fromKey), r2 = findRoom(toKey);
    if (!r1 || !r2) return [endSpot];
    const pts = [r1.door];
    const cz1 = r1.z < -4 ? -3.2 : (r1.z < 5 ? -3.2 : 6.2), cz2 = r2.z < -4 ? -3.2 : (r2.z < 5 ? -3.2 : 6.2);
    pts.push([r1.door[0], cz1]);
    if (Math.abs(cz1 - cz2) > 1) { pts.push([5.0, cz1]); pts.push([5.0, cz2]); }
    pts.push([r2.door[0], cz2]); pts.push(r2.door); pts.push(endSpot || r2.seat);
    return pts;
  }

  function sendAgent(id, roomKey, spot, msg, opts = {}) {
    const a = agents[id]; if (!a) return;
    a.wp = corridorPath(a.room, roomKey, spot);
    a.room = roomKey; a.doc = !!opts.doc; a.singing = !!opts.singing; a.toasting = !!opts.toasting;
    a.endState = opts.endState || 'sit'; a.walkSpd = opts.spd || 3.4; a.msg = msg || a.msg;
    if (opts.bubble) setAgentBubble(id, opts.bubble, opts.bubbleMs || 4200, opts.warn);
  }

  function leavePartyToWork() {
    if (!isPartyMode) return;
    isPartyMode = false; if (partyGroup) partyGroup.visible = false;
    Object.values(agents).forEach(a => { a.singing = false; a.toasting = false; });
    [['idea', [-12.5, 2.0]], ['video', [0, 2.6]], ['audio', [12.5, 2.0]], ['editor', [-10, 10.6]], ['prev', [0, 10.6]]].forEach(([id, sp]) => {
      if (agents[id] && agents[id].room === 'export') sendAgent(id, id === 'prev' ? 'preview' : id, sp, 'Về bàn!', { endState: 'sit', spd: 4.5 });
    });
  }

  function enterPartyIdleMode() {
    if (isPartyMode || pipeState !== 'idle' || activeBubbleStep) return;
    isPartyMode = true; followAgentId = null; if (partyGroup) partyGroup.visible = true;
    ['idea', 'video', 'audio', 'editor', 'prev', 'exp'].forEach((id, idx) => {
      if (id === 'exp') sendAgent(id, 'export', [10.0, 12.7], '🎤 Hát Karaoke!', { singing: true, endState: 'sing', spd: 3.4 });
      else {
        const ang = (idx / 5) * Math.PI * 1.45 - Math.PI * 0.22;
        sendAgent(id, 'export', [10 + Math.cos(ang) * 2.1, 10.8 + Math.sin(ang) * 2.1], '🍻 Nhậu chờ bài!', { toasting: true, endState: 'toast', spd: 3.3 });
      }
    });
    pushLog('Văn Phòng', '🍻 Chưa có bài mới — team tụ tập nhậu & hát Karaoke ở phòng B8!');
  }

  function readLiveState() {
    let st = null; try { st = getApi()?.getStateSummary?.(); } catch {}
    const dish = (document.getElementById('dishGroundTruthInput')?.value || '').trim() || (st?.dishTruth || '');
    const vCnt = st?.videoCount || 0, hasAud = !!(st?.hasAudio), scCnt = st?.scenes?.length || 0, totDur = st?.totalDur || 0;
    let approved = false;
    for (const el of document.querySelectorAll('div,section')) {
      const t = el.textContent || '';
      if (t.indexOf('BƯỚC 6') >= 0 && t.indexOf('4. Kịch bản:') >= 0 && t.length < 4000) { approved = t.indexOf('Đã duyệt') >= 0; break; }
    }
    const b6 = findBtnByText('AI Siêu Editor'), b6Ready = !!(b6 && !b6.disabled);
    const exBtn = document.getElementById('exportFinalBtn'), exDis = !!(exBtn && exBtn.disabled);
    return { dish, vCnt, hasAud, approved, scCnt, totDur, b6Ready, exDis };
  }

  function getExpectedStepKey(s) {
    if (!s.dish) return 'idea';
    if (s.vCnt === 0) return 'video';
    if (!s.hasAud) return 'audio';
    if (s.scCnt === 0) return 'editor';
    return 'ready';
  }

  // ===== BONG BÓNG THAO TÁC RÚT GỌN TRỰC QUAN NGAY TRÊN NỀN 3D =====
  function renderBubbleForm(stepKey) {
    activeBubbleStep = stepKey;
    const wrap = document.getElementById('o3dCanvasWrap'); if (!wrap) return;
    let box = document.getElementById('o3dBubbleForm');
    if (!stepKey) { if (box) box.style.display = 'none'; return; }
    if (!box) {
      box = document.createElement('div'); box.id = 'o3dBubbleForm';
      box.style.cssText = 'position:absolute;left:8px;right:8px;bottom:8px;z-index:30;background:rgba(15,23,42,0.92);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:2px solid #f5ee9e;border-radius:14px;padding:9px 10px;color:#fffdf7;box-shadow:0 12px 28px rgba(0,0,0,0.75);font-size:12px;';
      wrap.appendChild(box);
    }
    const s = readLiveState();
    let html = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px;"><b style="color:#f5ee9e;font-size:12.5px;">💬 ${STEP_LABELS[stepKey] || 'Phòng'} — Thao tác nhanh</b><div style="display:flex;gap:4px;"><button type="button" id="o3dBubFullBtn" style="width:auto!important;margin:0;padding:3px 8px;border-radius:99px;background:#334155;color:#7dd3fc;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">⬇️ Chi tiết</button><button type="button" id="o3dBubCloseBtn" style="width:auto!important;margin:0;padding:3px 8px;border-radius:99px;background:#475569;color:#fff;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">✕</button></div></div>`;

    if (stepKey === 'idea') {
      html += `<input type="text" id="o3dDishInp" value="${String(s.dish || '').replace(/"/g, '&quot;')}" placeholder="Nhập tên món / ý tưởng video mới..." style="width:100%;box-sizing:border-box;padding:7px 9px;border-radius:8px;border:1px solid #ff5ca8;background:#070b14;color:#fff;font-size:14px;font-weight:700;margin-bottom:6px;" /><div style="display:flex;gap:6px;"><button type="button" id="o3dIdeaNextBtn" style="flex:1;margin:0;padding:8px;border-radius:9px;background:linear-gradient(135deg,#ec4899,#9333ea);color:#fff;border:0;font-size:12px;font-weight:900;cursor:pointer;">✅ Giao Sếp &amp; Sang B2 Video Thô</button></div>`;
    } else if (stepKey === 'video') {
      html += `<div style="margin-bottom:6px;color:#7dd3fc;">🎬 Hiện đã có: <b>${s.vCnt} video thô</b> trong kho</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"><button type="button" id="o3dPickVidBtn" style="margin:0;padding:8px;border-radius:9px;background:#0284c7;color:#fff;border:0;font-size:12px;font-weight:900;cursor:pointer;">📂 Chọn Video Từ Máy</button><button type="button" id="o3dVidNextBtn" style="margin:0;padding:8px;border-radius:9px;background:#059669;color:#fff;border:0;font-size:12px;font-weight:900;cursor:pointer;" ${s.vCnt ? '' : 'disabled'}>✅ Sang B3 Âm Nhạc</button></div>`;
    } else if (stepKey === 'audio') {
      const tkVal = (document.getElementById('tkUrlInput')?.value || '').trim();
      html += `<div style="display:flex;gap:5px;margin-bottom:6px;"><input type="text" id="o3dTkInp" value="${tkVal.replace(/"/g, '&quot;')}" placeholder="Dán link nhạc TikTok..." style="flex:1;padding:6px 8px;border-radius:8px;border:1px solid #10b981;background:#070b14;color:#fff;font-size:13px;" /><button type="button" id="o3dTkGetBtn" style="width:auto!important;margin:0;padding:6px 10px;border-radius:8px;background:#0284c7;color:#fff;border:0;font-size:11.5px;font-weight:900;cursor:pointer;">⚡ Lấy</button></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"><button type="button" id="o3dAudChotBtn" style="margin:0;padding:7px;border-radius:9px;background:#059669;color:#fff;border:0;font-size:11.5px;font-weight:900;cursor:pointer;">✂️ Chốt Nhạc / Kho Tủ</button><button type="button" id="o3dAudNextBtn" style="margin:0;padding:7px;border-radius:9px;background:#7c3aed;color:#fff;border:0;font-size:11.5px;font-weight:900;cursor:pointer;" ${s.hasAud ? '' : 'disabled'}>✅ Sang B4 Editor</button></div>`;
    } else if (stepKey === 'editor') {
      html += `<div style="margin-bottom:6px;color:#e9d5ff;">Sẵn sàng dựng: <b>${s.vCnt} video</b> • <b>${s.hasAud ? 'Đã chốt nhạc' : 'Chưa chốt nhạc'}</b></div><button type="button" id="o3dRun1TouchBubBtn" style="width:100%;margin:0;padding:9px;border-radius:10px;background:linear-gradient(135deg,#db2777,#7c3aed);color:#fff;border:1.5px solid #f5ee9e;font-size:12.5px;font-weight:900;cursor:pointer;">🚀 Bấm Dựng Tự Động (B4 → B6 → Preview)</button>`;
    } else if (stepKey === 'preview') {
      html += `<div style="margin-bottom:6px;color:#f9a8d4;">Đã có <b>${s.scCnt} cảnh</b> (${Number(s.totDur || 0).toFixed(1)}s)</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"><button type="button" id="o3dPrevOpenBtn" style="margin:0;padding:8px;border-radius:9px;background:#db2777;color:#fff;border:0;font-size:12px;font-weight:900;cursor:pointer;">🎨 Mở Full Preview</button><button type="button" id="o3dPrevNextBtn" style="margin:0;padding:8px;border-radius:9px;background:#059669;color:#fff;border:0;font-size:12px;font-weight:900;cursor:pointer;">✅ Sang B8 Xuất</button></div>`;
    } else if (stepKey === 'export') {
      html += `<button type="button" id="o3dExpGoBtn" style="width:100%;margin:0;padding:9px;border-radius:10px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;border:1.5px solid #f5ee9e;font-size:12.5px;font-weight:900;cursor:pointer;">💾 Xuất Video MP4 Ngay</button>`;
    }
    box.innerHTML = html; box.style.display = 'block';

    document.getElementById('o3dBubCloseBtn').onclick = () => renderBubbleForm(null);
    document.getElementById('o3dBubFullBtn').onclick = () => {
      renderBubbleForm(null);
      const rm = findRoom(stepKey); if (rm) { showOnlyTabContent(rm.tab); const scEl = document.getElementById(rm.tab === 'review' ? 'reviewCard' : (rm.tab === 'export' ? 'exportCard' : (rm.tab === 'settings' ? 'settingsCard' : 'step1Card'))); if (scEl) scEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    };

    if (stepKey === 'idea') {
      const inp = document.getElementById('o3dDishInp');
      inp.oninput = () => { const main = document.getElementById('dishGroundTruthInput'); if (main) { main.value = inp.value; main.dispatchEvent(new Event('input')); } };
      document.getElementById('o3dIdeaNextBtn').onclick = () => {
        const val = inp.value.trim(); if (!val) { inp.focus(); return; }
        const main = document.getElementById('dishGroundTruthInput');
        if (main) { main.value = val; main.dispatchEvent(new Event('input')); main.dispatchEvent(new Event('change')); }
        setAgentBubble('boss', `👑 Duyệt món "${val.slice(0, 14)}"!`, 3000);
        setTimeout(() => handleStepSelection('video'), 500);
      };
    } else if (stepKey === 'video') {
      document.getElementById('o3dPickVidBtn').onclick = () => {
        const s1 = document.getElementById('step1Card');
        const finp = s1 ? Array.from(s1.querySelectorAll('input[type="file"]')).find(i => (i.accept || '').includes('video') || !i.closest('#musicMasterSection')) : null;
        if (finp) finp.click(); else document.getElementById('o3dBubFullBtn').click();
      };
      document.getElementById('o3dVidNextBtn').onclick = () => handleStepSelection('audio');
    } else if (stepKey === 'audio') {
      document.getElementById('o3dTkGetBtn').onclick = () => {
        const tkMain = document.getElementById('tkUrlInput'), getBtn = document.getElementById('fetchTkBtn');
        if (tkMain) tkMain.value = document.getElementById('o3dTkInp').value.trim();
        if (getBtn) getBtn.click();
      };
      document.getElementById('o3dAudChotBtn').onclick = () => {
        const sec = document.getElementById('musicMasterSection') || document.body;
        const chotB = Array.from(sec.querySelectorAll('button')).find(b => (b.textContent || '').includes('Chốt Đoạn Nhạc') && !b.disabled);
        if (chotB) chotB.click(); else document.getElementById('o3dBubFullBtn').click();
      };
      document.getElementById('o3dAudNextBtn').onclick = () => handleStepSelection('editor');
    } else if (stepKey === 'editor') {
      document.getElementById('o3dRun1TouchBubBtn').onclick = () => { renderBubbleForm(null); startOneTouchPipeline(false); };
    } else if (stepKey === 'preview') {
      document.getElementById('o3dPrevOpenBtn').onclick = () => document.getElementById('o3dBubFullBtn').click();
      document.getElementById('o3dPrevNextBtn').onclick = () => handleStepSelection('export');
    } else if (stepKey === 'export') {
      document.getElementById('o3dExpGoBtn').onclick = () => { const b = document.getElementById('exportFinalBtn'); if (b) b.click(); else document.getElementById('o3dBubFullBtn').click(); };
    }
  }

  // ===== KIỂM TRA TRÌNH TỰ & ĐIỀU PHỐI NHÂN VIÊN ĐI THẲNG LÊN SẾP =====
  function handleStepSelection(reqKey) {
    const rm = findRoom(reqKey); if (!rm) return;
    if (reqKey === 'boss' || reqKey === 'qc') { openRoomPopup(rm); return; }

    clearTimeout(stepTimer);
    leavePartyToWork();

    const s = readLiveState(), expected = getExpectedStepKey(s);
    const reqIdx = STEP_ORDER.indexOf(reqKey), expIdx = STEP_ORDER.indexOf(expected);

    // Nếu bấm SAI trình tự (nhảy cóc bước chưa xong) -> Ông Chủ gọi NV đúng trình tự lên làm!
    if (expected !== 'ready' && reqIdx > expIdx) {
      playChime(false);
      const rightAg = STEP_AGENT[expected], rightRm = findRoom(expected);
      setAgentBubble('boss', `👑 Chưa xong ${STEP_LABELS[expected]}! Gọi ${agents[rightAg].name} lên!`, 4500, true);
      pushLog('Ông Chủ', `⛔ Sai trình tự! Ông Chủ gọi NV ${agents[rightAg].name} (${STEP_LABELS[expected]}) lên làm trước!`);

      activeRoomKey = null; followAgentId = rightAg; followMode = '3rd';
      if (controls) controls.enableRotate = false;
      sendAgent(rightAg, 'boss', [-8.4, -7.6], `Lên Sếp (${STEP_LABELS[expected]})`, {
        endState: 'idle', spd: 3.4, warn: true,
        bubble: `📣 Sếp gọi! Em lên làm ${STEP_LABELS[expected]}!`
      });
      stepTimer = setTimeout(() => { followMode = '2nd'; }, 2400);
      highlightQuickTab(expected);
      renderBubbleForm(expected);
      return;
    }

    // Đúng trình tự: Camera quay vào phòng bước đó, rồi NV đứng dậy đi thẳng lên Sếp!
    playChime(true);
    highlightQuickTab(reqKey);
    zoomToRoom3D(rm);

    const agId = STEP_AGENT[reqKey];
    if (agId && agents[agId]) {
      const askMsgs = {
        idea: '💡 Sếp ơi cho kế hoạch ý tưởng mới!',
        video: '🎬 Sếp ơi duyệt Video Thô mới!',
        audio: '🎵 Sếp ơi chốt nhạc dự án mới!',
        editor: '🤖 Sếp ơi cho team dựng B4-6!',
        preview: '🎨 Sếp ơi kiểm tra Preview B7!',
        export: '💾 Sếp ơi cho lệnh xuất MP4 B8!'
      };
      setAgentBubble(agId, askMsgs[reqKey] || 'Lên gặp Sếp!', 4200);
      pushLog(agents[agId].name, `🚶 Đứng dậy từ ${rm.label} đi thẳng lên Phòng Sếp!`);
      stepTimer = setTimeout(() => {
        activeRoomKey = null; followAgentId = agId; followMode = '3rd';
        sendAgent(agId, 'boss', [-8.4, -7.6], 'Xin kế hoạch mới', {
          doc: reqKey !== 'idea', endState: 'idle', spd: 3.3,
          bubble: askMsgs[reqKey]
        });
        setTimeout(() => {
          followMode = '2nd';
          setAgentBubble('boss', `👑 Duyệt! Triển khai ${STEP_LABELS[reqKey]} ngay!`, 3200);
        }, 2500);
      }, 950);
    }
    showOnlyTabContent(rm.tab);
    renderBubbleForm(reqKey);
  }

  function highlightQuickTab(k) {
    const bar = document.getElementById('o3dQuickTabs'); if (!bar) return;
    bar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.o3qt === k));
  }

  function runChoreography(phase) {
    if (!agents.idea) return;
    leavePartyToWork();
    if (phase === 'one_touch') {
      followAgentId = 'editor'; followMode = '3rd';
      sendAgent('idea', 'editor', [-11.5, 10.2], 'Giao ý tưởng!', { doc: true, endState: 'idle', spd: 4.5 });
      sendAgent('video', 'editor', [-8.5, 10.2], 'Giao video!', { doc: true, endState: 'idle', spd: 4.5 });
      sendAgent('audio', 'editor', [-10.0, 9.0], 'Giao nhạc!', { doc: true, endState: 'idle', spd: 4.5 });
      setAgentBubble('editor', '⚡ Đang dựng toàn lực!', 4000);
      pushLog('AI Editor', '💡 Đèn phòng AI Editor sáng rực — 3 NV mang tài liệu sang!');
    } else if (phase === 'qc_review') {
      sendAgent('idea', 'idea', [-12.5, 2.0], '✅ Xong!', { endState: 'sit', spd: 4.0 });
      sendAgent('video', 'video', [0, 2.6], '✅ Xong!', { endState: 'sit', spd: 4.0 });
      sendAgent('audio', 'audio', [12.5, 2.0], '✅ Xong!', { endState: 'sit', spd: 4.0 });
      followAgentId = 'editor'; followMode = '3rd';
      sendAgent('editor', 'qc', [8.8, -8.5], 'Trình Kẹo QC!', { doc: true, endState: 'idle', spd: 4.2, bubble: '🛡️ Trình Kẹo kiểm duyệt!' });
      setAgentBubble('keo', '🛡️ Đang chấm 95/100...', 3500);
    } else if (phase === 'preview') {
      followAgentId = 'editor'; followMode = '2nd';
      sendAgent('editor', 'boss', [-8.4, -7.8], '📱 Xem Preview!', { doc: true, endState: 'idle', spd: 4.2, bubble: '📱 Mời Sếp duyệt Preview!' });
      sendAgent('prev', 'preview', [0, 10.8], 'Canva DNA2', { endState: 'sit' });
      sendAgent('exp', 'export', [10, 8.2], '⏳ Đợi Sếp xuất', { endState: 'think' });
    } else if (phase === 'exporting') {
      followAgentId = 'exp'; followMode = '3rd';
      sendAgent('editor', 'editor', [-10, 10.6], '✅ Đã giao', { endState: 'sit' });
      sendAgent('exp', 'export', [10, 10.8], '💾 Đang xuất MP4!', { doc: true, endState: 'work', spd: 4.4, bubble: '💾 Đang render MP4...' });
    } else if (phase === 'exported') {
      followAgentId = 'exp'; followMode = '2nd';
      sendAgent('exp', 'boss', [-8.4, -7.8], '✅ Xuất xong!', { doc: true, endState: 'idle', spd: 4.2, bubble: '🎉 Xuất xong MP4 cho Sếp!' });
    }
  }

  function updateAgents3D(dt, ts) {
    for (const k in agents) {
      const a = agents[k];
      a.docMesh.visible = !!a.doc; a.micMesh.visible = !!a.singing;
      if (a.wp.length) {
        const tg = a.wp[0], dx = tg[0] - a.x, dz = tg[1] - a.z, d = Math.hypot(dx, dz);
        if (d < 0.16) { a.x = tg[0]; a.z = tg[1]; a.wp.shift(); a.state = a.wp.length ? 'walk' : (a.endState || 'sit'); }
        else { a.x += (dx / d) * (a.walkSpd || 3.4) * dt; a.z += (dz / d) * (a.walkSpd || 3.4) * dt; a.state = 'walk'; a.rotY = Math.atan2(dx, dz); }
        a.phase += dt * 8.2;
        a.bodyRoot.position.y = 0.72 + Math.abs(Math.cos(a.phase)) * 0.03;
        a.leftLeg.rotation.x = Math.sin(a.phase) * 0.62; a.rightLeg.rotation.x = -Math.sin(a.phase) * 0.62;
        a.leftArm.rotation.x = -Math.sin(a.phase) * 0.50; a.rightArm.rotation.x = a.doc ? -0.9 : Math.sin(a.phase) * 0.50;
      } else if (a.state === 'sing') {
        a.rotY = 0; a.bodyRoot.position.y = 0.72 + Math.abs(Math.sin(ts * 0.006)) * 0.06;
        a.leftLeg.rotation.x = Math.sin(ts * 0.006) * 0.15; a.rightLeg.rotation.x = -Math.sin(ts * 0.006) * 0.15;
        a.leftArm.rotation.x = -2.1 + Math.sin(ts * 0.008) * 0.2; a.rightArm.rotation.x = -0.6 + Math.cos(ts * 0.008) * 0.3;
      } else if (a.state === 'toast') {
        a.rotY = Math.atan2(10 - a.x, 10.8 - a.z); a.bodyRoot.position.y = 0.72 + Math.max(0, Math.sin(ts * 0.004 + a.phase)) * 0.04;
        a.leftLeg.rotation.x = 0; a.rightLeg.rotation.x = 0; a.leftArm.rotation.x = -0.3; a.rightArm.rotation.x = -1.9 + Math.sin(ts * 0.006 + a.phase) * 0.45;
      } else if (a.state === 'sit') {
        a.rotY = (a.room === 'editor' || a.room === 'preview') ? 0 : Math.PI; a.bodyRoot.position.y = 0.48;
        a.leftLeg.rotation.x = -Math.PI * 0.45; a.rightLeg.rotation.x = -Math.PI * 0.45;
        a.leftArm.rotation.x = -1.05 + Math.sin(ts * 0.014 + a.phase) * 0.12; a.rightArm.rotation.x = -1.05 + Math.cos(ts * 0.014 + a.phase) * 0.12;
      } else {
        a.bodyRoot.position.y = 0.72; a.leftLeg.rotation.x = 0; a.rightLeg.rotation.x = 0;
        a.leftArm.rotation.x = 0; a.rightArm.rotation.x = a.doc ? -0.95 : 0;
      }
      a.group.position.set(a.x, 0, a.z); a.group.rotation.y = a.rotY;
    }
  }

  function ensureHudPool() {
    const hud = document.getElementById('o3dHudLayer'); if (!hud) return null;
    ROOMS.forEach(r => {
      if (!roomHudEls[r.key]) {
        const el = document.createElement('button'); el.type = 'button';
        el.style.cssText = `position:absolute;left:0;top:0;transform:translate3d(-999px,-999px,0);width:auto!important;margin:0;padding:2px 6px;border-radius:99px;background:rgba(15,23,42,0.88);border:1.5px solid ${r.hex};color:#fffdf7;font-size:10.5px;font-weight:900;white-space:nowrap;cursor:pointer;pointer-events:auto;box-shadow:0 3px 10px rgba(0,0,0,0.55);`;
        el.textContent = r.label;
        el.onclick = (ev) => { ev.stopPropagation(); handleStepSelection(r.key); };
        hud.appendChild(el); roomHudEls[r.key] = el;
      }
    });
    for (const k in agents) {
      if (!agentHudEls[k]) {
        const a = agents[k], el = document.createElement('div');
        el.style.cssText = `position:absolute;left:0;top:0;transform:translate3d(-999px,-999px,0);width:auto!important;padding:3px 8px;border-radius:10px;background:rgba(9,13,22,0.92);border:1.5px solid ${a.hex};color:#fffdf7;font-size:12px;font-weight:800;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity 0.16s;box-shadow:0 4px 12px rgba(0,0,0,0.65);`;
        hud.appendChild(el); agentHudEls[k] = el;
      }
    }
    return hud;
  }

  function updateHudOverlays() {
    const hud = ensureHudPool(); if (!hud || !camera) return;
    const W = hud.clientWidth, H = hud.clientHeight; if (!W || !H) return;
    const v = new THREE.Vector3(), now = Date.now();
    const project = (wx, wy, wz) => {
      v.set(wx, wy, wz).project(camera);
      if (v.z > 1 || v.z < -1) return null;
      const sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
      if (sx < -40 || sx > W + 40 || sy < -20 || sy > H + 20) return null;
      return [sx, sy];
    };

    ROOMS.forEach(r => {
      const el = roomHudEls[r.key]; if (!el) return;
      const pt = project(r.x, 3.25, r.z - r.d / 2 + 0.5);
      if (!pt) { el.style.display = 'none'; return; }
      el.style.display = 'block';
      el.style.transform = `translate3d(${Math.round(pt[0])}px,${Math.round(pt[1])}px,0) translate(-50%,-50%)`;
    });

    for (const k in agents) {
      const a = agents[k], el = agentHudEls[k]; if (!el) continue;
      const hasBub = !!(a.bubble && now < a.bubbleUntil);
      const isTapped = el.classList.contains('o3d-ag-on');
      const txt = hasBub ? a.bubble : `${a.name}: ${a.msg}`;
      const pt = project(a.x, hasBub ? 2.55 : 2.15, a.z);
      if (!pt) { el.style.display = 'none'; continue; }
      el.style.display = 'block';
      el.style.opacity = (hasBub || isTapped) ? '1' : '0';
      if (el._lastTxt !== txt || el._wasBub !== hasBub || el._wasWarn !== !!a.bubbleWarn) {
        el._lastTxt = txt; el._wasBub = hasBub; el._wasWarn = !!a.bubbleWarn;
        el.textContent = txt;
        el.style.fontSize = hasBub ? '13.5px' : '12px';
        el.style.background = a.bubbleWarn ? 'linear-gradient(135deg,#7f1d1d,#1e112a)' : (hasBub ? 'linear-gradient(135deg,#1e112a,#0f172a)' : 'rgba(9,13,22,0.92)');
        el.style.borderColor = a.bubbleWarn ? '#ef4444' : (hasBub ? '#f5ee9e' : a.hex);
        el.style.color = a.bubbleWarn ? '#fecaca' : (hasBub ? '#f5ee9e' : '#fffdf7');
        el.style.zIndex = hasBub ? '25' : '10';
      }
      el.style.transform = `translate3d(${Math.round(pt[0])}px,${Math.round(pt[1])}px,0) translate(-50%,-50%)`;
    }
  }

  function updateLedBoard(s, ts) {
    if (!ledCtx || ts - lastLedDraw < 800) return;
    lastLedDraw = ts;
    ledCtx.fillStyle = '#070b14'; ledCtx.fillRect(0, 0, 512, 192);
    ledCtx.strokeStyle = '#ff5ca8'; ledCtx.lineWidth = 6; ledCtx.strokeRect(4, 4, 504, 184);
    ledCtx.fillStyle = '#38bdf8'; ledCtx.font = 'bold 28px sans-serif'; ledCtx.fillText('AI STUDIO 3D • 24/7', 24, 44);
    ledCtx.fillStyle = '#f5ee9e'; ledCtx.font = 'bold 30px sans-serif';
    ledCtx.fillText(s.dish ? s.dish.slice(0, 22) : (isPartyMode ? '🍻 Team đang chill chờ bài!' : 'Đang chờ tên món...'), 24, 96);
    ledCtx.fillStyle = '#a7f3d0'; ledCtx.font = 'bold 24px sans-serif';
    ledCtx.fillText(`🎬 ${s.vCnt} Video  •  🎵 ${s.hasAud ? 'Nhạc OK' : 'Chưa chốt'}  •  🎞️ ${s.scCnt} Cảnh`, 24, 150);
    ledTexture.needsUpdate = true;
  }

  function animate3D(ts) {
    if (!renderer || openPopupTab === 'review' || openPopupTab === 'export' || document.visibilityState !== 'visible') {
      rafId = null; return;
    }
    const dt = prevAnimT ? Math.min(0.05, (ts - prevAnimT) / 1000) : 0.016;
    prevAnimT = ts;

    updateAgents3D(dt, ts);
    holoRings.forEach((r, i) => { r.rotation.z += dt * (i === 0 ? 1.2 : -1.8); });
    serverLeds.forEach((l, i) => { l.visible = Math.sin(ts * 0.008 + i * 1.1) > -0.2; });
    if (roomLightEditor) roomLightEditor.intensity = (pipeState !== 'idle' && pipeState !== 'done') ? 2.4 : 0.25;
    if (discoLight && partyGroup && partyGroup.visible) {
      discoLight.color.setHSL((ts * 0.0005) % 1, 0.9, 0.55);
      discoLight.intensity = 1.6 + Math.sin(ts * 0.012) * 0.8;
    }

    if (followCamOn && followAgentId && agents[followAgentId] && !activeRoomKey) {
      const fa = agents[followAgentId];
      if (followMode === '2nd') {
        camTargetLook = new THREE.Vector3(-9.5, 1.1, -8.4);
        camTargetPos = new THREE.Vector3(-5.8, 5.2, -3.5);
      } else {
        camTargetLook = new THREE.Vector3(fa.x, 1.15, fa.z);
        camTargetPos = new THREE.Vector3(fa.x, 6.8, fa.z + 7.8);
      }
    }

    if (camTargetPos && camTargetLook && controls) {
      camera.position.lerp(camTargetPos, 0.09);
      controls.target.lerp(camTargetLook, 0.09);
      if (!followAgentId && camera.position.distanceTo(camTargetPos) < 0.2) { camTargetPos = null; camTargetLook = null; }
    }
    if (controls) controls.update();

    updateLedBoard(readLiveState(), ts);
    renderer.render(scene, camera);
    updateHudOverlays();
    rafId = requestAnimationFrame(animate3D);
  }

  function ensureAnimLoop() {
    if (!rafId && renderer && openPopupTab !== 'review' && openPopupTab !== 'export' && document.visibilityState === 'visible') {
      prevAnimT = 0; rafId = requestAnimationFrame(animate3D);
    }
  }

  function zoomToRoom3D(room) {
    if (!room || !camera) return;
    activeRoomKey = room.key; followAgentId = null;
    camTargetLook = new THREE.Vector3(room.x, 0.9, room.z);
    camTargetPos = new THREE.Vector3(room.x, 10.2, room.z + 7.8);
    if (controls) controls.enableRotate = false;
  }
  function zoomOutAll3D() {
    if (!camera) return;
    activeRoomKey = null; followAgentId = null;
    camTargetLook = new THREE.Vector3(0, 0, 1.5);
    camTargetPos = new THREE.Vector3(0, 26.5, 20.5);
    if (controls) controls.enableRotate = true;
  }

  function findBtnByText(sub) {
    for (const b of document.querySelectorAll('button')) {
      if (b.closest?.('#keoPopupOverlay,#o3dRoot,#o3dQcModal,#o3dHomeBtn')) continue;
      if ((b.textContent || '').indexOf(sub) >= 0) return b;
    }
    return null;
  }

  function hideOldTabsAndOffices() {
    ['ktabNavBar', 'koffRoot'].forEach(id => { const el = document.getElementById(id); if (el) el.style.setProperty('display', 'none', 'important'); });
    for (const el of document.querySelectorAll('div,section,button')) {
      if (el.closest?.('#keoPopupOverlay,#o3dRoot,#o3dQcModal')) continue;
      const tx = el.textContent || '';
      if (el.tagName === 'BUTTON' && tx.indexOf('Về VP •') >= 0 && tx.length < 50) el.style.setProperty('display', 'none', 'important');
      if (el.tagName !== 'BUTTON' && tx.indexOf('Chế độ hiển thị:') >= 0 && tx.indexOf('Văn Phòng 2.5D') >= 0 && tx.length < 260) el.style.setProperty('display', 'none', 'important');
      if (el.tagName !== 'BUTTON' && tx.indexOf('Nhân viên Quay Phim') >= 0 && tx.indexOf('Up Video Thô') >= 0 && tx.length < 550) el.style.setProperty('display', 'none', 'important');
    }
  }

  function resize3DCanvas() {
    const wrap = document.getElementById('o3dCanvasWrap');
    if (renderer && wrap) {
      const rw = Math.max(300, wrap.clientWidth), rh = Math.max(150, wrap.clientHeight);
      camera.aspect = rw / rh; camera.updateProjectionMatrix(); renderer.setSize(rw, rh);
    }
  }

  function showOnlyTabContent(tabKey) {
    openPopupTab = tabKey;
    const tb = tabKey ? document.querySelector(`#ktabNavBar [data-ktab="${tabKey}"]`) : null;
    if (tb) tb.click();
    if (!document.getElementById('o3dHideCss')) {
      const st = document.createElement('style'); st.id = 'o3dHideCss';
      st.textContent = 'body.o3d-zoom-overview .koff-step-card, body.o3d-zoom-overview #step1Card, body.o3d-zoom-overview #reviewCard, body.o3d-zoom-overview #exportCard, body.o3d-zoom-overview #settingsCard{display:none !important;}#o3dQuickTabs{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:2px 0 6px;margin-bottom:4px}#o3dQuickTabs button{width:100%!important;margin:0;padding:6px 4px;border-radius:9px;font-size:10.5px;font-weight:800;background:#1e293b;color:#e2e8f0;border:1px solid #475569;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#o3dQuickTabs button.on{background:linear-gradient(135deg,#f4a7bb,#f5ee9e)!important;color:#160d1e!important;border-color:#fff!important}';
      document.head.appendChild(st);
    }
    if (!tabKey) { document.body.classList.add('o3d-zoom-overview'); ensureAnimLoop(); }
    else {
      document.body.classList.remove('o3d-zoom-overview');
      if (tabKey === 'review') setTimeout(reorderStep7Center, 120);
      if (tabKey !== 'review' && tabKey !== 'export') ensureAnimLoop();
    }
    const bar = document.getElementById('o3dPopupBar');
    if (bar) {
      bar.style.display = tabKey ? 'flex' : 'none';
      const rm = findRoom(tabKey);
      document.getElementById('o3dPopupTitle').textContent = rm ? `🔍 Đang ở ${rm.label}` : '🔍 Đang mở phòng';
    }
  }

  function openRoomPopup(room) {
    if (!room) return;
    zoomToRoom3D(room);
    if (room.key === 'qc') { showQcPopup('🛡️ Trạm Kẹo Kiểm Duyệt', 'Kẹo đang giám sát dự án. Bấm "Duyệt & Mở Phòng" để vào Preview Bước 7!', 'review'); return; }
    showOnlyTabContent(room.tab);
    const wrap = document.getElementById('o3dCanvasWrap');
    if (wrap) wrap.style.height = (room.tab === 'review' || room.tab === 'export') ? '240px' : '350px';
    resize3DCanvas();
  }

  function minimizeRoomPopup() {
    renderBubbleForm(null);
    highlightQuickTab('');
    showOnlyTabContent(null);
    const wrap = document.getElementById('o3dCanvasWrap');
    if (wrap) wrap.style.height = '350px';
    resize3DCanvas();
  }

  function showQcPopup(title, detail, nextTab) {
    qcAlertData = { title, detail, nextTab };
    let modal = document.getElementById('o3dQcModal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'o3dQcModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:9988;background:rgba(7,11,20,0.75);display:flex;align-items:center;justify-content:center;padding:14px;';
      modal.innerHTML = `<div style="width:100%;max-width:410px;background:#160d1e;border:2px solid #f5ee9e;border-radius:16px;padding:14px;color:#fffdf7;box-shadow:0 18px 40px rgba(255,92,168,0.4);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b id="o3dQcTtl" style="color:#ff9ec7;font-size:14px;"></b><button type="button" id="o3dQcMinBtn" style="width:auto!important;margin:0;padding:4px 9px;border-radius:99px;background:#334155;color:#f5ee9e;border:0;font-size:11px;font-weight:800;cursor:pointer;">➖ Thu nhỏ</button></div><div id="o3dQcBody" style="font-size:12.5px;color:#e2e8f0;line-height:1.45;margin-bottom:12px;"></div><div style="display:flex;gap:8px;flex-wrap:wrap;"><button type="button" id="o3dQcOkBtn" style="flex:1;margin:0;padding:9px 12px;border-radius:10px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;border:0;font-size:12.5px;font-weight:900;cursor:pointer;">✅ Duyệt &amp; Mở Phòng</button><button type="button" id="o3dQcCloseBtn" style="width:auto!important;margin:0;padding:9px 12px;border-radius:10px;background:#334155;color:#fff;border:0;font-size:12px;font-weight:800;cursor:pointer;">Đóng</button></div></div>`;
      document.body.appendChild(modal);
      document.getElementById('o3dQcCloseBtn').onclick = () => { modal.style.display = 'none'; };
      document.getElementById('o3dQcMinBtn').onclick = () => { modal.style.display = 'none'; minimizeRoomPopup(); };
      document.getElementById('o3dQcOkBtn').onclick = () => { modal.style.display = 'none'; const rm = findRoom(qcAlertData?.nextTab || 'review'); if (rm) openRoomPopup(rm); };
    }
    document.getElementById('o3dQcTtl').textContent = title;
    document.getElementById('o3dQcBody').textContent = detail;
    modal.style.display = 'flex';
  }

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

  function startOneTouchPipeline(skipClickB4 = false) {
    const s = readLiveState();
    const exp = getExpectedStepKey(s);
    if (exp === 'idea' || exp === 'video' || exp === 'audio') { handleStepSelection(exp); return; }
    ensureStep5AiEnabled(); pipeStartedAt = Date.now(); pipeLogs = [];
    minimizeRoomPopup(); zoomOutAll3D(); runChoreography('one_touch');

    if (!skipClickB4 && !s.approved) {
      const b4 = findBtnByText('AI Quét Sâu Video') || findBtnByText('Lên 1 Kịch Bản Duy Nhất');
      if (!b4) { pushLog('Lỗi', 'Không thấy nút Bước 4!'); return; }
      pipeState = 'wait_b4_ok'; lastB4ClickAt = Date.now(); b4.click();
    } else if (s.approved && (!s.hasAud || !s.b6Ready)) { pipeState = 'wait_audio'; }
    else if (s.approved && s.b6Ready) { pipeState = 'click_step6'; }
    else { pipeState = 'wait_b4_ok'; }
    updateHeaderButtons();
  }

  function tickPipeline(s) {
    if (pipeState === 'idle') return;
    if (Date.now() - pipeStartedAt > 240000) { pipeState = 'idle'; followAgentId = null; pushLog('Hệ thống', '⏱️ Hết giờ chờ.'); updateHeaderButtons(); return; }
    if (pipeState === 'wait_b4_ok') {
      const ok = findAndClickOkDraftBtn(); if (ok) pushLog('Biên Kịch', `✅ Tự bấm "${ok}"!`);
      if (s.approved) {
        pushLog('Biên Kịch', '✅ Đã duyệt kịch bản!');
        if (s.hasAud && s.b6Ready) { pipeState = 'click_step6'; }
        else {
          const sec = document.getElementById('musicMasterSection') || document.body;
          const chotB = Array.from(sec.querySelectorAll('button')).find(b => (b.textContent || '').includes('Chốt Đoạn Nhạc') && !b.disabled);
          if (chotB) { chotB.click(); pipeState = 'wait_audio'; pushLog('DJ Nhạc', '🎵 Tự bấm Chốt Đoạn Nhạc Bước 3!'); }
          else { pipeState = 'idle'; followAgentId = null; updateHeaderButtons(); handleStepSelection('audio'); }
        }
      }
      return;
    }
    if (pipeState === 'wait_audio') { if (s.hasAud && s.b6Ready) { pushLog('DJ Nhạc', '✅ Đã chốt nhạc — mở Bước 6!'); pipeState = 'click_step6'; } return; }
    if (pipeState === 'click_step6') {
      ensureStep5AiEnabled();
      const b6 = findBtnByText('AI Siêu Editor');
      if (b6 && !b6.disabled) { pushLog('AI Editor', '🚀 Bấm Bước 6 Bắt Đầu Dựng...'); pipeState = 'wait_preview'; b6.click(); }
      return;
    }
    if (pipeState === 'wait_preview') {
      const rv = document.getElementById('reviewCard');
      if (s.scCnt > 0 && rv) {
        pipeState = 'done'; runChoreography('qc_review'); playChime(true);
        setTimeout(() => {
          pipeState = 'idle'; runChoreography('preview'); updateHeaderButtons();
          openRoomPopup(findRoom('preview'));
          showQcPopup('🛡️ Kẹo QC Trình Duyệt!', `Đã dựng xong ${s.scCnt} cảnh (${Number(s.totDur || 0).toFixed(1)}s) + Hook DNA V2!`, 'review');
        }, 1600);
      }
    }
  }

  function reorderStep7Center() {
    const rc = document.getElementById('reviewCard'); if (!rc) return;
    if (!document.getElementById('o3dHook1Div')) {
      const dv = document.createElement('div'); dv.id = 'o3dHook1Div'; dv.textContent = '📦 Hook DNA 1 & Công Cụ Phụ';
      dv.style.cssText = 'margin:14px 0 6px;padding-top:8px;border-top:1px dashed #334155;font-size:10.5px;color:#94a3b8;font-weight:800;text-align:center;';
      rc.appendChild(dv);
    }
    ['o3dHook1Div', 'kprevBarA', 'kprevBarB', 'titlesHashtagsBox', 'ktabBeatsBtn', 'beatsContainer'].forEach(id => {
      const el = document.getElementById(id); if (el && el.parentNode === rc) rc.appendChild(el);
    });
    rc.querySelectorAll('[data-kprev-disp]').forEach(el => { if (el.parentNode === rc) rc.appendChild(el); });
  }

  function updateHeaderButtons() {
    const b1 = document.getElementById('o3dOneTouchBtn');
    if (b1) {
      const working = pipeState !== 'idle' && pipeState !== 'done';
      b1.disabled = working;
      b1.textContent = working ? '⏳ Tòa nhà đang chạy quy trình...' : '🚀 1 CHẠM LÀM HẾT (B4 → B5 → B6 → PREVIEW B7)';
    }
    const thB = document.getElementById('o3dThemeBtn'); if (thB) thB.textContent = themeMode === 'pastel' ? '🌸 Pastel' : '🌃 SOZO Đêm';
    const snB = document.getElementById('o3dSndBtn'); if (snB) snB.textContent = sndOn ? '🔊' : '🔇';
    const flB = document.getElementById('o3dFollowBtn'); if (flB) flB.textContent = followCamOn ? '🎥 Theo NV' : '🎥 Tắt Theo';
  }

  async function initThreeEngine() {
    const wrap = document.getElementById('o3dCanvasWrap'); if (!wrap || renderer) return;
    try {
      if (!window.THREE) await loadScript('https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js');
      THREE = window.THREE;
      if (!THREE.OrbitControls) await loadScript('https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js');
    } catch (e) {
      wrap.innerHTML = `<div style="padding:20px;text-align:center;color:#fca5a5;">⚠️ Chưa tải được Three.js 3D: ${e.message}</div>`;
      return;
    }

    const w0 = Math.max(300, wrap.clientWidth), h0 = Math.max(240, wrap.clientHeight);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, w0 / h0, 0.5, 160);
    camera.position.set(0, 26.5, 20.5);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    wrap.innerHTML = ''; wrap.appendChild(renderer.domElement);

    const hudLayer = document.createElement('div');
    hudLayer.id = 'o3dHudLayer';
    hudLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:5;';
    wrap.appendChild(hudLayer);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.25; controls.minDistance = 6; controls.maxDistance = 42;
    controls.target.set(0, 0, 1.5);

    raycaster = new THREE.Raycaster();
    build3DWorld();

    const s0 = readLiveState();
    if (!s0.vCnt && !s0.dish) enterPartyIdleMode();

    let pDown = null;
    renderer.domElement.addEventListener('pointerdown', (e) => { pDown = { x: e.clientX, y: e.clientY }; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!pDown) return;
      const dist = Math.hypot(e.clientX - pDown.x, e.clientY - pDown.y); pDown = null;
      if (dist > 12) return;
      // Kiểm tra chạm vào nhân viên -> hiện tên trong 5s
      let hitAg = null, bestD = 999;
      for (const k in agentHudEls) {
        const el = agentHudEls[k]; el.classList.remove('o3d-ag-on');
        const r = el.getBoundingClientRect(); if (r.width <= 0) continue;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2 + 24, d = Math.hypot(e.clientX - cx, e.clientY - cy);
        if (Math.abs(e.clientX - cx) < 38 && e.clientY >= r.top - 12 && e.clientY <= r.bottom + 56 && d < bestD) { bestD = d; hitAg = el; }
      }
      if (hitAg) {
        hitAg.classList.add('o3d-ag-on');
        clearTimeout(hideAgTm); hideAgTm = setTimeout(() => { if (hitAg) hitAg.classList.remove('o3d-ag-on'); }, 5000);
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(clickTargets, false);
      if (hits.length && hits[0].object?.userData?.roomKey) handleStepSelection(hits[0].object.userData.roomKey);
    });

    window.addEventListener('resize', resize3DCanvas);
    ensureAnimLoop();
  }

  function ensureRootUi() {
    hideOldTabsAndOffices();
    if (!document.getElementById('o3dHomeBtn')) {
      const hb = document.createElement('button'); hb.id = 'o3dHomeBtn'; hb.type = 'button'; hb.innerHTML = '🏢 Về VP 3D';
      hb.style.cssText = 'position:fixed;left:14px;bottom:16px;z-index:9990;width:auto!important;margin:0;padding:11px 15px;border-radius:99px;background:linear-gradient(135deg,#0284c7,#160d1e);color:#fffdf7;border:2px solid #f5ee9e;box-shadow:0 10px 26px rgba(2,132,199,0.45);font-size:13.5px;font-weight:900;display:flex;align-items:center;gap:5px;cursor:pointer;';
      hb.onclick = () => {
        zoomOutAll3D(); minimizeRoomPopup();
        const r = document.getElementById('o3dRoot');
        if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      };
      document.body.appendChild(hb);
    }

    if (document.getElementById('o3dRoot')) return;
    const root = document.createElement('div'); root.id = 'o3dRoot';
    root.style.cssText = 'max-width:760px;margin:6px auto 8px;padding:9px;border-radius:16px;background:linear-gradient(135deg,#160d1e,#0f172a);border:2px solid #ff64a8;color:#fffdf7;';
    root.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;margin-bottom:6px;flex-wrap:wrap;">
        <b style="color:#f5ee9e;font-size:13px;">🏢 Văn Phòng 3D (Đúng Trình Tự • Bong Bóng Thao Tác)</b>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          <button type="button" id="o3dQcMiniPill" style="display:none;width:auto!important;margin:0;padding:4px 9px;border-radius:99px;background:#f59e0b;color:#160d1e;border:0;font-size:10.5px;font-weight:900;cursor:pointer;">🛡️ Mở QC</button>
          <button type="button" id="o3dZoomOutBtn" style="width:auto!important;margin:0;padding:4px 9px;border-radius:99px;background:#0284c7;color:#fff;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">🔍 Toàn cảnh 90°</button>
          <button type="button" id="o3dFollowBtn" style="width:auto!important;margin:0;padding:4px 9px;border-radius:99px;background:#7c3aed;color:#fff;border:0;font-size:10.5px;font-weight:800;cursor:pointer;"></button>
          <button type="button" id="o3dThemeBtn" style="width:auto!important;margin:0;padding:4px 9px;border-radius:99px;background:#334155;color:#f5ee9e;border:1px solid #f4a7bb;font-size:10.5px;font-weight:800;cursor:pointer;"></button>
          <button type="button" id="o3dSndBtn" style="width:auto!important;margin:0;padding:4px 8px;border-radius:99px;background:#059669;color:#fff;border:0;font-size:10.5px;font-weight:800;cursor:pointer;"></button>
        </div>
      </div>
      <div id="o3dQuickTabs">${TABS.map(t => `<button type="button" data-o3qt="${t[0]}">${t[1]}</button>`).join('')}</div>
      <div id="o3dCanvasWrap" style="position:relative;width:100%;height:350px;border-radius:12px;overflow:hidden;background:#070b14;margin-bottom:7px;display:flex;align-items:center;justify-content:center;color:#7dd3fc;font-size:12px;">⏳ Đang khởi tạo Tòa Nhà 3D...</div>
      <div id="o3dFeed" style="padding:5px 8px;border-radius:9px;background:#070b14;border:1px solid #334155;color:#a7f3d0;font-family:monospace;font-size:10.5px;line-height:1.35;margin-bottom:7px;max-height:58px;overflow-y:auto;"></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button type="button" id="o3dOneTouchBtn" style="flex:1;min-width:200px;margin:0;padding:9px 12px;border-radius:11px;background:linear-gradient(135deg,#db2777,#7c3aed);color:#fffdf7;border:1.5px solid #f5ee9e;font-size:13px;font-weight:900;cursor:pointer;">🚀 1 CHẠM LÀM HẾT (B4 → B5 → B6 → PREVIEW B7)</button>
        <label style="display:inline-flex;align-items:center;gap:4px;margin:0;font-size:10.5px;color:#cbd5e1;cursor:pointer;"><input type="checkbox" id="o3dAuto1Chk" ${auto1On ? 'checked' : ''} style="width:14px;height:14px;margin:0;accent-color:#ff5ca8;" /><span>Bấm B4 tự chạy hết</span></label>
      </div>
      <div id="o3dPopupBar" style="display:none;justify-content:space-between;align-items:center;gap:6px;margin-top:8px;padding:7px 10px;border-radius:10px;background:#1e112a;border:1.5px solid #f5ee9e;">
        <b id="o3dPopupTitle" style="color:#f5ee9e;font-size:12px;"></b>
        <button type="button" id="o3dMinPopBtn" style="width:auto!important;margin:0;padding:5px 11px;border-radius:99px;background:#0284c7;color:#fff;border:0;font-size:11px;font-weight:900;cursor:pointer;">➖ Thu nhỏ xem 3D</button>
      </div>`;

    const anchor = document.getElementById('keoMainSyncBar') || document.getElementById('step1Card');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(root, anchor.nextSibling);
    else document.body.insertBefore(root, document.body.firstChild);

    root.querySelectorAll('[data-o3qt]').forEach(b => { b.onclick = () => handleStepSelection(b.dataset.o3qt); });
    document.getElementById('o3dZoomOutBtn').onclick = () => { zoomOutAll3D(); minimizeRoomPopup(); };
    document.getElementById('o3dMinPopBtn').onclick = () => { zoomOutAll3D(); minimizeRoomPopup(); };
    document.getElementById('o3dOneTouchBtn').onclick = () => startOneTouchPipeline(false);
    document.getElementById('o3dFollowBtn').onclick = () => { followCamOn = !followCamOn; if (!followCamOn) followAgentId = null; updateHeaderButtons(); };
    document.getElementById('o3dThemeBtn').onclick = () => { themeMode = themeMode === 'pastel' ? 'neon' : 'pastel'; try { localStorage.setItem(THEME_KEY, themeMode); } catch {} updateHeaderButtons(); if (scene) build3DWorld(); };
    document.getElementById('o3dSndBtn').onclick = () => { sndOn = !sndOn; try { localStorage.setItem(SND_KEY, sndOn ? '1' : '0'); } catch {} updateHeaderButtons(); };
    document.getElementById('o3dAuto1Chk').onchange = (e) => { auto1On = e.target.checked; try { localStorage.setItem(AUTO1_KEY, auto1On ? '1' : '0'); } catch {} };
    document.getElementById('o3dQcMiniPill').onclick = () => { if (qcAlertData) showQcPopup(qcAlertData.title, qcAlertData.detail, qcAlertData.nextTab); };

    const newBtn = document.getElementById('clearDraftBtn') || findBtnByText('Bài Mới');
    if (newBtn && newBtn.dataset.o3dNew !== '1') {
      newBtn.dataset.o3dNew = '1';
      newBtn.addEventListener('click', () => { setTimeout(() => { handleStepSelection('idea'); }, 350); });
    }
    const b4 = findBtnByText('AI Quét Sâu Video') || findBtnByText('Lên 1 Kịch Bản Duy Nhất');
    if (b4 && b4.dataset.o3dB4 !== '1') {
      b4.dataset.o3dB4 = '1';
      b4.addEventListener('click', () => {
        if (!auto1On || pipeState !== 'idle' || Date.now() - lastB4ClickAt < 1500) return;
        setTimeout(() => { if (pipeState === 'idle') startOneTouchPipeline(true); }, 180);
      });
    }

    showOnlyTabContent(null); updateHeaderButtons(); initThreeEngine();
  }

  function tick() {
    ensureRootUi(); ensureAnimLoop();
    const s = readLiveState();
    tickPipeline(s);
    if (s.exDis && !exportRunning) { exportRunning = true; runChoreography('exporting'); }
    if (!s.exDis && exportRunning) {
      exportRunning = false; runChoreography('exported'); playChime(true);
      showQcPopup('🎉 Đã Xuất Xong MP4!', 'NV Xuất đã render xong và báo cáo lên Ông Chủ!', 'export');
    }
    if (pipeState === 'idle') {
      if (!s.vCnt && !s.dish && !activeBubbleStep) enterPartyIdleMode();
      else if (s.dish && !lastSnap.dish) {
        leavePartyToWork();
        sendAgent('idea', 'boss', [-8.4, -7.8], 'Chốt món!', { doc: true, endState: 'idle', spd: 3.3, bubble: '💡 Đã chốt món: ' + s.dish.slice(0, 14) });
        setTimeout(() => sendAgent('idea', 'idea', [-12.5, 2.0], 'Đã chốt món', { endState: 'sit', spd: 3.3 }), 3200);
      } else if (s.vCnt > (lastSnap.vCnt || 0)) {
        leavePartyToWork();
        sendAgent('video', 'boss', [-8.4, -7.2], 'Giao video!', { doc: true, endState: 'idle', spd: 3.3, bubble: '🎬 Đã nạp ' + s.vCnt + ' video thô!' });
        if (activeBubbleStep === 'video') renderBubbleForm('video');
        setTimeout(() => sendAgent('video', 'video', [0, 2.6], 'Đã nạp ' + s.vCnt + ' clip', { endState: 'sit', spd: 3.3 }), 3200);
      } else if (s.hasAud && !lastSnap.hasAud) {
        leavePartyToWork();
        sendAgent('audio', 'boss', [-9.5, -7.0], 'Chốt nhạc!', { doc: true, endState: 'idle', spd: 3.3, bubble: '🎵 Đã chốt xong nhạc!' });
        if (activeBubbleStep === 'audio') renderBubbleForm('audio');
        setTimeout(() => sendAgent('audio', 'audio', [12.5, 2.0], 'Nhạc sẵn sàng', { endState: 'sit', spd: 3.3 }), 3200);
      }
    }
    if (openPopupTab === 'review') reorderStep7Center();
    lastSnap = s;
  }

  window.OFFICE_3D_STUDIO = {
    openRoom: (k) => handleStepSelection(k),
    minimize: minimizeRoomPopup,
    zoomOut: zoomOutAll3D,
    run1Touch: () => startOneTouchPipeline(false)
  };

  function boot() {
    ensureRootUi();
    setInterval(tick, 900);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ensureAnimLoop(); });
  }

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else boot();
})();