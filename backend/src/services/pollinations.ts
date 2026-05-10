/**
 * Pollinations AI API 服务
 * 文本生成：https://text.pollinations.ai/{prompt}
 * 图片生成：https://image.pollinations.ai/prompt/{prompt}
 * 免费使用，无需 API Key
 * 从 ai-marketing-tauri 迁移
 */

import { logger } from '../utils/logger';

/** 平台内容配置（内联，避免依赖 constants 文件） */
const PLATFORM_CONTENT_CONFIG: Record<string, {
  name: string;
  styleGuide: string;
  formatRequirements: string;
  tagFormat: string;
  maxChars: string;
}> = {
  xiaohongshu: {
    name: '小红书',
    styleGuide: '种草口吻，强调使用体验，大量使用 emoji，段落简短',
    formatRequirements: '- 标题 15-20 字，包含 emoji；正文 800-1000 字，多用 emoji（✨💖🔥）；标签 10-15 个',
    tagFormat: '#标签 空格分隔',
    maxChars: '800-1000',
  },
  zhihu: {
    name: '知乎',
    styleGuide: '专业分析，客观评价，逻辑清晰，数据支撑',
    formatRequirements: '- 标题 20-30 字，问题形式；正文 1500-2000 字，深度分析；标签 3-5 个',
    tagFormat: '#话题标签',
    maxChars: '1500-2000',
  },
  toutiao: {
    name: '今日头条',
    styleGuide: '新闻资讯风格，通俗易懂，信息量大',
    formatRequirements: '- 标题 25-30 字；正文 1500-2000 字；标签 5-8 个热点话题',
    tagFormat: '#话题',
    maxChars: '1500-2000',
  },
  wechat: {
    name: '微信公众号',
    styleGuide: '专业且有温度，深度分析，长文风格',
    formatRequirements: '- 标题 20-25 字，吸引点击；正文 2000-3000 字；标签 3-5 个关键词',
    tagFormat: '关键词',
    maxChars: '2000-3000',
  },
  douyin: {
    name: '抖音',
    styleGuide: '节奏快，前 3 秒抓人，口语化',
    formatRequirements: '- 标题 10-15 字，制造悬念；正文 200-300 字口语化；标签 5-8 个',
    tagFormat: '#话题',
    maxChars: '200-300',
  },
  bilibili: {
    name: 'B 站',
    styleGuide: '年轻化，有梗，二次元或科技感',
    formatRequirements: '- 标题 20-30 字；正文 500-800 字，UP 主口吻；标签 8-12 个',
    tagFormat: '#分区标签',
    maxChars: '500-800',
  },
};

/**
 * 调用 Pollinations 文本 API
 * 使用 POST 请求（支持长文本）
 */
export async function callPollinationsText(prompt: string): Promise<string> {
  try {
    logger.debug('[Pollinations] 开始调用文本 API，prompt 长度:', prompt.length);

    const response = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: prompt }],
        seed: Math.floor(Math.random() * 1000000),
      }),
    });

    logger.debug('[Pollinations] 响应状态:', response.status);

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`Pollinations API 请求失败 (${response.status}): ${errorText}`);
    }

    const text = await response.text();
    logger.debug('[Pollinations] 响应长度:', text.length);
    return text.trim();
  } catch (error: any) {
    logger.error('[Pollinations] 文本生成失败:', error.message);
    throw new Error(`AI 生成失败：${error.message}`);
  }
}

/**
 * 调用 Pollinations 图片 API
 */
