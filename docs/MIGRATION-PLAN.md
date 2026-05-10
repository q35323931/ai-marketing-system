# AI 营销系统 - 项目融合迁移计划

**目标**: 以 `ai-marketing-system`（D:\OpenClawSandbox）为基础，融合 `ai-marketing-tauri` 的成熟模块
**原则**: 完整 > 快速，一次性做好，不搭花架子
**预计总工期**: 6-8 天

---

## Phase 1: 数据库层融合 ✅ COMPLETED
- [x] 合并 Prisma Schema（10表 -> 16表）
- [x] 运行 `prisma migrate dev`
- [x] Prisma Client 更新
- [x] 数据库备份

## Phase 2-3: 后端代码迁移 ✅ COMPLETED
- [x] 新增路由：assets.ts, posters.ts, publish.ts, import.ts
- [x] 增强路由：generate.ts（合并 tauri content.ts）, users.ts（合并 tauri auth.ts）
- [x] 新增服务：analysisService.ts, contentPlanService.ts, pollinations.ts, scheduler.ts
- [x] 新增工具：crypto.ts, validators.ts, logger.ts
- [x] index.ts 注册所有新路由
- [x] TypeScript 编译通过（0 errors）
- [x] 后端启动成功（localhost:3003）
- [x] 14个端点全部可用（含4个新增）

---

## ~~Phase 1: 数据库层融合~~（第1-2天）

### 1.1 合并 Prisma Schema
**预计: 4小时**

以现有 10 张表为基础，从 tauri 迁移以下新增表：

| 操作 | 表名 | 来源 | 说明 |
|------|------|------|------|
| 新增 | `Subscription` | tauri | 订阅管理（计划/状态/账单） |
| 新增 | `ProductAsset` | tauri | 产品素材（含去背景） |
| 新增 | `PersonAsset` | tauri | 人物素材（含去背景） |
| 新增 | `SceneAsset` | tauri | 场景素材 |
| 新增 | `MarketingPoster` | tauri | AI 生成海报 |
| 新增 | `MarketingVideo` | tauri | AI 生成视频 |
| 新增 | `ApiUsage` | tauri | API 用量追踪 |
| 新增 | `EmailVerification` | tauri | 邮箱验证码 |
| 改造 | `User` | 融合 | 增加 emailVerified/订阅/登录追踪 |
| 改造 | `Content` | 融合 | 增加 imageUrl/style 等字段 |
| 保留 | `Trend` | 现有 | ai-marketing-system 独有 |
| 保留 | `AgentTask` | 现有 | ai-marketing-system 独有 |
| 保留 | `PlatformAuth` | 现有 | 多平台登录管理 |
| 保留 | `PlatformConfig` | 现有 | 平台配置 |
| 保留 | `AuditLog` | 现有 | 审计日志 |
| 保留 | `SystemConfig` | 现有 | 系统配置 |

**最终: ~16 张表**

### 1.2 数据库迁移
**预计: 2小时**
- 运行 `prisma migrate dev` 生成迁移
- 数据兼容性检查（现有数据不丢失）
- 生成 Prisma Client

---

## Phase 2: 后端 - 用户认证与多租户（第2-3天）

### 2.1 用户认证系统
**预计: 4小时**

从 tauri 迁移：
- [x] `routes/auth.ts` → JWT 注册/登录
- [x] `middleware/auth.ts` → Token 验证中间件
- [x] `utils/crypto.ts` → 密码加密（bcrypt）
- [x] `utils/token.ts` → JWT 签发/验证
- [ ] 新增：邮箱/手机号验证码
- [ ] 新增：密码找回

改造现有：
- `routes/users.ts` → 合并到 auth 路由
- `services/auth.ts` → 增强认证逻辑

### 2.2 订阅管理
**预计: 2小时**
- 订阅 CRUD 路由
- 套餐配置（免费/基础/专业/企业）
- API 用量限制中间件

### 2.3 认证中间件
**预计: 1小时**
- 全局 auth 中间件
- 角色/权限控制
- 请求限流

---

## Phase 3: 后端 - 内容生成与素材管理（第3-4天）

### 3.1 内容生成 API
**预计: 4小时**

从 tauri 迁移：
- `routes/content.ts` → 文案生成（已有，需融合）
- `routes/posters.ts` → 海报生成（AI 图片）
- `routes/videos.ts` → 视频生成
- `routes/import.ts` → 素材导入
- `services/aiService.ts` → AI 服务封装
- `services/pollinations.ts` → 图片生成服务

融合现有：
- `routes/generate.ts` → 与 tauri 内容生成合并
- `services/aiService.ts` → 已有，需增强

### 3.2 素材资产管理
**预计: 3小时**
- `routes/assets.ts` → 产品/人物/场景 CRUD
- 去背景服务集成
- 素材上传/存储

### 3.3 分析服务
**预计: 2小时**

从 tauri 迁移：
- `services/analysisService.ts` → 分析报告生成
- `services/contentPlanService.ts` → 营销规划生成
- `services/scheduler.ts` → 定时任务调度

