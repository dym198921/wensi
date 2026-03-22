/**
 * 文思 - AI写作助手
 * 单篇验证版前端逻辑
 */

// ===== 配置 =====
const CONFIG = {
  MIN_QUESTIONS: 3,
  MAX_QUESTIONS: 8,
  TARGET_QUESTIONS: 5,
  MIN_ANSWER_LENGTH: 5,
  MAX_ANSWER_LENGTH: 500,
  TIMEOUT_MS: 15000, // 15秒超时
  STORAGE_KEY: 'wensi_session'
};

// ===== 状态管理 =====
let state = {
  topic: '',
  grade: 4,
  history: [], // [{question, answer, timestamp}]
  questionCount: 0,
  currentQuestion: null,
  isLoading: false,
  sessionId: null
};

// ===== DOM 元素 =====
const elements = {
  // 页面
  pageInput: document.getElementById('page-input'),
  pageChat: document.getElementById('page-chat'),
  pageOutline: document.getElementById('page-outline'),

  // 输入页
  topicInput: document.getElementById('topic'),
  gradeSelect: document.getElementById('grade'),
  btnStart: document.getElementById('btn-start'),
  restoreHint: document.getElementById('restore-hint'),
  btnRestore: document.getElementById('btn-restore'),
  btnNew: document.getElementById('btn-new'),

  // 问答页
  questionNumber: document.getElementById('question-number'),
  questionText: document.getElementById('question-text'),
  answerInput: document.getElementById('answer'),
  answerHint: document.getElementById('answer-hint'),
  btnSkip: document.getElementById('btn-skip'),
  btnSubmit: document.getElementById('btn-submit'),
  hintBox: document.getElementById('hint-box'),
  hintText: document.getElementById('hint-text'),
  btnShowHint: document.getElementById('btn-show-hint'),

  // 大纲页
  outlineContent: document.getElementById('outline-content'),
  btnRestart: document.getElementById('btn-restart'),

  // 全局
  steps: document.querySelectorAll('.step'),
  loading: document.getElementById('loading'),
  errorBox: document.getElementById('error-box'),
  errorMessage: document.getElementById('error-message'),
  btnRetry: document.getElementById('btn-retry')
};

// ===== 初始化 =====
function init() {
  loadSession();
  bindEvents();
  updateStepIndicator(1);
}

// ===== 事件绑定 =====
function bindEvents() {
  // 输入页
  elements.btnStart.addEventListener('click', startSession);
  elements.btnRestore.addEventListener('click', restoreSession);
  elements.btnNew.addEventListener('click', clearAndStart);
  elements.topicInput.addEventListener('input', (e) => {
    e.target.value = sanitizeInput(e.target.value);
  });

  // 问答页
  elements.btnSubmit.addEventListener('click', submitAnswer);
  elements.btnSkip.addEventListener('click', skipQuestion);
  elements.answerInput.addEventListener('input', (e) => {
    const len = e.target.value.length;
    elements.answerHint.textContent = `${len}/${CONFIG.MAX_ANSWER_LENGTH} 字`;
  });
  elements.answerInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitAnswer();
    }
  });

  // 大纲页
  elements.btnRestart.addEventListener('click', () => {
    clearSession();
    showPage('input');
    updateStepIndicator(1);
  });

  // 错误
  elements.btnRetry.addEventListener('click', () => {
    hideError();
    if (state.currentQuestion) {
      showPage('chat');
    } else {
      showPage('input');
    }
  });
}

// ===== 会话管理 =====
function loadSession() {
  try {
    const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
    if (saved) {
      const session = JSON.parse(saved);
      // 检查是否过期（24小时）
      const isExpired = Date.now() - session.timestamp > 24 * 60 * 60 * 1000;

      if (!isExpired && session.history && session.history.length > 0) {
        elements.restoreHint.style.display = 'block';
        // 暂存以便恢复
        state.savedSession = session;
      }
    }
  } catch (e) {
    console.error('Failed to load session:', e);
  }
}

function saveSession() {
  try {
    const session = {
      ...state,
      timestamp: Date.now()
    };
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(session));
  } catch (e) {
    console.error('Failed to save session:', e);
  }
}

function clearSession() {
  localStorage.removeItem(CONFIG.STORAGE_KEY);
  state = {
    topic: '',
    grade: 4,
    history: [],
    questionCount: 0,
    currentQuestion: null,
    isLoading: false,
    sessionId: null
  };
  elements.topicInput.value = '';
  elements.restoreHint.style.display = 'none';
}

// ===== 页面切换 =====
function showPage(pageName) {
  // 隐藏所有页面
  elements.pageInput.classList.add('hidden');
  elements.pageChat.classList.add('hidden');
  elements.pageOutline.classList.add('hidden');
  elements.loading.classList.add('hidden');
  elements.errorBox.classList.add('hidden');

  // 显示目标页面
  switch (pageName) {
    case 'input':
      elements.pageInput.classList.remove('hidden');
      updateStepIndicator(1);
      break;
    case 'chat':
      elements.pageChat.classList.remove('hidden');
      updateStepIndicator(2);
      break;
    case 'outline':
      elements.pageOutline.classList.remove('hidden');
      updateStepIndicator(3);
      break;
    case 'loading':
      elements.loading.classList.remove('hidden');
      break;
    case 'error':
      elements.errorBox.classList.remove('hidden');
      break;
  }
}

function updateStepIndicator(step) {
  elements.steps.forEach((el, index) => {
    if (index < step) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });
}

