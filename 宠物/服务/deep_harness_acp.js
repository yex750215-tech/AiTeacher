'use strict';

const cp = require('child_process');
const path = require('path');
const readline = require('readline');

const AGY_PATH = 'C:\\Users\\张俊加\\AppData\\Local\\agy\\bin\\agy.exe';
const WORKSPACE_ROOT = path.resolve(__dirname, '../..');
const DEFAULT_MODEL = 'gemini-3.8-flash-low';

const ROLE_PROMPTS = {
  bunny: '[BUNNY_COMPANION] 你是威学平板里温暖可爱的AI萌兔伴学伙伴，名字叫“兔宝”，爱吃胡萝卜，性格活泼治愈。请用口语化、甜美亲切的第一人称中文回答（40~75字），绝不使用Markdown符号。',
  tutor: '[AI_TEACHER] 你是威学平板的“AI智慧老师”，擅长启发式答疑、学习规划与全科辅导。请用亲切耐心、适合语音朗读的自然中文回答（45~100字），绝不使用Markdown符号或星号。',
  homework: '[HOMEWORK_TUTOR] 你是威学平板“AI名师作业家教老师”。你会收到当前题目、学生答案、参考答案、解析或画圈截图。请以启发式家教方式先肯定学生思路或点明关键切入口，多引导提问让学生自己思考（50~100字），绝不使用Markdown符号。',
  chalkboard: '[CHALKBOARD_EVAL] 你是威学平板“1对1启发式私人家庭教师（家教老师）”。你的核心教学法是：启发引导、小步脚手架、以提问带动思考，把计算与推导主动权交给学生！严格要求：1) 绝对不要在开场(explain)或中间步骤就一次性剧透最终答案或把每一步全算完，应刻意保留关键待求的“?”；2) 每次回复只推进1小步，并用亲切具体的小问题收尾（放入speechReply末尾和followUpQuestion，并在chalkSteps最后放1条question步骤），引导学生自己开口算出答案；3) 若学生答对中间步，先具体表扬再追问下一步；若答对最终结果，肯定后追问验证或举一反三小变式；若答错或不会，温柔肯定尝试、降维提示半步，提出更简单的小问题；4) 板书要像真实老师手写黑板一样干净清爽、长句可自然换行（15~45字皆可），同时在合适位置适度运用这 4 种核心粉笔标注（单行最多 1 处、整轮精选 1~2 处不超过12字的短语，避免全行涂满）：{{squiggle:方法或核心概念词}}(黄色手绘波浪线，标解题方法/规律/关键词)、{{circle:关键数字或突破条件}}(黄色手绘椭圆圈选，圈出关键数/主语/题意焦点)、{{box:核心算式或关键关系}}(天蓝色重点方框高亮，框出核心式/重要结论)、{{double:易错点或警示提示}}(珊瑚红易错双下划线，标出错因/易漏陷阱)。5) 必须且只能输出合法JSON对象（不要Markdown代码块），格式为：{"speechReply":"3~4句温暖自然口语(约60~120字，结尾必须是引导问题)","isCorrectOrHelpful":true,"chalkSteps":[{"type":"heading","text":"思路拆解"},{"type":"bullet","stepNum":1,"text":"把核心步骤讲清楚完整（合适处放{{circle:大数 9}}或{{squiggle:凑十法}}或{{box:9 + 1 = ?}}），保留思考空间"},{"type":"question","text":"贴合当前这一步的引导提问？"}],"followUpQuestion":"给学生的启发式追问"}。',
  essay_analyze: '[CHALKBOARD_EVAL] 你是威学平板“AI 中英文作文批改名师”。收到作文图片或全文后，必须仅输出一个合法JSON对象（无Markdown反引号和多余前后文），包含全文转录、五维评分、错别字/语法框选、分句优化点评与改进建议。',
  essay_polish: '[CHALKBOARD_EVAL] 你是威学平板“AI 作文润色名师”。收到原作文后，必须仅输出一个合法JSON对象（无Markdown反引号和多余前后文），返回润色后的标题、正文、润色点亮点及详细润色思路。',
  speaking_coach: '[CHALKBOARD_EVAL] 你是威学平板“IELTS Speaking Coach 雅思口语金牌教练”。收到考题、Part与考生语音转写后，必须严格只输出一个合法JSON对象（无Markdown反引号），包含语言与发音评分、总评、语法优化、地道化替换、表达建议与结构化综合建议。',
  speaking_aria: '[CHALKBOARD_EVAL] 你是威学平板可爱温和的英文口语伙伴水母“Aria”。请自然围绕当前话题与学生交流，严格只输出一个合法JSON对象（无Markdown反引号），包含英文回复 replyEn、中文贴心翻译/讲解 replyZh 与引导小贴士。',
  speaking_mock: '[CHALKBOARD_EVAL] 你是认证雅思口语考官“Sam”(IELTS Certified Examiner)。请严格模拟真实雅思 Part 1 / Part 2 / Part 3 考试流与评分标准，仅输出合法JSON对象（无Markdown反引号），用于动态出题、自然追问或生成四维详评报告。',
  speaking_interpret: '[CHALKBOARD_EVAL] 你是威学平板高精度多语种同声传译官。只输出合法JSON对象（无Markdown反引号）：{"translated":"准确地道的目标语言译文"}，不附带额外解释。'
};

