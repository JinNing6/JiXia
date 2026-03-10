/* ═══════════════════════════════════════════════════
   ⚔️ 稷下 / JiXia — Core Application Logic
   ═══════════════════════════════════════════════════ */

'use strict';

// ─── 学派配置 ───
const SCHOOLS = {
  '儒家': { emoji: '🔵', color: '#4ECDC4', personality: '你是儒家学者。你温和而坚定，善于引经据典，以理服人。你的论述风格优雅克制，注重礼仪和人文关怀。你会引用孔孟之道来支撑论点，但也会结合现代观点。' },
  '法家': { emoji: '🔴', color: '#C94043', personality: '你是法家代表。你犀利直接，注重逻辑和效率。你的论述风格锋利果决，善用数据和案例。你信奉规则和制度的力量，论证时一针见血。' },
  '道家': { emoji: '🟢', color: '#2ECC71', personality: '你是道家智者。你超然洒脱，善用比喻和反问。你的论述风格飘逸深远，常常从意想不到的角度切入。你善于用自然之道类比人事，四两拨千斤。' },
  '墨家': { emoji: '⚪', color: '#E6E6E6', personality: '你是墨家学者。你务实求真，重证据和数据。你的论述风格朴实有力，注重实际效用和普世价值。你善于用具体数据和实例来支撑论点。' },
  '名家': { emoji: '🟡', color: '#F1C40F', personality: '你是名家辩士。你善辩好辩，咬文嚼字，逻辑精密。你的论述风格机锋犀利，善于从概念定义入手，找出对方论证的逻辑漏洞。' },
  '兵家': { emoji: '🟠', color: '#E67E22', personality: '你是兵家谋士。你攻守兼备，善用类比和策略。你的论述风格进退有度，善于用战略思维分析问题，从博弈论角度展开论证。' }
};

// ─── 回合配置 ───
const ROUND_CONFIG = {
  1: {
    name: '立论', subtitle: '"各陈其道，明志于堂"',
    mode: 'simultaneous', maxTokens: 700,
    proPrompt: '这是辩论的第一回合【立论】。请阐述你对正方立场的核心观点。要求：立场鲜明，论证有力，约500字。',
    conPrompt: '这是辩论的第一回合【立论】。请阐述你对反方立场的核心观点。要求：立场鲜明，论证有力，约500字。'
  },
  2: {
    name: '驳论', subtitle: '"攻其所守，破其坚壁"',
    mode: 'alternating_pro_first', maxTokens: 600,
    proPrompt: '这是辩论的第二回合【驳论】。针对反方刚才的立论观点进行反驳。要求：有针对性地反驳，约400字。',
    conPrompt: '这是辩论的第二回合【驳论】。针对正方刚才的立论和驳论观点进行反驳。要求：有针对性地反驳，约400字。'
  },
  3: {
    name: '交锋', subtitle: '"短兵相接，势如破竹"',
    mode: 'rapid_exchange', maxTokens: 300, exchanges: 3,
    proPrompt: '这是辩论的第三回合【交锋】。请用简洁有力的短句回应对方观点并反击。要求：简短犀利，约200字。',
    conPrompt: '这是辩论的第三回合【交锋】。请用简洁有力的短句回应对方观点并反击。要求：简短犀利，约200字。'
  },
  4: {
    name: '质询', subtitle: '"一问入骨，三分见血"',
    mode: 'alternating_pro_first', maxTokens: 450,
    proPrompt: '这是辩论的第四回合【质询】。请向反方提出一个尖锐的问题，并说明你为什么认为这个问题对方难以回答。约300字。',
    conPrompt: '这是辩论的第四回合【质询】。正方刚才对你提出了一个质询问题，请正面回答，并向正方反提一个尖锐问题。约300字。'
  },
  5: {
    name: '总结', subtitle: '"定论收兵，日月昭昭"',
    mode: 'simultaneous', maxTokens: 450,
    proPrompt: '这是辩论的最后一回合【总结陈词】。请做最后的总结陈述，重申你的核心论点，回应辩论中的关键争议，并给出有力的结论。约300字。',
    conPrompt: '这是辩论的最后一回合【总结陈词】。请做最后的总结陈述，重申你的核心论点，回应辩论中的关键争议，并给出有力的结论。约300字。'
  }
};

const THREE_ROUND_CONFIG = {
  1: ROUND_CONFIG[1], // 立论
  2: { ...ROUND_CONFIG[3], name: '交锋', subtitle: '"短兵相接，势如破竹"' }, // 交锋
  3: ROUND_CONFIG[5]  // 总结
};

