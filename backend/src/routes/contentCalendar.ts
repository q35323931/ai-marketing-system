import { Router, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../index';

export const calendarRouter = Router();

// GET /api/calendar - 获取内容日历
calendarRouter.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, platform, status, page, pageSize } = req.query as any;
    const where: any = { userId: req.user!.id };

    if (startDate) where.scheduledTime = { gte: new Date(startDate) };
    if (endDate) where.scheduledTime = { ...(where.scheduledTime || {}), lte: new Date(endDate) };
    if (platform) where.platform = platform;
    if (status) where.status = status;

    const items = await prisma.contentCalendar.findMany({
      where,
      orderBy: { scheduledTime: 'asc' },
      skip: ((parseInt(page) || 1) - 1) * (parseInt(pageSize) || 20),
      take: parseInt(pageSize) || 20,
    });

    const total = await prisma.contentCalendar.count({ where });
    res.json({ success: true, data: items, total });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// GET /api/calendar/stats - 日历统计
calendarRouter.get('/stats', async (req: AuthRequest, res: Response) => {
  try {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const [total, draft, scheduled, published, thisWeek] = await Promise.all([
      prisma.contentCalendar.count({ where: { userId: req.user!.id } }),
      prisma.contentCalendar.count({ where: { userId: req.user!.id, status: 'draft' } }),
      prisma.contentCalendar.count({ where: { userId: req.user!.id, status: 'scheduled' } }),
      prisma.contentCalendar.count({ where: { userId: req.user!.id, status: 'published' } }),
      prisma.contentCalendar.count({
        where: {
          userId: req.user!.id,
          scheduledTime: { gte: weekStart, lte: weekEnd },
        },
      }),
    ]);

    // 按平台统计
    const byPlatform = await prisma.contentCalendar.groupBy({
      by: ['platform'],
      where: { userId: req.user!.id },
      _count: true,
    });

    res.json({
      success: true,
      data: {
        total,
        draft,
        scheduled,
        published,
        thisWeek,
        byPlatform: byPlatform.map(p => ({ platform: p.platform, count: p._count })),
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/calendar - 创建日历项
calendarRouter.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as any;
    const { title, content, platform, scheduledTime, tags, imageUrl, videoUrl, voiceId, sourceContent, notes } = body;

    if (!title || !platform || !scheduledTime) {
      return res.status(400).json({ success: false, message: 'title、platform 和 scheduledTime 为必填' });
    }

    const item = await prisma.contentCalendar.create({
      data: {
        userId: req.user!.id,
        title,
        content: content || null,
        platform,
        scheduledTime: new Date(scheduledTime),
        tags: tags ? JSON.stringify(tags) : null,
        imageUrl: imageUrl || null,
        videoUrl: videoUrl || null,
        voiceId: voiceId || null,
        sourceContent: sourceContent || null,
        notes: notes || null,
        status: 'draft',
      },
    });
    res.json({ success: true, data: item });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// PUT /api/calendar/:id - 更新日历项
calendarRouter.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt((req.params as any).id, 10);
    const existing = await prisma.contentCalendar.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '日历项不存在' });

    const body = req.body as any;
    const { title, content, platform, scheduledTime, tags, imageUrl, videoUrl, voiceId, notes, status } = body;

    const item = await prisma.contentCalendar.update({
      where: { id },
      data: {
        title: title ?? existing.title,
        content: content ?? existing.content,
        platform: platform ?? existing.platform,
        scheduledTime: scheduledTime ? new Date(scheduledTime) : existing.scheduledTime,
        tags: tags ? JSON.stringify(tags) : existing.tags,
        imageUrl: imageUrl ?? existing.imageUrl,
        videoUrl: videoUrl ?? existing.videoUrl,
        voiceId: voiceId ?? existing.voiceId,
        notes: notes ?? existing.notes,
        status: status ?? existing.status,
      },
    });
    res.json({ success: true, data: item });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// DELETE /api/calendar/:id - 删除日历项
calendarRouter.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt((req.params as any).id, 10);
    const existing = await prisma.contentCalendar.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '日历项不存在' });

    await prisma.contentCalendar.delete({ where: { id } });
    res.json({ success: true, message: '删除成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/calendar/from-remix - 从 Content Remix 生成日历项
calendarRouter.post('/from-remix', async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as any;
    const { sourceContent, platforms, scheduledTime, productName, title } = body;

    if (!sourceContent || !platforms) {
      return res.status(400).json({ success: false, message: 'sourceContent 和 platforms 为必填' });
    }

    const items = [];
    const baseTime = scheduledTime ? new Date(scheduledTime) : new Date();

    for (let i = 0; i < platforms.length; i++) {
      // 每个平台间隔 30 分钟
      const scheduled = new Date(baseTime.getTime() + i * 30 * 60 * 1000);
      const item = await prisma.contentCalendar.create({
        data: {
          userId: req.user!.id,
          title: title || `${productName || '内容'} - ${platforms[i]}`,
          content: sourceContent.substring(0, 500),
          platform: platforms[i],
          scheduledTime: scheduled,
          sourceContent: sourceContent,
          status: 'draft',
        },
      });
      items.push(item);
    }

    res.json({ success: true, data: items, count: items.length });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/calendar/schedule - 批量设置发布时间
calendarRouter.post('/schedule', async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as any;
    const { ids, scheduledTime } = body;

    if (!ids || !scheduledTime) {
      return res.status(400).json({ success: false, message: 'ids 和 scheduledTime 为必填' });
    }

    const count = await prisma.contentCalendar.updateMany({
      where: { id: { in: ids.map(Number) }, userId: req.user!.id },
      data: { scheduledTime: new Date(scheduledTime), status: 'scheduled' },
    });

    res.json({ success: true, data: { updated: count.count } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});
