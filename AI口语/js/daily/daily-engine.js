(function (global) {
  'use strict';
  const E = global.SpeakingEngine || (global.SpeakingEngine = {});
  const getDifficultyMeta = (...args) => E.getDifficultyMeta(...args);
  const getSceneById = (...args) => E.getSceneById(...args);
  const buildReportDiagnostics = (...args) => E.buildReportDiagnostics(...args);

  async function chatAria({ practiceMode, difficultyLevel, difficultyLabel, sceneId, sceneTitle, sceneEn, gradeLevel, topics, history, userText, isOpening, conversationKey }) {
    const diff = getDifficultyMeta(difficultyLevel);
    const scene = sceneId ? getSceneById(sceneId) : null;
    const activeTitle = sceneTitle || (scene ? scene.zh : '日常英语对话');
    const activeEn = sceneEn || (scene ? scene.en : 'Daily Chat');

    if (global.AiBridge && typeof global.AiBridge.chatSpeakingAria === 'function') {
      const res = await global.AiBridge.chatSpeakingAria({
        practiceMode,
        difficultyLevel: diff.id,
        difficultyLabel: difficultyLabel || diff.pillLabel,
        sceneTitle: activeTitle,
        sceneEn: activeEn,
        gradeLevel,
        topics,
        history,
        userText,
        isOpening,
        conversationKey
      });
      if (res && res.ok && res.replyEn) return res;
    }

    const levelQuick = (scene && scene.quickReplies && scene.quickReplies[diff.id])
      || ['I really enjoy talking about this!', 'Could you tell me more?', 'Let me give an example.'];

    if (isOpening) {
      const starter = (scene && scene.starterByLevel && scene.starterByLevel[diff.id]) || null;
      if (starter) {
        return {
          ok: true,
          replyEn: starter.en,
          replyZh: starter.zh,
          quickReplies: levelQuick
        };
      }
      const fallbackGreeting = diff.id === 'L3'
        ? "Hello! Let's jump right into an engaging English conversation today—what is on your mind lately?"
        : (diff.id === 'L2'
          ? "Hi there! Let's practice English together today. What kind of daily topic would you like to talk about first?"
          : "Hi! I am your AI speaking partner. How was your day today? Tell me one happy thing!");
      return {
        ok: true,
        replyEn: fallbackGreeting,
        replyZh: `你好！我是你的 AI 口语伙伴（当前难度：${diff.pillLabel}），随时用英语和我轻松聊聊吧！`,
        quickReplies: levelQuick
      };
    }

    const lower = String(userText || '').toLowerCase();
    if (practiceMode === 'teach') {
      const followEn = diff.id === 'L3'
        ? `Well articulated! To sound even more natural when discussing ${activeEn.toLowerCase()}, try weaving in phrases like "What stands out to me is...". What happened next or why does that matter to you?`
        : (diff.id === 'L2'
          ? `Nice expression! You can also connect ideas with "Besides, I find it helpful because...". Tell me one more detail about ${activeEn.toLowerCase()}!`
          : `Great job! Try adding one short reason using "because it is fun". Can you tell me a little more?`);
      return {
        ok: true,
        replyEn: followEn,
        replyZh: '教学引导：试着顺着刚才的内容加上一两个具体细节或原因，表达会更完整哦！',
        tip: lower.length < 18 ? '表达微调：可以尝试把短语扩展成完整主谓宾句子，比如加上 I think / because。' : '句型很清晰！继续保持这种自然语感~',
        quickReplies: levelQuick
      };
    }

    const replyEn = diff.id === 'L3'
      ? `That's a thoughtful perspective on ${activeEn.toLowerCase()}! How do you think people around you view it differently?`
      : (diff.id === 'L2'
        ? `Sounds really interesting! Have you talked with your friends about this recently?`
        : `Awesome! That sounds super fun. Do you often do that on weekends?`);

    return {
      ok: true,
      replyEn,
      replyZh: '太棒了！试着用几句简单的英语继续往下聊吧~',
      quickReplies: levelQuick
    };
  }

  async function generateDailyReport({ difficultyLevel, sceneTitle, sceneEn, practiceMode, history, durationSec }) {
    const diff = getDifficultyMeta(difficultyLevel);
    const diag = buildReportDiagnostics(history, durationSec);
    if (global.AiBridge && typeof global.AiBridge.evaluateDailyReport === 'function') {
      const res = await global.AiBridge.evaluateDailyReport({
        difficultyLabel: diff.pillLabel,
        sceneTitle,
        sceneEn,
        practiceMode,
        history,
        durationSec
      });
      if (res && res.ok && res.score !== undefined) {
        return {
          ...diag,
          ...res,
          durationSec: diag.durationSec,
          turnsCount: diag.turnsCount,
          wordsUsed: res.wordsUsed !== undefined ? res.wordsUsed : diag.wordsUsed,
          newWords: res.newWords !== undefined ? res.newWords : diag.newWords,
          pronIssues: Array.isArray(res.pronIssues) ? res.pronIssues : diag.pronIssues,
          grammarIssues: Array.isArray(res.grammarIssues) ? res.grammarIssues : diag.grammarIssues
        };
      }
    }

    const userMsgs = (history || []).filter(m => m.role === 'user');
    const avgWords = userMsgs.length
      ? Math.round(userMsgs.reduce((s, m) => s + String(m.text || '').trim().split(/\s+/).filter(Boolean).length, 0) / userMsgs.length)
      : 6;
    const baseScore = Math.min(97, Math.max(76, 80 + userMsgs.length * 3 + Math.min(8, Math.floor(avgWords / 2)) - diag.grammarIssues.length * 4));
    return {
      ok: true,
      score: baseScore,
      levelBadge: baseScore >= 90 ? '表达流畅' : (baseScore >= 84 ? '自信交流' : '稳步提升'),
      durationSec: diag.durationSec,
      turnsCount: diag.turnsCount,
      wordsUsed: diag.wordsUsed,
      newWords: diag.newWords,
      pronIssues: diag.pronIssues,
      grammarIssues: diag.grammarIssues,
      turnFeedback: diag.turnFeedback,
      fluency: Math.min(98, baseScore - 1),
      vocabulary: Math.min(97, baseScore - 2 + (diff.id === 'L3' ? 2 : 0)),
      grammar: Math.min(98, baseScore - diag.grammarIssues.length * 5),
      pronunciation: Math.min(98, baseScore + 2 - diag.pronIssues.length * 3),
      summary: `在「${sceneTitle || '每日随口练'}」(${diff.pillLabel}) 练习中完成了 ${userMsgs.length} 轮英文互动，语句回应连贯自然，能紧扣情境展开表达。`,
      highlights: userMsgs.length ? [`"${userMsgs[userMsgs.length - 1].text}" 切题自然、沟通意识清晰`] : ['主动开口完成情景互动训练'],
      suggestions: [
        diff.id === 'L1' ? '可多使用 because / so 连接理由，让每句话更有内容' : '尝试在回答中加入 1 个具体例子或对比，表达会更有感染力',
        `结合「${sceneEn || 'Daily Chat'}」场景积累 2–3 个地道高频搭配`
      ]
    };
  }

  async function translateSpeech({ sourceLang, targetLang, text, conversationKey }) {
    if (global.AiBridge && typeof global.AiBridge.translateSimultaneous === 'function') {
      const res = await global.AiBridge.translateSimultaneous({
        sourceLang,
        targetLang,
        text,
        conversationKey
      });
      if (res && res.ok && res.translated) return res;
    }

    const raw = String(text || '').trim();
    const map = {
      '你在干嘛？': 'What are you doing?',
      '你在干嘛': 'What are you doing?',
      '你好': 'Hello!',
      '很高兴认识你': 'Nice to meet you!',
      'What are you doing?': '你在做什么呢？'
    };
    return {
      ok: true,
      translated: map[raw] || `[${targetLang}] ${raw}`
    };
  }

  Object.assign(E, {
    chatAria,
    generateDailyReport,
    translateSpeech
  });
})(window);