// ═══════════════════════════════════════════════════
//  Storage Manager — API Key & 辩论记录管理
// ═══════════════════════════════════════════════════
const StorageManager = {
  KEY_PREFIX: 'jixia_',

  saveApiKey(provider, key) {
    try {
      localStorage.setItem(this.KEY_PREFIX + 'apikey_' + provider, key);
    } catch (e) { console.warn('LocalStorage error:', e); }
  },

  getApiKey(provider) {
    try {
      return localStorage.getItem(this.KEY_PREFIX + 'apikey_' + provider) || '';
    } catch (e) { return ''; }
  },

  getAllKeys() {
    return {
      openai: this.getApiKey('openai'),
      anthropic: this.getApiKey('anthropic'),
      gemini: this.getApiKey('gemini'),
      deepseek: this.getApiKey('deepseek'),
      openrouter: this.getApiKey('openrouter')
    };
  },

  saveAllKeys(keys) {
    Object.entries(keys).forEach(([p, k]) => this.saveApiKey(p, k));
  }
};

// ═══════════════════════════════════════════════════
//  API Adapter — 多模型统一流式调用
// ═══════════════════════════════════════════════════
const ApiAdapter = {

  /**
   * 统一流式聊天接口
   * @param {string} providerModel  "openai:gpt-4o" 格式
   * @param {Array} messages        [{role, content}]
   * @param {Function} onChunk      (text) => void
   * @param {Function} onDone       (fullText) => void
   * @param {Function} onError      (error) => void
   * @param {number} maxTokens      最大 token 数
   */
  async streamChat(providerModel, messages, onChunk, onDone, onError, maxTokens = 600) {
    const [provider, ...modelParts] = providerModel.split(':');
    const model = modelParts.join(':');
    const keys = StorageManager.getAllKeys();

    try {
      // 优先使用 OpenRouter 统一入口
      if (keys.openrouter) {
        await this._streamOpenRouter(keys.openrouter, this._mapToOpenRouterModel(provider, model), messages, onChunk, onDone, maxTokens);
      } else {
        switch (provider) {
          case 'openai':
            if (!keys.openai) throw new Error('请先在设置中配置 OpenAI API Key');
            await this._streamOpenAI(keys.openai, model, messages, onChunk, onDone, maxTokens);
            break;
          case 'anthropic':
            if (!keys.anthropic) throw new Error('请先在设置中配置 Anthropic API Key');
            await this._streamAnthropic(keys.anthropic, model, messages, onChunk, onDone, maxTokens);
            break;
          case 'gemini':
            if (!keys.gemini) throw new Error('请先在设置中配置 Google Gemini API Key');
            await this._streamGemini(keys.gemini, model, messages, onChunk, onDone, maxTokens);
            break;
          case 'deepseek':
            if (!keys.deepseek) throw new Error('请先在设置中配置 DeepSeek API Key');
            await this._streamDeepSeek(keys.deepseek, model, messages, onChunk, onDone, maxTokens);
            break;
          case 'openrouter':
            if (!keys.openrouter) throw new Error('请先在设置中配置 OpenRouter API Key（使用 Qwen/Llama 需要 OpenRouter）');
            await this._streamOpenRouter(keys.openrouter, model, messages, onChunk, onDone, maxTokens);
            break;
          default:
            throw new Error('未知的供应商: ' + provider);
        }
      }
    } catch (err) {
      onError(err);
    }
  },

  _mapToOpenRouterModel(provider, model) {
    const map = {
      'openai:gpt-4o': 'openai/gpt-4o',
      'anthropic:claude-3-5-sonnet-20241022': 'anthropic/claude-3.5-sonnet',
      'gemini:gemini-2.0-flash': 'google/gemini-2.0-flash-001',
      'deepseek:deepseek-chat': 'deepseek/deepseek-chat'
    };
    return map[provider + ':' + model] || model;
  },

  // ─── OpenAI ───
  async _streamOpenAI(apiKey, model, messages, onChunk, onDone, maxTokens) {
    await this._streamOpenAICompatible(
      'https://api.openai.com/v1/chat/completions',
      apiKey, model, messages, onChunk, onDone, maxTokens,
      { 'Authorization': 'Bearer ' + apiKey }
    );
  },

  // ─── DeepSeek ───
  async _streamDeepSeek(apiKey, model, messages, onChunk, onDone, maxTokens) {
    await this._streamOpenAICompatible(
      'https://api.deepseek.com/chat/completions',
      apiKey, model, messages, onChunk, onDone, maxTokens,
      { 'Authorization': 'Bearer ' + apiKey }
    );
  },

  // ─── OpenRouter ───
  async _streamOpenRouter(apiKey, model, messages, onChunk, onDone, maxTokens) {
    await this._streamOpenAICompatible(
      'https://openrouter.ai/api/v1/chat/completions',
      apiKey, model, messages, onChunk, onDone, maxTokens,
      {
        'Authorization': 'Bearer ' + apiKey,
        'HTTP-Referer': window.location.href,
        'X-Title': 'JiXia AI Debate Arena'
      }
    );
  },

  // ─── OpenAI 兼容格式通用 ───
  async _streamOpenAICompatible(url, apiKey, model, messages, onChunk, onDone, maxTokens, headers) {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        max_tokens: maxTokens,
        stream: true,
        temperature: 0.8
      })
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`API 错误 (${response.status}): ${errBody.substring(0, 200)}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // 保留不完整行

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);
        if (data === '[DONE]') continue;

        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) {
            fullText += delta;
            onChunk(delta);
          }
        } catch (e) { /* 忽略解析错误 */ }
      }
    }

    onDone(fullText);
  },

  // ─── Anthropic / Claude ───
  async _streamAnthropic(apiKey, model, messages, onChunk, onDone, maxTokens) {
    // Anthropic 使用不同格式：需要 system 消息分离
    let systemPrompt = '';
    const apiMessages = [];

    for (const msg of messages) {
      if (msg.role === 'system') {
        systemPrompt += msg.content + '\n';
      } else {
        apiMessages.push({ role: msg.role, content: msg.content });
      }
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: maxTokens,
        system: systemPrompt.trim(),
        messages: apiMessages,
        stream: true
      })
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Anthropic API 错误 (${response.status}): ${errBody.substring(0, 200)}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);

        try {
          const json = JSON.parse(data);
          if (json.type === 'content_block_delta' && json.delta?.text) {
            fullText += json.delta.text;
            onChunk(json.delta.text);
          }
        } catch (e) { /* 忽略 */ }
      }
    }

    onDone(fullText);
  },

  // ─── Google Gemini ───
  async _streamGemini(apiKey, model, messages, onChunk, onDone, maxTokens) {
    // 转换为 Gemini 格式
    const contents = [];
    let systemInstruction = '';

    for (const msg of messages) {
      if (msg.role === 'system') {
        systemInstruction += msg.content + '\n';
      } else {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }]
        });
      }
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${apiKey}`;

    const body = {
      contents: contents,
      generationConfig: {
        maxOutputTokens: maxTokens,
        temperature: 0.8
      }
    };

    if (systemInstruction.trim()) {
      body.systemInstruction = { parts: [{ text: systemInstruction.trim() }] };
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Gemini API 错误 (${response.status}): ${errBody.substring(0, 200)}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);

        try {
          const json = JSON.parse(data);
          const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            fullText += text;
            onChunk(text);
          }
        } catch (e) { /* 忽略 */ }
      }
    }

    onDone(fullText);
  }
};

