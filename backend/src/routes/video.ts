import { Router } from 'express';
import { videoService, VideoGenerateRequest } from '../services/videoService';

const router = Router();

/**
 * GET /api/video/health
 * Check if Pixelle-Video service is running
 */
router.get('/health', async (req, res) => {
  try {
    const isRunning = await videoService.checkHealth();
    res.json({ ok: true, running: isRunning });
  } catch (error: unknown) {
    res.status(500).json({ ok: false, error: '健康检查失败' });
  }
});

/**
 * POST /api/video/generate
 * Generate video from topic
 */
router.post('/generate', async (req, res) => {
  try {
    const { topic, theme, aspectRatio, voice, bgm } = req.body as VideoGenerateRequest;

    if (!topic) {
      return res.status(400).json({ error: '缺少必需参数: topic' });
    }

    const result = await videoService.generateVideo({
      topic,
      theme,
      aspectRatio: aspectRatio || '9:16',
      voice,
      bgm,
    });

    if (result.success) {
      res.json({
        ok: true,
        taskId: result.taskId,
        videoUrl: result.videoUrl,
        videoPath: result.videoPath,
      });
    } else {
      res.status(400).json({ ok: false, error: result.error });
    }
  } catch (error: unknown) {
    const err = error as { message?: string };
    res.status(500).json({ ok: false, error: err.message || '视频生成失败' });
  }
});

/**
 * GET /api/video/status/:taskId
 * Get video generation task status
 */
router.get('/status/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params;
    const result = await videoService.getTaskStatus(taskId);

    if (result.success) {
      res.json({
        ok: true,
        status: result.status,
        progress: result.progress,
        videoUrl: result.videoUrl,
      });
    } else {
      res.status(400).json({ ok: false, error: result.error });
    }
  } catch (error: unknown) {
    const err = error as { message?: string };
    res.status(500).json({ ok: false, error: err.message || '获取状态失败' });
  }
});

/**
 * POST /api/video/content
 * Generate video content (script, image prompts, title) without composing final video
 */
router.post('/content', async (req, res) => {
  try {
    const { topic, nScenes } = req.body;

    if (!topic) {
      return res.status(400).json({ error: '缺少必需参数: topic' });
    }

    const result = await videoService.generateContent(topic, nScenes || 5);

    if (result.success) {
      res.json({
        ok: true,
        script: result.script,
        imagePrompts: result.imagePrompts,
        title: result.title,
      });
    } else {
      res.status(400).json({ ok: false, error: result.error });
    }
  } catch (error: unknown) {
    const err = error as { message?: string };
    res.status(500).json({ ok: false, error: err.message || '内容生成失败' });
  }
});

/**
 * GET /api/video/list
 * List all generated videos
 */
router.get('/list', async (req, res) => {
  try {
    const result = await videoService.listVideos();

    if (result.success) {
      res.json({
        ok: true,
        videos: result.videos?.map(v => ({
          name: v.name,
          path: v.path,
          size: v.size,
          created: v.created,
        })),
      });
    } else {
      res.status(400).json({ ok: false, error: result.error });
    }
  } catch (error: unknown) {
    const err = error as { message?: string };
    res.status(500).json({ ok: false, error: err.message || '列出视频失败' });
  }
});

export const videoRouter = router;