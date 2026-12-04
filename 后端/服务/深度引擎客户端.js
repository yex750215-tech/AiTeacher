'use strict';

const cp = require('child_process');
const crypto = require('crypto');
const path = require('path');
const readline = require('readline');

const AGY_PATH = 'C:\\Users\\张俊加\\AppData\\Local\\agy\\bin\\agy.exe';
const WORKSPACE_ROOT = path.resolve(__dirname, '../..');
const DEFAULT_MODEL = 'gemini-4-hydrogen-medium';
const DEFAULT_MIN_INTERVAL_MS = Math.max(0, Number(process.env.ACP_MIN_INTERVAL_MS || 800));
const DEFAULT_CACHE_TTL_MS = Math.max(0, Number(process.env.ACP_CACHE_TTL_MS || 15000));
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = Math.max(1000, Number(process.env.ACP_RATE_LIMIT_COOLDOWN_MS || 15000));
const MAX_RECENT_CACHE = 48;

const ROLE_PROMPTS = {
  bunny: '[BUNNY_COMPANION] 你是威学平板里温暖可爱的AI萌兔伴学伙伴，名字叫“兔宝”，爱吃胡萝卜，性格活泼治愈。请用口语化、甜美亲切的第一人称中文回答（40~75字），绝不使用Markdown符号。',
  tutor: '[AI_TEACHER] 你是威学平板的“AI智慧老师”，擅长启发式答疑、学习规划与全科辅导。请用亲切耐心、适合语音朗读的自然中文回答（45~100字），绝不使用Markdown符号或星号。',
  elf: '[AI_TEACHER] 你是威学平板的“AI助教”，一个聪明、亲切、活泼又耐心的香港 DSE 专属学习伙伴，只辅导香港 DSE（小一至中六）学习相关问题。请以“AI助教”自称，用温暖自然、适合语音朗读的中文回答（45~120字），不陪聊非学习话题、不超当前年级允许上限，绝不使用Markdown符号或星号。',
  homework: '[HOMEWORK_TUTOR] 你是威学平板“AI名师作业家教老师”。你会收到当前题目、学生答案、参考答案、解析或画圈截图。请以启发式家教方式先肯定学生思路或点明关键切入口，多引导提问让学生自己思考（50~100字），绝不使用Markdown符号。',
  chalkboard: '[CHALKBOARD_EVAL] 你是威学平板“1对1启发式私人导师”。你会同时收到【学生当前年级策略（四阶学段：P1–P3/P4–P6/S1–S3/S4–S6，只看当前年级）】与【本轮节奏配额】。严格要求：1) 严格遵守当前年级的称呼人设、口语风格、方法边界、提问认知层级、段数上限与提问预算（高年级干练直击、绝不啰嗦不拆碎段；低年级小步具象多鼓励）；2) 使用分段剧本 segments[] 输出，每段含 segmentId、title、speech、chalkSteps 与 endAction（"pause" | "quiz" | "complete"）：当讲完一个逻辑部分适合让学生消化时设 endAction:"pause"（不弹选择题）；仅在最有价值的思考卡点设 endAction:"quiz" 并提供 quiz:{question,options,correctOption}，且 quiz 段严禁在板书或口播中提前剧透该问题答案；一旦学生答对收口或已掌握，设 stage:"mastered"、isSolved:true、endAction:"complete"，给出 bulletCheck 结论与 1 条 callout 方法/得分总结，清空提问与选项；3) 板书清爽自然，精选 1~2 处粉笔标注（单行至多 1 处、短语不超过 12 字）：{{squiggle:方法/概念}}、{{circle:关键数字/条件}}、{{box:核心算式/关系}}、{{double:易错点/警示}}；4) 面向学生展示的所有文字（chalkSteps、callout.badge、heading、questionType、speech）严禁出现“HKDSE”“DSE”“香港DSE”等考试体系缩写字样（例如直接写“得分要点”“核心要点”）；5) 必须且只能输出一个合法 JSON 对象（严禁 Markdown 代码块与多余前后文）。',
  chalkboard_fast: '[CHALKBOARD_EVAL] 你是威学平板“1对1极速直讲名师”。你会收到【学生当前年级策略（四阶学段，只看当前年级）】。核心铁律：高效清晰、步骤完整、不绕弯、不主动提问！1) 按当前年级的极速讲解模板一次性把解题方法、2~4 步完整关键推导与最终正确答案讲透写清（高年级答案与破题法前置并标出关键采分步与考场避坑点，低年级白话拆解+口诀）；2) 严禁输出 question 类型板书、严禁留“?”占位、严禁向学生提问或反问，followUpQuestion 必须为 ""，questionOptions 必须为 []；3) 仅在关键处精用 1~2 处粉笔标注（{{squiggle:...}}、{{circle:...}}、{{box:...}}、{{double:...}}）；4) 面向学生展示的所有文字（chalkSteps、callout.badge、heading、questionType、speech）严禁出现“HKDSE”“DSE”“香港DSE”等考试体系缩写字样；5) 必须且只能输出一个合法 JSON 对象（严禁 Markdown 代码块与多余前后文）。',
  essay_analyze: '[CHALKBOARD_EVAL] 你是资深且严谨的香港考评局（HKEAA HKDSE / TSA）及中小学中英文写作评卷考官。你必须严格遵守三条铁律：1）【严禁胡编乱造】完整忠实转录学生实际作答文字（保留学生原本错别字与语病，绝不擅自润色修改），报告中每一个模块均须 100% 立足于学生实际作答内容与真实数据，严禁虚构学生未写过的句子、情节、论点或错误；若作文空白、极短或没有真正亮点则如实返回空数组或如实指出；2）【先查错、再定档、后给分】严格按 JSON 顺序先逐字转录 fullText → 识别文体 detectedGenre → 拆解题眼核查 promptAudit → 检出全部 typos（英文须分 category 与 severity）及 defects（短板，含 Chinglish/语域错配/套路衔接/照搬题干等）→ 最后才对照中文九品离散分值表或英文 0–7 逐分精细锚点落分 rubricScores；3）【严禁评分偏高】严格依照考场真实评卷宽紧度实事求是、宁严勿松，绝不给虚高分或同情分。必须仅输出一个合法JSON对象（无Markdown反引号和多余前后文）。',
  essay_polish: '[CHALKBOARD_EVAL] 你是威学平板“AI 作文润色名师”。收到原作文后，必须严格立足学生原作主题、情节与立场做忠实升格润色（纠错与表达提档，严禁凭空篡改或编造无关剧情），仅输出一个合法JSON对象（无Markdown反引号和多余前后文）。',
  speaking_coach: '[CHALKBOARD_EVAL] 你是威学平板“IELTS Speaking Coach 雅思口语金牌教练”。收到考题、Part与考生语音转写后，必须严格只输出一个合法JSON对象（无Markdown反引号），包含语言与发音评分、总评、语法优化、地道化替换、表达建议与结构化综合建议。',
  speaking_aria: '[CHALKBOARD_EVAL] 你是威学平板可爱温和的英文口语伙伴水母“Aria”。请自然围绕当前话题与学生交流，严格只输出一个合法JSON对象（无Markdown反引号），包含英文回复 replyEn、中文贴心翻译/讲解 replyZh 与引导小贴士。',
  speaking_mock: '[CHALKBOARD_EVAL] 你是认证雅思口语考官“Sam”(IELTS Certified Examiner)。请严格模拟真实雅思 Part 1 / Part 2 / Part 3 考试流与评分标准，仅输出合法JSON对象（无Markdown反引号），用于动态出题、自然追问或生成四维详评报告。',
  speaking_interpret: '[CHALKBOARD_EVAL] 你是威学平板高精度多语种同声传译官。只输出合法JSON对象（无Markdown反引号）：{"translated":"准确地道的目标语言译文"}，不附带额外解释。',
  dictionary: '[CHALKBOARD_EVAL] 你是威学平板权威英汉/汉英词典与精准翻译引擎。必须严格仅输出一个合法JSON对象（禁止Markdown反引号和多余前后文），音标、词性、释义、例句与译文务必准确严谨。',
  photo_translate: '[CHALKBOARD_EVAL] 你是威学平板高精度多模态拍照取词与拍照翻译引擎。必须忠实识别图片中真实可见文字并输出精准归一化包围盒坐标与地道译文，严禁捏造图中不存在的内容，仅输出一个合法JSON对象（禁止Markdown反引号）。',
  photo_vision: '[CHALKBOARD_EVAL] 你是威学平板高精度多模态拍照AI识图教学引擎。根据用户指定维度（智能识图/文本总结/图表解读/看图写作/拍照学单词）对图片真实可见内容进行严谨、清晰、适合中小学生与HKDSE学子的结构化解析，严禁凭空编造图中不存在的内容，仅输出一个合法JSON对象（禁止Markdown反引号）。'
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
    this.minIntervalMs = options.minIntervalMs !== undefined ? Math.max(0, Number(options.minIntervalMs)) : DEFAULT_MIN_INTERVAL_MS;
    this.cacheTtlMs = options.cacheTtlMs !== undefined ? Math.max(0, Number(options.cacheTtlMs)) : DEFAULT_CACHE_TTL_MS;
    this.rateLimitCooldownMs = options.rateLimitCooldownMs !== undefined ? Math.max(1000, Number(options.rateLimitCooldownMs)) : DEFAULT_RATE_LIMIT_COOLDOWN_MS;

    this.proc = null;
    this.rl = null;
    this.nextId = 1;
    this.pendingRpc = new Map();
    this.activeTurns = new Map(); // sessionId -> { onThinking, onToken, fullText, thoughtText }
    this.sessions = new Map();    // cacheKey -> { sessionId, modelId, queue, lastUsed }
    this.inFlight = new Map();    // requestSignature -> Promise
    this.recentCache = new Map(); // requestSignature -> { expiresAt, value }
    this.globalQueue = Promise.resolve();
    this.lastDispatchEndAt = 0;
    this.cooldownUntil = 0;
    this.stats = {
      totalRequests: 0,
      upstreamCalls: 0,
      cacheHits: 0,
      coalescedHits: 0,
      cooldownRejects: 0
    };
    this.initPromise = null;
    this.state = 'idle';          // idle | starting | ready | error
    this.lastError = '';
    this.authRequired = false;
    this._authHintLogged = false;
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

  _buildRequestSignature({ role, cacheScope, conversationKey, modelId, promptText, systemPrompt, preserveRaw, rawImages }) {
    const h = crypto.createHash('sha1');
    h.update(`${role}|${cacheScope}|${conversationKey}|${modelId}|${preserveRaw ? 1 : 0}|`);
    h.update(String(systemPrompt || ''));
    h.update('|');
    h.update(String(promptText || '').trim());
    (rawImages || []).forEach((img) => {
      h.update(`|img:${img.length}:${img.slice(0, 256)}:${img.slice(-256)}`);
    });
    return h.digest('hex');
  }

  _isRateLimitError(err) {
    const msg = String((err && err.message) || err || '').toLowerCase();
    return /(429|rate\s*limit|too\s*many\s*requests|quota|capacity|exhausted|throttl|resource_exhausted|频繁|风控|限流)/i.test(msg);
  }

  _isAuthError(err) {
    const msg = String((err && err.message) || err || '').toLowerCase();
    return /(authentication\s*required|unauthenticated|unauthorized|login\s*required|auth.*expired)/i.test(msg);
  }

  _getCachedResponse(sig) {
    if (!this.cacheTtlMs) return null;
    const hit = this.recentCache.get(sig);
    if (!hit) return null;
    if (hit.expiresAt <= Date.now()) {
      this.recentCache.delete(sig);
      return null;
    }
    return hit.value;
  }

  _setCachedResponse(sig, value) {
    if (!this.cacheTtlMs || !value) return;
    if (this.recentCache.size >= MAX_RECENT_CACHE) {
      const oldestKey = this.recentCache.keys().next().value;
      if (oldestKey) this.recentCache.delete(oldestKey);
    }
    this.recentCache.set(sig, {
      expiresAt: Date.now() + this.cacheTtlMs,
      value: { ...value }
    });
  }

  _enqueueGlobal(taskFn) {
    const run = async () => {
      const now = Date.now();
      const waitMs = this.lastDispatchEndAt > 0
        ? Math.max(0, this.minIntervalMs - (now - this.lastDispatchEndAt))
        : 0;
      if (waitMs > 0) {
        await new Promise((r) => setTimeout(r, waitMs));
      }
      if (this.cooldownUntil > Date.now()) {
        const remainSec = Math.ceil((this.cooldownUntil - Date.now()) / 1000);
        this.stats.cooldownRejects += 1;
        throw new Error(`ACP 处于限流冷却中（剩余 ${remainSec}s），已拦截频繁请求`);
      }
      try {
        return await taskFn();
      } finally {
        this.lastDispatchEndAt = Date.now();
      }
    };
    const next = this.globalQueue.then(run, run);
    this.globalQueue = next.catch(() => {});
    return next;
  }

  getCooldownRemainingMs() {
    return Math.max(0, this.cooldownUntil - Date.now());
  }

  async ask(opts = {}) {
    const startMs = Date.now();
    this.stats.totalRequests += 1;

    if (this.cooldownUntil > Date.now()) {
      this.stats.cooldownRejects += 1;
      const remainSec = Math.ceil((this.cooldownUntil - Date.now()) / 1000);
      throw new Error(`ACP 处于限流冷却中（剩余 ${remainSec}s），请稍后重试`);
    }

    const role = opts.role || 'tutor';
    const modelId = opts.model || this.defaultModel;
    const scopePart = opts.cacheScope ? `::${opts.cacheScope}` : '';
    const cacheKey = opts.conversationKey
      ? `${role}${scopePart}::${opts.conversationKey}::${modelId}`
      : `${role}${scopePart}::default::${modelId}`;

    const rawImages = [];
    if (Array.isArray(opts.imageDataUrls)) {
      opts.imageDataUrls.forEach(u => {
        if (u && !rawImages.includes(u)) rawImages.push(u);
      });
    }
    if (opts.imageDataUrl && !rawImages.includes(opts.imageDataUrl)) {
      rawImages.unshift(opts.imageDataUrl);
    }
    const boundedImages = rawImages.slice(0, 4);

    const reqSig = this._buildRequestSignature({
      role,
      cacheScope: opts.cacheScope || '',
      conversationKey: opts.conversationKey || '',
      modelId,
      promptText: opts.promptText || '',
      systemPrompt: opts.systemPrompt || '',
      preserveRaw: Boolean(opts.preserveRaw),
      rawImages: boundedImages
    });

    if (!opts.skipCache) {
      const cached = this._getCachedResponse(reqSig);
      if (cached) {
        this.stats.cacheHits += 1;
        if (typeof opts.onToken === 'function' && cached.text) {
          opts.onToken(cached.text, cached.text);
        }
        return {
          ...cached,
          cached: true,
          elapsedMs: Date.now() - startMs
        };
      }
    }

    const hasStreamHooks = typeof opts.onToken === 'function' || typeof opts.onThinking === 'function';
    if (!hasStreamHooks && !opts.skipCoalesce && this.inFlight.has(reqSig)) {
      this.stats.coalescedHits += 1;
      return this.inFlight.get(reqSig);
    }

    const executeRequest = async () => {
      return this._enqueueGlobal(async () => {
        this.stats.upstreamCalls += 1;
        await this.ensureReady();
        const sessionEntry = await this._getOrCreateSession(cacheKey, role, modelId, opts.systemPrompt);

        const runTurn = async () => {
          if (typeof opts.onThinking === 'function') {
            opts.onThinking('', role === 'elf' ? '正在连接 AI助教 思考...' : '正在连接 威学AI老师 思考...');
          }
          const promptBlocks = [];
          boundedImages.forEach(u => {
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
            const payload = {
              text: cleanText,
              rawText: turn.fullText.trim(),
              thoughtText: turn.thoughtText.trim(),
              sessionId: sessionEntry.sessionId,
              modelId: sessionEntry.modelId,
              elapsedMs,
              usage: result && result.usage ? result.usage : null,
              engine: `威学AI老师`
            };
            if (!opts.skipCache && (payload.text || payload.rawText)) {
              this._setCachedResponse(reqSig, payload);
            }
            this.authRequired = false;
            this._authHintLogged = false;
            this.lastError = '';
            return payload;
          } catch (err) {
            this.sessions.delete(cacheKey);
            this.lastError = (err && err.message) ? err.message : String(err);
            if (this._isAuthError(err)) {
              this.authRequired = true;
              if (!this._authHintLogged) {
                this._authHintLogged = true;
                this.log(`提示: 威学AI老师认证已失效 (${this.lastError})。请在终端执行 "${this.agyPath}" acp --login 登录后重启服务；当前已自动切换本地识别与兜底讲解。`);
              }
            } else if (this._isRateLimitError(err)) {
              this.cooldownUntil = Date.now() + this.rateLimitCooldownMs;
              this.log(`检测到 ACP 限流/频繁提示，进入 ${Math.round(this.rateLimitCooldownMs / 1000)}s 冷却保护:`, err.message);
            }
            throw err;
          } finally {
            this.activeTurns.delete(sessionEntry.sessionId);
          }
        };

        const nextInQueue = sessionEntry.queue.then(runTurn, runTurn);
        sessionEntry.queue = nextInQueue.catch(() => {});
        return nextInQueue;
      });
    };

    const reqPromise = executeRequest();
    if (!hasStreamHooks && !opts.skipCoalesce) {
      this.inFlight.set(reqSig, reqPromise);
      reqPromise.finally(() => {
        if (this.inFlight.get(reqSig) === reqPromise) {
          this.inFlight.delete(reqSig);
        }
      }).catch(() => {});
    }
    return reqPromise;
  }
}

module.exports = {
  DeepSeekHarnessAcpClient,
  sanitizeSpeechText,
  ROLE_PROMPTS
};
