// BỘ CHỈNH MÀU GPU 4 TẦNG HYBRID V6 (TỰ ĐO TRUNG TÂM + KHỬ ÁM VÀNG + CHỐNG CHÓI + TẮT MỜ HẬU CẢNH)
// Tối ưu chạy phần cứng WebGL trên iPhone Safari • Tự thích nghi mọi cảnh quay quán/đồ ăn/spa
window.FILTERS_WEBGL = {
  _canvas: null,
  _gl: null,
  _prog: null,
  _tex: null,
  _locs: null,
  _probeCanvas: null,
  _probeCtx: null,
  _probeTick: 0,
  _autoState: { dExp: 0, dCon: 0, dHi: 0, dSh: 0, dTemp: 0, dSkinB: 0, dDodge: 0, lastCenterY: -1 },

  PRESETS: {
    '4k-sharp': {
      exposure: 0.04, contrast: 0.11, highlights: -0.32, shadows: 0.22, temp: -0.10,
      skinBright: 0.08, skinRosy: 0.05, foodWarm: 0.04, foliageGreen: 0.08,
      skyBlue: 0.06, sunsetGlow: 0.0, skinSoft: 0.0, sharpness: 0.72, bwAmount: 0.0,
      dodgePop: 0.10, bgBlur: 0.0
    },
    'fresh-clear': {
      exposure: 0.06, contrast: 0.10, highlights: -0.34, shadows: 0.25, temp: -0.14,
      skinBright: 0.14, skinRosy: 0.09, foodWarm: 0.03, foliageGreen: 0.16,
      skyBlue: 0.14, sunsetGlow: 0.0, skinSoft: 0.0, sharpness: 0.66, bwAmount: 0.0,
      dodgePop: 0.11, bgBlur: 0.0
    },
    'anti-glare': {
      exposure: 0.02, contrast: 0.12, highlights: -0.60, shadows: 0.28, temp: -0.11,
      skinBright: 0.10, skinRosy: 0.05, foodWarm: 0.04, foliageGreen: 0.08,
      skyBlue: 0.12, sunsetGlow: 0.0, skinSoft: 0.0, sharpness: 0.65, bwAmount: 0.0,
      dodgePop: 0.08, bgBlur: 0.0
    },
    'rosy-skin': {
      exposure: 0.05, contrast: 0.09, highlights: -0.30, shadows: 0.24, temp: -0.11,
      skinBright: 0.18, skinRosy: 0.20, foodWarm: 0.02, foliageGreen: 0.04,
      skyBlue: 0.05, sunsetGlow: 0.0, skinSoft: 0.08, sharpness: 0.60, bwAmount: 0.0,
      dodgePop: 0.11, bgBlur: 0.0, hasPerson: 1
    },
    'spa-glow': {
      exposure: 0.07, contrast: 0.08, highlights: -0.36, shadows: 0.28, temp: -0.15,
      skinBright: 0.24, skinRosy: 0.18, foodWarm: 0.0, foliageGreen: 0.04,
      skyBlue: 0.05, sunsetGlow: 0.0, skinSoft: 0.10, sharpness: 0.66, bwAmount: 0.0,
      dodgePop: 0.13, bgBlur: 0.0, hasPerson: 1
    },
    'fb-cinematic': {
      exposure: 0.03, contrast: 0.14, highlights: -0.42, shadows: 0.22, temp: -0.06,
      skinBright: 0.08, skinRosy: 0.05, foodWarm: 0.12, foliageGreen: 0.08,
      skyBlue: 0.08, sunsetGlow: 0.0, skinSoft: 0.0, sharpness: 0.68, bwAmount: 0.0,
      dodgePop: 0.09, bgBlur: 0.0
    },
    'sunset-glow': {
      exposure: 0.04, contrast: 0.11, highlights: -0.38, shadows: 0.20, temp: 0.12,
      skinBright: 0.08, skinRosy: 0.08, foodWarm: 0.14, foliageGreen: -0.02,
      skyBlue: -0.02, sunsetGlow: 0.48, skinSoft: 0.0, sharpness: 0.60, bwAmount: 0.0,
      dodgePop: 0.09, bgBlur: 0.0
    },
    'bw-moody': {
      exposure: 0.02, contrast: 0.22, highlights: -0.32, shadows: 0.16, temp: 0.0,
      skinBright: 0.0, skinRosy: 0.0, foodWarm: 0.0, foliageGreen: 0.0,
      skyBlue: 0.0, sunsetGlow: 0.0, skinSoft: 0.0, sharpness: 0.66, bwAmount: 1.0,
      dodgePop: 0.0, bgBlur: 0.0
    }
  },

  sanitizeParams: function (p) {
    const clamp = (v, lo, hi, def = 0) => {
      const n = Number(v);
      return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def;
    };
    const src = p || {};
    let exp = Number(clamp(src.exposure, -0.30, 0.35, 0).toFixed(3));
    const con = Number(clamp(src.contrast, -0.20, 0.35, 0).toFixed(3));
    let hi = Number(clamp(src.highlights, -0.80, 0.20, 0).toFixed(3));
    let sh = Number(clamp(src.shadows, -0.15, 0.55, 0).toFixed(3));
    const bw = Number(clamp(src.bwAmount, 0.0, 1.0, 0).toFixed(3));
    const sun = Number(clamp(src.sunsetGlow, 0.0, 0.75, 0).toFixed(3));
    let sharp = Number(clamp(src.sharpness, 0.0, 0.85, 0).toFixed(3));
    let fw = Number(clamp(src.foodWarm, -0.20, 0.30, 0).toFixed(3));
    const hasPers = src.hasPerson ? 1 : 0;

    const hasGrade = (Math.abs(exp) + Math.abs(con) + Math.abs(hi) + Math.abs(sh) + Math.abs(sharp)) > 0.01;
    if (hasGrade) {
      if (sharp < 0.50) sharp = 0.60;
      if (exp < 0.02 && sh < 0.16 && bw < 0.5) sh = 0.20;
      if (hi > -0.20 && bw < 0.5) hi = -0.26;
      if (sun < 0.15 && fw > 0.14) fw = 0.08;
    }

    let tempVal = 0;
    if (src.temp !== undefined) tempVal = Number(clamp(src.temp, -0.35, 0.35, 0).toFixed(3));
    else if (hasGrade && bw < 0.5 && sun < 0.15) tempVal = fw > 0.10 ? -0.07 : -0.12;

    let safeSoft = clamp(src.skinSoft, 0.0, 0.20, 0);
    if (!hasPers) safeSoft = 0.0;
    else safeSoft = Math.min(safeSoft, 0.12);

    let autoDodge = 0;
    if (src.dodgePop === undefined && bw < 0.5 && hasGrade) {
      if (hi <= -0.45 || exp <= -0.04) autoDodge = 0.08;
      else if (exp >= 0.03 || sh >= 0.14) autoDodge = 0.11;
      else autoDodge = 0.09;
    }

    return {
      exposure: exp,
      contrast: con,
      highlights: hi,
      shadows: sh,
      temp: tempVal,
      skinBright: Number(clamp(src.skinBright, -0.10, 0.40, 0).toFixed(3)),
      skinRosy: Number(clamp(src.skinRosy, -0.15, 0.35, 0).toFixed(3)),
      skinSoft: Number(safeSoft.toFixed(3)),
      foodWarm: fw,
      foliageGreen: Number(clamp(src.foliageGreen, -0.25, 0.40, 0).toFixed(3)),
      skyBlue: Number(clamp(src.skyBlue, -0.25, 0.40, 0).toFixed(3)),
      sunsetGlow: sun,
      sharpness: sharp,
      bwAmount: bw,
      dodgePop: Number(clamp(src.dodgePop !== undefined ? src.dodgePop : autoDodge, 0.0, 0.18, 0).toFixed(3)),
      bgBlur: 0.0, // Tắt 100% làm mờ hậu cảnh
      focusX: Number(clamp(src.focusX, 0.15, 0.85, 0.5).toFixed(3)),
      focusY: Number(clamp(src.focusY, 0.15, 0.85, 0.48).toFixed(3)),
      focusRadius: Number(clamp(src.focusRadius, 0.28, 0.58, 0.34).toFixed(3)),
      hasPerson: hasPers
    };
  },

  isNeutral: function (p) {
    if (!p) return true;
    const skip = { focusX: 1, focusY: 1, focusRadius: 1, hasPerson: 1 };
    const keys = Object.keys(p);
    for (let i = 0; i < keys.length; i++) {
      if (skip[keys[i]]) continue;
      if (Math.abs(Number(p[keys[i]]) || 0) > 0.005) return false;
    }
    return true;
  },

  // Cảm biến thông minh 3 vùng: Vùng Trung Tâm (chủ thể) + Vùng Tối + Vùng Sáng Chói + Ám Vàng
  _senseFrame: function (sourceCanvas) {
    this._probeTick = (this._probeTick || 0) + 1;
    if (this._probeTick > 1 && (this._probeTick % 4) !== 0) return this._autoState;
    try {
      const PW = 24, PH = 42;
      if (!this._probeCanvas) {
        this._probeCanvas = document.createElement('canvas');
        this._probeCanvas.width = PW;
        this._probeCanvas.height = PH;
        this._probeCtx = this._probeCanvas.getContext('2d', { willReadFrequently: true });
      }
      if (!this._probeCtx) return this._autoState;
      this._probeCtx.drawImage(sourceCanvas, 0, 0, PW, PH);
      const data = this._probeCtx.getImageData(0, 0, PW, PH).data;
      const total = PW * PH;

      let sumY = 0, centerY = 0, centerCnt = 0;
      let darkCnt = 0, brightCnt = 0, yellowSum = 0, neutralCnt = 0;

      for (let py = 0; py < PH; py++) {
        const inCy = (py >= 6 && py <= 33); // 15%..80% chiều dọc
        for (let px = 0; px < PW; px++) {
          const i = (py * PW + px) * 4;
          const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
          const y = 0.299 * r + 0.587 * g + 0.114 * b;
          sumY += y;
          if (y < 0.34) darkCnt++;
          if (y > 0.78) brightCnt++;
          if (inCy && px >= 4 && px <= 19) {
            centerY += y;
            centerCnt++;
          }
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          const sat = mx > 0.01 ? (mx - mn) / mx : 0;
          if (sat < 0.42 && y > 0.18 && y < 0.90) {
            yellowSum += ((r - b) * 0.65 + (g - b) * 0.35);
            neutralCnt++;
          }
        }
      }

      const avgY = sumY / total;
      const avgCenterY = centerCnt > 0 ? (centerY / centerCnt) : avgY;
      const darkRatio = darkCnt / total;
      const brightRatio = brightCnt / total;
      const avgYellow = neutralCnt > 12 ? (yellowSum / neutralCnt) : 0;

      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      let tExp = 0, tCon = 0, tSh = 0, tHi = 0, tDodge = 0, tTemp = 0, tSkinB = 0;

      // 1. Chủ thể ở giữa tối hoặc nhiều vùng tối -> bù sáng & bóng tối mạnh tay hơn (kể cả khi nền sau sáng)
      const lackLight = Math.max(0, 0.49 - avgCenterY) + Math.max(0, darkRatio - 0.24) * 0.35;
      if (lackLight > 0.01) {
        tExp = clamp(lackLight * 0.42, 0, 0.12);
        tSh = clamp(lackLight * 0.72, 0, 0.24);
        tSkinB = clamp(lackLight * 0.45, 0, 0.14);
        tDodge = clamp(lackLight * 0.20, 0, 0.05);
        tCon = clamp(lackLight * 0.18, 0, 0.04);
      } else if (avgY > 0.60) {
        tExp = -clamp((avgY - 0.60) * 0.28, 0, 0.07);
      }

      // 2. Có vùng chói sáng (cửa sổ, tủ kính, ly trắng) -> kéo highlights chống chói
      if (brightRatio > 0.12) {
        tHi = -clamp((brightRatio - 0.12) * 0.95, 0, 0.32);
        tDodge = Math.min(tDodge, 0.02) - clamp((brightRatio - 0.18) * 0.20, 0, 0.04);
      }

      // 3. Ám vàng đèn quán / tường kem -> tự rút vàng về trắng trong
      if (avgYellow > 0.025) {
        tTemp = -clamp((avgYellow - 0.025) * 1.35, 0, 0.20);
      }

      const st = this._autoState;
      const isSceneCut = st.lastCenterY < 0 || Math.abs(avgCenterY - st.lastCenterY) > 0.16;
      const alpha = isSceneCut ? 1.0 : 0.20;
      st.dExp += (tExp - st.dExp) * alpha;
      st.dCon += (tCon - st.dCon) * alpha;
      st.dSh += (tSh - st.dSh) * alpha;
      st.dHi += (tHi - st.dHi) * alpha;
      st.dDodge += (tDodge - st.dDodge) * alpha;
      st.dTemp += (tTemp - st.dTemp) * alpha;
      st.dSkinB += (tSkinB - st.dSkinB) * alpha;
      st.lastCenterY = avgCenterY;
    } catch {}
    return this._autoState;
  },

  _init: function (W, H) {
    if (!this._canvas) {
      this._canvas = document.createElement('canvas');
      this._gl = this._canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance'
      });
    }
    if (!this._gl) return false;
    const gl = this._gl;
    if (this._canvas.width !== W || this._canvas.height !== H) {
      this._canvas.width = W;
      this._canvas.height = H;
      gl.viewport(0, 0, W, H);
    }

    if (!this._prog) {
      const vsSrc = `
        attribute vec2 a_pos;
        attribute vec2 a_uv;
        varying vec2 v_uv;
        void main() {
          v_uv = a_uv;
          gl_Position = vec4(a_pos, 0.0, 1.0);
        }
      `;

      const fsSrc = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
          precision highp float;
        #else
          precision mediump float;
        #endif

        uniform sampler2D u_tex;
        uniform vec2 u_texel;
        uniform float u_amt;

        uniform float u_exposure;
        uniform float u_contrast;
        uniform float u_highlights;
        uniform float u_shadows;
        uniform float u_temp;

        uniform float u_skinBright;
        uniform float u_skinRosy;
        uniform float u_skinSoft;
        uniform float u_foodWarm;
        uniform float u_foliageGreen;
        uniform float u_skyBlue;
        uniform float u_sunsetGlow;
        uniform float u_bwAmount;

        uniform float u_sharpness;
        uniform float u_dodgePop;

        varying vec2 v_uv;

        float luma(vec3 c) {
          return dot(c, vec3(0.299, 0.587, 0.114));
        }

        vec3 rgb2hsv(vec3 c) {
          vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
          vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
          vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
          float d = q.x - min(q.w, q.y);
          float e = 1.0e-5;
          return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
        }

        float hueWeight(float h, float center, float radius) {
          float dist = abs(h - center);
          dist = min(dist, 1.0 - dist);
          return 1.0 - smoothstep(radius * 0.35, radius, dist);
        }

        float computeSkinMask(vec3 c) {
          vec3 hsv = rgb2hsv(c);
          float hOk = hueWeight(hsv.x, 0.055, 0.075);
          float sOk = smoothstep(0.10, 0.20, hsv.y) * (1.0 - smoothstep(0.58, 0.78, hsv.y));
          float vOk = smoothstep(0.18, 0.32, hsv.z) * (1.0 - smoothstep(0.92, 0.99, hsv.z));
          float rgOk = smoothstep(0.01, 0.07, c.r - c.g) * smoothstep(0.02, 0.10, c.r - c.b);
          return clamp(hOk * sOk * vOk * rgOk, 0.0, 1.0);
        }

        void main() {
          vec3 orig = texture2D(u_tex, v_uv).rgb;
          vec3 col = orig;

          // Mịn da bảo vệ cạnh siêu chặt (chỉ kích hoạt rất nhẹ khi Spa/Chân dung, không làm mờ nét mày/môi/ly)
          if (u_skinSoft > 0.005) {
            float sm = computeSkinMask(col);
            if (sm > 0.04) {
              vec2 o1 = u_texel * 1.5;
              vec2 o2 = u_texel * 2.8;
              vec3 p0 = texture2D(u_tex, clamp(v_uv + vec2( o1.x,  o1.y), 0.001, 0.999)).rgb;
              vec3 p1 = texture2D(u_tex, clamp(v_uv + vec2(-o1.x,  o1.y), 0.001, 0.999)).rgb;
              vec3 p2 = texture2D(u_tex, clamp(v_uv + vec2( o1.x, -o1.y), 0.001, 0.999)).rgb;
              vec3 p3 = texture2D(u_tex, clamp(v_uv + vec2(-o1.x, -o1.y), 0.001, 0.999)).rgb;
              vec3 p4 = texture2D(u_tex, clamp(v_uv + vec2( o2.x,  0.0), 0.001, 0.999)).rgb;
              vec3 p5 = texture2D(u_tex, clamp(v_uv + vec2(-o2.x,  0.0), 0.001, 0.999)).rgb;
              vec3 p6 = texture2D(u_tex, clamp(v_uv + vec2( 0.0,  o2.y), 0.001, 0.999)).rgb;
              vec3 p7 = texture2D(u_tex, clamp(v_uv + vec2( 0.0, -o2.y), 0.001, 0.999)).rgb;
              float es = 145.0;
              float w0 = exp(-dot(p0 - col, p0 - col) * es);
              float w1 = exp(-dot(p1 - col, p1 - col) * es);
              float w2 = exp(-dot(p2 - col, p2 - col) * es);
              float w3 = exp(-dot(p3 - col, p3 - col) * es);
              float w4 = exp(-dot(p4 - col, p4 - col) * es);
              float w5 = exp(-dot(p5 - col, p5 - col) * es);
              float w6 = exp(-dot(p6 - col, p6 - col) * es);
              float w7 = exp(-dot(p7 - col, p7 - col) * es);
              float ws = 1.0 + w0 + w1 + w2 + w3 + w4 + w5 + w6 + w7;
              vec3 sCol = (col + p0*w0 + p1*w1 + p2*w2 + p3*w3 + p4*w4 + p5*w5 + p6*w6 + p7*w7) / ws;
              col = mix(col, sCol, sm * clamp(u_skinSoft, 0.0, 0.20));
            }
          }

          // Tầng Làm Nét 2 Tầng (Crisp Detail 1.1px + Độ trong khối Clarity 2.3px)
          if (u_sharpness > 0.01) {
            vec3 n1 = texture2D(u_tex, clamp(v_uv + vec2(0.0, u_texel.y * 1.1), 0.001, 0.999)).rgb;
            vec3 s1 = texture2D(u_tex, clamp(v_uv - vec2(0.0, u_texel.y * 1.1), 0.001, 0.999)).rgb;
            vec3 e1 = texture2D(u_tex, clamp(v_uv + vec2(u_texel.x * 1.1, 0.0), 0.001, 0.999)).rgb;
            vec3 w1 = texture2D(u_tex, clamp(v_uv - vec2(u_texel.x * 1.1, 0.0), 0.001, 0.999)).rgb;
            vec3 fineDetail = col - (n1 + s1 + e1 + w1) * 0.25;

            vec3 c2a = texture2D(u_tex, clamp(v_uv + vec2( u_texel.x * 2.3,  u_texel.y * 2.3), 0.001, 0.999)).rgb;
            vec3 c2b = texture2D(u_tex, clamp(v_uv + vec2(-u_texel.x * 2.3,  u_texel.y * 2.3), 0.001, 0.999)).rgb;
            vec3 c2c = texture2D(u_tex, clamp(v_uv + vec2( u_texel.x * 2.3, -u_texel.y * 2.3), 0.001, 0.999)).rgb;
            vec3 c2d = texture2D(u_tex, clamp(v_uv + vec2(-u_texel.x * 2.3, -u_texel.y * 2.3), 0.001, 0.999)).rgb;
            vec3 clarityDetail = col - (c2a + c2b + c2c + c2d) * 0.25;

            float dMag = length(fineDetail);
            float noiseGate = smoothstep(0.010, 0.042, dMag);
            float hiProtect = 1.0 - smoothstep(0.80, 0.97, luma(col)) * 0.65;
            vec3 sharpAdd = (fineDetail * 0.98 + clarityDetail * 0.40) * (u_sharpness * noiseGate * hiProtect);
            col = clamp(col + sharpAdd, 0.0, 1.0);
          }

          // Tầng Ánh Sáng Filmic + Khử Ám Vàng Tự Động
          if (abs(u_exposure) > 0.002) {
            col *= exp2(u_exposure * 1.12);
          }
          if (abs(u_temp) > 0.002) {
            float satT = rgb2hsv(col).y;
            float neutralKeep = 1.0 - smoothstep(0.28, 0.72, satT) * 0.58;
            float lumaKeep = 0.35 + 0.65 * smoothstep(0.12, 0.82, luma(col));
            vec3 tShift = vec3(u_temp * 0.16, u_temp * 0.06, -u_temp * 0.25) * (neutralKeep * lumaKeep);
            col = clamp(col + tShift, 0.0, 1.0);
          }

          float y = luma(col);
          if (abs(u_highlights) > 0.002) {
            float hiMask = smoothstep(0.38, 0.92, y);
            col += col * (u_highlights * 0.46 * hiMask);
          }
          if (abs(u_shadows) > 0.002) {
            float shMask = (1.0 - smoothstep(0.06, 0.64, y)) * smoothstep(0.01, 0.10, y);
            col += (pow(clamp(col, 0.0, 1.0), vec3(0.65)) - col) * (u_shadows * 0.78 * shMask);
          }
          if (abs(u_contrast) > 0.002) {
            col = (col - 0.48) * (1.0 + u_contrast * 0.85) + 0.48;
            col = max(col, vec3(0.0));
          }
          col = clamp(col, 0.0, 1.0);

          // Tầng Selective HSL
          vec3 hsv = rgb2hsv(col);
          float satMask = smoothstep(0.08, 0.24, hsv.y);
          float foodSatMask = smoothstep(0.24, 0.46, hsv.y);

          float skinW = computeSkinMask(col);
          if (skinW > 0.01 && (abs(u_skinBright) > 0.002 || abs(u_skinRosy) > 0.002)) {
            col += vec3(0.095, 0.085, 0.095) * (u_skinBright * skinW);
            col += vec3(0.085, -0.025, 0.032) * (u_skinRosy * skinW);
          }

          float foodW = max(hueWeight(hsv.x, 0.08, 0.09), hueWeight(hsv.x, 0.97, 0.06)) * foodSatMask * (1.0 - skinW * 0.85);
          if (foodW > 0.01 && abs(u_foodWarm) > 0.002) {
            float ly = luma(col);
            col = mix(vec3(ly), col, 1.0 + u_foodWarm * 0.40 * foodW);
            col += vec3(0.035, 0.010, -0.020) * (u_foodWarm * foodW);
          }

          float greenW = hueWeight(hsv.x, 0.33, 0.14) * satMask;
          if (greenW > 0.01 && abs(u_foliageGreen) > 0.002) {
            float ly = luma(col);
            col = mix(vec3(ly), col, 1.0 + u_foliageGreen * 0.50 * greenW);
            col += vec3(-0.015, 0.035, -0.01) * (u_foliageGreen * greenW);
          }

          float skyW = hueWeight(hsv.x, 0.58, 0.12) * satMask;
          if (skyW > 0.01 && abs(u_skyBlue) > 0.002) {
            float ly = luma(col);
            col = mix(vec3(ly), col, 1.0 + u_skyBlue * 0.48 * skyW);
            col += vec3(-0.02, 0.005, 0.04) * (u_skyBlue * skyW);
          }

          if (u_sunsetGlow > 0.01) {
            float sunHi = smoothstep(0.28, 0.88, luma(col));
            float diagRay = smoothstep(0.15, 0.95, 1.0 - (v_uv.x * 0.55 + (1.0 - v_uv.y) * 0.45));
            col += vec3(0.14, 0.065, -0.055) * (u_sunsetGlow * sunHi * (0.65 + 0.55 * diagRay));
          }

          if (u_bwAmount > 0.01) {
            float g = luma(col);
            vec3 bw = vec3(clamp((g - 0.5) * 1.18 + 0.49, 0.0, 1.0));
            col = mix(col, bw, u_bwAmount);
          }

          // Sáng trong kiểu CapCut nhưng bảo vệ vùng trắng không bị lóa
          if (u_dodgePop > 0.002) {
            float lyD = luma(col);
            vec3 dodgeSrc = clamp((col - 0.10) * 1.10, 0.0, 0.70);
            vec3 dodged = min(vec3(1.0), col / max(vec3(0.22), 1.0 - dodgeSrc * 0.62));
            float hiSafe = 1.0 - smoothstep(0.54, 0.85, lyD);
            float dodgeAmt = u_dodgePop * (0.25 + 0.75 * hiSafe);
            col = mix(col, dodged, clamp(dodgeAmt, 0.0, 0.20));
          }

          // Khớp nén chống chói (Anti-Glare Knee)
          float yEnd = luma(col);
          if (yEnd > 0.78) {
            float over = (yEnd - 0.78) / 0.22;
            float compY = 0.78 + 0.18 * (over / (1.0 + over * 0.55));
            col *= compY / max(yEnd, 0.001);
          }

          vec3 finalCol = mix(orig, clamp(col, 0.0, 1.0), u_amt);
          gl_FragColor = vec4(finalCol, 1.0);
        }
      `;

      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        return sh;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      gl.useProgram(prog);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1, -1, 0, 0,
         1, -1, 1, 0,
        -1,  1, 0, 1,
         1,  1, 1, 1
      ]), gl.STATIC_DRAW);

      const aPos = gl.getAttribLocation(prog, 'a_pos');
      const aUv = gl.getAttribLocation(prog, 'a_uv');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(aUv);
      gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);

      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      this._tex = t;

      this._prog = prog;
      this._locs = {
        tex: gl.getUniformLocation(prog, 'u_tex'),
        texel: gl.getUniformLocation(prog, 'u_texel'),
        amt: gl.getUniformLocation(prog, 'u_amt'),
        exposure: gl.getUniformLocation(prog, 'u_exposure'),
        contrast: gl.getUniformLocation(prog, 'u_contrast'),
        highlights: gl.getUniformLocation(prog, 'u_highlights'),
        shadows: gl.getUniformLocation(prog, 'u_shadows'),
        temp: gl.getUniformLocation(prog, 'u_temp'),
        skinBright: gl.getUniformLocation(prog, 'u_skinBright'),
        skinRosy: gl.getUniformLocation(prog, 'u_skinRosy'),
        skinSoft: gl.getUniformLocation(prog, 'u_skinSoft'),
        foodWarm: gl.getUniformLocation(prog, 'u_foodWarm'),
        foliageGreen: gl.getUniformLocation(prog, 'u_foliageGreen'),
        skyBlue: gl.getUniformLocation(prog, 'u_skyBlue'),
        sunsetGlow: gl.getUniformLocation(prog, 'u_sunsetGlow'),
        bwAmount: gl.getUniformLocation(prog, 'u_bwAmount'),
        sharpness: gl.getUniformLocation(prog, 'u_sharpness'),
        dodgePop: gl.getUniformLocation(prog, 'u_dodgePop')
      };
    }
    return true;
  },

  applyToCanvas: function (sourceCanvas, targetCtx, W, H, filterIdOrParams, intensityPct) {
    const amt = Math.max(0, Math.min(1, (intensityPct ?? 80) / 100));
    let params = null;
    if (typeof filterIdOrParams === 'string') {
      if (filterIdOrParams === 'none' || !filterIdOrParams) params = null;
      else params = this.PRESETS[filterIdOrParams] || null;
    } else if (filterIdOrParams && typeof filterIdOrParams === 'object') {
      params = this.sanitizeParams(filterIdOrParams);
    }

    if (!params || this.isNeutral(params) || amt <= 0.01 || !this._init(W, H)) {
      if (sourceCanvas !== targetCtx.canvas) targetCtx.drawImage(sourceCanvas, 0, 0, W, H);
      return;
    }

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    let exp = params.exposure || 0;
    let con = params.contrast || 0;
    let hi = params.highlights || 0;
    let sh = params.shadows || 0;
    let temp = params.temp || 0;
    let skinB = params.skinBright || 0;
    let dodge = params.dodgePop || 0;

    // Tự đo 3 vùng cho mọi video trên catamthanh (trừ Đen trắng & Hoàng hôn)
    if ((params.bwAmount || 0) < 0.5 && (params.sunsetGlow || 0) < 0.15) {
      const auto = this._senseFrame(sourceCanvas);
      exp = clamp(exp + auto.dExp, -0.25, 0.32);
      con = clamp(con + auto.dCon, -0.15, 0.35);
      hi = clamp(hi + auto.dHi, -0.80, -0.16);
      sh = clamp(sh + auto.dSh, 0.0, 0.55);
      temp = clamp(temp + auto.dTemp, -0.32, 0.25);
      skinB = clamp(skinB + auto.dSkinB, -0.10, 0.40);
      dodge = clamp(dodge + auto.dDodge, 0.02, 0.17);
    }

    const gl = this._gl;
    gl.useProgram(this._prog);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this._tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.uniform1i(this._locs.tex, 0);

    gl.uniform2f(this._locs.texel, 1 / W, 1 / H);
    gl.uniform1f(this._locs.amt, amt);
    gl.uniform1f(this._locs.exposure, exp);
    gl.uniform1f(this._locs.contrast, con);
    gl.uniform1f(this._locs.highlights, hi);
    gl.uniform1f(this._locs.shadows, sh);
    gl.uniform1f(this._locs.temp, temp);
    gl.uniform1f(this._locs.skinBright, skinB);
    gl.uniform1f(this._locs.skinRosy, params.skinRosy || 0);
    gl.uniform1f(this._locs.skinSoft, params.skinSoft || 0);
    gl.uniform1f(this._locs.foodWarm, params.foodWarm || 0);
    gl.uniform1f(this._locs.foliageGreen, params.foliageGreen || 0);
    gl.uniform1f(this._locs.skyBlue, params.skyBlue || 0);
    gl.uniform1f(this._locs.sunsetGlow, params.sunsetGlow || 0);
    gl.uniform1f(this._locs.bwAmount, params.bwAmount || 0);
    gl.uniform1f(this._locs.sharpness, params.sharpness || 0);
    gl.uniform1f(this._locs.dodgePop, dodge);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    targetCtx.drawImage(this._canvas, 0, 0, W, H);
  }
};