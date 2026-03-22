/**
 * 文思 - AI写作助手后端服务
 * 单篇验证版 API
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

// 配置
const PORT = process.env.PORT || 3000;
const IS_DEV = process.env.NODE_ENV !== 'production';

// 初始化 Express
const app = express();

// 中间件
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// 静态文件（前端）
app.use(express.static(path.join(__dirname, '../frontend')));

// ===== 健康检查 =====
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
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

    // TODO: 集成 Claude API 或 DeepSeek API
    // 当前返回 Mock 响应用于前端开发

    const mockQuestions = [
      `看到"${topic}"这个题目，你第一个想到的是什么时候的事情？`,
      '那件事发生在哪里？当时有谁和你在一起？',
      '过程中最让你印象深刻的一个瞬间是什么？',
      '那时候你心里在想什么？有什么感受？',
      '如果让你用一个词形容那次经历，会是什么？',
      '这件事对你有什么特别的意义吗？',
      '你有没有从中学到什么道理？',
      '如果给你的好朋友讲这件事，你会怎么开头？'
    ];

    // 模拟动态选择问题
    const questionIndex = Math.min(questionCount, mockQuestions.length - 1);
    const question = mockQuestions[questionIndex];

    // 模拟延迟
    await delay(500);

    res.json({
      type: 'question',
      content: question,
      questionNumber: questionCount + 1
    });

  } catch (error) {
    console.error('Chat API Error:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// ===== 生成大纲 API =====
app.post('/api/outline', async (req, res) => {
  try {
    const { topic, grade, history } = req.body;

    if (!topic || !Array.isArray(history)) {
      return res.status(400).json({ error: '无效请求参数' });
    }

    // TODO: 集成 Claude API 生成大纲
    // 当前返回 Mock 大纲

    const mockOutline = `### 开头
* 用${getWeather()}的天气开场，营造氛围
* 交代时间、地点，说明为什么这件事"${topic}"

### 中间（重点）
* 详细描写事情发生的经过
* 突出一个最难忘的瞬间，加入动作、神态、语言描写
* 写出当时的心理变化和真实感受

### 结尾
* 点明这件事为什么让你难忘
* 写出你从中学到的道理或收获`;

    await delay(800);

    res.json({
      type: 'outline',
      content: mockOutline
    });

  } catch (error) {
    console.error('Outline API Error:', error);
    res.status(500).json({ error: '生成大纲失败' });
  }
});

// ===== 工具函数 =====
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getWeather() {
  const weathers = ['晴朗', '多云', '微风徐徐', '阳光普照'];
  return weathers[Math.floor(Math.random() * weathers.length)];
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
  console.log(`🏥 健康检查: http://localhost:${PORT}/api/health`);
});
