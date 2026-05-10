import { Router } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';
import { logger } from '../utils/logger';
import { publishXiaohongshuNote } from '../services/xiaohongshuService';
import { publishZhihuArticle, publishZhihuPin } from '../services/zhihuService';
import { publishDouyinVideo } from '../services/douyinService';
import { publishToutiaoArticle } from '../services/toutiaoService';
import { publishKuaishouVideo } from '../services/kuaishouService';

export const publishRouter = Router();

// ==================== 平台账号管理 ====================

publishRouter.get('/accounts', async (req: AuthRequest, res) => {
  try {
    const accounts = await prisma.platformAccount.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: accounts });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

publishRouter.post('/accounts', async (req: AuthRequest, res) => {
  try {
    const { platform, username, password } = req.body;

    if (!platform || !username) {
      return res.status(400).json({ success: false, message: '平台和用户名为必填' });
    }

    // 检查是否已存在
    const existing = await prisma.platformAccount.findFirst({
      where: { userId: req.user!.id, platform },
    });
    if (existing) {
      return res.status(400).json({ success: false, message: '该平台账号已存在' });
    }

    const account = await prisma.platformAccount.create({
      data: {
        userId: req.user!.id,
        platform,
        username,
        passwordHash: password || '',
      },
    });

    res.json({ success: true, data: account });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

publishRouter.put('/accounts/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const existing = await prisma.platformAccount.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '账号不存在' });

    const { username, password, status } = req.body;
    const updated = await prisma.platformAccount.update({
      where: { id },
      data: {
        username: username || existing.username,
        passwordHash: password || existing.passwordHash,
        status: status || existing.status,
      },
    });

    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

publishRouter.delete('/accounts/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const existing = await prisma.platformAccount.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '账号不存在' });

    await prisma.platformAccount.delete({ where: { id } });
    res.json({ success: true, message: '账号删除成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// ==================== 发布任务管理 ====================

publishRouter.get('/tasks', async (req: AuthRequest, res) => {
  try {
    const { status, platform, page, pageSize } = req.query;
    const where: any = { userId: req.user!.id };

    if (status) where.status = status;
    if (platform) where.platform = platform;

    const tasks = await prisma.publishTask.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: ((parseInt(page as string, 10) || 1) - 1) * (parseInt(pageSize as string, 10) || 20),
      take: parseInt(pageSize as string, 10) || 20,
    });

    const total = await prisma.publishTask.count({ where });

    res.json({ success: true, data: tasks, total });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

publishRouter.get('/tasks/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const task = await prisma.publishTask.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, data: task });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

publishRouter.post('/tasks', async (req: AuthRequest, res) => {
  try {
    const { platform, title, content, tags, scheduledTime, platformAccountId } = req.body;

    if (!platform || !title || !content) {
      return res.status(400).json({ success: false, message: '平台、标题和内容为必填' });
    }

    const task = await prisma.publishTask.create({
      data: {
        userId: req.user!.id,
        platform,
        title,
        content,
        tags: tags || null,
        scheduledTime: scheduledTime ? new Date(scheduledTime) : new Date(),
        platformAccountId: platformAccountId || null,
      },
    });

    logger.info(`用户${req.user!.id}创建了发布任务: ${task.id} - ${platform}`);

    res.json({ success: true, message: '发布任务已创建', data: task });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

publishRouter.put('/tasks/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const existing = await prisma.publishTask.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '任务不存在' });

    const { title, content, tags, scheduledTime, platformAccountId } = req.body;
    const updated = await prisma.publishTask.update({
      where: { id },
      data: {
        title: title || existing.title,
        content: content || existing.content,
        tags: tags ?? existing.tags,
        scheduledTime: scheduledTime ? new Date(scheduledTime) : existing.scheduledTime,
        platformAccountId: platformAccountId ?? existing.platformAccountId,
      },
    });

    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

publishRouter.delete('/tasks/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const existing = await prisma.publishTask.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '任务不存在' });

    await prisma.publishTask.delete({ where: { id } });
    res.json({ success: true, message: '任务删除成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// ==================== 执行发布 ====================

publishRouter.post('/execute', async (req: AuthRequest, res) => {
  try {
    const { platform, title, content, images, video, tags, distributionId, publishTaskId } = req.body;

    if (!platform || !title || !content) {
      return res.status(400).json({ success: false, message: '平台、标题和内容为必填' });
    }

    let result: { success: boolean; error?: string; message?: string; postUrl?: string; postId?: string };

    switch (platform) {
      case 'xiaohongshu':
        result = await publishXiaohongshuNote({ title, content, images, tags });
        break;
      case 'zhihu':
        result = await publishZhihuArticle({ title, content, topics: tags });
        break;
      case 'douyin':
        if (!video) return res.status(400).json({ success: false, message: '抖音发布需要视频文件' });
        result = await publishDouyinVideo({ title, content, video, topics: tags });
        break;
      case 'toutiao':
        result = await publishToutiaoArticle({ title, content, coverImage: images?.[0] });
        break;
      case 'kuaishou':
        if (!video) return res.status(400).json({ success: false, message: '快手发布需要视频文件' });
        result = await publishKuaishouVideo({ title, content, video, topics: tags });
        break;
      default:
        return res.status(400).json({ success: false, message: `暂不支持平台: ${platform}` });
    }

    logger.info(`用户${req.user!.id}执行发布: ${platform} - ${title}`);

    if (result.success) {
      // 发布成功后，自动回写 DB
      const publishedAt = new Date();
      const postUrl = result.postUrl || '';
      const postId = result.postId || '';

      // 更新 Distribution
      if (distributionId) {
        try {
          await prisma.distribution.update({
            where: { id: parseInt(distributionId) },
            data: {
              status: 'published',
              postUrl: postUrl || undefined,
              postId: postId || undefined,
              publishedAt
            }
          });
          logger.info(`Distribution ${distributionId} 已更新: postUrl=${postUrl}, postId=${postId}`);
        } catch (e) {
          logger.error(`更新 Distribution ${distributionId} 失败: ${(e as Error).message}`);
        }
      }

      // 更新 PublishTask
      if (publishTaskId) {
        try {
          await prisma.publishTask.update({
            where: { id: parseInt(publishTaskId) },
            data: {
              status: 'success',
              publishedAt,
              errorMessage: null
            }
          });
          logger.info(`PublishTask ${publishTaskId} 已更新为 success`);
        } catch (e) {
          logger.error(`更新 PublishTask ${publishTaskId} 失败: ${(e as Error).message}`);
        }
      }

      res.json({ success: true, message: result.message, data: { ...result, postUrl, postId } });
    } else {
      // 发布失败，更新状态
      if (publishTaskId) {
        try {
          await prisma.publishTask.update({
            where: { id: parseInt(publishTaskId) },
            data: { status: 'failed', errorMessage: result.error || '未知错误' }
          });
        } catch (e) {
          logger.error(`更新 PublishTask ${publishTaskId} 失败状态: ${(e as Error).message}`);
        }
      }
      if (distributionId) {
        try {
          await prisma.distribution.update({
            where: { id: parseInt(distributionId) },
            data: { status: 'failed', error: result.error || '未知错误' }
          });
        } catch (e) {
          logger.error(`更新 Distribution ${distributionId} 失败状态: ${(e as Error).message}`);
        }
      }

      res.status(500).json({ success: false, message: result.error || '发布失败', data: result });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});