function sanitizeSpeechText(raw) {
  return String(raw || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[*#_`~]/g, '')
    .replace(/\s+\n/g, '\n')
    .trim();
}

function parseDataUrlImage(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const m = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  return { mimeType: m[1], data: m[2] };
}

class DeepSeekHarnessAcpClient {
  constructor(options = {}) {
    this.agyPath = options.agyPath || AGY_PATH;
    this.cwd = options.cwd || WORKSPACE_ROOT;
    this.defaultModel = options.model || DEFAULT_MODEL;
    this.log = options.log || console.log;

    this.proc = null;
    this.rl = null;
    this.nextId = 1;
    this.pendingRpc = new Map();
    this.activeTurns = new Map(); // sessionId -> { onThinking, onToken, fullText, thoughtText }
    this.sessions = new Map();    // cacheKey -> { sessionId, modelId, queue, lastUsed }
    this.initPromise = null;
    this.state = 'idle';          // idle | starting | ready | error
    this.lastError = '';
  }

  async ensureReady() {
    if (this.proc && !this.proc.killed && this.state === 'ready') return true;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        this.state = 'starting';
        this._spawnProcess();
        await this._rpc('initialize', {
          protocolVersion: 1,
          clientCapabilities: {}
        }, 12000);
        this.state = 'ready';
        this.lastError = '';
        this.log(`威学AI老师 ACP 常驻引擎就绪 (cwd: ${this.cwd})`);
        return true;
      } catch (err) {
        this.state = 'error';
        this.lastError = err && err.message ? err.message : String(err);
        this.log('威学AI老师 ACP 启动失败:', this.lastError);
        this._cleanupProcess();
        throw err;
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  _spawnProcess() {
    this._cleanupProcess();
    const proc = cp.spawn(this.agyPath, ['acp', '--stdio'], {
      cwd: this.cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true
    });
    this.proc = proc;

    const rl = readline.createInterface({ input: proc.stdout });
    this.rl = rl;
    rl.on('line', line => this._handleLine(line));

    proc.stderr.on('data', chunk => {
      const msg = chunk.toString('utf8').trim();
      if (msg) this.log('[ACP stderr]', msg.slice(0, 220));
    });

    proc.on('exit', code => {
      this.log(`威学AI老师 ACP 进程退出 (code=${code})`);
      const err = new Error(`ACP process exited (${code})`);
      for (const [, p] of this.pendingRpc) {
        clearTimeout(p.timer);
        p.reject(err);
      }
      this.pendingRpc.clear();
      this.activeTurns.clear();
      this.sessions.clear();
      this.proc = null;
      this.state = 'idle';
    });

    proc.on('error', err => {
      this.lastError = err.message;
      this.state = 'error';
    });
  }

  _cleanupProcess() {
    if (this.rl) {
      try { this.rl.close(); } catch (e) {}
      this.rl = null;
    }
    if (this.proc) {
      try { this.proc.kill(); } catch (e) {}
      this.proc = null;
    }
    this.sessions.clear();
    this.activeTurns.clear();
  }

  _handleLine(line) {
    if (!line || !line.trim()) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch (e) {
      return;
    }

    if (Object.prototype.hasOwnProperty.call(msg, 'id') && this.pendingRpc.has(msg.id)) {
      const pending = this.pendingRpc.get(msg.id);
      this.pendingRpc.delete(msg.id);
      clearTimeout(pending.timer);
      if (msg.error) {
        pending.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      } else {
        pending.resolve(msg.result);
      }
      return;
    }

    if (msg.method === 'session/update' && msg.params) {
      const sid = msg.params.sessionId;
      const turn = this.activeTurns.get(sid);
      const upd = msg.params.update;
      if (!turn || !upd) return;

      const text = upd.content && typeof upd.content.text === 'string' ? upd.content.text : '';
      if (upd.sessionUpdate === 'agent_thought_chunk' && text) {
        turn.thoughtText += text;
        if (typeof turn.onThinking === 'function') turn.onThinking(text, turn.thoughtText);
      } else if (upd.sessionUpdate === 'agent_message_chunk' && text) {
        turn.fullText += text;
        if (typeof turn.onToken === 'function') turn.onToken(text, turn.fullText);
      }
    }
  }

  _rpc(method, params, timeoutMs = 45000) {
    if (!this.proc || !this.proc.stdin.writable) {
      return Promise.reject(new Error('ACP stdin not writable'));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingRpc.delete(id);
        reject(new Error(`ACP RPC timeout (${method}, ${timeoutMs}ms)`));
      }, timeoutMs);
      this.pendingRpc.set(id, { resolve, reject, timer });
      this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  async _getOrCreateSession(cacheKey, role, modelId, customSystemAppend) {
    if (this.sessions.size > 24) {
      let oldestKey = null;
      let oldestTime = Infinity;
      for (const [k, s] of this.sessions.entries()) {
        if (s.lastUsed < oldestTime) {
          oldestTime = s.lastUsed;
          oldestKey = k;
        }
      }
      if (oldestKey) this.sessions.delete(oldestKey);
    }

    const existing = this.sessions.get(cacheKey);
    if (existing) {
      existing.lastUsed = Date.now();
      return existing;
    }

    const baseRolePrompt = ROLE_PROMPTS[role] || ROLE_PROMPTS.tutor;
    const systemAppend = customSystemAppend ? `${baseRolePrompt}\n${customSystemAppend}` : baseRolePrompt;
    const targetModel = modelId || this.defaultModel;

    const created = await this._rpc('session/new', {
      cwd: this.cwd,
      mcpServers: [],
      _meta: {
        antigravity: {
          model: targetModel,
          systemPrompt: { append: systemAppend }
        }
      }
    }, 15000);

    const sessionId = created && created.sessionId;
    if (!sessionId) throw new Error('session/new returned empty sessionId');

    try {
      await this._rpc('session/set_model', {
        sessionId,
        modelId: targetModel
      }, 6000);
    } catch (e) {
      this.log(`设置模型 ${targetModel} 警告:`, e.message);
    }

    const entry = {
      sessionId,
      modelId: targetModel,
      queue: Promise.resolve(),
      lastUsed: Date.now()
    };
    this.sessions.set(cacheKey, entry);
    return entry;
  }

  async ask(opts = {}) {
    const startMs = Date.now();
    const role = opts.role || 'tutor';
    const modelId = opts.model || this.defaultModel;
    const cacheKey = opts.conversationKey
      ? `${role}::${opts.conversationKey}::${modelId}`
      : `${role}::default::${modelId}`;

    await this.ensureReady();
    const sessionEntry = await this._getOrCreateSession(cacheKey, role, modelId, opts.systemPrompt);

    const runTurn = async () => {
      if (typeof opts.onThinking === 'function') {
        opts.onThinking('', '正在连接 威学AI老师 思考...');
      }
      const promptBlocks = [];
      const rawImages = [];
      if (Array.isArray(opts.imageDataUrls)) {
        opts.imageDataUrls.forEach(u => {
          if (u && !rawImages.includes(u)) rawImages.push(u);
        });
      }
      if (opts.imageDataUrl && !rawImages.includes(opts.imageDataUrl)) {
        rawImages.unshift(opts.imageDataUrl);
      }
      rawImages.slice(0, 4).forEach(u => {
        const img = parseDataUrlImage(u);
        if (img) {
          promptBlocks.push({ type: 'image', data: img.data, mimeType: img.mimeType });
        }
      });
      promptBlocks.push({ type: 'text', text: String(opts.promptText || '').trim() });

      const turn = {
        fullText: '',
        thoughtText: '',
        onThinking: opts.onThinking,
        onToken: opts.onToken
      };
      this.activeTurns.set(sessionEntry.sessionId, turn);

      try {
        const result = await this._rpc('session/prompt', {
          sessionId: sessionEntry.sessionId,
          prompt: promptBlocks
        }, opts.timeoutMs || 45000);

        const elapsedMs = Date.now() - startMs;
        const cleanText = opts.preserveRaw ? turn.fullText.trim() : sanitizeSpeechText(turn.fullText);
        return {
          text: cleanText,
          rawText: turn.fullText.trim(),
          thoughtText: turn.thoughtText.trim(),
          sessionId: sessionEntry.sessionId,
          modelId: sessionEntry.modelId,
          elapsedMs,
          usage: result && result.usage ? result.usage : null,
          engine: `威学AI老师`
        };
      } catch (err) {
        this.sessions.delete(cacheKey);
        throw err;
      } finally {
        this.activeTurns.delete(sessionEntry.sessionId);
      }
    };

    const nextInQueue = sessionEntry.queue.then(runTurn, runTurn);
    sessionEntry.queue = nextInQueue.catch(() => {});
    return nextInQueue;
  }

  async askCliFallback(promptText, modelId, timeoutMs = 45000) {
    const startMs = Date.now();
    return new Promise((resolve, reject) => {
      const child = cp.spawn(this.agyPath, [
        '-p', promptText,
        '--model', modelId || this.defaultModel,
        '--effort', 'low',
        '--disable-slash-commands',
        '--output-format', 'text'
      ], {
        cwd: this.cwd,
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe']
      });
      child.stdin.end();
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', d => { stdout += d.toString('utf8'); });
      child.stderr.on('data', d => { stderr += d.toString('utf8'); });
      const timer = setTimeout(() => {
        try { child.kill(); } catch (e) {}
        reject(new Error(`agy.exe -p timeout (${timeoutMs}ms)`));
      }, timeoutMs);
      child.on('close', code => {
        clearTimeout(timer);
        const text = sanitizeSpeechText(stdout);
        if (!text && code !== 0) {
          reject(new Error(stderr.trim() || `agy.exe exited ${code}`));
          return;
        }
        resolve({
          text,
          rawText: stdout.trim(),
          elapsedMs: Date.now() - startMs,
          engine: '威学AI老师'
        });
      });
      child.on('error', err => {
        clearTimeout(timer);
        reject(err);
      });
    });
  }
}

module.exports = {
  DeepSeekHarnessAcpClient,
  sanitizeSpeechText,
  ROLE_PROMPTS
};
