/**
 * 小红书服务 — Playwright 独立浏览器登录 + 发布
 * 与客户体验一致的架构：Playwright persistent context
 *
 * 修复 2026-05-01: 登录检测不再每次 goto()，保持页面引用不中断用户登录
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
        const delay = baseDelayMs * Math.pow(2, attempt - 1); // 2s, 4s, 8s
        console.warn(`[Retry] ${label} 失败，第 ${attempt}/${maxRetries} 次，${delay}ms 后重试: ${e.message}`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError || new Error(`${label} 全部重试失败`);
}

const USER_DATA_DIR = path.join(process.cwd(), '.browser-data', 'xiaohongshu');

let _context: BrowserContext | null = null;
let _loginPage: Page | null = null; // 保持登录页面引用，不重复创建

async function ensureBrowser(): Promise<{ context: BrowserContext; page: Page }> {
  if (_context && !_context.isClosed()) {
    // 优先复用已存在的登录页面
    if (_loginPage && !_loginPage.isClosed()) {
      return { context: _context, page: _loginPage };
    }
    // 否则创建一个新页面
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

/** 保存 cookies 到数据库 */
async function saveLoginState(context: BrowserContext, username: string, userId: number): Promise<void> {
  const cookies = await context.cookies();
  await prisma.platformAuth.upsert({
    where: { userId_platform: { userId, platform: 'xiaohongshu' } },
    update: {
      status: 'active', lastLoginAt: new Date(),
      authData: JSON.stringify(cookies), accountInfo: JSON.stringify({ username }),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    },
    create: {
      userId, platform: 'xiaohongshu', authType: 'cookie',
      authData: JSON.stringify(cookies), accountInfo: JSON.stringify({ username }),
      status: 'active', lastLoginAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    }
  });
}

/** 检测页面是否已登录 */
async function checkLoggedIn(page: Page): Promise<boolean> {
  try {
    const url = page.url();
    // 如果 URL 显示是登录页，说明没登录
    if (url.includes('login') || url.includes('signin')) return false;

    const content = await page.content();
    return content.includes('发布笔记') || content.includes('创作者') || content.includes('个人主页') || content.includes('我的主页');
  } catch {
    return false;
  }
}

/** 提取用户名 */
async function getUsername(page: Page): Promise<string> {
  try {
    const selectors = ['[class*="userName"]', '[class*="nickname"]', '[class*="creator-name"]', '.user-name', 'a[href*="/user/profile"]'];
    for (const sel of selectors) {
      const el = await page.$(sel);
      if (el) { const t = await el.textContent(); if (t?.trim()) return t.trim(); }
    }
  } catch {}
  return '小红书用户';
}

/**
 * 打开小红书登录页 — 用户在打开的浏览器窗口内扫码/登录
 * 返回截图供前端显示，同时保持浏览器窗口打开
 */
