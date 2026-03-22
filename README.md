# 文思 (WenSi) — AI写作助手

帮助3-5年级学生练习中文写作的AI辅助工具。通过动态问题引导，让孩子自己发现写作思路，而非直接代写。

## 核心理念

- **不代写，只引导** — AI不生成作文，而是通过问题激发孩子的思考
- **动态追问** — 根据孩子的回答实时调整下一个问题
- **个性化大纲** — 最终输出基于孩子回答的写作大纲

## 项目结构

```
gstack_project/
├── frontend/           # 前端（纯HTML/CSS/JS）
│   ├── index.html     # 主页面
│   ├── app.js         # 交互逻辑
│   └── styles.css     # 样式
├── backend/           # 后端（Node.js + Express）
│   ├── server.js      # API服务
│   ├── package.json
│   └── .env.example   # 环境变量模板
├── design-wensi-20260322.md      # 产品设计文档
├── test-plan-wensi-20260322.md   # 测试计划
└── TODOS.md           # 待办事项
```

## 快速开始

### 前端（纯静态）
直接打开 `frontend/index.html` 即可在浏览器中预览界面。

### 后端

```bash
cd backend
npm install
npm run dev
```

服务启动后：
- 前端: http://localhost:3000
- 健康检查: http://localhost:3000/api/health

## 当前状态

**Day 1 完成内容：**
- ✅ 前端页面结构（输入题目、问答交互、大纲展示）
- ✅ 基础交互逻辑（页面切换、localStorage状态管理）
- ✅ 后端API框架（Mock响应，用于前端开发）
- ✅ 错误处理和边界条件

**Day 2 完成内容：**
- ✅ 集成 Claude API（使用 Anthropic SDK）
- ✅ Prompt工程（System Prompt + 动态追问逻辑）
- ✅ 大纲生成服务（基于对话历史个性化生成）
- ✅ Mock/Live 双模式（无API Key时自动降级）
- ✅ API 测试脚本

**待完成（Day 3）：**
- [ ] 端到端测试验证
- [ ] Prompt 调优（基于实际测试反馈）
- [ ] 数据分析埋点

## 技术栈

- **前端**: 原生 HTML + CSS + JavaScript（无框架，极简）
- **后端**: Node.js + Express
- **AI**: Claude API (via AWS Bedrock) 或 国内模型 (DeepSeek/通义千问)
- **部署**: Vercel / 腾讯云

## 开发文档

- [设计文档](design-wensi-20260322.md) — 产品定义、用户流程、验证目标
- [测试计划](test-plan-wensi-20260322.md) — 测试覆盖图、关键交互、边界条件
- [TODOS](TODOS.md) — 待办事项和优先级

## License

MIT
