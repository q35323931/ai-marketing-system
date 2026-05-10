/**
 * 小红书创作者数据抓取服务
 */
import { Page, chromium } from 'playwright';
import { prisma } from '../index';
import * as path from 'path';

const USER_DATA_DIR = path.join(process.cwd(), '.browser-data', 'xiaohongshu');

async function ensureBrowserOpen(): Promise<Page> {
  const context = await chromium.launchPersistentContext(USER_DATA_DIR, {
    headless: false,
    args: ['--window-size=1280,800']
  });
  return await context.newPage();
}

/**
 * 获取创作者账号数据概览
 */
export async function getXiaohongshuCreatorData(): Promise<{
  fansCount: number;
  followingCount: number;
  notesCount: number;
  totalLikes: number;
  totalViews: number;
}> {
  const page = await ensureBrowserOpen();

  try {
    // 先确保打开创作者平台首页
    await page.goto('https://creator.xiaohongshu.com', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(5000);

    // 截图当前页面
    await page.screenshot({ path: 'xhs-data-overview.png' });

    // 获取页面完整内容
    const pageContent = await page.content();
    console.log('[XHS Data] Page length:', pageContent.length);

    // 尝试从页面直接获取数据
    // 小红书创作者平台通常显示：粉丝数、笔记数、获赞数等
    
    // 策略1：查找包含数字的文本节点
    const allText: string[] = await page.evaluate(`
      Array.from(document.querySelectorAll('[class*="data"], [class*="count"], [class*="num"], .number, .count'))
        .map(el => el.textContent || '')
    `);
    
    console.log('[XHS Data] Data elements:', allText);

    // 策略2：查找特定关键词旁边的数字
    const keywords = ['粉丝', '关注', '笔记', '获赞', '浏览', '点赞', '收藏'];
    const dataMap: Record<string, number> = {}; 
    
    for (const keyword of keywords) {
      // 找包含关键词的元素
      const el = await page.$(`text=${keyword}`);
      if (el) {
        // 尝试获取同一容器内的数字
        const parent = await el.evaluateHandle((e: any) => e.parentElement);
        const parentText = await parent.evaluate((p: any) => p?.textContent || '');
        const num = parentText.match(/(\d+)/);
        if (num) {
          dataMap[keyword] = parseInt(num[1]);
        }
      }
    }

    console.log('[XHS Data] Keywords found:', dataMap);

    // 从 dataMap 提取数据
    const fansCount = dataMap['粉丝'] || 0;
    const followingCount = dataMap['关注'] || 0;
    const notesCount = dataMap['笔记'] || 0;
    const totalLikes = dataMap['获赞'] || dataMap['点赞'] || 0;
    const totalViews = dataMap['浏览'] || 0;

    console.log('[XHS Data] Final:', { fansCount, notesCount, totalLikes, totalViews });

    return {
      fansCount,
      followingCount,
      notesCount,
      totalLikes,
      totalViews
    };
  } catch (error: any) {
    console.error('[XHS Data] 获取数据失败:', error.message);
    throw error;
  }
}

/**
 * 获取笔记列表（最近10篇）
 */
export async function getXiaohongshuNotesList(): Promise<any[]> {
  const page = await ensureBrowserOpen();

  try {
    // 导航到笔记管理页面
    await page.goto('https://creator.xiaohongshu.com/publish/publish', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(5000);

    // 截图
    await page.screenshot({ path: 'xhs-notes-list.png' });

    // 查找笔记列表元素
    const noteItems = await page.$$('[class*="note-item"], [class*="content-item"], tr');
    
    const notes: any[] = [];
    
    for (const item of noteItems.slice(0, 10)) {
      try {
        const titleEl = await item.$('[class*="title"], td:nth-child(1)');
        const title = titleEl ? await titleEl.textContent() : '';
        
        const likesEl = await item.$('[class*="likes"], td:nth-child(3)');
        const likes = likesEl ? await likesEl.textContent() : '0';
        
        const viewsEl = await item.$('[class*="views"], td:nth-child(4)');
        const views = viewsEl ? await viewsEl.textContent() : '0';

        if (title && title.trim().length > 0) {
          notes.push({
            title: title.trim(),
            likes: parseInt(likes?.match(/(\d+)/)?.[1] || '0'),
            views: parseInt(views?.match(/(\d+)/)?.[1] || '0'),
            publishTime: ''
          });
        }
      } catch {}
    }

    console.log('[XHS Data] Found', notes.length, 'notes');
    return notes;
  } catch (error: any) {
    console.error('[XHS Data] 获取笔记列表失败:', error.message);
    return [];
  }
}