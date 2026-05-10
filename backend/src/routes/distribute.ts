import { Router } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';
import { publishXiaohongshuNote, checkXiaohongshuLoginStatus as checkXhsLogin } from '../services/xiaohongshuService';
import { publishZhihuArticle, checkZhihuLoginStatus } from '../services/zhihuService';
import { publishToutiaoArticle, checkToutiaoLoginStatus } from '../services/toutiaoService';
import { publishDouyinVideo, checkDouyinLoginStatus } from '../services/douyinService';
import { publishKuaishouVideo, checkKuaishouLoginStatus } from '../services/kuaishouService';

export const distributeRouter = Router();

distributeRouter.post('/', async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id || 1;
    const { contentId, platforms, scheduleAt, publishNow } = req.body;
    if (!platforms?.length) return res.status(400).json({ error: 'platforms are required' });

    const cid = contentId ? parseInt(contentId) : null;
    let content: any = null;
    if (cid) {
      // ⚠️ 安全修复：校验内容属于当前用户
      content = await prisma.content.findFirst({ where: { id: cid, userId } });
      if (!content) return res.status(404).json({ error: 'Content not found or access denied' });
    }

    const distributions = await Promise.all(
      platforms.map((platform: string) => {
        const data = {
          contentId: cid || 1,
          platform,
          status: scheduleAt ? 'scheduled' : 'pending',
          publishedAt: scheduleAt ? new Date(scheduleAt) : null
        };
        return prisma.distribution.create({ data });
      })
    );

    const results: Record<string, any> = {};
    if (publishNow && content) {
      for (const dist of distributions) {
        results[dist.platform] = await executePublish(content, dist.id, dist.platform);
      }
    }

    res.json({ success: true, data: distributions, results });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

distributeRouter.get('/', async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id || 1;
    const { contentId } = req.query;
    let where: any = { content: { userId } }; // ⚠️ 安全修复：仅返回当前用户的内容
    if (contentId) where.contentId = parseInt(contentId as string);
    const distributions = await prisma.distribution.findMany({ where, orderBy: { createdAt: 'desc' }, take: 50 });
    res.json({ success: true, data: distributions });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

distributeRouter.get('/content/:contentId', async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id || 1;
    // ⚠️ 安全修复：先校验内容属于当前用户
    const content = await prisma.content.findFirst({ where: { id: parseInt(String(req.params.contentId)), userId } });
    if (!content) return res.status(404).json({ error: 'Content not found or access denied' });
    const distributions = await prisma.distribution.findMany({ where: { contentId: content.id }, include: { metrics: true } });
    res.json({ success: true, data: distributions });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

distributeRouter.put('/:id/status', async (req, res) => {
  try {
    const { status, postUrl, postId, error } = req.body;
    const distribution = await prisma.distribution.update({
      where: { id: parseInt(req.params.id) },
      data: { status: status || 'pending', postUrl: postUrl || null, postId: postId || null, error: error || null, publishedAt: status === 'published' ? new Date() : undefined, retryCount: status === 'failed' ? { increment: 1 } : undefined }
    });
    res.json({ success: true, data: distribution });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

distributeRouter.get('/login-status', async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id || 1;
    const platformsParam = req.query.platforms;
    const platforms = typeof platformsParam === 'string' ? platformsParam.split(',') : [];
    const statusMap: Record<string, { loggedIn: boolean; needsLogin: boolean }> = {};
    for (const platform of platforms) {
      switch (platform) {
        case 'xiaohongshu': { const s = await checkXhsLogin(userId); statusMap[platform] = { loggedIn: s.loggedIn, needsLogin: !s.loggedIn }; break; }
        case 'zhihu': { const s = await checkZhihuLoginStatus(userId); statusMap[platform] = { loggedIn: s.loggedIn, needsLogin: !s.loggedIn }; break; }
        case 'toutiao': { const s = await checkToutiaoLoginStatus(userId); statusMap[platform] = { loggedIn: s.loggedIn, needsLogin: !s.loggedIn }; break; }
        case 'douyin': { const s = await checkDouyinLoginStatus(userId); statusMap[platform] = { loggedIn: s.loggedIn, needsLogin: !s.loggedIn }; break; }
        case 'kuaishou': { const s = await checkKuaishouLoginStatus(userId); statusMap[platform] = { loggedIn: s.loggedIn, needsLogin: !s.loggedIn }; break; }
        default: { const auth = await prisma.platformAuth.findFirst({ where: { userId, platform, status: 'active' } }); statusMap[platform] = { loggedIn: !!auth, needsLogin: !auth }; }
      }
    }
    res.json({ success: true, data: statusMap });
  } catch (error: any) { res.status(500).json({ success: false, error: error.message }); }
});

async function executePublish(content: any, distributionId: number, platform: string): Promise<{ success: boolean; error?: string }> {
  const contentData = typeof content.contentData === 'string' ? JSON.parse(content.contentData) : content.contentData;
  const title = content.title ? (content.title.length > 20 ? content.title.slice(0, 20) : content.title) : 'AI Content';
  const textContent = contentData.text || contentData.description || contentData.content || content.title || '';
  const images = contentData.images || contentData.urls || (contentData.url && content.type === 'image' ? [contentData.url] : []);
  let result: { success: boolean; error?: string } = { success: false, error: 'Unsupported platform' };

  try {
    switch (platform) {
      case 'xiaohongshu': {
        if (images.length > 0) result = await publishXiaohongshuNote({ title, content: textContent, images });
        else result = await publishXiaohongshuNote({ title, content: textContent });
        break;
      }
      case 'zhihu': { result = await publishZhihuArticle({ title, content: textContent || content.title || '' }); break; }
      case 'toutiao': { result = await publishToutiaoArticle({ title, content: textContent, coverImage: images[0] }); break; }
      case 'douyin': {
        if (content.type === 'video' && contentData.url) result = await publishDouyinVideo({ title, content: textContent, video: contentData.url });
        else result = { success: false, error: 'Video required' };
        break;
      }
      case 'kuaishou': {
        if (content.type === 'video' && contentData.url) result = await publishKuaishouVideo({ title, content: textContent, video: contentData.url });
        else result = { success: false, error: 'Video required' };
        break;
      }
      default: { result = { success: false, error: 'Not implemented' }; }
    }
    await prisma.distribution.update({ where: { id: distributionId }, data: { status: result.success ? 'published' : 'failed', error: result.error || null, publishedAt: result.success ? new Date() : null } });
  } catch (e: any) {
    result = { success: false, error: e.message };
    await prisma.distribution.update({ where: { id: distributionId }, data: { status: 'failed', error: e.message } });
  }
  return result;
}
