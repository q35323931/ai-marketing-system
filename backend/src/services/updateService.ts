import fs from 'fs-extra';
import path from 'path';
import https from 'https';
import http from 'http';
import crypto from 'crypto';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// 版本服务器配置
const UPDATE_SERVER_URL = process.env.UPDATE_SERVER_URL 
  || 'http://101.200.145.40:8081/updates/latest.json';

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  releaseDate: string;
  releaseNotes: string[];
  forceUpdate: boolean;
  updateLevel: 'frontend' | 'backend' | 'full';
  downloadUrl: string;
  hash: string;
  size: number;
}

export interface RolloutConfig {
  enabled: boolean;
  percentage: number;
  strategy: 'hash' | 'whitelist' | 'blacklist';
  whitelist?: string[];
  blacklist?: string[];
}

export interface LatestVersion {
  version: string;
  releaseDate: string;
  releaseNotes: string[];
  updates: {
    frontend?: { hash: string; size: number; url: string };
    backend?: { hash: string; size: number; url: string };
    full?: { hash: string; size: number; url: string };
  };
  minVersion: string;
  forceUpdate: boolean;
  rollout?: RolloutConfig;
}

export class UpdateService {
  private currentVersion: string;
  private appRoot: string;
  private updateDir: string;
  private deviceId: string;

  constructor() {
    this.appRoot = path.join(__dirname, '../../..');
    this.updateDir = path.join(this.appRoot, 'updates');
    
    // 读取当前版本
    try {
      const pkg = require(path.join(this.appRoot, 'package.json'));
      this.currentVersion = pkg.version || '2.0.0';
    } catch {
      this.currentVersion = '2.0.0';
    }

    // 生成/读取设备 ID
    this.deviceId = this.getDeviceId();
  }

  /**
   * 获取设备 ID（用于灰度判断）
   */
  private getDeviceId(): string {
    const deviceIdFile = path.join(this.appRoot, '.device-id');
    if (fs.existsSync(deviceIdFile)) {
      return fs.readFileSync(deviceIdFile, 'utf-8').trim();
    }
    const id = crypto.randomBytes(16).toString('hex');
    fs.writeFileSync(deviceIdFile, id);
    return id;
  }

  /**
   * 1. 检查更新
   */
  async checkForUpdate(deviceId?: string): Promise<UpdateInfo | null> {
    try {
      const latest = await this.fetchLatestVersion();
      if (!latest) {
        console.log('[Update] 无法获取版本信息');
        return null;
      }

      // 灰度判断
      if (!this.isInRollout(latest, deviceId || this.deviceId)) {
        console.log('[Update] 未命中灰度，不推送更新');
        return null;
      }

      // 版本比较
      if (this.compareVersions(latest.version, this.currentVersion) <= 0) {
        return null; // 已是最新版本
      }

      // 确定更新级别
      const level = this.determineUpdateLevel(latest);
      const update = latest.updates[level];
      
      if (!update || !update.url) {
        console.log(`[Update] 未找到 ${level} 级别的更新包`);
        return null;
      }

      return {
        currentVersion: this.currentVersion,
        latestVersion: latest.version,
        releaseDate: latest.releaseDate,
        releaseNotes: latest.releaseNotes,
        forceUpdate: latest.forceUpdate,
        updateLevel: level,
        downloadUrl: update.url,
        hash: update.hash,
        size: update.size
      };
    } catch (error) {
      console.error('[Update] 检查更新失败:', error);
      return null;
    }
  }

  /**
   * 2. 下载更新
   */
  async downloadUpdate(updateInfo: UpdateInfo): Promise<{ filePath: string; progress: number }> {
    await fs.ensureDir(this.updateDir);
    const fileName = path.basename(updateInfo.downloadUrl) || `update-${updateInfo.latestVersion}.zip`;
    const filePath = path.join(this.updateDir, fileName);
    let downloaded = 0;

    return new Promise((resolve, reject) => {
      const urlProtocol = updateInfo.downloadUrl.startsWith('https') ? https : http;
      
      urlProtocol.get(updateInfo.downloadUrl, (response) => {
        // 处理重定向
        if (response.statusCode === 301 || response.statusCode === 302) {
          const redirectUrl = response.headers.location;
          if (redirectUrl) {
            const redirectProtocol = redirectUrl.startsWith('https') ? https : http;
            redirectProtocol.get(redirectUrl, (res) => {
              this.handleDownload(res, filePath, updateInfo.size, resolve, reject);
            }).on('error', reject);
          }
          return;
        }
        this.handleDownload(response, filePath, updateInfo.size, resolve, reject);
      }).on('error', reject);
    });
  }

