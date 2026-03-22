/**
 * API 测试脚本
 * 用于验证 AI 服务集成是否正常工作
 *
 * 使用方法:
 *   cd backend
 *   npm install
 *   export CLAUDE_API_KEY=your_key
 *   node test-api.js
 */

const aiService = require('./services/aiService');

async function testGenerateQuestion() {
  console.log('\n📝 测试生成问题...\n');

  const params = {
    topic: '难忘的一天',
    grade: 4,
    history: [],
    questionCount: 0
  };

  try {
    const result = await aiService.generateNextQuestion(params);
    console.log('✅ 成功生成问题:');
    console.log(`   类型: ${result.type}`);
    console.log(`   内容: ${result.content}`);
    return result;
  } catch (error) {
    console.error('❌ 生成问题失败:', error.message);
    return null;
  }
}

async function testGenerateOutline() {
  console.log('\n📄 测试生成大纲...\n');

  const params = {
    topic: '难忘的一天',
    grade: 4,
    history: [
      {
        question: '看到这个题目，你第一个想到的是什么时候的事情？',
        answer: '上周日去爬山的事情',
        timestamp: Date.now()
      },
      {
        question: '爬山的过程中发生了什么让你难忘的事？',
        answer: '爬到一半的时候下雨了，但是我们还是坚持到了山顶',
        timestamp: Date.now()
      },
      {
        question: '到达山顶后你看到了什么？有什么感受？',
        answer: '看到了云海，感觉特别壮观，虽然累但是很值得',
        timestamp: Date.now()
      }
    ]
  };

  try {
    const result = await aiService.generateOutline(params);
    console.log('✅ 成功生成大纲:');
    console.log(`   类型: ${result.type}`);
    console.log(`   内容:\n${result.content}`);
    return result;
  } catch (error) {
    console.error('❌ 生成大纲失败:', error.message);
    return null;
  }
}

async function testHealthCheck() {
  console.log('\n🏥 测试健康检查...\n');

  const health = await aiService.healthCheck();
  console.log('健康状态:', health.status);
  if (health.status === 'ok') {
    console.log('✅ AI 服务连接正常');
    console.log(`   模型: ${health.model}`);
  } else {
    console.error('❌ AI 服务异常:', health.message);
  }
  return health;
}

async function runTests() {
  console.log('=================================');
  console.log('   文思 API 测试');
  console.log('=================================');

  // 检查环境变量
  if (!process.env.CLAUDE_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    console.warn('\n⚠️  警告: 未设置 CLAUDE_API_KEY 或 ANTHROPIC_API_KEY');
    console.warn('   测试将使用 Mock 模式\n');
  }

  // 运行测试
  const health = await testHealthCheck();
  const question = await testGenerateQuestion();
  const outline = await testGenerateOutline();

  // 总结
  console.log('\n=================================');
  console.log('   测试结果');
  console.log('=================================');

  const allPassed = health.status === 'ok' && question && outline;

  if (allPassed) {
    console.log('✅ 所有测试通过！API 集成正常。\n');
    process.exit(0);
  } else {
    console.log('⚠️  部分测试未通过，请检查配置。\n');
    process.exit(1);
  }
}

// 运行测试
runTests().catch(err => {
  console.error('测试运行失败:', err);
  process.exit(1);
});
