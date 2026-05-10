import { Router, Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { openXiaohongshuLogin, checkXiaohongshuLoginStatus } from '../services/xiaohongshuService';
import { getXiaohongshuCreatorData, getXiaohongshuNotesList } from '../services/xiaohongshuData';
import { openZhihuLogin, checkZhihuLoginStatus } from '../services/zhihuService';
import { openToutiaoLogin, checkToutiaoLoginStatus } from '../services/toutiaoService';
import { openDouyinLogin, checkDouyinLoginStatus } from '../services/douyinService';
import { openKuaishouLogin, checkKuaishouLoginStatus } from '../services/kuaishouService';
import { getPlatformStatus, getPlatformInfo } from '../services/platformAuthService';
import { prisma } from '../index';

const router = Router();

// GET /api/platforms
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const platformStatus = getPlatformStatus();
    const accounts = await prisma.platformAuth.findMany({ where: { userId: req.user!.id } });
    const platforms = [];
    for (const [name, info] of Object.entries(platformStatus)) {
      const auth = accounts.find(a => a.platform === name);
      const isActive = auth?.status === 'active' && (!auth.expiresAt || auth.expiresAt > new Date());
      platforms.push({
        name,
        displayName: info.displayName,
        emoji: info.emoji,
        available: info.available,
        loggedIn: isActive,
        accountInfo: auth?.accountInfo ? JSON.parse(auth.accountInfo) : null,
        lastLoginAt: auth?.lastLoginAt,
        expiresAt: auth?.expiresAt,
      });
    }
    res.json({ success: true, platforms });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

// POST /api/platforms/:name/login
router.post('/:name/login', async (req: AuthRequest, res: Response) => {
  try {
    const name = req.params.name as string;
    const info = getPlatformInfo(name);
    if (!info) return res.status(404).json({ error: `Platform not found: ${name}` });
    if (!info.available) return res.json({ success: false, error: `${info.displayName} 登录功能开发中`, data: { name, displayName: info.displayName } });

    let qrcode = '';
    switch (name) {
      case 'xiaohongshu': { const r = await openXiaohongshuLogin(req.user!.id); qrcode = r.qrcode; break; }
      case 'zhihu': { const r = await openZhihuLogin(req.user!.id); qrcode = r.qrcode; break; }
      case 'toutiao': { const r = await openToutiaoLogin(req.user!.id); qrcode = r.qrcode; break; }
      case 'douyin': { const r = await openDouyinLogin(req.user!.id); qrcode = r.qrcode; break; }
      case 'kuaishou': { const r = await openKuaishouLogin(req.user!.id); qrcode = r.qrcode; break; }
      default: return res.json({ success: false, error: `${info.displayName} 登录功能开发中` });
    }

    await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'platform_login_request', resource: 'platform', result: 'success', detail: JSON.stringify({ platform: name }) } });
    res.json({ success: true, data: { qrcode, scanTimeout: 60, platform: name, displayName: info.displayName, emoji: info.emoji } });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

// GET /api/platforms/:name/status
router.get('/:name/status', async (req: AuthRequest, res: Response) => {
  try {
    const name = req.params.name as string;
    const auth = await prisma.platformAuth.findUnique({ where: { userId_platform: { userId: req.user!.id, platform: name } } });
    if (auth?.status === 'active' && (!auth.expiresAt || auth.expiresAt > new Date())) {
      return res.json({ success: true, data: { loggedIn: true, platform: name, accountInfo: auth.accountInfo ? JSON.parse(auth.accountInfo) : null, lastLoginAt: auth.lastLoginAt } });
    }
    let result: { loggedIn: boolean; accountInfo?: any } = { loggedIn: false };
    switch (name) {
      case 'xiaohongshu': result = await checkXiaohongshuLoginStatus(req.user!.id); break;
      case 'zhihu': result = await checkZhihuLoginStatus(req.user!.id); break;
      case 'toutiao': result = await checkToutiaoLoginStatus(req.user!.id); break;
      case 'douyin': result = await checkDouyinLoginStatus(req.user!.id); break;
      case 'kuaishou': result = await checkKuaishouLoginStatus(req.user!.id); break;
    }
    res.json({ success: true, data: { ...result, platform: name } });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

// POST /api/platforms/:name/logout
router.post('/:name/logout', async (req: AuthRequest, res: Response) => {
  try {
    const name = req.params.name as string;
    await prisma.platformAuth.updateMany({ where: { userId: req.user!.id, platform: name }, data: { status: 'expired' } });
    res.json({ success: true, message: `已退出 ${name}` });
  } catch (error: any) { res.status(500).json({ error: error.message }); }
});

// GET /api/platforms/xiaohongshu/data
router.get('/xiaohongshu/data', async (req, res) => {
  try { const data = await getXiaohongshuCreatorData(); res.json({ success: true, data }); } catch (error: any) { res.status(500).json({ error: error.message }); }
});

// GET /api/platforms/xiaohongshu/notes
router.get('/xiaohongshu/notes', async (req, res) => {
  try { const notes = await getXiaohongshuNotesList(); res.json({ success: true, data: notes }); } catch (error: any) { res.status(500).json({ error: error.message }); }
});

export default router;
