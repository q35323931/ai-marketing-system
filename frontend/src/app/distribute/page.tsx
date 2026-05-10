'use client';

import { useState, useEffect } from 'react';
import { getContents, getDistributionStatus, getXiaohongshuStatus } from '@/lib/api';
import { API_URL, getAuthHeaders } from '@/lib/config';

const PLATFORMS = [
  { value: 'xiaohongshu', label: '小红书', emoji: '📕', loginUrl: 'https://www.xiaohongshu.com/login', ready: true },
  { value: 'zhihu', label: '知乎', emoji: '💡', loginUrl: 'https://www.zhihu.com/signin', ready: false },
  { value: 'douyin', label: '抖音', emoji: '🎵', loginUrl: 'https://www.douyin.com/login', ready: false },
  { value: 'kuaishou', label: '快手', emoji: '📹', loginUrl: 'https://www.kuaishou.com/login', ready: false },
  { value: 'toutiao', label: '头条', emoji: '📰', loginUrl: 'https://www.toutiao.com/login', ready: false },
  { value: 'bilibili', label: 'B站', emoji: '📺', loginUrl: 'https://passport.bilibili.com/login', ready: false },
];

interface ContentItem { id: number; title: string; type: string; status: string; createdAt: string; }
interface DistributionItem { id: number; contentId: number; platform: string; status: string; postId: string | null; postUrl: string | null; error: string | null; publishedAt: string | null; createdAt: string; }

