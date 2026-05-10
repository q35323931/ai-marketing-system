# AI 营销本地化系统

> 一次写内容，多平台自动发布 — 小红书 · 知乎 · 抖音 · 快手 · 头条

## 核心功能

1. **用户调研** — 行业定位、产品定位、目标人群分析
2. **差距分析** — AI 自动诊断营销能力缺口
3. **热点趋势** — 多平台热点采集对比
4. **内容生成** — AI 文本 + 图像 + 视频生成
5. **一键分发** — Playwright 内置浏览器自动登录 + 发布
6. **数据追踪** — 效果监控 + AI 优化建议

## 技术栈

- **前端**: Next.js + TypeScript + TailwindCSS + shadcn/ui
- **后端**: Express.js + TypeScript + Prisma + SQLite
- **数据库**: SQLite（开发）→ PostgreSQL（生产）
- **AI**: 百炼 DashScope (qwen3.6-plus)
- **浏览器自动化**: Playwright (Chromium)
- **桌面打包**: Tauri 2.x
- **部署**: Docker + Docker Compose

## 快速开始

### 后端

```bash
cd backend
npm install
npx prisma migrate dev --name init
npm run dev
```

### 前端

```bash
cd frontend
npm install
npm run dev
```

### 桌面版 (Tauri)

```bash
npx tauri dev     # 开发模式
npx tauri build   # 打包安装程序
```

## 支持的平台

| 平台 | 登录方式 | 发布类型 | 状态 |
|------|----------|----------|------|
| 小红书 | Playwright 扫码/账号密码 | 图文+视频 | ✅ |
| 知乎 | Playwright | 文章+想法 | ✅ |
| 抖音 | Playwright 扫码 | 视频 | ✅ |
| 快手 | Playwright | 视频 | ✅ |
| 头条 | Playwright 扫码 | 文章 | ✅ |
| B站 | Playwright | 视频 | ⏳ 开发中 |

## 目录结构

```
ai-marketing-system/
├── backend/              # Express 后端
│   └── src/
│       ├── services/     # 业务逻辑
│       │   ├── xiaohongshuService.ts    # 小红书 Playwright 发布
│       │   ├── xiaohongshuLogin.ts      # 小红书登录管理
│       │   ├── zhihuService.ts          # 知乎登录+发布
│       │   ├── douyinService.ts         # 抖音登录+发布
│       │   ├── kuaishouService.ts       # 快手登录+发布
│       │   ├── toutiaoService.ts        # 头条登录+发布
│       │   └── platformService.ts       # 统一平台管理
│       └── routes/     # API 路由
├── frontend/             # Next.js 前端
├── src-tauri/            # Tauri 桌面配置
│   └── tauri.conf.json
└── docs/                 # 文档
```

## 浏览器自动化说明

所有平台统一使用 **Playwright 内置浏览器** 实现：
- 每个平台独立的 `.browser-data/{platform}/` 目录保存登录态
- 登录一次后自动复用，无需重复扫码
- 发布时直接操作浏览器，不依赖第三方 MCP 服务
