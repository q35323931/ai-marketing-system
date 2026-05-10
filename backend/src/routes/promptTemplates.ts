import { Router } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';
import { generateFreeText } from '../services/aiService';

export const promptRouter = Router();

// GET /api/prompts - 获取用户的 prompt 模板列表
promptRouter.get('/', async (req: AuthRequest, res) => {
  try {
    const { platform, contentType, isDefault } = req.query;
    const where: any = { userId: req.user!.id };

    if (platform) where.platform = platform as string;
    if (contentType) where.contentType = contentType as string;
    if (isDefault !== undefined) where.isDefault = isDefault === 'true';

    const templates = await prisma.promptTemplate.findMany({
      where,
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
    });

    res.json({ success: true, data: templates });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// GET /api/prompts/:id - 获取单个模板
promptRouter.get('/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const template = await prisma.promptTemplate.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!template) return res.status(404).json({ success: false, message: '模板不存在' });
    res.json({ success: true, data: template });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/prompts - 创建模板
promptRouter.post('/', async (req: AuthRequest, res) => {
  try {
    const { name, platform, contentType, template, variables, description, isDefault } = req.body;

    if (!name || !platform || !contentType || !template) {
      return res.status(400).json({ success: false, message: '名称、平台、内容类型和模板内容为必填' });
    }

    const newTemplate = await prisma.promptTemplate.create({
      data: {
        userId: req.user!.id,
        name,
        platform,
        contentType,
        template,
        variables: variables ? JSON.stringify(variables) : null,
        description: description || null,
        isDefault: isDefault || false,
      },
    });

    res.json({ success: true, data: newTemplate });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// PUT /api/prompts/:id - 更新模板
promptRouter.put('/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const existing = await prisma.promptTemplate.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '模板不存在' });

    const { name, platform, contentType, template, variables, description, isActive } = req.body;

    const updated = await prisma.promptTemplate.update({
      where: { id },
      data: {
        name: name ?? existing.name,
        platform: platform ?? existing.platform,
        contentType: contentType ?? existing.contentType,
        template: template ?? existing.template,
        variables: variables !== undefined ? (variables ? JSON.stringify(variables) : null) : existing.variables,
        description: description !== undefined ? description : existing.description,
        isActive: isActive !== undefined ? isActive : existing.isActive,
        version: existing.version + 1,
      },
    });

    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// DELETE /api/prompts/:id - 删除模板
promptRouter.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const existing = await prisma.promptTemplate.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: '模板不存在' });
    if (existing.isDefault) return res.status(400).json({ success: false, message: '不能删除系统默认模板' });

    await prisma.promptTemplate.delete({ where: { id } });
    res.json({ success: true, message: '删除成功' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/prompts/seed - 初始化默认模板
promptRouter.post('/seed', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const existing = await prisma.promptTemplate.count({ where: { userId, isDefault: true } });
    if (existing > 0) {
      return res.json({ success: true, message: '默认模板已存在' });
    }

    const defaults = getDefaultTemplates(userId);
    const created = await prisma.promptTemplate.createMany({
      data: defaults,
    });

    res.json({ success: true, message: `已创建 ${created.count} 个默认模板`, count: created.count });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Operation failed' });
  }
});

// POST /api/prompts/:id/test - 测试模板
promptRouter.post('/:id/test', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const { variables } = req.body;

    if (!variables || typeof variables !== 'object') {
      return res.status(400).json({ success: false, message: '需要提供 variables 参数' });
    }

    const template = await prisma.promptTemplate.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!template) return res.status(404).json({ success: false, message: '模板不存在' });

    // 替换模板变量
    let rendered = template.template as string;
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      rendered = rendered.replace(regex, String(value || ''));
    });

    // 调用 AI 生成内容
    const generatedContent = await generateFreeText(rendered);

    res.json({
      success: true,
      data: {
        renderedTemplate: rendered,
        generatedContent,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || '测试失败' });
  }
});

// POST /api/prompts/:id/generate-multi - 一键多平台生成
promptRouter.post('/:id/generate-multi', async (req: AuthRequest, res) => {
  try {
    const sourceId = parseInt(req.params.id as string);
    const { variables, platforms } = req.body;

    if (!variables || typeof variables !== 'object') {
      return res.status(400).json({ success: false, message: '需要提供 variables 参数' });
    }
    if (!platforms || !Array.isArray(platforms) || platforms.length === 0) {
      return res.status(400).json({ success: false, message: '需要提供 platforms 参数' });
    }

    // 查找源模板
    const sourceTemplate = await prisma.promptTemplate.findFirst({
      where: { id: sourceId, userId: req.user!.id },
    });
    if (!sourceTemplate) return res.status(404).json({ success: false, message: '模板不存在' });

    // 查找用户在目标平台的模板
    const results: Array<{ platform: string; content: string; status: string; error?: string }> = [];

    for (const platform of platforms) {
      // 查找该平台的模板（优先找同 contentType 的）
      const platformTemplate = await prisma.promptTemplate.findFirst({
        where: { userId: req.user!.id, platform, isActive: true },
        orderBy: { isDefault: 'desc' },
      });

      if (!platformTemplate) {
        results.push({ platform, content: '', status: 'error', error: `未找到 ${platform} 平台的模板` });
        continue;
      }

      try {
        // 替换变量
        let rendered = platformTemplate.template as string;
        Object.entries(variables).forEach(([key, value]) => {
          const regex = new RegExp(`{{${key}}}`, 'g');
          rendered = rendered.replace(regex, String(value || ''));
        });

        // 调用 AI 生成
        const content = await generateFreeText(rendered);
        results.push({ platform, content, status: 'success' });
      } catch (e: any) {
        results.push({ platform, content: '', status: 'error', error: e.message });
      }
    }

    res.json({ success: true, data: results });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || '生成失败' });
  }
});

