import { Router } from 'express';
import { prisma } from '../index';

export const settingsRouter = Router();

// GET /api/settings - 获取所有配置
settingsRouter.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    const where: any = {};
    if (category) where.category = category;

    const configs = await prisma.systemConfig.findMany({ where, orderBy: { key: 'asc' } });

    const result: Record<string, { value: string; category: string }> = {};
    configs.forEach(c => {
      result[c.key] = { value: c.value, category: c.category };
    });

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/settings - 批量更新配置
settingsRouter.put('/', async (req, res) => {
  try {
    const updates: Record<string, string> = req.body;
    const results: any[] = [];

    for (const [key, value] of Object.entries(updates)) {
      let category = 'system';
      if (key.includes('api_key') || key.includes('model') || key.includes('ai_')) {
        category = 'ai';
      } else if (key.includes('platform') || key.includes('login')) {
        category = 'platform';
      }

      const config = await prisma.systemConfig.upsert({
        where: { key },
        create: { key, value: String(value), category },
        update: { value: String(value) }
      });
      results.push(config);
    }

    res.json({ success: true, data: results });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/settings/:key
settingsRouter.delete('/:key', async (req, res) => {
  try {
    await prisma.systemConfig.delete({ where: { key: req.params.key } });
    res.json({ success: true, message: 'Config deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
