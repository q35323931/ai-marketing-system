import { Response } from 'express';

/**
 * ⚠️ 安全修复：安全错误响应
 * 生产环境不泄露内部错误详情，防止信息泄露
 */
export function safeError(res: Response, error: unknown, defaultMessage = '操作失败') {
  const isDev = process.env.NODE_ENV !== 'production';
  const message = error instanceof Error ? error.message : String(error);

  // 已知用户友好的错误（Zod 验证、业务逻辑错误）可以暴露
  const safePatterns = [
    /required/i, /invalid/i, /not found/i, /already/i, /minimum/i,
    /maximum/i, /unique/i, /already exists/i, /not match/i,
    /too short/i, /too long/i, /格式/i, /不能为空/i, /不存在/i,
    /已注册/i, /不正确/i, /未配置/i, /无效/i, /频率/i, /过于频繁/i,
  ];

  const isSafeMessage = safePatterns.some(p => p.test(message));

  if (isDev || isSafeMessage) {
    return res.status(500).json({ success: false, message: message || defaultMessage });
  }

  // 生产环境 + 不安全消息 → 只返回通用消息
  console.error('[SAFE_ERROR]', message);
  return res.status(500).json({ success: false, message: defaultMessage });
}

/**
 * 400 级别的错误（用户输入错误）
 */
export function badRequest(res: Response, message: string) {
  return res.status(400).json({ success: false, message });
}