export async function openXiaohongshuLogin(userId: number): Promise<{ qrcode: string }> {
  const { context, page } = await ensureBrowser();
  _loginPage = page;

  // 首次打开，导航到目标网站
  await page.goto('https://creator.xiaohongshu.com', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(5000);

  // 先检查是否已登录（持久化浏览器可能有旧 cookies）
  if (await checkLoggedIn(page)) {
    const username = await getUsername(page);
    await saveLoginState(context, username, userId);
    return { qrcode: 'already-logged-in' };
  }

  // 截图返回给前端显示
  const screenshot = await page.screenshot();
  const base64 = screenshot.toString('base64');
  return { qrcode: `data:image/png;base64,${base64}` };
}

/**
 * 检查登录状态
 * 修复：不再重新 goto()，只检查当前页面状态
 * 这样不会打断用户在 Playwright 窗口中的登录操作
 */
export async function checkXiaohongshuLoginStatus(userId: number): Promise<{ loggedIn: boolean; accountInfo?: any }> {
  try {
    const { context, page } = await ensureBrowser();

    // 关键修复：不重新 goto()！直接检查当前页面
    // 如果用户已经在 Playwright 窗口中登录，页面应该已经跳转
    if (await checkLoggedIn(page)) {
      const username = await getUsername(page);
      await saveLoginState(context, username, userId);
      return { loggedIn: true, accountInfo: { username } };
    }

    return { loggedIn: false };
  } catch (e: any) {
    return { loggedIn: false };
  }
}

/** 发布笔记 — 携带已保存的 Cookies （带重试）*/
export async function publishXiaohongshuNote(options: { title: string; content: string; images?: string[]; tags?: string[] }): Promise<{ success: boolean; error?: string; message?: string; postUrl?: string; postId?: string }> {
  return withRetry(async () => {
    let pg: Page | null = null;
    try {
      if (options.title.length > 20) return { success: false, error: '标题超过20字限制' };

      const { context, page } = await ensureBrowser();
      pg = page;

      if (!await checkLoggedIn(page)) {
        return { success: false, error: '小红书未登录，请先登录' };
      }

      await page.goto('https://creator.xiaohongshu.com/publish', { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(3000);

      if (page.url().includes('/login')) {
        return { success: false, error: '小红书登录已过期，请重新登录' };
      }

      await page.screenshot({ path: path.join(process.cwd(), 'xhs-write-debug.png') });

      const publishNoteBtn = await page.$('text=发布笔记');
      if (!publishNoteBtn) {
        return { success: false, error: '未找到"发布笔记"按钮' };
      }
      await publishNoteBtn.click();
      await page.waitForTimeout(5000);

      if (page.url().includes('/login')) {
        return { success: false, error: '小红书登录已过期，请重新登录' };
      }

      await page.screenshot({ path: path.join(process.cwd(), 'xhs-write-editor.png') });

      if (options.images?.length) {
        const fileInput = await page.$('input[type="file"]');
        if (fileInput) {
          const imagePaths = options.images.map(img => path.isAbsolute(img) ? img : path.resolve(img));
          await fileInput.setInputFiles(imagePaths);
          await page.waitForTimeout(10000);
        }
      }

      const titleInput = await page.$('input[placeholder*="标题"], input[placeholder*="填写标题"]');
      if (titleInput) { await titleInput.click(); await titleInput.fill(options.title); await page.waitForTimeout(1000); }

      const descInput = await page.$('textarea[placeholder*="正文"], textarea[placeholder*="填写正文"], [contenteditable="true"]');
      if (descInput) { await descInput.click(); await descInput.fill(options.content); await page.waitForTimeout(2000); }

      if (options.tags?.length) {
        for (const tag of options.tags.slice(0, 10)) {
          const tagInput = await page.$('input[placeholder*="话题"], input[placeholder*="添加"]');
          if (tagInput) {
            await tagInput.click(); await tagInput.fill(`#${tag}`); await page.waitForTimeout(1500);
            await page.keyboard.press('Enter'); await page.waitForTimeout(1000);
          }
        }
      }

      await page.screenshot({ path: path.join(process.cwd(), 'xhs-write-filled.png') });

      const publishBtn = await page.$('button:has-text("发布"), button:has-text("发表"), text=发布');
      if (publishBtn) {
        await publishBtn.click();
        await page.waitForTimeout(5000);
        await page.screenshot({ path: path.join(process.cwd(), 'xhs-write-result.png') });

        let postUrl: string | undefined;
        let postId: string | undefined;
        try {
          const currentUrl = page.url();
          if (currentUrl.includes('/publish/') || currentUrl.includes('/success')) {
            const linkEl = await page.$('a[href*="/detail/"]');
            if (linkEl) {
              const href = await linkEl.getAttribute('href');
              if (href) {
                postUrl = href.startsWith('http') ? href : `https://www.xiaohongshu.com${href}`;
                const match = postUrl.match(/detail\/(\w+)/);
                if (match) postId = match[1];
              }
            }
          }
        } catch (e) {
          console.warn('[XHS] 提取 postUrl 失败:', e);
        }

        return {
          success: true,
          message: '小红书发布流程已执行，请检查截图确认结果',
          postUrl,
          postId
        };
      }

      return { success: false, error: '未找到发布按钮' };
    } catch (e: any) {
      if (pg && !pg.isClosed()) { try { await pg.screenshot({ path: path.join(process.cwd(), 'xhs-write-error.png') }); } catch {} }
      throw e; // 让 withRetry 处理
    }
  }, { maxRetries: 3, baseDelayMs: 2000, label: 'publishXiaohongshuNote' });
}

export async function closeXiaohongshuBrowser(): Promise<void> {
  if (_context) { await _context.close(); _context = null; _loginPage = null; }
}
