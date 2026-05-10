import { Router } from 'express';
import { prisma } from '../index';

export const surveyRouter = Router();

// GET /api/surveys - 获取用户的调研列表
surveyRouter.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const surveys = await prisma.survey.findMany({
      where: { userId: parseInt(userId as string) },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: surveys });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/surveys/:id - 获取单个调研
surveyRouter.get('/:id', async (req, res) => {
  try {
    const survey = await prisma.survey.findUnique({
      where: { id: parseInt(req.params.id) }
    });

    if (!survey) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    res.json({ success: true, data: survey });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/surveys - 创建或更新调研
surveyRouter.post('/', async (req, res) => {
  try {
    const { id, userId, industry, audience, marketing, data, assets, completedAt } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    // 确保行业数据有 required 字段
    if (!industry) {
      return res.status(400).json({ error: 'industry data is required' });
    }
    const industryObj = typeof industry === 'string' ? JSON.parse(industry) : industry;
    if (!industryObj.category) {
      return res.status(400).json({ error: 'industry.category is required' });
    }

    // 确保用户存在（开发阶段自动创建）
    const uid = parseInt(userId);
    await prisma.user.upsert({
      where: { id: uid },
      create: { id: uid, username: `user_${uid}`, passwordHash: 'dev' },
      update: {}
    });

    const surveyData = {
      userId: uid,
      industry: JSON.stringify(industry),
      audience: JSON.stringify(audience || {}),
      marketing: JSON.stringify(marketing || {}),
      data: data ? JSON.stringify(data) : null,
      assets: assets ? JSON.stringify(assets) : null,
      completedAt: completedAt ? new Date(completedAt) : null
    };

    let survey;
    if (id) {
      // 更新现有调研
      survey = await prisma.survey.update({
        where: { id: parseInt(id) },
        data: surveyData
      });
    } else {
      // 创建新调研
      survey = await prisma.survey.create({
        data: surveyData
      });
    }

    res.json({ success: true, data: survey });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/surveys/:id - 删除调研
surveyRouter.delete('/:id', async (req, res) => {
  try {
    await prisma.survey.delete({
      where: { id: parseInt(req.params.id) }
    });

    res.json({ success: true, message: 'Survey deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
