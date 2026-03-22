# CHANGELOG

## [0.1.0.0] - 2026-03-22

### Added
- 基础前端页面结构（输入/问答/大纲）
- localStorage 状态管理
- 后端 API 框架（Express + Mock 响应）
- Claude API 集成（@anthropic-ai/sdk）
- Prompt 工程（System Prompt + 动态追问逻辑）
- 大纲生成服务（基于对话历史个性化生成）
- Mock/Live 双模式（无 API Key 时自动降级）
- API 测试脚本
- 健康检查 API

### Changed
- 优化了 AI 服务的错误处理和降级策略
- 改进了 Mock 模式的响应逻辑

### Fixed
- 修复了 aiService.js 中 Mock 模式未正确实现的问题