export async function callPollinationsImage(
  prompt: string,
  options?: {
    width?: number;
    height?: number;
    seed?: number;
    model?: 'flux' | 'sdxl';
  },
): Promise<string> {
  try {
    const {
      width = 1024,
      height = 1024,
      seed = Math.floor(Math.random() * 1000000),
      model = 'flux',
    } = options || {};

    const encodedPrompt = encodeURIComponent(prompt);
    let imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}`;

    const params = new URLSearchParams({
      width: width.toString(),
      height: height.toString(),
      seed: seed.toString(),
      model,
      nologo: 'true',
    });

    imageUrl += `?${params.toString()}`;
    return imageUrl;
  } catch (error: any) {
    logger.error('Pollinations 图片生成失败:', error.message);
    throw new Error(`AI 生图失败：${error.message}`);
  }
}

/**
 * 使用 Pollinations 生成平台适配内容
 */
export async function generatePlatformContentWithPollinations(
  content: string,
  title: string,
  platform: string,
): Promise<{
  title: string;
  content: string;
  tags: string[];
}> {
  const config = PLATFORM_CONTENT_CONFIG[platform] || PLATFORM_CONTENT_CONFIG.xiaohongshu;

  const prompt = `你是一位顶级的${config.name}内容创作者和运营专家，深耕${config.name}平台多年。你的内容经常在${config.name}上获得10万+阅读。

## 任务
请根据以下原始素材，为${config.name}平台重新创作一篇高质量内容。

## 原始素材
标题：${title}
正文：${content}

## ${config.name}平台专属创作规范
${config.styleGuide}

格式要求：
${config.formatRequirements}

标签格式：${config.tagFormat}

## 创作要点
1. **彻底重写**：不要简单改写！用${config.name}用户的语言重新创作
2. **平台调性**：标题要抓人眼球，开头前3行必须抓住注意力
3. **内容深度**：有独特观点和价值，不能是流水账
4. **字数**：${config.maxChars}字左右

## 输出格式
请严格按以下格式输出：

标题：[这里写标题]
正文：[这里写正文内容]
标签：[标签1] [标签2] [标签3]`;

  try {
    const aiResponse = await callPollinationsText(prompt);
    logger.debug(`[Pollinations] ${config.name} 原始响应长度:`, aiResponse.length);

    // 尝试解析 JSON（模型可能返回完整消息对象）
    try {
      const parsed = JSON.parse(aiResponse);
      logger.debug(`[Pollinations] ${config.name} 解析为 JSON 对象:`, Object.keys(parsed));

      if (parsed.content && typeof parsed.content === 'string') {
        const actualContent = parsed.content;
        const titleMatch = actualContent.match(/标题[:：]\s*(.+)/);
        const bodyMatch = actualContent.match(/正文[:：]\s*([\s\S]*?)(?:标签[:：]|$)/);
        const tagMatch = actualContent.match(/标签[:：]\s*(.+)/);

        return {
          title: titleMatch ? titleMatch[1].trim() : title,
          content: bodyMatch ? bodyMatch[1].trim() : actualContent,
          tags: tagMatch
            ? tagMatch[1].trim().split(/[\s,，]+/).filter(Boolean)
            : ['#内容分享'],
        };
      }

      if (parsed.title && parsed.content) {
        return {
          title: parsed.title,
          content: parsed.content,
          tags: Array.isArray(parsed.tags) ? parsed.tags : ['#内容分享'],
        };
      }
    } catch {
      logger.debug(`[Pollinations] ${config.name} 响应不是 JSON，按文本解析`);
    }

    // 文本格式解析
    const titleMatch = aiResponse.match(/标题[:：]\s*(.+)/);
    const bodyMatch = aiResponse.match(/正文[:：]\s*([\s\S]*?)(?:标签[:：]|$)/);
    const tagMatch = aiResponse.match(/标签[:：]\s*(.+)/);

    return {
      title: titleMatch ? titleMatch[1].trim() : title,
      content: bodyMatch ? bodyMatch[1].trim() : aiResponse,
      tags: tagMatch
        ? tagMatch[1].trim().split(/[\s,，]+/).filter(Boolean)
        : ['#内容分享'],
    };
  } catch (error: any) {
    logger.error(`${config.name}内容生成失败:`, error.message);
    throw error;
  }
}
