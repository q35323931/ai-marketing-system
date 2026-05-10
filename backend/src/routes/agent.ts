import { Router } from 'express';
import { prisma } from '../index';

export const agentRouter = Router();

// POST /api/agent/tasks - 创建智能体任务
agentRouter.post('/tasks', async (req, res) => {
  try {
    const { userId, workflow, triggerType } = req.body;

    const task = await prisma.agentTask.create({
      data: {
        userId: userId || 1,
        workflow: JSON.stringify(workflow || {}),
        triggerType: triggerType || 'manual',
        status: 'pending'
      }
    });

    res.json({ success: true, data: task });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/agent/tasks - 获取任务列表
agentRouter.get('/tasks', async (req, res) => {
  try {
    const { userId, status } = req.query;
    const where: any = {};
    if (userId) where.userId = parseInt(userId as string);
    if (status) where.status = status;

    const tasks = await prisma.agentTask.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    res.json({ success: true, data: tasks });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/agent/tasks/:id/status - 更新任务状态
agentRouter.put('/tasks/:id/status', async (req, res) => {
  try {
    const { status, result, auditLog } = req.body;
    const task = await prisma.agentTask.update({
      where: { id: parseInt(req.params.id) },
      data: {
        status,
        result: result ? JSON.stringify(result) : undefined,
        auditLog: auditLog ? JSON.stringify(auditLog) : undefined,
        startedAt: status === 'running' ? new Date() : undefined,
        completedAt: ['success', 'failed'].includes(status) ? new Date() : undefined
      }
    });
    res.json({ success: true, data: task });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
