/**
 * 学情诊断 - 针对练习左侧手写草稿纸弹窗 (前端/AI老师/学情诊断/弹窗/草稿纸弹窗.js)
 */
(function () {
  'use strict';
  const leftPane = document.querySelector('#view-practice .practice-left-pane');
  if (!leftPane || document.getElementById('practice-draft-overlay')) return;
  leftPane.insertAdjacentHTML('beforeend', `
                <!-- 左侧半透明草稿纸覆盖层 (1:1 对齐 草稿.png) -->
                <div id="practice-draft-overlay">
                  <div class="draft-handle"></div>
                  <div class="draft-tools-pill">
                    <button type="button" class="draft-tool-btn" id="btn-draft-clear" title="清空草稿">🧹</button>
                    <span class="draft-divider"></span>
                    <button type="button" class="draft-tool-btn" id="btn-draft-close" title="关闭草稿">✕</button>
                  </div>
                  <canvas id="practice-draft-canvas"></canvas>
                </div>
  `);
})();
