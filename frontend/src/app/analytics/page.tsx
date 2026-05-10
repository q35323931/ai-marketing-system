'use client';

import { useEffect, useState } from 'react';
import { API_URL, getAuthHeaders } from '@/lib/config';

const METRIC_FIELDS = [
  { key: 'views', label: '浏览量', icon: '👀' },
  { key: 'likes', label: '点赞', icon: '❤️' },
  { key: 'comments', label: '评论', icon: '💬' },
  { key: 'shares', label: '分享', icon: '🔄' },
  { key: 'clicks', label: '点击', icon: '🔗' },
  { key: 'conversions', label: '转化', icon: '💰' }
];

const PLATFORM_NAMES: Record<string, string> = {
  xiaohongshu: '📕 小红书', douyin: '🎵 抖音', zhihu: '💡 知乎',
  tiktok: '🎵 TikTok', instagram: '📷 Instagram'
};

export default function AnalyticsPage() {
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');
  const [metricsForm, setMetricsForm] = useState({ distributionId: '', platform: '', views: '', likes: '', comments: '', shares: '', clicks: '', conversions: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { loadDashboard(); }, []);

  async function loadDashboard() {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/analytics/dashboard?userId=1`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        const d = data.data;
        setDashboard({
          totalContent: d.totalContent || 0,
          totalDistributions: d.totalDistributions || 0,
          total: d.total || { views: 0, likes: 0, comments: 0, shares: 0, clicks: 0, conversions: 0 },
          platforms: d.platforms || {},
          trend: d.trend || []
        });
      }
    } catch {
      setDashboard({ totalContent: 0, totalDistributions: 0, total: { views: 0, likes: 0, comments: 0, shares: 0, clicks: 0, conversions: 0 }, platforms: {}, trend: [] });
    } finally { setLoading(false); }
  }

  async function handleSubmitMetrics() {
    if (!metricsForm.distributionId || !metricsForm.platform) return;
    setSubmitting(true); setSubmitResult(null);
    try {
      const res = await fetch(`${API_URL}/api/analytics/metrics`, {
        method: 'POST', headers: getAuthHeaders(),
        body: JSON.stringify({ distributionId: parseInt(metricsForm.distributionId), platform: metricsForm.platform, views: parseInt(metricsForm.views) || 0, likes: parseInt(metricsForm.likes) || 0, comments: parseInt(metricsForm.comments) || 0, shares: parseInt(metricsForm.shares) || 0, clicks: parseInt(metricsForm.clicks) || 0, conversions: parseInt(metricsForm.conversions) || 0 })
      });
      const data = await res.json();
      if (data.success) {
        setSubmitResult('✅ 数据录入成功！'); loadDashboard();
        setMetricsForm({ distributionId: '', platform: '', views: '', likes: '', comments: '', shares: '', clicks: '', conversions: '' });
      } else { setSubmitResult('❌ 录入失败：' + data.error); }
    } catch (e: any) { setSubmitResult('❌ 录入失败：' + e.message); }
    finally { setSubmitting(false); }
  }

  const total = dashboard?.total || {};
  const platforms = dashboard?.platforms || {};
  const trend = dashboard?.trend || [];
  const maxViews = trend.length > 0 ? Math.max(...trend.map((t: any) => t.views), 1) : 1;
  const growthRates = trend.length >= 2 ? {
    views: trend[trend.length - 1].views > 0 ? `${Math.round((trend[trend.length - 1].views / trend[trend.length - 2].views - 1) * 100)}%` : '0%',
    likes: '—', comments: '—', conversions: '—'
  } : { views: '—', likes: '—', comments: '—', conversions: '—' };

  if (loading) {
    return (<div className="min-h-screen flex items-center justify-center"><div className="text-center"><div className="text-4xl mb-2 animate-pulse">⏳</div><p className="text-[var(--text-secondary)]">加载数据看板...</p></div></div>);
  }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">📈</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">数据追踪</h1>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="text-sm text-[var(--primary)] hover:underline">
            {showForm ? '← 返回看板' : '📝 录入数据'}
          </button>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {showForm ? (
          /* Data Entry Form */
          <div className="max-w-2xl mx-auto">
            <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
              <h3 className="font-semibold text-[var(--text-primary)] mb-4">录入营销数据</h3>
              {submitResult && (
                <div className={`mb-4 p-3 rounded-lg text-sm ${submitResult.includes('✅') ? 'bg-[var(--success-light)] text-[var(--success)] border border-[var(--success)]/20' : 'bg-[var(--error-light)] text-[var(--error)] border border-[var(--error)]/20'}`}>{submitResult}</div>
              )}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">分发 ID</label>
                    <input type="number" className="input" placeholder="例如：1" value={metricsForm.distributionId} onChange={e => setMetricsForm({ ...metricsForm, distributionId: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">平台</label>
                    <select className="input" value={metricsForm.platform} onChange={e => setMetricsForm({ ...metricsForm, platform: e.target.value })}>
                      <option value="">选择平台</option>
                      <option value="xiaohongshu">📕 小红书</option>
                      <option value="douyin">🎵 抖音</option>
                      <option value="zhihu">💡 知乎</option>
                      <option value="tiktok">🎵 TikTok</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {METRIC_FIELDS.map(field => (
                    <div key={field.key}>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">{field.icon} {field.label}</label>
                      <input type="number" className="input" value={(metricsForm as any)[field.key]} onChange={e => setMetricsForm({ ...metricsForm, [field.key]: e.target.value })} />
                    </div>
                  ))}
                </div>
                <button onClick={handleSubmitMetrics} disabled={submitting || !metricsForm.distributionId || !metricsForm.platform}
                  className={`w-full py-3 rounded-lg font-medium transition ${submitting || !metricsForm.distributionId || !metricsForm.platform ? 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed' : 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] active:scale-[0.98]'}`}>
                  {submitting ? '提交中...' : '📊 录入数据'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Time Range */}
            <div className="flex items-center justify-between mb-5">
              <p className="text-sm text-[var(--text-secondary)]">数据概览</p>
              <div className="flex gap-1 bg-white border border-[var(--border)] rounded-lg p-1">
                {[{ key: '7d', label: '7天' }, { key: '30d', label: '30天' }, { key: '90d', label: '90天' }].map(r => (
                  <button key={r.key} onClick={() => setTimeRange(r.key)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${timeRange === r.key ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>{r.label}</button>
                ))}
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
              {[
                { label: '总内容', value: dashboard?.totalContent || 0, icon: '📝', change: '+12%', positive: true },
                { label: '分发次数', value: dashboard?.totalDistributions || 0, icon: '📤', change: '+8%', positive: true },
                { label: '总浏览', value: total.views ? (total.views >= 10000 ? (total.views / 10000).toFixed(1) + 'W' : total.views) : 0, icon: '👀', change: growthRates.views, positive: growthRates.views !== '—' && growthRates.views !== '0%' },
                { label: '总互动', value: total.likes ? (total.likes + total.comments).toLocaleString() : 0, icon: '💝', change: growthRates.likes, positive: false },
                { label: '点击量', value: total.clicks ? total.clicks.toLocaleString() : 0, icon: '🔗', change: '+15%', positive: true },
                { label: '转化数', value: total.conversions || 0, icon: '💰', change: growthRates.conversions, positive: false }
              ].map((card, i) => (
                <div key={i} className="bg-white border border-[var(--border)] rounded-xl p-4 shadow-[var(--shadow-xs)]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xl">{card.icon}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${card.positive ? 'bg-[var(--success-light)] text-[var(--success)]' : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)]'}`}>{card.change}</span>
                  </div>
                  <div className="text-xl font-bold text-[var(--text-primary)]">{card.value}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{card.label}</div>
                </div>
              ))}
            </div>

            {/* Trend + Platform */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
              {/* Trend */}
              <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
                <h3 className="font-semibold text-[var(--text-primary)] mb-4">浏览趋势</h3>
                {trend.length === 0 ? (
                  <div className="text-center py-12 text-[var(--text-tertiary)] text-sm">暂无趋势数据</div>
                ) : (
                  <div className="flex items-end gap-2 h-40">
                    {trend.map((t: any, i: number) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-[10px] text-[var(--text-tertiary)]">{(t.views / 1000).toFixed(0)}K</span>
                        <div className="w-full bg-gradient-to-t from-[var(--primary)] to-[var(--primary)]/60 rounded-t-md transition-all hover:from-[var(--primary-hover)] hover:to-[var(--primary)]/80"
                          style={{ height: `${(t.views / maxViews) * 100}%`, minHeight: '8px' }} />
                        <span className="text-[10px] text-[var(--text-tertiary)]">{t.date}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Platform Breakdown */}
              <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
                <h3 className="font-semibold text-[var(--text-primary)] mb-4">平台排名</h3>
                {Object.keys(platforms).length === 0 ? (
                  <div className="text-center py-12 text-[var(--text-tertiary)] text-sm">暂无平台数据</div>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(platforms)
                      .sort(([, a]: any, [, b]: any) => b.views - a.views)
                      .map(([key, data]: [string, any], i: number) => {
                        const maxPlatformViews = Math.max(...Object.values(platforms).map((p: any) => p.views));
                        return (
                          <div key={key}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium text-[var(--text-primary)]">{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'} {PLATFORM_NAMES[key] || key}</span>
                              <span className="text-sm text-[var(--text-secondary)]">{data.views.toLocaleString()} 浏览</span>
                            </div>
                            <div className="w-full bg-[var(--bg-subtle)] rounded-full h-2">
                              <div className="bg-[var(--primary)] h-2 rounded-full transition-all" style={{ width: `${(data.views / maxPlatformViews) * 100}%` }} />
                            </div>
                            <div className="flex gap-3 mt-1 text-xs text-[var(--text-tertiary)]">
                              <span>❤️ {data.likes}</span>
                              <span>💬 {data.comments}</span>
                              <span>💰 {data.conversions}</span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>

            {/* AI Insights */}
            <div className="bg-[var(--primary-lighter)] border border-[var(--primary)]/20 rounded-xl p-6">
              <h3 className="font-semibold text-[var(--primary)] mb-3">🤖 AI 优化建议</h3>
              {Object.keys(platforms).length === 0 ? (
                <div className="text-center py-6 text-[var(--text-tertiary)] text-sm">暂无数据，录入数据后 AI 将自动生成优化建议</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(() => {
                    const suggestions = [];
                    const topPlatform: [string, any] | undefined = Object.entries(platforms).sort((a: any, b: any) => b[1].views - a[1].views)[0];
                    if (topPlatform) suggestions.push({ icon: '🏆', text: `${PLATFORM_NAMES[topPlatform[0]] || topPlatform[0]} 表现最好，浏览量 ${topPlatform[1].views.toLocaleString()}，建议加大投入`, tag: '发现' });
                    if (total.views > 0 && total.conversions > 0) {
                      const rate = ((total.conversions / total.views) * 100).toFixed(2);
                      suggestions.push({ icon: '📊', text: `当前转化率 ${rate}%，${parseFloat(rate) < 1 ? '偏低，建议优化引流路径和 CTA' : '良好，继续保持'}`, tag: parseFloat(rate) < 1 ? '改进' : '认可' });
                    }
                    suggestions.push({ icon: '📝', text: `已发布 ${Object.keys(platforms).length} 个平台的内容，建议保持稳定的发布频率`, tag: '建议' });
                    return suggestions.map((s, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 bg-white/60 rounded-lg">
                        <span className="text-lg">{s.icon}</span>
                        <div className="flex-1">
                          <p className="text-sm text-[var(--text-secondary)]">{s.text}</p>
                          <span className="text-[10px] px-1.5 py-0.5 bg-[var(--primary-light)] text-[var(--primary)] rounded mt-1 inline-block">{s.tag}</span>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
