/**
 * Unified Platform Auth Service
 * 所有平台统一使用 Playwright 内置浏览器登录
 */
import { prisma } from '../index';

export interface PlatformInfo {
  name: string;
  displayName: string;
  emoji: string;
  available: boolean;
  loginUrl: string;
  publishUrl: string;
}

export const PLATFORMS: Record<string, PlatformInfo> = {
  xiaohongshu: {
    name: 'xiaohongshu',
    displayName: '小红书',
    emoji: '📕',
    available: true,
    loginUrl: 'https://creator.xiaohongshu.com',
    publishUrl: 'https://creator.xiaohongshu.com/publish/publish-note'
  },
  zhihu: {
    name: 'zhihu',
    displayName: '知乎',
    emoji: '💡',
    available: true,
    loginUrl: 'https://www.zhihu.com',
    publishUrl: 'https://zhuanlan.zhihu.com/write'
  },
  douyin: {
    name: 'douyin',
    displayName: '抖音',
    emoji: '🎵',
    available: true,
    loginUrl: 'https://creator.douyin.com',
    publishUrl: 'https://creator.douyin.com/creator-micro/content/upload'
  },
  kuaishou: {
    name: 'kuaishou',
    displayName: '快手',
    emoji: '🔥',
    available: true,
    loginUrl: 'https://cp.kuaishou.com',
    publishUrl: 'https://cp.kuaishou.com/article/publish/video'
  },
  toutiao: {
    name: 'toutiao',
    displayName: '今日头条',
    emoji: '📰',
    available: true,
    loginUrl: 'https://mp.toutiao.com',
    publishUrl: 'https://mp.toutiao.com/profile_v4/graphic/publish'
  },
  bilibili: {
    name: 'bilibili',
    displayName: 'B站',
    emoji: '📺',
    available: false,
    loginUrl: 'https://member.bilibili.com',
    publishUrl: 'https://member.bilibili.com/platform/upload/video/frame'
  }
};

export function getPlatformStatus(): Record<string, { available: boolean; displayName: string; emoji: string }> {
  const result: Record<string, any> = {};
  for (const [name, info] of Object.entries(PLATFORMS)) {
    result[name] = {
      available: info.available,
      displayName: info.displayName,
      emoji: info.emoji
    };
  }
  return result;
}

export function getPlatformInfo(platform: string): PlatformInfo | null {
  return PLATFORMS[platform] || null;
}
