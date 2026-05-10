# 远程升级方案设计

> AI 营销系统 - 自动更新机制
> 设计日期: 2026-04-16
> 版本: v2.0.0 → v2.1.0+

---

## 一、问题分析

当前系统是本地桌面应用（Next.js 前端 + Express 后端），存在以下问题：
1. 更新必须手动替换文件
2. 用户无法感知新版本
3. 部署在客户机器上无法统一升级
4. 打包成桌面应用后（Electron/Tauri），需要自动更新能力

---

## 二、架构设计

### 整体流程图

```
┌─────────────────────────────────────────────────────┐
│                    用户桌面端                         │
│                                                      │
│  ┌──────────┐    ┌──────────┐    ┌───────────────┐  │
│  │ 前端 UI  │◄──►│ 后端 API │◄──►│ 升级服务模块   │  │
│  │ (Next.js)│    │(Express) │    │ (UpdateService)│  │
│  └──────────┘    └──────────┘    └───────┬───────┘  │
│                                          │           │
└──────────────────────────────────────────┼───────────┘
                                           │ HTTPS
                                           ▼
                              ┌────────────────────┐
                              │  版本服务器         │
                              │  阿里云 ECS           │
                              │  101.200.145.40      │
                              └────────────────────┘
```

### 三层升级机制

```
┌─────────────────────────────────────────────────────┐
│                 升级策略 (三级)                       │
│                                                      │
│ Level 1: 热更新 (Hot Update)                         │
│   - 前端静态资源更新                                   │
│   - 无需重启，刷新页面即可                              │
│   - 适合：UI 修复、文案更新                            │
│                                                      │
│ Level 2: 服务更新 (Service Update)                    │
│   - 后端代码更新                                       │
│   - 需要重启后端服务                                    │
│   - 适合：API 变更、数据库迁移                          │
│                                                      │
│ Level 3: 完整更新 (Full Update)                       │
│   - 桌面应用完整包更新                                  │
│   - 需要退出应用，运行安装器                            │
│   - 适合：重大版本升级、依赖变更                         │
│                                                      │
│ 自动判断升级级别，选择最小影响方案                        │
└─────────────────────────────────────────────────────┘
```

---

## 三、技术实现

### 3.1 版本服务器设计

**版本服务器：阿里云 ECS（101.200.145.40）**
```
http://101.200.145.40:8081/updates/latest.json
http://101.200.145.40:8080/updates/v2.1.0/ai-marketing-v2.1.0-setup.exe
```
- 复用现有阿里云 ECS，零额外成本
- 国内访问快，延迟低
- 完全自主控制
- 支持断点续传

**服务器部署方案：**
```
# 在 ECS 上创建更新文件目录
mkdir -p /opt/updates/v2.1.0

# 用 Nginx 提供静态文件服务（轻量，无需额外进程）
# /etc/nginx/conf.d/updates.conf:
server {
    listen 8081;
    server_name 101.200.145.40;
    
    location /updates/ {
        root /opt/;
        autoindex on;
        add_header Cache-Control "no-cache";
    }
}

# 或使用 Python 快速启动（开发阶段）
cd /opt/updates && python3 -m http.server 8080
```

**版本文件格式 (`latest.json`)**：
```json
{
  "version": "2.1.0",
  "releaseDate": "2026-04-16",
  "releaseNotes": [
    "新增知乎平台登录支持",
    "修复小红书发布超时问题",
    "UI 优化：数据看板改版"
  ],
  "updates": {
    "frontend": {
      "hash": "sha256:abc123...",
      "size": 15728640,
      "url": "https://.../frontend-v2.1.0.zip"
    },
    "backend": {
      "hash": "sha256:def456...",
      "size": 5242880,
      "url": "https://.../backend-v2.1.0.zip"
    },
    "full": {
      "hash": "sha256:ghi789...",
      "size": 45088768,
      "url": "https://.../ai-marketing-v2.1.0-setup.exe",
      "type": "installer"
    }
  },
  "minVersion": "2.0.0",
  "forceUpdate": false
}
```

### 3.2 后端升级服务 (`updateService.ts`)

