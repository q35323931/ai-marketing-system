import { Router } from 'express';
import { prisma } from '../index';

export const auditRouter = Router();

// POST /api/audit - 写入审计日志
auditRouter.post('/', async (req, res) => {
  try {
    const { userId, action, resource, resourceId, result, detail, ipAddress } = req.body;

    const log = await prisma.auditLog.create({
      data: {
        userId: userId || 1,
        action,
        resource: resource || null,
        resourceId: resourceId || null,
        result: result || 'success',
        detail: detail ? JSON.stringify(detail) : null,
        ipAddress: ipAddress || null
      }
    });

    res.json({ success: true, data: log });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/audit - 获取审计日志
auditRouter.get('/', async (req, res) => {
  try {
    const { userId, action, limit } = req.query;
    const where: any = {};
    if (userId) where.userId = parseInt(userId as string);
    if (action) where.action = action;

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit as string) || 50
    });

    res.json({ success: true, data: logs });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
