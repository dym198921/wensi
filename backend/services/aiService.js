/**
 * AI服务 - 集成 Claude API 和 Prompt 管理
 */

const Anthropic = require('@anthropic-ai/sdk');
const fs = require('fs');
const path = require('path');

// 检查是否使用 Mock 模式
const USE_MOCK = !process.env.CLAUDE_API_KEY && !process.env.ANTHROPIC_API_KEY;

// 初始化 Claude 客户端（仅在非 Mock 模式下）
let anthropic = null;
if (!USE_MOCK) {
  anthropic = new Anthropic({
    apiKey: process.env.CLAUDE_API_KEY || process.env.ANTHROPIC_API_KEY,
    baseURL: process.env.CLAUDE_BASE_URL || 'https://api.anthropic.com',
  });
}

// 模型配置
const MODEL = process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022';
const MAX_TOKENS = 1024;
const TEMPERATURE = 0.7;

// Prompts 缓存
let systemPrompt = null;

/**
 * 加载 System Prompt
 */
function loadSystemPrompt() {
  if (systemPrompt) return systemPrompt;

  const promptPath = path.join(__dirname, '../prompts/system.txt');
  try {
    systemPrompt = fs.readFileSync(promptPath, 'utf-8');
    return systemPrompt;
  } catch (e) {
    console.warn('Failed to load system prompt, using default');
    return '你是一个专业的儿童写作教练，帮助小学3-5年级学生练习写作。';
  }
}

// ===== Mock 数据（开发/测试用）=====

const mockQuestions = [
  (topic) => `看到"${topic}"这个题目，你第一个想到的是什么时候的事情？`,
  () => '那件事发生在哪里？当时有谁和你在一起？',
  () => '过程中最让你印象深刻的一个瞬间是什么？',
  () => '那时候你心里在想什么？有什么感受？',
  () => '如果让你用一个词形容那次经历，会是什么？',
  () => '这件事对你有什么特别的意义吗？',
  () => '你有没有从中学到什么道理？',
  () => '如果给你的好朋友讲这件事，你会怎么开头？'
];

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function mockGenerateQuestion(topic, grade, history, questionCount) {
  await delay(500 + Math.random() * 500);

  // 最少3个问题，最多8个
  if (questionCount >= 8) {
    return mockGenerateOutline(topic, grade, history);
  }

  // 检查连续跳过
  const recent = history.slice(-2);
  const consecutiveSkips = recent.length === 2 && recent.every(h => h.answer === '[跳过]');

  if (consecutiveSkips && questionCount >= 3) {
    return mockGenerateOutline(topic, grade, history);
  }

  const questionFn = mockQuestions[Math.min(questionCount, mockQuestions.length - 1)];
  const question = typeof questionFn === 'function'
    ? questionFn(topic)
    : questionFn;

  return {
    type: 'question',
    content: question,
    questionNumber: questionCount + 1
  };
}

async function mockGenerateOutline(topic, grade, history) {
  await delay(800 + Math.random() * 400);

  // 基于历史生成个性化大纲
  const hasLocation = history.some(h => h.answer.includes('在') || h.answer.includes('去'));
  const hasPeople = history.some(h => h.answer.includes('和') || h.answer.includes('朋友') || h.answer.includes('妈妈') || h.answer.includes('爸爸'));
  const hasFeeling = history.some(h => h.answer.includes('开心') || h.answer.includes('难过') || h.answer.includes('兴奋'));

  let outline = `### 开头\n`;

  if (hasLocation) {
    outline += `* 从你去的地方开始写，说说当时的心情\n`;
  } else {
    outline += `* 用天气或者时间开场，让读者知道这是什么时候发生的事\n`;
  }

  outline += `* 简单交代"${topic}"，让读者明白你要写什么\n\n`;
  outline += `### 中间（重点）\n`;

  if (hasPeople) {
    outline += `* 写写和你在一起的人，他/她做了什么、说了什么\n`;
  }

  outline += `* 详细描写最难忘的那个瞬间，用"我看到...""我听到..."\n`;

  if (hasFeeling) {
    outline += `* 写出你当时的真实感受，让读者能感受到你的心情\n`;
  } else {
    outline += `* 加入你的心理活动：紧张？兴奋？还是意外？\n`;
  }

  outline += `\n### 结尾\n`;
  outline += `* 写出这件事为什么让你难忘\n`;
  outline += `* 总结一下你学到的道理或收获（哪怕很小也可以）`;

  return {
    type: 'outline',
    content: outline
  };
}

/**
 * 生成下一个问题
 * @param {Object} params - { topic, grade, history, questionCount }
 * @returns {Promise<{type: 'question', content: string}>}
 */
