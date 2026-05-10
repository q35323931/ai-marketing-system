'use client';

import { useState, useEffect } from 'react';
import { getAuthHeaders } from '@/lib/config';
import { getCalendar, getCalendarStats, createCalendarItem, updateCalendarItem, deleteCalendarItem, calendarFromRemix } from '@/lib/api';

const PLATFORMS: Record<string, { name: string; emoji: string; badge: string }> = {
  xiaohongshu: { name: '小红书', emoji: '📕', badge: 'bg-[var(--error-light)] text-[var(--error)]' },
  zhihu: { name: '知乎', emoji: '💡', badge: 'badge badge-primary' },
  toutiao: { name: '头条', emoji: '📰', badge: 'bg-[var(--accent-light)] text-[var(--accent)]' },
  douyin: { name: '抖音', emoji: '🎵', badge: 'bg-pink-50 text-pink-600' },
  xianyu: { name: '闲鱼', emoji: '🐟', badge: 'badge badge-warning' },
  taobao: { name: '淘宝', emoji: '🛒', badge: 'bg-red-50 text-red-600' },
  '58tongcheng': { name: '58同城', emoji: '🏠', badge: 'badge badge-success' },
};

const STATUS_LABELS: Record<string, string> = { draft: '草稿', scheduled: '已排期', published: '已发布', cancelled: '已取消' };