融合现有：
- `routes/analysis.ts` → 已有，增强分析维度
- `routes/audit.ts` → 已有，保留

---

## Phase 4: 前端 - 认证与基础页面（第4-5天）

### 4.1 登录/注册页面
**预计: 4小时**
- [ ] 新增 `/login` 页面
- [ ] 新增 `/register` 页面
- [ ] JWT Token 存储（localStorage/cookie）
- [ ] 路由守卫（未登录跳转）
- [ ] 忘记密码页面

### 4.2 全局布局改造
**预计: 2小时**
- 用户头像/昵称显示
- 导航栏增加用户菜单
- 订阅状态提示
- Sidebar 增加素材管理入口

### 4.3 设置页面增强
**预计: 2小时**
- API Key 管理
- 订阅管理
- 邮箱/手机验证
- 账号安全设置

---

## Phase 5: 前端 - 素材与内容生成（第5-6天）

### 5.1 素材管理页面
**预计: 5小时**
- [ ] 新增 `/assets` 页面
  - 产品素材列表（上传/导入/去背景）
  - 人物素材列表
  - 场景素材列表
- [ ] 素材上传组件
- [ ] 素材详情/编辑页面

### 5.2 海报生成页面
**预计: 3小时**
- [ ] 新增 `/posters` 页面
- [ ] 海报模板选择
- [ ] AI 生成（选择产品/人物/场景 → 生成海报）
- [ ] 海报历史/下载

### 5.3 内容生成页增强
**预计: 3小时**
- 现有 `/generate` 页已有文案+视频
- 增加海报生成入口
- 增加素材选择器
- 风格/模板选项（从 tauri 迁移）

---

## Phase 6: 前端 - 发布与数据追踪（第6-7天）

### 6.1 发布任务页面
**预计: 3小时**
- [ ] 新增 `/publish` 页面
- 定时发布设置
- 发布状态追踪（pending/processing/success/failed）
- 批量发布

### 6.2 数据看板增强
**预计: 3小时**
- 现有 `/analytics` 已有基础图表
- 增加：用户增长、内容转化率、平台对比
- 增加：API 用量统计
- 增加：订阅使用报告

### 6.3 首页仪表盘
**预计: 2小时**
- 关键指标卡片
- 最近活动
- 快速操作入口
- 订阅状态

---

## Phase 7: 收尾与测试（第7-8天）

### 7.1 端到端测试
**预计: 4小时**
- 注册 → 登录 → 完成调研 → 生成内容 → 发布 → 查看数据
- 多平台登录流程（小红书/抖音/知乎）
- 智能体任务调度

### 7.2 清理
**预计: 2小时**
- 删除重复/废弃代码
- 统一错误处理
- 统一 API 响应格式
- 补充缺失的文档

### 7.3 智能体引擎 Beta 标签
- 确认功能完成后，将 `page.tsx` 中 `status: 'beta'` → `'ready'`

---

## 迁移优先级矩阵

| 优先级 | 模块 | 原因 |
|--------|------|------|
| P0 | 数据库合并 | 所有其他工作依赖 |
| P0 | 用户认证 | 产品基础 |
| P1 | 内容生成（海报/视频） | 核心产出 |
| P1 | 素材管理 | 内容生成的输入 |
| P2 | 发布任务 | 核心产出闭环 |
| P2 | 数据看板 | 效果追踪 |
| P3 | 订阅计费 | 商业化（可后做） |
| P3 | 邮箱验证 | 锦上添花 |

---

## 风险点

1. **tauri 的浏览器自动化服务** (`browserAutomation.ts`) — 需要评估是否与 ai-marketing-system 的 Playwright 方案冲突
2. **Prisma 迁移兼容性** — 现有数据需要保留，迁移脚本需仔细测试
3. **前端页面数量增加** — 从 10 页 → 16+ 页，注意路由组织

---

## 完成后的项目结构

```
ai-marketing-system/
├── backend/
│   ├── src/
│   │   ├── routes/          # 13+8 = ~18 路由
│   │   ├── services/        # 10+ 服务
│   │   ├── middleware/      # auth/error/rateLimit
│   │   ├── config/          # 数据库/环境配置
│   │   └── utils/           # 加密/token/验证
│   └── prisma/
│       └── schema.prisma    # ~16 张表
├── frontend/
│   └── src/app/
│       ├── (auth)/          # 登录/注册/忘记密码
│       ├── page.tsx         # 首页仪表盘
│       ├── survey/          # 调研问卷
│       ├── analysis/        # 分析报告
│       ├── trends/          # 趋势采集
│       ├── generate/        # 内容生成（文案+视频+海报）
│       ├── assets/          # 素材管理
│       ├── distribute/      # 分发管理
│       ├── publish/         # 发布任务
│       ├── analytics/       # 数据看板
│       ├── platforms/       # 平台管理
│       ├── agent/           # 智能体引擎
│       └── settings/        # 设置
└── docs/
    └── MIGRATION-PLAN.md    # 本文件
```

---

*创建时间: 2026-04-26 | 创建者: 小小*
