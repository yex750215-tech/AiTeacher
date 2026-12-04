/**
 * 威学100 查词模块 — 上传自定义记忆法弹窗与图片大图预览 (前端/查词/弹窗/记忆法上传弹窗.js)
 * 支持独立上传：单独文字 / 单独图片 / 单独音频 / 单独视频
 */
(function (global) {
  'use strict';

  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <div id="mnemonic-upload-modal" class="mnemonic-modal-mask" aria-hidden="true">
      <div class="mnemonic-modal-card" role="dialog" aria-modal="true" aria-labelledby="mnemonic-modal-title">
        <div class="mnemonic-modal-head">
          <div class="mnemonic-modal-title-group">
            <h3 class="mnemonic-modal-title" id="mnemonic-modal-title">上传记忆法</h3>
            <span class="mnemonic-modal-word" id="mnemonic-modal-word-badge">word</span>
          </div>
          <button type="button" class="history-close-btn" id="btn-mnemonic-close" title="关闭">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div class="mnemonic-modal-body">
          <div class="mnemonic-type-tabs" id="mnemonic-type-tabs" role="tablist">
            <button type="button" class="mnemonic-type-tab active" data-m-type="text">单独文字</button>
            <button type="button" class="mnemonic-type-tab" data-m-type="image">单独图片</button>
            <button type="button" class="mnemonic-type-tab" data-m-type="audio">单独音频</button>
            <button type="button" class="mnemonic-type-tab" data-m-type="video">单独视频</button>
          </div>

          <div class="mnemonic-field">
            <label class="mnemonic-field-label" for="mnemonic-title-input">显示名称（选填）</label>
            <input type="text" id="mnemonic-title-input" class="mnemonic-title-input" maxlength="24" placeholder="例如：谐音口诀 / 手绘联想图 / 音频讲解 / 记忆视频" />
          </div>

          <div class="mnemonic-panel active" data-m-panel="text">
            <textarea id="mnemonic-text-input" class="mnemonic-textarea" placeholder="请输入文字记忆法内容，如词根词缀拆解、谐音梗或趣味联想法..."></textarea>
          </div>

          <div class="mnemonic-panel" data-m-panel="image">
            <input type="file" id="mnemonic-file-image" accept="image/*" hidden />
            <button type="button" class="mnemonic-dropzone" id="btn-mnemonic-pick-image">
              <span class="mnemonic-drop-title" id="mnemonic-image-label">点击选择本地图片（PNG / JPG / WEBP 等）</span>
              <span class="mnemonic-drop-sub">仅上传图片即可，无需填写文字</span>
            </button>
            <div class="mnemonic-upload-preview" id="mnemonic-preview-image-wrap" style="display:none;">
              <img id="mnemonic-preview-image" alt="记忆图片预览" />
            </div>
          </div>

          <div class="mnemonic-panel" data-m-panel="audio">
            <input type="file" id="mnemonic-file-audio" accept="audio/*" hidden />
            <button type="button" class="mnemonic-dropzone" id="btn-mnemonic-pick-audio">
              <span class="mnemonic-drop-title" id="mnemonic-audio-label">点击选择本地音频（MP3 / WAV / M4A / OGG 等）</span>
              <span class="mnemonic-drop-sub">仅上传音频即可，保存后可直接在单词页播放</span>
            </button>
            <div class="mnemonic-upload-preview" id="mnemonic-preview-audio-wrap" style="display:none;">
              <audio id="mnemonic-preview-audio" controls></audio>
            </div>
          </div>

          <div class="mnemonic-panel" data-m-panel="video">
            <input type="file" id="mnemonic-file-video" accept="video/*" hidden />
            <button type="button" class="mnemonic-dropzone" id="btn-mnemonic-pick-video">
              <span class="mnemonic-drop-title" id="mnemonic-video-label">点击选择本地视频（MP4 / WEBM / MOV 等）</span>
              <span class="mnemonic-drop-sub">仅上传视频即可，保存后可直接在单词页观看</span>
            </button>
            <div class="mnemonic-upload-preview" id="mnemonic-preview-video-wrap" style="display:none;">
              <video id="mnemonic-preview-video" controls playsinline></video>
            </div>
          </div>
        </div>

        <div class="mnemonic-modal-footer">
          <button type="button" class="mnemonic-btn-cancel" id="btn-mnemonic-cancel">取消</button>
          <button type="button" class="mnemonic-btn-save" id="btn-mnemonic-save">保存并显示</button>
        </div>
      </div>
    </div>

    <div id="mnemonic-image-lightbox" class="mnemonic-lightbox-mask" aria-hidden="true">
      <button type="button" class="mnemonic-lightbox-close" id="btn-mnemonic-lightbox-close" title="关闭预览">✕</button>
      <img id="mnemonic-lightbox-img" alt="记忆图片大图预览" />
    </div>
    `);
  }

  let currentWord = '';
  let currentType = 'text';
  let onSavedCallback = null;
  const selectedFiles = { image: null, audio: null, video: null };
  const previewUrls = { image: '', audio: '', video: '' };

  function $(id) {
    return document.getElementById(id);
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1700);
  }

  function revokePreview(kind) {
    if (previewUrls[kind]) {
      try { URL.revokeObjectURL(previewUrls[kind]); } catch (e) {}
      previewUrls[kind] = '';
    }
  }

  function switchType(type) {
    currentType = ['text', 'image', 'audio', 'video'].includes(type) ? type : 'text';
    document.querySelectorAll('#mnemonic-type-tabs .mnemonic-type-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mType === currentType);
    });
    document.querySelectorAll('#mnemonic-upload-modal .mnemonic-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.dataset.mPanel === currentType);
    });
  }

  function resetForm() {
    switchType('text');
    const titleInp = $('mnemonic-title-input');
    const textInp = $('mnemonic-text-input');
    if (titleInp) titleInp.value = '';
    if (textInp) textInp.value = '';

    ['image', 'audio', 'video'].forEach((k) => {
      selectedFiles[k] = null;
      revokePreview(k);
      const inp = $(`mnemonic-file-${k}`);
      if (inp) inp.value = '';
      const wrap = $(`mnemonic-preview-${k}-wrap`);
      if (wrap) wrap.style.display = 'none';
      const el = $(`mnemonic-preview-${k}`);
      if (el) el.removeAttribute('src');
    });

    if ($('mnemonic-image-label')) $('mnemonic-image-label').textContent = '点击选择本地图片（PNG / JPG / WEBP 等）';
    if ($('mnemonic-audio-label')) $('mnemonic-audio-label').textContent = '点击选择本地音频（MP3 / WAV / M4A / OGG 等）';
    if ($('mnemonic-video-label')) $('mnemonic-video-label').textContent = '点击选择本地视频（MP4 / WEBM / MOV 等）';
  }

  function bindFilePicker(kind) {
    const pickBtn = $(`btn-mnemonic-pick-${kind}`);
    const fileInp = $(`mnemonic-file-${kind}`);
    if (!pickBtn || !fileInp) return;

    pickBtn.addEventListener('click', () => {
      fileInp.value = '';
      fileInp.click();
    });

    fileInp.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      selectedFiles[kind] = file;
      revokePreview(kind);
      const url = URL.createObjectURL(file);
      previewUrls[kind] = url;

      const lbl = $(`mnemonic-${kind}-label`);
      if (lbl) lbl.textContent = `已选：${file.name}`;
      const wrap = $(`mnemonic-preview-${kind}-wrap`);
      const el = $(`mnemonic-preview-${kind}`);
      if (el) el.src = url;
      if (wrap) wrap.style.display = 'flex';
    });
  }

  function open(word, opts = {}) {
    currentWord = String(word || '').trim();
    if (!currentWord) return;
    if (typeof opts.onSaved === 'function') onSavedCallback = opts.onSaved;

    resetForm();
    if (opts.defaultType) switchType(opts.defaultType);

    const badge = $('mnemonic-modal-word-badge');
    if (badge) badge.textContent = currentWord;

    const mask = $('mnemonic-upload-modal');
    if (mask) {
      mask.classList.add('open');
      mask.setAttribute('aria-hidden', 'false');
    }
  }

  function close() {
    const mask = $('mnemonic-upload-modal');
    if (mask) {
      mask.classList.remove('open');
      mask.setAttribute('aria-hidden', 'true');
    }
    ['audio', 'video'].forEach((k) => {
      const media = $(`mnemonic-preview-${k}`);
      if (media && typeof media.pause === 'function') media.pause();
    });
  }

  function openLightbox(src) {
    if (!src) return;
    const box = $('mnemonic-image-lightbox');
    const img = $('mnemonic-lightbox-img');
    if (img) img.src = src;
    if (box) {
      box.classList.add('open');
      box.setAttribute('aria-hidden', 'false');
    }
  }

  function closeLightbox() {
    const box = $('mnemonic-image-lightbox');
    if (box) {
      box.classList.remove('open');
      box.setAttribute('aria-hidden', 'true');
    }
  }

  async function handleSave() {
    if (!currentWord || !global.DictMnemonicStore) return;
    const title = ($('mnemonic-title-input') && $('mnemonic-title-input').value.trim()) || '';

    if (currentType === 'text') {
      const text = ($('mnemonic-text-input') && $('mnemonic-text-input').value.trim()) || '';
      if (!text) {
        toast('请输入文字记忆法内容', 1600);
        return;
      }
      await global.DictMnemonicStore.addCustomMnemonic(currentWord, { type: 'text', title, text });
    } else {
      const file = selectedFiles[currentType];
      if (!file) {
        toast('请先选择要上传的文件', 1600);
        return;
      }
      await global.DictMnemonicStore.addCustomMnemonic(currentWord, { type: currentType, title, file });
    }

    const savedWord = currentWord;
    close();
    toast('记忆法已保存并设为当前显示', 1700);
    if (typeof onSavedCallback === 'function') onSavedCallback(savedWord);
  }

  function init(opts = {}) {
    if (typeof opts.onSaved === 'function') onSavedCallback = opts.onSaved;

    document.querySelectorAll('#mnemonic-type-tabs .mnemonic-type-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchType(btn.dataset.mType));
    });

    bindFilePicker('image');
    bindFilePicker('audio');
    bindFilePicker('video');

    if ($('btn-mnemonic-close')) $('btn-mnemonic-close').addEventListener('click', close);
    if ($('btn-mnemonic-cancel')) $('btn-mnemonic-cancel').addEventListener('click', close);
    if ($('btn-mnemonic-save')) $('btn-mnemonic-save').addEventListener('click', handleSave);

    const mask = $('mnemonic-upload-modal');
    if (mask) {
      mask.addEventListener('click', (e) => {
        if (e.target === mask) close();
      });
    }

    if ($('btn-mnemonic-lightbox-close')) $('btn-mnemonic-lightbox-close').addEventListener('click', closeLightbox);
    const lb = $('mnemonic-image-lightbox');
    if (lb) {
      lb.addEventListener('click', (e) => {
        if (e.target === lb) closeLightbox();
      });
    }
  }

  global.DictMnemonicModal = { init, open, close, openLightbox, closeLightbox };
})(window);