export default function CalendarPage() {
  const [items, setItems] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showRemix, setShowRemix] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', platform: 'xiaohongshu', scheduledTime: '', tags: '' });

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try { const [calRes, statsRes] = await Promise.all([getCalendar(), getCalendarStats()]); if (calRes.success) setItems(calRes.data || []); if (statsRes.success) setStats(statsRes.data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handleCreate() {
    const r = await createCalendarItem({ ...form, tags: form.tags ? form.tags.split(',').map(t => t.trim()) : [], scheduledTime: form.scheduledTime || new Date().toISOString() });
    if (r.success) { setForm({ title: '', content: '', platform: 'xiaohongshu', scheduledTime: '', tags: '' }); setShowCreate(false); loadData(); }
  }

  async function handleRemixCreate() {
    const source = (document.getElementById('remix-source') as HTMLTextAreaElement)?.value;
    const platforms = Array.from((document.querySelectorAll('[name="remix-platform"]:checked') as NodeListOf<HTMLInputElement>)).map(e => e.value);
    if (!source || platforms.length === 0) return;
    const r = await calendarFromRemix({ sourceContent: source, platforms, scheduledTime: new Date().toISOString() });
    if (r.success) { setShowRemix(false); loadData(); }
  }

  async function handleDelete(id: number) { if (!confirm('确定删除？')) return; await deleteCalendarItem(id); loadData(); }
  async function handleStatusChange(id: number, status: string) { await updateCalendarItem(id, { status }); loadData(); }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">📅</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">内容日历</h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowRemix(true)} className="btn-secondary text-xs">🔄 Remix 批量生成</button>
            <button onClick={() => setShowCreate(true)} className="btn-primary text-xs">+ 新建</button>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-5 gap-3 mb-5">
            {[{ label: '总内容', value: stats.total }, { label: '草稿', value: stats.draft }, { label: '已排期', value: stats.scheduled }, { label: '已发布', value: stats.published }, { label: '本周计划', value: stats.thisWeek }].map((s, i) => (
              <div key={i} className="bg-white border border-[var(--border)] rounded-xl p-4 shadow-[var(--shadow-xs)]">
                <div className="text-2xl font-bold text-[var(--text-primary)]">{s.value}</div>
                <div className="text-xs text-[var(--text-secondary)]">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="text-center py-12 text-[var(--text-tertiary)]">加载中...</div>
        ) : items.length === 0 ? (
          <div className="bg-white border border-[var(--border)] rounded-xl p-12 text-center">
            <span className="text-4xl">📅</span>
            <p className="text-[var(--text-secondary)] mt-3">暂无内容排期</p>
            <button onClick={() => setShowCreate(true)} className="mt-3 btn-primary">创建第一条内容</button>
          </div>
        ) : (
          <div className="bg-white border border-[var(--border)] rounded-xl shadow-[var(--shadow-xs)] overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-subtle)] border-b border-[var(--border)]">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider">标题</th>
                  <th className="text-left px-4 py-3 font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider">平台</th>
                  <th className="text-left px-4 py-3 font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider">计划时间</th>
                  <th className="text-left px-4 py-3 font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider">状态</th>
                  <th className="text-right px-4 py-3 font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => { const p = PLATFORMS[item.platform] || { name: item.platform, emoji: '📝', badge: 'badge badge-warning' }; return (
                  <tr key={item.id} className="border-b border-[var(--border)] hover:bg-[var(--bg-hover)] transition-colors last:border-b-0">
                    <td className="px-4 py-3 font-medium text-[var(--text-primary)] max-w-xs truncate">{item.title}</td>
                    <td className="px-4 py-3"><span className={`badge ${p.badge}`}>{p.emoji} {p.name}</span></td>
                    <td className="px-4 py-3 text-[var(--text-secondary)] text-xs">{new Date(item.scheduledTime).toLocaleString('zh-CN')}</td>
                    <td className="px-4 py-3">
                      <select value={item.status} onChange={e => handleStatusChange(item.id, e.target.value)} className={`badge cursor-pointer ${item.status === 'published' ? 'badge-success' : item.status === 'scheduled' ? 'badge-info' : item.status === 'cancelled' ? 'badge-error' : 'badge-warning'}`}>
                        {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDelete(item.id)} className="text-[var(--text-tertiary)] hover:text-[var(--error)] transition text-xs">删除</button>
                    </td>
                  </tr>
                ); })}
              </tbody>
            </table>
          </div>
        )}

        {/* Create Modal */}
        {showCreate && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowCreate(false)}>
            <div className="bg-white rounded-xl shadow-[var(--shadow-xl)] p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
              <h2 className="text-lg font-bold text-[var(--text-primary)] mb-4">新建内容排期</h2>
              <div className="space-y-3">
                <input className="input" placeholder="标题" value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
                <textarea className="textarea" rows={3} placeholder="内容" value={form.content} onChange={e => setForm({...form, content: e.target.value})} />
                <select className="input" value={form.platform} onChange={e => setForm({...form, platform: e.target.value})}>
                  {Object.entries(PLATFORMS).map(([k, v]) => <option key={k} value={k}>{v.emoji} {v.name}</option>)}
                </select>
                <input type="datetime-local" className="input" value={form.scheduledTime} onChange={e => setForm({...form, scheduledTime: e.target.value})} />
                <input className="input" placeholder="标签（逗号分隔）" value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} />
              </div>
              <div className="flex justify-end gap-2 mt-5">
                <button onClick={() => setShowCreate(false)} className="btn-secondary">取消</button>
                <button onClick={handleCreate} className="btn-primary">创建</button>
              </div>
            </div>
          </div>
        )}

        {/* Remix Modal */}
        {showRemix && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowRemix(false)}>
            <div className="bg-white rounded-xl shadow-[var(--shadow-xl)] p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
              <h2 className="text-lg font-bold text-[var(--text-primary)] mb-1">🔄 Remix 批量生成</h2>
              <p className="text-xs text-[var(--text-tertiary)] mb-3">输入一段内容，自动为每个平台生成排期项</p>
              <textarea id="remix-source" className="textarea" rows={4} placeholder="输入原始内容..." />
              <div className="flex flex-wrap gap-2 my-4">
                {Object.entries(PLATFORMS).map(([k, v]) => (<label key={k} className="flex items-center gap-1.5 px-3 py-1.5 border border-[var(--border)] rounded-lg text-sm cursor-pointer hover:bg-[var(--bg-subtle)] transition"><input type="checkbox" name="remix-platform" value={k} defaultChecked className="w-3.5 h-3.5 rounded" />{v.emoji} {v.name}</label>))}
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowRemix(false)} className="btn-secondary">取消</button>
                <button onClick={handleRemixCreate} className="btn-accent">生成排期</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
