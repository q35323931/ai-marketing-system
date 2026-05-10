import { Router } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../index';
import { generateText, generateFreeText, generateImage, generateVideo, PROMPTS, getActiveBrandVoice } from '../services/aiService';
import { generateTemplatePlan, buildPlanPrompt } from '../services/contentPlanService';
import { generatePlatformContentWithPollinations } from '../services/pollinations';
import { checkLimit, recordImage } from '../utils/imageUsage';

export const generateRouter = Router();

// ==================== Original Routes ====================

// POST /api/generate/text - Generate text content
generateRouter.post('/text', async (req: AuthRequest, res) => {
  try {
    const config = await prisma.systemConfig.findUnique({ where: { key: 'dashscope_api_key' } });
    if (!config?.value) {
      return res.status(400).json({ error: 'AI API Key not configured', needSettings: true });
    }

    const { input, topic, prompt: userPrompt, targetLanguages, platform, templateId, options, userId } = req.body;
    const content = input || topic || userPrompt;
    if (!content) {
      return res.status(400).json({ error: 'input, topic, or prompt is required' });
    }

    const languages = targetLanguages || ['zh'];
    const langText = languages.join(', ');
    const systemPrompt = platform === 'social' ? PROMPTS.SOCIAL_COPY : PROMPTS.PRODUCT_COPY;

    const brandVoicePrompt = await getActiveBrandVoice(req.user!.id);

    const prompt = `Product name/description: ${content}
Target language: ${langText}
Target platform: ${platform || 'ali'}
Brand tone: ${options?.tone || 'professional'}

Requirements:
1. Must highlight core product features (at least 3)
2. Use specific scenarios and experiences
3. Highlight unique selling points
4. Include real usage scenarios
5. Use specific data or scenarios, not empty adjectives

Please generate marketing content in ${langText.includes('zh') ? 'Chinese' : langText}.${brandVoicePrompt || ''}`;

    const result = await generateText(prompt, systemPrompt);

    let generatedContent = '';
    if (result?.choices?.[0]?.message?.content) {
      generatedContent = result.choices[0].message.content;
    } else if (typeof result === 'string') {
      generatedContent = result;
    } else if (result?.content) {
      generatedContent = result.content;
    } else if (typeof result === 'object') {
      const contentField = result.content || result.text || result.title || result.introduction || result.description || result.answer;
      if (contentField) {
        generatedContent = typeof contentField === 'string' ? contentField : JSON.stringify(contentField);
      } else {
        generatedContent = JSON.stringify(result, null, 2);
      }
    }

    if (!generatedContent) {
      return res.status(500).json({ error: 'AI generation failed' });
    }

    res.json({
      content: generatedContent,
      prompt,
      platform,
      languages,
      tokensUsed: result?.usage?.total_tokens || 0,
    });
  } catch (error: any) {
    console.error('Generate text error:', error);
    res.status(500).json({ error: 'Text generation failed' });
  }
});

// POST /api/generate/image - Generate images (with daily limit check)
generateRouter.post('/image', async (req, res) => {
  try {
    const limitCheck = checkLimit(50);
    if (!limitCheck.allowed) {
      return res.status(429).json({ error: limitCheck.message, imageUsage: { used: limitCheck.used, limit: limitCheck.limit } });
    }

    const config = await prisma.systemConfig.findUnique({ where: { key: 'dashscope_api_key' } });
    if (!config?.value) {
      return res.status(400).json({ error: 'AI API Key not configured', needSettings: true });
    }

    const { prompt, contentId, size, n, userId } = req.body;
    const imagePrompt = prompt || contentId;
    if (!imagePrompt) {
      return res.status(400).json({ error: 'prompt or contentId is required' });
    }

    const imageUrls = await generateImage(imagePrompt, size, n);
    if (!imageUrls || imageUrls.length === 0) {
      return res.status(500).json({ error: 'Image generation failed' });
    }

    const newCount = recordImage(imageUrls.length);
    const updatedLimit = checkLimit(50);

    res.json({
      urls: imageUrls,
      prompt: imagePrompt,
      count: imageUrls.length,
      imageUsage: { used: newCount, limit: 50, remaining: updatedLimit.remaining, warning: updatedLimit.warning },
    });
  } catch (error: any) {
    console.error('Generate image error:', error);
    res.status(500).json({ error: 'Image generation failed' });
  }
});

