/**
 * 内容计划生成服务
 * 包含模板生成逻辑（AI 失败时的备用方案）
 * 从 ai-marketing-tauri 迁移
 */

/** 平台最佳发布时间 */
const PLATFORM_BEST_TIMES: Record<string, string[]> = {
  xiaohongshu: ['08:00', '12:00', '18:00', '21:00'],
  zhihu: ['09:00', '13:00', '20:00'],
  toutiao: ['07:00', '12:00', '18:00'],
  wechat: ['08:00', '12:00', '20:00'],
  douyin: ['07:00', '12:00', '19:00', '22:00'],
  bilibili: ['10:00', '14:00', '18:00', '21:00'],
};

/** 平台名称映射 */
const PLATFORM_NAMES: Record<string, string> = {
  xiaohongshu: '小红书',
  zhihu: '知乎',
  toutiao: '今日头条',
  wechat: '微信公众号',
  douyin: '抖音',
  bilibili: 'B 站',
};

/** 风格名称映射 */
const STYLE_NAMES: Record<string, string> = {
  professional: '专业风格',
  friendly: '亲和风格',
  humorous: '幽默风格',
  urgent: '紧迫风格',
  emotional: '情感风格',
  creative: '创意风格',
};

/**
 * 生成主题
 */
function generateTopic(
  productName: string,
  day: number,
  index: number,
  platform: string,
): string {
  const topicTemplates: Record<string, string[]> = {
    xiaohongshu: [
      `💡 ${productName}使用心得分享`,
      `✨ ${productName}开箱测评`,
      `🔥 ${productName}必买理由`,
      `📸 ${productName}实拍图赏`,
      `💖 ${productName}对比评测`,
      `🎁 ${productName}福利种草`,
      `⭐ ${productName}隐藏功能`,
    ],
    zhihu: [
      `${productName}值得购买吗？深度分析`,
      `如何评价${productName}？`,
      `${productName}和竞品相比有什么优势？`,
      `${productName}使用体验分享`,
      `${productName}适合什么样的人？`,
    ],
    toutiao: [
      `${productName}重磅来袭！`,
      `揭秘${productName}的背后故事`,
      `${productName}最新优惠`,
      `${productName}用户真实反馈`,
    ],
    wechat: [
      `关于${productName}，你想知道的都在这里`,
      `${productName}深度评测`,
      `为什么选择${productName}？`,
    ],
    douyin: [
      `${productName}挑战！`,
      `${productName}使用前后对比`,
      `${productName}隐藏玩法`,
    ],
    bilibili: [
      `${productName}详细测评`,
      `${productName}值不值得买？`,
      `${productName}使用教程`,
    ],
  };

  const templates = topicTemplates[platform] || topicTemplates.xiaohongshu;
  return templates[(day + index) % templates.length];
}

/**
 * 生成文案内容
 */
function generateContent(
  productName: string,
  productDesc: string,
  topic: string,
  style?: string,
  platform?: string,
): string {
  const styleEmojis: Record<string, string> = {
    professional: '📊',
    friendly: '😊',
    humorous: '😄',
    urgent: '⚡',
    emotional: '💕',
    creative: '✨',
  };

  const emoji = styleEmojis[style as string] || '✨';

  return `${emoji} 【${topic}】

🎯 产品名称：${productName}

📝 产品介绍：
${productDesc}

💡 核心卖点：
1. 独特优势一
2. 用户价值二
3. 差异化特点三

🌟 推荐理由：
这款产品非常适合${platform === 'xiaohongshu' ? '追求品质生活的年轻人' : '注重实用性的消费者'}，
无论是日常使用还是特殊场合，都能带来出色的体验。

📢 行动号召：
现在就开始体验吧！

#${productName.replace(/\s/g, '')} #好物推荐 #种草`;
}

/**
 * 生成模板计划（AI 失败时的备用方案）
 */
export function generateTemplatePlan(
  productName: string,
  productDesc: string,
  platforms: string[],
  dailyPublishCount: number,
  style: string,
  days: number,
): any[] {
  const plan: any[] = [];
  const today = new Date();
  const styleName = STYLE_NAMES[style as string] || style;

  for (let day = 1; day <= days; day++) {
    const date = new Date(today);
    date.setDate(date.getDate() + day - 1);
    const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;

    for (let i = 0; i < dailyPublishCount; i++) {
      const platform = platforms[i % platforms.length];
      const platformBestTimes = PLATFORM_BEST_TIMES[platform] || ['12:00'];
      const publishTime = platformBestTimes[i % platformBestTimes.length];

      const topic = generateTopic(productName, day, i, platform);
      const content = generateContent(
        productName,
        productDesc,
        topic,
        style,
        platform,
      );

      plan.push({
        day,
        date: dateStr,
        platform,
        topic,
        content,
        style: styleName,
        publishTime,
      });
    }
  }

  return plan;
}

/**
 * 构建内容计划的 AI 提示词
 */
export function buildPlanPrompt(
  productName: string,
  productDesc: string,
  platforms: string[],
  dailyPublishCount: number,
  style: string,
  days: number,
): string {
  const platformNames = PLATFORM_NAMES;

  return `你是一位专业的营销内容规划师，擅长为不同平台定制内容格式。请为以下产品生成${days}天的内容发布计划：

产品信息：
- 产品名称：${productName}
- 产品描述：${productDesc}
- 发布平台：${platforms.map((p) => platformNames[p] || p).join('、')}
- 每日发布数量：${dailyPublishCount}篇
- 文案风格：${STYLE_NAMES[style as string] || style}

各平台内容格式要求：
【小红书】
- 标题：15-20 字，包含 emoji，吸引眼球
- 正文：800-1000 字，多使用 emoji（✨💖🔥等）
- 标签：10-15 个话题标签，#开头
- 风格：种草口吻，强调使用体验

【知乎】
- 标题：20-30 字，专业问题形式
- 正文：1500-2000 字，逻辑清晰，数据支撑
- 标签：3-5 个专业话题
- 风格：专业分析，客观评价

【抖音】
- 标题：10-15 字，制造悬念或冲突
- 正文：200-300 字口语化，适合配音
- 标签：5-8 个热门话题
- 风格：节奏快，前 3 秒抓人

【微信公众号】
- 标题：20-25 字，吸引点击
- 正文：2000-3000 字，深度分析
- 标签：3-5 个关键词
- 风格：专业且有温度

【今日头条】
- 标题：25-30 字，信息量大
- 正文：1500-2000 字，通俗易懂
- 标签：5-8 个热点话题
- 风格：新闻资讯风格

【B 站】
- 标题：20-30 字，二次元或科技感
- 正文：500-800 字，适合 UP 主口吻
- 标签：8-12 个分区标签
- 风格：年轻化，有梗

要求：
1. 为每一天生成${dailyPublishCount}篇内容
2. 每篇内容必须包含：day(天数), platform(平台), topic(主题), title(标题), content(正文), tags(标签数组), publishTime(发布时间)
3. 不同平台严格按照上述格式要求生成
4. 直接输出 JSON 格式，不要解释

请按照以下 JSON 格式输出（包含${days * dailyPublishCount}条内容）：
[
  {
    "day": 1,
    "platform": "xiaohongshu",
    "topic": "主题",
    "title": "适配平台的标题",
    "content": "完整文案内容",
    "tags": ["#标签1", "#标签2"],
    "publishTime": "12:00"
  }
]`;
}
