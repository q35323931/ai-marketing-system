import { Router } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';
import { getMusicService } from '../services/musicService';
import * as fs from 'fs';
import * as path from 'path';

export const soundPacksRouter = Router();

// ============================================
// 预置音效库（JSON 数据源）
// ============================================

const SOUND_PACKS_PATH = path.join(__dirname, '..', 'data', 'sound-packs.json');

function getSoundPacks(): any[] {
  try {
    if (fs.existsSync(SOUND_PACKS_PATH)) {
      return JSON.parse(fs.readFileSync(SOUND_PACKS_PATH, 'utf-8'));
    }
    return [];
  } catch {
    return [];
  }
}

// GET /api/sound-packs - 获取预置音效库
soundPacksRouter.get('/', async (req: AuthRequest, res) => {
  try {
    const { category, tag, mood } = req.query;
    let packs = getSoundPacks();

    if (category) packs = packs.filter((p: any) => p.category === category);
    if (tag) packs = packs.filter((p: any) => p.tags?.includes(tag));
    if (mood) packs = packs.filter((p: any) => p.mood === mood);

    res.json({ success: true, data: packs, total: packs.length });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/sound-packs/categories - 获取分类列表
soundPacksRouter.get('/categories', async (_req, res) => {
  const categories = [
    { key: 'bgm', name: '背景音乐', emoji: '🎵', count: 0 },
    { key: 'ambient', name: '环境音', emoji: '🌊', count: 0 },
    { key: 'sfx', name: '音效', emoji: '🔔', count: 0 },
  ];
  const packs = getSoundPacks();
  categories.forEach(c => {
    c.count = packs.filter((p: any) => p.category === c.key).length;
  });
  res.json({ success: true, data: categories });
});

// GET /api/sound-packs/tags - 获取标签列表
soundPacksRouter.get('/tags', async (_req, res) => {
  const packs = getSoundPacks();
  const tagSet = new Set<string>();
  packs.forEach((p: any) => p.tags?.forEach((t: string) => tagSet.add(t)));
  const tags = Array.from(tagSet).sort();
  res.json({ success: true, data: tags });
});

// ============================================
// 用户使用记录（数据库）
// ============================================

// GET /api/sound-packs/my-library - 获取用户已收藏/生成的音效
soundPacksRouter.get('/my-library', async (req: AuthRequest, res) => {
  try {
    const audios = await prisma.audioAsset.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: audios });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/sound-packs/:id/use - 使用预置音效（调用 AI 生成）
soundPacksRouter.post('/:id/use', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const packs = getSoundPacks();
    const pack = packs.find((p: any) => p.id === id);

    if (!pack) {
      return res.status(404).json({ success: false, message: '音效不存在' });
    }

    const musicService = getMusicService();
    const result = await musicService.generateMusic({
      prompt: pack.description,
      isInstrumental: true,
      model: 'music-2.6-free',
      outputFormat: 'url',
    });

    if (!result.success) {
      return res.status(500).json({ success: false, message: result.error || '生成失败' });
    }

    // 保存到用户音频库
    const record = await prisma.audioAsset.create({
      data: {
        userId: req.user!.id,
        title: pack.name,
        description: pack.description,
        style: pack.category,
        audioUrl: result.audioUrl || null,
        audioHex: result.audioHex || null,
        status: 'generated',
        duration: pack.duration || null,
        source: 'ai',
        tags: JSON.stringify(pack.tags || []),
      },
    });

    res.json({
      success: true,
      message: '音效已生成并添加到你的库',
      data: {
        id: record.id,
        title: record.title,
        audioUrl: result.audioUrl,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/sound-packs/my-library/:id - 从我的库删除
soundPacksRouter.delete('/my-library/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const audio = await prisma.audioAsset.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!audio) {
      return res.status(404).json({ success: false, message: '音频不存在' });
    }

    if (audio.localPath && fs.existsSync(audio.localPath)) {
      fs.unlinkSync(audio.localPath);
    }

    await prisma.audioAsset.delete({ where: { id } });
    res.json({ success: true, message: '已删除' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});
