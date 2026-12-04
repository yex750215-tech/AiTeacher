/**
 * 作业批改 - 批改结果与答疑主界面 (页面/批改结果页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 3：批改结果与答疑主界面 ==================== -->
      <section id="view-result" class="hw-view">
        <button type="button" id="companion-exit-pill" title="退出伴学状态">
          <span class="exit-pill-inner">
            <span class="exit-pill-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <defs>
                  <linearGradient id="exitIconGrad" x1="3" y1="4" x2="21" y2="20" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#3b82f6" />
                    <stop offset="100%" stop-color="#06b6d4" />
                  </linearGradient>
                </defs>
                <path d="M10.5 4.8H7.2C5.43 4.8 4 6.23 4 8V16C4 17.77 5.43 19.2 7.2 19.2H10.5" stroke="url(#exitIconGrad)" stroke-width="2.3" stroke-linecap="round" />
                <path d="M15.6 8.2L19.8 12L15.6 15.8" stroke="url(#exitIconGrad)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />
                <path d="M19.2 12H9.8" stroke="url(#exitIconGrad)" stroke-width="2.3" stroke-linecap="round" />
                <circle cx="19" cy="5.4" r="2.2" fill="#38bdf8" class="exit-icon-spark" />
              </svg>
            </span>
            <span>退出伴学</span>
          </span>
        </button>

        <header class="result-topbar">
          <button type="button" class="res-back-btn" id="btn-result-back" title="返回拍题">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <div class="result-top-title">作业批改</div>
          <button type="button" class="res-retake-btn" id="btn-retake">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2b7fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
              <circle cx="12" cy="13" r="3.8"></circle>
            </svg>
            <span>再拍一题</span>
          </button>
        </header>

        <main class="result-workspace">
          <!-- 左侧列：上面灰框试卷 + 下面整条白色批改完成统计栏 -->
          <div class="left-column">
            <div class="left-paper-stage" id="left-paper-stage">
              <div id="circle-guide-banner">
                <span>请直接在作业纸上画圈，圈完后直接说话向老师提问</span>
                <button type="button" class="circle-cancel-btn" id="btn-cancel-circle">退出圈问</button>
              </div>

              <div class="paper-canvas-wrap" id="paper-canvas-wrap">
                <img id="result-page-img" alt="批改作业页面" />
                <div id="question-overlays"></div>
                <div id="pending-circle-box"></div>
                <canvas id="circle-ask-canvas"></canvas>
              </div>
            </div>

            <div class="grading-summary-pill" id="grading-summary-pill"></div>
          </div>

          <!-- 右侧精讲与问答面板 -->
          <div class="right-panel-card" id="right-panel">
            <div class="right-panel-glow"></div>

            <!-- 举手/圈问伴学小黑板浮层 -->
            <div id="handraise-chalkboard">
              <div class="hr-board-inner">
                <button type="button" class="hr-collapse-btn" id="btn-collapse-board">↘ 收起</button>
                <div class="hr-board-head">
                  <div class="hr-board-title" id="hr-board-title">伴学小黑板</div>
                  <img id="hr-circle-crop" class="hr-circle-thumb" alt="圈选部位" />
                </div>
                <div id="hr-board-bullets" class="hr-board-scroll"></div>
                <div class="hr-ai-watermark">内容由AI生成</div>
              </div>
            </div>

            <button type="button" id="btn-reopen-board">展开黑板思路 ↗</button>

            <div class="right-scroll-body" id="right-scroll-body">
              <div class="res-status-row">
                <div class="teacher-status-badge">
                  <div class="teacher-mini-avatar"><img src="../../公共/资源/AI超级老师立绘.png" alt="AI老师" /></div>
                  <div class="status-pill-text wrong" id="q-status-pill">答错了</div>
                </div>

                <div class="res-action-tools">
                  <button type="button" class="tool-icon-btn muted-added" id="btn-wrongbook-toggle">
                    <span id="wrongbook-label">已加入错题本</span>
                  </button>

                  <button type="button" class="tool-icon-btn" id="btn-feedback-menu">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                      <line x1="12" y1="17" x2="12.01" y2="17"></line>
                    </svg>
                    反馈
                  </button>
                </div>

                <div id="feedback-dropdown">
                  <button type="button" class="feedback-option" data-fb="adjust">修改批改结果</button>
                  <button type="button" class="feedback-option" data-fb="analysis_err">答案解析有问题</button>
                  <button type="button" class="feedback-option" data-fb="not_orig">题目不是原题</button>
                </div>
              </div>

              <div class="sec-title-bar">你的作答结果识别</div>
              <div class="recog-answer-box" id="recog-answer-box">8 + 9 = 16</div>

              <div class="sec-title-bar">答案解析</div>
              <div class="analysis-body" id="analysis-body"></div>

              <div class="sec-title-muted">参考答案</div>
              <div class="ref-answer-box" id="ref-answer-box">8 + 9 = 17</div>

              <!-- 相似题视频讲解卡片（含 videoDuration 时显示） -->
              <div id="video-section-wrap" style="display:none;">
                <div class="sec-title-bar">相似题视频讲解</div>
                <div class="video-explain-card" id="btn-open-video">
                  <div class="video-thumb">
                    <div id="video-thumb-text"></div>
                    <div class="video-play-circle">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
                    </div>
                    <div class="video-duration-tag" id="video-duration-tag">04:50</div>
                  </div>
                  <div style="flex:1;">
                    <div style="font-size:21px;font-weight:600;color:#1e293b;margin-bottom:8px;">名师精讲同类母题 · 举一反三</div>
                    <div style="font-size:18px;color:#64748b;">点击观看动态板书与解题通法讲解</div>
                  </div>
                </div>
              </div>

              <div class="suggest-section">
                <div class="suggest-label">AI老师猜你可能想问：</div>
                <div class="suggest-chips" id="suggest-chips-box"></div>
              </div>

              <!-- 批改与解析满意度评价 -->
              <div class="analysis-satisfaction-bar" id="analysis-satisfaction-bar">
                <div class="satisfaction-actions">
                  <button type="button" class="satisfaction-btn" id="btn-sat-like" data-sat="like">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"></path>
                      <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
                    </svg>
                    <span>满意</span>
                  </button>
                  <button type="button" class="satisfaction-btn" id="btn-sat-dislike" data-sat="dislike">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z"></path>
                      <path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"></path>
                    </svg>
                    <span>不满意</span>
                  </button>
                </div>
              </div>

              <!-- 问老师对话区 -->
              <div id="teacher-chat-section">
                <div class="ask-teacher-divider">
                  <span>问老师</span>
                  <button type="button" class="ask-mute-btn" id="btn-chat-mute" title="开关语音播报">
                    <svg id="icon-sound-on" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                    </svg>
                  </button>
                </div>
                <div class="chat-thread" id="chat-thread"></div>
              </div>
            </div>

            <button type="button" id="btn-scroll-top" title="回到顶部">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="18 15 12 9 6 15"></polyline>
              </svg>
            </button>

            <!-- 右侧底部操作条 -->
            <div class="right-bottom-bar" id="right-bottom-bar">
              <div class="bottom-default-actions" id="bottom-default-actions">
                <div class="ask-entry-group">
                  <button type="button" class="btn-ask-outline" id="btn-open-voice-ask">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <rect x="9" y="2.5" width="6" height="11" rx="3" fill="#2563eb"/>
                      <path d="M5.5 10.5C5.5 14.09 8.41 17 12 17C15.59 17 18.5 14.09 18.5 10.5" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round"/>
                      <line x1="12" y1="17" x2="12" y2="21" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round"/>
                      <line x1="8.5" y1="21" x2="15.5" y2="21" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round"/>
                    </svg>
                    <span>向老师提问</span>
                  </button>
                  <button type="button" class="btn-ask-kb-icon" id="btn-open-text-ask" title="切换键盘打字提问">
                    <svg width="26" height="21" viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="2" y="2.5" width="28" height="19" rx="5.5"></rect>
                      <circle cx="9.5" cy="9.5" r="1.2" fill="currentColor" stroke="none"></circle>
                      <circle cx="16" cy="9.5" r="1.2" fill="currentColor" stroke="none"></circle>
                      <circle cx="22.5" cy="9.5" r="1.2" fill="currentColor" stroke="none"></circle>
                      <line x1="9.5" y1="15.5" x2="22.5" y2="15.5"></line>
                    </svg>
                  </button>
                </div>
                <button type="button" class="btn-deep-explain" id="btn-enter-1v1">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="4" width="18" height="13" rx="2.5" fill="#FFFFFF" fill-opacity="0.95"/>
                    <line x1="7" y1="9" x2="17" y2="9" stroke="#2773f5" stroke-width="2" stroke-linecap="round"/>
                    <line x1="7" y1="12.5" x2="13" y2="12.5" stroke="#2773f5" stroke-width="2" stroke-linecap="round"/>
                    <path d="M8.5 20L12 17L15.5 20" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <span>1对1深度讲解</span>
                </button>
              </div>

              <div class="bottom-voice-dock" id="bottom-voice-dock">
                <div class="voice-ctrl-row" id="bottom-voice-row">
                  <button type="button" class="voice-cancel-btn" id="btn-voice-cancel">取消</button>
                  <button type="button" class="voice-wave-btn" id="btn-voice-mic" title="点击说话或提交提问">
                    <span class="wave-bar"></span><span class="wave-bar"></span><span class="wave-bar"></span>
                    <span class="wave-bar"></span><span class="wave-bar"></span>
                  </button>
                  <button type="button" class="voice-send-btn" id="btn-voice-send">发送</button>
                  <button type="button" class="voice-switch-kb-btn" id="btn-dock-to-text" title="改用键盘打字输入">
                    <svg width="26" height="21" viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="2" y="2.5" width="28" height="19" rx="5.5"></rect>
                      <circle cx="9.5" cy="9.5" r="1.2" fill="currentColor" stroke="none"></circle>
                      <circle cx="16" cy="9.5" r="1.2" fill="currentColor" stroke="none"></circle>
                      <circle cx="22.5" cy="9.5" r="1.2" fill="currentColor" stroke="none"></circle>
                      <line x1="9.5" y1="15.5" x2="22.5" y2="15.5"></line>
                    </svg>
                  </button>
                </div>

                <div class="voice-text-row" id="bottom-text-row" style="display:none;">
                  <button type="button" class="voice-switch-mic-btn" id="btn-dock-to-voice" title="切换语音提问">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="9" y="2.5" width="6" height="11" rx="3"></rect>
                      <path d="M5.5 10.5C5.5 14.09 8.41 17 12 17C15.59 17 18.5 14.09 18.5 10.5"></path>
                      <line x1="12" y1="17" x2="12" y2="21"></line>
                    </svg>
                  </button>
                  <input type="text" class="voice-text-input" id="voice-dock-text-input" maxlength="140" placeholder="输入你想问老师的问题..." autocomplete="off" />
                  <button type="button" class="voice-text-cancel-btn" id="btn-dock-text-cancel">取消</button>
                  <button type="button" class="voice-text-send-btn" id="btn-dock-text-send">发送</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 伴学底部渐变收音光晕 + 居中可点击提交 -->
          <div id="companion-bottom-aura">
            <button type="button" class="companion-bottom-submit" id="btn-comp-bottom-submit" title="点击提交语音提问">
              <span class="comp-wave-bars">
                <span></span><span></span><span></span><span></span><i></i>
              </span>
              <span class="comp-listen-label" id="comp-listen-label">收音中，点击可提交</span>
            </button>
          </div>

          <!-- 右下角伴学老师：层1为默认圆形头像，层2为点击进入伴学后顺滑上浮的半身老师+弧形圈问/举手 -->
          <div id="companion-dock">
            <div class="companion-avatar-pill" id="companion-teacher-avatar" title="点击进入伴学并开启收音">
              <img src="../../公共/资源/AI超级老师立绘.png" alt="AI伴学老师" />
            </div>

            <div class="companion-expanded-stage" id="companion-expanded-stage">
              <div class="companion-radial-arc"></div>
              <button type="button" class="comp-round-btn" id="btn-circle-ask" title="在左侧题目画圈提问">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
                  <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                </svg>
                <span>圈问</span>
              </button>
              <button type="button" class="comp-round-btn" id="btn-hand-raise" title="举手看老师黑板思路">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"></path>
                  <path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2"></path>
                  <path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8"></path>
                  <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"></path>
                </svg>
                <span>举手</span>
              </button>
              <div class="companion-teacher-standing" id="companion-teacher-standing" title="点击收起伴学状态">
                <img src="../../公共/资源/AI超级老师立绘.png" alt="AI伴学老师" />
              </div>
            </div>
          </div>
        </main>
      </section>

    `);
  }
})(window);
