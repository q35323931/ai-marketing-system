/**
 * 快手服务 — Playwright 登录 + 发布
 * 修复：checkLoginStatus 不再 goto()，复用登录页面引用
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

const USER_DATA_DIR = path.join(process.cwd(), '.browser-data', 'kuaishou');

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

async function isLoggedIn(page: Page): Promise<boolean> {
  try {
    const url = page.url();
    if (url.includes('/login') || url.includes('signin')) return false;
    const content = await page.content();
    return content.includes('发布') || content.includes('创作者') || content.includes('个人主页');
  } catch { return false; }
}

async function getUsername(page: Page): Promise<string> {
  try {
    for (const sel of ['[class*="nickname"]', '[class*="username"]', '.user-name']) {
      const el = await page.$(sel);
      if (el) { const t = await el.textContent(); if (t?.trim()) return t.trim(); }
    }
  } catch {}
  return '快手用户';
}

async function saveLoginState(context: BrowserContext, username: string, userId: number): Promise<void> {
  try {
    const cookies = await context.cookies();
    await prisma.platformAuth.upsert({
      where: { userId_platform: { userId, platform: 'kuaishou' } },
      update: { status: 'active', lastLoginAt: new Date(), authData: JSON.stringify(cookies), accountInfo: JSON.stringify({ username }), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      create: { userId, platform: 'kuaishou', authType: 'cookie', authData: JSON.stringify(cookies), accountInfo: JSON.stringify({ username }), status: 'active', lastLoginAt: new Date(), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
    });
  } catch (e) { console.error('[Kuaishou] 保存登录态失败:', e); }
}

export async function openKuaishouLogin(userId: number): Promise<{ qrcode: string }> {
  const { context, page } = await ensureBrowser();
  _loginPage = page;
  await page.goto('https://cp.kuaishou.com', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(5000);
  if (await isLoggedIn(page)) {
    const username = await getUsername(page);
    await saveLoginState(context, username, userId);
    return { qrcode: 'already-logged-in' };
  }
  return { qrcode: 'browser-opened' };
}

/** 检查登录状态 — 不再 goto() */
export async function checkKuaishouLoginStatus(userId: number): Promise<{ loggedIn: boolean; accountInfo?: any }> {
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
export async function publishKuaishouVideo(options: { title: string; content: string; video: string; topics?: string[] }): Promise<{ success: boolean; error?: string; message?: string; postUrl?: string; postId?: string }> {
  return withRetry(async () => {
    let pg: Page | null = null;
    try {
      if (options.title.length > 30) return { success: false, error: '标题超长' };
      const { page } = await ensureBrowser();
      pg = page;
      if (!await isLoggedIn(page)) return { success: false, error: '快手未登录' };

      await page.goto('https://cp.kuaishou.com/article/publish/video', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(5000);
      await page.screenshot({ path: path.join(process.cwd(), 'kuaishou-upload-debug.png') });

      const fileInput = await page.$('input[type="file"]');
      if (!fileInput) return { success: false, error: '未找到文件上传控件' };
      const videoPath = path.isAbsolute(options.video) ? options.video : path.resolve(options.video);
      await fileInput.setInputFiles(videoPath);
      await page.waitForTimeout(15000);

      const titleInput = await page.$('input[placeholder*="标题"], .title-input');
      if (titleInput) { await titleInput.click(); await titleInput.fill(options.title); await page.waitForTimeout(1000); }

      const descInput = await page.$('textarea[placeholder*="描述"], [contenteditable="true"]');
      if (descInput) { await descInput.click(); await descInput.fill(options.content); await page.waitForTimeout(1000); }

      if (options.topics?.length) {
        for (const topic of options.topics.slice(0, 5)) {
          const topicInput = await page.$('input[placeholder*="话题"], input[placeholder*="添加"]');
          if (topicInput) { await topicInput.click(); await topicInput.fill(`#${topic}`); await page.waitForTimeout(1500); await page.keyboard.press('Enter'); await page.waitForTimeout(1000); }
        }
      }

      await page.screenshot({ path: path.join(process.cwd(), 'kuaishou-upload-filled.png') });

      const publishBtn = await page.$('button:has-text("发布"), button:has-text("发表")');
      if (publishBtn) {
        await publishBtn.click();
        await page.waitForTimeout(5000);
        await page.screenshot({ path: path.join(process.cwd(), 'kuaishou-upload-result.png') });

        let postUrl: string | undefined;
        let postId: string | undefined;
        try {
          const currentUrl = page.url();
          const workIdMatch = currentUrl.match(/workId=(\w+)/);
          if (workIdMatch) {
            postId = workIdMatch[1];
            postUrl = `https://www.kuaishou.com/short-video/${postId}`;
          }
          if (!postUrl) {
            const link = await page.$('a[href*="/short-video/"], a[href*="/fw/photo/"]');
            if (link) {
              const href = await link.getAttribute('href');
              if (href) {
                postUrl = href.startsWith('http') ? href : `https://www.kuaishou.com${href}`;
                const m = postUrl.match(/(?:short-video|fw\/photo)\/(\w+)/);
                if (m) postId = m[1];
              }
            }
          }
        } catch (e) { console.warn('[Kuaishou] 提取 postUrl 失败:', e); }

        return { success: true, message: '快手发布流程已执行，请检查截图', postUrl, postId };
      }
      return { success: false, error: '未找到发布按钮' };
    } catch (e: any) {
      if (pg && !pg.isClosed()) { try { await pg.screenshot({ path: path.join(process.cwd(), 'kuaishou-upload-error.png') }); } catch {} }
      throw e;
    }
  }, { maxRetries: 3, baseDelayMs: 2000, label: 'publishKuaishouVideo' });
}

export async function closeKuaishouBrowser(): Promise<void> {
  if (_context) { await _context.close(); _context = null; _loginPage = null; }
}