
// BỘ CHỈNH MÀU GPU 4 TẦNG CHUYÊN NGHIỆP (CHẠY TRÊN WEBGL - TỐI ƯU IPHONE SAFARI)
// Tầng 1: Ánh sáng Filmic (exposure, contrast, highlights, shadows) - không tạo sương mờ
// Tầng 2: Selective HSL tách dải (Da, Đồ ăn/uống, Cây xanh, Bầu trời/Hoàng hôn, Đen trắng)
// Tầng 3: Skin-Mask Soft (mịn da edge-preserving 15-30%, giữ nguyên mắt/tóc/chữ/logo/đá)
// Tầng 4: GPU Unsharp Mask (làm nét vi mô có ngưỡng khử hạt)
window.FILTERS_WEBGL = {
  _canvas: null,
  _gl: null,
  _prog: null,
  _tex: null,
  _locs: null,

  PRESETS: {
    '4k-sharp': {
      exposure: 0.03, contrast: 0.09, highlights: -0.18, shadows: 0.10,
      skinBright: 0.04, skinRosy: 0.03, foodWarm: 0.12, foliageGreen: 0.06,
      skyBlue: 0.05, sunsetGlow: 0.0, skinSoft: 0.15, sharpness: 0.65, bwAmount: 0.0
    },
    'anti-glare': {
      exposure: -0.04, contrast: 0.12, highlights: -0.58, shadows: 0.18,
      skinBright: 0.04, skinRosy: 0.04, foodWarm: 0.16, foliageGreen: 0.05,
      skyBlue: 0.12, sunsetGlow: 0.0, skinSoft: 0.15, sharpness: 0.48, bwAmount: 0.0
    },
    'fresh-clear': {
      exposure: 0.07, contrast: 0.06, highlights: -0.22, shadows: 0.22,
      skinBright: 0.14, skinRosy: 0.08, foodWarm: 0.10, foliageGreen: 0.18,
      skyBlue: 0.18, sunsetGlow: 0.0, skinSoft: 0.20, sharpness: 0.42, bwAmount: 0.0
    },
    'rosy-skin': {
      exposure: 0.05, contrast: 0.05, highlights: -0.20, shadows: 0.20,
      skinBright: 0.20, skinRosy: 0.24, foodWarm: 0.08, foliageGreen: 0.02,
      skyBlue: 0.04, sunsetGlow: 0.04, skinSoft: 0.26, sharpness: 0.36, bwAmount: 0.0
    },
    'fb-cinematic': {
      exposure: 0.02, contrast: 0.14, highlights: -0.42, shadows: 0.15,
      skinBright: 0.05, skinRosy: 0.05, foodWarm: 0.26, foliageGreen: 0.08,
      skyBlue: 0.08, sunsetGlow: 0.08, skinSoft: 0.16, sharpness: 0.58, bwAmount: 0.0
    },
    'sunset-glow': {
      exposure: 0.03, contrast: 0.10, highlights: -0.32, shadows: 0.16,
      skinBright: 0.06, skinRosy: 0.08, foodWarm: 0.20, foliageGreen: -0.04,
      skyBlue: -0.04, sunsetGlow: 0.62, skinSoft: 0.18, sharpness: 0.42, bwAmount: 0.0
    },
    'bw-moody': {
      exposure: 0.0, contrast: 0.22, highlights: -0.22, shadows: 0.04,
      skinBright: 0.0, skinRosy: 0.0, foodWarm: 0.0, foliageGreen: 0.0,
      skyBlue: 0.0, sunsetGlow: 0.0, skinSoft: 0.15, sharpness: 0.50, bwAmount: 1.0
    }
  },

  sanitizeParams: function (p) {
    const clamp = (v, lo, hi, def = 0) => {
      const n = Number(v);
      return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def;
    };
    const src = p || {};
    return {
      exposure: Number(clamp(src.exposure, -0.45, 0.45, 0).toFixed(3)),
      contrast: Number(clamp(src.contrast, -0.30, 0.40, 0).toFixed(3)),
      highlights: Number(clamp(src.highlights, -0.80, 0.40, 0).toFixed(3)),
      shadows: Number(clamp(src.shadows, -0.30, 0.55, 0).toFixed(3)),
      skinBright: Number(clamp(src.skinBright, -0.20, 0.40, 0).toFixed(3)),
      skinRosy: Number(clamp(src.skinRosy, -0.20, 0.40, 0).toFixed(3)),
      foodWarm: Number(clamp(src.foodWarm, -0.25, 0.45, 0).toFixed(3)),
      foliageGreen: Number(clamp(src.foliageGreen, -0.30, 0.40, 0).toFixed(3)),
      skyBlue: Number(clamp(src.skyBlue, -0.30, 0.40, 0).toFixed(3)),
      sunsetGlow: Number(clamp(src.sunsetGlow, 0.0, 0.85, 0).toFixed(3)),
      skinSoft: Number(clamp(src.skinSoft, 0.0, 0.35, 0).toFixed(3)),
      sharpness: Number(clamp(src.sharpness, 0.0, 0.85, 0).toFixed(3)),
      bwAmount: Number(clamp(src.bwAmount, 0.0, 1.0, 0).toFixed(3))
    };
  },

  isNeutral: function (p) {
    if (!p) return true;
    const keys = Object.keys(p);
    for (let i = 0; i < keys.length; i++) {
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
        uniform vec2 u_texel;
        uniform float u_amt;

        // Layer 1: Filmic Lighting
        uniform float u_exposure;
        uniform float u_contrast;
        uniform float u_highlights;
        uniform float u_shadows;

        // Layer 2: Selective HSL + Sunset + B&W
        uniform float u_skinBright;
        uniform float u_skinRosy;
        uniform float u_foodWarm;
        uniform float u_foliageGreen;
        uniform float u_skyBlue;
        uniform float u_sunsetGlow;
        uniform float u_bwAmount;

        // Layer 3 & 4: Skin-Mask Soft & GPU Unsharp Mask
        uniform float u_skinSoft;
        uniform float u_sharpness;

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

        // Trọng số vòng tròn màu (0..1) với khoảng chuyển mượt tránh bệt màu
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

          // ===== TẦNG 3: SKIN-MASK SOFT (LÀM MỊN VÙNG DA PHẲNG TRƯỚC KHI CHỈNH ÁNH SÁNG) =====
          // Dùng bilateral edge-threshold cao để KHÔNG BAO GIỜ làm mờ mắt, lông mày, tóc, chữ logo hay viên đá
          if (u_skinSoft > 0.01) {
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

          // ===== TẦNG 4: GPU UNSHARP MASK (TĂNG NÉT VI MÔ CÓ NGƯỠNG KHỬ NHIỄU HẠT) =====
          if (u_sharpness > 0.01) {
            vec3 n = texture2D(u_tex, v_uv + vec2(0.0, u_texel.y)).rgb;
            vec3 s = texture2D(u_tex, v_uv - vec2(0.0, u_texel.y)).rgb;
            vec3 e = texture2D(u_tex, v_uv + vec2(u_texel.x, 0.0)).rgb;
            vec3 w = texture2D(u_tex, v_uv - vec2(u_texel.x, 0.0)).rgb;
            vec3 detail = col - (n + s + e + w) * 0.25;
            float dMag = length(detail);
            float noiseGate = smoothstep(0.012, 0.045, dMag);
            float skinProtect = 1.0 - computeSkinMask(col) * 0.55;
            col = clamp(col + detail * (u_sharpness * 0.92 * noiseGate * skinProtect), 0.0, 1.0);
          }

          // ===== TẦNG 1: ÁNH SÁNG FILMIC (CỨU CHÁY SÁNG, NÂNG TỐI MÀ GIỮ ĐIỂM ĐEN SÂU) =====
          if (abs(u_exposure) > 0.002) {
            col *= exp2(u_exposure * 1.15);
          }
          float y = luma(col);
          // Highlights: chỉ tác động vùng sáng (y > 0.45) giúp cứu vùng lóa bàn/trời
          if (abs(u_highlights) > 0.002) {
            float hiMask = smoothstep(0.42, 0.95, y);
            col += col * (u_highlights * 0.42 * hiMask);
          }
          // Shadows: nâng vùng tối vừa (0.04..0.52), giữ điểm đen sâu (y < 0.04) không bị xám đục
          if (abs(u_shadows) > 0.002) {
            float shMask = (1.0 - smoothstep(0.08, 0.58, y)) * smoothstep(0.015, 0.12, y);
            col += (pow(clamp(col, 0.0, 1.0), vec3(0.68)) - col) * (u_shadows * 0.72 * shMask);
          }
          // Filmic S-Curve Contrast nhẹ nhàng quanh điểm giữa 0.48
          if (abs(u_contrast) > 0.002) {
            col = (col - 0.48) * (1.0 + u_contrast * 0.85) + 0.48;
            // Giữ black point không bị bẹt
            col = max(col, vec3(0.0));
          }
          col = clamp(col, 0.0, 1.0);

          // ===== TẦNG 2: SELECTIVE HSL TÁCH DẢI ĐỘC LẬP =====
          vec3 hsv = rgb2hsv(col);
          float satMask = smoothstep(0.06, 0.22, hsv.y);

          // 2A. Dải Da (giảm xỉn vàng/xanh, sáng & hồng nhẹ không ám sang cây/ly)
          float skinW = computeSkinMask(col);
          if (skinW > 0.01 && (abs(u_skinBright) > 0.002 || abs(u_skinRosy) > 0.002)) {
            col += vec3(0.11, 0.085, 0.075) * (u_skinBright * skinW);
            col += vec3(0.085, -0.025, 0.028) * (u_skinRosy * skinW);
          }

          // 2B. Dải Đồ Ăn / Đồ Uống (cam/vàng/nâu trà sữa/dâu đỏ ấm ngon mắt)
          float foodW = max(hueWeight(hsv.x, 0.08, 0.09), hueWeight(hsv.x, 0.97, 0.06)) * satMask * (1.0 - skinW * 0.75);
          if (foodW > 0.01 && abs(u_foodWarm) > 0.002) {
            float ly = luma(col);
            col = mix(vec3(ly), col, 1.0 + u_foodWarm * 0.42 * foodW);
            col += vec3(0.045, 0.015, -0.025) * (u_foodWarm * foodW);
          }

          // 2C. Dải Cây Xanh / Matcha / Lá (Hue ~ 0.20..0.44)
          float greenW = hueWeight(hsv.x, 0.33, 0.14) * satMask;
          if (greenW > 0.01 && abs(u_foliageGreen) > 0.002) {
            float ly = luma(col);
            col = mix(vec3(ly), col, 1.0 + u_foliageGreen * 0.50 * greenW);
            col += vec3(-0.015, 0.035, -0.01) * (u_foliageGreen * greenW);
          }

          // 2D. Dải Bầu Trời / Nước Xanh (Hue ~ 0.52..0.68)
          float skyW = hueWeight(hsv.x, 0.58, 0.12) * satMask;
          if (skyW > 0.01 && abs(u_skyBlue) > 0.002) {
            float ly = luma(col);
            col = mix(vec3(ly), col, 1.0 + u_skyBlue * 0.48 * skyW);
            col += vec3(-0.02, 0.005, 0.04) * (u_skyBlue * skyW);
          }

          // 2E. Nắng Chiều / Hoàng Hôn + Vệt Nắng Xiên (giữ vùng tối trung tính không bị ám cam)
          if (u_sunsetGlow > 0.01) {
            float sunHi = smoothstep(0.28, 0.88, luma(col));
            float diagRay = smoothstep(0.15, 0.95, 1.0 - (v_uv.x * 0.55 + (1.0 - v_uv.y) * 0.45));
            col += vec3(0.14, 0.065, -0.055) * (u_sunsetGlow * sunHi * (0.65 + 0.55 * diagRay));
          }

          // 2F. Đen Trắng Điện Ảnh (tùy chọn cảnh đặc biệt)
          if (u_bwAmount > 0.01) {
            float g = luma(col);
            vec3 bw = vec3(clamp((g - 0.5) * 1.18 + 0.49, 0.0, 1.0));
            col = mix(col, bw, u_bwAmount);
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

      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      this._prog = prog;
      this._tex = tex;
      this._locs = {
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
        sharpness: gl.getUniformLocation(prog, 'u_sharpness')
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

    const gl = this._gl;
    gl.useProgram(this._prog);
    gl.bindTexture(gl.TEXTURE_2D, this._tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);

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

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    targetCtx.drawImage(this._canvas, 0, 0, W, H);
  }
};