// POST /api/generate/video - Generate video
generateRouter.post('/video', async (req, res) => {
  try {
    const config = await prisma.systemConfig.findUnique({ where: { key: 'dashscope_api_key' } });
    if (!config?.value) {
      return res.status(400).json({ error: 'AI API Key not configured', needSettings: true });
    }

    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'prompt is required' });
    }

    const videoUrl = await generateVideo(prompt);
    if (!videoUrl) {
      return res.status(500).json({ error: 'Video generation failed' });
    }

    res.json({ url: videoUrl, prompt });
  } catch (error: any) {
    console.error('Generate video error:', error);
    res.status(500).json({ error: 'Video generation failed' });
  }
});

// GET /api/generate - Get user's generation history
generateRouter.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const contents = await prisma.content.findMany({
      where: { userId: parseInt(userId as string, 10) },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ contents });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to fetch generation history' });
  }
});

// GET /api/generate/:id - Get single generation record
generateRouter.get('/:id', async (req, res) => {
  try {
    const content = await prisma.content.findUnique({
      where: { id: parseInt(req.params.id, 10) },
    });
    if (!content) {
      return res.status(404).json({ error: 'Record not found' });
    }
    res.json({ content });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to fetch record' });
  }
});

// ==================== Migrated Routes ====================

// Product image index
const PRODUCT_IMAGES = require('../../product-image-index.json');

// Platform format templates
const PLATFORM_FORMATS: Record<string, string> = {
  xiaohongshu: 'Please generate content in Xiaohongshu style: natural, first-person experience sharing, moderate emoji usage, 300-500 words.',
  zhihu: 'Please generate content in Zhihu style: professional, analytical, with data support, 800-1500 words.',
  toutiao: 'Please generate content in Toutiao style: informative, short paragraphs for mobile reading, 600-1000 words.',
  xianyu: 'Please generate content in Xianyu style: honest, personal seller tone, 200-400 words.',
  taobao: 'Please generate content in Taobao style: professional e-commerce detail page, 500-800 words.',
  '58tongcheng': 'Please generate content in 58.com style: practical, direct, 200-500 words.',
  douyin: 'Please generate content in Douyin style: hook in first 3 seconds, 100-200 words with interaction prompt.',
};

// POST /api/generate/copywriting - Generate platform-adapted copywriting
generateRouter.post('/copywriting', async (req: AuthRequest, res) => {
  try {
    const { platform, topic, style, surveyId } = req.body;

    if (!platform) {
      return res.status(400).json({ success: false, message: 'Please provide platform name' });
    }

    const config = await prisma.systemConfig.findUnique({ where: { key: 'dashscope_api_key' } });
    if (!config?.value) {
      return res.status(400).json({ success: false, message: 'Please configure AI API Key in settings first' });
    }

    let surveyInfo = '';
    if (surveyId) {
      const survey = await prisma.survey.findUnique({ where: { id: parseInt(surveyId) } });
      if (survey && survey.industry) {
        const industry = typeof survey.industry === 'string' ? JSON.parse(survey.industry) : survey.industry;
        surveyInfo += `\n\nProduct name: ${industry.productName || topic}\nCategory: ${industry.category || 'uncategorized'}`;
        if (industry.features) surveyInfo += `\nCore features: ${industry.features}`;
        if (industry.targetMarkets) surveyInfo += `\nTarget markets: ${Array.isArray(industry.targetMarkets) ? industry.targetMarkets.join(',') : industry.targetMarkets}`;
      }
      if (survey && survey.audience) {
        const audience = typeof survey.audience === 'string' ? JSON.parse(survey.audience) : survey.audience;
        if (audience.interests) surveyInfo += `\nUser interests: ${Array.isArray(audience.interests) ? audience.interests.join(',') : audience.interests}`;
        if (audience.decisionFactors) surveyInfo += `\nDecision factors: ${Array.isArray(audience.decisionFactors) ? audience.decisionFactors.join(',') : audience.decisionFactors}`;
      }
    }

    let formatPrompt = '';
    const userTemplate = await prisma.promptTemplate.findFirst({
      where: { userId: req.user!.id, platform, contentType: 'copywriting', isActive: true },
      orderBy: { updatedAt: 'desc' },
    });

    if (userTemplate) {
      formatPrompt = userTemplate.template;
      if (surveyInfo) {
        const nameMatch = surveyInfo.match(/Product name: (\S+)/);
        const featMatch = surveyInfo.match(/Core features: (\S+)/);
        if (nameMatch) formatPrompt = formatPrompt.replace(/\{\{productName\}\}/g, nameMatch[1]);
        if (featMatch) formatPrompt = formatPrompt.replace(/\{\{features\}\}/g, featMatch[1]);
        formatPrompt = formatPrompt.replace(/\{\{[^}]+\}\}/g, '');
      }
    } else {
      formatPrompt = PLATFORM_FORMATS[platform] || 'Please generate marketing content.';
    }

    const styleNote = style ? `\n\nAdditional requirements: ${style}` : '';
    const brandVoicePrompt = await getActiveBrandVoice(req.user!.id);

    const prompt = `${formatPrompt}${styleNote}\n\nGenerate content for: ${topic}${surveyInfo}${brandVoicePrompt || ''}`;

    if (userTemplate) {
      await prisma.promptTemplate.update({
        where: { id: userTemplate.id },
        data: { usageCount: { increment: 1 } },
      });
    }

    const content = await generateFreeText(prompt, 'You are a professional multi-platform content creator. Generate natural, non-overly-promotional content.');

    const savedContent = await prisma.contentHistory.create({
      data: {
        userId: req.user!.id,
        type: 'copywriting',
        platform,
        topic,
        style: style || null,
        content,
      },
    });

    res.json({
      success: true,
      data: { id: savedContent.id, content, platform, topic },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Content generation failed' });
  }
});

// POST /api/generate/pollinations-image - Generate image via Pollinations
generateRouter.post('/pollinations-image', async (req: AuthRequest, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ success: false, message: 'prompt cannot be empty' });
    }

    const imageUrl = await generatePlatformContentWithPollinations(prompt, prompt, 'image');
    res.json({ success: true, data: { imageUrl: imageUrl.content || imageUrl } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Image generation failed' });
  }
});