```typescript
import fs from 'fs-extra';
import path from 'path';
import https from 'https';
import crypto from 'crypto';

export class UpdateService {
  private currentVersion: string;
  private updateCheckUrl: string;
  private updateDir: string;
  private appRoot: string;

  constructor() {
    const pkg = require(path.join(__dirname, '../../package.json'));
    this.currentVersion = pkg.version;
    this.updateCheckUrl = process.env.UPDATE_SERVER_URL 
      || 'https://github.com/.../releases/latest/download/latest.json';
    this.updateDir = path.join(__dirname, '../../updates');
    this.appRoot = path.join(__dirname, '../..');
  }

  // 1. 检查更新
  async checkForUpdate(): Promise<UpdateInfo | null> {
    const latest = await this.fetchLatestVersion();
    if (!latest || latest.forceUpdate === undefined) return null;

    if (this.compareVersions(latest.version, this.currentVersion) > 0) {
      return {
        currentVersion: this.currentVersion,
        latestVersion: latest.version,
        releaseNotes: latest.releaseNotes,
        forceUpdate: latest.forceUpdate,
        updateLevel: this.determineUpdateLevel(latest),
        downloadUrl: latest.updates[this.determineUpdateLevel(latest)].url
      };
    }
    return null;
  }

  // 2. 下载更新
  async downloadUpdate(updateInfo: UpdateInfo): Promise<string> {
    await fs.ensureDir(this.updateDir);
    const filePath = path.join(this.updateDir, `update-${updateInfo.latestVersion}.zip`);
    
    return new Promise((resolve, reject) => {
      const file = fs.createWriteStream(filePath);
      https.get(updateInfo.downloadUrl, (response) => {
        if (response.statusCode === 302) {
          // Follow redirect
          https.get(response.headers.location!, (res) => {
            res.pipe(file);
            file.on('finish', () => resolve(filePath));
          });
        } else {
          response.pipe(file);
          file.on('finish', () => resolve(filePath));
        }
      });
    });
  }

  // 3. 验证文件完整性
  async verifyFile(filePath: string, expectedHash: string): Promise<boolean> {
    const fileBuffer = await fs.readFile(filePath);
    const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    return hash === expectedHash;
  }

  // 4. 应用更新
  async applyUpdate(filePath: string, level: string): Promise<void> {
    const extractDir = path.join(this.updateDir, 'extracted');
    await fs.ensureDir(extractDir);
    
    // 解压更新包
    await this.extractArchive(filePath, extractDir);
    
    if (level === 'frontend') {
      // 热更新：替换前端静态文件
      await fs.copy(
        path.join(extractDir, 'frontend'),
        path.join(this.appRoot, 'frontend/.next')
      );
      // 通知前端刷新
      this.notifyFrontendRefresh();
    } else if (level === 'backend') {
      // 服务更新：替换后端代码 + 重启
      await fs.copy(
        path.join(extractDir, 'backend'),
        path.join(this.appRoot, 'backend')
      );
      // 标记需要重启
      await fs.writeJson(
        path.join(this.appRoot, 'pending-restart.json'),
        { reason: 'update', timestamp: Date.now() }
      );
      // 优雅关闭，由进程管理器重启
      this.gracefulRestart();
    } else if (level === 'full') {
      // 完整更新：启动安装器，退出当前应用
      const installer = path.join(this.updateDir, 'installer.exe');
      await fs.copy(filePath, installer);
      
      // 启动安装器后退出
      const { exec } = require('child_process');
      exec(`"${installer}" /SILENT`, (error: Error | null) => {
        if (error) console.error('Installer error:', error);
      });
      
      // 延迟退出
      setTimeout(() => process.exit(0), 2000);
    }
    
    // 清理临时文件
    setTimeout(() => fs.remove(this.updateDir), 60000);
  }

  // 辅助方法...
  private compareVersions(a: string, b: string): number { ... }
  private determineUpdateLevel(latest: any): string { ... }
  private async fetchLatestVersion(): Promise<any> { ... }
  private notifyFrontendRefresh(): void { ... }
  private gracefulRestart(): void { ... }
}
```

