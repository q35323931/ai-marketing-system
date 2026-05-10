/**
 * 热点趋势采集服务
 * 采集5大平台热搜：百度、抖音、小红书、知乎、头条
 */

interface TrendItem {
  rank: number;
  title: string;
  heat: string;
  tag: string;
  source: string;
  url?: string;
}

// ====== 百度热搜 ======
export async function fetchBaiduTrends(): Promise<TrendItem[]> {
  try {
    const response = await fetch('https://top.baidu.com/board?tab=realtime', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return [];

    const html = await response.text();
    const trends: TrendItem[] = [];

    const titleRegex = /<div[^>]*class="c-single-text-ellipsis"[^>]*>([^<]+)<\/div>/g;
    const titles = [...html.matchAll(titleRegex)].map(m => m[1].trim()).slice(0, 20);

    const hotRegex = /"hotScore":"([^"]+)"/g;
    const hots = [...html.matchAll(hotRegex)].map(m => m[1]);

    titles.forEach((title, i) => {
      trends.push({
        rank: i + 1, title,
        heat: hots[i] ? `${Math.floor(parseInt(hots[i]) / 10000)}万` : '',
        tag: i === 0 ? '爆' : i < 3 ? '热' : '新',
        source: 'baidu',
        url: `https://www.baidu.com/s?wd=${encodeURIComponent(title)}`
      });
    });

    return trends;
  } catch (e) { console.error('[Trends] 百度热搜失败:', e); return []; }
}

// ====== 抖音热点 ======
export async function fetchDouyinTrends(): Promise<TrendItem[]> {
  try {
    const response = await fetch('https://www.douyin.com/hot', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return [];

    const html = await response.text();
    const trends: TrendItem[] = [];

    // 提取热点词条
    const titleRegex = /"sentence_id":"[^"]*","word":"([^"]*)"/g;
    const titles = [...html.matchAll(titleRegex)].map(m => m[1].trim()).slice(0, 20);

    titles.forEach((title, i) => {
      trends.push({
        rank: i + 1, title,
        heat: '',
        tag: i === 0 ? '爆' : i < 3 ? '热' : '新',
        source: 'douyin',
        url: `https://www.douyin.com/hot`
      });
    });

    return trends;
  } catch (e) { console.error('[Trends] 抖音热点失败:', e); return []; }
}

// ====== 知乎热榜 ======
export async function fetchZhihuTrends(): Promise<TrendItem[]> {
  try {
    const response = await fetch('https://www.zhihu.com/api/v3/feed/topstory/hot-lists/total?limit=20', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://www.zhihu.com/hot'
      },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return [];

    const data: any = await response.json();
    const items = data?.data || [];

    return items.slice(0, 20).map((item: any, i: number) => ({
      rank: i + 1,
      title: item?.target?.title || item?.detail_text || '',
      heat: item?.detail_text || '',
      tag: i === 0 ? '爆' : i < 3 ? '热' : '新',
      source: 'zhihu',
      url: `https://www.zhihu.com/question/${item?.target?.id || ''}`
    }));
  } catch (e) { console.error('[Trends] 知乎热榜失败:', e); return []; }
}

// ====== 今日头条热榜 ======
export async function fetchToutiaoTrends(): Promise<TrendItem[]> {
  try {
    const response = await fetch('https://www.toutiao.com/hot-event/hot-board/?origin=toutiao_pc', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return [];

    const data: any = await response.json();
    const items = data?.data || [];

    return items.slice(0, 20).map((item: any, i: number) => ({
      rank: i + 1,
      title: item?.Title || item?.title || item?.word || '',
      heat: item?.HotValue ? `${Math.floor(item.HotValue / 10000)}万` : '',
      tag: i === 0 ? '爆' : i < 3 ? '热' : '新',
      source: 'toutiao',
      url: item?.Url || `https://www.toutiao.com`
    }));
  } catch (e) { console.error('[Trends] 头条热榜失败:', e); return []; }
}

// ====== 小红书热点 ======
export async function fetchXiaohongshuTrends(): Promise<TrendItem[]> {
  try {
    const response = await fetch('https://edith.xiaohongshu.com/api/sns/v10/search/hot_list', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15',
        'Referer': 'https://www.xiaohongshu.com/'
      },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) {
      // 备选方案：HTML 解析
      return await fetchXiaohongshuViaHtml();
    }

    const data: any = await response.json();
    const items = data?.data?.items || [];

    return items.slice(0, 20).map((item: any, i: number) => ({
      rank: i + 1,
      title: item?.word || item?.title || item?.name || '',
      heat: item?.hot_value ? `${Math.floor(item.hot_value / 10000)}万` : '',
      tag: i === 0 ? '爆' : i < 3 ? '热' : '新',
      source: 'xiaohongshu',
      url: `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(item?.word || '')}`
    }));
  } catch (e) { console.error('[Trends] 小红书热点失败:', e); return []; }
}

async function fetchXiaohongshuViaHtml(): Promise<TrendItem[]> {
  try {
    const response = await fetch('https://www.xiaohongshu.com/explore', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return [];
    // 小红书热榜通常需要 JS 渲染，返回空数组由前端 fallback
    return [];
  } catch { return []; }
}

// ====== 微博热搜 ======
export async function fetchWeiboTrends(): Promise<TrendItem[]> {
  try {
    const response = await fetch('https://weibo.com/ajax/side/hotSearch', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://weibo.com',
        'X-Requested-With': 'XMLHttpRequest'
      },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return [];

    const data: any = await response.json();
    const items = data?.data?.realtime || [];

    return items.slice(0, 20).map((item: any, i: number) => ({
      rank: i + 1,
      title: item?.word || '',
      heat: item?.num ? `${Math.floor(item.num / 10000)}万` : '',
      tag: i === 0 ? '爆' : i < 3 ? '热' : '新',
      source: 'weibo',
      url: `https://s.weibo.com/weibo?q=${encodeURIComponent(item?.word || '')}`
    }));
  } catch (e) { console.error('[Trends] 微博热搜失败:', e); return []; }
}

// ====== 采集所有平台热点 ======
export async function fetchAllTrends(): Promise<Record<string, TrendItem[]>> {
  const results = await Promise.allSettled([
    fetchBaiduTrends(),
    fetchWeiboTrends(),
    fetchDouyinTrends(),
    fetchZhihuTrends(),
    fetchToutiaoTrends(),
    fetchXiaohongshuTrends()
  ]);

  const result: Record<string, TrendItem[]> = {};
  const sources = ['baidu', 'weibo', 'douyin', 'zhihu', 'toutiao', 'xiaohongshu'];

  results.forEach((r, i) => {
    if (r.status === 'fulfilled' && r.value.length > 0) {
      result[sources[i]] = r.value;
    }
  });

  return result;
}
