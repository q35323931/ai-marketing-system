'use client';

import { useState, useEffect, useRef } from 'react';
import { API_URL, getAuthHeaders } from '@/lib/config';
import Link from 'next/link';

interface Platform {
  name: string; displayName: string; emoji: string; available: boolean; loggedIn: boolean; accountInfo: any; lastLoginAt: string | null;
}

type LoginState = 'idle' | 'loading' | 'show-qr' | 'browser-opened' | 'polling' | 'success' | 'error';

export default function PlatformsPage() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [loading, setLoading] = useState(true);
  const [loginModal, setLoginModal] = useState<Platform | null>(null);
  const [qrcode, setQrcode] = useState('');
  const [loginState, setLoginState] = useState<LoginState>('idle');
  const [message, setMessage] = useState('');
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { loadPlatforms(); }, []);
  useEffect(() => { return () => { if (pollTimerRef.current) clearInterval(pollTimerRef.current); }; }, []);

  async function loadPlatforms() {
    setLoading(true);
    try { const res = await fetch(`${API_URL}/api/platforms`, { headers: getAuthHeaders() }); const data = await res.json(); if (data.success) setPlatforms(data.platforms || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  function startPolling(platformName: string, onLoggedIn: () => void, onTimeout: () => void) {
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    let attempts = 0; const maxAttempts = 40;
    pollTimerRef.current = setInterval(async () => {
      attempts++;
      try { const res = await fetch(`${API_URL}/api/platforms/${platformName}/status`, { headers: getAuthHeaders() }); const data = await res.json(); if (data.success?.data?.loggedIn || data.data?.loggedIn) { if (pollTimerRef.current) clearInterval(pollTimerRef.current); onLoggedIn(); return; } } catch {}
      if (attempts >= maxAttempts) { if (pollTimerRef.current) clearInterval(pollTimerRef.current); onTimeout(); }
    }, 2000);
  }

  async function handleLogin(platform: Platform) {
    setLoginModal(platform); setMessage(''); setQrcode(''); setLoginState('loading');
    try {
      const res = await fetch(`${API_URL}/api/platforms/${platform.name}/login`, { method: 'POST', headers: getAuthHeaders(), body: '{}' });
      const data = await res.json();
      const qr = data.success?.data?.qrcode || data.data?.qrcode || '';
      if (qr === 'already-logged-in') { setLoginState('success'); setMessage('✅ 已处于登录状态'); setTimeout(() => { closeModal(); loadPlatforms(); }, 1500); return; }
      if (qr === 'browser-opened') { setLoginState('browser-opened'); setMessage(''); startPolling(platform.name, () => { setLoginState('success'); setMessage('✅ ' + platform.displayName + ' 登录成功！'); setTimeout(() => { closeModal(); loadPlatforms(); }, 2000); }, () => { setLoginState('error'); setMessage('⏰ 登录超时，请重试'); }); return; }
      if (qr) { setQrcode(qr); setLoginState('show-qr'); startPolling(platform.name, () => { setLoginState('success'); setMessage('✅ ' + platform.displayName + ' 登录成功！'); setTimeout(() => { closeModal(); loadPlatforms(); }, 2000); }, () => { setLoginState('error'); setMessage('⏰ 二维码已过期，请重试'); }); return; }
      setLoginState('error'); setMessage('❌ 获取登录信息失败');
    } catch (e: any) { setLoginState('error'); setMessage('❌ ' + e.message); }
  }

  function closeModal() { if (pollTimerRef.current) clearInterval(pollTimerRef.current); setLoginModal(null); setLoginState('idle'); setMessage(''); setQrcode(''); }

  async function handleLogout(platform: Platform) {
    try { await fetch(`${API_URL}/api/platforms/${platform.name}/logout`, { method: 'POST', headers: getAuthHeaders() }); loadPlatforms(); } catch (e) { console.error(e); }
  }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">📱</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">平台管理</h1>
          </div>
          <Link href="/" className="text-sm text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition">返回首页</Link>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-white border border-[var(--border)] rounded-xl p-5 shadow-[var(--shadow-xs)]"><div className="text-2xl font-bold text-[var(--text-primary)]">{platforms.filter(p => p.available).length}</div><div className="text-sm text-[var(--text-secondary)]">可用平台</div></div>
          <div className="bg-white border border-[var(--border)] rounded-xl p-5 shadow-[var(--shadow-xs)]"><div className="text-2xl font-bold text-[var(--success)]">{platforms.filter(p => p.loggedIn).length}</div><div className="text-sm text-[var(--text-secondary)]">已登录</div></div>
          <div className="bg-white border border-[var(--border)] rounded-xl p-5 shadow-[var(--shadow-xs)]"><div className="text-2xl font-bold text-[var(--text-tertiary)]">{platforms.filter(p => !p.available).length}</div><div className="text-sm text-[var(--text-secondary)]">开发中</div></div>
        </div>

        {/* Platform Grid */}
        {loading ? (
          <div className="text-center py-12 text-[var(--text-tertiary)]">加载中...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {platforms.map(p => (
              <div key={p.name} className="bg-white border border-[var(--border)] rounded-xl overflow-hidden shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-md)] transition-shadow">
                <div className={`px-4 py-3 flex items-center gap-3 ${p.loggedIn ? 'bg-[var(--success-light)]' : 'bg-[var(--bg-subtle)]'}`}>
                  <span className="text-2xl">{p.emoji}</span>
                  <div className="flex-1">
                    <div className="font-medium text-[var(--text-primary)]">{p.displayName}</div>
                    <div className="text-xs text-[var(--text-tertiary)]">{p.name}</div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${p.loggedIn ? 'bg-[var(--success)] text-white' : p.available ? 'bg-[var(--warning-light)] text-[var(--warning)]' : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)]'}`}>
                    {p.loggedIn ? '✅ 已登录' : p.available ? '⚠️ 未登录' : '🚧 开发中'}
                  </span>
                </div>
                <div className="p-4">
                  {p.loggedIn && p.accountInfo && (<div className="text-xs text-[var(--text-secondary)] mb-1">账号: {p.accountInfo.username || p.accountInfo.nickname || '未知'}</div>)}
                  {p.loggedIn && p.lastLoginAt && (<div className="text-xs text-[var(--text-tertiary)] mb-3">最后登录: {new Date(p.lastLoginAt).toLocaleString('zh-CN')}</div>)}
                  <div className="flex gap-2">
                    {!p.loggedIn ? (
                      <button onClick={() => handleLogin(p)} disabled={!p.available} className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${p.available ? 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]' : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed'}`}>
                        {p.available ? '🔐 登录' : '开发中'}
                      </button>
                    ) : (
                      <button onClick={() => handleLogout(p)} className="flex-1 py-2 rounded-lg text-sm font-medium border border-[var(--error)]/30 text-[var(--error)] hover:bg-[var(--error-light)] transition">🚪 退出登录</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Login Modal */}
        {loginModal && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={closeModal}>
            <div className="bg-white rounded-xl shadow-[var(--shadow-xl)] max-w-sm w-full overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{loginModal.emoji}</span>
                  <h3 className="font-medium text-[var(--text-primary)]">{loginModal.displayName} 登录</h3>
                </div>
                <button onClick={closeModal} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] text-2xl">×</button>
              </div>
              <div className="p-6">
                {loginState === 'success' && (<div className="text-center py-6"><div className="text-4xl mb-3">✅</div><p className="text-lg font-medium text-[var(--success)]">{message}</p></div>)}
                {loginState === 'error' && (<div className="text-center py-6"><div className="text-4xl mb-3">❌</div><p className="text-lg font-medium text-[var(--error)] mb-4">{message}</p><button onClick={() => handleLogin(loginModal)} className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg hover:bg-[var(--primary-hover)] text-sm">重试</button></div>)}
                {loginState === 'show-qr' && qrcode && (<div className="text-center"><div className="inline-block p-4 bg-white border border-[var(--border)] rounded-xl mb-4"><img src={qrcode} alt="登录二维码" className="w-48 h-48 object-contain" /></div><p className="text-[var(--text-secondary)] mb-2">请用{loginModal.displayName} App 扫码</p><p className="text-sm text-[var(--text-tertiary)]">等待扫码中...</p></div>)}
                {loginState === 'browser-opened' && (<div className="text-center py-4"><div className="text-4xl mb-3">📱</div><p className="text-base font-medium text-[var(--text-primary)] mb-2">请在弹出的浏览器窗口中扫码登录</p><p className="text-sm text-[var(--text-secondary)] mb-4">系统已打开{loginModal.displayName}登录页面<br/>请用手机App扫描窗口中的二维码</p><div className="flex items-center justify-center gap-2 text-sm text-[var(--primary)]"><div className="loading-spinner"></div><span>等待登录确认中...</span></div></div>)}
                {loginState === 'loading' && (<div className="text-center py-8"><div className="loading-spinner text-3xl mb-3 mx-auto"></div><p className="text-[var(--text-secondary)]">正在打开登录页面...</p></div>)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
