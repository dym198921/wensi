/**
 * AI服务 - 集成 Claude API 和 Prompt 管理
 */

const Anthropic = require('@anthropic-ai/sdk');
const fs = require('fs');
const path = require('path');

// 初始化 Claude 客户端
const anthropic = new Anthropic({
  apiKey: process.env.CLAUDE_API_KEY || process.env.ANTHROPIC_API_KEY,
  baseURL: process.env.CLAUDE_BASE_URL || 'https://api.anthropic.com',
});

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

/**
 * 生成下一个问题
 * @param {Object} params - { topic, grade, history, questionCount }
 * @returns {Promise<{type: 'question', content: string}>}
 */
async function generateNextQuestion({ topic, grade, history, questionCount }) {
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

对话历史：\n`;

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
