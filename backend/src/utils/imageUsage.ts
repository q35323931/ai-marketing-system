import fs from 'fs';
import path from 'path';

const USAGE_FILE = path.join(__dirname, '../../image-usage.json');

export interface ImageUsage {
  daily: Record<string, number>;
  total: number;
}

export function loadUsage(): ImageUsage {
  if (!fs.existsSync(USAGE_FILE)) {
    return { daily: {}, total: 0 };
  }
  return JSON.parse(fs.readFileSync(USAGE_FILE, 'utf8')) as ImageUsage;
}

export function saveUsage(usage: ImageUsage): void {
  fs.writeFileSync(USAGE_FILE, JSON.stringify(usage, null, 2));
}

function getTodayKey(): string {
  return new Date().toISOString().split('T')[0];
}

export function recordImage(count: number = 1): number {
  const usage = loadUsage();
  const today = getTodayKey();
  if (!usage.daily[today]) {
    usage.daily[today] = 0;
  }
  usage.daily[today] += count;
  usage.total += count;
  saveUsage(usage);
  return usage.daily[today];
}

export function getTodayUsage(): number {
  const usage = loadUsage();
  const today = getTodayKey();
  return usage.daily[today] || 0;
}

export function checkLimit(limit: number = 50): {
  allowed: boolean;
  used: number;
  limit: number;
  remaining?: number;
  warning?: string;
  message?: string;
} {
  const today = getTodayKey();
  const usage = loadUsage();
  const todayCount = usage.daily[today] || 0;

  if (todayCount >= limit) {
    return {
      allowed: false,
      used: todayCount,
      limit,
      message: `今日图片生成已达上限（${todayCount}/${limit}），请明日再试。`
    };
  }

  const remaining = limit - todayCount;
  let warning: string | undefined;

  if (remaining <= 5) {
    warning = `⚠️ 今日剩余图片额度不足：${remaining} 张（已用 ${todayCount}/${limit}），请谨慎使用！`;
  } else if (remaining <= 15) {
    warning = `💡 今日图片额度提醒：已用 ${todayCount}/${limit}，剩余 ${remaining} 张。`;
  }

  return { allowed: true, used: todayCount, limit, remaining, warning };
}