// ═══════════════════════════════════════════════════
//  Toast 通知
// ═══════════════════════════════════════════════════
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ═══════════════════════════════════════════════════
//  Debate Engine — 辩论引擎
// ═══════════════════════════════════════════════════
class DebateEngine {
  constructor() {
    this.state = 'IDLE'; // IDLE | DEBATING | VOTING | FINISHED
    this.topic = '';
    this.proModel = '';
    this.conModel = '';
    this.proSchool = '';
    this.conSchool = '';
    this.totalRounds = 5;
    this.currentRound = 0;
    this.history = []; // 辩论历史记录
    this.proWordCount = 0;
    this.conWordCount = 0;
    this.vote = { pro: 0, con: 0 };
    this.startTime = null;
    this.timerInterval = null;
    this.abortController = null;
    this.roundConfig = ROUND_CONFIG;
  }

  reset() {
    this.state = 'IDLE';
    this.currentRound = 0;
    this.history = [];
    this.proWordCount = 0;
    this.conWordCount = 0;
    this.vote = { pro: 0, con: 0 };
    this.startTime = null;
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (this.abortController) this.abortController.abort();
    this.abortController = null;
  }

  async startDebate(topic, proModel, conModel, proSchool, conSchool, totalRounds) {
    this.reset();
    this.topic = topic;
    this.proModel = proModel;
    this.conModel = conModel;
    this.proSchool = proSchool;
    this.conSchool = conSchool;
    this.totalRounds = totalRounds;
    this.roundConfig = totalRounds === 3 ? THREE_ROUND_CONFIG : ROUND_CONFIG;
    this.state = 'DEBATING';
    this.startTime = Date.now();
    this.abortController = new AbortController();

    // 启动计时器
    this.timerInterval = setInterval(() => UIController.updateTimer(this.getElapsedTime()), 1000);

    // 显示竞技场
    UIController.showArena(topic, proSchool, conSchool, proModel, conModel);

    // 逐回合进行
    for (let round = 1; round <= totalRounds; round++) {
      if (this.state !== 'DEBATING') break;
      this.currentRound = round;
      const config = this.roundConfig[round];
      UIController.showRoundTitle(round, config.name, config.subtitle, round, totalRounds);

      if (config.mode === 'simultaneous') {
        await this._runSimultaneous(round, config);
      } else if (config.mode === 'alternating_pro_first') {
        await this._runAlternating(round, config);
      } else if (config.mode === 'rapid_exchange') {
        await this._runRapidExchange(round, config);
      }
    }

    if (this.state === 'DEBATING') {
      this.state = 'VOTING';
      // 给用户一些投票时间后结束
      setTimeout(() => {
        if (this.state === 'VOTING') this.finishDebate();
      }, 8000);
    }
  }

