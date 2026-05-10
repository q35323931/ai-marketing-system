import { Router } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';
import { getMusicService } from '../services/musicService';
import * as fs from 'fs';
import * as path from 'path';

export const musicRouter = Router();

// POST /api/music/generate - 生成音乐
musicRouter.post('/generate', async (req: AuthRequest, res) => {
  try {
    const { prompt, isInstrumental, lyrics, style, duration, model } = req.body;

    if (!prompt) {
      return res.status(400).json({ success: false, message: '请提供音乐描述' });
    }

    const musicService = getMusicService();

    const result = await musicService.generateMusic({
      prompt,
      isInstrumental: isInstrumental !== undefined ? isInstrumental : true,
      lyrics,
      model: model || 'music-2.6-free',
      outputFormat: 'url',
    });

    if (!result.success) {
      return res.status(500).json({ success: false, message: result.error });
    }

    // 保存记录到数据库
    const audioFile = result.audioUrl
      ? path.basename(new URL(result.audioUrl).pathname)
      : `${Date.now()}.mp3`;

    const record = await prisma.audioAsset.create({
      data: {
        userId: req.user!.id,
        title: prompt.substring(0, 50),
        description: prompt,
        style: style || 'unknown',
        audioUrl: result.audioUrl || null,
        audioHex: result.audioHex || null,
        status: 'generated',
        duration: duration || null,
        source: 'ai',
      },
    });

    // 下载音频到本地
    if (result.audioUrl) {
      const saveDir = path.join(__dirname, '..', '..', 'audio-samples');
      if (!fs.existsSync(saveDir)) {
        fs.mkdirSync(saveDir, { recursive: true });
      }
      const savePath = path.join(saveDir, `${record.id}_${audioFile}`);
      const downloaded = await musicService.downloadAudio(result.audioUrl, savePath);
      if (downloaded) {
        await prisma.audioAsset.update({
          where: { id: record.id },
          data: { localPath: savePath },
        });
      }
    }

    res.json({
      success: true,
      data: {
        id: record.id,
        audioUrl: result.audioUrl,
        localPath: record.localPath,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// GET /api/music - 获取用户的音乐列表
musicRouter.get('/', async (req: AuthRequest, res) => {
  try {
    const { style, status } = req.query;
    const where: any = { userId: req.user!.id };
    if (style) where.style = style;
    if (status) where.status = status;

    const music = await prisma.audioAsset.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: music });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// GET /api/music/:id - 获取单个音乐详情
musicRouter.get('/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const music = await prisma.audioAsset.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!music) {
      return res.status(404).json({ success: false, message: '音乐不存在' });
    }
    res.json({ success: true, data: music });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// DELETE /api/music/:id - 删除音乐
musicRouter.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const music = await prisma.audioAsset.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!music) {
      return res.status(404).json({ success: false, message: '音乐不存在' });
    }

    // 删除本地文件
    if (music.localPath && fs.existsSync(music.localPath)) {
      fs.unlinkSync(music.localPath);
    }

    await prisma.audioAsset.delete({ where: { id } });
    res.json({ success: true, message: '删除成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});
