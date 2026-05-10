import { prisma } from '../index';
import { openXiaohongshuLogin, checkXiaohongshuLoginStatus } from './xiaohongshuService';
import { openZhihuLogin, checkZhihuLoginStatus } from './zhihuService';
import { openToutiaoLogin, checkToutiaoLoginStatus } from './toutiaoService';
import { openDouyinLogin, checkDouyinLoginStatus } from './douyinService';
import { openKuaishouLogin, checkKuaishouLoginStatus } from './kuaishouService';

export type PlatformName = 'xiaohongshu' | 'zhihu' | 'douyin' | 'kuaishou' | 'toutiao' | 'bilibili';

export interface PlatformStatus {
  name: string;
  displayName: string;
  icon: string;
  status: 'active' | 'expired' | 'not_login';
  accountInfo?: { nickname?: string; avatar?: string };
}

const PLATFORMS: Record<string, { displayName: string; icon: string }> = {
  xiaohongshu: { displayName: '小红书', icon: '📕' },
  zhihu: { displayName: '知乎', icon: '💡' },
  douyin: { displayName: '抖音', icon: '🎵' },
  kuaishou: { displayName: '快手', icon: '📹' },
  toutiao: { displayName: '今日头条', icon: '📰' },
  bilibili: { displayName: 'B站', icon: '📺' },
};

export async function getAllPlatforms(userId: number = 1): Promise<PlatformStatus[]> {
  const auths = await prisma.platformAuth.findMany({ where: { userId } });
  const authMap = new Map<string, typeof auths[0]>();
  for (const auth of auths) authMap.set(auth.platform, auth);

  return Object.entries(PLATFORMS).map(([key, { displayName, icon }]) => {
    const auth = authMap.get(key);
    return {
      name: key, displayName, icon,
      status: auth?.status === 'active' ? 'active' : 'expired',
      accountInfo: auth?.accountInfo ? JSON.parse(auth.accountInfo) : undefined
    };
  });
}

// ==================== 登录 — 所有平台 ====================

export async function triggerLogin(userId: number, platform: PlatformName): Promise<{ qrcode: string; scanTimeout: number }> {
  let result: { qrcode: string };
  switch (platform) {
    case 'xiaohongshu': result = await openXiaohongshuLogin(userId); break;
    case 'zhihu': result = await openZhihuLogin(userId); break;
    case 'toutiao': result = await openToutiaoLogin(userId); break;
    case 'douyin': result = await openDouyinLogin(userId); break;
    case 'kuaishou': result = await openKuaishouLogin(userId); break;
    default: throw new Error(`暂不支持 ${PLATFORMS[platform]?.displayName} 登录`);
  }
  return { qrcode: result.qrcode, scanTimeout: 60 };
}

// ==================== 状态检查 — 所有平台 ====================

export async function checkPlatformStatus(userId: number, platform: PlatformName): Promise<{ loggedIn: boolean; message: string; accountInfo?: any }> {
  let result: { loggedIn: boolean; accountInfo?: any };
  switch (platform) {
    case 'xiaohongshu': result = await checkXiaohongshuLoginStatus(userId); break;
    case 'zhihu': result = await checkZhihuLoginStatus(userId); break;
    case 'toutiao': result = await checkToutiaoLoginStatus(userId); break;
    case 'douyin': result = await checkDouyinLoginStatus(userId); break;
    case 'kuaishou': result = await checkKuaishouLoginStatus(userId); break;
    default: return { loggedIn: false, message: '暂不支持该平台' };
  }
  return { loggedIn: result.loggedIn, message: result.loggedIn ? '已登录' : '未登录', accountInfo: result.accountInfo };
}

export async function savePlatformAuth(userId: number, platform: string, authData: string, accountInfo?: any): Promise<void> {
  await prisma.platformAuth.upsert({
    where: { userId_platform: { userId, platform } },
    update: { authData, accountInfo: accountInfo ? JSON.stringify(accountInfo) : null, status: 'active', lastLoginAt: new Date() },
    create: { userId, platform, authType: 'cookie', authData, accountInfo: accountInfo ? JSON.stringify(accountInfo) : null, status: 'active', lastLoginAt: new Date() }
  });
}

export async function removePlatformAuth(userId: number, platform: string): Promise<void> {
  await prisma.platformAuth.deleteMany({ where: { userId, platform } });
}

export async function logoutPlatform(userId: number, platform: PlatformName): Promise<void> {
  await removePlatformAuth(userId, platform);
}
