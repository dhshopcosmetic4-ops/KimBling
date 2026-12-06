// BỘ CHỈNH MÀU GPU 4 TẦNG HYBRID (CHẠY TRÊN WEBGL - TỐI ƯU IPHONE SAFARI)
// Hỗ trợ: CapCut Protected Color Dodge (8-15%) + AI FocusRadius + AI Person Mask (MediaPipe)
window.FILTERS_WEBGL = {
  _canvas: null,
  _gl: null,
  _prog: null,
  _tex: null,
  _maskTex: null,
  _locs: null,

  PRESETS: {
    '4k-sharp': {
      exposure: 0.03, contrast: 0.09, highlights: -0.18, shadows: 0.10,
      skinBright: 0.04, skinRosy: 0.03, foodWarm: 0.12, foliageGreen: 0.06,
      skyBlue: 0.05, sunsetGlow: 0.0, skinSoft: 0.15, sharpness: 0.65, bwAmount: 0.0,
      dodgePop: 0.0, bgBlur: 0.0
    },
    'anti-glare': {
      exposure: -0.04, contrast: 0.12, highlights: -0.58, shadows: 0.18,
      skinBright: 0.04, skinRosy: 0.04, foodWarm: 0.16, foliageGreen: 0.05,
      skyBlue: 0.12, sunsetGlow: 0.0, skinSoft: 0.15, sharpness: 0.48, bwAmount: 0.0,
      dodgePop: 0.0, bgBlur: 0.0
    },
    'fresh-clear': {
      exposure: 0.07, contrast: 0.06, highlights: -0.22, shadows: 0.22,
      skinBright: 0.14, skinRosy: 0.08, foodWarm: 0.10, foliageGreen: 0.18,
      skyBlue: 0.18, sunsetGlow: 0.0, skinSoft: 0.20, sharpness: 0.42, bwAmount: 0.0,
      dodgePop: 0.0, bgBlur: 0.0
    },
    'rosy-skin': {
      exposure: 0.05, contrast: 0.05, highlights: -0.20, shadows: 0.20,
      skinBright: 0.20, skinRosy: 0.24, foodWarm: 0.08, foliageGreen: 0.02,
      skyBlue: 0.04, sunsetGlow: 0.04, skinSoft: 0.26, sharpness: 0.36, bwAmount: 0.0,
      dodgePop: 0.0, bgBlur: 0.0
    },
    'fb-cinematic': {
      exposure: 0.02, contrast: 0.14, highlights: -0.42, shadows: 0.15,
      skinBright: 0.05, skinRosy: 0.05, foodWarm: 0.26, foliageGreen: 0.08,
      skyBlue: 0.08, sunsetGlow: 0.08, skinSoft: 0.16, sharpness: 0.58, bwAmount: 0.0,
      dodgePop: 0.0, bgBlur: 0.0
    },
    'sunset-glow': {
      exposure: 0.03, contrast: 0.10, highlights: -0.32, shadows: 0.16,
      skinBright: 0.06, skinRosy: 0.08, foodWarm: 0.20, foliageGreen: -0.04,
      skyBlue: -0.04, sunsetGlow: 0.62, skinSoft: 0.18, sharpness: 0.42, bwAmount: 0.0,
      dodgePop: 0.0, bgBlur: 0.0
    },
    'bw-moody': {
      exposure: 0.0, contrast: 0.22, highlights: -0.22, shadows: 0.04,
      skinBright: 0.0, skinRosy: 0.0, foodWarm: 0.0, foliageGreen: 0.0,
      skyBlue: 0.0, sunsetGlow: 0.0, skinSoft: 0.15, sharpness: 0.50, bwAmount: 1.0,
      dodgePop: 0.0, bgBlur: 0.0
    }
  },

  sanitizeParams: function (p) {
    const clamp = (v, lo, hi, def = 0) => {
      const n = Number(v);
      return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def;
    };
    const src = p || {};
    const exp = Number(clamp(src.exposure, -0.45, 0.45, 0).toFixed(3));
    const con = Number(clamp(src.contrast, -0.30, 0.40, 0).toFixed(3));
    const hi = Number(clamp(src.highlights, -0.80, 0.40, 0).toFixed(3));
    const sh = Number(clamp(src.shadows, -0.30, 0.55, 0).toFixed(3));
    const bw = Number(clamp(src.bwAmount, 0.0, 1.0, 0).toFixed(3));
    const sharp = Number(clamp(src.sharpness, 0.0, 0.85, 0).toFixed(3));

    let autoDodge = 0;
    const hasGrade = (Math.abs(exp) + Math.abs(con) + Math.abs(hi) + Math.abs(sh) + Math.abs(sharp)) > 0.01;
    if (src.dodgePop === undefined && bw < 0.5 && hasGrade) {
      if (hi <= -0.45 || exp <= -0.04) autoDodge = 0.08;
      else if (exp >= 0.03 || sh >= 0.14) autoDodge = 0.13;
      else autoDodge = 0.10;
    }

    return {
      exposure: exp,
      contrast: con,
      highlights: hi,
      shadows: sh,
      skinBright: Number(clamp(src.skinBright, -0.20, 0.40, 0).toFixed(3)),
      skinRosy: Number(clamp(src.skinRosy, -0.20, 0.40, 0).toFixed(3)),
      foodWarm: Number(clamp(src.foodWarm, -0.25, 0.45, 0).toFixed(3)),
      foliageGreen: Number(clamp(src.foliageGreen, -0.30, 0.40, 0).toFixed(3)),
      skyBlue: Number(clamp(src.skyBlue, -0.30, 0.40, 0).toFixed(3)),
      sunsetGlow: Number(clamp(src.sunsetGlow, 0.0, 0.85, 0).toFixed(3)),
      skinSoft: Number(clamp(src.skinSoft, 0.0, 0.35, 0).toFixed(3)),
      sharpness: sharp,
      bwAmount: bw,
      dodgePop: Number(clamp(src.dodgePop !== undefined ? src.dodgePop : autoDodge, 0.0, 0.25, 0).toFixed(3)),
      bgBlur: Number(clamp(src.bgBlur, 0.0, 0.65, 0).toFixed(3)),
      focusX: Number(clamp(src.focusX, 0.15, 0.85, 0.5).toFixed(3)),
      focusY: Number(clamp(src.focusY, 0.15, 0.85, 0.48).toFixed(3)),
      focusRadius: Number(clamp(src.focusRadius, 0.18, 0.58, 0.30).toFixed(3)),
      hasPerson: src.hasPerson ? 1 : 0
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
        uniform sampler2D u_maskTex;
        uniform vec2 u_texel;
        uniform float u_amt;

        uniform float u_exposure;
        uniform float u_contrast;
        uniform float u_highlights;
        uniform float u_shadows;

        uniform float u_skinBright;
        uniform float u_skinRosy;
        uniform float u_foodWarm;
        uniform float u_foliageGreen;
        uniform float u_skyBlue;
        uniform float u_sunsetGlow;
        uniform float u_bwAmount;

        uniform float u_skinSoft;
        uniform float u_sharpness;
        uniform float u_dodgePop;
        uniform float u_bgBlur;
        uniform vec2 u_focus;
        uniform float u_focusRadius;
        uniform float u_hasPerson;
        uniform float u_hasMask;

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

          // ===== XÓA PHÔNG THÔNG MINH (ƯU TIÊN AI MASK NGƯỜI THẬT -> BẢO VỆ QUẦN ÁO & TÓC) =====
          float bgBlurMask = 0.0;
          if (u_bgBlur > 0.01) {
            if (u_hasMask > 0.5) {
              float personConf = texture2D(u_maskTex, v_uv).r;
              bgBlurMask = (1.0 - smoothstep(0.28, 0.74, personConf)) * clamp(u_bgBlur, 0.0, 0.65);
            } else {
              vec2 dVec = v_uv - u_focus;
              float yScale = (u_hasPerson > 0.5 && dVec.y < 0.0) ? 0.42 : 0.92;
              float dist = length(vec2(dVec.x * 1.15, dVec.y * yScale));
              float rIn = clamp(u_focusRadius, 0.18, 0.58);
              bgBlurMask = smoothstep(rIn, rIn + 0.34, dist) * clamp(u_bgBlur, 0.0, 0.65);
            }
            if (bgBlurMask > 0.02) {
              float rad = 3.2 + 10.5 * bgBlurMask;
              vec3 bSum = col;
              float bW = 1.0;
              for (int k = 0; k < 8; k++) {
                float ang = float(k) * 0.78539816;
                vec2 o1 = vec2(cos(ang), sin(ang)) * u_texel * rad * 0.65;
                vec3 c1 = texture2D(u_tex, clamp(v_uv + o1, 0.002, 0.998)).rgb;
                float w1 = 1.0 + smoothstep(0.75, 1.0, luma(c1)) * 0.45;
                bSum += c1 * w1;
                bW += w1;
              }
              for (int k = 0; k < 4; k++) {
                float ang2 = float(k) * 1.5707963 + 0.3927;
                vec2 o2 = vec2(cos(ang2), sin(ang2)) * u_texel * rad * 1.15;
                vec3 c2 = texture2D(u_tex, clamp(v_uv + o2, 0.002, 0.998)).rgb;
                float w2 = 0.85 + smoothstep(0.75, 1.0, luma(c2)) * 0.45;
                bSum += c2 * w2;
                bW += w2;
              }
              col = mix(col, bSum / bW, smoothstep(0.02, 0.25, bgBlurMask));
            }
          }

          // Tầng 3: Skin-Mask Soft
          if (u_skinSoft > 0.01 && bgBlurMask < 0.35) {
            float sMask = computeSkinMask(col);
            if (sMask > 0.02) {
              vec2 off1 = u_texel * 1.6;
              vec2 off2 = u_texel * 3.1;
              vec3 s0 = texture2D(u_tex, v_uv + vec2( off1.x,  off1.y)).rgb;
              vec3 s1 = texture2D(u_tex, v_uv + vec2(-off1.x,  off1.y)).rgb;
              vec3 s2 = texture2D(u_tex, v_uv + vec2( off1.x, -off1.y)).rgb;
              vec3 s3 = texture2D(u_tex, v_uv + vec2(-off1.x, -off1.y)).rgb;
              vec3 s4 = texture2D(u_tex, v_uv + vec2( off2.x,  0.0)).rgb;
              vec3 s5 = texture2D(u_tex, v_uv + vec2(-off2.x,  0.0)).rgb;
              vec3 s6 = texture2D(u_tex, v_uv + vec2( 0.0,  off2.y)).rgb;
              vec3 s7 = texture2D(u_tex, v_uv + vec2( 0.0, -off2.y)).rgb;

              float edgeScale = 95.0;
              float w0 = exp(-dot(s0 - col, s0 - col) * edgeScale);
              float w1 = exp(-dot(s1 - col, s1 - col) * edgeScale);
              float w2 = exp(-dot(s2 - col, s2 - col) * edgeScale);
              float w3 = exp(-dot(s3 - col, s3 - col) * edgeScale);
              float w4 = exp(-dot(s4 - col, s4 - col) * edgeScale);
              float w5 = exp(-dot(s5 - col, s5 - col) * edgeScale);
              float w6 = exp(-dot(s6 - col, s6 - col) * edgeScale);
              float w7 = exp(-dot(s7 - col, s7 - col) * edgeScale);

              float wSum = 1.0 + w0 + w1 + w2 + w3 + w4 + w5 + w6 + w7;
              vec3 blurSkin = (col + s0*w0 + s1*w1 + s2*w2 + s3*w3 + s4*w4 + s5*w5 + s6*w6 + s7*w7) / wSum;
              col = mix(col, blurSkin, sMask * u_skinSoft);
            }
          }

          // Tầng 4: GPU Unsharp Mask (né vùng hậu cảnh đã xóa phông)
          if (u_sharpness > 0.01) {
            vec3 n = texture2D(u_tex, v_uv + vec2(0.0, u_texel.y)).rgb;
            vec3 s = texture2D(u_tex, v_uv - vec2(0.0, u_texel.y)).rgb;
            vec3 e = texture2D(u_tex, v_uv + vec2(u_texel.x, 0.0)).rgb;
            vec3 w = texture2D(u_tex, v_uv - vec2(u_texel.x, 0.0)).rgb;
            vec3 detail = col - (n + s + e + w) * 0.25;
            float dMag = length(detail);
            float noiseGate = smoothstep(0.012, 0.045, dMag);
            float skinProtect = 1.0 - computeSkinMask(col) * 0.55;
            float focusProtect = 1.0 - clamp(bgBlurMask * 1.4, 0.0, 0.94);
            col = clamp(col + detail * (u_sharpness * 0.92 * noiseGate * skinProtect * focusProtect), 0.0, 1.0);
          }

          // Tầng 1: Ánh sáng Filmic
          if (abs(u_exposure) > 0.002) {
            col *= exp2(u_exposure * 1.15);
          }
          float y = luma(col);
          if (abs(u_highlights) > 0.002) {
            float hiMask = smoothstep(0.42, 0.95, y);
            col += col * (u_highlights * 0.42 * hiMask);
          }
          if (abs(u_shadows) > 0.002) {
            float shMask = (1.0 - smoothstep(0.08, 0.58, y)) * smoothstep(0.015, 0.12, y);
            col += (pow(clamp(col, 0.0, 1.0), vec3(0.68)) - col) * (u_shadows * 0.72 * shMask);
          }
          if (abs(u_contrast) > 0.002) {
            col = (col - 0.48) * (1.0 + u_contrast * 0.85) + 0.48;
            col = max(col, vec3(0.0));
          }
          col = clamp(col, 0.0, 1.0);

          // Tầng 2: Selective HSL
          vec3 hsv = rgb2hsv(col);
          float satMask = smoothstep(0.06, 0.22, hsv.y);

          float skinW = computeSkinMask(col);
          if (skinW > 0.01 && (abs(u_skinBright) > 0.002 || abs(u_skinRosy) > 0.002)) {
            col += vec3(0.11, 0.085, 0.075) * (u_skinBright * skinW);
            col += vec3(0.085, -0.025, 0.028) * (u_skinRosy * skinW);
          }

          float foodW = max(hueWeight(hsv.x, 0.08, 0.09), hueWeight(hsv.x, 0.97, 0.06)) * satMask * (1.0 - skinW * 0.75);
          if (foodW > 0.01 && abs(u_foodWarm) > 0.002) {
            float ly = luma(col);
            col = mix(vec3(ly), col, 1.0 + u_foodWarm * 0.42 * foodW);
            col += vec3(0.045, 0.015, -0.025) * (u_foodWarm * foodW);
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

          // CapCut Protected Color Dodge (8-15%)
          if (u_dodgePop > 0.002) {
            float lyD = luma(col);
            vec3 dodgeSrc = clamp((col - 0.12) * 1.12, 0.0, 0.72);
            vec3 dodged = min(vec3(1.0), col / max(vec3(0.18), 1.0 - dodgeSrc * 0.68));
            float skinD = computeSkinMask(col);
            float hiSafe = 1.0 - smoothstep(0.68, 0.94, lyD);
            float dodgeAmt = u_dodgePop * (1.0 - skinD * 0.45) * (0.35 + 0.65 * hiSafe);
            col = mix(col, dodged, clamp(dodgeAmt, 0.0, 0.25));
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

      const makeTex = () => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return t;
      };
      this._tex = makeTex();
      this._maskTex = makeTex();

      this._prog = prog;
      this._locs = {
        tex: gl.getUniformLocation(prog, 'u_tex'),
        maskTex: gl.getUniformLocation(prog, 'u_maskTex'),
        texel: gl.getUniformLocation(prog, 'u_texel'),
        amt: gl.getUniformLocation(prog, 'u_amt'),
        exposure: gl.getUniformLocation(prog, 'u_exposure'),
        contrast: gl.getUniformLocation(prog, 'u_contrast'),
        highlights: gl.getUniformLocation(prog, 'u_highlights'),
        shadows: gl.getUniformLocation(prog, 'u_shadows'),
        skinBright: gl.getUniformLocation(prog, 'u_skinBright'),
        skinRosy: gl.getUniformLocation(prog, 'u_skinRosy'),
        foodWarm: gl.getUniformLocation(prog, 'u_foodWarm'),
        foliageGreen: gl.getUniformLocation(prog, 'u_foliageGreen'),
        skyBlue: gl.getUniformLocation(prog, 'u_skyBlue'),
        sunsetGlow: gl.getUniformLocation(prog, 'u_sunsetGlow'),
        bwAmount: gl.getUniformLocation(prog, 'u_bwAmount'),
        skinSoft: gl.getUniformLocation(prog, 'u_skinSoft'),
        sharpness: gl.getUniformLocation(prog, 'u_sharpness'),
        dodgePop: gl.getUniformLocation(prog, 'u_dodgePop'),
        bgBlur: gl.getUniformLocation(prog, 'u_bgBlur'),
        focus: gl.getUniformLocation(prog, 'u_focus'),
        focusRadius: gl.getUniformLocation(prog, 'u_focusRadius'),
        hasPerson: gl.getUniformLocation(prog, 'u_hasPerson'),
        hasMask: gl.getUniformLocation(prog, 'u_hasMask')
      };
    }
    return true;
  },

  applyToCanvas: function (sourceCanvas, targetCtx, W, H, filterIdOrParams, intensityPct, optionalMaskCanvas) {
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

    let maskC = optionalMaskCanvas || null;
    if (!maskC && params.bgBlur > 0.01 && params.hasPerson >= 0.5 && typeof window._KEO_PERSON_MASK_HOOK === 'function') {
      try { maskC = window._KEO_PERSON_MASK_HOOK(sourceCanvas, params); } catch {}
    }

    const gl = this._gl;
    gl.useProgram(this._prog);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this._tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.uniform1i(this._locs.tex, 0);

    if (maskC) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this._maskTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskC);
      gl.uniform1i(this._locs.maskTex, 1);
      gl.uniform1f(this._locs.hasMask, 1.0);
    } else {
      gl.uniform1f(this._locs.hasMask, 0.0);
    }

    gl.uniform2f(this._locs.texel, 1 / W, 1 / H);
    gl.uniform1f(this._locs.amt, amt);
    gl.uniform1f(this._locs.exposure, params.exposure || 0);
    gl.uniform1f(this._locs.contrast, params.contrast || 0);
    gl.uniform1f(this._locs.highlights, params.highlights || 0);
    gl.uniform1f(this._locs.shadows, params.shadows || 0);
    gl.uniform1f(this._locs.skinBright, params.skinBright || 0);
    gl.uniform1f(this._locs.skinRosy, params.skinRosy || 0);
    gl.uniform1f(this._locs.foodWarm, params.foodWarm || 0);
    gl.uniform1f(this._locs.foliageGreen, params.foliageGreen || 0);
    gl.uniform1f(this._locs.skyBlue, params.skyBlue || 0);
    gl.uniform1f(this._locs.sunsetGlow, params.sunsetGlow || 0);
    gl.uniform1f(this._locs.bwAmount, params.bwAmount || 0);
    gl.uniform1f(this._locs.skinSoft, params.skinSoft || 0);
    gl.uniform1f(this._locs.sharpness, params.sharpness || 0);
    gl.uniform1f(this._locs.dodgePop, params.dodgePop || 0);
    gl.uniform1f(this._locs.bgBlur, params.bgBlur || 0);
    gl.uniform2f(this._locs.focus, params.focusX ?? 0.5, params.focusY ?? 0.48);
    gl.uniform1f(this._locs.focusRadius, params.focusRadius ?? 0.30);
    gl.uniform1f(this._locs.hasPerson, params.hasPerson ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    targetCtx.drawImage(this._canvas, 0, 0, W, H);
  }
};