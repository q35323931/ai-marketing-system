import { Router } from 'express';
import { prisma } from '../index';
import { generateText, PROMPTS } from '../services/aiService';

export const analysisRouter = Router();

// POST /api/analysis - 生成差距分析报告
analysisRouter.post('/', async (req, res) => {
  try {
    // 检查 API Key 是否已配置
    const config = await prisma.systemConfig.findUnique({ where: { key: 'dashscope_api_key' } });
    if (!config?.value) {
      return res.status(400).json({ error: 'AI API Key 未配置，请前往「系统设置」页面配置', needSettings: true });
    }

    const { surveyId } = req.body;

    if (!surveyId) {
      return res.status(400).json({ error: 'surveyId is required' });
    }

    // 获取调研数据
    const survey = await prisma.survey.findUnique({
      where: { id: parseInt(surveyId) }
    });

    if (!survey) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    // 构建分析 Prompt
    const prompt = `请分析以下用户营销能力调研数据，输出差距分析报告。

调研数据：
- 行业信息：${survey.industry}
- 目标人群：${survey.audience}
- 营销手段：${survey.marketing}
- 营销数据：${survey.data || '未提供'}
- 素材现状：${survey.assets || '未提供'}

请输出 JSON 格式：
{
  "overall_score": 0-100,
  "overall_level": "入门级/成长期/成熟期/专业级",
  "dimensions": [
    {
      "name": "维度名称",
      "score": 0-100,
      "level": "薄弱/中等/良好/优秀",
      "gaps": ["差距1", "差距2"],
      "recommendations": ["建议1", "建议2"],
      "priority": "高/中/低"
    }
  ],
  "top_3_actions": [
    { "rank": 1, "action": "行动内容", "priority": "紧急/高/中" }
  ]
}`;

    // 调用 AI 生成分析
    const analysis = await generateText(prompt, PROMPTS.GAP_ANALYSIS);

    // 保存到数据库（upsert 避免唯一约束冲突）
    const savedAnalysis = await prisma.analysis.upsert({
      where: { surveyId: parseInt(surveyId) },
      update: {
        overallScore: analysis.overall_score || 0,
        dimensionScores: JSON.stringify(analysis.dimensions || []),
        gaps: JSON.stringify(analysis.dimensions?.flatMap((d: any) => d.gaps) || []),
        recommendations: JSON.stringify(analysis.top_3_actions || [])
      },
      create: {
        surveyId: parseInt(surveyId),
        overallScore: analysis.overall_score || 0,
        dimensionScores: JSON.stringify(analysis.dimensions || []),
        gaps: JSON.stringify(analysis.dimensions?.flatMap((d: any) => d.gaps) || []),
        recommendations: JSON.stringify(analysis.top_3_actions || [])
      }
    });

    res.json({
      success: true,
      data: {
        ...analysis,
        id: savedAnalysis.id,
        generatedAt: savedAnalysis.generatedAt
      }
    });
  } catch (error: any) {
    console.error('Analysis error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/analysis/:surveyId - 获取分析报告
analysisRouter.get('/:surveyId', async (req, res) => {
  try {
    const analysis = await prisma.analysis.findUnique({
      where: { surveyId: parseInt(req.params.surveyId) }
    });

    if (!analysis) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    res.json({
      success: true,
      data: {
        id: analysis.id,
        overallScore: analysis.overallScore,
        dimensions: JSON.parse(analysis.dimensionScores),
        gaps: JSON.parse(analysis.gaps),
        recommendations: JSON.parse(analysis.recommendations),
        generatedAt: analysis.generatedAt
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
