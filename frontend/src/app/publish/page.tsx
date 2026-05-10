'use client';
import { useState, useEffect } from 'react';
import { Send, CheckCircle } from 'lucide-react';

const API = 'http://localhost:3003';
const getHeaders = () => {
  const token = localStorage.getItem('token') || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOiJkZXYiLCJpYXQiOjE3NzYzOTcxODgsImV4cCI6MTgwNzkzMzE4OH0.pTwOWz8E1x0yo9pqnKIkN5DwH4TBdqSMQQkhTF9Cb6Y';
  return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
};

const PLATFORMS = ['xiaohongshu', 'zhihu', 'douyin', 'toutiao', 'bilibili', 'kuaishou'];
const PLATFORM_NAMES: Record<string, string> = { xiaohongshu: '小红书', zhihu: '知乎', douyin: '抖音', toutiao: '今日头条', bilibili: 'B站', kuaishou: '快手' };
const PLATFORM_ICONS: Record<string, string> = { xiaohongshu: '[小]', zhihu: '[知]', douyin: '[抖]', toutiao: '[头]', bilibili: '[B]', kuaishou: '[快]' };

type Tab = 'tasks' | 'accounts';

export default function PublishPage() {
  const [activeTab, setActiveTab] = useState<Tab>('tasks');
  const [tasks, setTasks] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ platform: '', title: '', content: '', tags: '', scheduledTime: '' });
  const [message, setMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => { loadData(); }, [activeTab, statusFilter]);

  async function loadData() {
    setLoading(true);
    try {
      if (activeTab === 'tasks') {
        const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
        const res = await fetch(`${API}/api/publish/tasks${params}`, { headers: getHeaders() });
        const data = await res.json();
        setTasks(data.success ? data.data : []);
      } else {
        const res = await fetch(`${API}/api/publish/accounts`, { headers: getHeaders() });
        const data = await res.json();
        setAccounts(data.success ? data.data : []);
      }
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setMessage('');
    if (!formData.platform || !formData.title || !formData.content) { setMessage('[必填] 平台、标题和内容为必填'); return; }
    try {
      const res = await fetch(`${API}/api/publish/tasks`, { method: 'POST', headers: getHeaders(), body: JSON.stringify({ ...formData, scheduledTime: formData.scheduledTime || undefined }) });
      const data = await res.json();
      if (data.success) { setMessage('[创建成功] 发布任务已创建'); setShowForm(false); setFormData({ platform: '', title: '', content: '', tags: '', scheduledTime: '' }); loadData(); }
      else { setMessage('[错误] ' + data.message); }
    } catch { setMessage('[失败] 创建失败'); }
  }

  async function handleDeleteTask(id: number) {
    if (!confirm('确定删除此任务？')) return;
    try { const res = await fetch(`${API}/api/publish/tasks/${id}`, { method: 'DELETE', headers: getHeaders() }); if ((await res.json()).success) loadData(); } catch {}
  }

  async function handleDeleteAccount(id: number) {
    if (!confirm('确定删除此账号？')) return;
    try { const res = await fetch(`${API}/api/publish/accounts/${id}`, { method: 'DELETE', headers: getHeaders() }); if ((await res.json()).success) loadData(); } catch {}
  }

  const statusColors: Record<string, string> = { pending: 'badge badge-warning', processing: 'badge badge-primary', success: 'badge badge-success', failed: 'badge-error' };
  const statusNames: Record<string, string> = { pending: '待发布', processing: '发布中', success: '已发布', failed: '失败' };

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Send className="w-6 h-6 text-[var(--primary)]" />
            <h1 className="text-base font-semibold text-[var(--text-primary)]">发布中心</h1>
          </div>
          {activeTab === 'tasks' && (<button onClick={() => setShowForm(!showForm)} className="btn-primary text-sm">+ 新建任务</button>)}
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Tabs */}
        <div className="flex gap-1 bg-white border border-[var(--border)] rounded-lg p-1 w-fit mb-5">
          <button onClick={() => setActiveTab('tasks')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === 'tasks' ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>发布任务</button>
          <button onClick={() => setActiveTab('accounts')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === 'accounts' ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>平台账号</button>
        </div>

        {activeTab === 'tasks' && (
          <>
            {/* Status Filter */}
            <div className="flex gap-2 mb-4">
              {['all', 'pending', 'processing', 'success', 'failed'].map(s => (<button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1 rounded-full text-xs font-medium transition ${statusFilter === s ? 'bg-[var(--primary)] text-white' : 'bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:bg-[var(--bg-subtle)]'}`}>{s === 'all' ? '全部' : statusNames[s]}</button>))}
            </div>

            {/* Task Form */}
            {showForm && (
              <div className="bg-white border border-[var(--border)] rounded-xl p-6 mb-5 shadow-[var(--shadow-xs)]">
                <h3 className="font-semibold text-[var(--text-primary)] mb-4">新建发布任务</h3>
                <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">平台 *</label>
                    <select value={formData.platform} onChange={(e) => setFormData({ ...formData, platform: e.target.value })} className="input" required>
                      <option value="">选择平台</option>
                      {PLATFORMS.map(p => <option key={p} value={p}>{PLATFORM_ICONS[p]} {PLATFORM_NAMES[p]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">标题 *</label>
                    <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="input" placeholder="发布标题" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">内容 *</label>
                    <textarea value={formData.content} onChange={(e) => setFormData({ ...formData, content: e.target.value })} className="textarea" rows={4} placeholder="发布内容" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">标签</label>
                    <input type="text" value={formData.tags} onChange={(e) => setFormData({ ...formData, tags: e.target.value })} className="input" placeholder="逗号分隔，如：#好物推荐,#种草" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">定时发布</label>
                    <input type="datetime-local" value={formData.scheduledTime} onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })} className="input" />
                  </div>
                  {message && (<div className={`text-sm p-2 rounded ${message.startsWith('✅') ? 'text-[var(--success)]' : 'text-[var(--error)]'}`}>{message}</div>)}
                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary">创建任务</button>
                    <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">取消</button>
                  </div>
                </form>
              </div>
            )}

            {/* Task List */}
            {loading ? (
              <div className="text-center py-12 text-[var(--text-tertiary)]">加载中...</div>
            ) : tasks.length === 0 ? (
              <div className="text-center py-12 text-[var(--text-tertiary)]">
                <Send className="w-16 h-16 mx-auto mb-4 text-[var(--text-tertiary)] opacity-50" />
                <p className="text-[var(--text-secondary)]">暂无发布任务</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map(task => (
                  <div key={task.id} className="bg-white border border-[var(--border)] rounded-xl p-4 flex items-start justify-between group shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-md)] transition-shadow">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{PLATFORM_ICONS[task.platform] || '📱'}</span>
                        <span className="font-medium text-[var(--text-primary)]">{task.title}</span>
                        <span className={statusColors[task.status] || 'badge badge-warning'}>{statusNames[task.status] || task.status}</span>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)] mt-1 line-clamp-2">{task.content}</p>
                      <div className="text-xs text-[var(--text-tertiary)] mt-2">
                        {PLATFORM_NAMES[task.platform]} · 创建于 {new Date(task.createdAt).toLocaleString('zh-CN')}
                        {task.scheduledTime && task.scheduledTime !== task.createdAt && ` · 定时: ${new Date(task.scheduledTime).toLocaleString('zh-CN')}`}
                      </div>
                    </div>
                    <button onClick={() => handleDeleteTask(task.id)} className="text-[var(--text-tertiary)] hover:text-[var(--error)] transition opacity-0 group-hover:opacity-100 ml-4">✕</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'accounts' && (
          <>
            {accounts.length === 0 ? (
              <div className="text-center py-12 text-[var(--text-tertiary)]">
                <CheckCircle className="w-16 h-16 mx-auto mb-4 text-[var(--text-tertiary)] opacity-50" />
                <p className="text-[var(--text-secondary)]">暂无绑定的平台账号</p>
                <p className="text-xs text-[var(--text-tertiary)] mt-1">提示：可通过「平台管理」页面绑定账号</p>
              </div>
            ) : (
              <div className="space-y-3">
                {accounts.map(acc => (
                  <div key={acc.id} className="bg-white border border-[var(--border)] rounded-xl p-4 flex items-center justify-between group shadow-[var(--shadow-xs)]">
                    <div className="flex items-center gap-2">
                      {PLATFORM_ICONS[acc.platform]}
                      <div>
                        <div className="font-medium text-[var(--text-primary)]">{PLATFORM_NAMES[acc.platform]}</div>
                        <div className="text-sm text-[var(--text-secondary)]">{acc.username}</div>
                      </div>
                      <span className={`badge ${acc.status === 'active' ? 'badge-success' : 'badge-warning'}`}>{acc.status === 'active' ? '活跃' : acc.status}</span>
                    </div>
                    <button onClick={() => handleDeleteAccount(acc.id)} className="text-[var(--text-tertiary)] hover:text-[var(--error)] transition opacity-0 group-hover:opacity-100">✕</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