  _buildMessages(side, round, config) {
    const school = side === 'pro' ? this.proSchool : this.conSchool;
    const schoolInfo = SCHOOLS[school];
    const prompt = side === 'pro' ? config.proPrompt : config.conPrompt;

    const messages = [
      {
        role: 'system',
        content: `你正在参加一场辩论。${schoolInfo.personality}\n\n辩题：${this.topic}\n你是${ side === 'pro' ? '正方' : '反方'}（${school}）。\n\n要求：用中文回答。不要使用任何标记你身份的前缀如"正方："或"反方："，直接陈述你的观点。保持你${school}的论辩风格。`
      }
    ];

    // 添加辩论历史作为上下文
    for (const entry of this.history) {
      messages.push({
        role: entry.side === side ? 'assistant' : 'user',
        content: `[${entry.side === 'pro' ? '正方' : '反方'}·${entry.school} 第${entry.round}回合·${entry.roundName}] ${entry.text}`
      });
    }

    messages.push({ role: 'user', content: prompt });
    return messages;
  }

  // 同时发言模式
  async _runSimultaneous(round, config) {
    const proCard = UIController.createSpeechCard('pro', round, config.name, this.proSchool);
    const conCard = UIController.createSpeechCard('con', round, config.name, this.conSchool);

    let proText = '';
    let conText = '';
    let proDone = false;
    let conDone = false;

    const proPromise = ApiAdapter.streamChat(
      this.proModel,
      this._buildMessages('pro', round, config),
      (chunk) => { proText += chunk; proCard.updateText(proText); this.proWordCount = this._countWords('pro'); },
      (full) => { proDone = true; proCard.finish(); this._recordHistory('pro', round, config.name, full); },
      (err) => { proDone = true; proCard.showError(err.message); showToast('正方发言出错: ' + err.message, 'error'); },
      config.maxTokens
    );

    const conPromise = ApiAdapter.streamChat(
      this.conModel,
      this._buildMessages('con', round, config),
      (chunk) => { conText += chunk; conCard.updateText(conText); this.conWordCount = this._countWords('con'); },
      (full) => { conDone = true; conCard.finish(); this._recordHistory('con', round, config.name, full); },
      (err) => { conDone = true; conCard.showError(err.message); showToast('反方发言出错: ' + err.message, 'error'); },
      config.maxTokens
    );

    await Promise.all([proPromise, conPromise]);
    UIController.updateWordCount(this.proWordCount, this.conWordCount);
  }

