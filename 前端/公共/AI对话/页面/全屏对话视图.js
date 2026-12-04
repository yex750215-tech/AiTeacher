/**
 * 威学100 全屏 AI 对话主视图 (前端/公共/AI对话/页面/全屏对话视图.js)
 */
(function (global) {
  'use strict';
  const ctx = (global.__AiDialogCtx = global.__AiDialogCtx || {});

  function renderUserRowHTML(msg) {
    if (!msg || !msg.userVoice) return '';
    const isText = msg.inputType === 'text';
    if (isText) {
      return `
        <div class="ai-fs-user-row is-text">
          <div class="ai-fs-text-bubble" data-turn-id="${msg.id}">
            <span class="ai-fs-user-text-body">${ctx.escapeHtml(msg.userVoice)}</span>
          </div>
        </div>
      `;
    }
    return `
      <div class="ai-fs-user-row is-voice">
        <div class="ai-fs-voice-bubble" data-turn-id="${msg.id}" data-voice-text="${ctx.escapeHtml(msg.userVoice)}" title="点击重播语音">
          <span class="ai-fs-voice-transcript">${ctx.escapeHtml(msg.userVoice)}</span>
        </div>
      </div>
    `;
  }

  function renderChatStreamHTML(animateLatest) {
    return ctx.state.messages.map((msg, idx) => {
      const isLatest = idx === ctx.state.messages.length - 1;
      const enterCls = animateLatest && isLatest ? 'animate-enter' : '';
      const actionsHTML = msg.showActions ? `
        <div class="ai-fs-actions">
          <button class="ai-fs-action-btn ${msg.liked ? 'active' : ''}" data-action="like" data-id="${msg.id}" title="有帮助">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
              <path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/>
            </svg>
          </button>
          <span class="ai-fs-divider"></span>
          <button class="ai-fs-action-btn ${msg.disliked ? 'active' : ''}" data-action="dislike" data-id="${msg.id}" title="没帮助">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
              <path d="M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z"/>
            </svg>
          </button>
          ${msg.showSpeaker ? `
            <span class="ai-fs-divider"></span>
            <button class="ai-fs-action-btn speaker-btn ${ctx.state.speakingMsgId === msg.id ? 'speaking' : ''}" data-action="speak" data-id="${msg.id}" title="${ctx.state.speakingMsgId === msg.id ? '点击关闭语音' : '语音朗读'}">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
              </svg>
            </button>
          ` : ''}
        </div>
      ` : '';

      return `
        <div class="ai-fs-turn ${enterCls}" data-turn-id="${msg.id}">
          ${renderUserRowHTML(msg)}
          <div class="ai-fs-ai-row">
            <div class="ai-fs-ai-bubble ${msg.isThinking && !msg.aiText ? 'thinking' : ''} ${msg.isBlocked ? 'is-guard-notice' : ''}" data-turn-bubble="${msg.id}">${ctx.escapeHtml(msg.aiText || msg.thinkingText || 'AI助教 正在深度思考中...')}</div>
            ${actionsHTML}
          </div>
        </div>
      `;
    }).join('');
  }


  function mountFullscreenPageDOM(viewport) {
    if (!viewport || document.getElementById('ai-fullscreen-page')) return;
    const fsPage = document.createElement('div');
    fsPage.id = 'ai-fullscreen-page';
    fsPage.innerHTML = `
        <div class="ai-fs-statusbar">
          <span>15:48</span>
          <div style="display:flex;align-items:center;gap:10px;">
            <span>39%</span>
            <svg width="26" height="14" viewBox="0 0 26 14" fill="none">
              <rect x="0.75" y="0.75" width="21.5" height="12.5" rx="3.25" stroke="#2c2d2f" stroke-opacity="0.75" stroke-width="1.5"/>
              <rect x="2.5" y="2.5" width="10" height="9" rx="1.5" fill="#2c2d2f" fill-opacity="0.75"/>
              <path d="M24 4.5V9.5C24.8 9.1 25.5 8.1 25.5 7C25.5 5.9 24.8 4.9 24 4.5Z" fill="#2c2d2f" fill-opacity="0.75"/>
            </svg>
          </div>
        </div>

        <button type="button" class="ai-fs-back-btn" id="ai-fs-back-btn" title="返回上一页">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>

        <div class="ai-fs-topbar-actions">
          <button type="button" class="ai-fs-top-pill" id="ai-fs-history-btn" title="查看与切换对话记录">
            <span>对话记录</span>
            <span class="ai-fs-hist-count" id="ai-fs-hist-count">0</span>
          </button>
          <button
            type="button"
            class="ai-fs-top-pill ai-fs-autospeak-pill ${ctx.state.autoSpeak ? 'active' : ''}"
            id="ai-fs-auto-speak-btn"
            role="switch"
            aria-checked="${ctx.state.autoSpeak ? 'true' : 'false'}"
            title="${ctx.state.autoSpeak ? '点击关闭回复自动播报' : '点击开启回复自动播报'}"
          >
            <svg class="ai-fs-autospeak-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
              <path class="ai-fs-as-wave" d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
              <path class="ai-fs-as-wave" d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
              <line class="ai-fs-as-mute" x1="16" y1="9" x2="22" y2="15"></line>
              <line class="ai-fs-as-mute" x1="22" y1="9" x2="16" y2="15"></line>
            </svg>
            <span>自动播报</span>
          </button>
          <button type="button" class="ai-fs-top-pill ai-fs-new-chat-pill" id="ai-fs-new-chat-btn" title="开启全新对话">
            <span>新建对话</span>
          </button>
        </div>

      <div class="ai-fs-orb-stage" id="ai-fs-orb-stage" title="点击 AI助教 继续语音对话">
          <div class="ai-fs-float-bubbles" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span><span></span>
          </div>
          <div class="ai-fs-orb-speech-bubble" id="ai-fs-orb-speech-bubble">
            <span class="ai-fs-bubble-waves">
              <span></span><span></span><span></span><span></span>
            </span>
            <span id="ai-fs-orb-bubble-text">AI助教 正在语音播报...</span>
          </div>
          <div class="ai-fs-orb-inner">
            ${ctx.renderFig1OrbMarkup('fsOrb', { listening: false, lookRight: true })}
          </div>
          <div class="ai-fs-orb-hint" id="ai-fs-orb-hint">点击 AI助教 可继续语音对话</div>
        </div>

        <div class="ai-fs-chat-stream" id="ai-fs-chat-stream">
          ${renderChatStreamHTML(false)}
        </div>

        <div class="ai-fs-input-bar" id="ai-fs-input-bar">
          <input type="text" id="ai-fs-text-input" placeholder="${ctx.DEFAULT_INPUT_PLACEHOLDER || '向 AI助教 提问学习问题，或语音输入'}" />
          <button type="button" class="ai-fs-mic-btn" id="ai-fs-mic-btn" title="点击开始语音输入" aria-label="语音输入">
            <svg class="ai-fs-mic-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="9" y="2" width="6" height="12" rx="3"></rect>
              <path d="M5 10v1a7 7 0 0 0 14 0v-1"></path>
              <line x1="12" y1="18" x2="12" y2="22"></line>
              <line x1="8.5" y1="22" x2="15.5" y2="22"></line>
            </svg>
            <span class="ai-fs-mic-waves" aria-hidden="true">
              <span></span><span></span><span></span>
            </span>
          </button>
          <button type="button" class="ai-fs-send-btn" id="ai-fs-send-btn">发送</button>
        </div>

        <div class="ai-fs-toast" id="ai-fs-toast" aria-live="polite"></div>
        <div class="ai-fs-Footnote">内容由AI大模型生成，仅供参考。</div>
      `;
    if (typeof ctx.mountHistoryDrawerDOM === 'function') {
      ctx.mountHistoryDrawerDOM(fsPage);
    }
    viewport.appendChild(fsPage);
  }

  function mountDOM() {
    const viewport = document.getElementById('viewport-container');
    if (!viewport) return;
    if (typeof ctx.mountWakeLayerDOM === 'function') ctx.mountWakeLayerDOM(viewport);
    mountFullscreenPageDOM(viewport);
    ctx.bindEvents();
    ctx.updateHistoryBadge();
  }

  ctx.renderChatStreamHTML = renderChatStreamHTML;
  ctx.mountFullscreenPageDOM = mountFullscreenPageDOM;
  ctx.mountDOM = mountDOM;
})(window);
