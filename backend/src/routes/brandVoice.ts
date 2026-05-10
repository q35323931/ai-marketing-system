import { Router, Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../index';

export const brandVoiceRouter = Router();

// GET /api/brand-voices
brandVoiceRouter.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const voices = await prisma.brandVoice.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: voices });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// GET /api/brand-voices/:id
brandVoiceRouter.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt((req.params as any).id, 10);
    const voice = await prisma.brandVoice.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!voice) return res.status(404).json({ success: false, message: '语气模板不存在' });
    res.json({ success: true, data: voice });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/brand-voices
brandVoiceRouter.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body as any;
    const { name, tone, description, keywords, styleRules, examples, forbiddenWords, isActive } = body;
    if (!name || !tone) {
      return res.status(400).json({ success: false, message: 'name 和 tone 为必填项' });
    }
    if (isActive) {
      await prisma.brandVoice.updateMany({
        where: { userId: req.user!.id, isActive: true },
        data: { isActive: false },
      });
    }
    const voice = await prisma.brandVoice.create({
      data: {
        userId: req.user!.id,
        name,
        tone,
        description: description || null,
        keywords: keywords ? JSON.stringify(keywords) : null,
        styleRules: styleRules ? JSON.stringify(styleRules) : null,
        examples: examples ? JSON.stringify(examples) : null,
        forbiddenWords: forbiddenWords ? JSON.stringify(forbiddenWords) : null,
        isActive: isActive || false,
      },
    });
    res.json({ success: true, data: voice });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// PUT /api/brand-voices/:id
brandVoiceRouter.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt((req.params as any).id, 10);
    const existing = await prisma.brandVoice.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '语气模板不存在' });

    const body = req.body as any;
    const { name, tone, description, keywords, styleRules, examples, forbiddenWords, isActive } = body;

    if (isActive && !existing.isActive) {
      await prisma.brandVoice.updateMany({
        where: { userId: req.user!.id, isActive: true },
        data: { isActive: false },
      });
    }

    const voice = await prisma.brandVoice.update({
      where: { id },
      data: {
        name: name ?? existing.name,
        tone: tone ?? existing.tone,
        description: description ?? existing.description,
        keywords: keywords ? JSON.stringify(keywords) : existing.keywords,
        styleRules: styleRules ? JSON.stringify(styleRules) : existing.styleRules,
        examples: examples ? JSON.stringify(examples) : existing.examples,
        forbiddenWords: forbiddenWords ? JSON.stringify(forbiddenWords) : existing.forbiddenWords,
        isActive: isActive ?? existing.isActive,
      },
    });
    res.json({ success: true, data: voice });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// DELETE /api/brand-voices/:id
brandVoiceRouter.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt((req.params as any).id, 10);
    const existing = await prisma.brandVoice.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '语气模板不存在' });
    await prisma.brandVoice.delete({ where: { id } });
    res.json({ success: true, message: '删除成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// GET /api/brand-voices/active
brandVoiceRouter.get('/active', async (req: AuthRequest, res: Response) => {
  try {
    const voice = await prisma.brandVoice.findFirst({
      where: { userId: req.user!.id, isActive: true },
    });
    res.json({ success: true, data: voice });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});