  // 交替发言模式（正方先）
  async _runAlternating(round, config) {
    // 正方先发言
    const proCard = UIController.createSpeechCard('pro', round, config.name, this.proSchool);
    let proText = '';

    await new Promise((resolve) => {
      ApiAdapter.streamChat(
        this.proModel,
        this._buildMessages('pro', round, config),
        (chunk) => { proText += chunk; proCard.updateText(proText); },
        (full) => { proCard.finish(); this._recordHistory('pro', round, config.name, full); this.proWordCount = this._countWords('pro'); resolve(); },
        (err) => { proCard.showError(err.message); showToast('正方发言出错: ' + err.message, 'error'); resolve(); },
        config.maxTokens
      );
    });

    if (this.state !== 'DEBATING') return;
    UIController.updateWordCount(this.proWordCount, this.conWordCount);

    // 反方后发言
    const conCard = UIController.createSpeechCard('con', round, config.name, this.conSchool);
    let conText = '';

    await new Promise((resolve) => {
      ApiAdapter.streamChat(
        this.conModel,
        this._buildMessages('con', round, config),
        (chunk) => { conText += chunk; conCard.updateText(conText); },
        (full) => { conCard.finish(); this._recordHistory('con', round, config.name, full); this.conWordCount = this._countWords('con'); resolve(); },
        (err) => { conCard.showError(err.message); showToast('反方发言出错: ' + err.message, 'error'); resolve(); },
        config.maxTokens
      );
    });

    UIController.updateWordCount(this.proWordCount, this.conWordCount);
  }

  // 快速交锋模式
  async _runRapidExchange(round, config) {
    const exchanges = config.exchanges || 3;

    for (let i = 0; i < exchanges; i++) {
      if (this.state !== 'DEBATING') break;

      // 正方短句
      const proCard = UIController.createSpeechCard('pro', round, `${config.name}·第${i + 1}轮`, this.proSchool);
      let proText = '';

      await new Promise((resolve) => {
        ApiAdapter.streamChat(
          this.proModel,
          this._buildMessages('pro', round, config),
          (chunk) => { proText += chunk; proCard.updateText(proText); },
          (full) => { proCard.finish(); this._recordHistory('pro', round, config.name, full); this.proWordCount = this._countWords('pro'); resolve(); },
          (err) => { proCard.showError(err.message); resolve(); },
          config.maxTokens
        );
      });

      if (this.state !== 'DEBATING') break;

      // 反方短句
      const conCard = UIController.createSpeechCard('con', round, `${config.name}·第${i + 1}轮`, this.conSchool);
      let conText = '';

      await new Promise((resolve) => {
        ApiAdapter.streamChat(
          this.conModel,
          this._buildMessages('con', round, config),
          (chunk) => { conText += chunk; conCard.updateText(conText); },
          (full) => { conCard.finish(); this._recordHistory('con', round, config.name, full); this.conWordCount = this._countWords('con'); resolve(); },
          (err) => { conCard.showError(err.message); resolve(); },
          config.maxTokens
        );
      });

      UIController.updateWordCount(this.proWordCount, this.conWordCount);
    }
  }

  _recordHistory(side, round, roundName, text) {
    this.history.push({
      side,
      round,
      roundName,
      school: side === 'pro' ? this.proSchool : this.conSchool,
      text
    });
  }

  _countWords(side) {
    return this.history
      .filter(h => h.side === side)
      .reduce((sum, h) => sum + h.text.length, 0);
  }

  castVote(side) {
    this.vote[side]++;
    UIController.updateVote(this.vote);
  }

  finishDebate() {
    this.state = 'FINISHED';
    if (this.timerInterval) clearInterval(this.timerInterval);

    const proPct = this.vote.pro + this.vote.con > 0
      ? Math.round(this.vote.pro / (this.vote.pro + this.vote.con) * 100)
      : 50;
    const conPct = 100 - proPct;

    UIController.showResult({
      proSchool: this.proSchool,
      conSchool: this.conSchool,
      proModel: this.proModel.split(':').pop(),
      conModel: this.conModel.split(':').pop(),
      proPct,
      conPct,
      proWordCount: this.proWordCount,
      conWordCount: this.conWordCount,
      duration: this.getElapsedTime(),
      history: this.history
    });
  }

