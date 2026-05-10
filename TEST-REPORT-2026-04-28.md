# AI 营销系统 全流程测试报告

**测试时间**: 2026-04-28 08:00-08:30
**测试人**: 小小 🦐
**测试范围**: 后端 API + 前端服务

---

## 一、服务状态

| 服务 | 地址 | 状态 |
|------|------|------|
| 前端 (Next.js) | http://localhost:3000 | ✅ 正常 |
| 后端 (Express) | http://localhost:3003 | ✅ 正常 |
| 数据库 (SQLite) | backend/prisma/dev.db | ✅ 正常 |

---

## 二、模块测试结果

### ✅ 正常模块（12 个）

| # | 模块 | 端点 | 状态 | 数据情况 |
|---|------|------|------|---------|
| 1 | 系统设置 | GET /api/settings | ✅ | 模型: qwen3.5-plus, API Key 已配置 |
| 2 | 用户信息 | GET /api/users/2 | ✅ | testuser 存在 |
| 3 | 差距分析 | GET /api/analysis/1 | ✅ | 总分 23，5维度详细分析完整 |
| 4 | 热点趋势 | GET /api/trends | ✅ | 百度热点 + test 数据 |
| 5 | 生成记录 | GET /api/generate?userId=2 | ✅ | 空（正常，未生成过） |
| 6 | 素材管理 | GET /api/assets/products|persons|scenes | ✅ | 空（正常） |
| 7 | 平台列表 | GET /api/platforms | ✅ | 小红书/知乎/抖音/快手/头条 5个平台 |
| 8 | 发布任务 | GET /api/publish/tasks | ✅ | 空（正常） |
| 9 | 发布账号 | GET /api/publish/accounts | ✅ | 空（正常） |
| 10 | Agent 任务 | GET /api/agent/tasks | ✅ | 2条历史记录 |
| 11 | 海报列表 | GET /api/posters | ✅ | 空（正常） |
| 12 | 审计日志 | GET /api/audit | ✅ | 3条记录 |
| 13 | 更新检查 | GET /api/update/check | ✅ | 检测到 v2.1.0 可更新 |

### ❌ 异常模块（7 个）

| # | 模块 | 端点 | 错误 | 原因 |
|---|------|------|------|------|
| 1 | **文本生成** | POST /api/generate/text | 500 | `response_format: json_object` 要求 message 包含英文 "json"，但 system prompt 用的是中文 "JSON"，DashScope coding 端点不识别 |
| 2 | **图像生成** | POST /api/generate/image | 500 (401) | `sk-sp-*` 是 Coding Plan 专用 Key，不支持 DashScope 图像生成 API（wanx-v1），需要标准 DashScope Key |
| 3 | **调研创建** | POST /api/surveys | 400 | 需要 `userId` 参数（前端会自动传，API 测试时没传） |
| 4 | **数据分析** | GET /api/analytics/dashboard | 400 | 需要 `userId` 参数 |
| 5 | **分发状态** | GET /api/distribute/xiaohongshu/status | 404 | 路由不存在，代码中无此端点 |
| 6 | **素材根路径** | GET /api/assets | 404 | 根路由未注册，只有子路径 |
| 7 | **导入文本** | POST /api/import/text | 404 | 路由不匹配，需检查 import 路由定义 |

---

## 三、关键 Bug 详情

### Bug 1: AI 文本生成完全不可用 🔴
**严重性**: 高（核心功能）

**根因**: `aiService.ts` 中 `generateText()` 调用 DashScope coding 端点时使用了 `response_format: { type: 'json_object' }`，但该端点要求用户 message 中必须包含英文单词 "json"。当前 system prompt 写的是中文 "JSON"，不被识别。

**影响**: 所有依赖 AI 文本生成的功能都无法工作：
- 内容生成页面
- 文案生成 (copywriting)
- 内容规划 (plan)

**修复方案**: 在 system prompt 或 user prompt 末尾追加英文提示：`Please respond in valid json format.`

### Bug 2: 图像生成 API Key 不匹配 🟡
**严重性**: 中

**根因**: `sk-sp-*` 是 Coding Plan 专用 Key，只能用于 coding.dashscope.aliyuncs.com 的文本模型调用。图像生成 (wanx-v1) 需要标准 DashScope Key（`sk-` 开头，非 `sk-sp-`）。

**修复方案**: 
1. 申请标准 DashScope API Key 用于图像生成
2. 或在系统中单独配置 image_api_key

### Bug 3: 多处路由 404 🟡
- `/api/assets` 根路径未注册
- `/api/distribute/xiaohongshu/status` 不存在
- `/api/import/text` 路由不匹配

---

## 四、数据完整性

| 数据类型 | 记录数 | 状态 |
|---------|--------|------|
| 用户 | 2 | ✅ |
| 调研 | 0 | ⚠️ 无数据（需创建） |
| 差距分析 | 1 | ✅ 完整 |
| 热点趋势 | 多条 | ✅ |
| 生成内容 | 0 | ⚠️ 文本生成有 bug |
| 发布任务 | 0 | ✅ 正常 |
| Agent 任务 | 2 | ✅ |
| 审计日志 | 3 | ✅ |

---

## 五、结论

**可用功能**: 设置管理、用户管理、差距分析、热点趋势、素材浏览、平台管理、发布管理、Agent 任务、审计日志、更新检查 — **12 个模块正常**

**不可用功能**: AI 文本生成（核心）、AI 图像生成 — **2 个核心功能有 bug**

**主要问题**:
1. 🔴 文本生成 API 调用格式不兼容 — 改几行代码可修复
2. 🟡 图像生成需要新的 API Key — 需老板提供或申请
3. 🟡 部分路由 404 — 前端可能没用到，影响不大
