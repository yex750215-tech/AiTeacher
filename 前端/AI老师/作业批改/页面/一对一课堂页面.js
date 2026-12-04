/**
 * 作业批改 - 1V1 老师深度讲解课堂页 (页面/一对一课堂页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    const isDirect1v1 = new URLSearchParams(window.location.search).get('view') === '1v1';
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 5：1V1 老师深度讲解课堂 ==================== -->
      <section id="view-1v1-class" class="hw-view${isDirect1v1 ? ' active' : ''}">
        <div class="v1-class-header">
          <button type="button" class="v1-exit-btn" id="btn-v1-exit">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            <span>退出讲解</span>
          </button>

          <div class="v1-header-right">
            <button type="button" class="v1-new-qa-btn" id="btn-v1-new-qa" style="display:none;" title="清空黑板，提一个新问题">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              <span>问新题</span>
            </button>

            <button type="button" class="v1-history-btn" id="btn-v1-open-history" style="display:${isDirect1v1 ? 'inline-flex' : 'none'};" title="查看批改记录">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="8" y1="13" x2="16" y2="13"></line>
                <line x1="8" y1="17" x2="13" y2="17"></line>
              </svg>
              <span>批改记录</span>
            </button>

            <!-- 深度讲解 / 极速讲解 双模式切换 -->
            <div class="v1-mode-switch" id="v1-mode-switch" role="tablist" aria-label="讲解模式切换">
              <button type="button" class="v1-mode-btn active" id="btn-v1-mode-deep" data-v1-mode="deep" role="tab" aria-selected="true">
                <span>深度讲解</span>
              </button>
              <button type="button" class="v1-mode-btn" id="btn-v1-mode-fast" data-v1-mode="fast" role="tab" aria-selected="false">
                <span>极速讲解</span>
              </button>
            </div>
          </div>
        </div>

        <div class="v1-class-grid">
          <!-- 左侧木框黑板 -->
          <div class="main-chalkboard-frame">
            <div class="main-chalkboard-surface" id="main-chalkboard-surface">
              <!-- 在线答疑直达无题空态 -->
              <div class="chalk-empty-stage" id="chalk-empty-stage" style="display:${isDirect1v1 ? 'flex' : 'none'};">
                <div class="chalk-empty-hero">
                  <div class="chalk-empty-title">把不会的题目交给我，老师手写板书帮你讲透</div>
                  <div class="chalk-empty-actions">
                    <button type="button" class="chalk-empty-btn primary" id="btn-v1-upload-question">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                        <circle cx="12" cy="13" r="4"></circle>
                      </svg>
                      <span>讲题目</span>
                    </button>
                    <button type="button" class="chalk-empty-btn" id="btn-v1-focus-input">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="3"></rect>
                        <line x1="6" y1="9" x2="6.01" y2="9"></line>
                        <line x1="10" y1="9" x2="10.01" y2="9"></line>
                        <line x1="14" y1="9" x2="14.01" y2="9"></line>
                        <line x1="18" y1="9" x2="18.01" y2="9"></line>
                        <line x1="7" y1="15" x2="17" y2="15"></line>
                      </svg>
                      <span>输入题目</span>
                    </button>
                  </div>
                </div>

                <!-- 图1风格：基于学情、体系、年级与近期答题的多科目推荐卡片 -->
                <div class="chalk-rec-section" id="chalk-rec-section">
                  <div class="chalk-rec-header">
                    <div class="chalk-rec-meta">
                      <span class="chalk-rec-title">为你推荐</span>
                    </div>
                    <button type="button" class="chalk-rec-refresh-btn" id="btn-v1-refresh-recs" title="换一批推荐题目">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="23 4 23 10 17 10"></polyline>
                        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                      </svg>
                      <span>换一批</span>
                    </button>
                  </div>
                  <div class="chalk-rec-track" id="chalk-rec-track"></div>
                </div>

                <input type="file" id="v1-qa-file-input" accept="image/*" style="display:none;" />
              </div>

              <!-- 拍照识别出多道错题时的逐题切换栏 -->
              <div class="chalk-multi-q-bar" id="chalk-multi-q-bar" style="display:none;">
                <div class="chalk-multi-q-meta" id="chalk-multi-q-meta">共拍到 2 道错题</div>
                <div class="chalk-multi-q-pills" id="chalk-multi-q-pills"></div>
                <button type="button" class="chalk-multi-next-btn" id="btn-v1-next-wrong" style="display:none;">
                  <span>下一道错题</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </button>
              </div>

              <div class="chalk-badge-row chalk-question-badge-row" id="chalk-question-row" style="display:${isDirect1v1 ? 'none' : 'flex'};">
                <span class="chalk-blue-badge">题目</span>
                <div class="chalk-question-col">
                  <img id="chalk-question-crop" class="chalk-question-crop" alt="题目原图截取" />
                  <div class="chalk-question-text" id="chalk-question-text" style="display:none;"></div>
                  <div class="chalk-qtype-line" id="chalk-question-type-row" style="display:none;">
                    <span class="chalk-qtype-pill">题型</span>
                    <span class="chalk-qtype-text" id="chalk-question-type-text"></span>
                  </div>
                </div>
              </div>

              <div class="chalk-badge-row" id="chalk-explain-row" style="display:${isDirect1v1 ? 'none' : 'flex'};">
                <span class="chalk-blue-badge">讲解</span>
                <div class="chalk-steps-list" id="chalk-steps-list"></div>
              </div>
            </div>

            <div class="chalk-ledge">
              <div class="chalk-stick" style="background:#f8fafc;"></div>
              <div class="chalk-stick" style="background:#fde047;"></div>
              <div class="chalk-stick" style="background:#7dd3fc;"></div>
              <div class="chalk-stick" style="background:#fda4af;"></div>
              <div class="chalk-stick" style="background:#86efac;"></div>
            </div>
          </div>

          <!-- 右侧互动讲台卡 -->
          <div class="v1-tutor-card">
            <div class="v1-tutor-topbar">
              <div class="v1-state-pill explaining" id="v1-state-pill">${isDirect1v1 ? '在线答疑 · 等待提问' : '深度讲解中'}</div>
              <button type="button" class="v1-mute-btn" id="btn-v1-mute" title="开关语音播报">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                </svg>
              </button>
            </div>

            <div class="v1-teacher-stage">
              <div class="v1-speech-bubble" id="v1-speech-bubble" style="display:${isDirect1v1 ? 'none' : 'flex'};" title="点击重听当前讲解">
                <div class="v1-speech-waves" aria-hidden="true">
                  <span></span><span></span><span></span><span></span><span></span>
                </div>
                <span class="v1-speech-label">正在讲解</span>
              </div>
              <div class="v1-think-cloud" id="v1-think-cloud">
                <span>思考中...</span>
              </div>
              <img class="v1-teacher-img" src="../../公共/资源/AI超级老师立绘.png" alt="AI老师" />
              <div class="v1-classroom-desk"></div>
            </div>

            <!-- 字幕与底部交互控制区（按住说话 / 键盘输入 / 暂停播放） -->
            <div class="v1-tutor-dock" id="v1-tutor-dock">
              <div class="v1-subtitle-wrap">
                <div class="v1-subtitle-box" id="v1-subtitle-box" role="button" tabindex="0" title="点击查看完整字幕">${isDirect1v1 ? '同学你好！有什么不会的题目或知识点，直接按住下方说话、打字输入或上传题图问我吧~' : '正在准备分步板书讲解...'}</div>
                <span class="v1-subtitle-expand-hint" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <polyline points="9 21 3 21 3 15"></polyline>
                    <line x1="21" y1="3" x2="14" y2="10"></line>
                    <line x1="3" y1="21" x2="10" y2="14"></line>
                  </svg>
                </span>
              </div>

              <!-- 阶段暂停 · 点击继续操作条（静待学生掌控节奏，不遮挡底部语音/键盘） -->
              <div class="v1-checkpoint-bar" id="v1-checkpoint-bar" style="display:none;" aria-live="polite">
                <button type="button" class="v1-checkpoint-primary" id="btn-v1-continue-seg">
                  <span id="v1-continue-seg-label">继续</span>
                </button>
              </div>

              <!-- 选择题收起后的轻量恢复入口 -->
              <div class="v1-quiz-reopen-bar" id="v1-quiz-reopen-bar" style="display:none;">
                <button type="button" class="v1-quiz-reopen-btn" id="btn-v1-quiz-reopen">
                  <span>展开老师提问</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="18 15 12 9 6 15"></polyline>
                  </svg>
                </button>
              </div>

              <!-- 极速讲解完成后的按需快捷追问胶囊（不主动弹窗，按年级适配） -->
              <div class="v1-fast-quick-bar" id="v1-fast-quick-bar" style="display:none;"></div>

              <div class="v1-bottom-dock" id="v1-bottom-dock">
                <div class="v1-bottom-row">
                  <!-- 语音模式：按住说话 + 键盘切换按钮 -->
                  <div class="v1-hold-pill" id="v1-voice-pill">
                    <button type="button" class="v1-hold-talk-btn" id="btn-v1-hold-talk" title="按住说话，松开发送">
                      <span class="v1-hold-wave" aria-hidden="true">
                        <span></span><span></span><span></span><span></span>
                      </span>
                      <span class="v1-hold-label" id="v1-listen-status-text">按住说话</span>
                    </button>
                    <button type="button" class="v1-kb-toggle-btn" id="btn-v1-keyboard" title="切换键盘输入">
                      <svg width="30" height="24" viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="2" y="2.5" width="28" height="19" rx="5.5"></rect>
                        <circle cx="9.5" cy="9.5" r="1.2" fill="currentColor" stroke="none"></circle>
                        <circle cx="16" cy="9.5" r="1.2" fill="currentColor" stroke="none"></circle>
                        <circle cx="22.5" cy="9.5" r="1.2" fill="currentColor" stroke="none"></circle>
                        <line x1="9.5" y1="15.5" x2="22.5" y2="15.5"></line>
                      </svg>
                    </button>
                  </div>

                  <!-- 键盘模式：文字输入 + 发送 + 切回语音 -->
                  <div class="v1-text-pill" id="v1-text-pill" style="display:none;">
                    <button type="button" class="v1-mic-back-btn" id="btn-v1-to-voice" title="切换按住说话">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="2.5" width="6" height="11" rx="3"></rect>
                        <path d="M5.5 10.5C5.5 14.09 8.41 17 12 17C15.59 17 18.5 14.09 18.5 10.5"></path>
                        <line x1="12" y1="17" x2="12" y2="21"></line>
                      </svg>
                    </button>
                    <input type="text" class="v1-text-input" id="v1-text-input" maxlength="120" placeholder="输入回答或向老师提问..." autocomplete="off" />
                    <button type="button" class="v1-text-send-btn" id="btn-v1-text-send">发送</button>
                  </div>

                  <!-- 右侧圆形暂停 / 继续播放按钮 -->
                  <button type="button" class="v1-pause-btn" id="btn-v1-pause" title="暂停 / 继续讲解" aria-label="暂停讲解">
                    <svg class="v1-icon-pause" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="4.5" width="3.8" height="15" rx="1.9"></rect>
                      <rect x="14.2" y="4.5" width="3.8" height="15" rx="1.9"></rect>
                    </svg>
                    <svg class="v1-icon-play" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M7.5 5.2C7.5 4.28 8.5 3.72 9.28 4.2L19.4 10.5C20.14 10.96 20.14 12.04 19.4 12.5L9.28 18.8C8.5 19.28 7.5 18.72 7.5 17.8V5.2Z"></path>
                    </svg>
                  </button>
                </div>

                <div class="v1-ai-footnote">内容由AI生成</div>
              </div>
            </div>

            <!-- 老师提问选择题互动卡片（深度讲解模式提问时弹出，对应图3样式） -->
            <div class="v1-quiz-overlay" id="v1-quiz-overlay" aria-hidden="true">
              <div class="v1-quiz-card" id="v1-quiz-card" role="dialog" aria-label="老师课堂提问">
                <div class="v1-quiz-avatar-badge" aria-hidden="true">
                  <img src="../../公共/资源/AI超级老师立绘.png" alt="AI老师" />
                </div>
                <button type="button" class="v1-quiz-close-btn" id="btn-v1-quiz-close" title="关闭选项，改用语音或打字回答">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                  </svg>
                </button>
                <div class="v1-quiz-question" id="v1-quiz-question">把哪个数字拆开凑十会更方便？</div>
                <div class="v1-quiz-options" id="v1-quiz-options"></div>
                <div class="v1-quiz-feedback" id="v1-quiz-feedback" aria-live="polite"></div>
                <button type="button" class="v1-quiz-unsure-btn" id="btn-v1-quiz-unsure">我不太确定</button>
              </div>
              <div class="v1-quiz-footnote">内容由AI生成</div>
            </div>

            <!-- 图5风格：点击字幕框展开的完整字幕面板 -->
            <div class="v1-transcript-overlay" id="v1-transcript-overlay" aria-hidden="true" role="dialog" aria-label="完整字幕">
              <div class="v1-transcript-header">
                <span class="v1-transcript-title">字幕</span>
              </div>
              <div class="v1-transcript-scroll" id="v1-transcript-scroll">
                <div class="v1-transcript-list" id="v1-transcript-list"></div>
              </div>
              <div class="v1-transcript-footer">
                <button type="button" class="v1-transcript-close-btn" id="btn-v1-transcript-close">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span>返回继续听</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== 视图 6：1V1 拍照讲题取景与框选确认 ==================== -->
      <section id="view-1v1-camera" class="hw-view" data-stage="live" aria-label="拍照讲题">
        <div class="v1-cam-stage" id="v1-cam-stage">
          <img id="v1-cam-sample-img" alt="示例题目预览" />
          <canvas id="v1-cam-live-canvas" width="1600" height="960"></canvas>
          <video id="v1-cam-live-video" autoplay playsinline muted disablepictureinpicture disableremoteplayback></video>

          <div class="v1-cam-guide-layer" id="v1-cam-guide-layer">
            <div class="v1-cam-guide-box" id="v1-cam-guide-box">
              <span class="v1-cam-guide-corner tl"></span>
              <span class="v1-cam-guide-corner tr"></span>
              <span class="v1-cam-guide-corner bl"></span>
              <span class="v1-cam-guide-corner br"></span>
              <div class="v1-cam-guide-line"></div>
              <div class="v1-cam-guide-tip" id="v1-cam-guide-tip">请将题目水平放入框内，点击右侧拍照</div>
            </div>
          </div>

          <div class="v1-cam-fallback" id="v1-cam-fallback" style="display:none;">
            <div class="v1-cam-fallback-icon" aria-hidden="true">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                <circle cx="12" cy="13" r="4"></circle>
              </svg>
            </div>
            <div class="v1-cam-fallback-title" id="v1-cam-fallback-title">未检测到可用摄像头或未授权</div>
            <div class="v1-cam-fallback-desc" id="v1-cam-fallback-desc">你可以重新授权开启摄像头，或直接从相册选图 / 用示例题体验拍照讲题</div>
            <div class="v1-cam-fallback-actions">
              <button type="button" class="v1-cam-fallback-btn primary" id="btn-v1-cam-retry">重新开启摄像头</button>
              <button type="button" class="v1-cam-fallback-btn" id="btn-v1-cam-fallback-album">从相册选图</button>
              <button type="button" class="v1-cam-fallback-btn" id="btn-v1-cam-fallback-sample">示例题体验</button>
            </div>
          </div>
        </div>

        <div class="v1-cam-crop-stage" id="v1-cam-crop-stage">
          <div class="v1-cam-crop-tip">拖动蓝色边框精确框选一道题目，识别讲解更准确</div>
          <div class="v1-cam-crop-wrap" id="v1-cam-crop-wrap">
            <div class="v1-cam-crop-frame" id="v1-cam-crop-frame">
              <img id="v1-cam-captured-img" alt="已拍摄的题目" draggable="false" />
              <div class="v1-crop-box" id="v1-crop-box">
                <div class="v1-crop-grid-h"></div>
                <div class="v1-crop-grid-v"></div>
                <span class="v1-crop-handle nw" data-handle="nw"></span>
                <span class="v1-crop-handle ne" data-handle="ne"></span>
                <span class="v1-crop-handle sw" data-handle="sw"></span>
                <span class="v1-crop-handle se" data-handle="se"></span>
                <span class="v1-crop-handle n" data-handle="n"></span>
                <span class="v1-crop-handle s" data-handle="s"></span>
                <span class="v1-crop-handle w" data-handle="w"></span>
                <span class="v1-crop-handle e" data-handle="e"></span>
              </div>
            </div>
          </div>
        </div>

        <div id="v1-cam-flash"></div>

        <div class="v1-cam-topbar">
          <div class="v1-cam-top-left">
            <button type="button" class="v1-cam-back-btn" id="btn-v1-cam-back" title="返回课堂">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <div class="v1-cam-title-pill" id="v1-cam-status-pill">拍照讲题 · 正在准备摄像头</div>
          </div>
          <div class="v1-cam-top-right">
            <button type="button" class="v1-cam-pill-btn" id="btn-v1-cam-flip" style="display:none;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M23 4v6h-6"></path>
                <path d="M1 20v-6h6"></path>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
              </svg>
              <span>切换镜头</span>
            </button>
          </div>
        </div>

        <div class="v1-cam-live-controls" id="v1-cam-live-controls">
          <div class="v1-cam-source-bar">
            <button type="button" class="v1-cam-chip" id="btn-v1-cam-album">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="3"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
              <span>相册选图</span>
            </button>
            <button type="button" class="v1-cam-chip" id="btn-v1-cam-sample">示例题目</button>
            <button type="button" class="v1-cam-chip" id="btn-v1-cam-use-live" style="display:none;">真机拍照</button>
          </div>

          <div class="v1-cam-shutter-wrap">
            <button type="button" class="v1-cam-shutter-btn" id="btn-v1-cam-shutter" title="拍照讲题">
              <span class="v1-cam-shutter-inner">
                <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
                  <path fill="#FFFFFF" d="M22.5 13C24 10.6 25.8 9.5 28.5 9.5H35.5C38.2 9.5 40 10.6 41.5 13L44 17H51C55.4 17 59 20.6 59 25V46C59 50.4 55.4 54 51 54H13C8.6 54 5 50.4 5 46V25C5 20.6 8.6 17 13 17H20L22.5 13Z"/>
                  <circle cx="32" cy="35" r="10.5" fill="#2478FF"/>
                  <circle cx="32" cy="35" r="5.5" fill="#FFFFFF"/>
                </svg>
              </span>
            </button>
            <span class="v1-cam-shutter-label">拍照</span>
          </div>
        </div>

        <div class="v1-cam-confirm-bar" id="v1-cam-confirm-bar">
          <button type="button" class="v1-cam-confirm-btn ghost" id="btn-v1-cam-retake">重拍</button>
          <button type="button" class="v1-cam-confirm-btn ghost" id="btn-v1-cam-rotate">旋转 90°</button>
          <button type="button" class="v1-cam-confirm-btn ghost" id="btn-v1-cam-full">选全图</button>
          <button type="button" class="v1-cam-confirm-btn primary" id="btn-v1-cam-confirm">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>确认讲题</span>
          </button>
        </div>
      </section>

    `);
  }
})(window);