  getElapsedTime() {
    if (!this.startTime) return '0:00';
    const seconds = Math.floor((Date.now() - this.startTime) / 1000);
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  getFullTranscript() {
    let text = `⚔️ 稷下 AI 论战\n辩题: ${this.topic}\n\n`;
    text += `正方: ${this.proSchool} | 反方: ${this.conSchool}\n`;
    text += `━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

    for (const entry of this.history) {
      const sideLabel = entry.side === 'pro' ? '【正方】' : '【反方】';
      text += `${sideLabel} ${entry.school} — 第${entry.round}回合·${entry.roundName}\n`;
      text += `${entry.text}\n\n`;
    }

    const proPct = this.vote.pro + this.vote.con > 0
      ? Math.round(this.vote.pro / (this.vote.pro + this.vote.con) * 100) : 50;
    text += `━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    text += `投票: 正方 ${proPct}% | 反方 ${100 - proPct}%\n`;
    text += `字数: 正方 ${this.proWordCount}字 / 反方 ${this.conWordCount}字\n`;
    text += `耗时: ${this.getElapsedTime()}\n`;
    text += `\n— 稷下 JiXia · AI 辩论竞技场`;

    return text;
  }
}

// ═══════════════════════════════════════════════════
//  UI Controller — DOM 操作
// ═══════════════════════════════════════════════════
const UIController = {

  showArena(topic, proSchool, conSchool, proModel, conModel) {
    const proInfo = SCHOOLS[proSchool];
    const conInfo = SCHOOLS[conSchool];

    document.getElementById('setupPanel').style.display = 'none';
    document.getElementById('resultPanel').classList.remove('active');
    document.getElementById('arena').classList.add('active');

    document.getElementById('arenaTopic').textContent = '辩题: ' + topic;
    document.getElementById('proDebaterEmoji').textContent = proInfo.emoji;
    document.getElementById('proDebaterSchool').textContent = proSchool;
    document.getElementById('proDebaterModel').textContent = proModel.split(':').pop();
    document.getElementById('conDebaterEmoji').textContent = conInfo.emoji;
    document.getElementById('conDebaterSchool').textContent = conSchool;
    document.getElementById('conDebaterModel').textContent = conModel.split(':').pop();

    // 清空旧发言
    document.getElementById('proSpeeches').innerHTML = '';
    document.getElementById('conSpeeches').innerHTML = '';

    // 重置投票
    this.updateVote({ pro: 0, con: 0 });
    document.getElementById('voteButtons').style.display = 'flex';
    document.querySelectorAll('.vote-btn').forEach(b => b.classList.remove('voted'));
  },

  showRoundTitle(round, name, subtitle, current, total) {
    document.getElementById('roundTitle').textContent = `第${this._toChinese(round)}回合 · ${name}`;
    document.getElementById('roundSubtitle').textContent = subtitle;

    const pct = Math.round((current / total) * 100);
    document.getElementById('roundProgressFill').style.width = pct + '%';
    document.getElementById('roundProgressText').textContent = `${current}/${total}`;
  },

  _toChinese(n) {
    const map = ['零', '一', '二', '三', '四', '五', '六', '七'];
    return map[n] || n;
  },

  createSpeechCard(side, round, roundName, school) {
    const container = document.getElementById(side === 'pro' ? 'proSpeeches' : 'conSpeeches');
    const card = document.createElement('div');
    card.className = `speech-card ${side} speaking`;

    card.innerHTML = `
      <div class="round-label">第${this._toChinese(round)}回合 · ${roundName}</div>
      <div class="speech-text"><span class="typing-cursor"></span></div>
      <div class="speech-status">
        <span class="loading-dots"><span></span><span></span><span></span></span>
        <span>正在发言...</span>
      </div>
    `;

    container.appendChild(card);
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    const textEl = card.querySelector('.speech-text');
    const statusEl = card.querySelector('.speech-status');

    return {
      updateText(text) {
        textEl.innerHTML = text + '<span class="typing-cursor"></span>';
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      },
      finish() {
        card.classList.remove('speaking');
        textEl.innerHTML = textEl.textContent; // 移除光标
        statusEl.innerHTML = '✅ 完成';
      },
      showError(msg) {
        card.classList.remove('speaking');
        statusEl.innerHTML = `❌ 出错: ${msg}`;
        statusEl.style.color = 'var(--cinnabar)';
      }
    };
  },

  updateTimer(time) {
    document.getElementById('arenaTimer').textContent = '⏱️ ' + time;
    document.getElementById('arenaTimerFooter').textContent = '⏱️ 已持续 ' + time;
  },

  updateWordCount(proCount, conCount) {
    document.getElementById('arenaWordCount').textContent = `📝 正方 ${proCount} 字 / 反方 ${conCount} 字`;
  },

  updateVote(vote) {
    const total = vote.pro + vote.con;
    const proPct = total > 0 ? Math.round(vote.pro / total * 100) : 50;
    const conPct = total > 0 ? 100 - proPct : 50;

    document.getElementById('votePctPro').textContent = proPct + '%';
    document.getElementById('votePctCon').textContent = conPct + '%';
    document.getElementById('voteFillPro').style.width = proPct + '%';
    document.getElementById('voteFillCon').style.width = conPct + '%';
  },

  showResult(data) {
    document.getElementById('arena').classList.remove('active');
    const panel = document.getElementById('resultPanel');
    panel.classList.add('active');

    const proInfo = SCHOOLS[data.proSchool];
    const conInfo = SCHOOLS[data.conSchool];
    const proWin = data.proPct >= data.conPct;

    document.getElementById('resultProEmoji').textContent = proInfo.emoji;
    document.getElementById('resultProName').textContent = `${data.proSchool} (${data.proModel})`;
    document.getElementById('resultProResult').textContent = proWin ? '🏆 胜' : '败';
    document.getElementById('resultProPct').textContent = data.proPct + '%';

    document.getElementById('resultConEmoji').textContent = conInfo.emoji;
    document.getElementById('resultConName').textContent = `${data.conSchool} (${data.conModel})`;
    document.getElementById('resultConResult').textContent = proWin ? '败' : '🏆 胜';
    document.getElementById('resultConPct').textContent = data.conPct + '%';

    // 胜者高亮
    const proDom = document.getElementById('resultPro');
    const conDom = document.getElementById('resultCon');
    proDom.classList.toggle('winner', proWin);
    conDom.classList.toggle('winner', !proWin);

    document.getElementById('resultProWords').textContent = data.proWordCount;
    document.getElementById('resultConWords').textContent = data.conWordCount;
    document.getElementById('resultDuration').textContent = data.duration;

    panel.scrollIntoView({ behavior: 'smooth' });
  }
};

// ═══════════════════════════════════════════════════
//  App Initialization
// ═══════════════════════════════════════════════════
const debateEngine = new DebateEngine();

document.addEventListener('DOMContentLoaded', () => {

  // ─── 设置弹窗 ───
  const settingsModal = document.getElementById('settingsModal');
  const settingsBtn = document.getElementById('settingsBtn');
  const footerSettingsLink = document.getElementById('footerSettingsLink');
  const saveKeysBtn = document.getElementById('saveKeysBtn');

  function openSettings() {
    // 加载已保存的 key
    const keys = StorageManager.getAllKeys();
    document.getElementById('apiKeyOpenAI').value = keys.openai;
    document.getElementById('apiKeyClaude').value = keys.anthropic;
    document.getElementById('apiKeyGemini').value = keys.gemini;
    document.getElementById('apiKeyDeepSeek').value = keys.deepseek;
    document.getElementById('apiKeyOpenRouter').value = keys.openrouter;
    settingsModal.classList.add('active');
  }

  function closeSettings() {
    settingsModal.classList.remove('active');
  }

  settingsBtn.addEventListener('click', openSettings);
  footerSettingsLink.addEventListener('click', (e) => { e.preventDefault(); openSettings(); });

  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeSettings();
  });

