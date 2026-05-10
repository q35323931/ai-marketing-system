import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

export const assetsRouter = Router();

// 配置 multer 文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'assets');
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
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('只支持 JPG/PNG/WEBP 图片格式'));
    }
  },
});

// ==================== 产品素材 ====================

assetsRouter.post('/products/upload', upload.single('image'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '请上传图片' });
    }

    const { name, description, category, tags } = req.body;
    const imageUrl = `/uploads/assets/${req.file.filename}`;

    const asset = await prisma.productAsset.create({
      data: {
        userId: req.user!.id,
        name: name || path.basename(req.file.originalname),
        description: description || null,
        imageUrl,
        category: category || null,
        tags: tags || null,
        status: 'ready',
      },
    });

    res.json({ success: true, data: asset });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

assetsRouter.get('/products', async (req: AuthRequest, res) => {
  try {
    const products = await prisma.productAsset.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ success: true, data: products });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

assetsRouter.get('/products/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const product = await prisma.productAsset.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!product) return res.status(404).json({ success: false, message: '产品素材不存在' });
    res.json({ success: true, data: product });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

assetsRouter.put('/products/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const existing = await prisma.productAsset.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '产品素材不存在' });

    const { name, description, category, tags, status } = req.body;
    const updated = await prisma.productAsset.update({
      where: { id },
      data: { name, description, category, tags, status },
    });
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

assetsRouter.delete('/products/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const product = await prisma.productAsset.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!product) return res.status(404).json({ success: false, message: '产品素材不存在' });

    if (product.imageUrl) {
      const filePath = path.join(process.cwd(), product.imageUrl);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await prisma.productAsset.delete({ where: { id } });
    res.json({ success: true, message: '删除成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// ==================== 人物素材 ====================

assetsRouter.post('/persons/upload', upload.single('image'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '请上传图片' });
    }

    const { name, pose, style, tags } = req.body;
    const imageUrl = `/uploads/assets/${req.file.filename}`;

    const asset = await prisma.personAsset.create({
      data: {
        userId: req.user!.id,
        name: name || null,
        imageUrl,
        pose: pose || null,
        style: style || null,
        tags: tags || null,
        status: 'ready',
      },
    });

    res.json({ success: true, data: asset });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

assetsRouter.get('/persons', async (req: AuthRequest, res) => {
  try {
    const persons = await prisma.personAsset.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ success: true, data: persons });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

assetsRouter.delete('/persons/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const person = await prisma.personAsset.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!person) return res.status(404).json({ success: false, message: '人物素材不存在' });

    if (person.imageUrl) {
      const filePath = path.join(process.cwd(), person.imageUrl);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await prisma.personAsset.delete({ where: { id } });
    res.json({ success: true, message: '删除成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// ==================== 场景素材 ====================

assetsRouter.post('/scenes/upload', upload.single('image'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '请上传图片' });
    }

    const { name, description, style, tags } = req.body;
    const imageUrl = `/uploads/assets/${req.file.filename}`;

    const asset = await prisma.sceneAsset.create({
      data: {
        userId: req.user!.id,
        name: name || path.basename(req.file.originalname),
        description: description || null,
        imageUrl,
        style: style || null,
        tags: tags || null,
        status: 'ready',
      },
    });

    res.json({ success: true, data: asset });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

assetsRouter.get('/scenes', async (req: AuthRequest, res) => {
  try {
    const scenes = await prisma.sceneAsset.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ success: true, data: scenes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

assetsRouter.delete('/scenes/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const scene = await prisma.sceneAsset.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!scene) return res.status(404).json({ success: false, message: '场景素材不存在' });

    if (scene.imageUrl) {
      const filePath = path.join(process.cwd(), scene.imageUrl);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await prisma.sceneAsset.delete({ where: { id } });
    res.json({ success: true, message: '删除成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});
