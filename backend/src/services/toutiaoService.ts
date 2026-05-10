/**
 * 今日头条服务 — Playwright 登录 + 发布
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

const USER_DATA_DIR = path.join(process.cwd(), '.browser-data', 'toutiao');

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
    return content.includes('发布') || content.includes('创作') || content.includes('个人主页') || content.includes('创作者');
  } catch { return false; }
}

async function getUsername(page: Page): Promise<string> {
  try {
    for (const sel of ['[class*="nickname"]', '[class*="username"]', '.user-name', '[class*="account"]']) {
      const el = await page.$(sel);
      if (el) { const t = await el.textContent(); if (t?.trim()) return t.trim(); }
    }
  } catch {}
  return '头条用户';
}

async function saveLoginState(context: BrowserContext, username: string, userId: number): Promise<void> {
  try {
    const cookies = await context.cookies();
    await prisma.platformAuth.upsert({
      where: { userId_platform: { userId, platform: 'toutiao' } },
      update: { status: 'active', lastLoginAt: new Date(), authData: JSON.stringify(cookies), accountInfo: JSON.stringify({ username }), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      create: { userId, platform: 'toutiao', authType: 'cookie', authData: JSON.stringify(cookies), accountInfo: JSON.stringify({ username }), status: 'active', lastLoginAt: new Date(), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
    });
  } catch (e) { console.error('[Toutiao] 保存登录态失败:', e); }
}

export async function openToutiaoLogin(userId: number): Promise<{ qrcode: string }> {
  const { context, page } = await ensureBrowser();
  _loginPage = page;

  await page.goto('https://mp.toutiao.com', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(5000);

  if (await isLoggedIn(page)) {
    const username = await getUsername(page);
    await saveLoginState(context, username, userId);
    return { qrcode: 'already-logged-in' };
  }

  return { qrcode: 'browser-opened' };
}

/** 检查登录状态 — 不重新 goto() */
export async function checkToutiaoLoginStatus(userId: number): Promise<{ loggedIn: boolean; accountInfo?: any }> {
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
export async function publishToutiaoArticle(options: { title: string; content: string; coverImage?: string }): Promise<{ success: boolean; error?: string; message?: string; postUrl?: string; postId?: string }> {
  return withRetry(async () => {
    let pg: Page | null = null;
    try {
      if (options.title.length > 30) return { success: false, error: '标题超过30字' };

      const { page } = await ensureBrowser();
      pg = page;

      if (!await isLoggedIn(page)) return { success: false, error: '头条未登录' };

      await page.goto('https://mp.toutiao.com/profile_v4/graphic/publish', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(5000);
      await page.screenshot({ path: path.join(process.cwd(), 'toutiao-write-debug.png') });

      const titleInput = await page.$('input[placeholder*="标题"], input[placeholder*="填写标题"]');
      if (titleInput) {
        await titleInput.click();
        await titleInput.fill(options.title);
        await page.waitForTimeout(1000);
      } else {
        return { success: false, error: '未找到标题输入框' };
      }

      if (options.coverImage) {
        const filePath = path.isAbsolute(options.coverImage) ? options.coverImage : path.resolve(options.coverImage);
        const fileInput = await page.$('input[type="file"]');
        if (fileInput) {
          await fileInput.setInputFiles(filePath);
          await page.waitForTimeout(5000);
        }
      }

      const contentInput = await page.$('div[contenteditable="true"], textarea[placeholder*="正文"]');
      if (contentInput) {
        await contentInput.click();
        await contentInput.fill(options.content);
        await page.waitForTimeout(2000);
      } else {
        return { success: false, error: '未找到编辑器' };
      }

      await page.screenshot({ path: path.join(process.cwd(), 'toutiao-write-filled.png') });

      const publishBtn = await page.$('button:has-text("发布"), button:has-text("发表")');
      if (publishBtn) {
        await publishBtn.click();
        await page.waitForTimeout(5000);
        await page.screenshot({ path: path.join(process.cwd(), 'toutiao-write-result.png') });

        let postUrl: string | undefined;
        let postId: string | undefined;
        try {
          const currentUrl = page.url();
          if (currentUrl.includes('/profile_v4/graphic/article/')) {
            postUrl = currentUrl;
            const urlParts = currentUrl.split('/');
            postId = urlParts[urlParts.length - 1];
          }
          if (!postUrl) {
            const linkEl = await page.$('a[href*="toutiao.com/a"]');
            if (linkEl) {
              const href = await linkEl.getAttribute('href');
              if (href) {
                postUrl = href.startsWith('http') ? href : `https://www.toutiao.com${href}`;
                const match = postUrl.match(/a\/(\d+)/);
                if (match) postId = match[1];
              }
            }
          }
          if (!postUrl) {
            const content = await page.content();
            const urlMatch = content.match(/https:\/\/www\.toutiao\.com\/a\/(\d+)/);
            if (urlMatch) {
              postUrl = urlMatch[0];
              postId = urlMatch[1];
            }
          }
        } catch (e) {
          console.warn('[Toutiao] 提取 postUrl 失败:', e);
        }

        return {
          success: true,
          message: '头条发布流程已执行，请检查截图确认结果',
          postUrl,
          postId
        };
      }

      return { success: false, error: '未找到发布按钮' };
    } catch (e: any) {
      if (pg && !pg.isClosed()) { try { await pg.screenshot({ path: path.join(process.cwd(), 'toutiao-write-error.png') }); } catch {} }
      throw e;
    }
  }, { maxRetries: 3, baseDelayMs: 2000, label: 'publishToutiaoArticle' });
}

export async function closeToutiaoBrowser(): Promise<void> {
  if (_context) { await _context.close(); _context = null; _loginPage = null; }
}