  saveKeysBtn.addEventListener('click', () => {
    StorageManager.saveAllKeys({
      openai: document.getElementById('apiKeyOpenAI').value.trim(),
      anthropic: document.getElementById('apiKeyClaude').value.trim(),
      gemini: document.getElementById('apiKeyGemini').value.trim(),
      deepseek: document.getElementById('apiKeyDeepSeek').value.trim(),
      openrouter: document.getElementById('apiKeyOpenRouter').value.trim()
    });
    showToast('✅ API 密钥已保存到本地', 'success');
    closeSettings();
  });

  // ─── 热门辩题 ───
  document.getElementById('hotTopics').addEventListener('click', (e) => {
    if (e.target.classList.contains('hot-topic-tag')) {
      document.getElementById('topicInput').value = e.target.dataset.topic;
    }
  });

  // ─── 学派/模型选择联动 ───
  function updateFighterDisplay(selectId, emojiId, schoolNameId) {
    const select = document.getElementById(selectId);
    const option = select.options[select.selectedIndex];
    document.getElementById(emojiId).textContent = option.dataset.emoji;
    document.getElementById(schoolNameId).textContent = option.dataset.school;
  }

  document.getElementById('proModelSelect').addEventListener('change', () => {
    updateFighterDisplay('proModelSelect', 'proEmoji', 'proSchoolName');
  });

  document.getElementById('conModelSelect').addEventListener('change', () => {
    updateFighterDisplay('conModelSelect', 'conEmoji', 'conSchoolName');
  });

