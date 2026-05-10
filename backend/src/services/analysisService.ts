/**
 * 分析服务层
 * 平台推荐算法、营销建议生成、传播量估算、营销规划生成
 * 从 ai-marketing-tauri 迁移
 */

/**
 * 平台分析数据（包含 CPM、互动率等营销指标）
 */
const platformAnalytics: Record<
  string,
  {
    name: string;
    minFollowers: number;
    maxFollowers: number;
    bestIndustries: string[];
    contentTypes: string[];
    avgCPM: number;
    engagementRate: number;
    description: string;
  }
> = {
  xiaohongshu: {
    name: '小红书',
    minFollowers: 0,
    maxFollowers: 50000,
    bestIndustries: ['ecommerce', 'retail', 'hospitality', 'media'],
    contentTypes: ['图文', '短视频', '直播'],
    avgCPM: 15,
    engagementRate: 0.08,
    description: '适合美妆、时尚、生活方式类产品，用户以年轻女性为主',
  },
  zhihu: {
    name: '知乎',
    minFollowers: 0,
    maxFollowers: 100000,
    bestIndustries: ['technology', 'finance', 'education', 'healthcare'],
    contentTypes: ['问答', '文章', '专栏'],
    avgCPM: 25,
    engagementRate: 0.05,
    description: '适合知识密集型产品，用户学历和收入较高',
  },
  toutiao: {
    name: '今日头条',
    minFollowers: 0,
    maxFollowers: 500000,
    bestIndustries: ['ecommerce', 'retail', 'manufacturing', 'realestate'],
    contentTypes: ['资讯', '视频', '微头条'],
    avgCPM: 8,
    engagementRate: 0.03,
    description: '流量大，适合大众消费品和本地服务',
  },
  wechat: {
    name: '微信公众号',
    minFollowers: 100,
    maxFollowers: 1000000,
    bestIndustries: ['technology', 'finance', 'education', 'healthcare', 'media'],
    contentTypes: ['推文', '视频号', '小程序'],
    avgCPM: 30,
    engagementRate: 0.04,
    description: '适合深度内容和私域运营，用户粘性高',
  },
  douyin: {
    name: '抖音',
    minFollowers: 0,
    maxFollowers: 1000000,
    bestIndustries: ['ecommerce', 'retail', 'hospitality', 'media', 'manufacturing'],
    contentTypes: ['短视频', '直播', '图文'],
    avgCPM: 20,
    engagementRate: 0.06,
    description: '短视频平台，适合视觉冲击力强的产品',
  },
  bilibili: {
    name: 'B 站',
    minFollowers: 0,
    maxFollowers: 200000,
    bestIndustries: ['technology', 'education', 'media', 'ecommerce'],
    contentTypes: ['长视频', '短视频', '直播'],
    avgCPM: 18,
    engagementRate: 0.12,
    description: 'Z 世代聚集地，适合二次元、科技、教育类内容',
  },
};

/**
 * 计算各平台适配度评分
 */
