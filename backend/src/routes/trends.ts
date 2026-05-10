import { Router } from 'express';
import { prisma } from '../index';
import { fetchAllTrends } from '../services/trendService';

export const trendsRouter = Router();

// GET /api/trends - 获取热点数据
trendsRouter.get('/', async (req, res) => {
  try {
    const { source, industry, city } = req.query;

    // 实时采集热点
    const liveData = await fetchAllTrends();

    // 保存到数据库（后台异步）
    for (const [src, trends] of Object.entries(liveData)) {
      for (const trend of trends.slice(0, 20)) {
        await prisma.trend.create({
          data: {
            source: src,
            trendName: trend.title,
            tags: JSON.stringify([trend.tag]),
            engagement: parseInt(trend.heat) || 0,
            collectedAt: new Date()
          }
        }).catch(() => {}); // 忽略重复插入错误
      }
    }

    // 从数据库读取缓存数据作为备份
    const where: any = {};
    if (source) where.source = source;
    if (industry) where.industry = industry;
    if (city) where.city = city;

    const dbTrends = await prisma.trend.findMany({
      where,
      orderBy: { collectedAt: 'desc' },
      take: 200
    });

    // 合并实时+缓存数据，实时数据优先
    const merged: Record<string, any[]> = {};

    // 先放入实时数据
    for (const [src, trends] of Object.entries(liveData)) {
      merged[src] = trends.map((t, i) => ({
        rank: t.rank,
        title: t.title,
        heat: t.heat,
        tag: t.tag,
        source: t.source,
        url: t.url || '',
        live: true
      }));
    }

    // 缓存数据补充（如果实时采集失败的平台）
    dbTrends.forEach(t => {
      if (!merged[t.source]) merged[t.source] = [];
      const tags = t.tags ? JSON.parse(t.tags) : [];
      merged[t.source].push({
        rank: merged[t.source].length + 1,
        title: t.trendName,
        heat: t.engagement ? `${(t.engagement / 10000).toFixed(0)}万` : '',
        tag: Array.isArray(tags) ? tags[0] || '热' : '热',
        source: t.source,
        url: '',
        collectedAt: t.collectedAt,
        live: false
      });
    });

    res.json({ success: true, data: merged, live: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/trends - 录入热点数据
trendsRouter.post('/', async (req, res) => {
  try {
    const { source, trendName, tags, engagement, format, keyElements, city, industry } = req.body;

    if (!source || !trendName) {
      return res.status(400).json({ error: 'source and trendName are required' });
    }

    const trend = await prisma.trend.create({
      data: {
        source,
        trendName,
        tags: tags ? JSON.stringify(tags) : null,
        engagement: engagement || null,
        format: format || null,
        keyElements: keyElements ? JSON.stringify(keyElements) : null,
        city: city || null,
        industry: industry || null
      }
    });

    res.json({ success: true, data: trend });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/trends/:id
trendsRouter.delete('/:id', async (req, res) => {
  try {
    await prisma.trend.delete({
      where: { id: parseInt(req.params.id) }
    });
    res.json({ success: true, message: 'Trend deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
