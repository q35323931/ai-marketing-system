/**
 * 发布任务调度器
 * 使用数据库轮询替代 setTimeout，确保任务在服务重启后不会丢失
 * 从 ai-marketing-tauri 迁移
 */

import { prisma } from '../index';
import { logger } from '../utils/logger';
import { publishXiaohongshuNote } from './xiaohongshuService';
import { publishZhihuArticle } from './zhihuService';
import { publishDouyinVideo } from './douyinService';
import { publishToutiaoArticle } from './toutiaoService';
import { publishKuaishouVideo } from './kuaishouService';

const POLL_INTERVAL = 10_000; // 每 10 秒轮询一次
const MAX_RETRY_COUNT = 3;

let pollTimer: ReturnType<typeof setInterval> | null = null;

/**
 * 启动调度器
 */
export function startScheduler() {
  if (pollTimer) {
    logger.warn('调度器已在运行中');
    return;
  }

  logger.info(`发布任务调度器已启动，轮询间隔 ${POLL_INTERVAL / 1000}s`);

  // 立即执行一次
  processPendingTasks();

  pollTimer = setInterval(processPendingTasks, POLL_INTERVAL);
}

/**
 * 停止调度器
 */
export function stopScheduler() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
    logger.info('发布任务调度器已停止');
  }
}

/**
 * 处理到期待执行的任务
 */
async function processPendingTasks() {
  try {
    const now = new Date();

    const pendingTasks = await prisma.publishTask.findMany({
      where: {
        status: 'pending',
        scheduledTime: { lte: now },
      },
      take: 20,
    });

    if (pendingTasks.length === 0) {
      return;
    }

    logger.info(`发现 ${pendingTasks.length} 个到期任务待执行`);

    for (const task of pendingTasks) {
      try {
        await executeTask(task);
      } catch (error: any) {
        logger.error(`执行任务 ${task.id} 失败：${error.message}`);
      }
    }
  } catch (error: any) {
    logger.error(`调度器轮询失败：${error.message}`);
  }
}

/**
 * 执行单个任务
 */
async function executeTask(task: any) {
  // 标记为执行中
  await prisma.publishTask.update({
    where: { id: task.id },
    data: { status: 'processing' },
  });

  logger.info(`开始执行任务 ${task.id}：${task.platform} - ${task.title}`);

  try {
    // 根据平台调用实际发布服务
    let result: { success: boolean; error?: string; message?: string; postUrl?: string; postId?: string };

    switch (task.platform) {
      case 'xiaohongshu':
        result = await publishXiaohongshuNote({
          title: task.title,
          content: task.content,
          images: task.images ? JSON.parse(task.images) : undefined,
          tags: task.tags ? JSON.parse(task.tags) : undefined,
        });
        break;
      case 'zhihu':
        result = await publishZhihuArticle({
          title: task.title,
          content: task.content,
          topics: task.tags ? JSON.parse(task.tags) : undefined,
        });
        break;
      case 'douyin':
        if (!task.video) {
          result = { success: false, error: '抖音发布需要视频文件' };
        } else {
          result = await publishDouyinVideo({
            title: task.title,
            content: task.content,
            video: task.video,
            topics: task.tags ? JSON.parse(task.tags) : undefined,
          });
        }
        break;
      case 'toutiao':
        result = await publishToutiaoArticle({
          title: task.title,
          content: task.content,
          coverImage: task.images ? JSON.parse(task.images)[0] : undefined,
        });
        break;
      case 'kuaishou':
        if (!task.video) {
          result = { success: false, error: '快手发布需要视频文件' };
        } else {
          result = await publishKuaishouVideo({
            title: task.title,
            content: task.content,
            video: task.video,
            topics: task.tags ? JSON.parse(task.tags) : undefined,
          });
        }
        break;
      default:
        result = { success: false, error: `暂不支持平台: ${task.platform}` };
    }

    if (result.success) {
      await prisma.publishTask.update({
        where: { id: task.id },
        data: {
          status: 'completed',
          publishedAt: new Date(),
        },
      });
      logger.info(`任务 ${task.id} 发布成功`);
    } else {
      throw new Error(result.error || '发布失败');
    }
  } catch (error: any) {
    const retryCount = (task.retryCount || 0) + 1;

    if (retryCount < MAX_RETRY_COUNT) {
      const nextRetryTime = new Date(Date.now() + 30_000);
      await prisma.publishTask.update({
        where: { id: task.id },
        data: {
          status: 'pending',
          scheduledTime: nextRetryTime,
          errorMessage: error.message,
        },
      });
      logger.warn(
        `任务 ${task.id} 执行失败，第 ${retryCount} 次重试，计划时间 ${nextRetryTime.toISOString()}`,
      );
    } else {
      await prisma.publishTask.update({
        where: { id: task.id },
        data: {
          status: 'failed',
          errorMessage: `重试 ${MAX_RETRY_COUNT} 次后仍失败：${error.message}`,
        },
      });
      logger.error(`任务 ${task.id} 重试 ${MAX_RETRY_COUNT} 次后仍失败`);
    }
  }
}
