/**
 * 抖音服务 — Playwright 登录 + 发布
 * 修复：checkLoginStatus 不再 goto() 刷新页面，保持登录页引用，不打断登录
 * 修复 2026-05-07: 添加重试机制 (3次重试 + 指数退避)
 */
import { chromium, BrowserContext, Page } from 'playwright';
import { prisma } from '../index';
import * as path from 'path';

// ==================== 重试工具 ====================
const MAX_RETRIES = 3;

async function withRetry<T>(
  fn: () => Promise<T>,
  options: { maxRetries?: number; baseDelayMs?: number; label?: string } = {}
): Promise<T> {
  const { maxRetries = MAX_RETRIES, baseDelayMs = 2000, label = 'operation' } = options;
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (e: any) {
      lastError = e;
      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt - 1);
        console.warn(`[Retry] ${label} 失败，第 ${attempt}/${maxRetries} 次，${delay}ms 后重试: ${e.message}`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError || new Error(`${label} 全部重试失败`);
}

const USER_DATA_DIR = path.join(process.cwd(), '.browser-data', 'douyin');

let _context: BrowserContext | null = null;
let _loginPage: Page | null = null;

async function ensureBrowser(): Promise<{ context: BrowserContext; page: Page }> {
  if (_context && !_context.isClosed()) {
    if (_loginPage && !_loginPage.isClosed()) {
      return { context: _context, page: _loginPage };
    }
    const p = await _context.newPage();
    _loginPage = p;
    return { context: _context, page: p };
  }
  _context = await chromium.launchPersistentContext(USER_DATA_DIR, {
    headless: false,
    args: ['--window-size=1280,800']
  });
  _loginPage = await _context.newPage();
  return { context: _context, page: _loginPage };
}

/** 检测页面是否已登录 */
async function isLoggedIn(page: Page): Promise<boolean> {
  try {
    const url = page.url();
    if (url.includes('/login') || url.includes('signin')) return false;
    const content = await page.content();
    return content.includes('发布') || content.includes('创作') || content.includes('个人主页') || content.includes('我的主页');
  } catch { return false; }
}

/** 提取用户名 */
async function getUsername(page: Page): Promise<string> {
  try {
    for (const sel of ['[class*="nickname"]', '[class*="username"]', '.user-name']) {
      const el = await page.$(sel);
      if (el) { const t = await el.textContent(); if (t?.trim()) return t.trim(); }
    }
  } catch {}
  return '抖音用户';
}

/** 保存 cookies 到数据库 */
async function saveLoginState(context: BrowserContext, username: string, userId: number): Promise<void> {
  try {
    const cookies = await context.cookies();
    await prisma.platformAuth.upsert({
      where: { userId_platform: { userId, platform: 'douyin' } },
      update: { status: 'active', lastLoginAt: new Date(), authData: JSON.stringify(cookies), accountInfo: JSON.stringify({ username }), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      create: { userId, platform: 'douyin', authType: 'cookie', authData: JSON.stringify(cookies), accountInfo: JSON.stringify({ username }), status: 'active', lastLoginAt: new Date(), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
    });
  } catch (e) { console.error('[Douyin] 保存登录态失败:', e); }
}

export async function openDouyinLogin(userId: number): Promise<{ qrcode: string }> {
  const { context, page } = await ensureBrowser();
  _loginPage = page;

  await page.goto('https://creator.douyin.com', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(5000);

  if (await isLoggedIn(page)) {
    const username = await getUsername(page);
    await saveLoginState(context, username, userId);
    return { qrcode: 'already-logged-in' };
  }

  return { qrcode: 'browser-opened' };
}

/** 检查登录状态 — 不再 page.goto()！直接检查当前页面 */
export async function checkDouyinLoginStatus(userId: number): Promise<{ loggedIn: boolean; accountInfo?: any }> {
  try {
    const { context, page } = await ensureBrowser();

    if (await isLoggedIn(page)) {
      const username = await getUsername(page);
      await saveLoginState(context, username, userId);
      return { loggedIn: true, accountInfo: { username } };
    }

    return { loggedIn: false };
  } catch { return { loggedIn: false }; }
}

/** 发布视频（带重试）*/
export async function publishDouyinVideo(options: { title: string; content: string; video: string; topics?: string[] }): Promise<{ success: boolean; error?: string; message?: string; postUrl?: string; postId?: string }> {
  return withRetry(async () => {
    let pg: Page | null = null;
    try {
      if (options.title.length > 30) return { success: false, error: '标题超过30字限制' };

      const { page } = await ensureBrowser();
      pg = page;

      if (!await isLoggedIn(page)) return { success: false, error: '抖音未登录' };

      await page.goto('https://creator.douyin.com/creator-micro/content/upload', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(5000);
      await page.screenshot({ path: path.join(process.cwd(), 'douyin-upload-debug.png') });

      const fileInput = await page.$('input[type="file"]');
      if (!fileInput) return { success: false, error: '未找到文件上传控件' };
      const videoPath = path.isAbsolute(options.video) ? options.video : path.resolve(options.video);
      await fileInput.setInputFiles(videoPath);
      await page.waitForTimeout(15000);

      const descInput = await page.$('textarea[placeholder*="描述"], textarea[placeholder*="标题"], [contenteditable="true"]');
      if (descInput) { await descInput.click(); await descInput.fill(options.content); await page.waitForTimeout(1000); }

      if (options.topics?.length) {
        for (const topic of options.topics.slice(0, 5)) {
          const topicInput = await page.$('input[placeholder*="话题"], input[placeholder*="添加"]');
          if (topicInput) { await topicInput.click(); await topicInput.fill(`#${topic}`); await page.waitForTimeout(1500); await page.keyboard.press('Enter'); await page.waitForTimeout(1000); }
        }
      }

      await page.screenshot({ path: path.join(process.cwd(), 'douyin-upload-filled.png') });

      const publishBtn = await page.$('button:has-text("发布"), button:has-text("发表")');
      if (publishBtn) {
        await publishBtn.click();
        await page.waitForTimeout(5000);
        await page.screenshot({ path: path.join(process.cwd(), 'douyin-upload-result.png') });

        let postUrl: string | undefined;
        let postId: string | undefined;
        try {
          const currentUrl = page.url();
          const videoIdMatch = currentUrl.match(/video_id=(\d+)/);
          if (videoIdMatch) {
            postId = videoIdMatch[1];
            postUrl = `https://www.douyin.com/video/${postId}`;
          } else if (currentUrl.includes('/video/')) {
            const parts = currentUrl.split('/video/');
            postId = parts[parts.length - 1].split('/')[0].split('?')[0];
            postUrl = currentUrl.startsWith('http') ? currentUrl : `https://www.douyin.com/video/${postId}`;
          }
          if (!postUrl) {
            const link = await page.$('a[href*="/video/"]');
            if (link) {
              const href = await link.getAttribute('href');
              if (href) {
                postUrl = href.startsWith('http') ? href : `https://www.douyin.com${href}`;
                const m = postUrl.match(/\/video\/(\d+)/);
                if (m) postId = m[1];
              }
            }
          }
        } catch (e) { console.warn('[Douyin] 提取 postUrl 失败:', e); }

        return { success: true, message: '抖音发布流程已执行，请检查截图', postUrl, postId };
      }
      return { success: false, error: '未找到发布按钮' };
    } catch (e: any) {
      if (pg && !pg.isClosed()) { try { await pg.screenshot({ path: path.join(process.cwd(), 'douyin-upload-error.png') }); } catch {} }
      throw e;
    }
  }, { maxRetries: 3, baseDelayMs: 2000, label: 'publishDouyinVideo' });
}

export async function closeDouyinBrowser(): Promise<void> {
  if (_context) { await _context.close(); _context = null; _loginPage = null; }
}