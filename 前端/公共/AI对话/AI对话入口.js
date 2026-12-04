/**
 * 平板端 AI助教 语音助手与全屏对话统一入口 (前端/公共/AI对话/AI对话入口.js)
 * 自动按顺序加载样式、公共语音/AI 客户端与拆分后的视图/弹窗/引擎模块
 */
(function (global) {
  'use strict';
  if (global.__AI_ASSISTANT_INITIALIZED__) return;
  global.__AI_ASSISTANT_INITIALIZED__ = true;

  const cur = document.currentScript && document.currentScript.src;
  const DIALOG_BASE = cur ? new URL('./', cur).href : '../公共/AI对话/';
  const PUBLIC_BASE = cur ? new URL('../', cur).href : '../公共/';
  const ROOT_BASE = cur ? new URL('../../', cur).href : '../';

  const ctx = (global.__AiDialogCtx = global.__AiDialogCtx || {});
  ctx.DIALOG_BASE = DIALOG_BASE;
  ctx.PUBLIC_BASE = PUBLIC_BASE;
  ctx.ROOT_BASE = ROOT_BASE;

  function loadCss(href) {
    if (!document.head) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  function loadScriptSeq(urls) {
    return urls.reduce((promise, src) => {
      return promise.then(() => new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = src;
        s.async = false;
        s.onload = () => resolve();
        s.onerror = () => resolve();
        (document.head || document.body).appendChild(s);
      }));
    }, Promise.resolve());
  }

  loadCss(DIALOG_BASE + '样式/灵动球与唤醒条.css?v=20261201');
  loadCss(DIALOG_BASE + '样式/全屏对话.css?v=20261201');
  loadCss(DIALOG_BASE + '样式/历史抽屉与动效.css?v=20261201');

  const scripts = [];
  if (!global.StudyProfile || typeof global.StudyProfile.getStageCapLevel !== 'function') {
    scripts.push(PUBLIC_BASE + '脚本/学习档案核心.js?v=20261201b');
  }
  if (!global.TEACHER_VOICE_MANIFEST) scripts.push(PUBLIC_BASE + '语音包/语音包索引.js?v=20261201');
  if (!global.TeacherVoice) scripts.push(PUBLIC_BASE + '脚本/老师语音.js?v=20261201');
  if (!global.AiBridge || !global.AiBridge.ask) scripts.push(PUBLIC_BASE + '脚本/AI接口核心.js?v=20261201');
  if (!global.AiBridge || !global.AiBridge.encodeWav16k) scripts.push(PUBLIC_BASE + '脚本/AI语音编解码.js?v=20261201');
  if (!global.AiBridge || !global.AiBridge.createRecorder) scripts.push(PUBLIC_BASE + '脚本/AI录音采集器.js?v=20261201');
  if (!global.AiBridge || !global.AiBridge.recognizeHomework) scripts.push(PUBLIC_BASE + '脚本/AI作业与写作接口.js?v=20261201');
  if (!global.AiBridge || !global.AiBridge.callDseSpeaking) scripts.push(PUBLIC_BASE + '脚本/AI口语与学情接口.js?v=20261201');

  scripts.push(
    DIALOG_BASE + '脚本/状态与配置.js?v=20261201b',
    DIALOG_BASE + '弹窗/历史记录抽屉.js?v=20261201',
    DIALOG_BASE + '页面/灵动球与唤醒条视图.js?v=20261201',
    DIALOG_BASE + '页面/全屏对话视图.js?v=20261201',
    DIALOG_BASE + '脚本/事件与状态绑定.js?v=20261201',
    DIALOG_BASE + '脚本/唤醒词检测引擎.js?v=20261201',
    DIALOG_BASE + '脚本/唤醒条录音控制.js?v=20261201',
    DIALOG_BASE + '脚本/全屏对话控制.js?v=20261201b'
  );

  loadScriptSeq(scripts);
})(window);
