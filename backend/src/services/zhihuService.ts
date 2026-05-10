/**
 * 知乎服务 — Playwright 登录 + 发布
 * 修复：checkLoginStatus 不再 goto()，复用登录页面，不中断用户登录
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

const USER_DATA_DIR = path.join(process.cwd(), '.browser-data', 'zhihu');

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

async function saveLoginState(context: BrowserContext, username: string, userId: number): Promise<void> {
  try {
    const cookies = await context.cookies();
    await prisma.platformAuth.upsert({
      where: { userId_platform: { userId, platform: 'zhihu' } },
      update: { status: 'active', lastLoginAt: new Date(), authData: JSON.stringify(cookies), accountInfo: JSON.stringify({ username }), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      create: { userId, platform: 'zhihu', authType: 'cookie', authData: JSON.stringify(cookies), accountInfo: JSON.stringify({ username }), status: 'active', lastLoginAt: new Date(), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
    });
  } catch (e) { console.error('[Zhihu] 保存登录态失败:', e); }
}

async function isLoggedIn(page: Page): Promise<boolean> {
  try {
    const url = page.url();
    if (url.includes('signin') || url.includes('login')) return false;
    const content = await page.content();
    return content.includes('写文章') || content.includes('创作者中心') || content.includes('我的主页') || content.includes('个人主页');
  } catch { return false; }
}

async function getUsername(page: Page): Promise<string> {
  try {
    for (const sel of ['[class*="UserLink-name"]', '.AppHeader-user', '[class*="username"]', '[class*="AuthorInfo"]']) {
      const el = await page.$(sel);
      if (el) { const t = await el.textContent(); if (t?.trim()) return t.trim(); }
    }
  } catch {}
  return '知乎用户';
}

export async function openZhihuLogin(userId: number): Promise<{ qrcode: string }> {
  const { context, page } = await ensureBrowser();
  _loginPage = page;

  await page.goto('https://www.zhihu.com/signin', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(3000);

  if (await isLoggedIn(page)) {
    const username = await getUsername(page);
    await saveLoginState(context, username, userId);
    return { qrcode: 'already-logged-in' };
  }

  return { qrcode: 'browser-opened' };
}

/** 检查登录状态 — 不再 goto()，直接检查当前页面 */
export async function checkZhihuLoginStatus(userId: number): Promise<{ loggedIn: boolean; accountInfo?: any }> {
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

/** 发布文章（带重试）*/
export async function publishZhihuArticle(options: { title: string; content: string; topics?: string[] }): Promise<{ success: boolean; error?: string; message?: string; postUrl?: string; postId?: string }> {
  return withRetry(async () => {
    let pg: Page | null = null;
    try {
      if (options.title.length > 100) return { success: false, error: '标题超长' };
      if (options.content.length > 100000) return { success: false, error: '正文超长' };

      const { page } = await ensureBrowser();
      pg = page;

      if (!await isLoggedIn(page)) return { success: false, error: '知乎未登录' };

      await page.goto('https://zhuanlan.zhihu.com/write', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(5000);
      await page.screenshot({ path: path.join(process.cwd(), 'zhihu-write-debug.png') });

      const titleInput = await page.$('input[placeholder="请输入标题（最多 100 个字符）"], textarea[placeholder*="标题"], .WriteIndex-title input');
      if (titleInput) { await titleInput.click(); await titleInput.fill(options.title); }
      else { const alt = await page.$('.WriteIndex-title input, input[placeholder*="标题"]'); if (alt) { await alt.click(); await alt.fill(options.title); } }
      await page.waitForTimeout(1000);

      const editor = await page.locator('div[contenteditable="true"]').first();
      if (await editor.count() > 0) { await editor.click(); await editor.fill(options.content); await page.waitForTimeout(2000); }
      else { return { success: false, error: '未找到编辑器' }; }

      await page.screenshot({ path: path.join(process.cwd(), 'zhihu-write-filled.png') });

      const publishBtn = await page.$('button:has-text("发布"), button.PublishButton');
      if (publishBtn) {
        await publishBtn.click(); await page.waitForTimeout(3000);
        const confirmBtn = await page.$('button:has-text("发布"), .Modal-button--primary');
        if (confirmBtn) { await confirmBtn.click(); await page.waitForTimeout(5000); }
        await page.screenshot({ path: path.join(process.cwd(), 'zhihu-write-result.png') });

        let postUrl: string | undefined;
        let postId: string | undefined;
        try {
          const currentUrl = page.url();
          if (currentUrl.includes('/p/')) {
            const parts = currentUrl.split('/p/');
            postId = parts[parts.length - 1].split('/')[0].split('?')[0];
            postUrl = currentUrl.startsWith('http') ? currentUrl : `https://zhuanlan.zhihu.com/p/${postId}`;
          }
          if (!postUrl) {
            const link = await page.$('a[href*="/p/"]');
            if (link) {
              const href = await link.getAttribute('href');
              if (href) {
                postUrl = href.startsWith('http') ? href : `https://zhuanlan.zhihu.com${href}`;
                const m = postUrl.match(/\/p\/(\d+)/);
                if (m) postId = m[1];
              }
            }
          }
        } catch (e) { console.warn('[Zhihu] 提取 postUrl 失败:', e); }

        return { success: true, message: '知乎发布流程已执行，请检查截图', postUrl, postId };
      }
      return { success: false, error: '未找到发布按钮' };
    } catch (e: any) {
      if (pg && !pg.isClosed()) { try { await pg.screenshot({ path: path.join(process.cwd(), 'zhihu-write-error.png') }); } catch {} }
      throw e;
    }
  }, { maxRetries: 3, baseDelayMs: 2000, label: 'publishZhihuArticle' });
}

/** 发布想法（带重试）*/
export async function publishZhihuPin(options: { content: string }): Promise<{ success: boolean; error?: string; message?: string; postUrl?: string; postId?: string }> {
  return withRetry(async () => {
    let pg: Page | null = null;
    try {
      const { page } = await ensureBrowser();
      pg = page;
      if (!await isLoggedIn(page)) return { success: false, error: '知乎未登录' };

      await page.goto('https://www.zhihu.com/pin/publish', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(5000);

      const editor = await page.$('textarea[placeholder*="想法"], [contenteditable="true"]');
      if (editor) { await editor.click(); await editor.fill(options.content); await page.waitForTimeout(2000); }

      await page.screenshot({ path: path.join(process.cwd(), 'zhihu-pin-filled.png') });

      const publishBtn = await page.$('button:has-text("发布")');
      if (publishBtn) { await publishBtn.click(); await page.waitForTimeout(5000); return { success: true, message: '知乎想法发布流程已执行' }; }
      return { success: false, error: '未找到发布按钮' };
    } catch (e: any) {
      if (pg && !pg.isClosed()) { try { await pg.screenshot({ path: path.join(process.cwd(), 'zhihu-pin-error.png') }); } catch {} }
      throw e;
    }
  }, { maxRetries: 3, baseDelayMs: 2000, label: 'publishZhihuPin' });
}

export async function closeZhihuBrowser(): Promise<void> {
  if (_context) { await _context.close(); _context = null; _loginPage = null; }
}