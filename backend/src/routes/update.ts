import { Router } from 'express';
import { UpdateService } from '../services/updateService';

const router = Router();
const updateService = new UpdateService();

// 检查更新
router.get('/check', async (req, res) => {
  try {
    const deviceId = req.query.deviceId as string | undefined;
    const update = await updateService.checkForUpdate(deviceId);
    
    res.json({
      success: true,
      data: update,
      currentVersion: updateService.getCurrentVersion(),
      deviceId: updateService.getDeviceIdPublic()
    });
  } catch (err) {
    const error = err as Error;
    res.json({
      success: true,
      data: null,
      currentVersion: updateService.getCurrentVersion(),
      deviceId: updateService.getDeviceIdPublic(),
      error: error.message
    });
  }
});

// 下载更新
router.post('/download', async (req, res) => {
  try {
    const { downloadUrl, latestVersion, hash, size } = req.body;
    
    if (!downloadUrl) {
      return res.status(400).json({ success: false, error: '缺少 downloadUrl' });
    }

    const result = await updateService.downloadUpdate({
      currentVersion: updateService.getCurrentVersion(),
      latestVersion,
      releaseDate: '',
      releaseNotes: [],
      forceUpdate: false,
      updateLevel: 'full',
      downloadUrl,
      hash: hash || '',
      size: size || 0
    });

    res.json({ success: true, data: result });
  } catch (err) {
    const error = err as Error;
    res.status(500).json({ success: false, error: error.message });
  }
});

// 验证文件
router.post('/verify', async (req, res) => {
  try {
    const { filePath, hash } = req.body;
    const isValid = await updateService.verifyFile(filePath, hash);
    res.json({ success: true, data: { isValid } });
  } catch (err) {
    const error = err as Error;
    res.status(500).json({ success: false, error: error.message });
  }
});

// 应用更新
router.post('/apply', async (req, res) => {
  try {
    const { filePath, level } = req.body;
    
    if (!filePath || !level) {
      return res.status(400).json({ success: false, error: '缺少 filePath 或 level' });
    }

    const result = await updateService.applyUpdate(filePath, level);
    res.json(result);
  } catch (err) {
    const error = err as Error;
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取当前版本信息
router.get('/version', (req, res) => {
  res.json({
    success: true,
    data: {
      version: updateService.getCurrentVersion(),
      deviceId: updateService.getDeviceIdPublic(),
      platform: process.platform,
      nodeVersion: process.version
    }
  });
});

export default router;