export default function DistributePage() {
  const [contentList, setContentList] = useState<ContentItem[]>([]);
  const [selectedContent, setSelectedContent] = useState<number | null>(null);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [scheduleType, setScheduleType] = useState<'now' | 'scheduled'>('now');
  const [scheduleTime, setScheduleTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [distributions, setDistributions] = useState<DistributionItem[]>([]);
  const [xhsStatus, setXhsStatus] = useState<any>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginPlatform, setLoginPlatform] = useState<any>(null);
  const [loginStep, setLoginStep] = useState<'select' | 'logging' | 'done'>('select');
  const [pendingPlatforms, setPendingPlatforms] = useState<string[]>([]);
  const [loginStatusMap, setLoginStatusMap] = useState<Record<string, { loggedIn: boolean }>>({});

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    try {
      const [contentsRes, xhsRes] = await Promise.all([getContents(1), getXiaohongshuStatus()]);
      if (contentsRes.success) setContentList(contentsRes.data || []);
      if (xhsRes.success) setXhsStatus(xhsRes.data);
    } catch { /* ignore */ }
  }

  async function checkLoginStatus(platforms: string[]) {
    try {
      const res = await fetch(`${API_URL}/api/distribute/login-status?platforms=${platforms.join(',')}`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setLoginStatusMap(data.data);
    } catch { /* ignore */ }
  }

  const togglePlatform = (key: string) => setSelectedPlatforms(prev => prev.includes(key) ? prev.filter(p => p !== key) : [...prev, key]);

  const handleDistribute = async () => {
    if (!selectedContent || selectedPlatforms.length === 0) return;
    await checkLoginStatus(selectedPlatforms);
    const notLoggedIn: string[] = [];
    for (const platform of selectedPlatforms) {
      if (platform === 'xiaohongshu') { if (!xhsStatus?.login?.loggedIn) notLoggedIn.push(platform); }
      else { const auth = loginStatusMap[platform]; if (!auth?.loggedIn) notLoggedIn.push(platform); }
    }
    if (notLoggedIn.length > 0) { setPendingPlatforms(notLoggedIn); setLoginStep('select'); setLoginModalOpen(true); return; }
    await executePublish();
  };

  const handlePlatformLogin = async (platformKey: string) => {
    const platform = PLATFORMS.find(p => p.value === platformKey);
    if (!platform) return;
    setLoginPlatform(platform);
    setLoginStep('logging');
  };

  const handleLoginComplete = async () => {
    if (!loginPlatform) return;
    await checkLoginStatus([loginPlatform.value]);
    const auth = loginStatusMap[loginPlatform.value];
    if (auth?.loggedIn) {
      const remaining = pendingPlatforms.filter(p => p !== loginPlatform.value);
      setPendingPlatforms(remaining);
      if (remaining.length === 0) { setLoginStep('done'); setTimeout(async () => { setLoginModalOpen(false); await executePublish(); }, 1000); }
      else { setLoginStep('select'); setLoginPlatform(null); }
    } else { alert('检测到仍未登录，请完成登录后再点击'); }
  };

  const executePublish = async () => {
    setLoading(true); setResult(null);
    try {
      const body: any = { contentId: selectedContent, platforms: selectedPlatforms };
      if (scheduleType === 'scheduled' && scheduleTime) { body.scheduleAt = scheduleTime; } else { body.publishNow = true; }
      const res = await fetch(`${API_URL}/api/distribute`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(body) });
      const data = await res.json();
      setResult(data);
      if (selectedContent) { const distRes = await getDistributionStatus(selectedContent); if (distRes.success) setDistributions(distRes.data || []); }
      await loadData();
    } catch (e: any) { setResult({ success: false, error: e.message }); }
    finally { setLoading(false); }
  };

  const isPlatformLoggedIn = (key: string) => key === 'xiaohongshu' ? xhsStatus?.login?.loggedIn : loginStatusMap[key]?.loggedIn;
  const selectedContentItem = contentList.find(c => c.id === selectedContent);

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">📤</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">分发中心</h1>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Distribution Setup */}
          <div className="lg:col-span-2 space-y-5">
            {/* Platform Login Status */}
            <div className="bg-white border border-[var(--border)] rounded-xl p-4 shadow-[var(--shadow-xs)]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm text-[var(--text-primary)]">平台登录状态</h3>
                <button onClick={loadData} className="text-xs text-[var(--primary)] hover:underline">🔄 刷新</button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {PLATFORMS.map(p => (
                  <div key={p.value} className={`p-3 rounded-lg border text-center ${isPlatformLoggedIn(p.value) ? 'border-[var(--success)]/30 bg-[var(--success-light)]' : 'border-[var(--border)] bg-[var(--bg-subtle)]'}`}>
                    <span className="text-lg block">{p.emoji}</span>
                    <div className="text-xs font-medium mt-0.5 text-[var(--text-primary)]">{p.label}</div>
                    <div className={`text-[10px] mt-0.5 ${isPlatformLoggedIn(p.value) ? 'text-[var(--success)]' : 'text-[var(--error)]'}`}>
                      {isPlatformLoggedIn(p.value) ? '已登录' : '未登录'}
                    </div>
                    {!isPlatformLoggedIn(p.value) && (
                      <button onClick={() => { setLoginModalOpen(true); setPendingPlatforms([p.value]); setLoginStep('select'); }} className="mt-1 text-[10px] px-2 py-0.5 bg-[var(--primary)] text-white rounded hover:bg-[var(--primary-hover)] transition">
                        登录
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Platform Selection */}
            <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-[var(--text-primary)]">选择发布平台</h3>
                <span className="text-xs text-[var(--text-tertiary)]">已选 {selectedPlatforms.length} 个</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {PLATFORMS.map(p => (
                  <button key={p.value} onClick={() => p.ready && togglePlatform(p.value)}
                    className={`relative p-3 rounded-xl border-2 text-center transition ${selectedPlatforms.includes(p.value) ? 'border-[var(--primary)] bg-[var(--primary-light)]' : p.ready ? 'border-[var(--border)] hover:border-[var(--primary)]/50 hover:bg-[var(--bg-subtle)]' : 'border-[var(--border)] opacity-50 cursor-not-allowed'}`}>
                    <span className="text-xl block">{p.emoji}</span>
                    <div className="text-xs font-medium mt-1 text-[var(--text-primary)]">{p.label}</div>
                    {p.ready && (<div className={`text-[10px] mt-0.5 ${isPlatformLoggedIn(p.value) ? 'text-[var(--success)]' : 'text-[var(--text-tertiary)]'}`}>{isPlatformLoggedIn(p.value) ? '✅' : '—'}</div>)}
                    {!p.ready && (<div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">开发中</div>)}
                    {selectedPlatforms.includes(p.value) && (<div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[var(--primary)] rounded-full flex items-center justify-center"><span className="text-white text-xs">✓</span></div>)}
                  </button>
                ))}
              </div>
            </div>

            {/* Content + Schedule */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
                <h3 className="font-semibold text-[var(--text-primary)] mb-3">选择内容</h3>
                <div className="space-y-2 max-h-48 overflow-auto">
                  {contentList.length === 0 ? (
                    <div className="text-center py-6 text-[var(--text-tertiary)] text-sm">还没有内容</div>
                  ) : contentList.map(item => (
                    <button key={item.id} onClick={() => setSelectedContent(item.id)}
                      className={`w-full text-left p-3 rounded-lg border transition text-sm ${selectedContent === item.id ? 'border-[var(--primary)] bg-[var(--primary-light)]' : 'border-[var(--border)] hover:border-[var(--border-hover)]'}`}>
                      <div className="flex items-center gap-2">
                        <span>{item.type === 'text' ? '📝' : item.type === 'image' ? '🖼️' : '🎬'}</span>
                        <span className="font-medium truncate flex-1 text-[var(--text-primary)]">{item.title || '未命名'}</span>
                      </div>
                      <div className="text-xs text-[var(--text-tertiary)] mt-1">{new Date(item.createdAt).toLocaleDateString('zh-CN')} · {item.status}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
                <h3 className="font-semibold text-[var(--text-primary)] mb-3">发布时间</h3>
                <div className="flex gap-2 mb-4">
                  <button onClick={() => setScheduleType('now')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition ${scheduleType === 'now' ? 'bg-[var(--primary)] text-white' : 'border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>⚡ 立即发布</button>
                  <button onClick={() => setScheduleType('scheduled')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition ${scheduleType === 'scheduled' ? 'bg-[var(--primary)] text-white' : 'border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>⏰ 定时发布</button>
                </div>
                {scheduleType === 'scheduled' && (<input type="datetime-local" className="input" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)} />)}
                <div className="mt-4 space-y-2">
                  <button onClick={handleDistribute} disabled={loading || !selectedContent || selectedPlatforms.length === 0}
                    className={`w-full py-3 rounded-lg font-medium transition flex items-center justify-center gap-2 ${loading || !selectedContent || selectedPlatforms.length === 0 ? 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed' : 'bg-[var(--success)] text-white hover:bg-[var(--success)]/90 active:scale-[0.98]'}`}>
                    {loading ? '🔄 发布中...' : `🚀 发布到 ${selectedPlatforms.length} 个平台`}
                  </button>
                  {selectedContentItem && (<p className="text-xs text-[var(--text-tertiary)] text-center">将发布：{selectedContentItem.title || '未命名内容'}</p>)}
                </div>
              </div>
            </div>

            {/* Result */}
            {result && (
              <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
                <h3 className="font-semibold text-[var(--text-primary)] mb-4">发布结果</h3>
                {result?.success ? (
                  <div className="space-y-3">
                    {(result.data || []).map((item: any, i: number) => {
                      const platform = PLATFORMS.find(p => p.value === item.platform);
                      return (
                        <div key={i} className="flex items-center gap-3 p-3 bg-[var(--success-light)] rounded-lg border border-[var(--success)]/20">
                          <span className="text-xl">{platform?.emoji}</span>
                          <div className="flex-1">
                            <div className="font-medium text-sm text-[var(--text-primary)]">{platform?.label}</div>
                            <div className="text-xs text-[var(--success)]">{item.status === 'published' ? '发布成功' : item.status === 'failed' ? '发布失败' : '待发布'}</div>
                          </div>
                          {item.postId && (<span className="text-xs text-[var(--text-tertiary)]">ID: {item.postId}</span>)}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <div className="text-3xl mb-2">❌</div>
                    <p className="text-[var(--error)]">{result.error || JSON.stringify(result)}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Distribution Status */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-[var(--border)] rounded-xl p-4 shadow-[var(--shadow-xs)] sticky top-20">
              <h3 className="font-semibold text-sm text-[var(--text-primary)] mb-4">发布记录</h3>
              {distributions.length === 0 ? (
                <div className="text-center py-8 text-[var(--text-tertiary)] text-sm">暂无发布记录</div>
              ) : (
                <div className="space-y-2 max-h-[600px] overflow-auto">
                  {distributions.map(dist => {
                    const platform = PLATFORMS.find(p => p.value === dist.platform);
                    const statusBadge: Record<string, string> = {
                      pending: 'badge badge-warning', published: 'badge badge-success', failed: 'badge-error', scheduled: 'badge-info', publishing: 'badge badge-primary'
                    };
                    const statusLabels: Record<string, string> = { pending: '待发布', published: '已发布', failed: '失败', scheduled: '已排期', publishing: '发布中' };
                    return (
                      <div key={dist.id} className="p-3 border border-[var(--border)] rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-[var(--text-primary)]">{platform?.emoji} {platform?.label}</span>
                          <span className={statusBadge[dist.status] || 'badge badge-warning'}>{statusLabels[dist.status] || dist.status}</span>
                        </div>
                        {dist.error && (<p className="text-xs text-[var(--error)] mt-1">{dist.error}</p>)}
                        {dist.publishedAt && (<p className="text-xs text-[var(--text-tertiary)] mt-1">{new Date(dist.publishedAt).toLocaleString('zh-CN')}</p>)}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Login Modal */}
      {loginModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setLoginModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-[var(--shadow-xl)] max-w-2xl w-full overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-[var(--primary)] to-purple-600 px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white">需要登录</h3>
                  <p className="text-sm text-white/80">{pendingPlatforms.length > 0 ? `以下 ${pendingPlatforms.length} 个平台尚未登录` : '登录完成后继续发布'}</p>
                </div>
                <button onClick={() => setLoginModalOpen(false)} className="text-white/60 hover:text-white text-2xl">✕</button>
              </div>
            </div>
            <div className="p-6">
              {loginStep === 'select' && (
                <div className="space-y-3">
                  {pendingPlatforms.map(platformKey => {
                    const platform = PLATFORMS.find(p => p.value === platformKey);
                    if (!platform) return null;
                    return (
                      <div key={platformKey} className="flex items-center justify-between p-4 border border-[var(--border)] rounded-xl bg-[var(--bg-subtle)]">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{platform.emoji}</span>
                          <div>
                            <div className="font-medium text-[var(--text-primary)]">{platform.label}</div>
                            <div className="text-xs text-[var(--error)]">未登录</div>
                          </div>
                        </div>
                        <button onClick={() => handlePlatformLogin(platformKey)} className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:bg-[var(--primary-hover)] transition">立即登录 →</button>
                      </div>
                    );
                  })}
                </div>
              )}
              {loginStep === 'logging' && loginPlatform && (
                <div className="space-y-4">
                  <div className="bg-[var(--primary-light)] border border-[var(--primary)]/20 rounded-xl p-6 text-center">
                    <div className="text-4xl mb-4">🔐</div>
                    <h4 className="text-lg font-bold text-[var(--text-primary)] mb-2">即将打开 {loginPlatform.label} 登录页面</h4>
                    <p className="text-sm text-[var(--text-secondary)] mb-6">在新窗口中完成登录后，返回点击"我已登录完成"</p>
                    <button onClick={() => { window.open(loginPlatform.loginUrl, '_blank'); }} className="px-6 py-3 bg-[var(--primary)] text-white rounded-lg font-medium hover:bg-[var(--primary-hover)] transition inline-flex items-center gap-2">🚀 打开登录页面</button>
                    <div className="mt-6 pt-6 border-t border-[var(--border)]">
                      <p className="text-xs text-[var(--text-tertiary)] mb-4">完成登录后，点击下方按钮继续</p>
                      <button onClick={handleLoginComplete} className="w-full max-w-xs mx-auto py-3 bg-[var(--success)] text-white rounded-lg font-medium hover:bg-[var(--success)]/90 transition">✅ 我已登录完成，继续</button>
                    </div>
                  </div>
                </div>
              )}
              {loginStep === 'done' && (
                <div className="text-center py-8">
                  <div className="text-5xl mb-4">🎉</div>
                  <h4 className="text-lg font-bold text-[var(--success)]">登录完成！</h4>
                  <p className="text-sm text-[var(--text-tertiary)] mt-2">正在跳转到发布...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
