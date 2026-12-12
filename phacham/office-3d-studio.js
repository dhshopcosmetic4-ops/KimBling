/* office-3d-studio.js V2 — True Three.js 3D Isometric Cutaway Office (Giống 100% SOZO Platform: Tòa Nhà Rộng • Kính Trong Suốt • Người 3D Đủ Tay Chân Bước Đi & Ngồi Ghế • Hologram Server • Zoom Từng Phòng) */
(function () {
  'use strict';

  const THEME_KEY = 'catamthanh_o3d_theme';
  const SND_KEY = 'catamthanh_o3d_snd';
  const AUTO1_KEY = 'catamthanh_o3d_auto1';

  const ROOMS = [
    { key: 'boss',    tab: 'settings', label: '👑 Phòng Sếp & Kẹo',       x: -10, z: -8.5, w: 11, d: 8,  col: 0x38bdf8, hex: '#38BDF8', door: [-10, -3.5], seat: [-10, -9.2] },
    { key: 'qc',      tab: 'review',   label: '🛡️ Trạm Kẹo Kiểm Duyệt',  x: 10,  z: -8.5, w: 11, d: 8,  col: 0xf59e0b, hex: '#F59E0B', door: [10, -3.5],  seat: [10, -9.2] },
    { key: 'idea',    tab: 'step2',    label: '💡 B2: Phòng Ý Tưởng',     x: -12, z: 2.0,  w: 8,  d: 7,  col: 0xf472b6, hex: '#F472B6', door: [-8.5, 2.0], seat: [-12.5, 2.0] },
    { key: 'video',   tab: 'step1',    label: '🎬 B1: Phòng Video Thô',   x: 0,   z: 2.0,  w: 8.5,d: 7,  col: 0x0ea5e9, hex: '#0EA5E9', door: [0, -2.0],   seat: [0, 2.5] },
    { key: 'audio',   tab: 'step3',    label: '🎵 B3: Phòng Âm Thanh',    x: 12,  z: 2.0,  w: 8,  d: 7,  col: 0x10b981, hex: '#10B981', door: [8.5, 2.0],  seat: [12.5, 2.0] },
    { key: 'editor',  tab: 'step4',    label: '🤖 B4-6: AI Siêu Editor',  x: -10, z: 10.5, w: 11, d: 7,  col: 0xa855f7, hex: '#A855F7', door: [-10, 6.2],  seat: [-10, 10.8] },
    { key: 'preview', tab: 'review',   label: '🎨 B7: Studio Preview',    x: 0,   z: 10.5, w: 7,  d: 7,  col: 0xff5ca8, hex: '#FF5CA8', door: [0, 6.2],    seat: [0, 10.8] },
    { key: 'export',  tab: 'export',   label: '💾 B8: Bục Xuất AI',       x: 10,  z: 10.5, w: 11, d: 7,  col: 0x22d3ee, hex: '#22D3EE', door: [10, 6.2],   seat: [10, 11.2] }
  ];

  let themeMode = 'neon', sndOn = true, auto1On = true;
  try { themeMode = localStorage.getItem(THEME_KEY) || 'neon'; } catch {}
  try { sndOn = localStorage.getItem(SND_KEY) !== '0'; } catch {}
  try { auto1On = localStorage.getItem(AUTO1_KEY) !== '0'; } catch {}

  let THREE = null, scene, camera, renderer, controls, raycaster;
  let openPopupTab = null, qcAlertData = null, activeRoomKey = null;
  let pipeState = 'idle', pipeStartedAt = 0, pipeLogs = [], exportRunning = false, lastSnap = {}, lastChoreoKey = '', lastB4ClickAt = 0;
  let camTargetPos = null, camTargetLook = null, demoStep = 0, ac = null;
  let holoRings = [], serverLeds = [], ledTexture = null, ledCtx = null, roomLightEditor = null;
  const agents = {}, clickTargets = [];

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
      if (!ac) ac = new AC(); if (ac.state === 'suspended') ac.resume().catch(() => {});
      const n = ac.currentTime;
      (ok ? [987.7, 1318.5] : [783.9, 987.7]).forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, n + i * 0.08);
        g.gain.setValueAtTime(0.001, n + i * 0.08); g.gain.linearRampToValueAtTime(0.07, n + i * 0.08 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, n + i * 0.08 + 0.2);
        o.connect(g); g.connect(ac.destination); o.start(n + i * 0.08); o.stop(n + i * 0.08 + 0.22);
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

  // ===== TẠO NHÂN VẬT 3D CÓ ĐẦY ĐỦ CHÂN, TAY, THÂN, ĐẦU, TÓC, TÀI LIỆU =====
  function createHumanAgent(cfg) {
    const g = new THREE.Group();
    const hipY = 0.72;

    // Bóng tròn dưới chân
    const sh = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 18),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 })
    );
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02;
    g.add(sh);

    const bodyRoot = new THREE.Group();
    bodyRoot.position.y = hipY;
    g.add(bodyRoot);

    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: cfg.col, roughness: 0.45 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdfc4, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.6 });

    function makeLeg(side) {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.14, 0, 0);
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.64, 10), pantsMat);
      legMesh.position.y = -0.32; legMesh.castShadow = true;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), shoeMat);
      shoe.position.set(0, -0.66, 0.04); shoe.castShadow = true;
      legPivot.add(legMesh, shoe);
      return legPivot;
    }
    const leftLeg = makeLeg(-1), rightLeg = makeLeg(1);
    bodyRoot.add(leftLeg, rightLeg);

    // Thân áo
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.68, 12), shirtMat);
    torso.position.y = 0.34; torso.castShadow = true;
    bodyRoot.add(torso);

    // 2 Tay thật có khớp vai
    function makeArm(side) {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.30, 0.62, 0);
      const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.52, 8), shirtMat);
      armMesh.position.y = -0.24; armMesh.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat);
      hand.position.y = -0.52;
      armPivot.add(armMesh, hand);
      return armPivot;
    }
    const leftArm = makeArm(-1), rightArm = makeArm(1);
    bodyRoot.add(leftArm, rightArm);

    // Tài liệu cầm tay
    const docMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.04, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf5ee9e, emissive: 0xf59e0b, emissiveIntensity: 0.25 })
    );
    docMesh.position.set(0, 0.38, 0.38);
    docMesh.visible = false;
    bodyRoot.add(docMesh);

    // Đầu & Tóc
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), skinMat);
    head.position.y = 0.90; head.castShadow = true;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.y = 0.92;
    bodyRoot.add(head, hair);

    // Biển tên nổi phía trên đầu (Sprite)
    const spCv = document.createElement('canvas'); spCv.width = 256; spCv.height = 72;
    const spTex = new THREE.CanvasTexture(spCv);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: spTex, transparent: true }));
    sp.position.y = 2.05; sp.scale.set(2.4, 0.68, 1);
    g.add(sp);

    const agentObj = {
      name: cfg.name, room: cfg.room, group: g, bodyRoot, leftLeg, rightLeg, leftArm, rightArm, docMesh,
      spCv, spCtx: spCv.getContext('2d'), spTex,
      wp: [], state: cfg.initState || 'sit', endState: cfg.initState || 'sit', msg: cfg.msg || '', doc: false,
      x: cfg.x, z: cfg.z, rotY: 0, phase: Math.random() * 6
    };
    g.position.set(cfg.x, 0, cfg.z);
    updateAgentLabel(agentObj, cfg.msg || cfg.name, cfg.hex);
    scene.add(g);
    return agentObj;
  }

  function updateAgentLabel(a, msg, hexCol) {
    a.msg = msg;
    const c = a.spCtx;
    c.clearRect(0, 0, 256, 72);
    c.fillStyle = 'rgba(15, 23, 42, 0.88)';
    c.beginPath(); c.roundRect(14, 12, 228, 48, 22); c.fill();
    c.strokeStyle = hexCol || '#38BDF8'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#FFFDF7'; c.font = 'bold 21px -apple-system,sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`${a.name}${msg ? ': ' + msg : ''}`.slice(0, 22), 128, 36);
    a.spTex.needsUpdate = true;
  }

  // ===== TẠO BÀN GHẾ, VÁCH KÍNH, CÂY XANH, BẢNG LED, BỤC HOLOGRAM & SERVER SOZO =====
  function makeSpriteLabel(text, hexCol) {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 68;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(15,23,42,0.9)';
    c.beginPath(); c.roundRect(8, 8, 304, 52, 24); c.fill();
    c.strokeStyle = hexCol; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#FFFDF7'; c.font = 'bold 23px -apple-system,sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 160, 34);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
    sp.scale.set(4.2, 0.9, 1);
    return sp;
  }

  function addDeskAndChair(x, z, rotY, accentCol, monitorsCount = 1) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z); grp.rotation.y = rotY;
    const wood = new THREE.MeshStandardMaterial({ color: 0xe2c799, roughness: 0.6 });
    const legM = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.5 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.2), wood);
    top.position.y = 0.85; top.castShadow = true; top.receiveShadow = true;
    grp.add(top);
    [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6), legM);
      leg.position.set(lx, 0.425, lz); grp.add(leg);
    });
    // Màn hình phát sáng
    const scrMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: accentCol, emissiveIntensity: 0.55 });
    for (let i = 0; i < monitorsCount; i++) {
      const mx = monitorsCount === 1 ? 0 : (i - (monitorsCount - 1) / 2) * 0.95;
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.06), scrMat);
      mon.position.set(mx, 1.25, -0.35);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.1), legM);
      stand.position.set(mx, 0.98, -0.35);
      grp.add(mon, stand);
    }
    // Ghế xoay văn phòng
    const chairM = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), chairM);
    seat.position.set(0, 0.48, 0.68);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.08), chairM);
    back.position.set(0, 0.82, 0.96);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 0.45, 8), legM);
    pole.position.set(0, 0.24, 0.68);
    grp.add(seat, back, pole);
    scene.add(grp);
  }

  function addPlant(x, z) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.45, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
    pot.position.set(x, 0.225, z); pot.castShadow = true;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), new THREE.MeshStandardMaterial({ color: themeMode === 'pastel' ? 0xf9a8d4 : 0x10b981, roughness: 0.7 }));
    crown.position.set(x, 0.78, z); crown.castShadow = true;
    scene.add(pot, crown);
  }

  function addGlassWall(x1, z1, x2, z2, h = 2.6) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(x2 - x1, z2 - z1);
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, h, len),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.2 })
    );
    glass.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2);
    glass.rotation.y = ang;
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, len), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5 }));
    frameTop.position.set((x1 + x2) / 2, h, (z1 + z2) / 2); frameTop.rotation.y = ang;
    scene.add(glass, frameTop);
  }

  function build3DWorld() {
    while (scene.children.length) scene.remove(scene.children[0]);
    clickTargets.length = 0; holoRings = []; serverLeds = [];

    const isPastel = themeMode === 'pastel';
    scene.background = new THREE.Color(isPastel ? 0xfce7f3 : 0x0b1120);

    // Ánh sáng 3D chuyên nghiệp (sáng rõ, đổ bóng mềm)
    scene.add(new THREE.HemisphereLight(0xffffff, isPastel ? 0xf4a7bb : 0x1e293b, 0.95));
    const dir = new THREE.DirectionalLight(0xfffdf7, 0.95);
    dir.position.set(16, 28, 18); dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -22; dir.shadow.camera.right = 22;
    dir.shadow.camera.top = 20; dir.shadow.camera.bottom = -20;
    scene.add(dir);

    // Sàn tòa nhà rộng lớn (36 x 28m)
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.6, 28),
      new THREE.MeshStandardMaterial({ color: isPastel ? 0xfdf2f8 : 0x111827, roughness: 0.85 })
    );
    floor.position.set(0, -0.3, 1); floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(34, 34, isPastel ? 0xf9a8d4 : 0x1e293b, isPastel ? 0xfce7f3 : 0x0f172a);
    grid.position.set(0, 0.01, 1);
    scene.add(grid);

    // Tường hậu cắt lát 3D phía Bắc (z = -12.8) & phía Tây (x = -17.5)
    const wallM = new THREE.MeshStandardMaterial({ color: isPastel ? 0xf5f3ff : 0x1e293b, roughness: 0.7 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 3.6, 0.4), wallM);
    backWall.position.set(0, 1.8, -12.8); backWall.receiveShadow = true;
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.6, 28), wallM);
    leftWall.position.set(-17.8, 1.8, 1); leftWall.receiveShadow = true;
    scene.add(backWall, leftWall);

    // Bảng LED treo tường Cực Đại tại Phòng Sếp
    ledTexture = new THREE.CanvasTexture((() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 192;
      ledCtx = c.getContext('2d'); return c;
    })());
    const ledBoard = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 2.5, 0.2),
      new THREE.MeshStandardMaterial({ map: ledTexture, emissive: 0x111827 })
    );
    ledBoard.position.set(-10, 2.2, -12.5);
    scene.add(ledBoard);

    // Các phòng ban + Sàn màu + Vách kính + Biển tên clickable
    ROOMS.forEach(r => {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(r.w, 0.06, r.d),
        new THREE.MeshStandardMaterial({ color: isPastel ? 0xffffff : 0x162036, roughness: 0.6 })
      );
      pad.position.set(r.x, 0.03, r.z); pad.receiveShadow = true;
      pad.userData = { roomKey: r.key };
      scene.add(pad);
      clickTargets.push(pad);

      // Viền phát sáng sàn mỗi phòng
      const border = new THREE.LineLoop(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(r.w, 0.07, r.d)),
        new THREE.LineBasicMaterial({ color: r.col })
      );
      border.position.set(r.x, 0.035, r.z);
      scene.add(border);

      // Biển tên nổi
      const lbl = makeSpriteLabel(r.label, r.hex);
      lbl.position.set(r.x, 3.3, r.z - r.d / 2 + 0.4);
      lbl.userData = { roomKey: r.key };
      scene.add(lbl);
      clickTargets.push(lbl);
    });

    // Vách kính cắt lát ngăn các phòng (chừa cửa đi rộng!)
    addGlassWall(-4.2, -12.5, -4.2, -4.5); // giữa Sếp và Sảnh trên
    addGlassWall(4.2, -12.5, 4.2, -4.5);   // giữa QC và Sảnh trên
    addGlassWall(-15.5, -4.5, -11.5, -4.5); addGlassWall(-8.5, -4.5, -4.5, -4.5);
    addGlassWall(4.5, -4.5, 8.5, -4.5); addGlassWall(11.5, -4.5, 15.5, -4.5);
    addGlassWall(-5.8, -1.5, -5.8, 5.5); addGlassWall(5.8, -1.5, 5.8, 5.5);
    addGlassWall(-4.2, 7.0, -4.2, 14.0); addGlassWall(4.2, 7.0, 4.2, 14.0);

    // Bàn họp tròn + Biểu đồ cột 3D ở hành lang trung tâm (giống 00:15 của SOZO!)
    const confTbl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    confTbl.position.set(0, 0.85, -8.2);
    const confLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.5, 0.85, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    confLeg.position.set(0, 0.42, -8.2);
    scene.add(confTbl, confLeg);
    [0x38bdf8, 0xf97316, 0xff5ca8, 0x10b981].forEach((bc, idx) => {
      const h = 0.35 + idx * 0.22;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, h, 0.25), new THREE.MeshStandardMaterial({ color: bc, emissive: bc, emissiveIntensity: 0.35 }));
      bar.position.set(-0.45 + idx * 0.3, 0.91 + h / 2, -8.2);
      scene.add(bar);
    });

    // Nội thất từng phòng
    addDeskAndChair(-10, -10.0, 0, 0x38bdf8, 2); // Sếp
    addDeskAndChair(10, -10.0, 0, 0xf59e0b, 1);  // Kẹo QC
    addDeskAndChair(-12.5, 1.2, 0, 0xf472b6, 1); // Ý tưởng
    addDeskAndChair(0, 1.8, 0, 0x0ea5e9, 2);     // Video thô
    addDeskAndChair(12.5, 1.2, 0, 0x10b981, 2);  // Âm thanh
    addDeskAndChair(-10, 11.4, Math.PI, 0xa855f7, 3); // AI Editor (3 màn hình!)
    addDeskAndChair(0, 11.4, Math.PI, 0xff5ca8, 1);   // Studio Preview

    // Đèn phòng AI Editor (sáng rực khi chạy)
    roomLightEditor = new THREE.PointLight(0xff5ca8, 0.2, 12);
    roomLightEditor.position.set(-10, 4.2, 10.5);
    scene.add(roomLightEditor);

    // BỤC HOLOGRAM & 4 TỦ SERVER SOZO Ở PHÒNG XUẤT (B8)
    const podBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.3, 24), new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0ea5e9, emissiveIntensity: 0.35 }));
    podBase.position.set(10, 0.18, 10.8);
    scene.add(podBase);
    [1.9, 1.35].forEach((rad, i) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.06, 8, 32),
        new THREE.MeshBasicMaterial({ color: i === 0 ? 0x22d3ee : 0xff5ca8 })
      );
      ring.rotation.x = Math.PI / 2; ring.position.set(10, 0.4 + i * 0.25, 10.8);
      scene.add(ring); holoRings.push(ring);
    });
    // 4 Tủ Server đen cao đứng quanh bục
    const srvM = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });
    [[6.8, 9.0], [6.8, 12.2], [13.2, 9.0], [13.2, 12.2]].forEach(([sx, sz], si) => {
      const srv = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, 1.1), srvM);
      srv.position.set(sx, 1.3, sz); srv.castShadow = true;
      scene.add(srv);
      for (let l = 0; l < 4; l++) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.07, 0.08), new THREE.MeshBasicMaterial({ color: (si + l) % 2 === 0 ? 0x22d3ee : 0xff5ca8 }));
        led.position.set(sx, 0.6 + l * 0.45, sz + 0.56);
        scene.add(led); serverLeds.push(led);
      }
    });

    // Cây trang trí thoáng đẹp
    [[-15.2, -11.5], [15.2, -11.5], [-15.2, 4.5], [15.2, 4.5], [-15.2, 13.5], [5.0, 13.5]].forEach(([px, pz]) => addPlant(px, pz));

    // Tạo 8 Nhân vật 3D thật sự (đủ thân, tay, chân!)
    const agDefs = {
      boss:   { name: 'Ông Chủ',   room: 'boss',    x: -10,  z: -9.2, col: 0x38bdf8, hair: 0x1e293b, hex: '#38BDF8', initState: 'sit',  msg: 'Điều hành' },
      keo:    { name: 'Kẹo QC',    room: 'qc',      x: 10,   z: -9.2, col: 0xff5ca8, hair: 0x160d1e, hex: '#FF5CA8', initState: 'sit',  msg: 'Kiểm duyệt' },
      idea:   { name: 'Ý Tưởng',   room: 'idea',    x: -12.5,z: 2.0,  col: 0xf472b6, hair: 0x4a2c1d, hex: '#F472B6', initState: 'sit',  msg: 'Chờ SP' },
      video:  { name: 'Video Thô', room: 'video',   x: 0,    z: 2.6,  col: 0x0ea5e9, hair: 0x0f172a, hex: '#0EA5E9', initState: 'sit',  msg: 'Chờ clip' },
      audio:  { name: 'DJ Nhạc',   room: 'audio',   x: 12.5, z: 2.0,  col: 0x10b981, hair: 0x1e293b, hex: '#10B981', initState: 'sit',  msg: 'Chờ nhạc' },
      editor: { name: 'AI Editor', room: 'editor',  x: -10,  z: 10.6, col: 0xa855f7, hair: 0x312e81, hex: '#A855F7', initState: 'sit',  msg: 'Chờ lệnh' },
      prev:   { name: 'Canva 2',   room: 'preview', x: 0,    z: 10.6, col: 0xfb7185, hair: 0x7c2d12, hex: '#FB7185', initState: 'sit',  msg: 'DNA V2' },
      exp:    { name: 'Xuất MP4',  room: 'export',  x: 10,   z: 8.2,  col: 0x22d3ee, hair: 0x0f172a, hex: '#22D3EE', initState: 'idle', msg: 'Đợi xuất' }
    };
    for (const k in agDefs) agents[k] = createHumanAgent(agDefs[k]);
  }

  // ===== ĐƯỜNG ĐI HÀNH LANG & HOẠT CẢNH CHÂN THẬT =====
  function corridorPath(fromKey, toKey, endSpot) {
    const r1 = findRoom(fromKey), r2 = findRoom(toKey);
    if (!r1 || !r2) return [endSpot];
    const pts = [r1.door];
    const corrZ1 = r1.z < -4 ? -3.2 : (r1.z < 5 ? -3.2 : 6.2);
    const corrZ2 = r2.z < -4 ? -3.2 : (r2.z < 5 ? -3.2 : 6.2);
    pts.push([r1.door[0], corrZ1]);
    if (Math.abs(corrZ1 - corrZ2) > 1) { pts.push([5.0, corrZ1]); pts.push([5.0, corrZ2]); }
    pts.push([r2.door[0], corrZ2]);
    pts.push(r2.door);
    pts.push(endSpot || r2.seat);
    return pts;
  }

  function sendAgent(id, roomKey, spot, msg, hasDoc, endState = 'sit') {
    const a = agents[id]; if (!a) return;
    a.wp = corridorPath(a.room, roomKey, spot);
    a.room = roomKey; a.doc = !!hasDoc; a.endState = endState;
    updateAgentLabel(a, msg, findRoom(roomKey)?.hex || '#38BDF8');
  }

  function runChoreography(phase) {
    if (phase === lastChoreoKey || !agents.idea) return;
    lastChoreoKey = phase;
    if (phase === 'idea') {
      sendAgent('idea', 'video', [-1.2, 2.2], 'Kêu Video Thô!', true, 'think');
      pushLog('Ý Tưởng', '💡 NV Ý Tưởng đi bộ sang phòng Video Thô gọi nhận việc!');
    } else if (phase === 'audio_work') {
      sendAgent('audio', 'boss', [-8.5, -7.8], 'Nhận việc Sếp!', true, 'idle');
      sendAgent('idea', 'idea', [-12.5, 2.0], 'Làm ý tưởng', false, 'sit');
      sendAgent('video', 'video', [0, 2.6], 'Lọc clip thô', false, 'sit');
      setTimeout(() => { if (pipeState === 'idle') sendAgent('audio', 'audio', [12.5, 2.0], 'Làm nhạc', false, 'sit'); }, 2600);
      pushLog('Đội Ngũ', '🎵 NV Âm Thanh lên phòng Sếp nhận việc rồi 3 bạn về phòng làm!');
    } else if (phase === 'one_touch') {
      sendAgent('idea', 'editor', [-11.5, 10.2], 'Giao ý tưởng!', true, 'idle');
      sendAgent('video', 'editor', [-8.5, 10.2], 'Giao video!', true, 'idle');
      sendAgent('audio', 'editor', [-10.0, 9.0], 'Giao nhạc!', true, 'idle');
      updateAgentLabel(agents.editor, '⚡ Đang dựng!', '#A855F7');
      pushLog('AI Editor', '💡 Đèn phòng AI Editor bật sáng — 3 NV mang tài liệu sang!');
    } else if (phase === 'qc_review') {
      sendAgent('idea', 'idea', [-12.5, 2.0], '✅ Xong!', false, 'sit');
      sendAgent('video', 'video', [0, 2.6], '✅ Xong!', false, 'sit');
      sendAgent('audio', 'audio', [12.5, 2.0], '✅ Xong!', false, 'sit');
      sendAgent('editor', 'qc', [8.8, -8.5], 'Trình Kẹo QC!', true, 'idle');
      updateAgentLabel(agents.keo, '🛡️ Đang chấm...', '#F59E0B');
      pushLog('Kẹo QC', '🛡️ AI Editor mang bản dựng sang Trạm Kẹo Kiểm Duyệt!');
    } else if (phase === 'preview') {
      sendAgent('editor', 'boss', [-8.4, -7.8], '📱 Xem Preview!', true, 'idle');
      sendAgent('prev', 'preview', [0, 10.8], 'Canva DNA2', false, 'sit');
      sendAgent('exp', 'export', [10, 8.2], '⏳ Đợi Sếp xuất', false, 'think');
      pushLog('Phòng Sếp', '🎬 Trình Preview lên Ông Chủ — NV Xuất đang đợi bấm xuất!');
    } else if (phase === 'exporting') {
      sendAgent('editor', 'editor', [-10, 10.6], '✅ Đã giao', false, 'sit');
      sendAgent('exp', 'export', [10, 10.8], '💾 Đang xuất MP4!', true, 'work');
      pushLog('Xuất MP4', '💾 NV Xuất chạy về bục Hologram bấm render MP4!');
    } else if (phase === 'exported') {
      sendAgent('exp', 'boss', [-8.4, -7.8], '✅ Xuất xong!', true, 'idle');
      pushLog('Xuất MP4', '🎉 Đã xuất xong MP4 — báo cáo Ông Chủ!');
    }
  }

  function updateAgents3D(dt, ts) {
    const walkSpd = 5.4;
    for (const k in agents) {
      const a = agents[k];
      a.docMesh.visible = !!a.doc;
      if (a.wp.length) {
        const tg = a.wp[0], dx = tg[0] - a.x, dz = tg[1] - a.z, d = Math.hypot(dx, dz);
        if (d < 0.16) {
          a.x = tg[0]; a.z = tg[1]; a.wp.shift();
          a.state = a.wp.length ? 'walk' : (a.endState || 'sit');
        } else {
          a.x += (dx / d) * walkSpd * dt; a.z += (dz / d) * walkSpd * dt;
          a.state = 'walk';
          a.rotY = Math.atan2(dx, dz);
        }
        // Dáng đi bộ chuẩn: sải chân luân phiên + vung tay đối xứng (KHÔNG nhảy tưng tưng!)
        a.phase += dt * 9.5;
        a.bodyRoot.position.y = 0.72 + Math.abs(Math.cos(a.phase)) * 0.03;
        a.leftLeg.rotation.x = Math.sin(a.phase) * 0.65;
        a.rightLeg.rotation.x = -Math.sin(a.phase) * 0.65;
        a.leftArm.rotation.x = -Math.sin(a.phase) * 0.55;
        a.rightArm.rotation.x = a.doc ? -0.9 : Math.sin(a.phase) * 0.55;
      } else if (a.state === 'sit') {
        // Ngồi lên ghế bấm máy tính!
        a.rotY = a.room === 'editor' || a.room === 'preview' ? 0 : Math.PI;
        a.bodyRoot.position.y = 0.48;
        a.leftLeg.rotation.x = -Math.PI * 0.45;
        a.rightLeg.rotation.x = -Math.PI * 0.45;
        a.leftArm.rotation.x = -1.05 + Math.sin(ts * 0.015 + a.phase) * 0.12;
        a.rightArm.rotation.x = -1.05 + Math.cos(ts * 0.015 + a.phase) * 0.12;
      } else if (a.state === 'think') {
        // Đứng gật gù suy nghĩ, 1 tay chống cằm
        a.bodyRoot.position.y = 0.72;
        a.leftLeg.rotation.x = 0; a.rightLeg.rotation.x = 0;
        a.leftArm.rotation.x = 0; a.rightArm.rotation.x = -1.75 + Math.sin(ts * 0.005) * 0.1;
      } else {
        a.bodyRoot.position.y = 0.72;
        a.leftLeg.rotation.x = 0; a.rightLeg.rotation.x = 0;
        a.leftArm.rotation.x = 0; a.rightArm.rotation.x = a.doc ? -0.95 : 0;
      }
      a.group.position.set(a.x, 0, a.z);
      a.group.rotation.y = a.rotY;
    }
  }

  let lastLedDraw = 0;
  function updateLedBoard(s, ts) {
    if (!ledCtx || ts - lastLedDraw < 800) return;
    lastLedDraw = ts;
    ledCtx.fillStyle = '#070b14'; ledCtx.fillRect(0, 0, 512, 192);
    ledCtx.strokeStyle = '#ff5ca8'; ledCtx.lineWidth = 6; ledCtx.strokeRect(4, 4, 504, 184);
    ledCtx.fillStyle = '#38bdf8'; ledCtx.font = 'bold 28px sans-serif'; ledCtx.fillText('AI STUDIO 3D • 24/7', 24, 44);
    ledCtx.fillStyle = '#f5ee9e'; ledCtx.font = 'bold 30px sans-serif';
    ledCtx.fillText(s.dish ? s.dish.slice(0, 22) : 'Đang chờ tên món...', 24, 96);
    ledCtx.fillStyle = '#a7f3d0'; ledCtx.font = 'bold 24px sans-serif';
    ledCtx.fillText(`🎬 ${s.vCnt} Video  •  🎵 ${s.hasAud ? 'Nhạc OK' : 'Chưa chốt'}  •  🎞️ ${s.scCnt} Cảnh`, 24, 150);
    ledTexture.needsUpdate = true;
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

  let prevAnimT = 0;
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

    if (camTargetPos && camTargetLook && controls) {
      camera.position.lerp(camTargetPos, 0.09);
      controls.target.lerp(camTargetLook, 0.09);
      if (camera.position.distanceTo(camTargetPos) < 0.25) { camTargetPos = null; camTargetLook = null; }
    }
    if (controls) controls.update();

    updateLedBoard(readLiveState(), ts);
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate3D);
  }

  function ensureAnimLoop() {
    if (!rafId && renderer && openPopupTab !== 'review' && openPopupTab !== 'export' && document.visibilityState === 'visible') {
      prevAnimT = 0; rafId = requestAnimationFrame(animate3D);
    }
  }

  function zoomToRoom3D(room) {
    if (!room || !camera) return;
    activeRoomKey = room.key;
    camTargetLook = new THREE.Vector3(room.x, 0.8, room.z);
    camTargetPos = new THREE.Vector3(room.x + 6.5, 8.2, room.z + 8.5);
  }
  function zoomOutAll3D() {
    if (!camera) return;
    activeRoomKey = null;
    camTargetLook = new THREE.Vector3(0, 0, 1.5);
    camTargetPos = new THREE.Vector3(20, 22, 23);
  }

  // ===== TƯƠNG TÁC POPUP & PIPELINE =====
  function findBtnByText(sub) {
    for (const b of document.querySelectorAll('button')) {
      if (b.closest?.('#keoPopupOverlay,#o3dRoot,#o3dQcModal')) continue;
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

  function showOnlyTabContent(tabKey) {
    openPopupTab = tabKey;
    const tb = tabKey ? document.querySelector(`#ktabNavBar [data-ktab="${tabKey}"]`) : null;
    if (tb) tb.click();
    if (!document.getElementById('o3dHideCss')) {
      const st = document.createElement('style'); st.id = 'o3dHideCss';
      st.textContent = 'body.o3d-zoom-overview .koff-step-card, body.o3d-zoom-overview #step1Card, body.o3d-zoom-overview #reviewCard, body.o3d-zoom-overview #exportCard, body.o3d-zoom-overview #settingsCard{display:none !important;}';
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
    if (room.key === 'qc') {
      showQcPopup('🛡️ Trạm Kẹo Kiểm Duyệt', 'Kẹo đang giám sát dự án. Bấm "Duyệt & Mở Phòng" để vào thẳng Preview Bước 7 hoặc thu nhỏ để ngắm các Agent 3D di chuyển!', 'review');
      return;
    }
    showOnlyTabContent(room.tab);
    const wrap = document.getElementById('o3dCanvasWrap');
    if (wrap) wrap.style.height = (room.tab === 'review' || room.tab === 'export') ? '150px' : '220px';
    if (renderer && wrap) renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  }

  function minimizeRoomPopup() {
    showOnlyTabContent(null);
    const wrap = document.getElementById('o3dCanvasWrap');
    if (wrap) wrap.style.height = '340px';
    if (renderer && wrap) renderer.setSize(wrap.clientWidth, wrap.clientHeight);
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
        modal.style.display = 'none'; minimizeRoomPopup();
        const mini = document.getElementById('o3dQcMiniPill'); if (mini) mini.style.display = 'inline-flex';
      };
      document.getElementById('o3dQcOkBtn').onclick = () => {
        modal.style.display = 'none';
        const mini = document.getElementById('o3dQcMiniPill'); if (mini) mini.style.display = 'none';
        const rm = findRoom(qcAlertData?.nextTab || 'review'); if (rm) openRoomPopup(rm);
      };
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
    if (!s.vCnt) { openRoomPopup(findRoom('video')); return; }
    ensureStep5AiEnabled();
    pipeStartedAt = Date.now(); pipeLogs = [];
    minimizeRoomPopup(); zoomOutAll3D();
    runChoreography('one_touch');

    if (!skipClickB4 && !s.approved) {
      const b4 = findBtnByText('AI Quét Sâu Video') || findBtnByText('Lên 1 Kịch Bản Duy Nhất');
      if (!b4) { pushLog('Lỗi', 'Không thấy nút Bước 4!'); return; }
      pipeState = 'wait_b4_ok'; lastB4ClickAt = Date.now(); b4.click();
    } else if (s.approved && (!s.hasAud || !s.b6Ready)) {
      pipeState = 'wait_audio';
      window.AUDIO_VAULT_DIRECTOR?.composeNow?.().catch(() => {});
    } else if (s.approved && s.b6Ready) {
      pipeState = 'click_step6';
    } else {
      pipeState = 'wait_b4_ok';
    }
    updateHeaderButtons();
  }

  function tickPipeline(s) {
    if (pipeState === 'idle') return;
    if (Date.now() - pipeStartedAt > 240000) { pipeState = 'idle'; pushLog('Hệ thống', '⏱️ Hết giờ chờ.'); updateHeaderButtons(); return; }
    if (pipeState === 'wait_b4_ok') {
      const ok = findAndClickOkDraftBtn(); if (ok) pushLog('Biên Kịch', `✅ Tự bấm "${ok}"!`);
      if (s.approved) {
        pushLog('Biên Kịch', '✅ Đã duyệt kịch bản!');
        if (s.hasAud && s.b6Ready) pipeState = 'click_step6';
        else { pipeState = 'wait_audio'; pushLog('DJ Nhạc', '🎵 Tự phối Kho Tủ & Chốt nhạc Bước 3...'); window.AUDIO_VAULT_DIRECTOR?.composeNow?.().catch(() => {}); }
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
        pipeState = 'done';
        runChoreography('qc_review'); playChime(true);
        setTimeout(() => {
          pipeState = 'idle'; runChoreography('preview'); updateHeaderButtons();
          openRoomPopup(findRoom('preview'));
          showQcPopup('🛡️ Kẹo QC Trình Duyệt!', `Đã dựng xong ${s.scCnt} cảnh (${Number(s.totDur || 0).toFixed(1)}s) + Hook DNA V2! Bấm "Duyệt & Mở Phòng" để chỉnh tại Tab 7 Preview hoặc thu nhỏ ngắm 3D!`, 'review');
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

  function updateHeaderButtons() {
    const b1 = document.getElementById('o3dOneTouchBtn');
    if (b1) {
      const working = pipeState !== 'idle' && pipeState !== 'done';
      b1.disabled = working;
      b1.textContent = working ? '⏳ Tòa nhà đang chạy quy trình...' : '🚀 1 CHẠM LÀM HẾT (B4 → B5 → B6 → PREVIEW B7)';
    }
    const thB = document.getElementById('o3dThemeBtn'); if (thB) thB.textContent = themeMode === 'pastel' ? '🌸 Pastel' : '🌃 SOZO Đêm';
    const snB = document.getElementById('o3dSndBtn'); if (snB) snB.textContent = sndOn ? '🔊' : '🔇';
  }

  async function initThreeEngine() {
    const wrap = document.getElementById('o3dCanvasWrap');
    if (!wrap || renderer) return;
    try {
      if (!window.THREE) await loadScript('https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js');
      THREE = window.THREE;
      if (!THREE.OrbitControls) await loadScript('https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js');
    } catch (e) {
      wrap.innerHTML = `<div style="padding:20px;text-align:center;color:#fca5a5;">⚠️ Chưa tải được Three.js 3D: ${e.message}</div>`;
      return;
    }

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, wrap.clientWidth / Math.max(1, wrap.clientHeight), 0.5, 160);
    camera.position.set(20, 22, 23);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(wrap.clientWidth, wrap.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    wrap.innerHTML = '';
    wrap.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.25; controls.minDistance = 8; controls.maxDistance = 42;
    controls.target.set(0, 0, 1.5);

    raycaster = new THREE.Raycaster();
    build3DWorld();

    // Tap vào phòng để Zoom In + mở Popup
    let pDown = null;
    renderer.domElement.addEventListener('pointerdown', (e) => { pDown = { x: e.clientX, y: e.clientY }; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!pDown) return;
      const dist = Math.hypot(e.clientX - pDown.x, e.clientY - pDown.y);
      pDown = null;
      if (dist > 10) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(clickTargets, false);
      if (hits.length && hits[0].object?.userData?.roomKey) {
        openRoomPopup(findRoom(hits[0].object.userData.roomKey));
      }
    });

    window.addEventListener('resize', () => {
      if (!renderer || !wrap) return;
      camera.aspect = wrap.clientWidth / Math.max(1, wrap.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(wrap.clientWidth, wrap.clientHeight);
    });

    ensureAnimLoop();
  }

  function ensureRootUi() {
    hideOldTabsAndOffices();
    if (document.getElementById('o3dRoot')) return;

    const root = document.createElement('div');
    root.id = 'o3dRoot';
    root.style.cssText = 'max-width:760px;margin:6px auto 8px;padding:9px;border-radius:16px;background:linear-gradient(135deg,#160d1e,#0f172a);border:2px solid #ff64a8;color:#fffdf7;';
    root.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;margin-bottom:7px;flex-wrap:wrap;">
        <b style="color:#f5ee9e;font-size:12.5px;">🏢 Tòa Nhà Agent 3D (Xoay 360° • Chạm Phòng Để Zoom)</b>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          <button type="button" id="o3dQcMiniPill" style="display:none;width:auto;margin:0;padding:4px 9px;border-radius:99px;background:#f59e0b;color:#160d1e;border:0;font-size:10.5px;font-weight:900;cursor:pointer;">🛡️ Mở QC</button>
          <button type="button" id="o3dZoomOutBtn" style="width:auto;margin:0;padding:4px 9px;border-radius:99px;background:#0284c7;color:#fff;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">🔍 Toàn cảnh</button>
          <button type="button" id="o3dThemeBtn" style="width:auto;margin:0;padding:4px 9px;border-radius:99px;background:#334155;color:#f5ee9e;border:1px solid #f4a7bb;font-size:10.5px;font-weight:800;cursor:pointer;"></button>
          <button type="button" id="o3dDemoBtn" style="width:auto;margin:0;padding:4px 8px;border-radius:99px;background:#334155;color:#7dd3fc;border:0;font-size:10.5px;font-weight:800;cursor:pointer;">🎬 Diễn hoạt</button>
          <button type="button" id="o3dSndBtn" style="width:auto;margin:0;padding:4px 8px;border-radius:99px;background:#059669;color:#fff;border:0;font-size:10.5px;font-weight:800;cursor:pointer;"></button>
        </div>
      </div>
      <div id="o3dCanvasWrap" style="width:100%;height:340px;border-radius:12px;overflow:hidden;background:#070b14;margin-bottom:7px;display:flex;align-items:center;justify-content:center;color:#7dd3fc;font-size:12px;">⏳ Đang khởi tạo Tòa Nhà 3D...</div>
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

    document.getElementById('o3dZoomOutBtn').onclick = () => { zoomOutAll3D(); minimizeRoomPopup(); };
    document.getElementById('o3dMinPopBtn').onclick = () => { zoomOutAll3D(); minimizeRoomPopup(); };
    document.getElementById('o3dOneTouchBtn').onclick = () => startOneTouchPipeline(false);
    document.getElementById('o3dThemeBtn').onclick = () => {
      themeMode = themeMode === 'pastel' ? 'neon' : 'pastel';
      try { localStorage.setItem(THEME_KEY, themeMode); } catch {}
      updateHeaderButtons();
      if (scene) build3DWorld();
    };
    document.getElementById('o3dSndBtn').onclick = () => { sndOn = !sndOn; try { localStorage.setItem(SND_KEY, sndOn ? '1' : '0'); } catch {} updateHeaderButtons(); };
    document.getElementById('o3dAuto1Chk').onchange = (e) => { auto1On = e.target.checked; try { localStorage.setItem(AUTO1_KEY, auto1On ? '1' : '0'); } catch {} };
    document.getElementById('o3dDemoBtn').onclick = () => {
      const phs = ['idea', 'audio_work', 'one_touch', 'qc_review', 'preview', 'exporting', 'exported'];
      demoStep = (demoStep + 1) % phs.length;
      runChoreography(phs[demoStep]);
    };
    document.getElementById('o3dQcMiniPill').onclick = () => { if (qcAlertData) showQcPopup(qcAlertData.title, qcAlertData.detail, qcAlertData.nextTab); };

    const b4 = findBtnByText('AI Quét Sâu Video') || findBtnByText('Lên 1 Kịch Bản Duy Nhất');
    if (b4 && b4.dataset.o3dB4 !== '1') {
      b4.dataset.o3dB4 = '1';
      b4.addEventListener('click', () => {
        if (!auto1On || pipeState !== 'idle' || Date.now() - lastB4ClickAt < 1500) return;
        setTimeout(() => { if (pipeState === 'idle') startOneTouchPipeline(true); }, 180);
      });
    }

    showOnlyTabContent(null);
    updateHeaderButtons();
    initThreeEngine();
  }

  function tick() {
    ensureRootUi();
    ensureAnimLoop();
    const s = readLiveState();
    tickPipeline(s);
    if (s.exDis && !exportRunning) { exportRunning = true; runChoreography('exporting'); }
    if (!s.exDis && exportRunning) {
      exportRunning = false; runChoreography('exported'); playChime(true);
      showQcPopup('🎉 Đã Xuất Xong MP4!', 'NV Xuất đã render xong và báo cáo lên Ông Chủ!', 'export');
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