export function calculatePlatformScores(
  industry: string,
  goals: string[],
  monthlyBudget: number,
  existingPlatformData: any[] = [],
) {
  return Object.entries(platformAnalytics)
    .map(([key, platform]) => {
      let score = 50;

      // 行业匹配度 (+30)
      if (platform.bestIndustries.includes(industry)) {
        score += 30;
      }

      // 预算匹配度 (+20)
      const budgetLevel = monthlyBudget / 10000;
      if (budgetLevel >= platform.avgCPM) {
        score += 20;
      } else if (budgetLevel >= platform.avgCPM / 2) {
        score += 10;
      }

      // 目标匹配度 (+20)
      if (goals.includes('brand') && platform.avgCPM < 20) {
        score += 10;
      }
      if (goals.includes('leads') && platform.engagementRate > 0.05) {
        score += 10;
      }
      if (goals.includes('sales') && ['xiaohongshu', 'douyin', 'toutiao'].includes(key)) {
        score += 15;
      }
      if (goals.includes('engagement') && platform.engagementRate > 0.08) {
        score += 10;
      }

      // 现有粉丝基础 (+10)
      const existingData = existingPlatformData.find((p) => p.platform === key);
      if (existingData && existingData.followers > 0) {
        score += Math.min(10, existingData.followers / 1000);
      }

      return {
        platform: key,
        name: platform.name,
        score: Math.min(100, Math.round(score)),
        description: platform.description,
        bestIndustries: platform.bestIndustries,
        contentTypes: platform.contentTypes,
        avgCPM: platform.avgCPM,
        engagementRate: platform.engagementRate,
        recommendation:
          score >= 80
            ? '强烈推荐'
            : score >= 60
              ? '推荐'
              : score >= 40
                ? '可考虑'
                : '不推荐',
      };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * 获取平台分析数据列表
 */
export function getPlatformAnalyticsList() {
  return Object.entries(platformAnalytics).map(([key, data]) => ({
    key,
    ...data,
  }));
}

/**
 * 生成营销建议
 */
export function generateSuggestions(
  topPlatforms: any[],
  industry: string,
  goals: string[],
  products: any[],
) {
  const suggestions: any[] = [];

  if (topPlatforms.length > 0) {
    suggestions.push({
      type: 'platform',
      title: '平台选择建议',
      content: `根据您的行业特点（${industry}），建议优先布局 ${topPlatforms.map((p) => p.name).join('、')}。${topPlatforms[0].description}`,
      priority: 'high',
    });
  }

  const contentTypes = [...new Set(topPlatforms.flatMap((p) => p.contentTypes))];
  suggestions.push({
    type: 'content',
    title: '内容形式建议',
    content: `建议采用 ${contentTypes.join('、')} 等内容形式，多样化触达目标用户。`,
    priority: 'medium',
  });

  if (products.length > 0) {
    const productNames = products.map((p) => p.name).join('、');
    suggestions.push({
      type: 'product',
      title: '产品推广建议',
      content: `针对您的产品（${productNames}），建议突出 USP（独特卖点），强调与竞品的差异化优势。`,
      priority: 'high',
    });
  }

  if (goals.includes('brand')) {
    suggestions.push({
      type: 'goal',
      title: '品牌曝光建议',
      content:
        '建议通过 KOL 合作、话题营销等方式提升品牌知名度，保持每周 3-5 次的内容更新频率。',
      priority: 'medium',
    });
  }
  if (goals.includes('leads')) {
    suggestions.push({
      type: 'goal',
      title: '线索获取建议',
      content:
        '建议在内容中植入引流钩子（如免费资料、限时优惠），引导用户私信或添加微信。',
      priority: 'high',
    });
  }
  if (goals.includes('sales')) {
    suggestions.push({
      type: 'goal',
      title: '销售转化建议',
      content:
        '建议设置明确的 CTA（行动号召），使用限时折扣、满减优惠等促销手段促进转化。',
      priority: 'high',
    });
  }

  return suggestions;
}

/**
 * 估算传播量
 */
export function calculateEstimatedReach(
  topPlatforms: any[],
  monthlyBudget: number,
) {
  const totalReach = topPlatforms.reduce((sum, p) => {
    const reach = (monthlyBudget / p.avgCPM) * 1000 * (1 + p.engagementRate);
    return sum + reach;
  }, 0);

  const totalFollowers = topPlatforms.reduce((sum) => sum + 5000, 0);

  return {
    monthlyViews: Math.round(totalReach),
    monthlyEngagements: Math.round(totalReach * 0.05),
    potentialFollowers: Math.round(totalFollowers * 0.1),
    estimatedROI:
      monthlyBudget > 0
        ? Math.round(((totalReach * 0.01) / monthlyBudget) * 100) / 100
        : 0,
  };
}

/**
 * 生成短期计划（3-7 天）
 */
export function generateShortTermPlan(survey: any, topPlatforms: any[]) {
  return {
    title: '短期计划（3-7 天）',
    duration: '3-7 天',
    goals: [
      '完成账号搭建和基础内容填充',
      '熟悉平台规则和内容风格',
      '测试不同类型内容的数据表现',
    ],
    tasks: [
      {
        day: 1,
        title: '账号搭建',
        description: `在 ${topPlatforms[0]?.name || '小红书'} 等平台完成企业账号注册，完善头像、简介、背景图等`,
        status: 'pending',
      },
      {
        day: 2,
        title: '竞品调研',
        description:
          '收集 3-5 个同领域头部账号，分析其内容风格、发布频率、互动方式',
        status: 'pending',
      },
      {
        day: 3,
        title: '内容储备',
        description: '准备 5-10 篇备选内容，包括图文/视频素材',
        status: 'pending',
      },
      {
        day: '4-5',
        title: '内容发布测试',
        description: '发布 2-3 篇不同类型的内容，测试用户反应',
        status: 'pending',
      },
      {
        day: '6-7',
        title: '数据分析优化',
        description: '根据数据反馈调整内容方向，确定后续内容策略',
        status: 'pending',
      },
    ],
    kpis: {
      posts: 5,
      views: 1000,
      followers: 50,
      engagements: 100,
    },
  };
}

/**
 * 生成中期计划（15-30 天）
 */
export function generateMidTermPlan(survey: any, topPlatforms: any[]) {
  return {
    title: '中期计划（15-30 天）',
    duration: '15-30 天',
    goals: ['建立稳定的内容更新节奏', '积累首批忠实粉丝', '探索商业化变现路径'],
    tasks: [
      {
        week: 1,
        title: '内容系列化',
        description: '打造 1-2 个固定栏目，形成内容辨识度',
        status: 'pending',
      },
      {
        week: 2,
        title: '互动运营',
        description: '积极回复评论私信，建立粉丝社群，提升用户粘性',
        status: 'pending',
      },
      {
        week: 3,
        title: '跨界合作',
        description: '联系 2-3 个同量级账号进行互推或联合内容创作',
        status: 'pending',
      },
      {
        week: 4,
        title: '转化测试',
        description: '尝试植入产品链接或引流到私域，测试转化率',
        status: 'pending',
      },
    ],
    kpis: {
      posts: 20,
      views: 10000,
      followers: 500,
      engagements: 1000,
      leads: 50,
    },
  };
}

/**
 * 生成长期计划（30-90 天）
 */
export function generateLongTermPlan(survey: any, topPlatforms: any[]) {
  return {
    title: '长期计划（30-90 天）',
    duration: '30-90 天',
    goals: [
      '成为垂直领域有影响力的账号',
      '建立稳定的获客和转化渠道',
      '形成可复制的运营方法论',
    ],
    tasks: [
      {
        month: 1,
        title: '规模化内容生产',
        description: '建立内容库，保持日更或隔日更的频率',
        status: 'pending',
      },
      {
        month: 2,
        title: 'KOL 合作',
        description: '与头部账号或 KOL 合作，扩大品牌曝光',
        status: 'pending',
      },
      {
        month: 3,
        title: '多平台布局',
        description: '将成功的内容模式复制到其他平台，形成矩阵',
        status: 'pending',
      },
    ],
    kpis: {
      posts: 60,
      views: 100000,
      followers: 5000,
      engagements: 10000,
      leads: 500,
      revenue: survey.monthlyBudget ? survey.monthlyBudget * 3 : 10000,
    },
  };
}
