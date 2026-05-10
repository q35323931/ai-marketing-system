import { Router, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../index';
import { getPlatformStatus, getPlatformInfo } from '../services/platformAuthService';

export const accountRouter = Router();

// GET /api/accounts
accountRouter.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const platformStatus = getPlatformStatus();
    const accounts = await prisma.platformAuth.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
    });
    const result = [];
    for (const [name, info] of Object.entries(platformStatus)) {
      const auth = accounts.find(a => a.platform === name);
      const isActive = auth?.status === 'active' && (!auth.expiresAt || auth.expiresAt > new Date());
      result.push({
        name, displayName: (info as any).displayName, emoji: (info as any).emoji,
        available: (info as any).available, loggedIn: isActive,
        accountInfo: auth?.accountInfo ? JSON.parse(auth.accountInfo) : null,
        lastLoginAt: auth?.lastLoginAt, expiresAt: auth?.expiresAt, authId: auth?.id,
      });
    }
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/accounts/:platform/save-auth
accountRouter.post('/:platform/save-auth', async (req: AuthRequest, res: Response) => {
  try {
    const platform = req.params.platform as string;
    const body = req.body as any;
    const { authType, authData, accountInfo, expiresAt } = body;
    if (!authType || !authData) return res.status(400).json({ success: false, message: 'authType 和 authData 为必填' });
    const info = getPlatformInfo(platform);
    if (!info) return res.status(404).json({ success: false, message: `平台不存在: ${platform}` });
    const expiresDate = expiresAt ? new Date(expiresAt) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const auth = await prisma.platformAuth.upsert({
      where: { userId_platform: { userId: req.user!.id, platform } },
      update: { authType, authData, accountInfo: accountInfo ? JSON.stringify(accountInfo) : null, status: 'active', lastLoginAt: new Date(), expiresAt: expiresDate },
      create: { userId: req.user!.id, platform, authType, authData, accountInfo: accountInfo ? JSON.stringify(accountInfo) : null, status: 'active', lastLoginAt: new Date(), expiresAt: expiresDate },
    });
    res.json({ success: true, data: { id: auth.id, platform, status: 'active', expiresAt: auth.expiresAt } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// GET /api/accounts/:platform/check
accountRouter.get('/:platform/check', async (req: AuthRequest, res: Response) => {
  try {
    const platform = req.params.platform as string;
    const auth = await prisma.platformAuth.findUnique({ where: { userId_platform: { userId: req.user!.id, platform } } });
    if (!auth) return res.json({ success: true, data: { loggedIn: false, reason: '未登录' } });
    const isExpired = auth.status !== 'active' || (auth.expiresAt && auth.expiresAt <= new Date());
    if (isExpired) {
      await prisma.platformAuth.update({ where: { id: auth.id }, data: { status: 'expired' } });
      return res.json({ success: true, data: { loggedIn: false, reason: '登录已过期' } });
    }
    const accountInfo = auth.accountInfo ? JSON.parse(auth.accountInfo) : null;
    const daysUntilExpiry = auth.expiresAt ? Math.round((auth.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)) : null;
    res.json({ success: true, data: { loggedIn: true, platform, accountInfo, lastLoginAt: auth.lastLoginAt, expiresAt: auth.expiresAt, daysUntilExpiry } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// DELETE /api/accounts/:platform
accountRouter.delete('/:platform', async (req: AuthRequest, res: Response) => {
  try {
    const platform = req.params.platform as string;
    await prisma.platformAuth.deleteMany({ where: { userId: req.user!.id, platform } });
    res.json({ success: true, message: `已删除 ${platform} 账号` });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// GET /api/accounts/summary
accountRouter.get('/summary', async (req: AuthRequest, res: Response) => {
  try {
    const accounts = await prisma.platformAuth.findMany({ where: { userId: req.user!.id } });
    const total = accounts.length;
    const active = accounts.filter(a => a.status === 'active' && (!a.expiresAt || a.expiresAt > new Date())).length;
    res.json({ success: true, data: { total, active, expired: total - active, platforms: accounts.map(a => ({ platform: a.platform, status: a.status, lastLoginAt: a.lastLoginAt, expiresAt: a.expiresAt })) } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});
