'use client';

import { useState, useEffect } from 'react';
import { API_URL, getAuthHeaders } from '@/lib/config';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [configs, setConfigs] = useState<Record<string, { value: string; category: string }>>({});
  const [form, setForm] = useState({
    openrouter_api_key: '', openrouter_base_url: 'https://openrouter.ai/api/v1', bailian_model: 'qwen/qwen3-235b-a22b',
    dashscope_api_key: '', minimax_api_key: '', music_api_key: '',
    platform_refresh_interval: '30', auto_save_drafts: 'true', default_platforms: 'xiaohongshu,douyin,zhihu'
  });

  const models = [
    { value: 'qwen/qwen3-235b-a22b', label: 'Qwen3-235B（推荐，性价比高）' }, { value: 'anthropic/claude-sonnet-4', label: 'Claude Sonnet 4（效果最好）' },
    { value: 'openai/gpt-4.1', label: 'GPT-4.1（稳定可靠）' }, { value: 'google/gemini-2.5-pro', label: 'Gemini 2.5 Pro（长文本强）' },
    { value: 'qwen/qwen-plus', label: 'Qwen Plus' }, { value: 'qwen/qwen-turbo', label: 'Qwen Turbo（最便宜）' }, { value: 'qwen/qwen-max', label: 'Qwen Max（最强效果）' },
  ];

  useEffect(() => { loadConfigs(); }, []);

  async function loadConfigs() {
    setLoading(true); setMessage('');
    try {
      const res = await fetch(`${API_URL}/api/settings`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        setConfigs(data.data);
        setForm(prev => ({
          ...prev,
          openrouter_api_key: data.data.openrouter_api_key?.value || '', openrouter_base_url: data.data.openrouter_base_url?.value || 'https://openrouter.ai/api/v1',
          bailian_model: data.data.bailian_model?.value || 'qwen/qwen3-235b-a22b', dashscope_api_key: data.data.dashscope_api_key?.value || '',
          minimax_api_key: data.data.minimax_api_key?.value || '', music_api_key: data.data.music_api_key?.value || '',
          platform_refresh_interval: data.data.platform_refresh_interval?.value || '30', auto_save_drafts: data.data.auto_save_drafts?.value || 'true',
          default_platforms: data.data.default_platforms?.value || 'xiaohongshu,douyin,zhihu'
        }));
      }
    } catch { setMessage('❌ 加载配置失败'); }
    finally { setLoading(false); }
  }

  async function handleSave() {
    setSaving(true); setMessage('');
    try {
      const updates: Record<string, string> = {};
      if (form.openrouter_api_key.trim()) updates.openrouter_api_key = form.openrouter_api_key.trim();
      if (form.openrouter_base_url.trim()) updates.openrouter_base_url = form.openrouter_base_url.trim();
      if (form.bailian_model.trim()) updates.bailian_model = form.bailian_model.trim();
      if (form.dashscope_api_key.trim()) updates.dashscope_api_key = form.dashscope_api_key.trim();
      if (form.minimax_api_key.trim()) updates.minimax_api_key = form.minimax_api_key.trim();
      if (form.music_api_key.trim()) updates.music_api_key = form.music_api_key.trim();
      if (form.platform_refresh_interval.trim()) updates.platform_refresh_interval = form.platform_refresh_interval;
      updates.auto_save_drafts = form.auto_save_drafts;
      if (form.default_platforms.trim()) updates.default_platforms = form.default_platforms;
      const res = await fetch(`${API_URL}/api/settings`, { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify(updates) });
      const data = await res.json();
      if (data.success) { setMessage('✅ 配置已保存！'); loadConfigs(); setTimeout(() => setMessage(''), 3000); }
      else { setMessage('❌ 保存失败：' + (data.error || '未知错误')); }
    } catch (e: any) { setMessage('❌ 保存失败：' + e.message); }
    finally { setSaving(false); }
  }

  const hasTextAI = form.openrouter_api_key.trim() || configs.openrouter_api_key?.value;
  const hasImageAI = form.dashscope_api_key.trim() || configs.dashscope_api_key?.value;
  const hasMusicAI = form.minimax_api_key.trim() || form.music_api_key.trim() || configs.minimax_api_key?.value || configs.music_api_key?.value;

  if (loading) return (<div className="min-h-screen flex items-center justify-center"><div className="text-center"><div className="loading-spinner mx-auto mb-3"></div><p className="text-[var(--text-secondary)]">加载配置...</p></div></div>);

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">⚙️</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">系统设置</h1>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-6 space-y-5">
        {/* Status Bar */}
        <div className="grid grid-cols-2 gap-3">
          <div className={`p-4 rounded-xl border ${hasTextAI ? 'bg-[var(--success-light)] border-[var(--success)]/30' : 'bg-[var(--warning-light)] border-[var(--warning)]/30'}`}>
            <div className="flex items-center gap-2">
              <span className="text-lg">{hasTextAI ? '✅' : '⚠️'}</span>
              <div>
                <div className="font-medium text-sm text-[var(--text-primary)]">文本生成</div>
                <div className="text-xs text-[var(--text-secondary)]">{hasTextAI ? `模型: ${form.bailian_model || configs.bailian_model?.value || '未设置'}` : '需要配置 API Key'}</div>
              </div>
            </div>
          </div>
          <div className={`p-4 rounded-xl border ${hasImageAI ? 'bg-[var(--success-light)] border-[var(--success)]/30' : 'bg-[var(--warning-light)] border-[var(--warning)]/30'}`}>
            <div className="flex items-center gap-2">
              <span className="text-lg">{hasImageAI ? '✅' : '⚠️'}</span>
              <div>
                <div className="font-medium text-sm text-[var(--text-primary)]">图片/视频生成</div>
                <div className="text-xs text-[var(--text-secondary)]">{hasImageAI ? '已配置 DashScope' : '需要配置 DashScope'}</div>
              </div>
            </div>
          </div>
        </div>

        {message && (<div className={`p-3 rounded-lg text-sm ${message.includes('✅') ? 'bg-[var(--success-light)] text-[var(--success)] border border-[var(--success)]/20' : 'bg-[var(--error-light)] text-[var(--error)] border border-[var(--error)]/20'}`}>{message}</div>)}

        {/* OpenRouter */}
        <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
          <h3 className="font-semibold text-[var(--text-primary)] mb-1">🧠 文本生成配置</h3>
          <p className="text-xs text-[var(--text-tertiary)] mb-4">前往 <a href="https://openrouter.ai/keys" target="_blank" className="text-[var(--primary)] hover:underline">openrouter.ai/keys</a> 获取 API Key</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">API Key <span className="text-[var(--error)]">*</span></label>
              <input type="password" className="input font-mono" placeholder="sk-or-v1-xxxxxxxxxxxxxxxx" value={form.openrouter_api_key} onChange={e => setForm({ ...form, openrouter_api_key: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Base URL</label>
                <input className="input font-mono" value={form.openrouter_base_url} onChange={e => setForm({ ...form, openrouter_base_url: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">模型</label>
                <select className="input" value={form.bailian_model} onChange={e => setForm({ ...form, bailian_model: e.target.value })}>
                  {models.map(m => (<option key={m.value} value={m.value}>{m.label}</option>))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* DashScope */}
        <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
          <h3 className="font-semibold text-[var(--text-primary)] mb-1">🎨 图片/视频生成配置</h3>
          <p className="text-xs text-[var(--text-tertiary)] mb-4">前往 <a href="https://bailian.console.aliyun.com/" target="_blank" className="text-[var(--primary)] hover:underline">阿里云百炼</a> 获取 API Key</p>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">DashScope API Key</label>
            <input type="password" className="input font-mono" placeholder="sk-xxxxxxxxxxxxxxxx" value={form.dashscope_api_key} onChange={e => setForm({ ...form, dashscope_api_key: e.target.value })} />
            <p className="text-xs text-[var(--text-tertiary)] mt-1">可选，仅用于图片和视频生成</p>
          </div>
        </div>

        {/* MiniMax */}
        <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
          <h3 className="font-semibold text-[var(--text-primary)] mb-1">🎵 音乐/语音生成配置</h3>
          <p className="text-xs text-[var(--text-tertiary)] mb-4">MiniMax API Key，用于音乐和语音生成功能</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">MiniMax API Key</label>
              <input type="password" className="input font-mono" placeholder="sk-xxxxxxxx" value={form.minimax_api_key} onChange={e => setForm({ ...form, minimax_api_key: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Music API Key</label>
              <input type="password" className="input font-mono" placeholder="xxxxxxxx" value={form.music_api_key} onChange={e => setForm({ ...form, music_api_key: e.target.value })} />
            </div>
          </div>
        </div>

        {/* Platform */}
        <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
          <h3 className="font-semibold text-[var(--text-primary)] mb-4">📱 平台管理</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">默认发布平台</label>
              <input className="input" placeholder="xiaohongshu,douyin,zhihu" value={form.default_platforms} onChange={e => setForm({ ...form, default_platforms: e.target.value })} />
              <p className="text-xs text-[var(--text-tertiary)] mt-1">逗号分隔的平台名</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">热点刷新间隔（分钟）</label>
              <input type="number" className="input" value={form.platform_refresh_interval} onChange={e => setForm({ ...form, platform_refresh_interval: e.target.value })} />
            </div>
          </div>
        </div>

        {/* General */}
        <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
          <h3 className="font-semibold text-[var(--text-primary)] mb-4">⚙️ 通用设置</h3>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 rounded" checked={form.auto_save_drafts === 'true'} onChange={e => setForm({ ...form, auto_save_drafts: e.target.checked ? 'true' : 'false' })} />
            <span className="text-sm text-[var(--text-primary)]">自动生成后保存草稿</span>
          </label>
        </div>

        {/* Save */}
        <div className="flex items-center justify-end gap-3">
          <button onClick={loadConfigs} className="btn-secondary">🔄 重置</button>
          <button onClick={handleSave} disabled={saving} className={`btn-primary ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}>{saving ? '保存中...' : '💾 保存配置'}</button>
        </div>
      </div>
    </div>
  );
}
