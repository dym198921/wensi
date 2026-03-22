# TODOS

## Active

## Deferred

### TODO: Prompt版本管理
**Context:** AI写作助手单篇验证版
**Background:** 动态追问的核心在于prompt工程。当前设计将prompt嵌入代码，迭代时难以追踪效果变化。
**What:** 将system prompt和追问逻辑提取为独立文件（如`prompts/system-v1.txt`），通过git版本控制。
**Why:**
- 便于A/B测试不同prompt版本的效果
- 发现质量问题时可快速回滚到上一个稳定版本
- 为后续产品的"根据年级调整深度"提供配置化基础
**Pros:** 可维护性大幅提升，实验迭代更快
**Cons:** 需设计配置文件加载机制，初期多1-2小时工作量
**Blocked by:** 完成基础可工作的prompt v1
**Priority:** Medium — 验证阶段prompt变化频繁时即需

### TODO: 数据分析埋点
**Context:** AI写作助手单篇验证版
**Background:** 设计文档要求验证"最佳问题数量"和"耐心临界点"，需要量化数据支撑。
**What:** 后端添加轻量级结构化日志，记录：
- 每篇作文实际追问数量
- 每个问题的回答字数
- 跳过按钮使用次数和位置
- 大纲生成时的总轮数
**Why:** 没有数据就无法回答"3个太少还是8个太多"这个核心问题
**Pros:** 为产品决策提供依据，验证假设
**Cons:** 增加实现复杂度，需要设计日志格式和存储
**Blocked by:** 基础API端点完成
**Priority:** High — 本周验证阶段就必须有

### TODO: 降级策略细化
**Status:** ✅ 已完成（Day 2）
**Context:** AI写作助手单篇验证版
**Background:** 审查识别到API超时/失败场景需要处理。
**Completed:**
- ✅ 15秒API超时处理（前端 AbortController）
- ✅ 网络错误检测和友好提示
- ✅ Mock/Live 自动降级模式（无API Key时使用Mock数据）
- ✅ 后端API错误处理（try-catch + 错误码）
**Remaining:**
- [ ] 前端在线状态检测（online/offline事件）
- [ ] "直接看大纲"的强制结束选项

### TODO: Prompt版本管理
**Status:** 🔄 部分完成（Day 2）
**Completed:**
- ✅ System Prompt 提取到独立文件 `prompts/system.txt`
- ✅ 代码中动态加载prompt，支持热更新
**Remaining:**
- [ ] Prompt版本号标记和git标签
- [ ] A/B测试框架支持
- [ ] Prompt效果评估机制

## Completed

### Day 1: 基础框架（2026-03-22）
- ✅ 前端页面结构（输入/问答/大纲）
- ✅ localStorage状态管理
- ✅ 后端API框架
- ✅ 基础错误处理

### Day 2: API集成（2026-03-22）
- ✅ Claude API SDK集成
- ✅ Prompt工程（System Prompt + 动态追问）
- ✅ 大纲生成服务
- ✅ Mock/Live双模式
- ✅ API测试脚本
