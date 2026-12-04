/**
 * 宠物 - 答题自测弹窗 (宠物/弹窗/答题自测弹窗.js)
 */
(function (global) {
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <!-- 6. 学生学习机专属答题自测弹窗 (答题后得到 1 个胡萝卜的核心学习闭环) -->
    <div id="quiz-modal" class="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center transition-all opacity-0 pointer-events-none duration-300">
      <div class="w-[900px] bg-white rounded-[40px] shadow-[0_30px_90px_rgba(0,0,0,0.55)] overflow-hidden border border-white flex flex-col transform scale-95 transition-transform duration-300">
        
        <!-- 弹窗顶栏 -->
        <div class="px-[40px] py-[24px] bg-gradient-to-r from-[#1e40af] via-[#3b82f6] to-[#60a5fa] text-white flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-[48px] h-[48px] flex items-center justify-center filter drop-shadow">
              <img src="资源/萌兔/胡萝卜道具.png" alt="智慧胡萝卜" class="w-full h-full object-contain">
            </div>
            <div>
              <h3 class="text-[24px] font-black">学生学习机自测 · 答题赢取胡萝卜</h3>
              <p class="text-[14px] text-blue-100 mt-0.5">每成功回答 1 道题，即可获得 1 根 智慧胡萝卜喂养萌兔</p>
            </div>
          </div>
          <button onclick="closeQuizModal()" class="w-[42px] h-[42px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center text-[22px] transition-colors">
            ✕
          </button>
        </div>

        <!-- 题目内容 -->
        <div class="p-[40px] flex flex-col gap-5">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3 text-[15px]">
              <span id="quiz-tag" class="bg-[#dbeafe] text-[#1e40af] px-3.5 py-1 rounded-full font-bold">初高中强化 · 数学</span>
              <span class="text-[#64748b]">单选题 · 答对即得 🥕 x 1</span>
            </div>
            <button onclick="simulateWinFromModal()" class="text-[13px] bg-amber-100 text-amber-800 font-bold px-3 py-1 rounded-full hover:bg-amber-200 transition-colors">
              ⚡ 快速体验答对+1🥕
            </button>
          </div>

          <div id="quiz-question" class="text-[24px] font-bold text-[#1e293b] leading-relaxed">
            在平面直角坐标系中，二次函数 y = ax² + bx + c 的图象经过点 (0, 3)，则常数项 c 的值为？
          </div>

          <!-- 选项组 -->
          <div class="flex flex-col gap-3.5 mt-2" id="quiz-options">
            <div onclick="selectQuizOption(this, false, 'A')" class="quiz-opt p-[18px] rounded-[22px] border-2 border-slate-200 hover:border-blue-400 bg-[#f8fafc] cursor-pointer flex items-center gap-4 transition-all">
              <span class="w-[38px] h-[38px] rounded-full bg-white border border-slate-300 flex items-center justify-center font-bold text-[#475569] text-[17px]">A</span>
              <span class="text-[19px] font-semibold text-[#1e293b]">c = 0</span>
            </div>
            <div onclick="selectQuizOption(this, true, 'B')" class="quiz-opt p-[18px] rounded-[22px] border-2 border-slate-200 hover:border-blue-400 bg-[#f8fafc] cursor-pointer flex items-center gap-4 transition-all">
              <span class="w-[38px] h-[38px] rounded-full bg-white border border-slate-300 flex items-center justify-center font-bold text-[#475569] text-[17px]">B</span>
              <span class="text-[19px] font-semibold text-[#1e293b]">c = 3（当 x = 0 时，y = c = 3）</span>
            </div>
            <div onclick="selectQuizOption(this, false, 'C')" class="quiz-opt p-[18px] rounded-[22px] border-2 border-slate-200 hover:border-blue-400 bg-[#f8fafc] cursor-pointer flex items-center gap-4 transition-all">
              <span class="w-[38px] h-[38px] rounded-full bg-white border border-slate-300 flex items-center justify-center font-bold text-[#475569] text-[17px]">C</span>
              <span class="text-[19px] font-semibold text-[#1e293b]">c = -3</span>
            </div>
            <div onclick="selectQuizOption(this, false, 'D')" class="quiz-opt p-[18px] rounded-[22px] border-2 border-slate-200 hover:border-blue-400 bg-[#f8fafc] cursor-pointer flex items-center gap-4 transition-all">
              <span class="w-[38px] h-[38px] rounded-full bg-white border border-slate-300 flex items-center justify-center font-bold text-[#475569] text-[17px]">D</span>
              <span class="text-[19px] font-semibold text-[#1e293b]">c = 9</span>
            </div>
          </div>

          <!-- 解析反馈 -->
          <div id="quiz-feedback" class="hidden p-4 rounded-[20px] text-[16px] font-bold"></div>
        </div>

        <!-- 弹窗底栏 -->
        <div class="px-[40px] py-[20px] bg-[#f8fafc] border-t border-slate-200 flex items-center justify-between">
          <div class="text-[14px] text-slate-500">
            答题答对可积累胡萝卜库存，每天喂养萌兔提升伴学等级！
          </div>
          <button id="btn-submit-answer" onclick="submitQuizAnswer()" class="btn-stream-light px-8 py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-[18px] transition-all shadow-md cursor-pointer">
            <span>提交答案</span>
          </button>
        </div>

      </div>
    </div>

    `);
  }
})(window);

// 答题自测弹窗与逻辑
function openQuizModal() {
  const modal = document.getElementById('quiz-modal');
  modal.classList.remove('opacity-0', 'pointer-events-none');
  document.getElementById('quiz-modal').querySelector('.w-\\[900px\\]').classList.remove('scale-95');
  document.getElementById('quiz-feedback').className = 'hidden';
  document.getElementById('btn-submit-answer').disabled = false;
  document.getElementById('btn-submit-answer').textContent = '提交答案';
  gameState.selectedAnswer = null;
  gameState.isCorrect = null;
  document.querySelectorAll('.quiz-opt').forEach(el => {
    el.className = 'quiz-opt p-[18px] rounded-[22px] border-2 border-slate-200 hover:border-blue-400 bg-[#f8fafc] cursor-pointer flex items-center gap-4 transition-all';
  });
}

function closeQuizModal() {
  const modal = document.getElementById('quiz-modal');
  modal.classList.add('opacity-0', 'pointer-events-none');
  document.getElementById('quiz-modal').querySelector('.w-\\[900px\\]').classList.add('scale-95');
}

function selectQuizOption(el, isCorrect, optKey) {
  gameState.selectedAnswer = optKey;
  gameState.isCorrect = isCorrect;
  document.querySelectorAll('.quiz-opt').forEach(item => {
    item.className = 'quiz-opt p-[18px] rounded-[22px] border-2 border-slate-200 hover:border-blue-400 bg-[#f8fafc] cursor-pointer flex items-center gap-4 transition-all';
  });
  el.className = 'quiz-opt p-[18px] rounded-[22px] border-2 border-blue-500 bg-blue-50 cursor-pointer flex items-center gap-4 transition-all shadow-md';
}

function submitQuizAnswer() {
  if (!gameState.selectedAnswer) {
    alert("请先点击选择一个答案选项！");
    return;
  }

  const fb = document.getElementById('quiz-feedback');
  const submitBtn = document.getElementById('btn-submit-answer');

  if (gameState.isCorrect) {
    fb.className = 'p-4 rounded-[20px] bg-emerald-50 border border-emerald-300 text-emerald-800 text-[17px] font-bold';
    fb.innerHTML = '🎉 恭喜回答正确！根据截距性质，抛物线与y轴交点即为 (0, c)，因此 c = 3。<b>奖励 🥕 胡萝卜 +1</b>！';
    submitBtn.disabled = true;
    submitBtn.textContent = '答对已领奖';

    // 奖励胡萝卜
    gameState.carrots += 1;
    updateHUD();

    setTimeout(() => {
      closeQuizModal();
      speak("太棒啦！主人答对了题目，获得 1 根甜脆的胡萝卜！快来投喂我吧！");
    }, 1400);

  } else {
    fb.className = 'p-4 rounded-[20px] bg-rose-50 border border-rose-300 text-rose-800 text-[17px] font-bold';
    fb.innerHTML = '差一点点哦！将 x = 0 代入 y = ax² + bx + c 得到 y = c = 3，再仔细算算吧！';
  }
}

function simulateWinFromModal() {
  gameState.carrots += 1;
  updateHUD();
  closeQuizModal();
  speak("模拟答题成功！胡萝卜 +1！快点击【投喂胡萝卜】喂我吧！");
}