### 3.3 API 路由 (`routes/update.ts`)

```typescript
import { Router } from 'express';
import { UpdateService } from '../services/updateService';

const router = Router();
const updateService = new UpdateService();

// 检查更新
router.get('/check', async (req, res) => {
  try {
    const update = await updateService.checkForUpdate();
    res.json({
      success: true,
      data: update,
      currentVersion: updateService.getCurrentVersion()
    });
  } catch (error) {
    res.json({
      success: true,
      data: null,
      currentVersion: updateService.getCurrentVersion()
    });
  }
});

// 下载更新
router.post('/download', async (req, res) => {
  try {
    const { downloadUrl } = req.body;
    const filePath = await updateService.downloadUpdate({ downloadUrl } as any);
    res.json({ success: true, data: { filePath } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 应用更新
router.post('/apply', async (req, res) => {
  try {
    const { filePath, level } = req.body;
    await updateService.applyUpdate(filePath, level);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 强制更新检查（启动时调用）
router.get('/force-check', async (req, res) => {
  const update = await updateService.checkForUpdate();
  if (update?.forceUpdate) {
    res.json({ success: true, data: update, mustUpdate: true });
  } else {
    res.json({ success: true, data: null, mustUpdate: false });
  }
});

export default router;
```

### 3.4 前端 UI 组件 (`components/UpdateChecker.tsx`)

```typescript
'use client';
import { useState, useEffect } from 'react';

interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string[];
  forceUpdate: boolean;
  updateLevel: 'frontend' | 'backend' | 'full';
}

export default function UpdateChecker() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showModal, setShowModal] = useState(false);

  // 启动时自动检查
  useEffect(() => {
    checkForUpdate();
    // 每 30 分钟检查一次
    const interval = setInterval(checkForUpdate, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const checkForUpdate = async () => {
    const res = await fetch('http://localhost:3001/api/update/check');
    const { data } = await res.json();
    if (data) {
      setUpdate(data);
      setShowModal(true);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    // 下载 + 应用更新
    // ...
  };

  if (!showModal || !update) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-bold mb-2">
          🎉 发现新版本 v{update.latestVersion}
        </h3>
        <p className="text-sm text-gray-500 mb-4">
          当前版本：v{update.currentVersion}
        </p>
        
        <div className="mb-4">
          <p className="text-sm font-medium mb-1">更新内容：</p>
          <ul className="text-sm text-gray-600 space-y-1">
            {update.releaseNotes.map((note, i) => (
              <li key={i}>• {note}</li>
            ))}
          </ul>
        </div>

        {downloading ? (
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-500 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={handleDownload}
              className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600"
            >
              {update.forceUpdate ? '必须更新' : '立即更新'}
            </button>
            {!update.forceUpdate && (
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg"
              >
                稍后
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## 四、发布流程

### 开发者侧（发布新版本）

```bash
# 1. 更新版本号
npm version patch  # 2.0.0 → 2.0.1
# 或
npm version minor  # 2.0.0 → 2.1.0

# 2. 构建
npm run build:all

# 3. 打包更新包
node scripts/package-update.js

# 4. 上传到版本服务器
node scripts/publish-update.js

# 5. 创建 GitHub Release
gh release create v2.1.0 \
  --title "v2.1.0" \
  --notes "更新内容..." \
  latest.json \
  ai-marketing-v2.1.0-setup.exe
```

### 用户侧（自动更新）

```
1. 用户打开应用
2. 前端自动调用 /api/update/check
3. 如果有更新 → 弹出更新弹窗
4. 用户点击"立即更新"
5. 后端下载更新包 → 验证哈希 → 应用更新
6. 根据更新级别：
   - 热更新：页面自动刷新
   - 服务更新：后端重启，前端提示"服务升级中"
   - 完整更新：启动安装器，退出应用