  private handleDownload(
    response: http.IncomingMessage,
    filePath: string,
    totalSize: number,
    resolve: (result: { filePath: string; progress: number }) => void,
    reject: (error: Error) => void
  ): void {
    const file = fs.createWriteStream(filePath);
    let downloaded = 0;

    response.pipe(file);

    // 进度跟踪
    const progressInterval = setInterval(() => {
      if (totalSize > 0) {
        const progress = Math.round((downloaded / totalSize) * 100);
        // 进度可通过事件系统通知前端
      }
    }, 1000);

    response.on('data', (chunk: Buffer) => {
      downloaded += chunk.length;
    });

    file.on('finish', () => {
      clearInterval(progressInterval);
      file.close();
      resolve({ filePath, progress: 100 });
    });

    file.on('error', (err) => {
      clearInterval(progressInterval);
      fs.unlink(filePath, () => {});
      reject(err);
    });
  }

  /**
   * 3. 验证文件完整性
   */
  async verifyFile(filePath: string, expectedHash: string): Promise<boolean> {
    try {
      if (expectedHash === 'sha256:placeholder') return true; // 跳过占位符
      
      const fileBuffer = await fs.readFile(filePath);
      const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      const expectedHashValue = expectedHash.replace('sha256:', '');
      return hash === expectedHashValue;
    } catch (error) {
      console.error('[Update] 文件验证失败:', error);
      return false;
    }
  }

  /**
   * 4. 应用更新
   */
  async applyUpdate(filePath: string, level: string): Promise<{ success: boolean; message: string }> {
    try {
      const extractDir = path.join(this.updateDir, 'extracted');
      await fs.ensureDir(extractDir);

      if (level === 'full') {
        // 完整更新：启动安装器，退出当前应用
        return this.applyFullUpdate(filePath);
      }

      if (level === 'frontend') {
        // 前端热更新
        return this.applyFrontendUpdate(filePath, extractDir);
      }

      if (level === 'backend') {
        // 后端服务更新
        return this.applyBackendUpdate(filePath, extractDir);
      }

      return { success: false, message: '未知的更新级别' };
    } catch (err) {
      const error = err as Error;
      console.error('[Update] 应用更新失败:', error);
      return { success: false, message: error.message };
    }
  }

  private async applyFullUpdate(filePath: string): Promise<{ success: boolean; message: string }> {
    // Windows: 启动安装器后退出
    if (process.platform === 'win32') {
      try {
        // 使用 start 命令异步启动安装器
        await execAsync(`start "" "${filePath}"`);
        
        // 标记待退出
        await fs.writeJson(
          path.join(this.appRoot, 'pending-exit.json'),
          { reason: 'full-update', timestamp: Date.now() }
        );
        
        // 延迟退出（给安装器启动时间）
        setTimeout(() => process.exit(0), 3000);
        
        return { success: true, message: '安装器已启动，应用即将重启' };
      } catch (error) {
        return { success: false, message: '启动安装器失败' };
      }
    }

    // Linux/Mac
    try {
      await execAsync(`chmod +x "${filePath}" && "${filePath}" &`);
      setTimeout(() => process.exit(0), 3000);
      return { success: true, message: '安装器已启动，应用即将重启' };
    } catch {
      return { success: false, message: '启动安装器失败' };
    }
  }

