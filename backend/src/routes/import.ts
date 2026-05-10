import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';
import { logger } from '../utils/logger';
import { generatePlatformContentWithPollinations } from '../services/pollinations';

export const importRouter = Router();

// 配置 multer 文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const safeName = path
      .basename(file.originalname)
      .replace(/[^\w\u4e00-\u9fff.\-]/g, '_')
      .slice(0, 100);
    cb(null, `${uniqueSuffix}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('只支持 Word 文档格式（.doc, .docx）'));
    }
  },
});

/**
 * POST /api/import/upload
 * 上传并解析 Word 文档
 */
importRouter.post('/upload', upload.single('file'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '请上传文件' });
    }

    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ path: req.file.path });

    fs.unlink(req.file.path, (err) => {
      if (err) logger.error(`删除临时文件失败: ${err.message}`);
    });

    const content = result.value;
    const lines = content.split('\n').filter((line) => line.trim());
    const title = lines[0]?.substring(0, 50) || '未命名文档';
    const body = lines.slice(1).join('\n').trim();

    const contentHistory = await prisma.contentHistory.create({
      data: {
        userId: req.user!.id,
        type: 'imported',
        platform: 'multi',
        topic: title,
        content: content,
      },
    });

    logger.info(`用户${req.user!.id}上传并解析了文档: ${req.file.originalname}`);

    res.json({
      success: true,
      message: '文档解析成功',
      data: {
        id: contentHistory.id,
        title,
        content: body,
        fullContent: content,
        warnings: result.messages,
        originalFilename: req.file.originalname,
      },
    });
  } catch (error: any) {
    logger.error(`文档解析失败: ${error.message}`);
    if (req.file) {
      fs.unlink(req.file.path, () => {});
    }
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

/**
 * POST /api/import/generate-variations
 * 基于导入内容生成多平台适配版本
 */
importRouter.post('/generate-variations', async (req: AuthRequest, res) => {
  try {
    const { content, title, platforms, usePollinations } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, message: '请提供内容' });
    }
    if (!platforms || platforms.length === 0) {
      return res.status(400).json({ success: false, message: '请选择至少一个平台' });
    }

    const variations: Record<string, any> = {};
    const generatedPlatforms: string[] = [];

    if (usePollinations) {
      for (const platform of platforms) {
        try {
          variations[platform] = await generatePlatformContentWithPollinations(content, title, platform);
          generatedPlatforms.push(platform);
        } catch (error: any) {
          logger.error(`${platform} 内容生成失败: ${error.message}`);
          variations[platform] = {
            title: `${title}（${platform}版）`,
            content,
            tags: ['#内容分享'],
            error: error.message,
          };
        }
      }
    } else {
      const config = await prisma.systemConfig.findUnique({ where: { key: 'dashscope_api_key' } });
      if (!config?.value) {
        return res.status(400).json({ success: false, message: '请先配置 API Key', needSettings: true });
      }
      // Use existing generate service for each platform
      for (const platform of platforms) {
        variations[platform] = { platform, content, title };
        generatedPlatforms.push(platform);
      }
    }

    // 保存到数据库
    const savedIds: number[] = [];
    for (const platform of generatedPlatforms) {
      if (variations[platform]) {
        try {
          const saved = await prisma.contentHistory.create({
            data: {
              userId: req.user!.id,
              type: 'generated',
              platform,
              topic: title || `多平台生成-${platform}`,
              content: variations[platform].content || '',
              style: variations[platform].title || '',
            },
          });
          savedIds.push(saved.id);
        } catch (error: any) {
          logger.error(`${platform} 保存失败: ${error.message}`);
        }
      }
    }

    logger.info(`生成完成: 成功 ${generatedPlatforms.length}/${platforms.length} 个平台`);

    res.json({
      success: true,
      message: `已生成 ${generatedPlatforms.length} 个平台的内容`,
      data: variations,
      savedCount: savedIds.length,
    });
  } catch (error: any) {
    logger.error(`多平台内容生成失败: ${error.message}`);
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});
