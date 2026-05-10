import { Router } from 'express';
import { AuthRequest } from '../middleware/auth';
import { generateFreeText, getActiveBrandVoice } from '../services/aiService';

export const contentRemixRouter = Router();

// 各平台格式模板
const PLATFORM_TEMPLATES: Record<string, string> = {
  xiaohongshu: `请将以下内容改写为小红书发帖风格：
1. 标题15字以内，用感叹号/问号吸引注意
2. 正文300-500字，像真人分享体验，用第一人称
3. 大量使用emoji（每段至少1-2个）
4. 用"种草"、"绝了"、"太好用了"等口语化表达
5. 结尾带3-5个#话题标签
6. 段落短（2-3行一段）`,
  zhihu: `请将以下内容改写为知乎专业评测风格：
1. 标题可以带数据/对比，专业感强
2. 正文800-1500字，专业评测语气
3. 分段落论述，引用具体参数
4. 有竞品对比分析
5. 有真实使用体验描述
6. 结尾有购买建议/总结`,
  toutiao: `请将以下内容改写为今日头条资讯风格：
1. 标题像爆款："刚刚！/重磅/没想到"开头
2. 正文600-1000字，短句短段，适合手机阅读
3. 多用感叹号和情绪化表达
4. 突出价格和性价比
5. 有网友评论/评论区氛围描写`,
  douyin: `请将以下内容改写为抖音短视频文案：
1. 前3秒有钩子（"你敢信？/注意看/万万没想到"）
2. 全文100-200字，适合60秒短视频配音
3. 结尾有互动引导
4. 带3-5个#话题标签`,
  xianyu: `请将以下内容改写为闲鱼个人卖家风格：
1. 标题：【成色】品牌型号 核心卖点 价格关键词
2. 正文200-400字，像个人车主描述
3. 语气真诚朴实，不要太营销
4. 结尾写价格/交易方式`,
  taobao: `请将以下内容改写为淘宝电商详情页风格：
1. 标题：品牌+型号+核心卖点词（15-30字）
2. 正文500-800字
3. 结构：【产品亮点】【适用场景】【规格参数】【购车权益】
4. 语言专业但不空洞，用数据和场景说话
5. 结尾有明确的购买引导`,
  '58tongcheng': `请将以下内容改写为58同城发布风格：
1. 标题：品牌型号 年份 里程 颜色 价格关键词
2. 正文200-500字
3. 结构：【基本信息】【车况描述】【亮点介绍】【看车信息】
4. 语言务实直接，像车商或车主描述`,
};

// POST /api/content-remix - 一键内容复用
contentRemixRouter.post('/', async (req: AuthRequest, res) => {
  try {
    const { sourceContent, platforms, productName, additionalInfo } = req.body as any;

    if (!sourceContent) {
      return res.status(400).json({ success: false, message: 'sourceContent 为必填项' });
    }

    const targetPlatforms = platforms || Object.keys(PLATFORM_TEMPLATES);
    const results: any[] = [];

    // 获取品牌语气
    const brandVoicePrompt = await getActiveBrandVoice(req.user!.id);

    // 串行生成（避免并发过多）
    for (const platform of targetPlatforms) {
      const template = PLATFORM_TEMPLATES[platform];
      if (!template) continue;

      try {
        let prompt = `${template}\n\n原始内容：\n${sourceContent}`;
        if (productName) prompt += `\n\n产品名称：${productName}`;
        if (additionalInfo) prompt += `\n\n补充信息：${additionalInfo}`;
        if (brandVoicePrompt) prompt += brandVoicePrompt;

        const content = await generateFreeText(prompt, '你是一个专业的多平台内容创作者。请直接输出内容，不需要 JSON 格式，不要输出思考过程。');

        results.push({
          platform,
          content,
          length: content.length,
          status: 'success',
        });
      } catch (error: any) {
        results.push({
          platform,
          content: '',
          length: 0,
          status: 'failed',
          error: error.message,
        });
      }
    }

    res.json({
      success: true,
      data: {
        sourceContent: sourceContent.substring(0, 100) + '...',
        sourceLength: sourceContent.length,
        platforms: results.length,
        results,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/content-remix/preview - 预览（只生成指定平台）
contentRemixRouter.post('/preview', async (req: AuthRequest, res) => {
  try {
    const { sourceContent, platform, productName, additionalInfo } = req.body as any;

    if (!sourceContent || !platform) {
      return res.status(400).json({ success: false, message: 'sourceContent 和 platform 为必填项' });
    }

    const template = PLATFORM_TEMPLATES[platform];
    if (!template) {
      return res.status(400).json({ success: false, message: `不支持的平台: ${platform}` });
    }

    let prompt = `${template}\n\n原始内容：\n${sourceContent}`;
    if (productName) prompt += `\n产品名称：${productName}`;
    if (additionalInfo) prompt += `\n补充信息：${additionalInfo}`;

    const content = await generateFreeText(prompt, '你是一个专业的多平台内容创作者。请直接输出内容，不需要 JSON 格式。');

    res.json({
      success: true,
      data: {
        platform,
        content,
        length: content.length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});