async function generateNextQuestion({ topic, grade, history, questionCount }) {
  // Mock 模式
  if (USE_MOCK) {
    return mockGenerateQuestion(topic, grade, history, questionCount);
  }

  const system = loadSystemPrompt();

  // 构建对话历史
  const conversationHistory = history.map(h => [
    { role: 'assistant', content: h.question },
    { role: 'user', content: h.answer }
  ]).flat();

  // 构建当前请求
  const messages = [
    ...conversationHistory,
    {
      role: 'user',
      content: buildQuestionPrompt(topic, grade, history, questionCount)
    }
  ];

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      temperature: TEMPERATURE,
      system,
      messages
    });

    const content = response.content[0].text.trim();

    // 解析响应，检查是否应生成大纲
    if (content.includes('[OUTLINE]') || questionCount >= 8) {
      return { type: 'outline_trigger', content: '准备生成大纲' };
    }

    return {
      type: 'question',
      content: cleanQuestion(content)
    };

  } catch (error) {
    console.error('Claude API Error:', error);
    throw new Error('AI服务暂时不可用，请稍后重试');
  }
}

/**
 * 生成写作大纲
 * @param {Object} params - { topic, grade, history }
 * @returns {Promise<{type: 'outline', content: string}>}
 */
async function generateOutline({ topic, grade, history }) {
  // Mock 模式
  if (USE_MOCK) {
    return mockGenerateOutline(topic, grade, history);
  }

  const system = loadSystemPrompt();

  const conversationHistory = history.map(h => [
    { role: 'assistant', content: h.question },
    { role: 'user', content: h.answer }
  ]).flat();

  const messages = [
    ...conversationHistory,
    {
      role: 'user',
      content: buildOutlinePrompt(topic, grade, history)
    }
  ];

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 2048,
      temperature: 0.8,
      system,
      messages
    });

    const content = response.content[0].text.trim();

    return {
      type: 'outline',
      content: formatOutline(content)
    };

  } catch (error) {
    console.error('Claude API Error:', error);
    throw new Error('生成大纲失败，请稍后重试');
  }
}

/**
 * 构建问题生成 Prompt
 */
function buildQuestionPrompt(topic, grade, history, questionCount) {
  const gradeText = grade === 3 ? '三年级' : grade === 4 ? '四年级' : '五年级';

  let prompt = `作文题目：《${topic}》
学生年级：${gradeText}
已提问数量：${questionCount}个

`;

  if (history.length > 0) {
    prompt += '对话历史：\n';
    history.forEach((h, i) => {
      prompt += `Q${i + 1}: ${h.question}\n`;
      prompt += `A${i + 1}: ${h.answer}\n\n`;
    });
  }

  prompt += `
请根据以上信息，生成下一个引导问题。要求：
1. 问题要适合${gradeText}学生的认知水平，语言简单亲切
2. 要基于之前的对话内容，体现"我在听你说"
3. 聚焦一个具体的点，帮助孩子打开思路
4. 如果已经问了3个以上问题且内容足够丰富，回复 [OUTLINE] 表示可以生成大纲
5. 如果连续两个回答都很短（少于10个字），尝试换一个角度提问

只输出问题本身，不要有多余的解释。`;

  return prompt;
}

/**
 * 构建大纲生成 Prompt
 */
function buildOutlinePrompt(topic, grade, history) {
  const gradeText = grade === 3 ? '三年级' : grade === 4 ? '四年级' : '五年级';

  let prompt = `作文题目：《${topic}》
学生年级：${gradeText}

对话历史：
`;

  history.forEach((h, i) => {
    prompt += `Q${i + 1}: ${h.question}\n`;
    prompt += `A${i + 1}: ${h.answer}\n\n`;
  });

  prompt += `
请根据以上对话，为学生生成一份个性化的写作大纲。

大纲格式要求：
### 开头
- 具体建议1
- 具体建议2

### 中间（重点）
- 具体建议1
- 具体建议2
- 具体建议3

### 结尾
- 具体建议1
- 具体建议2

注意：
1. 建议要具体，基于学生的回答内容
2. 使用"可以写...""试试..."等鼓励语气
3. 适当引用学生提到的人、事、感受
4. 给${gradeText}学生的建议要符合他们的表达能力`;

  return prompt;
}

/**
 * 清理问题文本
 */
function cleanQuestion(text) {
  // 去除引号
  text = text.replace(/^["']|["']$/g, '');
  // 去除序号前缀
  text = text.replace(/^\d+[.、]\s*/, '');
  // 去除"Q:"或"问题:"前缀
  text = text.replace(/^(Q\d*[:：]|问题[:：])\s*/i, '');
  return text.trim();
}

/**
 * 格式化大纲
 */
function formatOutline(text) {
  // 确保使用正确的 Markdown 格式
  text = text.replace(/^(#{1,3})\s*/gm, '### ');
  // 确保列表项使用 -
  text = text.replace(/^[-*]\s*/gm, '* ');
  return text.trim();
}

/**
 * 健康检查
 */
async function healthCheck() {
  if (USE_MOCK) {
    return { status: 'ok', model: 'mock' };
  }

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 10,
      messages: [{ role: 'user', content: 'Hi' }]
    });
    return { status: 'ok', model: MODEL };
  } catch (error) {
    return { status: 'error', message: error.message };
  }
}

module.exports = {
  generateNextQuestion,
  generateOutline,
  healthCheck
};