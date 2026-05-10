# AI 营销系统代码审查报告

**审查时间**：2026-05-07
**系统版本**：v3.0 Phase 3
**审查范围**：backend src/ 全模块 + frontend 21个页面

---

## 一、整体评估

**结论**：系统基础架构完整，但核心 AI 发布链路未打通，大量 TODO 占位。

- 后端✅：路由完整、数据库设计完整、Playwright 架构统一
- AI 调用⚠️：配置有问题，模型 fallback 路径错误
- 发布调度❌：调度器是空壳，实际不发布
- Agent 智能体❌：只有 CRUD 骨架，无实际编排能力
- 前端✅：21个页面 UI 完整，品牌语气、Remix、Prompt模板等高级功能已实现

---

## 二、致命问题（必须修复）

### 问题1：AI 模型配置不匹配

**文件**：`backend/src/services/aiService.ts`

**问题**：
- `getModel()` 的 fallback 返回的是 OpenRouter 模型 ID 格式（`qwen/qwen3-235b-a22b`）
- 但系统配置的是 DashScope API Key，两者不兼容
- 导致所有 AI 文本生成接口调用失败

**影响范围**：
- `/api/generate/text` — 文案生成
- `/api/generate/copywriting` — 平台适配文案
- `/api/agent/tasks` — 智能体任务

**修复方案**：
根据 API Key 前缀判断实际模型：
- `sk-cp-` (MiniMax token plan) → `MiniMax-01`
- `sk-sp-` (DashScope Coding Plan) → `qwen-coder-turbo`
- 其他 DashScope → `qwen-plus`

---

### 问题2：调度器是空壳 — 定时发布不执行

**文件**：`backend/src/services/scheduler.ts`

**问题**：`executeTask()` 直接标记任务为 completed，不调用任何平台发布 API。所有通过日历创建的定时发布任务都不会实际执行。

**修复方案**：集成 `publishRouter` 的执行逻辑，根据 platform 调用对应发布服务。

---

### 问题3：5个平台服务全部无重试

每个服务的 `publishXxx` 函数都是一次性调用，失败就报错。

**建议**：加入 3 次重试 + 2s/4s/8s 指数退避

---

## 三、高优先级问题

### 问题4：图片生成分区段，异常处理不统一

MiniMax 和 DashScope 分支独立，异常处理不一致，没有降级方案。

### 问题5：Agent 路由是骨架

创建任务后没有任何实际执行逻辑，没有工作流引擎。

### 问题6：Content Remix 根因未修复

`await prisma.contentHistory.create()` 在 AI 调用之后，如果 AI 返回慢，前端会先拿到响应然后数据库保存失败。

---

## 四、修复优先级

**P0（立即修）**：
1. AI 模型配置 fallback 修复 — 阻塞所有生成功能
2. 调度器 stub 补全 — 定时发布不生效
3. DB 中 API Key 配置检查

**P1（本周修）**：
4. 5 平台服务加 retry
5. Content Remix 根因修复
6. Agent 路由补全 workflow

**P2（后续版本）**：
7. WebSocket 实时反馈
8. Rate Limit 持久化
9. 前端 API 格式统一

---

*报告生成时间：2026-05-07 小虾 AI 审查*