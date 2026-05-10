'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { API_URL, getAuthHeaders } from '@/lib/config';

const PLATFORMS = [
  { key: 'weibo', name: '微博热搜', emoji: '🔴', color: '#ff2442' },
  { key: 'baidu', name: '百度热搜', emoji: '🔵', color: '#2932e1' },
  { key: 'douyin', name: '抖音热点', emoji: '🎵', color: '#1e1e1e' },
  { key: 'xiaohongshu', name: '小红书', emoji: '📕', color: '#ff2442' },
  { key: 'zhihu', name: '知乎热榜', emoji: '💡', color: '#056de8' },
  { key: 'toutiao', name: '头条热榜', emoji: '📰', color: '#ff4747' }
];

export default function TrendsPage() {
  const [activePlatform, setActivePlatform] = useState<string>('all');
  const [selectedTrend, setSelectedTrend] = useState<any>(null);
  const [refreshTime, setRefreshTime] = useState<string>('');
  const [backendTrends, setBackendTrends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { setRefreshTime(new Date().toLocaleTimeString('zh-CN')); loadBackendTrends(); }, [activePlatform]);

  async function loadBackendTrends() {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/trends`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        const all: any[] = [];
        const backendData = data.data || {};
        Object.keys(backendData).forEach(source => {
          const items = backendData[source];
          if (Array.isArray(items) && items.length > 0) {
            items.forEach((item: any) => all.push({ ...item, source }));
          }
        });
        setBackendTrends(all);
      }
    } catch (e) {
      console.error('Failed to load trends:', e);
      setBackendTrends([]);
    } finally {
      setLoading(false);
    }
  }

  const trends = activePlatform === 'all' ? backendTrends : backendTrends.filter((t: any) => t.source === activePlatform);

  const getTagColor = (tag: string) => { switch (tag) { case '爆': return 'bg-[var(--error-light)] text-[var(--error)]'; case '热': return 'bg-[var(--warning-light)] text-[var(--warning)]'; case '新': return 'bg-[var(--success-light)] text-[var(--success)]'; default: return 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)]'; } };

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">🔥</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">热点趋势</h1>
          </div>
          <span className="text-xs text-[var(--text-tertiary)]">更新于 {refreshTime}</span>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Platform Filter */}
        <div className="flex flex-wrap gap-2 mb-5">
          <button onClick={() => setActivePlatform('all')} className={`px-4 py-2 rounded-lg text-sm font-medium transition border ${activePlatform === 'all' ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>🌐 全部平台</button>
          {PLATFORMS.map(p => (<button key={p.key} onClick={() => setActivePlatform(p.key)} className={`px-4 py-2 rounded-lg text-sm font-medium transition border flex items-center gap-1.5 ${activePlatform === p.key ? 'text-white border-transparent' : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`} style={activePlatform === p.key ? { backgroundColor: p.color } : {}}><span>{p.emoji}</span>{p.name}</button>))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Trend List */}
          <div className="lg:col-span-2">
            <div className="bg-white border border-[var(--border)] rounded-xl shadow-[var(--shadow-xs)]">
              <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
                <h3 className="font-semibold text-sm text-[var(--text-primary)]">{activePlatform === 'all' ? '🌐 全平台热点' : PLATFORMS.find(p => p.key === activePlatform)?.emoji + ' ' + PLATFORMS.find(p => p.key === activePlatform)?.name}</h3>
                <span className="text-xs text-[var(--text-tertiary)]">{loading ? '加载中...' : `${trends.length} 条`}</span>
              </div>
              {loading ? (
                <div className="p-12 text-center text-[var(--text-tertiary)]">⏳ 正在采集各平台热搜...</div>
              ) : trends.length === 0 ? (
                <div className="p-12 text-center text-[var(--text-tertiary)]">
                  <div className="text-3xl mb-2">🔍</div>
                  <p className="text-sm">暂无热点数据</p>
                  <p className="text-xs mt-1">请稍后刷新重试</p>
                </div>
              ) : (
              <div className="divide-y divide-[var(--border)]">
                {trends.map((trend, i) => { const platform = PLATFORMS.find(p => p.key === trend.source); return (
                  <button key={i} onClick={() => setSelectedTrend(trend)} className={`w-full text-left p-4 flex items-center gap-4 hover:bg-[var(--bg-subtle)] transition ${selectedTrend === trend ? 'bg-[var(--primary-light)]' : ''}`}>
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${trend.rank === 1 ? 'bg-[var(--error)] text-white' : trend.rank === 2 ? 'bg-[var(--warning)] text-white' : trend.rank === 3 ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)]'}`}>{trend.rank}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium truncate text-[var(--text-primary)]">{trend.title}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded ${getTagColor(trend.tag)}`}>{trend.tag}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-[var(--text-tertiary)]">{platform?.emoji} {platform?.name}</span>
                        <span className="text-xs text-[var(--text-tertiary)]">·</span>
                        <span className="text-xs text-[var(--text-tertiary)]">🔥 {trend.heat}</span>
                      </div>
                    </div>
                  </button>
                ); })}
              </div>
              )}
            </div>
          </div>

          {/* Trend Detail */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-[var(--border)] rounded-xl p-4 shadow-[var(--shadow-xs)] sticky top-20">
              {selectedTrend ? (
                <>
                  <h3 className="font-semibold text-sm text-[var(--text-primary)] mb-3">📌 热点详情</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">{selectedTrend.title}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${getTagColor(selectedTrend.tag)}`}>{selectedTrend.tag}</span>
                        <span className="text-xs text-[var(--text-secondary)]">🔥 {selectedTrend.heat}</span>
                      </div>
                    </div>
                    <div className="border-t border-[var(--border)] pt-3">
                      <h4 className="text-xs font-medium text-[var(--text-secondary)] mb-2">💡 内容创作建议</h4>
                      <ul className="text-sm text-[var(--text-secondary)] space-y-1.5">
                        <li>• 结合热点话题，创作相关产品内容</li>
                        <li>• 使用热门关键词提升搜索曝光</li>
                        <li>• 蹭热点流量，但保持品牌调性一致</li>
                        <li>• 快速响应，热点窗口期通常 24-48 小时</li>
                      </ul>
                    </div>
                    <div className="border-t border-[var(--border)] pt-3">
                      <h4 className="text-xs font-medium text-[var(--text-secondary)] mb-2">🏷️ 推荐标签</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {['#热门话题', '#AI营销', '#跨境电商', '#干货分享', '#创业'].map((tag, i) => (<span key={i} className="text-xs px-2 py-1 bg-[var(--primary-light)] text-[var(--primary)] rounded-full">{tag}</span>))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Link href="/generate" className="flex-1 text-center py-2 bg-[var(--primary)] text-white rounded-lg text-sm hover:bg-[var(--primary-hover)] transition">✨ 生成内容</Link>
                      <button onClick={() => setSelectedTrend(null)} className="px-4 py-2 bg-[var(--bg-subtle)] text-[var(--text-secondary)] rounded-lg text-sm hover:bg-[var(--border)] transition">清除</button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-[var(--text-tertiary)]">
                  <div className="text-3xl mb-2">👆</div>
                  <p className="text-sm">点击热点查看详情</p>
                  <p className="text-xs mt-1">并一键生成相关内容</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
