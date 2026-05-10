import { Request, Response, NextFunction } from 'express';

interface RateLimitEntry {
  count: number;
  firstAttempt: number;
}

// In-memory store (use Redis in production)
const store = new Map<string, RateLimitEntry>();

interface RateLimitOptions {
  /** 时间窗口（毫秒） */
  windowMs: number;
  /** 窗口内最大请求数 */
  maxRequests: number;
  /** 如何标识客户端 */
  keyGenerator?: (req: Request) => string;
  /** 自定义错误消息 */
  message?: string;
}

export function rateLimit(options: RateLimitOptions) {
  const { windowMs, maxRequests, keyGenerator = (req) => req.ip || 'unknown', message = '请求过于频繁，请稍后再试' } = options;

  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${keyGenerator(req)}:${req.path}`;
    const now = Date.now();
    const entry = store.get(key);

    if (!entry || (now - entry.firstAttempt) > windowMs) {
      store.set(key, { count: 1, firstAttempt: now });
      return next();
    }

    entry.count++;

    if (entry.count > maxRequests) {
      const retryAfter = Math.ceil((entry.firstAttempt + windowMs - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ success: false, message, retryAfter });
    }

    next();
  };
}

// 清理过期条目（每 5 分钟）
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now - entry.firstAttempt > 300000) {
      store.delete(key);
    }
  }
}, 300000);