// POST /api/generate/plan - Generate content plan
generateRouter.post('/plan', async (req: AuthRequest, res) => {
  try {
    const { productName, productDesc, platforms, dailyPublishCount = 3, style = 'professional', days = 7 } = req.body;

    if (!productName || !productDesc || !platforms) {
      return res.status(400).json({ success: false, message: 'Please provide product name, description, and platforms' });
    }

    const prompt = buildPlanPrompt(productName, productDesc, platforms, dailyPublishCount, style, days);
    const plan = await generateTemplatePlan(productName, productDesc, platforms, dailyPublishCount, style, days);

    res.json({ success: true, data: plan });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Plan generation failed' });
  }
});

// GET /api/generate/history - Get content history
generateRouter.get('/history', async (req: AuthRequest, res) => {
  try {
    const { type, platform, page, pageSize } = req.query;
    const where: any = { userId: req.user!.id };

    if (type) where.type = type;
    if (platform) where.platform = platform;

    const history = await prisma.contentHistory.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: ((parseInt(page as string, 10) || 1) - 1) * (parseInt(pageSize as string, 10) || 20),
      take: parseInt(pageSize as string, 10) || 20,
    });

    const total = await prisma.contentHistory.count({ where });
    res.json({ success: true, data: history, total });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to fetch history' });
  }
});

// GET /api/generate/history/:id
generateRouter.get('/history/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const item = await prisma.contentHistory.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!item) return res.status(404).json({ success: false, message: 'Record not found' });
    res.json({ success: true, data: item });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to fetch record' });
  }
});

// DELETE /api/generate/history/:id
generateRouter.delete('/history/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const item = await prisma.contentHistory.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!item) return res.status(404).json({ success: false, message: 'Record not found' });

    await prisma.contentHistory.delete({ where: { id } });
    res.json({ success: true, message: 'Deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to delete record' });
  }
});

// PUT /api/generate/history/:id
generateRouter.put('/history/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt((req.params as { id: string }).id, 10);
    const existing = await prisma.contentHistory.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Record not found' });

    const { topic, content, style, platform } = req.body;
    const updated = await prisma.contentHistory.update({
      where: { id },
      data: {
        topic: topic || existing.topic,
        content: content || existing.content,
        style: style ?? existing.style,
        platform: platform ?? existing.platform,
      },
    });
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to update record' });
  }
});

// GET /api/generate/export - Export content
generateRouter.get('/export', async (req: AuthRequest, res) => {
  try {
    const { type, platform } = req.query;
    const where: any = { userId: req.user!.id };
    if (type) where.type = type;
    if (platform) where.platform = platform;

    const history = await prisma.contentHistory.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: history, count: history.length });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to export content' });
  }
});
