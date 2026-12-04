/**
 * 学情诊断前端主交互控制器（拍照多页诊断 / 报告仪表盘 / DeepSeek 深度思考 / 举一反三作答+草稿纸 / 查看作业详情 / 诊断记录 / 全面 AI 对话与语音）
 * (学情诊断/diagnosis-app.js)
 */
(function (global) {
  'use strict';

  const state = {
    currentView: 'camera',
    reportReturnView: 'camera',
    camMode: 'demo',             // 'demo' | 'webcam' | 'upload'
    demoKey: 'sample_weak',      // 'sample_weak' | 'sample_mastered' | 'sample_english' | 'sample_physics' | 'sample_history'
    subjectHint: '自动识别',     // '自动识别' | '语文' | '数学' | '英语' | '物理' | '化学' | '生物' | '历史' | '地理'
    camRotation: 0,
    webcamStream: null,
    capturedPages: [],           // [{ pageDataUrl, cameraDataUrl, isRealPhoto }]
    report: null,                // 当前诊断报告对象
    thinkingExpanded: false,
    historyFilter: 'all',        // 'all' | 'unfinished' | 'mastered' | '数' | '语'
    // 针对练/加练状态
    practiceKpId: '',
    practiceKpName: '',
    practiceTitle: '举一反三练习',
    practiceQuestions: [],
    practiceIdx: 0,
    practiceAnswers: {},         // { qId: 'A'|'B'|'C' }
    practiceGraded: false,
    draftOpen: false,
    // 查看作业详情状态
    detailPageIdx: 0,
    detailQIdx: 0,
    detailMethodIdx: 0,
    detailSpeaking: false,
    // AI 交互弹窗状态
    aiModalContext: '',
    aiMessages: [],
    aiRecording: false,
    aiRecorder: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ==================== Toast & 语音 ==================== */
  let toastTimer = null;
  function showToast(msg, duration = 2000) {
    const el = $('dark-center-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function stopVoice() {
    state.detailSpeaking = false;
    const pill = $('detail-speaking-pill');
    if (pill) pill.classList.remove('visible');
    if (global.TeacherVoice) {
      global.TeacherVoice.stop();
      return;
    }
    try {
      if ('speechSynthesis' in global) global.speechSynthesis.cancel();
    } catch (e) {}
  }

  function speakText(text, opts = {}) {
    const clean = String(text || '').trim();
    if (!clean) return;
    stopVoice();
    if (global.TeacherVoice) {
      global.TeacherVoice.speak(clean, {
        voice: opts.voice || 'zh-CN-XiaoxiaoNeural',
        rate: opts.rate || 0.98,
        onEnd: opts.onEnd
      });
    } else if (typeof opts.onEnd === 'function') {
      setTimeout(opts.onEnd, 1500);
    }
  }

  /* ==================== 视图切换 ==================== */
  function showView(key) {
    state.currentView = key;
    ['camera', 'loading', 'report', 'practice', 'detail', 'history'].forEach(k => {
      const el = $('view-' + k);
      if (el) el.classList.toggle('active', k === key);
    });
    if (key !== 'practice') closeDraftOverlay();
    if (key !== 'detail') stopVoice();
  }

  /* ==================== 1. 拍作业/试卷取景与示例弹窗 ==================== */
  function stopWebcam() {
    if (state.webcamStream) {
      state.webcamStream.getTracks().forEach(t => t.stop());
      state.webcamStream = null;
    }
    const video = $('live-camera-video');
    if (video) {
      video.srcObject = null;
      video.style.display = 'none';
    }
    const btn = $('btn-toggle-webcam');
    if (btn) btn.classList.remove('active');
  }

  function syncCapturedStack() {
    const stack = $('cam-captured-stack');
    const thumb = $('cam-captured-thumb');
    const badge = $('cam-captured-count');
    if (!stack || !thumb || !badge) return;
    if (state.capturedPages.length > 0) {
      const latest = state.capturedPages[state.capturedPages.length - 1];
      thumb.src = latest.pageDataUrl || latest.cameraDataUrl;
      badge.textContent = String(state.capturedPages.length);
      stack.classList.add('visible');
    } else {
      stack.classList.remove('visible');
      thumb.src = '';
    }
  }

  function loadCameraDemo(demoKey, keepCaptured = false) {
    state.demoKey = demoKey || 'sample_weak';
    state.camMode = 'demo';
    state.camRotation = 0;
    if (!keepCaptured) state.capturedPages = [];
    stopWebcam();

    document.querySelectorAll('.cam-mode-chip').forEach(ch => {
      ch.classList.toggle('active', ch.dataset.demo === state.demoKey);
    });

    const assetMap = {
      sample_mastered: 'mastered_tree',
      sample_dse_math: 'dse_math',
      sample_english: 'english_p1',
      sample_physics: 'physics_p1',
      sample_history: 'history_p1'
    };
    const assetKey = assetMap[state.demoKey] || 'weak_p1';
    const asset = global.DiagnosisEngine.getSampleSheetAsset(assetKey);
    const img = $('camera-preview-img');
    if (img) {
      img.style.display = 'block';
      img.style.transform = 'rotate(0deg)';
      img.src = asset.cameraDataUrl;
    }
    syncCapturedStack();
  }

  async function toggleWebcam() {
    if (state.webcamStream) {
      loadCameraDemo(state.demoKey);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('当前环境不支持真机摄像头，请使用「上传作业」或「示例」', 2200);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false
      });
      state.webcamStream = stream;
      state.camMode = 'webcam';
      state.capturedPages = [];
      const video = $('live-camera-video');
      video.srcObject = stream;
      video.style.display = 'block';
      $('camera-preview-img').style.display = 'none';
      document.querySelectorAll('.cam-mode-chip').forEach(ch => ch.classList.remove('active'));
      $('btn-toggle-webcam').classList.add('active');
      syncCapturedStack();
      showToast('真机摄像头已开启，可连续拍摄多页作业后点击「去诊断」', 2000);
    } catch (e) {
      showToast('未能获取摄像头权限，请点击「上传作业」或「示例」体验', 2200);
    }
  }

  function handleUploadedFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => !f.type || f.type.startsWith('image/'));
    if (!files.length) {
      showToast('请选择 JPG / PNG 格式的作业照片');
      return;
    }
    stopWebcam();
    state.camMode = 'upload';
    state.camRotation = 0;
    document.querySelectorAll('.cam-mode-chip').forEach(ch => ch.classList.remove('active'));
    $('btn-upload-pages').classList.add('active');

    let loaded = 0;
    files.slice(0, 6).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result || '');
        if (!url) return;
        const img = new Image();
        img.onload = () => {
          const maxSide = 1400;
          const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const cw = Math.max(200, Math.round((img.naturalWidth || 800) * scale));
          const ch = Math.max(200, Math.round((img.naturalHeight || 1000) * scale));
          const c = document.createElement('canvas');
          c.width = cw;
          c.height = ch;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          const normUrl = c.toDataURL('image/jpeg', 0.9);
          state.capturedPages.push({ pageDataUrl: normUrl, cameraDataUrl: normUrl, isRealPhoto: true });
          loaded += 1;
          if (loaded === Math.min(files.length, 6)) {
            const preview = $('camera-preview-img');
            preview.style.display = 'block';
            preview.style.transform = 'rotate(0deg)';
            preview.src = normUrl;
            syncCapturedStack();
            showToast(`已导入 ${state.capturedPages.length} 页作业，点击右侧蓝色箭头「去诊断」`, 2200);
          }
        };
        img.src = url;
      };
      reader.readAsDataURL(file);
    });
  }

  function handleCameraShutter() {
    if (state.camMode === 'webcam' && state.webcamStream) {
      const video = $('live-camera-video');
      const c = $('live-camera-canvas');
      c.width = video.videoWidth || 1280;
      c.height = video.videoHeight || 960;
      const ctx = c.getContext('2d');
      ctx.drawImage(video, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/jpeg', 0.9);
      state.capturedPages.push({ pageDataUrl: url, cameraDataUrl: url, isRealPhoto: true });
      syncCapturedStack();
      showToast(`已拍摄第 ${state.capturedPages.length} 页，可继续拍摄或点击「去诊断」`, 1800);
      return;
    }

    if (state.camMode === 'upload' && state.capturedPages.length) {
      showToast('已就绪，请点击右侧蓝色箭头「去诊断」启动 AI 深度诊断', 1800);
      return;
    }

    const keysMap = {
      sample_weak: ['weak_p1', 'weak_p2', 'weak_p3'],
      sample_mastered: ['mastered_tree'],
      sample_dse_math: ['dse_math'],
      sample_english: ['english_p1'],
      sample_physics: ['physics_p1'],
      sample_history: ['history_p1']
    };
    const keys = keysMap[state.demoKey] || ['weak_p1'];
    const nextAsset = global.DiagnosisEngine.getSampleSheetAsset(keys[state.capturedPages.length % keys.length]);
    state.capturedPages.push({
      pageDataUrl: nextAsset.pageDataUrl,
      cameraDataUrl: nextAsset.cameraDataUrl,
      isRealPhoto: false
    });
    syncCapturedStack();
    showToast(`已定格第 ${state.capturedPages.length} 页作业，点击「去诊断」生成报告`, 1600);
  }

  function openSampleModal() {
    const asset = global.DiagnosisEngine.getSampleSheetAsset('modal_preview');
    const img = $('diag-sample-img');
    if (img) img.src = asset.pageDataUrl;
    $('diag-sample-modal').classList.add('open');
  }

  function closeSampleModal() {
    $('diag-sample-modal').classList.remove('open');
  }

  async function startDiagnosisRun(forceDemoKey) {
    const useDemo = Boolean(forceDemoKey);
    const demoKey = forceDemoKey || state.demoKey;
    const isReal = !useDemo && state.capturedPages.some(p => p.isRealPhoto);
    const pages = isReal ? state.capturedPages.slice() : [];

    const bgUrl = (pages[0] && pages[0].cameraDataUrl)
      || (state.capturedPages[0] && state.capturedPages[0].cameraDataUrl)
      || $('camera-preview-img').src;
    $('loading-bg-img').src = bgUrl || '';
    $('loading-title-text').textContent = isReal
      ? '威学AI 正在识读原稿并逐题批改...'
      : '正在载入学情诊断示例报告...';
    $('loading-sub-text').textContent = isReal
      ? `已提交 ${pages.length} 页原稿，正在识别学科、核验作答对错并剖析错因与采分点`
      : '正在根据示例题面数据实时计算错因归因与学科能力维度';
    const streamBox = $('loading-stream-box');
    if (streamBox) {
      streamBox.textContent = '';
      streamBox.classList.remove('visible');
    }
    showView('loading');

    const minDelay = new Promise(resolve => setTimeout(resolve, isReal ? 650 : 820));
    const [result] = await Promise.all([
      global.DiagnosisEngine.analyzeHomeworkForDiagnosis({
        pages,
        isRealPhoto: isReal,
        demoKey,
        subjectHint: state.subjectHint || '自动识别',
        onProgress: (prog) => {
          if (!prog || state.currentView !== 'loading') return;
          if (prog.message && $('loading-sub-text')) {
            const sec = prog.elapsedMs > 0 ? ` (${(prog.elapsedMs / 1000).toFixed(1)}s)` : '';
            $('loading-sub-text').textContent = prog.message + sec;
          }
          if (prog.thoughtText && streamBox) {
            streamBox.textContent = prog.thoughtText;
            streamBox.classList.add('visible');
            streamBox.scrollTop = streamBox.scrollHeight;
          }
        }
      }),
      minDelay
    ]);

    if (streamBox) streamBox.classList.remove('visible');

    if (state.currentView !== 'loading') return;
    if (result && result.report) {
      if (isReal && !result.fromAi) {
        showToast('本地 AI 服务未在线，已结合原稿为你生成离线诊断报告', 2400);
      }
      openReportView(result.report, { returnView: 'camera' });
    } else {
      showView('camera');
      showToast('诊断失败，请重试');
    }
  }

  /* ==================== 2. 学情诊断报告页 (1:1 还原设计图1) ==================== */
  function renderGaugeSvg(score) {
    const s = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
    // 半圆仪表盘：180° -> 0°（宝蓝背景专用白色刻度、白色指针与白字读数）
    const cx = 140;
    const cy = 128;
    const r = 98;
    const polar = (deg, rad) => {
      const radAngle = (deg * Math.PI) / 180;
      return {
        x: (cx + rad * Math.cos(radAngle)).toFixed(1),
        y: (cy - rad * Math.sin(radAngle)).toFixed(1)
      };
    };
    const arcPath = (startDeg, endDeg, rad) => {
      const p1 = polar(startDeg, rad);
      const p2 = polar(endDeg, rad);
      return `M ${p1.x} ${p1.y} A ${rad} ${rad} 0 0 1 ${p2.x} ${p2.y}`;
    };

    let ticks = '';
    for (let i = 0; i <= 26; i++) {
      const deg = 180 - (i * 180) / 26;
      const pIn = polar(deg, 71);
      const pOut = polar(deg, 80);
      ticks += `<line x1="${pIn.x}" y1="${pIn.y}" x2="${pOut.x}" y2="${pOut.y}" stroke="rgba(255,255,255,0.65)" stroke-width="1.6" stroke-linecap="round"/>`;
    }

    const needleDeg = 180 - (s / 100) * 180;
    const nTip = polar(needleDeg, 79);
    const nBase = polar(needleDeg, 56);

    return `
      <svg viewBox="0 0 280 148" width="276" height="146" aria-label="知识点掌握度 ${s} 分">
        <path d="${arcPath(180, 122, r)}" fill="none" stroke="#ff6259" stroke-width="24" stroke-linecap="butt"/>
        <path d="${arcPath(119, 61, r)}" fill="none" stroke="#22d3ee" stroke-width="24" stroke-linecap="butt"/>
        <path d="${arcPath(58, 0, r)}" fill="none" stroke="#3ce27a" stroke-width="24" stroke-linecap="butt"/>
        ${ticks}
        <line x1="${nBase.x}" y1="${nBase.y}" x2="${nTip.x}" y2="${nTip.y}" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round"/>
        <text x="53" y="92" fill="#ffffff" font-size="14" font-weight="700" text-anchor="middle" transform="rotate(-48 53 92)">基础</text>
        <text x="140" y="34" fill="#ffffff" font-size="14" font-weight="700" text-anchor="middle">平均</text>
        <text x="227" y="92" fill="#ffffff" font-size="14" font-weight="700" text-anchor="middle" transform="rotate(48 227 92)">优秀</text>
        <text x="140" y="126" fill="#ffffff" font-size="42" font-weight="700" text-anchor="middle">${s}<tspan font-size="19" font-weight="600" fill="rgba(255,255,255,0.92)" dx="4">分</tspan></text>
      </svg>`;
  }

  function renderKpCubeIcon(status) {
    const palette = status === 'mastered'
      ? { top: '#86efac', left: '#22c55e', right: '#16a34a', outer: '#dcfce7' }
      : (status === 'improve'
        ? { top: '#fde68a', left: '#f59e0b', right: '#d97706', outer: '#fef3c7' }
        : { top: '#fda4af', left: '#f43f5e', right: '#e11d48', outer: '#ffe4e6' });
    return `
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <polygon points="24,4 42,14 42,34 24,44 6,34 6,14" fill="${palette.outer}"/>
        <polygon points="24,9 37,16.5 24,24 11,16.5" fill="${palette.top}"/>
        <polygon points="11,16.5 24,24 24,39 11,31.5" fill="${palette.left}"/>
        <polygon points="37,16.5 24,24 24,39 37,31.5" fill="${palette.right}"/>
      </svg>`;
  }

  function renderKpStatusCell(status, statusLabel) {
    if (status === 'mastered') {
      return `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" stroke="#22c55e" stroke-width="2"/>
          <path d="M8 12.2l2.7 2.7 5.3-5.3" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${escHtml(statusLabel || '已掌握')}</span>`;
    }
    if (status === 'improve') {
      return `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" stroke="#f59e0b" stroke-width="2"/>
          <path d="M12 7.5v5.5" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
          <circle cx="12" cy="16" r="1.2" fill="#f59e0b"/>
        </svg>
        <span>${escHtml(statusLabel || '查漏补缺')}</span>`;
    }
    return `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3.8L21 19.5H3L12 3.8Z" stroke="#ef4444" stroke-width="2" stroke-linejoin="round"/>
        <path d="M12 9.5v4.5" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/>
        <circle cx="12" cy="16.8" r="1.1" fill="#ef4444"/>
      </svg>
      <span>${escHtml(statusLabel || '高频易错')}</span>`;
  }

  function renderReportView() {
    const rep = state.report;
    if (!rep) return;

    if (global.DiagnosisEngine && typeof global.DiagnosisEngine.ensureReportAnalytics === 'function') {
      global.DiagnosisEngine.ensureReportAnalytics(rep);
    }

    const kps = rep.knowledgePoints || [];
    const masteredCnt = kps.filter(k => k.status === 'mastered').length;
    const weakCnt = kps.length - masteredCnt;

    const pages = rep.homeworkPages || [];
    let totalQs = 0;
    let rightQs = 0;
    pages.forEach(pg => {
      (pg.questions || []).forEach(q => {
        totalQs += 1;
        if (q.isCorrect) rightQs += 1;
      });
    });

    // Hero 核心信息
    $('report-speech-bubble').textContent = rep.speechBubble || (weakCnt > 0 ? '继续加油！' : '全部掌握，真棒！');
    $('report-hero-greeting').textContent = rep.heroGreeting || '';
    $('kpi-total').textContent = String(kps.length);
    $('kpi-mastered').textContent = String(masteredCnt);
    $('kpi-weak').textContent = String(weakCnt);
    $('report-gauge-mount').innerHTML = renderGaugeSvg(rep.score);
    $('report-beat-text').innerHTML = `当前知识点掌握程度超过了<span class="beat-hl">${escHtml(String(rep.beatPercent || 0))}%</span>的同学`;
    $('report-time-text').textContent = `诊断时间：${rep.diagnosedAt || `${rep.date || ''} ${rep.time || ''}`}`;

    // 真实分析过程摘要 + 来源徽标 + 可展开模型原始思考过程
    const sourceType = rep.sourceType || 'sample';
    if ($('thinking-engine-title')) {
      if (sourceType === 'ai_live') {
        const elapsedText = rep.elapsedMs > 0 ? ` · 耗时 ${(rep.elapsedMs / 1000).toFixed(1)}s` : '';
        $('thinking-engine-title').textContent = `${rep.engineLabel || '威学AI大模型 实景分析完成'}${elapsedText}`;
      } else if (sourceType === 'offline_fallback') {
        $('thinking-engine-title').textContent = rep.engineLabel || '离线基础诊断完成（未连接本地 AI 服务）';
      } else {
        $('thinking-engine-title').textContent = rep.engineLabel || '威学AI 示范报告（本地预设样本）';
      }
    }
    if ($('report-source-pill')) {
      const sp = $('report-source-pill');
      sp.classList.remove('sample', 'offline');
      if (sourceType === 'ai_live') {
        sp.textContent = '实景 AI 批改';
      } else if (sourceType === 'offline_fallback') {
        sp.textContent = '离线占位';
        sp.classList.add('offline');
      } else {
        sp.textContent = '示例数据';
        sp.classList.add('sample');
      }
    }
    if ($('report-subject-badge')) {
      const subj = rep.subjectName || '数学';
      const pType = rep.paperType ? ` · ${rep.paperType}` : '';
      $('report-subject-badge').textContent = totalQs > 0
        ? `${subj}${pType}（${pages.length}页 ${totalQs}题）`
        : `${subj}${pType}`;
    }
    if ($('thinking-trace-body')) {
      const stepsHtml = (rep.thinkingTrace || []).map(step =>
        `<div class="thinking-step-item">${escHtml(step)}</div>`
      ).join('');
      let extraHtml = '';
      if (sourceType === 'ai_live') {
        if (rep.rawThoughtText) {
          const modelLabel = rep.modelId ? `模型：${escHtml(rep.modelId)} · ` : '';
          extraHtml = `
            <details class="thinking-raw-details">
              <summary class="thinking-raw-summary">查看模型原始推理过程（${modelLabel}${rep.rawThoughtText.length} 字）</summary>
              <pre class="thinking-raw-pre">${escHtml(rep.rawThoughtText)}</pre>
            </details>`;
        } else {
          const modelNote = rep.modelId ? ` · 模型：${escHtml(rep.modelId)}` : '';
          extraHtml = `<div class="thinking-meta-note">本次模型直接输出了结构化批改结果（未附带额外思维链文本${modelNote}）。以上步骤均严格依据真实识读题面与批改数据实时生成。</div>`;
        }
      } else if (sourceType === 'offline_fallback') {
        extraHtml = '<div class="thinking-meta-note">提示：当前未连接本地 AI 服务（127.0.0.1:8766），未执行视觉识图与推理；联网后重新点击「去诊断」即可查看真实批改与推理链。</div>';
      } else {
        extraHtml = '<div class="thinking-meta-note">说明：当前展示的是内置教学示例，以上步骤中的页数、题量与错题原因均严格依据示例实际题面数据实时核算。</div>';
      }
      $('thinking-trace-body').innerHTML = stepsHtml + extraHtml;
    }
    if ($('thinking-pill-bar')) {
      $('thinking-pill-bar').classList.toggle('expanded', Boolean(state.thinkingExpanded));
    }

    // 01 诊断结果
    const addHwBtn = $('btn-add-homework');
    if (weakCnt > 0) {
      $('res01-sub').textContent = `从本次诊断结果来看，你目前有${weakCnt}个知识点需要重点学习，可一键将「待攻克薄弱点」加入作业列表`;
      if (addHwBtn) {
        addHwBtn.style.display = 'inline-flex';
        addHwBtn.style.alignItems = 'center';
        addHwBtn.textContent = rep.addedToHomework ? '已加入作业' : '加入作业';
        addHwBtn.classList.toggle('added', Boolean(rep.addedToHomework));
      }
    } else {
      $('res01-sub').textContent = '从本次诊断结果来看，你目前的知识点已经全部掌握了，真棒！';
      if (addHwBtn) addHwBtn.style.display = 'none';
    }

    $('kp-table-body').innerHTML = kps.map(kp => {
      const isMastered = kp.status === 'mastered';
      const statusCls = isMastered ? 'mastered' : (kp.status === 'improve' ? 'improve' : 'weak');
      const pctNum = Math.max(0, Math.min(100, Number(kp.mastery) || 0));
      const deltaNum = Number(kp.delta) || 0;
      const deltaHtml = deltaNum >= 0
        ? `<span class="delta-up">↑ ${deltaNum}%</span>`
        : `<span class="delta-down">↓ ${Math.abs(deltaNum)}%</span>`;
      const tagsHtml = (kp.tags || []).slice(0, 2).map((t, ti) =>
        `<span class="kp-tag ${ti === 0 ? 'blue' : 'orange'}">${escHtml(t)}</span>`
      ).join('');

      return `
        <div class="kp-table-row">
          <div class="kp-col-name">
            <div class="kp-cube-ico">${renderKpCubeIcon(kp.status)}</div>
            <div class="kp-name-stack">
              <div class="kp-name-text">${escHtml(kp.name)}</div>
              ${tagsHtml ? `<div class="kp-tags-row">${tagsHtml}</div>` : ''}
            </div>
          </div>
          <div class="kp-col-mastery">
            <div class="kp-pct-val">${escHtml(String(pctNum))}%</div>
            <div class="kp-delta-line">较上次 ${deltaHtml}</div>
          </div>
          <div class="kp-col-status ${statusCls}">
            ${renderKpStatusCell(kp.status, kp.statusLabel)}
          </div>
        </div>`;
    }).join('');

    // 02 错因与采分点剖析
    const isHum = rep.subjectMode === 'humanities';
    if ($('sec03-title')) {
      if (weakCnt === 0 && rightQs === totalQs) {
        $('sec03-title').textContent = '解题亮点与规范拓展';
      } else {
        $('sec03-title').textContent = isHum ? '失分原因与采分点剖析' : '错因归因与错步定位';
      }
    }
    if ($('sec03-sub')) {
      $('sec03-sub').textContent = rep.upliftSummary || '基于拍照手写步骤与作答关键词的逐题精准剖析';
    }
    if ($('report-error-grid')) {
      const errs = (rep.errorBreakdown || []).slice(0, 4);
      $('report-error-grid').innerHTML = errs.map(err => {
        const pct = Math.max(0, Math.min(100, Math.round(Number(err.pct) || 0)));
        const tone = err.key === 'formula' || err.key === 'method'
          ? 'method'
          : (err.key === 'calculation' || err.key === 'norm' ? 'norm' : (err.key === 'reading' ? 'reading' : 'concept'));
        return `
          <div class="err-cat-card ${tone}">
            <div>
              <div class="err-cat-head">
                <span class="err-cat-name">${escHtml(err.label || '')}</span>
                <span class="err-cat-pct">${pct}%</span>
              </div>
              <div class="err-cat-bar" style="margin-top:8px;"><div class="err-cat-fill" style="width:${pct}%;"></div></div>
            </div>
            <div class="err-cat-note">${escHtml(err.note || '')}</div>
          </div>`;
      }).join('');
    }
    if ($('report-findings-list')) {
      const findings = Array.isArray(rep.stepFindings) ? rep.stepFindings : [];
      $('report-findings-list').innerHTML = findings.map(f => {
        const stCls = f.status === 'highlight' ? 'highlight' : (f.status === 'partial' ? 'partial' : 'wrong');
        const stTxt = f.status === 'highlight' ? '得分亮点' : (f.status === 'partial' ? '部分得分' : '失分定位');
        const hits = (f.hitPoints || []).map(p => `<span class="finding-chip hit">${escHtml(p)}</span>`).join('');
        const misses = (f.missPoints || []).map(p => `<span class="finding-chip miss">${escHtml(p)}</span>`).join('');
        return `
          <div class="finding-item">
            <div class="finding-main">
              <div class="finding-head">
                <span class="finding-q-pill">${escHtml(f.qLabel || '题目')}</span>
                <span class="finding-status-pill ${stCls}">${stTxt}</span>
                <span class="finding-title">${escHtml(f.title || '')}</span>
              </div>
              <div class="finding-detail">${escHtml(f.detail || '')}</div>
              ${(hits || misses) ? `<div class="finding-chips">${hits}${misses}</div>` : ''}
            </div>
            <button type="button" class="finding-jump-btn" data-find-page="${Number(f.pageIdx) || 0}" data-find-q="${Number(f.qIdx) || 0}">查看原题 →</button>
          </div>`;
      }).join('');
      $('report-findings-list').querySelectorAll('.finding-jump-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          openHomeworkDetailView(Number(btn.dataset.findPage) || 0, Number(btn.dataset.findQ) || 0);
        });
      });
    }

    // 04 题型表现与学科能力
    const sec04Card = $('sec04-card');
    if (sec04Card) {
      const types = Array.isArray(rep.typeStats) ? rep.typeStats : [];
      const dims = Array.isArray(rep.dimensions) ? rep.dimensions : [];
      sec04Card.style.display = (types.length || dims.length) ? 'block' : 'none';
      if ($('sec04-paper-stats')) {
        $('sec04-paper-stats').textContent = totalQs > 0 ? `共核验 ${totalQs} 题 · 答对 ${rightQs} 题` : '';
      }
      if ($('sec04-dim-heading')) {
        $('sec04-dim-heading').textContent = `${rep.subjectName || '学科'}五维能力评估`;
      }
      if ($('report-type-stats')) {
        $('report-type-stats').innerHTML = types.map(t => {
          const tot = Math.max(1, Number(t.total) || 1);
          const cor = Math.max(0, Math.min(tot, Number(t.correct) || 0));
          const pct = Math.round((cor / tot) * 100);
          return `
            <div class="stat-bar-row">
              <div class="stat-bar-top">
                <span>${escHtml(t.label || '综合题')}</span>
                <span class="stat-bar-val">${cor}/${tot} 题（${pct}%）</span>
              </div>
              <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${Math.max(8, pct)}%;"></div></div>
            </div>`;
        }).join('');
      }
      if ($('report-dim-bars')) {
        $('report-dim-bars').innerHTML = dims.map(d => {
          const val = Math.max(10, Math.min(100, Math.round(Number(d.val) || 50)));
          return `
            <div class="stat-bar-row">
              <div class="stat-bar-top">
                <span>${escHtml(d.label || '')}</span>
                <span class="stat-bar-val">${val}%</span>
              </div>
              <div class="stat-bar-track"><div class="stat-bar-fill mint" style="width:${val}%;"></div></div>
            </div>`;
        }).join('');
      }
    }
  }

  function openReportView(reportObj, opts = {}) {
    state.report = reportObj;
    state.thinkingExpanded = false;
    if (opts.returnView) state.reportReturnView = opts.returnView;
    renderReportView();
    showView('report');
  }

  /* ==================== 3. 针对练/加练作答页 + 半透明草稿纸 (作答.png / 草稿.png) ==================== */
  async function openPracticeForKp(kp, forceAiFresh = false, initialIdx = 0) {
    const rep = state.report;
    const targetKp = kp || (rep && rep.knowledgePoints && (rep.knowledgePoints.find(k => k.status !== 'mastered') || rep.knowledgePoints[0]));
    state.practiceKpId = targetKp ? targetKp.id : '';
    state.practiceKpName = targetKp ? targetKp.name : '小数除法商的变化规律';
    const mode = targetKp && targetKp.status === 'mastered' ? 'boost' : 'weak';

    if (forceAiFresh) {
      showToast('AI 老师正在为你原创命制新一批变式题...', 2200);
      const gen = await global.DiagnosisEngine.generatePracticeSetWithAi({
        knowledgePoint: state.practiceKpName,
        subjectName: (rep && rep.subjectName) || '数学',
        mode,
        count: 3
      });
      state.practiceTitle = gen.practiceTitle || '举一反三练习';
      state.practiceQuestions = gen.questions || [];
      if (rep && state.practiceQuestions.length) {
        rep.practiceQuestions = state.practiceQuestions;
        rep.practiceTitle = state.practiceTitle;
      }
      showToast(gen.fromAi ? 'AI 已生成全新变式练习题！' : '已加载精选变式题组', 1600);
    } else if (rep && Array.isArray(rep.practiceQuestions) && rep.practiceQuestions.length && (!targetKp || rep.practiceQuestions[0].knowledgePoint === targetKp.name)) {
      state.practiceTitle = rep.practiceTitle || '举一反三练习';
      state.practiceQuestions = rep.practiceQuestions;
    } else {
      const gen = await global.DiagnosisEngine.generatePracticeSetWithAi({
        knowledgePoint: state.practiceKpName,
        subjectName: (rep && rep.subjectName) || '数学',
        mode,
        count: 3
      });
      state.practiceTitle = gen.practiceTitle || '举一反三练习';
      state.practiceQuestions = gen.questions || [];
    }

    const totalLen = Math.max(1, (state.practiceQuestions || []).length);
    state.practiceIdx = Math.min(totalLen - 1, Math.max(0, Number(initialIdx) || 0));
    state.practiceAnswers = {};
    state.practiceGraded = false;
    closeDraftOverlay();
    clearDraftCanvas();
    renderPracticeView();
    showView('practice');
  }

  function renderPracticeView() {
    const qs = state.practiceQuestions || [];
    if (!qs.length) return;
    if (state.practiceIdx >= qs.length) state.practiceIdx = qs.length - 1;
    const cur = qs[state.practiceIdx];
    const selected = state.practiceAnswers[cur.id] || '';
    const isLast = state.practiceIdx === qs.length - 1;

    // 顶部题号切换标签
    $('practice-q-tabs').innerHTML = qs.map((q, idx) => {
      let extra = '';
      if (state.practiceGraded) {
        extra = state.practiceAnswers[q.id] === q.answer ? ' graded-right' : ' graded-wrong';
      } else if (state.practiceAnswers[q.id]) {
        extra = ' answered';
      }
      return `<button type="button" class="prac-num-tab ${idx === state.practiceIdx ? 'active' : ''}${extra}" data-pidx="${idx}">${idx + 1}</button>`;
    }).join('');
    $('practice-q-tabs').querySelectorAll('.prac-num-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        state.practiceIdx = Number(btn.dataset.pidx);
        closeDraftOverlay();
        renderPracticeView();
      });
    });

    // 右上主按钮：非最后一题显示「下一题」，最后一题显示「去批改」，批改后显示「返回报告」
    const actBtn = $('btn-practice-action');
    if (state.practiceGraded) {
      actBtn.textContent = '返回报告';
    } else {
      actBtn.textContent = isLast ? '去批改' : '下一题';
    }

    $('practice-type-badge').textContent = cur.type || '选择题';
    $('practice-stem-text').textContent = cur.stem || '';
    const kpBadge = $('practice-kp-badge');
    if (kpBadge) kpBadge.textContent = `🎯 ${cur.knowledgePoint || state.practiceKpName || '针对巩固'}`;

    // 选项渲染
    $('practice-options-list').innerHTML = (cur.options || []).map(opt => {
      const isSel = selected === opt.key;
      let cls = 'prac-option-card';
      if (state.practiceGraded) {
        if (opt.key === cur.answer) cls += ' correct';
        else if (isSel && opt.key !== cur.answer) cls += ' wrong';
      } else if (isSel) {
        cls += ' selected';
      }
      return `
        <button type="button" class="${cls}" data-opt-key="${escHtml(opt.key)}">
          <span class="prac-opt-letter">${escHtml(opt.key)}</span>
          <span class="prac-opt-text">${escHtml(opt.text)}</span>
        </button>`;
    }).join('');

    $('practice-options-list').querySelectorAll('.prac-option-card').forEach(btn => {
      btn.addEventListener('click', () => {
        if (state.practiceGraded) return;
        state.practiceAnswers[cur.id] = btn.dataset.optKey;
        renderPracticeView();
      });
    });

    // 批改反馈面板
    const fb = $('practice-result-feedback');
    if (state.practiceGraded) {
      const isRight = selected === cur.answer;
      fb.style.display = 'block';
      fb.className = 'practice-feedback-card ' + (isRight ? 'right' : 'wrong');
      fb.innerHTML = `
        <div class="prac-fb-head">
          <span>${isRight ? '✓ 回答正确！掌握得很好' : `✕ 回答有误（正确答案：${escHtml(cur.answer)}）`}</span>
          <button type="button" class="prac-fb-ask-btn" id="btn-prac-ask-this">向 AI 老师追问此题</button>
        </div>
        <div class="prac-fb-exp">${escHtml(cur.explanation || '')}</div>
      `;
      $('btn-prac-ask-this').addEventListener('click', () => {
        openAiTutorModal({
          title: 'AI 老师逐题精讲',
          subtitle: `知识点：${cur.knowledgePoint || state.practiceKpName}`,
          context: `题目：${cur.stem}\n学生选择：${selected || '未选'}，正确答案：${cur.answer}。\n解析：${cur.explanation}`,
          autoAsk: isRight ? '' : `我刚才做这道题选了${selected || '错'}，但正确答案是${cur.answer}，请用一步步引导的方式帮我彻底搞懂！`
        });
      });
      $('btn-practice-ai-regen').style.display = 'inline-flex';
    } else {
      fb.style.display = 'none';
      fb.innerHTML = '';
      $('btn-practice-ai-regen').style.display = 'none';
    }
  }

  function handlePracticePrimaryAction() {
    const qs = state.practiceQuestions || [];
    if (!qs.length) return;
    if (state.practiceGraded) {
      renderReportView();
      showView('report');
      return;
    }
    if (state.practiceIdx < qs.length - 1) {
      state.practiceIdx += 1;
      closeDraftOverlay();
      renderPracticeView();
      return;
    }

    // 提交批改并回写诊断掌握度
    const unanswered = qs.findIndex(q => !state.practiceAnswers[q.id]);
    if (unanswered !== -1) {
      state.practiceIdx = unanswered;
      renderPracticeView();
      showToast(`第 ${unanswered + 1} 题还没有作答哦，先选一个答案吧`, 1800);
      return;
    }

    state.practiceGraded = true;
    closeDraftOverlay();
    const correctCnt = qs.filter(q => state.practiceAnswers[q.id] === q.answer).length;
    if (state.report) {
      state.report = global.DiagnosisEngine.applyPracticeOutcome(state.report, state.practiceKpId, correctCnt, qs.length);
    }
    renderPracticeView();
    const pct = Math.round((correctCnt / qs.length) * 100);
    showToast(`批改完成！答对 ${correctCnt}/${qs.length} 题（正确率 ${pct}%），诊断掌握度已实时更新！`, 2600);
    speakText(`批改完成！你一共答对了 ${correctCnt} 道题，总共 ${qs.length} 道题。${correctCnt === qs.length ? '全部正确，掌握度已经大幅提升啦！' : '快看看错题解析，攻克这一题吧！'}`);
  }

  /* ---- 左侧半透明草稿纸画板 (1:1 对齐 草稿.png) ---- */
  let draftDrawing = false;
  let draftLast = null;

  function resizeDraftCanvas() {
    const canvas = $('practice-draft-canvas');
    const overlay = $('practice-draft-overlay');
    if (!canvas || !overlay) return;
    const rect = overlay.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
    }
  }

  function clearDraftCanvas() {
    const canvas = $('practice-draft-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  function openDraftOverlay() {
    state.draftOpen = true;
    const overlay = $('practice-draft-overlay');
    if (overlay) overlay.classList.add('open');
    const btn = $('btn-toggle-draft');
    if (btn) btn.classList.add('active');
    setTimeout(resizeDraftCanvas, 30);
  }

  function closeDraftOverlay() {
    state.draftOpen = false;
    const overlay = $('practice-draft-overlay');
    if (overlay) overlay.classList.remove('open');
    const btn = $('btn-toggle-draft');
    if (btn) btn.classList.remove('active');
  }

  function initDraftCanvasEvents() {
    const canvas = $('practice-draft-canvas');
    if (!canvas) return;
    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const pt = e.touches && e.touches[0] ? e.touches[0] : e;
      return { x: pt.clientX - rect.left, y: pt.clientY - rect.top };
    };
    const start = (e) => {
      e.preventDefault();
      draftDrawing = true;
      draftLast = getPos(e);
    };
    const move = (e) => {
      if (!draftDrawing || !draftLast) return;
      e.preventDefault();
      const cur = getPos(e);
      const ctx = canvas.getContext('2d');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(draftLast.x, draftLast.y);
      ctx.lineTo(cur.x, cur.y);
      ctx.stroke();
      draftLast = cur;
    };
    const end = () => {
      draftDrawing = false;
      draftLast = null;
    };
    canvas.addEventListener('pointerdown', start);
    canvas.addEventListener('pointermove', move);
    global.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  /* ==================== 4. 查看作业详情页 (查看作业详情.png) ==================== */
  function openHomeworkDetailView(pageIdx, qIdx) {
    if (!state.report || !state.report.homeworkPages || !state.report.homeworkPages.length) {
      showToast('暂无作业原稿详情');
      return;
    }
    state.detailPageIdx = typeof pageIdx === 'number' ? pageIdx : 0;
    state.detailQIdx = typeof qIdx === 'number' ? qIdx : 0;
    state.detailMethodIdx = 0;
    renderHomeworkDetailView();
    showView('detail');
  }

  function renderHomeworkDetailView() {
    const rep = state.report;
    if (!rep) return;
    const pages = rep.homeworkPages || [];
    if (!pages.length) return;
    if (state.detailPageIdx >= pages.length) state.detailPageIdx = 0;
    const page = pages[state.detailPageIdx];
    const qs = page.questions || [];
    if (state.detailQIdx >= qs.length) state.detailQIdx = 0;
    const q = qs[state.detailQIdx] || qs[0];

    // 左侧多页缩略图栏
    $('detail-pages-count').textContent = `已批改${pages.length}页`;
    $('detail-pages-rail').innerHTML = pages.map((pg, idx) => `
      <button type="button" class="detail-page-thumb ${idx === state.detailPageIdx ? 'active' : ''}" data-dpidx="${idx}">
        <img src="${pg.imageUrl}" alt="第${idx + 1}页" />
        <span class="detail-page-num">P${idx + 1}</span>
      </button>
    `).join('');
    $('detail-pages-rail').querySelectorAll('.detail-page-thumb').forEach(btn => {
      btn.addEventListener('click', () => {
        stopVoice();
        state.detailPageIdx = Number(btn.dataset.dpidx);
        state.detailQIdx = 0;
        state.detailMethodIdx = 0;
        renderHomeworkDetailView();
      });
    });

    // 中间原稿与题目红/绿定位框
    $('detail-paper-img').src = page.imageUrl;
    $('detail-boxes-layer').innerHTML = qs.map((item, idx) => {
      const b = item.box || { x: 0.06, y: 0.12 + idx * 0.2, w: 0.88, h: 0.16 };
      const cls = `detail-q-box ${item.isCorrect ? 'right' : 'wrong'} ${idx === state.detailQIdx ? 'active' : ''}`;
      return `
        <button type="button" class="${cls}" data-dqidx="${idx}"
          style="left:${(b.x * 100).toFixed(1)}%;top:${(b.y * 100).toFixed(1)}%;width:${(b.w * 100).toFixed(1)}%;height:${(b.h * 100).toFixed(1)}%;">
          <span class="detail-q-num">${item.index || idx + 1}</span>
          <span class="detail-q-mark">${item.isCorrect ? '✓' : '✕'}</span>
        </button>`;
    }).join('');
    $('detail-boxes-layer').querySelectorAll('.detail-q-box').forEach(btn => {
      btn.addEventListener('click', () => {
        stopVoice();
        state.detailQIdx = Number(btn.dataset.dqidx);
        state.detailMethodIdx = 0;
        renderHomeworkDetailView();
      });
    });

    $('detail-summary-pill').innerHTML = `✓ 批改完成！ 作答 <span class="sum-blue">${page.totalCount || qs.length}</span> 道题，错误(半对) <span class="sum-red">${page.wrongCount || 0}</span> 道题`;

    if (!q) return;
    // 右侧解析面板
    const statusPill = $('detail-status-pill');
    statusPill.className = 'detail-status-pill ' + (q.isCorrect ? 'right' : 'wrong');
    statusPill.textContent = q.isCorrect ? '😊 答对了' : '😟 答错了';

    const wbBtn = $('btn-detail-wrongbook');
    wbBtn.textContent = q.inWrongBook ? '已加入错题本' : '+ 加入错题本';
    wbBtn.classList.toggle('saved', Boolean(q.inWrongBook));

    const methods = (Array.isArray(q.methods) && q.methods.length)
      ? q.methods
      : [{ label: '结果一', title: '智能解题解析', concept: q.stem, steps: [`正确答案：${q.correctAnswer}`] }];
    if (state.detailMethodIdx >= methods.length) state.detailMethodIdx = 0;
    const curMethod = methods[state.detailMethodIdx];

    $('detail-method-tabs').innerHTML = methods.map((m, idx) =>
      `<button type="button" class="detail-method-tab ${idx === state.detailMethodIdx ? 'active' : ''}" data-midx="${idx}">${escHtml(m.label || `结果${idx + 1}`)}</button>`
    ).join('');
    $('detail-method-tabs').querySelectorAll('.detail-method-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        state.detailMethodIdx = Number(btn.dataset.midx);
        renderHomeworkDetailView();
      });
    });

    $('detail-question-box').innerHTML = `
      <div class="detail-stem-line">${escHtml(q.stem || '')}</div>
      <div class="detail-ans-compare">
        <span class="cmp-chip ${q.isCorrect ? 'ok' : 'err'}">你的作答：${escHtml(q.studentAnswer || '-')}</span>
        <span class="cmp-chip ok">参考答案：${escHtml(q.correctAnswer || '-')}</span>
      </div>
    `;

    $('detail-analysis-box').innerHTML = `
      <div class="detail-ana-title">${escHtml(curMethod.title || '答案解析')}</div>
      <div class="detail-ana-concept">${escHtml(curMethod.concept || '')}</div>
      <div class="detail-ana-steps">
        ${(curMethod.steps || []).map(st => `<div class="detail-ana-step">${escHtml(st)}</div>`).join('')}
      </div>
    `;
  }

  /* ==================== 5. 诊断记录页 (诊断记录.png + 首页 Bento 玻璃风格) ==================== */
  function openHistoryView() {
    const allRecords = global.DiagnosisEngine.loadHistory();
    const badge = $('history-total-badge');
    if (badge) badge.textContent = `共 ${allRecords.length} 份档案`;

    document.querySelectorAll('.hist-filter-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.hfilter === (state.historyFilter || 'all'));
    });

    const f = state.historyFilter || 'all';
    const filtered = allRecords
      .map((rec, origIdx) => ({ rec, origIdx }))
      .filter(({ rec }) => {
        if (f === 'unfinished') return Boolean(rec.unfinished);
        if (f === 'mastered') return !rec.unfinished;
        if (f === '数' || f === '语') return (rec.subjectTag || '数') === f;
        return true;
      });

    const groupMap = new Map();
    filtered.forEach(item => {
      const label = global.DiagnosisEngine.formatDateZh(item.rec.date);
      if (!groupMap.has(label)) groupMap.set(label, []);
      groupMap.get(label).push(item);
    });

    let html = '';
    groupMap.forEach((entries, dateLabel) => {
      html += `
        <div class="hist-date-group">
          <div class="hist-date-header">
            <div class="hist-date-heading">${escHtml(dateLabel)}</div>
            <span class="hist-date-cnt">${entries.length} 份</span>
          </div>
          <div class="hist-card-grid">
            ${entries.map(({ rec, origIdx }) => {
              const firstPage = rec.homeworkPages && rec.homeworkPages[0];
              const thumb = (firstPage && firstPage.imageUrl) || global.DiagnosisEngine.getSampleSheetAsset('weak_p1').pageDataUrl;
              const pageCnt = (rec.homeworkPages && rec.homeworkPages.length) || 1;
              const score = Math.round(Number(rec.score) || 0);
              return `
                <div class="hist-record-item" data-hidx="${origIdx}">
                  <div class="hist-card-box">
                    <img class="hist-card-img" src="${thumb}" alt="${escHtml(rec.title || '诊断记录')}" />
                    ${rec.unfinished ? '<span class="hist-unfinished-tag">未完成</span>' : ''}
                    <span class="hist-subj-badge">${escHtml(rec.subjectTag || '数')}</span>
                    <span class="hist-pages-badge">共${pageCnt}页</span>
                  </div>
                  <div class="hist-card-meta">
                    <div class="hist-card-title">${escHtml(rec.title || '学情诊断报告')}</div>
                    <div class="hist-card-foot">
                      <span class="hist-card-time">${escHtml(rec.time || '')}</span>
                      <span class="hist-card-score ${score >= 85 ? 'good' : ''}">${score}分</span>
                    </div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    });

    const mount = $('history-groups-mount');
    mount.innerHTML = html || '<div style="text-align:center;color:#68758a;font-size:22px;padding:80px;">当前筛选下暂无诊断记录</div>';
    mount.querySelectorAll('.hist-record-item').forEach(card => {
      card.addEventListener('click', () => {
        const rec = allRecords[Number(card.dataset.hidx)];
        if (rec) openReportView(rec, { returnView: 'history' });
      });
    });
    showView('history');
  }

  /* ==================== 6. 全面 AI 对话 / 1对1深度讲解弹窗 ==================== */
  function openAiTutorModal({ title, subtitle, context, quickPrompts, autoAsk }) {
    state.aiModalContext = context || '';
    state.aiMessages = [
      {
        role: 'ai',
        text: autoAsk
          ? '同学你好，我已经收到这道题的诊断情况，马上一步步为你深度拆解！'
          : '同学你好！我是威学 AI 诊断老师，关于本次薄弱知识点、解题步骤或复习计划，都可以文字或语音问我哦～'
      }
    ];
    $('diag-ai-title').textContent = title || 'AI 老师 1对1 深度辅导';
    $('diag-ai-subtitle').textContent = subtitle || '已同步当前学情诊断报告与年级考纲';

    const chips = quickPrompts && quickPrompts.length
      ? quickPrompts
      : ['帮我拆解这道错题为什么错', '给我总结这个知识点的记忆口诀', '针对我的薄弱点安排本周复习计划'];
    $('diag-ai-quick-chips').innerHTML = chips.map(c =>
      `<button type="button" class="ai-quick-chip" data-q="${escHtml(c)}">${escHtml(c)}</button>`
    ).join('');
    $('diag-ai-quick-chips').querySelectorAll('.ai-quick-chip').forEach(btn => {
      btn.addEventListener('click', () => sendAiTutorMessage(btn.dataset.q));
    });

    renderAiTutorMessages();
    $('diag-ai-modal').classList.add('open');
    if (autoAsk) {
      sendAiTutorMessage(autoAsk);
    }
  }

  function closeAiTutorModal() {
    stopVoice();
    if (state.aiRecording) stopAiMicRecord();
    $('diag-ai-modal').classList.remove('open');
  }

  function renderAiTutorMessages() {
    const box = $('diag-ai-messages');
    if (!box) return;
    box.innerHTML = state.aiMessages.map(m => `
      <div class="ai-msg-row ${m.role}">
        <div class="ai-msg-bubble">${escHtml(m.text)}</div>
      </div>
    `).join('');
    box.scrollTop = box.scrollHeight;
  }

  async function sendAiTutorMessage(text) {
    const q = String(text || '').trim();
    if (!q) return;
    $('diag-ai-input').value = '';
    state.aiMessages.push({ role: 'user', text: q });
    const aiMsg = { role: 'ai', text: 'AI 老师正在深度思考中...' };
    state.aiMessages.push(aiMsg);
    renderAiTutorMessages();

    const profile = global.DiagnosisEngine.getActiveStudentProfile();
    const prompt = `[HOMEWORK_TUTOR] 学生(${profile.nickname || '威小小'}，${profile.examSystem} ${profile.grade})正在学情诊断页面提问。\n背景信息：${state.aiModalContext || '学情诊断报告辅导'}\n学生问题：${q}\n请用温和清晰的口语化中文直接辅导讲解，控制在 120 字以内。`;

    let replyText = '';
    if (global.AiBridge && typeof global.AiBridge.ask === 'function') {
      const res = await global.AiBridge.ask({
        role: 'homework',
        prompt,
        conversationKey: 'diag_tutor_' + ((state.report && state.report.id) || 'main'),
        onChunk: (partial) => {
          if (partial) {
            aiMsg.text = partial;
            renderAiTutorMessages();
          }
        }
      });
      if (res && res.text) replyText = res.text;
    }

    if (!replyText) {
      if (/商|除法/.test(q + state.aiModalContext)) {
        replyText = '记住商不变口诀：被除数和除数同时乘或除以同一个非零数，商才会不变！比如除数从 0.24 变成 12 是乘了 50，所以被除数也要同步乘 50，千万不要写成加 50 哦。';
      } else if (/周长|长方形/.test(q + state.aiModalContext)) {
        replyText = '长方形一共有 4 条边，包含 2 条长和 2 条宽。只算长加宽只是半周长，必须再乘以 2 才是完整周长：(长 + 宽) × 2。';
      } else if (/配方|二次函数/.test(q + state.aiModalContext)) {
        replyText = '配方法最关键的一步是“加多少就立刻减多少”：x² - 6x + 5 补上 9 后要马上减去 9，写成 (x - 3)² - 9 + 5 = (x - 3)² - 4，这样顶点坐标 (3, -4) 就绝对不会错啦！';
      } else {
        replyText = '非常好的问题！建议先圈出题干中的已知量和关键词，套用对应核心公式分步写清每一步算式，最后把结果代回原题验证一次，正确率马上就能提上去。';
      }
    }

    aiMsg.text = replyText;
    renderAiTutorMessages();
    speakText(replyText);
  }

  async function toggleAiMicRecord() {
    if (state.aiRecording) {
      stopAiMicRecord();
      return;
    }
    if (!global.AiBridge || typeof global.AiBridge.createRecorder !== 'function') {
      showToast('当前环境不支持麦克风录音，可直接输入文字提问');
      return;
    }
    try {
      state.aiRecorder = global.AiBridge.createRecorder();
      await state.aiRecorder.start();
      state.aiRecording = true;
      $('btn-diag-ai-mic').classList.add('recording');
      showToast('正在聆听，请说出你的问题，再次点击结束...', 2500);
    } catch (e) {
      showToast('未获取到麦克风权限，请直接文字提问');
    }
  }

  async function stopAiMicRecord() {
    state.aiRecording = false;
    $('btn-diag-ai-mic').classList.remove('recording');
    if (!state.aiRecorder) return;
    try {
      const rec = state.aiRecorder;
      state.aiRecorder = null;
      const wavBlob = await rec.stop();
      showToast('正在识别语音...', 1500);
      const text = await global.AiBridge.recognizeWavBlob(wavBlob);
      if (text && text.trim()) {
        sendAiTutorMessage(text.trim());
      } else {
        showToast('未听清内容，请再试一次或直接打字提问');
      }
    } catch (e) {
      showToast('语音识别暂不可用，请直接打字提问');
    }
  }

  /* ==================== 7. 平板自适应与事件绑定 ==================== */
  function updateScale() {
    const tablet = $('tablet-device');
    if (!tablet) return;
    const s = Math.min((global.innerWidth - 48) / 2064, (global.innerHeight - 48) / 1264);
    tablet.style.transform = `scale(${s > 0 ? s : 1})`;
  }

  function bindEvents() {
    global.addEventListener('resize', () => {
      updateScale();
      if (state.draftOpen) resizeDraftCanvas();
    });

    // Camera view
    $('btn-cam-back').addEventListener('click', () => {
      stopVoice();
      stopWebcam();
      const vp = $('viewport-container');
      if (vp) vp.classList.add('page-leaving');
      setTimeout(() => {
        const fromTutor = new URLSearchParams(global.location.search).get('from') === 'tutor';
        global.location.href = fromTutor ? '../一对一辅导/index.html' : '../AI老师/index.html';
      }, 160);
    });
    $('btn-open-sample').addEventListener('click', openSampleModal);
    $('btn-sample-close').addEventListener('click', closeSampleModal);
    $('diag-sample-modal').addEventListener('click', (e) => {
      if (e.target === $('diag-sample-modal')) closeSampleModal();
    });
    $('btn-sample-try').addEventListener('click', () => {
      closeSampleModal();
      startDiagnosisRun(state.demoKey);
    });
    $('btn-open-history').addEventListener('click', openHistoryView);

    if ($('btn-cam-subject-hint')) {
      const subjCycle = ['自动识别', '语文', '数学', '英语', '物理', '化学', '生物', '历史', '地理'];
      $('btn-cam-subject-hint').addEventListener('click', () => {
        const idx = subjCycle.indexOf(state.subjectHint);
        state.subjectHint = subjCycle[(idx + 1) % subjCycle.length];
        $('btn-cam-subject-hint').textContent = `学科：${state.subjectHint}`;
        showToast(state.subjectHint === '自动识别' ? '已恢复拍照后 AI 自动识别学科' : `已预设参考学科：${state.subjectHint}`, 1600);
      });
    }
    document.querySelectorAll('.cam-mode-chip[data-demo]').forEach(btn => {
      btn.addEventListener('click', () => loadCameraDemo(btn.dataset.demo));
    });
    $('btn-toggle-webcam').addEventListener('click', toggleWebcam);
    $('btn-upload-pages').addEventListener('click', () => {
      const inp = $('diag-upload-input');
      inp.value = '';
      inp.click();
    });
    $('diag-upload-input').addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) handleUploadedFiles(e.target.files);
    });
    $('btn-cam-rotate').addEventListener('click', () => {
      state.camRotation = (state.camRotation + 90) % 360;
      const img = $('camera-preview-img');
      if (img) img.style.transform = `rotate(${state.camRotation}deg)`;
    });
    $('btn-cam-shutter').addEventListener('click', handleCameraShutter);
    $('btn-go-diagnose').addEventListener('click', () => startDiagnosisRun(null));

    // Report view
    $('btn-report-back').addEventListener('click', () => {
      stopVoice();
      if (state.reportReturnView === 'history') {
        openHistoryView();
      } else {
        showView('camera');
      }
    });
    $('btn-view-hw-detail').addEventListener('click', () => openHomeworkDetailView(0, 0));
    if ($('btn-thinking-toggle')) {
      $('btn-thinking-toggle').addEventListener('click', () => {
        state.thinkingExpanded = !state.thinkingExpanded;
        if ($('thinking-pill-bar')) {
          $('thinking-pill-bar').classList.toggle('expanded', state.thinkingExpanded);
        }
      });
    }
    if ($('btn-report-ai-review')) {
      $('btn-report-ai-review').addEventListener('click', () => {
        const rep = state.report;
        if (!rep) return;
        const weakNames = (rep.knowledgePoints || []).filter(k => k.status !== 'mastered').map(k => k.name).join('、');
        openAiTutorModal({
          title: 'AI 老师 1对1 学情复盘',
          subtitle: `${rep.subjectName || '数学'} · 综合掌握度 ${Math.round(Number(rep.score) || 0)} 分`,
          context: `学生：${rep.studentName || '威小小'}\n综合掌握度：${rep.score} 分\n薄弱知识点：${weakNames || '暂无明显薄弱点'}\n提分建议：${rep.upliftSummary || ''}`,
          quickPrompts: [
            '帮我用1分钟梳理这次最关键的失分原因',
            '我应该先攻克哪个知识点提分最快？',
            '帮我总结一套防粗心检查口诀'
          ]
        });
      });
    }
    $('btn-add-homework').addEventListener('click', () => {
      if (!state.report) return;
      state.report.addedToHomework = !state.report.addedToHomework;
      global.DiagnosisEngine.saveHistoryRecord(state.report);
      renderReportView();
      showToast(state.report.addedToHomework ? '已将待攻克薄弱点加入作业列表！' : '已从作业列表移除', 1800);
    });

    // Practice view
    $('btn-practice-back').addEventListener('click', () => {
      stopVoice();
      closeDraftOverlay();
      renderReportView();
      showView('report');
    });
    $('btn-practice-action').addEventListener('click', handlePracticePrimaryAction);
    $('btn-practice-speak').addEventListener('click', () => {
      const cur = state.practiceQuestions[state.practiceIdx];
      if (cur) {
        const optsText = (cur.options || []).map(o => `${o.key}，${o.text}`).join('；');
        speakText(`${cur.stem}。选项如下：${optsText}`);
      }
    });
    $('btn-toggle-draft').addEventListener('click', () => {
      if (state.draftOpen) closeDraftOverlay();
      else openDraftOverlay();
    });
    $('btn-draft-clear').addEventListener('click', () => {
      clearDraftCanvas();
      showToast('已清空草稿纸', 1200);
    });
    $('btn-draft-close').addEventListener('click', closeDraftOverlay);
    $('btn-practice-ai-regen').addEventListener('click', () => openPracticeForKp(null, true));
    $('fab-practice-ai').addEventListener('click', () => {
      const cur = state.practiceQuestions[state.practiceIdx];
      openAiTutorModal({
        title: 'AI 解题提示助手',
        subtitle: `当前题目：第 ${state.practiceIdx + 1} 题 · ${state.practiceKpName}`,
        context: cur ? `正在作答：${cur.stem}（先给思路启发，不要直接泄露选项答案）` : '',
        quickPrompts: ['给我一点解题思路提示', '这题考查的核心规律是什么？', '怎么避免掉进干扰项陷阱？']
      });
    });

    // Homework Detail view
    $('btn-detail-back').addEventListener('click', () => {
      stopVoice();
      renderReportView();
      showView('report');
    });
    $('btn-detail-wrongbook').addEventListener('click', () => {
      const pg = state.report && state.report.homeworkPages[state.detailPageIdx];
      const q = pg && pg.questions[state.detailQIdx];
      if (!q) return;
      q.inWrongBook = !q.inWrongBook;
      global.DiagnosisEngine.saveHistoryRecord(state.report);
      renderHomeworkDetailView();
      showToast(q.inWrongBook ? '已加入错题本' : '已从错题本移除', 1500);
    });
    $('btn-detail-ask').addEventListener('click', () => {
      const pg = state.report && state.report.homeworkPages[state.detailPageIdx];
      const q = pg && pg.questions[state.detailQIdx];
      openAiTutorModal({
        title: '向 AI 老师提问',
        subtitle: q ? `第 ${state.detailPageIdx + 1} 页 · 第 ${q.index} 题` : '作业答疑',
        context: q ? `题目：${q.stem}\n学生作答：${q.studentAnswer}\n参考答案：${q.correctAnswer}` : '',
        quickPrompts: ['我这一步为什么做错了？', '还有没有更简单的计算方法？', '帮我出一道类似题练一练']
      });
    });
    $('btn-detail-tutor').addEventListener('click', () => {
      const pg = state.report && state.report.homeworkPages[state.detailPageIdx];
      const q = pg && pg.questions[state.detailQIdx];
      if (!q) return;
      const m = (q.methods && q.methods[state.detailMethodIdx]) || { title: '题目精讲', concept: '', steps: [] };
      const pill = $('detail-speaking-pill');
      if (pill) pill.classList.add('visible');
      const speech = `${m.title}。${m.concept}。${(m.steps || []).join(' ')}`;
      speakText(speech, {
        onEnd: () => { if (pill) pill.classList.remove('visible'); }
      });
      openAiTutorModal({
        title: 'AI 1对1 深度讲解',
        subtitle: `第 ${state.detailPageIdx + 1} 页 · 第 ${q.index} 题 · 正在语音精讲`,
        context: `题目：${q.stem}\n学生作答：${q.studentAnswer}\n正确答案：${q.correctAnswer}`,
        autoAsk: `请以 1 对 1 老师口吻，先指出我作答「${q.studentAnswer}」的具体错因，再一步步讲清正确答案「${q.correctAnswer}」的思路！`
      });
    });
    $('fab-detail-ai').addEventListener('click', () => $('btn-detail-ask').click());

    // History view
    $('btn-history-back').addEventListener('click', () => showView('camera'));
    document.querySelectorAll('.hist-filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        state.historyFilter = btn.dataset.hfilter || 'all';
        openHistoryView();
      });
    });
    $('fab-history-ai').addEventListener('click', () => {
      openAiTutorModal({
        title: 'AI 学情趋势顾问',
        subtitle: '基于历史诊断记录提供长期复习规划',
        context: '学生正在查看历史诊断记录，希望了解近期整体薄弱点变化趋势与复习建议。',
        quickPrompts: ['总结我近期的高频薄弱知识点', '优先补哪一份未完成的诊断？', '怎么把易错题彻底清零？']
      });
    });

    // AI Modal controls
    $('btn-diag-ai-close').addEventListener('click', closeAiTutorModal);
    $('diag-ai-modal').addEventListener('click', (e) => {
      if (e.target === $('diag-ai-modal')) closeAiTutorModal();
    });
    $('btn-diag-ai-send').addEventListener('click', () => sendAiTutorMessage($('diag-ai-input').value));
    $('diag-ai-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendAiTutorMessage($('diag-ai-input').value);
      }
    });
    $('btn-diag-ai-mic').addEventListener('click', toggleAiMicRecord);

    initDraftCanvasEvents();
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateScale();
    bindEvents();
    const params = new URLSearchParams(global.location.search);
    const prof = global.DiagnosisEngine.getActiveStudentProfile();
    const sysShort = /DSE/i.test(prof.examSystem || '') ? '香港DSE' : (prof.examSystem || '通用体系');
    const camBadge = $('cam-profile-badge');
    if (camBadge) camBadge.textContent = `AI 全科学情诊断 · ${sysShort} ${params.get('grade') || prof.grade || '中六'}`;
    const demoKey = params.get('demo');
    loadCameraDemo(demoKey || 'sample_weak');
    if (params.get('view') === 'history') {
      openHistoryView();
    } else {
      showView('camera');
    }
  });
})(window);
