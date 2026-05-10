'use client';

import { useState, useEffect } from 'react';
import { getAccounts, getAccountSummary, deletePlatformAccount } from '@/lib/api';
import { API_URL, getAuthHeaders } from '@/lib/config';

const PLATFORMS: Record<string, { name: string; emoji: string; badge: string }> = {
  xiaohongshu: { name: '小红书', emoji: '📕', badge: 'bg-[var(--error-light)] text-[var(--error)]' },
  zhihu: { name: '知乎', emoji: '💡', badge: 'badge badge-primary' },
  toutiao: { name: '头条', emoji: '📰', badge: 'bg-[var(--accent-light)] text-[var(--accent)]' },
  douyin: { name: '抖音', emoji: '🎵', badge: 'bg-pink-50 text-pink-600' },
  kuaishou: { name: '快手', emoji: '🎬', badge: 'bg-purple-50 text-purple-600' },
  bilibili: { name: 'B站', emoji: '📺', badge: 'bg-blue-50 text-blue-500' },
  xianyu: { name: '闲鱼', emoji: '🐟', badge: 'badge badge-warning' },
  taobao: { name: '淘宝', emoji: '🛒', badge: 'bg-red-50 text-red-600' },
  '58tongcheng': { name: '58同城', emoji: '🏠', badge: 'badge badge-success' },
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showSave, setShowSave] = useState<string | null>(null);
  const [saveForm, setSaveForm] = useState({ authType: 'cookie', authData: '' });

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try { const [accRes, sumRes] = await Promise.all([getAccounts(), getAccountSummary()]); if (accRes.success) setAccounts(accRes.data || []); if (sumRes.success) setSummary(sumRes.data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handleOpenLogin(platform: string) {
    try { const res = await fetch(`${API_URL}/api/platforms/${platform}/login`, { method: 'POST', headers: getAuthHeaders() }); const data = await res.json(); if (data.success && data.data?.qrcode) { const w = window.open('', '_blank', 'width=400,height=400'); if (w) { w.document.write(`<div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;"><div style="text-align:center;"><h2>扫码登录 ${PLATFORMS[platform]?.name}</h2><img src="${data.data.qrcode}" style="max-width:300px;margin:20px 0;" /><p style="color:#666;font-size:14px;">请在${data.data.scanTimeout}秒内扫码</p></div></div>`); } } }
    catch (e) { console.error(e); }
  }

  async function handleSaveAuth(platform: string) {
    if (!saveForm.authData.trim()) return;
    await fetch(`${API_URL}/api/accounts/${platform}/save-auth`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ authType: saveForm.authType, authData: saveForm.authData.trim() }) });
    setShowSave(null); setSaveForm({ authType: 'cookie', authData: '' }); loadData();
  }

  async function handleDelete(platform: string) { if (!confirm(`确定删除 ${PLATFORMS[platform]?.name} 的登录信息？`)) return; await deletePlatformAccount(platform); loadData(); }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">🔑</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">账号管理</h1>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Summary */}
        {summary && (
          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-white border border-[var(--border)] rounded-xl p-4 shadow-[var(--shadow-xs)]"><div className="text-2xl font-bold text-[var(--text-primary)]">{summary.total}</div><div className="text-xs text-[var(--text-secondary)]">总账号</div></div>
            <div className="bg-white border border-[var(--border)] rounded-xl p-4 shadow-[var(--shadow-xs)]"><div className="text-2xl font-bold text-[var(--success)]">{summary.active}</div><div className="text-xs text-[var(--text-secondary)]">已登录</div></div>
            <div className="bg-white border border-[var(--border)] rounded-xl p-4 shadow-[var(--shadow-xs)]"><div className="text-2xl font-bold text-[var(--error)]">{summary.expired}</div><div className="text-xs text-[var(--text-secondary)]">未登录/过期</div></div>
          </div>
        )}

        {/* Account List */}
        {loading ? (
          <div className="text-center py-12 text-[var(--text-tertiary)]">加载中...</div>
        ) : (
          <div className="grid gap-3 max-w-3xl">
            {accounts.map(acc => { const p = PLATFORMS[acc.platform] || { name: acc.platform, emoji: '📝', badge: 'badge badge-warning' }; return (
              <div key={acc.platform} className="bg-white border border-[var(--border)] rounded-xl p-5 shadow-[var(--shadow-xs)]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{p.emoji}</span>
                    <div>
                      <div className="font-medium text-[var(--text-primary)]">{p.name}</div>
                      <div className="text-xs text-[var(--text-tertiary)]">{acc.loggedIn ? `已登录${acc.lastLoginAt ? ' · 上次: ' + new Date(acc.lastLoginAt).toLocaleString('zh-CN') : ''}` : '未登录'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleOpenLogin(acc.platform)} className="btn-primary text-xs">扫码登录</button>
                    <button onClick={() => { setShowSave(acc.platform); setSaveForm({ authType: 'cookie', authData: '' }); }} className="btn-secondary text-xs">手动保存</button>
                    {acc.loggedIn && (<button onClick={() => handleDelete(acc.platform)} className="text-xs text-[var(--text-tertiary)] hover:text-[var(--error)] transition px-2 py-1.5">删除</button>)}
                  </div>
                </div>
              </div>
            ); })}
          </div>
        )}

        {/* Save Auth Modal */}
        {showSave && PLATFORMS[showSave] && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowSave(null)}>
            <div className="bg-white rounded-xl shadow-[var(--shadow-xl)] p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
              <h2 className="text-lg font-bold text-[var(--text-primary)] mb-1">手动保存 {PLATFORMS[showSave].emoji} {PLATFORMS[showSave].name} 登录信息</h2>
              <p className="text-xs text-[var(--text-tertiary)] mb-3">从浏览器开发者工具中复制 cookie 或 token 粘贴到下方</p>
              <select className="input mb-3" value={saveForm.authType} onChange={e => setSaveForm({...saveForm, authType: e.target.value})}>
                <option value="cookie">Cookie</option><option value="token">Token</option><option value="other">其他</option>
              </select>
              <textarea className="textarea font-mono" rows={4} placeholder="粘贴 cookie 或 token..." value={saveForm.authData} onChange={e => setSaveForm({...saveForm, authData: e.target.value})} />
              <div className="flex justify-end gap-2 mt-5">
                <button onClick={() => setShowSave(null)} className="btn-secondary">取消</button>
                <button onClick={() => handleSaveAuth(showSave)} className="btn-primary">保存</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
