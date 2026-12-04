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
    const normRes = typeof E.normalizeDailyMessages === 'function'
      ? E.normalizeDailyMessages(history, { sceneTitle })
      : { messages: Array.isArray(history) ? history : [] };
    const cleanHistory = normRes.messages;
    const diag = buildReportDiagnostics(cleanHistory, durationSec, { sceneTitle });
    const objective = typeof E.scoreDailyConversation === 'function'
      ? E.scoreDailyConversation(diag, { difficultyLevel: diff.id })
      : { score: 0, fluency: 0, vocabulary: 0, grammar: 0, pronunciation: null, levelBadge: '已完成' };

    const userMsgs = (cleanHistory || []).filter(m => m && m.role === 'user' && String(m.text || '').trim());
    const spokenTextAll = diag.userTexts ? diag.userTexts.join(' ').toLowerCase() : '';
    const spokenWordSet = new Set(Array.isArray(diag.wordListLower) ? diag.wordListLower : []);

    // 若学生完全没有有效英文产出，直接如实生成客观诊断，不调用 AI 盲目打高分或编造亮点
    if (diag.totalWords === 0) {
      return {
        ok: true,
        score: 0,
        levelBadge: '未含英文作答',
        durationSec: diag.durationSec,
        turnsCount: diag.turnsCount,
        totalWords: 0,
        wordsUsed: 0,
        contentWords: 0,
        hasAudio: diag.hasAudio,
        audioSummary: diag.audioSummary,
        pronIssues: [],
        grammarIssues: [],
        turnFeedback: diag.turnFeedback,
        fluency: 0,
        vocabulary: 0,
        grammar: 0,
        pronunciation: null,
        summary: userMsgs.length
          ? `本次共提交 ${userMsgs.length} 轮内容，但未检测到有效英文单词作答，暂无法评估英文口语表现。`
          : '本次对话未采集到学生作答记录。',
        highlights: [],
        suggestions: ['请尝试用完整的英文词句开口作答，系统将根据你的实际发言逐句诊断发音与语法。']
      };
    }

    const clampAgainstCeiling = (aiVal, objVal, cap) => {
      const n = Number(aiVal);
      if (!Number.isFinite(n) || n <= 0) return objVal;
      return Math.max(15, Math.min(cap, Math.round(n)));
    };

    if (global.AiBridge && typeof global.AiBridge.evaluateDailyReport === 'function') {
      const res = await global.AiBridge.evaluateDailyReport({
        difficultyLabel: diff.pillLabel,
        sceneTitle,
        sceneEn,
        practiceMode,
        history: cleanHistory,
        durationSec: diag.durationSec,
        hasAudio: diag.hasAudio,
        audioSummary: diag.audioSummary,
        factualStats: {
          turnsCount: diag.turnsCount,
          totalWords: diag.totalWords,
          wordsUsed: diag.wordsUsed,
          grammarErrTotal: diag.grammarErrTotal
        }
      });
      if (res && res.ok && res.score !== undefined) {
        const capOverall = diag.totalWords < 6 ? 58 : (diag.totalWords < 12 ? 74 : (diag.grammarErrTotal >= 2 ? 82 : 96));
        const capGram = diag.totalWords < 5 ? 62 : (diag.totalWords < 10 ? 76 : Math.max(40, 95 - diag.grammarErrTotal * 7));
        const capVocab = diag.totalWords < 6 ? 56 : (diag.wordsUsed < 12 ? 74 : 96);
        const capFlu = diag.totalWords < 6 ? 58 : (diag.totalWords < 12 ? 75 : 96);

        const validPronIssues = Array.isArray(res.pronIssues)
          ? res.pronIssues
            .filter(p => p && p.word && spokenWordSet.has(String(p.word).toLowerCase().replace(/[^a-z'-]/g, '')))
            .map(p => {
              const copy = Object.assign({}, p);
              delete copy.score;
              const info = typeof E.lookupWordPronInfo === 'function' ? E.lookupWordPronInfo(copy.word) : null;
              return info ? Object.assign({}, info, copy, { word: info.word }) : copy;
            })
          : [];

        const validGrammarIssues = Array.isArray(res.grammarIssues)
          ? res.grammarIssues.filter(g => {
            if (!g || !g.original) return false;
            const normOrig = String(g.original).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
            return normOrig.length >= 4 && diag.userTexts.some(ut => {
              const normUt = ut.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
              return normUt.includes(normOrig) || normOrig.includes(normUt);
            });
          })
          : [];

        const validHighlights = Array.isArray(res.highlights)
          ? res.highlights.filter(h => {
            const words = String(h || '').toLowerCase().match(/[a-z]{3,}/g) || [];
            if (!words.length) return true;
            return words.some(w => spokenTextAll.includes(w));
          })
          : [];

        return {
          ...diag,
          ...res,
          score: clampAgainstCeiling(res.score, objective.score, capOverall),
          fluency: clampAgainstCeiling(res.fluency, objective.fluency, capFlu),
          vocabulary: clampAgainstCeiling(res.vocabulary, objective.vocabulary, capVocab),
          grammar: clampAgainstCeiling(res.grammar, objective.grammar, capGram),
          pronunciation: diag.hasAudio
            ? clampAgainstCeiling(res.pronunciation, objective.pronunciation || objective.fluency, capFlu)
            : null,
          durationSec: diag.durationSec,
          turnsCount: diag.turnsCount,
          totalWords: diag.totalWords,
          wordsUsed: diag.wordsUsed,
          contentWords: diag.contentWords,
          pronIssues: validPronIssues.length ? validPronIssues : diag.pronIssues,
          grammarIssues: validGrammarIssues.length ? validGrammarIssues : diag.grammarIssues,
          turnFeedback: diag.turnFeedback,
          highlights: validHighlights
        };
      }
    }

    const lastUserText = userMsgs.length ? String(userMsgs[userMsgs.length - 1].text || '').trim() : '';
    const summaryParts = [
      `在「${sceneTitle || '每日随口练'}」(${diff.pillLabel}) 中完成 ${diag.turnsCount} 轮发言（共 ${diag.totalWords} 个英文词、不重复 ${diag.wordsUsed} 词）`
    ];
    if (diag.hasAudio && diag.audioSummary && diag.audioSummary.wpm > 0) {
      summaryParts.push(`实测语速约 ${diag.audioSummary.wpm} 词/分`);
    } else {
      summaryParts.push('未采集原声录音（按文本作答拆解）');
    }
    if (diag.grammarErrTotal > 0) {
      summaryParts.push(`检出 ${diag.grammarErrTotal} 处语法问题，已给出对应改写建议`);
    } else if (diag.totalWords < 8) {
      summaryParts.push('本场有效英文句量偏短，建议尽量用完整句子表达理由或细节');
    } else {
      summaryParts.push('句法结构整体稳定，可继续丰富连词与从句拓展');
    }

    const suggestions = [];
    if (diag.grammarErrTotal > 0 && diag.grammarIssues[0]) {
      suggestions.push(`重点修正第 ${(diag.grammarIssues[0].turnIdx || 0) + 1} 轮语法：将 “${diag.grammarIssues[0].original}” 调整为 “${diag.grammarIssues[0].corrected}”`);
    }
    if (diag.totalWords < 12) {
      suggestions.push('每轮作答可补充 1 个原因或时间/地点细节（如 because / when），拉长连续英文输出');
    } else {
      suggestions.push(diff.id === 'L1' ? '可多使用 because / so 连接理由，让表达更连贯' : '尝试加入具体事例或个人感受对比，进一步拓展句式丰富度');
    }

    return {
      ok: true,
      score: objective.score,
      levelBadge: objective.levelBadge,
      durationSec: diag.durationSec,
      turnsCount: diag.turnsCount,
      totalWords: diag.totalWords,
      wordsUsed: diag.wordsUsed,
      contentWords: diag.contentWords,
      hasAudio: diag.hasAudio,
      audioSummary: diag.audioSummary,
      pronIssues: diag.pronIssues,
      grammarIssues: diag.grammarIssues,
      turnFeedback: diag.turnFeedback,
      fluency: objective.fluency,
      vocabulary: objective.vocabulary,
      grammar: objective.grammar,
      pronunciation: objective.pronunciation,
      summary: summaryParts.join('，') + '。',
      highlights: lastUserText ? [`本场实录：“${lastUserText}”`] : [],
      suggestions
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