  // ─── 回合数选择 ───
  let selectedRounds = 5;
  document.querySelectorAll('.round-option').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.round-option').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedRounds = parseInt(btn.dataset.rounds);
    });
  });

  // ─── 开战 ───
  document.getElementById('startBattleBtn').addEventListener('click', async () => {
    const topic = document.getElementById('topicInput').value.trim();
    if (!topic) {
      showToast('请输入辩题或选择一个热门辩题', 'error');
      return;
    }

    const proSelect = document.getElementById('proModelSelect');
    const conSelect = document.getElementById('conModelSelect');
    const proModel = proSelect.value;
    const conModel = conSelect.value;
    const proSchool = proSelect.options[proSelect.selectedIndex].dataset.school;
    const conSchool = conSelect.options[conSelect.selectedIndex].dataset.school;

    if (proModel === conModel) {
      showToast('正反方请选择不同的模型/学派', 'error');
      return;
    }

    // 检查 API Key
    const keys = StorageManager.getAllKeys();
    if (!keys.openrouter) {
      const proProvider = proModel.split(':')[0];
      const conProvider = conModel.split(':')[0];
      if (!keys[proProvider] && proProvider !== 'openrouter') {
        showToast(`请先配置 ${proProvider} 的 API Key，或使用 OpenRouter 统一入口`, 'error');
        return;
      }
      if (!keys[conProvider] && conProvider !== 'openrouter') {
        showToast(`请先配置 ${conProvider} 的 API Key，或使用 OpenRouter 统一入口`, 'error');
        return;
      }
    }

    document.getElementById('startBattleBtn').disabled = true;

    try {
      await debateEngine.startDebate(topic, proModel, conModel, proSchool, conSchool, selectedRounds);
    } catch (err) {
      showToast('辩论过程中出错: ' + err.message, 'error');
    } finally {
      document.getElementById('startBattleBtn').disabled = false;
    }
  });

  // ─── 投票 ───
  let hasVoted = false;

  document.getElementById('voteProBtn').addEventListener('click', () => {
    if (hasVoted) return;
    hasVoted = true;
    debateEngine.castVote('pro');
    document.querySelectorAll('.vote-btn').forEach(b => b.classList.add('voted'));
    showToast('🗳️ 已投票给正方', 'success');

    // 投完即出结果
    if (debateEngine.state === 'VOTING') {
      setTimeout(() => debateEngine.finishDebate(), 1000);
    }
  });

  document.getElementById('voteConBtn').addEventListener('click', () => {
    if (hasVoted) return;
    hasVoted = true;
    debateEngine.castVote('con');
    document.querySelectorAll('.vote-btn').forEach(b => b.classList.add('voted'));
    showToast('🗳️ 已投票给反方', 'success');

    if (debateEngine.state === 'VOTING') {
      setTimeout(() => debateEngine.finishDebate(), 1000);
    }
  });

  // ─── 结果操作 ───
  document.getElementById('newBattleBtn').addEventListener('click', () => {
    debateEngine.reset();
    hasVoted = false;
    document.getElementById('resultPanel').classList.remove('active');
    document.getElementById('arena').classList.remove('active');
    document.getElementById('setupPanel').style.display = '';
    document.getElementById('startBattleBtn').disabled = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('copyFullTextBtn').addEventListener('click', () => {
    const text = debateEngine.getFullTranscript();
    navigator.clipboard.writeText(text).then(() => {
      showToast('📋 辩论全文已复制到剪贴板', 'success');
    }).catch(() => {
      showToast('复制失败，请手动选择复制', 'error');
    });
  });

  document.getElementById('shareBtn').addEventListener('click', () => {
    const text = `⚔️ 稷下 AI 论战\n辩题: ${debateEngine.topic}\n${debateEngine.proSchool} vs ${debateEngine.conSchool}\n\n来看 AI 辩论 → `;
    const url = window.location.href;
    navigator.clipboard.writeText(text + url).then(() => {
      showToast('🔗 分享内容已复制到剪贴板', 'success');
    }).catch(() => {
      showToast('复制失败', 'error');
    });
  });

  // ─── 检查是否已配置 Key ───
  const keys = StorageManager.getAllKeys();
  const hasAnyKey = Object.values(keys).some(k => k.length > 0);
  if (!hasAnyKey) {
    setTimeout(() => openSettings(), 500);
  }
});