// ============================================
// 默认 Prompt 模板
// ============================================
function getDefaultTemplates(userId: number) {
  return [
    {
      userId,
      name: '小红书种草文案',
      platform: 'xiaohongshu',
      contentType: 'copywriting',
      template: `请用小红书真实发帖风格，为以下产品生成内容：

【产品基本信息】
产品名称：{{productName}}
产品类目：{{category}}
核心功能：{{features}}
目标用户：{{audience}}
用户痛点：{{painPoints}}

【风格要求】
1. 标题自然有吸引力，15字以内
2. 正文像真人真实体验分享，用第一人称
3. 适度使用emoji，不要堆满
4. 口语化但不矫情，像朋友间的推荐
5. 结尾带3-5个#话题标签
6. 全文300-500字，段落短（2-3行一段）
7. 禁止：连续多个感叹号、过度营销词汇、"封神"/"救命"等夸张用语`,
      variables: JSON.stringify([
        { name: 'productName', label: '产品名称', required: true },
        { name: 'category', label: '产品类目', required: false },
        { name: 'features', label: '核心功能', required: true },
        { name: 'audience', label: '目标用户', required: false },
        { name: 'painPoints', label: '用户痛点', required: false },
      ]),
      description: '小红书平台种草文案模板，真实自然风格',
      isDefault: true,
    },
    {
      userId,
      name: '抖音短视频文案',
      platform: 'douyin',
      contentType: 'copywriting',
      template: `请用抖音短视频文案风格，为以下产品生成内容：

【产品基本信息】
产品名称：{{productName}}
核心卖点：{{features}}
目标用户：{{audience}}

【风格要求】
1. 前3秒有钩子（"你敢信？/注意看/万万没想到"）
2. 全文100-200字，适合60秒短视频配音
3. 结尾有互动引导
4. 带3-5个#话题标签`,
      variables: JSON.stringify([
        { name: 'productName', label: '产品名称', required: true },
        { name: 'features', label: '核心卖点', required: true },
        { name: 'audience', label: '目标用户', required: false },
      ]),
      description: '抖音短视频文案模板，含钩子和互动引导',
      isDefault: true,
    },
    {
      userId,
      name: '知乎专业评测',
      platform: 'zhihu',
      contentType: 'copywriting',
      template: `请用知乎专业文章风格，为以下产品生成内容：

【产品基本信息】
产品名称：{{productName}}
产品类目：{{category}}
核心功能：{{features}}
竞品对比：{{competitors}}

【风格要求】
1. 标题有深度，可以带数据/对比/疑问
2. 正文用专业但易懂的语气，有分析有观点
3. 分段落论述，有逻辑层次
4. 引用具体参数或数据支撑观点
5. 有竞品对比或场景分析
6. 结尾有总结或建议
7. 全文800-1500字`,
      variables: JSON.stringify([
        { name: 'productName', label: '产品名称', required: true },
        { name: 'category', label: '产品类目', required: false },
        { name: 'features', label: '核心功能', required: true },
        { name: 'competitors', label: '竞品对比', required: false },
      ]),
      description: '知乎专业评测文章模板',
      isDefault: true,
    },
    {
      userId,
      name: '今日头条资讯',
      platform: 'toutiao',
      contentType: 'copywriting',
      template: `请用今日头条资讯风格，为以下产品生成内容：

【产品基本信息】
产品名称：{{productName}}
核心卖点：{{features}}
价格优势：{{priceInfo}}

【风格要求】
1. 标题有信息量，吸引人但不夸张
2. 正文短句短段，适合手机阅读
3. 适度使用情绪化表达
4. 突出核心卖点和性价比
5. 全文600-1000字`,
      variables: JSON.stringify([
        { name: 'productName', label: '产品名称', required: true },
        { name: 'features', label: '核心卖点', required: true },
        { name: 'priceInfo', label: '价格优势', required: false },
      ]),
      description: '今日头条资讯文章模板',
      isDefault: true,
    },
    {
      userId,
      name: 'AI 配图生成',
      platform: 'general',
      contentType: 'image',
      template: `Generate a high-quality product image for: {{productName}}

Style: {{style}}
Scene: {{scene}}
Color scheme: {{colorScheme}}

Requirements:
- Clean, professional product photography style
- Natural lighting, realistic shadows
- Show the product in a real-life usage scenario
- No text overlays or watermarks
- Aspect ratio: 3:4 (for social media)`,
      variables: JSON.stringify([
        { name: 'productName', label: '产品名称', required: true },
        { name: 'style', label: '风格', required: false },
        { name: 'scene', label: '场景', required: false },
        { name: 'colorScheme', label: '配色方案', required: false },
      ]),
      description: 'AI 配图生成 prompt 模板',
      isDefault: true,
    },
  ];
}