7. 更新完成，用户使用新版本
```

---

## 五、安全机制

### 5.1 文件完整性校验
- SHA-256 哈希校验
- 签名验证（可选）

### 5.2 回滚机制
```
更新前：备份当前版本到 backups/v2.0.0/
更新中：如果失败 → 自动回滚
更新后：保留 3 个历史版本，支持手动回滚
```

### 5.3 强制更新
- `forceUpdate: true` → 用户无法跳过
- 用于安全修复、协议变更等场景

### 5.4 灰度发布机制

**版本文件格式扩展（支持灰度）：**
```json
{
  "version": "2.1.0",
  "releaseDate": "2026-04-16",
  "releaseNotes": ["新增知乎平台登录支持", "修复小红书发布超时问题"],
  "updates": { "...": "..." },
  "minVersion": "2.0.0",
  "forceUpdate": false,
  
  "rollout": {
    "enabled": true,
    "percentage": 30,
    "strategy": "hash",
    "whitelist": ["user-001", "user-002"],
    "blacklist": ["user-999"]
  }
}
```

**灰度策略：**
| 策略 | 说明 | 适用场景 |
|------|------|----------|
| `hash`（默认） | 根据用户设备 ID 哈希分配 | 常规灰度 |
| `whitelist` | 白名单用户优先获取 | 内部测试 |
| `blacklist` | 黑名单用户延迟获取 | 问题用户隔离 |
| `percentage` | 按百分比随机分配 | 大规模发布 |

**灰度升级流程：**
```
1. 客户端检查更新时，上报设备 ID
2. 版本服务器根据灰度规则判断是否返回新版本
3. 如果命中灰度 → 返回更新信息
4. 如果未命中 → 返回 null（保持当前版本）
5. 灰度比例逐步提升：10% → 30% → 50% → 100%
6. 全量发布后，移除 rollout 配置
```

**灰度控制面板（可选 Web 界面）：**
```
http://101.200.145.40:8081/admin/rollout

┌─────────────────────────────────────┐
│  灰度发布控制面板                    │
├─────────────────────────────────────┤
│ 版本: v2.1.0                        │
│ 当前灰度: 30%                       │
│ 已推送: 127/423 用户                │
│                                     │
│ [────████████░░░░────] 30%          │
│                                     │
│ 调整比例: [10%] [30%] [50%] [100%] │
│ 白名单: user-001, user-002          │
│ 黑名单: user-999                    │
│                                     │
│ [保存配置] [暂停发布] [紧急回滚]     │
└─────────────────────────────────────┘
```

**紧急回滚：**
```json
{
  "version": "2.0.0",
  "rollback": true,
  "message": "v2.1.0 发现严重 Bug，请回滚到 v2.0.0"
}
```

**灰度监控指标：**
- 推送成功率（下载完成率）
- 更新后崩溃率
- 用户反馈问题数
- 回滚触发条件（崩溃率 > 5% 自动回滚）

---

## 六、实现计划

| 阶段 | 任务 | 预计时间 |
|------|------|----------|
| Phase 1 | 后端 UpdateService + API 路由 | 2h |
| Phase 2 | 前端 UpdateChecker 组件 | 1h |
| Phase 3 | 版本服务器搭建（阿里云 ECS + Nginx，端口 8081） | ✅ 已完成 |
| Phase 4 | 发布脚本（打包 + 上传） | 1h |
| Phase 5 | 灰度发布控制面板 | 2h |
| Phase 6 | 端到端测试 | 1h |

**总计：约 8 小时**

---

## 七、关键文件清单

需要创建/修改的文件：
```
backend/
  services/updateService.ts          [新建]
  routes/update.ts                   [新建]
  index.ts                           [修改 - 注册 /api/update]

frontend/
  src/components/UpdateChecker.tsx   [新建]
  src/app/layout.tsx                 [修改 - 集成 UpdateChecker]

scripts/
  package-update.js                  [新建]
  publish-update.js                  [新建 - 上传到阿里云 ECS]

server/
  rollout-admin/                     [新建 - 灰度控制面板]
    index.html                       [灰度控制 Web 界面]
    api.js                           [灰度配置管理 API]

docs/
  remote-upgrade-design.md           [本文件]

package.json                         [修改 - 添加更新脚本]
```

---

*方案确认后即可开始开发*
