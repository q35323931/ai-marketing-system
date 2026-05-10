import { prisma } from '../index';
import { OpenAI } from 'openai';

// ==================== 动态获取配置 ====================

async function getApiKey(): Promise<string> {
  const config = await prisma.systemConfig.findUnique({ where: { key: 'openrouter_api_key' } });
  if (config?.value) return config.value;

  // 向后兼容：如果没有 openrouter_api_key，尝试 dashscope_api_key
  const dsConfig = await prisma.systemConfig.findUnique({ where: { key: 'dashscope_api_key' } });
  if (dsConfig?.value) return dsConfig.value;

  throw new Error('API Key 未配置，请前往「系统设置」页面配置 OpenRouter 或 DashScope API Key');
}

async function getModel(): Promise<string> {
  const config = await prisma.systemConfig.findUnique({ where: { key: 'bailian_model' } });
  if (config?.value) return config.value;

  // 根据 API Key 前缀判断实际模型，不要 fallback 到 OpenRouter 格式
  const dsConfig = await prisma.systemConfig.findUnique({ where: { key: 'dashscope_api_key' } });
  if (dsConfig?.value) {
    const key = dsConfig.value;
    if (key.startsWith('sk-cp-')) return 'MiniMax-01';      // MiniMax token plan
    if (key.startsWith('sk-sp-')) return 'qwen-coder-turbo'; // DashScope Coding Plan
    return 'qwen-plus';                                      // 标准 DashScope
  }

  // 最后才尝试 openrouter_api_key
  const orConfig = await prisma.systemConfig.findUnique({ where: { key: 'openrouter_api_key' } });
  if (orConfig?.value) return 'qwen/qwen3-235b-a22b';

  throw new Error('AI 模型未配置，请前往「系统设置」页面配置 AI 模型');
}

async function getBaseUrl(): Promise<string> {
  const config = await prisma.systemConfig.findUnique({ where: { key: 'openrouter_base_url' } });
  if (config?.value) return config.value;

  // If only DashScope key is available, use DashScope OpenAI-compatible endpoint
  const dsConfig = await prisma.systemConfig.findUnique({ where: { key: 'dashscope_api_key' } });
  if (dsConfig?.value) {
    const key = dsConfig.value;
    // MiniMax token plan keys
    if (key.startsWith('sk-cp-')) return 'https://api.minimax.chat/v1';
    // DashScope Coding Plan keys
    if (key.startsWith('sk-sp-')) return 'https://coding.dashscope.aliyuncs.com/v1';
    // DashScope standard keys
    return 'https://dashscope.aliyuncs.com/compatible-mode/v1';
  }

  return 'https://openrouter.ai/api/v1';
}

async function createClient(): Promise<OpenAI> {
  const apiKey = await getApiKey();
  const baseURL = await getBaseUrl();
  return new OpenAI({ apiKey, baseURL, timeout: 180000 });
}

// ==================== 系统 Prompt 模板 ====================

// ==================== 品牌语气构建 ====================

export async function getActiveBrandVoice(userId: number): Promise<string | null> {
  const voice = await prisma.brandVoice.findFirst({
    where: { userId, isActive: true },
  });
  if (!voice) return null;

  let prompt = `\n\n【品牌语气要求】\n语气：${voice.tone}`;
  if (voice.description) prompt += `\n描述：${voice.description}`;
  if (voice.keywords) {
    try {
      const kw = JSON.parse(voice.keywords);
      prompt += `\n品牌关键词：${Array.isArray(kw) ? kw.join('、') : kw}`;
    } catch { prompt += `\n品牌关键词：${voice.keywords}`; }
  }
  if (voice.styleRules) {
    try {
      const rules = JSON.parse(voice.styleRules);
      prompt += `\n风格规则：${Array.isArray(rules) ? rules.join('\n') : rules}`;
    } catch { prompt += `\n风格规则：${voice.styleRules}`; }
  }
  if (voice.forbiddenWords) {
    try {
      const fw = JSON.parse(voice.forbiddenWords);
      prompt += `\n禁用词：${Array.isArray(fw) ? fw.join('、') : fw}`;
    } catch { prompt += `\n禁用词：${voice.forbiddenWords}`; }
  }
  if (voice.examples) {
    try {
      const ex = JSON.parse(voice.examples);
      if (Array.isArray(ex) && ex.length > 0) {
        prompt += `\n内容示例（请模仿以下风格）：\n${ex.slice(0, 2).join('\n---\n')}`;
      }
    } catch { prompt += `\n内容示例：${voice.examples}`; }
  }
  return prompt;
}

