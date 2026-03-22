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
**Context:** AI写作助手单篇验证版
**Background:** 审查识别到API超时/失败场景需要处理，但设计文档未详细定义行为。
**What:** 定义并实现在以下场景的降级行为：
- Claude API响应超时（>15秒）：显示友好提示+提供"跳过，直接看大纲"选项
- API限流/错误：显示"AI有点忙，休息一下再试"+重试按钮
- 网络断开：检测online事件，恢复后自动重试
**Why:** 孩子使用时不应因技术故障而困惑或沮丧
**Pros:** 提升鲁棒性，避免负面体验
**Cons:** 需要额外错误处理代码和UI状态
**Blocked by:** 基础API调用完成
**Priority:** Medium — 上线前必须完成，但验证阶段可手工监控

## Completed