// ===== 开始会话 =====
async function startSession() {
  const topic = elements.topicInput.value.trim();
  const grade = parseInt(elements.gradeSelect.value);

  if (!topic) {
    alert('请输入作文题目');
    return;
  }

  state.topic = topic;
  state.grade = grade;
  state.sessionId = generateSessionId();
  state.history = [];
  state.questionCount = 0;

  await fetchNextQuestion();
}

function restoreSession() {
  if (state.savedSession) {
    state = { ...state.savedSession };
    elements.topicInput.value = state.topic;
    elements.gradeSelect.value = state.grade;

    if (state.currentQuestion) {
      displayQuestion(state.currentQuestion);
      showPage('chat');
    } else if (state.history.length >= CONFIG.MIN_QUESTIONS) {
      showOutline();
    } else {
      fetchNextQuestion();
    }
  }
}

function clearAndStart() {
  clearSession();
  elements.restoreHint.style.display = 'none';
  startSession();
}

// ===== API 通信 =====
async function fetchNextQuestion() {
  showPage('loading');
  state.isLoading = true;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CONFIG.TIMEOUT_MS);

    // TODO: 替换为实际后端API地址
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: state.topic,
        grade: state.grade,
        history: state.history,
        questionCount: state.questionCount
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    if (data.type === 'outline') {
      state.outline = data.content;
      showOutline();
    } else {
      state.currentQuestion = data.content;
      state.questionCount++;
      displayQuestion(data.content);
      showPage('chat');
    }

    saveSession();
  } catch (error) {
    console.error('API Error:', error);
    showError(error.message === 'The operation was aborted.'
      ? 'AI响应超时，请稍后重试'
      : '连接失败，请检查网络后重试'
    );
  } finally {
    state.isLoading = false;
  }
}

async function submitAnswer() {
  if (state.isLoading) return;

  const answer = elements.answerInput.value.trim();

  // 检查回答长度
  if (answer.length > 0 && answer.length < CONFIG.MIN_ANSWER_LENGTH) {
    elements.hintBox.classList.remove('hidden');
    elements.hintText.textContent = '回答有点短哦，可以多说一点吗？';
    return;
  }

  // 记录当前问答
  state.history.push({
    question: state.currentQuestion,
    answer: answer || '[跳过]',
    timestamp: Date.now()
  });

  // 清空输入
  elements.answerInput.value = '';
  elements.answerHint.textContent = `0/${CONFIG.MAX_ANSWER_LENGTH} 字`;
  elements.hintBox.classList.add('hidden');

  // 检查是否应该结束
  if (shouldGenerateOutline()) {
    await fetchOutline();
  } else {
    await fetchNextQuestion();
  }
}

function skipQuestion() {
  if (state.isLoading) return;

  // 记录跳过
  state.history.push({
    question: state.currentQuestion,
    answer: '[跳过]',
    timestamp: Date.now()
  });

  elements.answerInput.value = '';
  elements.hintBox.classList.add('hidden');

  if (shouldGenerateOutline()) {
    fetchOutline();
  } else {
    fetchNextQuestion();
  }
}

async function fetchOutline() {
  showPage('loading');
  state.isLoading = true;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CONFIG.TIMEOUT_MS);

    const response = await fetch('/api/outline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: state.topic,
        grade: state.grade,
        history: state.history
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    state.outline = data.content;
    showOutline();
    saveSession();
  } catch (error) {
    showError('生成大纲失败，请重试');
  } finally {
    state.isLoading = false;
  }
}

// ===== 显示逻辑 =====
function displayQuestion(question) {
  elements.questionNumber.textContent = `问题 ${state.questionCount}/${CONFIG.TARGET_QUESTIONS}`;
  elements.questionText.textContent = question;
  elements.answerInput.focus();
}

function showOutline() {
  const outline = state.outline || generateMockOutline();

  // 简单的Markdown解析
  const html = outline
    .replace(/### (.*)/g, '<h3>$1</h3>')
    .replace(/\* (.*)/g, '<p>$1</p>')
    .replace(/\n/g, '<br>');

  elements.outlineContent.innerHTML = html;
  showPage('outline');
}

function shouldGenerateOutline() {
  // 最少3个问题
  if (state.questionCount < CONFIG.MIN_QUESTIONS) return false;

  // 最多8个问题
  if (state.questionCount >= CONFIG.MAX_QUESTIONS) return true;

  // 检查连续跳过
  const recent = state.history.slice(-2);
  if (recent.length === 2 && recent.every(h => h.answer === '[跳过]')) {
    return true;
  }

  // 目标5个问题
  if (state.questionCount >= CONFIG.TARGET_QUESTIONS) return true;

  return false;
}

// ===== 错误处理 =====
function showError(message) {
  elements.errorMessage.textContent = message;
  showPage('error');
}

function hideError() {
  elements.errorBox.classList.add('hidden');
}

// ===== 工具函数 =====
function sanitizeInput(input) {
  // 基础XSS防护
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function generateSessionId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Mock大纲（后端未就绪时用于演示）
function generateMockOutline() {
  return `### 开头
* 用天气或者心情开场，说说出发去爬山时你的期待
* 简单交代时间、地点、人物

### 中间
* 重点写爬山过程中最累或者最有趣的那一刻
* 你记得爬不动时是谁帮了你吗？描写一下那个画面
* 加入你的感受：腿酸、口渴、想放弃又坚持下来的心理变化

### 结尾
* 到达山顶后看到了什么？和山下的风景有什么不同？
* 这次爬山让你明白了什么道理？（坚持、互相帮助、付出才有收获）`;
}

// ===== 启动 =====
document.addEventListener('DOMContentLoaded', init);