// ==================== 系统 Prompt 模板 ====================

export const PROMPTS = {
  SOCIAL_COPY: `你是一个专业的社交媒体内容创作者。请生成适合社交平台的营销内容。
要求：
1. 标题吸引眼球但不夸张
2. 内容有实用价值
3. 语言自然，像真人写的
4. 不要使用过多的 emoji
5. 符合目标平台的调性`,

  PRODUCT_COPY: `你是一个专业的跨境电商文案撰写者。请生成多语言产品营销内容。
要求：
1. 突出产品卖点和优势
2. 语言简洁有力
3. 适合电商平台展示
4. 包含行动号召（CTA）`,

  GAP_ANALYSIS: `你是一个专业的营销分析师。请对比不同平台的内容表现，生成差距分析报告。
要求：
1. 找出表现最好的内容特征
2. 分析各平台的内容差异
3. 给出具体的优化建议
4. 数据驱动，不要泛泛而谈`,
};

// ==================== 文本生成 ====================

export async function generateText(prompt: string, systemPrompt?: string): Promise<any> {
  const client = await createClient();
  const model = await getModel();
  const sys = systemPrompt || PROMPTS.SOCIAL_COPY;

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: `${sys}\n🔴 铁律：必须基于真实产品图片生成内容，不得凭空编造产品外观。请以 JSON 格式返回结果。Please respond in valid json format.` },
      { role: 'user', content: `${prompt}\n🔴 铁律：内容描述必须与真实产品图片中的特征完全一致（颜色、格栅样式、logo位置等）。Please return the result as a valid json object.` },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const content = response.choices[0].message.content || '{}';
  try {
    return JSON.parse(content);
  } catch {
    return { title: 'Generated Content', content, tags: [] };
  }
}

// ==================== 自由文本生成（不强制 JSON）====================

export async function generateFreeText(prompt: string, systemPrompt?: string): Promise<string> {
  const client = await createClient();
  const model = await getModel();
  const sys = systemPrompt || '';
  const systemContent = `${sys}

🔴 铁律：
1. 必须基于真实产品图片生成内容，不得凭空编造产品外观
2. 内容描述必须与真实产品图片中的特征完全一致（颜色、格栅样式、logo位置等）
3. 不得描述产品图片中不存在的特征

IMPORTANT: 请直接输出最终内容，不要输出你的分析过程、思考过程、需求分析等。禁止以"用户需要"、"让我"、"Let me"、"I need"、"分析需求"开头。只输出最终文章/文案本身。`.trim();

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: systemContent },
      { role: 'user', content: prompt },
    ],
    temperature: 0.8,
  });

  let text = response.choices[0].message.content || '';
  // 清理 thinking tags 及内部内容
  text = text.replace(/<think[^>]*>[\s\S]*?<\/think>/g, '').trim();
  text = text.replace(/<thinking>[\s\S]*?<\/thinking>/g, '').trim();
  // 如果开头是分析性文字（以"用户需要"、"让我分析"等开头），截取到第一个标题或分隔符之后的内容
  const analysisPatterns = /^用户需要|^让我来|^让我先|^Let me analyze|^I need to|^The user (wants|needs|is asking)/m;
  if (analysisPatterns.test(text)) {
    // 找到第一个有意义的标题/分隔符
    const titleMatch = text.match(/\n#{1,3}\s|\n={3,}|\n-{3,}|\n【|^标题[：:]/);
    if (titleMatch) {
      text = text.substring(titleMatch.index!).trim();
    }
  }
  return text;
}

export async function generateContent(params: {
  prompt: string;
  platform: string;
  contentType: string;
  keywords?: string;
}): Promise<{ title: string; content: string; tags: string[] }> {
  const client = await createClient();
  const model = await getModel();

  const userPrompt = `请为以下需求生成内容：
- 平台：${params.platform}
- 内容类型：${params.contentType}
- 关键词：${params.keywords || '无'}
- 提示：${params.prompt}

请按以下 json 格式返回：
{
  "title": "标题",
  "content": "正文内容",
  "tags": ["标签1", "标签2", "标签3"]
}
Please return a valid json object with the above structure.`;

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: PROMPTS.SOCIAL_COPY },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const result = JSON.parse(response.choices[0].message.content || '{}');
  return {
    title: result.title,
    content: result.content,
    tags: result.tags,
  };
}

// ==================== MiniMax 图像生成 ====================
// 注意：OpenRouter 不支持图片生成，图片和视频仍用 DashScope 原生 API
// 用户需要在设置页面配置 dashscope_api_key 用于图片/视频

