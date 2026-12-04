'use strict';

const { log, readJsonBody, sendJson, extractCleanJsonObj } = require('../中间件/跨域与响应工具');

function createEssayController({ acpClient }) {
  function handleAnalyze(req, res) {
    readJsonBody(req, 24 * 1024 * 1024).then(async (parsed) => {
      const imageDataUrls = Array.isArray(parsed.imageDataUrls)
        ? parsed.imageDataUrls.filter(Boolean).slice(0, 4)
        : [];
      const imageDataUrl = String(parsed.imageDataUrl || imageDataUrls[0] || '').trim();
      const essayText = String(parsed.essayText || '').trim();
      const essayPrompt = String(parsed.essayPrompt || '').trim();
      const subject = parsed.subject === 'english' ? 'english' : 'chinese';
      const gradeLevel = String(parsed.gradeLevel || '中四');
      const rubricSummary = String(parsed.rubricSummary || '').trim();
      const rubricPrompt = String(parsed.rubricPrompt || '').trim();
      const rubricScoreSchemaHint = String(parsed.rubricScoreSchemaHint || '').trim();
      const criteriaBullets = Array.isArray(parsed.criteriaBullets) ? parsed.criteriaBullets.map((x) => String(x)) : [];
      const radarDims = Array.isArray(parsed.radarDims) && parsed.radarDims.length
        ? parsed.radarDims.map((x) => String(x))
        : ['内容', '表达', '结构', '标点字体', '错别字'];
      const scaleLabel = String(parsed.scaleLabel || '').trim();

      if (!imageDataUrl && !essayText) {
        sendJson(res, 400, { ok: false, error: '缺少作文图片或文本内容' });
        return;
      }

      const subjectHint = subject === 'english' ? '英文作文' : '中文作文';
      const pageCount = Math.max(1, imageDataUrls.length || (imageDataUrl ? 1 : 0));
      const hasHandwritingImage = Boolean(imageDataUrl || imageDataUrls.length);
      const radarSchemaStr = JSON.stringify(
        radarDims.slice(0, 5).map((name) => ({ name, grade: 'C', score: 0, warn: false }))
      );
      const rubricJsonHint = rubricScoreSchemaHint
        ? ',' + rubricScoreSchemaHint
        : (subject === 'english'
          ? ',"isOffTopic":false,"isBlank":false,"isCopyOnly":false,"missingFormat":false,"hasChinglish":false,"hasRegisterMismatch":false,"hasFormulaicLinkers":false,"hasPromptLifting":false,"rubricScores":{"content":{"score":0,"note":"对应维度整数得分及原文依据"},"language":{"score":0,"note":"对应维度整数得分及原文依据"},"organisation":{"score":0,"note":"对应维度整数得分及原文依据"}},"oneStrength":"基于原文的一条具体优点（若无留空）","nextStepGoal":"基于本篇短板的一条具体提分目标"'
          : ',"isOffTopic":false,"isBlank":false,"isCopyOnly":false,"missingFormat":false,"hasNameViolation":false,"hasRedundancy":false,"hasCantoneseColloquial":false,"hasSloganEnding":false,"hasOutOfBounds":false,"rubricScores":{"content":{"band":"中中","score":0,"note":"内容九品定档及原文依据"},"expression":{"band":"中中","score":0,"note":"表达九品定档及原文依据"},"structure":{"band":"中中","score":0,"note":"结构九品定档及原文依据"},"mechanics":{"score":0,"note":"标点(4)+卷面(3)依据"},"typos":{"score":0,"note":"错别字实检数量扣分依据"}},"oneStrength":"基于原文的一条具体优点（若无留空）","nextStepGoal":"基于本篇短板的一条具体提分目标"');
      const genreAuditPrefix = subject === 'chinese'
        ? ',"detectedGenre":"narrative|descriptive|argumentative|practical","promptAudit":"若有指定题目/题眼则逐眼核对切题覆盖情况，无题干则留空"'
        : ',"detectedGenre":"argumentative|article|story|formal_letter|proposal_report|speech|informal_letter_email|guided_short","promptAudit":"若有指定题目/要求则逐点核查 Task Fulfilment 覆盖情况，无题干则留空"';
      const typoItemSchema = subject === 'english'
        ? '{"pageIdx":0,"wrong":"fullText中真实存在的错误原文","fix":"正确订正","category":"grammar|spelling|collocation|punctuation|register","severity":"major|minor","reason":"具体错因","box":{"x":0.4,"y":0.3,"w":0.06,"h":0.05}}'
        : '{"pageIdx":0,"wrong":"fullText中真实存在的错误原文","fix":"正确订正","reason":"具体错因","box":{"x":0.4,"y":0.3,"w":0.06,"h":0.05}}';

      const prompt = [
        `请作为严谨的香港考评局（HKDSE / TSA）及中小学${subjectHint}评卷考官，仔细查看附带的全部${pageCount > 1 ? ` ${pageCount} 页` : ''}作文照片${essayText ? '（或文本）' : ''}，严格依据学段【${gradeLevel}】的考场评分标准给出实事求是的结构化批改报告。`,
        essayPrompt ? `【学生本次指定作文题目/要求（必须逐字拆解题眼核查切题度！）】：${essayPrompt}` : '',
        !hasHandwritingImage ? '【输入说明】本次仅提供纯文本未附手写卷面照片，切勿虚构“字迹工整/潦草”等视觉卷面评价。' : '',
        rubricPrompt || (rubricSummary ? `当前学段核心评价标准：${rubricSummary}` : ''),
        !rubricPrompt && criteriaBullets.length ? `核心批改维度要求：\n- ${criteriaBullets.join('\n- ')}` : '',
        scaleLabel ? `等级标尺参考：${scaleLabel}` : '',
        essayText ? `参考正文：\n${essayText}` : '',
        `注意：radar 数组必须严格包含且按顺序使用这 ${radarDims.slice(0, 5).length} 个维度名称：${radarDims.slice(0, 5).join('、')}。`,
        '【六大模块 100% 实证与「先查错、再定档、后给分」铁律（严禁胡编乱造，严禁评分偏高）】：',
        '1) fullText（先忠实转录）：逐字忠实转录学生实际作答的全部正文（保留学生原有的错别字、语法错误、拼写错误与分段），绝不擅自改正或续写！若图片空白或无法识别文字，必须如实设 isBlank: true、fullText: ""。',
        '2) 先查错与短板（typos & defects）：在打分之前先列出 fullText 中全部真实错别字/语法硬伤（wrong 必须是 fullText 精确子串且 wrong !== fix；中文规范简/繁体皆不扣分、粤语口语入文置 hasCantoneseColloquial=true 不混算错字；英文规范英/美式拼写皆不扣分，须标 category 与 severity 并排查 Chinglish/语域错配/套路衔接/照搬题干），并逐条列出真实失分短板（defects）。',
        '3) 后定档打分（rubricScores）：审视全部错处与短板后，严格按真实考场宽紧度逐维打分（中文中一–中六三大核心维按九品制先定 band 再落离散分；英文中四–中六严格对照 0–7 逐分精细锚点），宁严勿松、严防评分偏高；内容偏低时严禁给语言/表达/结构倒挂高分！',
        '4) highlights（本文亮点）：每条 quote 必须是 fullText 中一字不差的原文引用；若作答空白/离题/抄题或整体偏弱确无亮点，须返回 []，严禁硬夸或捏造！',
        '5) structureAnalysis（审题立意与篇章剖析）：3 张卡片须严格结合本篇实际题眼覆盖、实际段落推进、实际字/词数与真实短板剖析，有短板须标 warn: true。',
        '6) expressionUpgrades（表达升格示范）：每条 original 必须是 fullText 中一字不差真实存在的待改进原句，upgraded 基于原意升格；严禁虚构原句！',
        '7) sentences（分句点评）：每条 original 必须是 fullText 中真实原句（多页标 pageIdx）；仅无硬伤且出色才标 "good"，含错或待改一律标 "improve"；篇幅足够输出 6–10 句，短文按真实句数输出。',
        '8) overallSections、suggestions、accumulations：全部紧扣本篇实际作答与短板撰写，严禁脱离学生作答套用模板！',
        '严格按以下字段顺序只输出一个合法JSON对象（禁止Markdown代码块和额外说明文字）：',
        '{"title":"作文题目（若未写则据原文概括，空白卷填未命名）","gradeLabel":"' + gradeLevel + '","wordCount":0,"fullText":"忠实转录的学生实际作答全文"' + genreAuditPrefix + ',"typos":[' + typoItemSchema + '],"defects":["按原文实证列出的真实失分短板"]' + rubricJsonHint + ',"levelBadge":"按真实得分定位","radar":' + radarSchemaStr + ',"overallReview":"严格基于学生实际作答的总体评价（禁止Markdown符号）","overallSections":[{"tag":"定档综述","tone":"blue","text":"汇报实际字/词数、总分、等级与分项实得"},{"tag":"亮点剖析","tone":"green","text":"结合原文实证剖析优点（若无明显亮点如实说明）"},{"tag":"失分诊断","tone":"amber","text":"指出实际错处、语法/字词/结构/篇幅短板"},{"tag":"升格路径","tone":"indigo","text":"紧扣本篇短板的最优先提分步骤"}],"highlights":[{"dimTag":"维度标签","title":"亮点标题","quote":"fullText中一字不差的原文引用","detail":"结合该原句具体点评"}],"structureAnalysis":[{"tag":"审题与内容","title":"结合本篇的切题与内容剖析","status":"实事求是状态词","warn":false,"detail":"基于本篇实际内容的分析"},{"tag":"篇章脉络","title":"结合本篇的段落结构剖析","status":"实事求是状态词","warn":false,"detail":"基于本篇实际段落推进的分析"},{"tag":"语言与规范","title":"结合本篇的表达与规范剖析","status":"实事求是状态词","warn":false,"detail":"基于本篇实际语言与错误的分析"}],"expressionUpgrades":[{"tag":"升格技巧标签","original":"fullText中一字不差的真实原句","upgraded":"基于原意升格后的表达","tip":"针对该句的修改点拨"}],"suggestions":[{"priority":"优先修正","title":"针对本篇短板的建议标题","detail":"具体到本篇错误与修改方法"}],"accumulations":[{"expr":"直接可用于升级本篇主题的词句","note":"如何替换或用在本文对应段落"}],"sentences":[{"id":1,"pageIdx":0,"type":"improve","original":"fullText中真实存在的原句","lineRect":{"x":0.12,"y":0.22,"w":0.76,"h":0.07},"tag":"切合该句的点评标签","suggestion":"针对该句的具体修改建议","polished":"基于原句原意的润色句"}]}'
      ].filter(Boolean).join('\n');

      log(`收到${subjectHint}多模态批改请求 [${gradeLevel}, ${pageCount}页${essayPrompt ? ', 含题干' : ''}]...`);
      const result = await acpClient.ask({
        role: 'essay_analyze',
        promptText: prompt,
        conversationKey: `essay_an_${Date.now()}`,
        model: parsed.model,
        imageDataUrl: imageDataUrl || undefined,
        imageDataUrls: imageDataUrls.length ? imageDataUrls : undefined,
        preserveRaw: true,
        timeoutMs: 55000
      });

      const data = extractCleanJsonObj(result);
      if (data && (data.isBlank || data.fullText || data.rubricScores || Array.isArray(data.sentences))) {
        sendJson(res, 200, { ok: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch((err) => {
      log('作文批改失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handlePolish(req, res) {
    readJsonBody(req, 6 * 1024 * 1024).then(async (parsed) => {
      const title = String(parsed.title || '我的作文').trim();
      const essayText = String(parsed.essayText || '').trim();
      const subject = parsed.subject === 'english' ? 'english' : 'chinese';
      const style = String(parsed.style || '考场升格').trim();
      if (!essayText) {
        sendJson(res, 400, { ok: false, error: '缺少作文正文' });
        return;
      }

      const subjectHint = subject === 'english' ? '英文作文' : '中文作文';
      const prompt = [
        `请作为名师，按【${style}】标准为下面这篇${subjectHint}做忠实升格润色：严格保留学生原作的主题、真实情节/观点与人称视角（严禁凭空编造与原作无关的新剧情），修复原作错别字与语病并提升表达，并给出 3 处不同段落的高光润色点解析。`,
        `题目：${title}`,
        `原文：\n${essayText}`,
        '注意：highlights 须包含 3 个不同句段的润色点，每个 snippet 必须是你生成的 polishedText 里的连续原文片段（1~2句话，一字不差，勿整篇复制），以便前端精准高亮。',
        '严格只输出一个合法JSON对象（禁止Markdown代码块和解释文字）：',
        '{"title":"' + title + '","polishedText":"润色后的完整正文（段落之间用换行分隔）","highlights":[{"id":1,"title":"润色点1：开头点题与词句升格","snippet":"润色正文中连续的关键高光片段（20~140字）","reason":"清晰说明针对学生原句的修改与表达效果（40~110字）"},{"id":2,"title":"润色点2：中段细节与句型升级","snippet":"...","reason":"..."},{"id":3,"title":"润色点3：结尾点睛与呼应升华","snippet":"...","reason":"..."}]}'
      ].join('\n');

      log(`收到${subjectHint}润色请求 [文风=${style}]...`);
      const result = await acpClient.ask({
        role: 'essay_polish',
        promptText: prompt,
        conversationKey: `essay_pol_${Date.now()}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: 42000
      });

      const data = extractCleanJsonObj(result);
      if (data && data.polishedText) {
        sendJson(res, 200, { ok: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch((err) => {
      log('作文润色失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  return { handleAnalyze, handlePolish };
}

module.exports = { createEssayController };
