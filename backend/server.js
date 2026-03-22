/**
 * 文思 - AI写作助手后端服务
 * 单篇验证版 API
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const aiService = require('./services/aiService');

// 配置
const PORT = process.env.PORT || 3000;
const IS_DEV = process.env.NODE_ENV !== 'production';
const USE_MOCK = process.env.USE_MOCK === 'true' || !process.env.CLAUDE_API_KEY;

// 初始化 Express
const app = express();

// 中间件
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// 静态文件（前端）
app.use(express.static(path.join(__dirname, '../frontend')));

// ===== 健康检查 =====
app.get('/api/health', async (req, res) => {
  const aiHealth = await aiService.healthCheck();
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    ai: aiHealth,
    mode: USE_MOCK ? 'mock' : 'live'
  });
});

// ===== 动态追问 API =====
app.post('/api/chat', async (req, res) => {
  try {
    const { topic, grade, history, questionCount } = req.body;

    // 参数验证
    if (!topic || typeof topic !== 'string') {
      return res.status(400).json({ error: '缺少作文题目' });
    }

    if (!Array.isArray(history)) {
      return res.status(400).json({ error: '无效的历史记录格式' });
    }

    // 边界检查
    const count = parseInt(questionCount) || 0;

    // Mock 模式：没有 API Key 时使用模拟数据
    if (USE_MOCK) {
      const result = await mockGenerateQuestion(topic, grade, history, count);
      return res.json(result);
    }

    // 调用 AI 服务
    const result = await aiService.generateNextQuestion({
      topic,
      grade: parseInt(grade) || 4,
      history,
      questionCount: count
    });

    // 如果 AI 建议生成大纲，且已满足最少问题数
    if (result.type === 'outline_trigger' && count >= 3) {
      const outlineResult = await aiService.generateOutline({ topic, grade, history });
      return res.json(outlineResult);
    }

    res.json(result);

  } catch (error) {
    console.error('Chat API Error:', error);
    res.status(500).json({
      error: error.message || '服务器内部错误',
      code: 'AI_SERVICE_ERROR'
    });
  }
});

// ===== 生成大纲 API =====
app.post('/api/outline', async (req, res) => {
  try {
    const { topic, grade, history } = req.body;

    if (!topic || !Array.isArray(history)) {
      return res.status(400).json({ error: '无效请求参数' });
    }

    // Mock 模式
    if (USE_MOCK) {
      const result = await mockGenerateOutline(topic, grade, history);
      return res.json(result);
    }

    // 调用 AI 服务
    const result = await aiService.generateOutline({
      topic,
      grade: parseInt(grade) || 4,
      history
    });

    res.json(result);

  } catch (error) {
    console.error('Outline API Error:', error);
    res.status(500).json({
      error: error.message || '生成大纲失败',
      code: 'AI_SERVICE_ERROR'
    });
  }
});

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

async function mockGenerateQuestion(topic, grade, history, questionCount) {
  await delay(500 + Math.random() * 500);

  // 最少3个问题，最多8个
  if (questionCount >= 8) {
    return mockGenerateOutline(topic, grade, history);
  }

  // 检查连续跳过
  const recent = history.slice(-2);
  const consecutiveSkips = recent.length === 2 && recent.every(h => h.answer === '[跳过]');

  if (consecutiveSkips &> questionCount >= 3) {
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

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ===== 错误处理 =====
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(500).json({ error: '服务器错误' });
});

// ===== 启动服务 =====
app.listen(PORT, () => {
  console.log(`📝 文思后端服务已启动`);
  console.log(`📍 端口: ${PORT}`);
  console.log(`🌐 环境: ${IS_DEV ? '开发' : '生产'}`);
  console.log(`🤖 AI模式: ${USE_MOCK ? 'Mock (无API Key)' : 'Live (Claude API)'}`);
  console.log(`🏥 健康检查: http://localhost:${PORT}/api/health`);
});