async function generateImageViaMiniMax(apiKey: string, prompt: string, size: string = '1024*1024', n: number = 1): Promise<string[]> {
  const modelMap: Record<string, string> = {
    '1024*1024': '1024x1024',
    '768*768': '768x768',
    '512*512': '512x512',
  };
  const imgSize = modelMap[size] || '1024x1024';

  const response = await fetch('https://api.minimax.chat/v1/image_generation', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'image-01',
      prompt,
      aspect_ratio: imgSize === '1024x1024' ? '1:1' : imgSize,
      n,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`MiniMax 图片生成失败 (${response.status}): ${text}`);
  }

  const result: any = await response.json();

  // MiniMax 响应格式: { data: { image_urls: [...] }, base_resp: { status_code: 0 } }
  if (result.data?.image_urls && Array.isArray(result.data.image_urls)) {
    return result.data.image_urls;
  }

  if (result.base_resp?.status_code && result.base_resp.status_code !== 0) {
    throw new Error(`MiniMax 图片生成失败: ${result.base_resp.status_msg || result.base_resp.status_code}`);
  }

  throw new Error('MiniMax 图片生成失败：未知响应格式');
}

export async function generateImage(prompt: string, size: string = '1024*1024', n: number = 1): Promise<string[]> {
  const apiKey = await getApiKey();

  // MiniMax 图像生成
  if (apiKey.startsWith('sk-cp-')) {
    return await generateImageViaMiniMax(apiKey, prompt, size, n);
  }

  // DashScope 图像生成
  const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-DashScope-Async': 'enable',
    },
    body: JSON.stringify({
      model: 'wanx-v1',
      input: { prompt },
      parameters: { size, n },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    let errMsg = text;
    try { const j = JSON.parse(text); errMsg = j.message || j.code ? `${j.code}: ${j.message}` : text; } catch {}
    throw new Error(`图片生成失败 (${response.status}): ${errMsg}`);
  }

  const result: any = await response.json();

  if (result.output && result.output.task_id) {
    return await pollImageTask(result.output.task_id, n);
  }

  if (result.output && result.output.results) {
    return result.output.results.map((r: any) => r.url);
  }

  throw new Error('图片生成失败：未知响应格式');
}

async function pollImageTask(taskId: string, n: number = 1, maxAttempts: number = 60): Promise<string[]> {
  const apiKey = await getApiKey();
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const response = await fetch(
      `https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`,
      { headers: { 'Authorization': `Bearer ${apiKey}` } }
    );

    if (!response.ok) continue;

    const result: any = await response.json();

    if (result.output && result.output.task_status === 'SUCCEEDED') {
      if (result.output.results) {
        return result.output.results.map((r: any) => r.url);
      }
    }

    if (result.output && result.output.task_status === 'FAILED') {
      throw new Error(`图片生成任务失败: ${result.output.message || JSON.stringify(result.output)}`);
    }
  }

  throw new Error('图片生成超时');
}

// ==================== 视频生成 ====================
// 注意：OpenRouter 不支持视频生成，视频仍用 DashScope 原生 API

export async function generateVideo(prompt: string): Promise<string> {
  const apiKey = await getApiKey();
  const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/video-generation/video-synthesis', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-DashScope-Async': 'enable',
    },
    body: JSON.stringify({
      model: 'wanx2.1-t2v-turbo',
      input: { prompt },
      parameters: { duration: 5, size: '1280*720' },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    let errMsg = text;
    try { const j = JSON.parse(text); errMsg = j.message || j.code ? `${j.code}: ${j.message}` : text; } catch {}
    throw new Error(`视频生成失败 (${response.status}): ${errMsg}`);
  }

  const result: any = await response.json();

  if (result.output && result.output.task_id) {
    return await pollVideoTask(result.output.task_id);
  }

  if (result.output && result.output.video_url) {
    return result.output.video_url;
  }

  throw new Error('视频生成失败：未知响应格式');
}

async function pollVideoTask(taskId: string, maxAttempts: number = 120): Promise<string> {
  const apiKey = await getApiKey();
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));

    const response = await fetch(
      `https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`,
      { headers: { 'Authorization': `Bearer ${apiKey}` } }
    );

    if (!response.ok) continue;

    const result: any = await response.json();

    if (result.output && result.output.task_status === 'SUCCEEDED') {
      if (result.output.video_url) {
        return result.output.video_url;
      }
    }

    if (result.output && result.output.task_status === 'FAILED') {
      throw new Error(`视频生成任务失败: ${result.output.message || JSON.stringify(result.output)}`);
    }
  }

  throw new Error('视频生成超时（10分钟）');
}