  private async applyFrontendUpdate(
    filePath: string, 
    extractDir: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      // 解压（zip 文件）
      await execAsync(`tar -xf "${filePath}" -C "${extractDir}"`);
      
      // 替换前端构建文件
      const srcDir = path.join(extractDir, 'frontend', '.next');
      const destDir = path.join(this.appRoot, 'frontend', '.next');
      
      if (await fs.pathExists(srcDir)) {
        await fs.remove(destDir);
        await fs.copy(srcDir, destDir);
      }

      // 清理
      setTimeout(() => fs.remove(extractDir), 60000);
      
      return { 
        success: true, 
        message: '前端更新成功，请刷新页面',
      };
    } catch (error) {
      return { success: false, message: `前端更新失败: ${(error as Error).message}` };
    }
  }

  private async applyBackendUpdate(
    filePath: string,
    extractDir: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      // 备份当前版本
      const backupDir = path.join(this.appRoot, 'backups', `v${this.currentVersion}`);
      await fs.ensureDir(backupDir);
      await fs.copy(
        path.join(this.appRoot, 'backend', 'src'),
        path.join(backupDir, 'src')
      );

      // 解压更新
      await execAsync(`tar -xf "${filePath}" -C "${extractDir}"`);
      
      // 替换后端代码
      const srcDir = path.join(extractDir, 'backend', 'src');
      const destDir = path.join(this.appRoot, 'backend', 'src');
      
      if (await fs.pathExists(srcDir)) {
        await fs.remove(destDir);
        await fs.copy(srcDir, destDir);
      }

      // 标记需要重启
      await fs.writeJson(
        path.join(this.appRoot, 'pending-restart.json'),
        { reason: 'backend-update', timestamp: Date.now() }
      );

      // 清理
      setTimeout(() => fs.remove(extractDir), 60000);

      return { 
        success: true, 
        message: '后端更新成功，服务将自动重启'
      };
    } catch (error) {
      return { success: false, message: `后端更新失败: ${(error as Error).message}` };
    }
  }

  /**
   * 灰度判断逻辑
   */
  private isInRollout(latest: LatestVersion, deviceId: string): boolean {
    const rollout = latest.rollout;
    if (!rollout || !rollout.enabled) return true; // 无灰度配置 = 全量推送

    const { strategy, percentage, whitelist, blacklist } = rollout;

    // 黑名单优先
    if (blacklist?.includes(deviceId)) return false;

    // 白名单优先
    if (whitelist?.includes(deviceId)) return true;

    if (strategy === 'whitelist') return false;
    if (strategy === 'blacklist') return true;

    // hash 策略
    if (strategy === 'hash') {
      const hash = crypto.createHash('md5').update(deviceId).digest('hex');
      const hashValue = parseInt(hash.substring(0, 8), 16);
      const threshold = (percentage / 100) * 0xffffffff;
      return hashValue < threshold;
    }

    return true;
  }

  /**
   * 版本比较
   */
  private compareVersions(a: string, b: string): number {
    const partsA = a.split('.').map(Number);
    const partsB = b.split('.').map(Number);
    
    for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
      const valA = partsA[i] || 0;
      const valB = partsB[i] || 0;
      if (valA > valB) return 1;
      if (valA < valB) return -1;
    }
    return 0;
  }

  /**
   * 确定更新级别
   */
  private determineUpdateLevel(latest: LatestVersion): 'frontend' | 'backend' | 'full' {
    if (latest.updates.full?.url) return 'full';
    if (latest.updates.backend?.url) return 'backend';
    if (latest.updates.frontend?.url) return 'frontend';
    return 'full';
  }

  /**
   * 从服务器获取最新版本信息
   */
  private async fetchLatestVersion(): Promise<LatestVersion | null> {
    return new Promise((resolve) => {
      const urlProtocol = UPDATE_SERVER_URL.startsWith('https') ? https : http;
      
      urlProtocol.get(UPDATE_SERVER_URL, (response) => {
        if (response.statusCode === 301 || response.statusCode === 302) {
          const redirectUrl = response.headers.location;
          if (redirectUrl) {
            const redirectProtocol = redirectUrl.startsWith('https') ? https : http;
            redirectProtocol.get(redirectUrl, (res) => {
              this.parseResponse(res, resolve);
            }).on('error', () => resolve(null));
          } else {
            resolve(null);
          }
          return;
        }
        this.parseResponse(response, resolve);
      }).on('error', () => resolve(null));
    });
  }

  private parseResponse(
    response: http.IncomingMessage,
    resolve: (data: LatestVersion | null) => void
  ): void {
    let data = '';
    response.on('data', (chunk) => { data += chunk; });
    response.on('end', () => {
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve(null);
      }
    });
  }

  /**
   * 获取当前版本
   */
  getCurrentVersion(): string {
    return this.currentVersion;
  }

  /**
   * 获取设备 ID
   */
  getDeviceIdPublic(): string {
    return this.deviceId;
  }
}
