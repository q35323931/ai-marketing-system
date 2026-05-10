import { Router } from 'express';
import * as platformService from '../services/platformService';

const router = Router();

// 获取所有平台状态
router.get('/', (req, res) => {
  platformService.getAllPlatforms(Number(req.query.userId) || 1)
    .then(platforms => res.json({ success: true, platforms }))
    .catch(err => res.status(500).json({ success: false, error: err.message }));
});

// 触发登录（获取二维码等）
router.post('/:platform/login', async (req, res) => {
  try {
    const userId = Number(req.query.userId) || 1;
    const { platform } = req.params;
    const result = await platformService.triggerLogin(userId, platform as any);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 检查平台登录状态
router.get('/:platform/status', async (req, res) => {
  try {
    const userId = Number(req.query.userId) || 1;
    const { platform } = req.params;
    const result = await platformService.checkPlatformStatus(userId, platform as any);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 退出登录
router.post('/:platform/logout', async (req, res) => {
  try {
    const userId = Number(req.query.userId) || 1;
    const { platform } = req.params;
    await platformService.logoutPlatform(userId, platform as any);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
