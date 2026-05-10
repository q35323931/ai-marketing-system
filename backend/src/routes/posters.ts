import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

export const postersRouter = Router();

/**
 * POST /api/posters/generate
 * 生成宣传海报
 */
postersRouter.post('/generate', async (req: AuthRequest, res) => {
  try {
    const { productId, personId, sceneId, title, style, prompt } = req.body;

    if (!productId && !personId && !sceneId) {
      return res.status(400).json({ success: false, message: '请至少选择一个素材（产品/人物/场景）' });
    }

    const poster = await prisma.marketingPoster.create({
      data: {
        userId: req.user!.id,
        title: title || '营销海报',
        productId: productId || null,
        personId: personId || null,
        sceneId: sceneId || null,
        style: style || 'modern',
        prompt: prompt || null,
        imageUrl: '',
        status: 'processing',
      },
    });

    logger.info(`用户${req.user!.id}请求生成海报: ${poster.id}`);

    res.json({ success: true, message: '海报生成任务已创建', data: poster });
  } catch (error: any) {
    logger.error(`生成海报失败: ${error.message}`);
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

/**
 * GET /api/posters
 * 获取海报列表
 */
postersRouter.get('/', async (req: AuthRequest, res) => {
  try {
    const posters = await prisma.marketingPoster.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ success: true, data: posters });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

/**
 * DELETE /api/posters/:id
 * 删除海报
 */
postersRouter.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);

    const poster = await prisma.marketingPoster.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!poster) {
      return res.status(404).json({ success: false, message: '海报不存在' });
    }

    if (poster.imageUrl) {
      const filePath = path.join(process.cwd(), poster.imageUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await prisma.marketingPoster.delete({ where: { id } });
    res.json({ success: true, message: '海报删除成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});
