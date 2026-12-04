/**
 * 萌兔 WebGL 2D 柔体网格形变动画引擎 (宠物/脚本/萌兔动画引擎.js)
 * 支持成长阶段立绘热切换纹理与自适应纵横比
 */
// =========================================================================
// WebGL 2D 分区网格柔体形变引擎 (Live2D / SimplePlane 风格：双耳独立摆动 + 胸腹呼吸 + 头部微倾 + 视线跟随)
// =========================================================================
(function initBunnyWebGLMesh() {
  let exciteEnergy = 0;
  let earTwitchL = 0;
  let earTwitchR = 0;
  let targetLookX = 0;
  let targetLookY = 0;
  let smoothLookX = 0;
  let smoothLookY = 0;

  let glCtx = null;
  let glTex = null;
  let glCanvas = null;
  let meshStarted = false;
  let drawW = 0.94;
  let drawH = 0.94;

  window.triggerBunnyExcite = function (amount = 1.0) {
    exciteEnergy = Math.min(1.6, exciteEnergy + amount);
  };

  function recomputeDrawBounds(img) {
    if (!glCanvas || !img) return;
    const canvasAspect = glCanvas.width / glCanvas.height;
    const imgAspect = (img.naturalWidth || 380) / (img.naturalHeight || 660);
    drawW = 0.94;
    drawH = 0.94;
    if (imgAspect > canvasAspect) {
      drawH = drawW * (canvasAspect / imgAspect);
    } else {
      drawW = drawH * (imgAspect / canvasAspect);
    }
  }

  function uploadTextureFromImg(img) {
    if (!glCtx || !glTex || !img || !img.naturalWidth) return false;
    try {
      glCtx.bindTexture(glCtx.TEXTURE_2D, glTex);
      glCtx.pixelStorei(glCtx.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      glCtx.texImage2D(glCtx.TEXTURE_2D, 0, glCtx.RGBA, glCtx.RGBA, glCtx.UNSIGNED_BYTE, img);
      recomputeDrawBounds(img);
      return true;
    } catch (err) {
      console.warn('WebGL texture upload fallback to CSS animation:', err);
      return false;
    }
  }

  // 供成长形态系统调用：立绘更换后热刷新 WebGL 纹理
  window.reloadBunnyWebGLTexture = function (imgEl) {
    const img = imgEl || document.getElementById('bunny-standalone-sprite');
    if (!img) return;
    const apply = () => {
      if (meshStarted) {
        const ok = uploadTextureFromImg(img);
        if (!ok && glCanvas) {
          glCanvas.classList.add('hidden');
          img.classList.remove('hidden');
        }
      } else {
        startMesh();
      }
    };
    if (img.complete && img.naturalWidth > 0) {
      apply();
    } else {
      img.addEventListener('load', apply, { once: true });
    }
  };

  // 监听舞台指针移动，实现轻微拟人视线/头部跟随
  window.addEventListener('mousemove', (e) => {
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    targetLookX = Math.max(-1, Math.min(1, nx));
    targetLookY = Math.max(-1, Math.min(1, ny));
  });

  // 随机自然耳尖轻抖（每 4~7 秒随机抖动左耳或右耳）
  setInterval(() => {
    if (document.hidden) return;
    if (Math.random() < 0.5) earTwitchL = 1.0;
    else earTwitchR = 1.0;
  }, 4600);

  function startMesh() {
    if (meshStarted) return;
    const canvas = document.getElementById('bunny-webgl-canvas');
    const img = document.getElementById('bunny-standalone-sprite');
    if (!canvas || !img) return;

    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
    if (!gl) return;

    glCtx = gl;
    glCanvas = canvas;

    const vsSource = `
      attribute vec2 a_pos;
      attribute vec2 a_uv;
      varying vec2 v_uv;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
        v_uv = a_uv;
      }
    `;
    const fsSource = `
      precision mediump float;
      uniform sampler2D u_tex;
      varying vec2 v_uv;
      void main() {
        gl_FragColor = texture2D(u_tex, v_uv);
      }
    `;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSource));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSource));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const tex = gl.createTexture();
    glTex = tex;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    if (!uploadTextureFromImg(img)) {
      return;
    }

    meshStarted = true;

    const COLS = 24;
    const ROWS = 40;
    const vertCount = (COLS + 1) * (ROWS + 1);
    const positions = new Float32Array(vertCount * 2);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];

    for (let r = 0; r <= ROWS; r++) {
      const v = r / ROWS;
      for (let c = 0; c <= COLS; c++) {
        const u = c / COLS;
        const idx = (r * (COLS + 1) + c) * 2;
        uvs[idx] = u;
        uvs[idx + 1] = v;
      }
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const a = r * (COLS + 1) + c;
        const b = a + 1;
        const d = a + (COLS + 1);
        const e = d + 1;
        indices.push(a, b, d, b, e, d);
      }
    }

    const posBuf = gl.createBuffer();
    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
    const aUv = gl.getAttribLocation(prog, 'a_uv');
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // 切换显示 WebGL 画布
    img.classList.add('hidden');
    canvas.classList.remove('hidden');

    const smoothstep = (e0, e1, x) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };

    let lastTime = performance.now();
    function render(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!document.hidden) {
        const t = now / 1000;
        exciteEnergy = Math.max(0, exciteEnergy - dt * 1.4);
        earTwitchL = Math.max(0, earTwitchL - dt * 2.8);
        earTwitchR = Math.max(0, earTwitchR - dt * 2.8);
        smoothLookX += (targetLookX - smoothLookX) * Math.min(1, dt * 4.5);
        smoothLookY += (targetLookY - smoothLookY) * Math.min(1, dt * 4.5);

        // 复合自然生理节律：呼吸 + 头部轻摇 + 双耳独立柔体摆动
        const breath = Math.sin(t * 2.1);
        const headSway = Math.sin(t * 1.15) * 0.65 + Math.sin(t * 0.55) * 0.35;
        const headNod = Math.sin(t * 1.7 + 0.8);
        const bounce = exciteEnergy > 0 ? Math.abs(Math.sin(t * 12.0)) * exciteEnergy * 0.032 : 0;

        const earWaveL = Math.sin(t * 2.4 + 0.3) * 0.018 + Math.sin(earTwitchL * Math.PI * 3.0) * earTwitchL * 0.032;
        const earWaveR = Math.sin(t * 2.2 + 1.9) * 0.018 - Math.sin(earTwitchR * Math.PI * 3.0) * earTwitchR * 0.032;

        for (let r = 0; r <= ROWS; r++) {
          const v = r / ROWS; // 0 = 顶部耳尖, 1 = 底部脚底
          const footAnchor = 1.0 - smoothstep(0.82, 0.96, v); // 脚底稳稳锚定在地面
          const chestWeight = smoothstep(0.88, 0.55, v) * (1.0 - smoothstep(0.45, 0.25, v));
          const headWeight = smoothstep(0.56, 0.26, v);
          const earWeight = smoothstep(0.32, 0.04, v);

          for (let c = 0; c <= COLS; c++) {
            const u = c / COLS;
            const idx = (r * (COLS + 1) + c) * 2;

            // 基础归一化坐标（底部对齐到 -0.94，保持踩地）
            let x = (u - 0.5) * 2.0 * drawW;
            let y = (0.5 - v) * 2.0 * drawH - (0.94 - drawH);

            // 1. 胸腹呼吸：横向微扩 + 纵向微抬
            x += (u - 0.5) * breath * 0.024 * chestWeight;
            y += breath * 0.012 * footAnchor * (0.4 + 0.6 * smoothstep(0.85, 0.35, v));

            // 2. 头部围绕颈部枢轴的柔和微倾与点头 + 光标微跟随
            const tiltAngle = (headSway * 0.022 + smoothLookX * 0.025) * headWeight;
            const dxHead = x;
            const dyHead = y - 0.05;
            x += -dyHead * tiltAngle + smoothLookX * 0.018 * headWeight;
            y += dxHead * tiltAngle + (headNod * 0.009 - smoothLookY * 0.012) * headWeight;

            // 3. 左耳 / 右耳独立柔体摆动 + 偶尔耳尖轻抖
            if (earWeight > 0.001) {
              const isLeft = u < 0.5;
              const earWave = isLeft ? earWaveL : earWaveR;
              const earBend = earWeight * earWeight; // 二次方弯曲，耳根稳、耳尖灵动
              x += earWave * earBend;
              y += Math.abs(earWave) * -0.18 * earBend;
            }

            // 4. 欢呼/投喂时的弹性微跳
            y += bounce * footAnchor;

            positions[idx] = x;
            positions[idx + 1] = y;
          }
        }

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      }
      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }

  window.addEventListener('DOMContentLoaded', () => {
    const img = document.getElementById('bunny-standalone-sprite');
    if (!img) return;
    if (img.complete && img.naturalWidth > 0) {
      startMesh();
    } else {
      img.addEventListener('load', startMesh, { once: true });
    }
  });
})();
