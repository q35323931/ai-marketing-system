'use client';

import { useState, useEffect } from 'react';
import { API_URL, getAuthHeaders } from '@/lib/config';

interface PromptTemplate {
  id: number; name: string; platform: string; contentType: string; template: string;
  variables: string | null; description: string | null; isDefault: boolean; isActive: boolean; version: number; usageCount: number;
}

interface TemplateVar { name: string; label: string; required: boolean; }

const PLATFORM_ICONS: Record<string, string> = { xiaohongshu: '📕', douyin: '🎵', toutiao: '📰', zhihu: '💡', kuaishou: '🔥', general: '🌐' };
const PLATFORM_NAMES: Record<string, string> = { xiaohongshu: '小红书', douyin: '抖音', toutiao: '今日头条', zhihu: '知乎', kuaishou: '快手', general: '通用' };

export default function PromptsPage() {
  const [templates, setTemplates] = useState<PromptTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<PromptTemplate | null>(null);
  const [formData, setFormData] = useState({ name: '', platform: 'xiaohongshu', contentType: 'copywriting', template: '', description: '' });
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState('');

  // Test dialog state
  const [showTestDialog, setShowTestDialog] = useState(false);
  const [testingTemplate, setTestingTemplate] = useState<PromptTemplate | null>(null);
  const [testVars, setTestVars] = useState<Record<string, string>>({});
  const [testResult, setTestResult] = useState<string>('');
  const [testLoading, setTestLoading] = useState(false);

  // Multi-generate dialog state
  const [showMultiDialog, setShowMultiDialog] = useState(false);
  const [multiTemplate, setMultiTemplate] = useState<PromptTemplate | null>(null);
  const [multiVars, setMultiVars] = useState<Record<string, string>>({});
  const [multiPlatforms, setMultiPlatforms] = useState<string[]>(['xiaohongshu', 'douyin', 'zhihu']);
  const [multiResults, setMultiResults] = useState<Array<{ platform: string; content: string; status: string; error?: string }>>([]);
  const [multiLoading, setMultiLoading] = useState(false);

  useEffect(() => { loadTemplates(); }, [filter]);

  async function loadTemplates() {
    setLoading(true);
    try { const params = filter !== 'all' ? `?platform=${filter}` : ''; const res = await fetch(`${API_URL}/api/prompts${params}`, { headers: getAuthHeaders() }); const data = await res.json(); if (data.success) setTemplates(data.data || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handleSeed() {
    try { const res = await fetch(`${API_URL}/api/prompts/seed`, { method: 'POST', headers: getAuthHeaders(), body: '{}' }); const data = await res.json(); setMessage(data.message); loadTemplates(); }
    catch { setMessage('❌ 初始化失败'); }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setMessage('');
    const url = editingTemplate ? `${API_URL}/api/prompts/${editingTemplate.id}` : `${API_URL}/api/prompts`;
    const method = editingTemplate ? 'PUT' : 'POST';
    try {
      const res = await fetch(url, { method, headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
      const data = await res.json();
      if (data.success) { setMessage(editingTemplate ? '✅ 模板已更新' : '✅ 模板已创建'); setShowForm(false); setEditingTemplate(null); setFormData({ name: '', platform: 'xiaohongshu', contentType: 'copywriting', template: '', description: '' }); loadTemplates(); }
      else { setMessage('❌ ' + data.message); }
    } catch (e: any) { setMessage('❌ ' + e.message); }
  }

  async function handleDelete(id: number) {
    if (!confirm('确定删除此模板？')) return;
    try { const res = await fetch(`${API_URL}/api/prompts/${id}`, { method: 'DELETE', headers: getAuthHeaders() }); const data = await res.json(); if (data.success) { setMessage('✅ 已删除'); loadTemplates(); } else { setMessage('❌ ' + data.message); } }
    catch (e: any) { setMessage('❌ ' + e.message); }
  }

  function handleEdit(t: PromptTemplate) { setEditingTemplate(t); setFormData({ name: t.name, platform: t.platform, contentType: t.contentType, template: t.template, description: t.description || '' }); setShowForm(true); }

  function parseVariables(varsJson: string | null): TemplateVar[] {
    if (!varsJson) return [];
    try { return JSON.parse(varsJson); } catch { return []; }
  }

  // Test dialog handlers
  function openTestDialog(t: PromptTemplate) {
    setTestingTemplate(t);
    const vars = parseVariables(t.variables);
    const initialVars: Record<string, string> = {};
    vars.forEach(v => { initialVars[v.name] = ''; });
    setTestVars(initialVars);
    setTestResult('');
    setShowTestDialog(true);
  }

  async function handleTest() {
    if (!testingTemplate) return;
    setTestLoading(true);
    setTestResult('');
    try {
      const res = await fetch(`${API_URL}/api/prompts/${testingTemplate.id}/test`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ variables: testVars }),
      });
      const data = await res.json();
      if (data.success) {
        setTestResult(data.data.generatedContent);
      } else {
        setTestResult('❌ ' + (data.message || '测试失败'));
      }
    } catch (e: any) {
      setTestResult('❌ ' + e.message);
    } finally {
      setTestLoading(false);
    }
  }

  // Multi-generate dialog handlers
  function openMultiDialog(t: PromptTemplate) {
    setMultiTemplate(t);
    const vars = parseVariables(t.variables);
    const initialVars: Record<string, string> = {};
    vars.forEach(v => { initialVars[v.name] = ''; });
    setMultiVars(initialVars);
    setMultiPlatforms(['xiaohongshu', 'douyin', 'zhihu']);
    setMultiResults([]);
    setShowMultiDialog(true);
  }

  async function handleMultiGenerate() {
    if (!multiTemplate) return;
    setMultiLoading(true);
    setMultiResults([]);
    try {
      const res = await fetch(`${API_URL}/api/prompts/${multiTemplate.id}/generate-multi`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ variables: multiVars, platforms: multiPlatforms }),
      });
      const data = await res.json();
      if (data.success) {
        setMultiResults(data.data);
      } else {
        setMultiResults([{ platform: 'error', content: '', status: 'error', error: data.message }]);
      }
    } catch (e: any) {
      setMultiResults([{ platform: 'error', content: '', status: 'error', error: e.message }]);
    } finally {
      setMultiLoading(false);
    }
  }

  function toggleMultiPlatform(p: string) {
    setMultiPlatforms(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);
  }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">📝</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">Prompt 模板管理</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSeed} className="btn-secondary text-xs">📦 初始化默认模板</button>
            <button onClick={() => setShowForm(true)} className="btn-primary text-xs">+ 新建模板</button>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Filters */}
        <div className="flex gap-2 mb-5">
          {['all', 'xiaohongshu', 'douyin', 'toutiao', 'zhihu', 'general'].map(p => (
            <button key={p} onClick={() => setFilter(p)} className={`px-3 py-1.5 rounded-lg text-sm transition ${filter === p ? 'bg-[var(--primary)] text-white' : 'bg-white border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>
              {p === 'all' ? '全部' : `${PLATFORM_ICONS[p] || ''} ${p}`}
            </button>
          ))}
        </div>

        {message && (<div className="mb-4 p-3 bg-[var(--primary-light)] text-[var(--primary)] rounded-lg text-sm">{message}</div>)}

        {/* Template List */}
        {loading ? (
          <div className="text-center py-12 text-[var(--text-tertiary)]">加载中...</div>
        ) : templates.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-[var(--text-tertiary)] mb-3">暂无模板</p>
            <button onClick={handleSeed} className="btn-primary">📦 一键初始化默认模板</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map(t => {
              const vars = parseVariables(t.variables);
              return (
              <div key={t.id} className="bg-white border border-[var(--border)] rounded-xl overflow-hidden shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-md)] transition-shadow">
                <div className={`px-4 py-3 flex items-center gap-2 ${t.isActive ? 'bg-[var(--success-light)]' : 'bg-[var(--bg-subtle)]'}`}>
                  <span className="text-xl">{PLATFORM_ICONS[t.platform] || '🌐'}</span>
                  <div className="flex-1">
                    <div className="font-medium text-sm text-[var(--text-primary)]">{t.name}</div>
                    <div className="text-xs text-[var(--text-tertiary)]">{t.platform} · {t.contentType}</div>
                  </div>
                  {t.isDefault && <span className="badge badge-primary">默认</span>}
                </div>
                <div className="p-4">
                  {t.description && <p className="text-xs text-[var(--text-secondary)] mb-2 line-clamp-2">{t.description}</p>}
                  {vars.length > 0 && (
                    <div className="mb-2">
                      <div className="text-xs text-[var(--text-tertiary)] mb-1">📋 变量：</div>
                      <div className="flex flex-wrap gap-1">
                        {vars.map(v => (
                          <span key={v.name} className={`text-[10px] px-1.5 py-0.5 rounded ${v.required ? 'bg-[var(--warning-light)] text-[var(--warning)]' : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)]'}`}>
                            {v.label || v.name}{v.required ? '*' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs text-[var(--text-tertiary)] mb-3">
                    <span>v{t.version} · 使用 {t.usageCount} 次</span>
                    <span className={t.isActive ? 'text-[var(--success)]' : 'text-[var(--text-tertiary)]'}>{t.isActive ? '✅ 启用' : '❌ 禁用'}</span>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => openTestDialog(t)} className="flex-1 py-1.5 text-sm border border-[var(--accent)]/30 text-[var(--accent)] rounded-lg hover:bg-[var(--accent-light)] transition">🧪 测试</button>
                    <button onClick={() => openMultiDialog(t)} className="flex-1 py-1.5 text-sm border border-[var(--primary)]/30 text-[var(--primary)] rounded-lg hover:bg-[var(--primary-light)] transition">🚀 多平台</button>
                    <button onClick={() => handleEdit(t)} className="px-2 py-1.5 text-sm border border-[var(--border)] rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition">✏️</button>
                    {!t.isDefault && (<button onClick={() => handleDelete(t.id)} className="px-2 py-1.5 text-sm border border-[var(--error)]/30 text-[var(--error)] rounded-lg hover:bg-[var(--error-light)] transition">🗑️</button>)}
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}

        {/* Create/Edit Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => { setShowForm(false); setEditingTemplate(null); }}>
            <div className="bg-white rounded-xl shadow-[var(--shadow-xl)] max-w-2xl w-full overflow-hidden max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
                <h3 className="font-semibold text-[var(--text-primary)]">{editingTemplate ? '编辑模板' : '新建模板'}</h3>
                <button onClick={() => { setShowForm(false); setEditingTemplate(null); }} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] text-2xl">×</button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">模板名称</label>
                    <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="input" placeholder="如：小红书种草文案" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">描述</label>
                    <input type="text" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="input" placeholder="模板用途说明" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">目标平台</label>
                    <select value={formData.platform} onChange={e => setFormData({ ...formData, platform: e.target.value })} className="input">
                      <option value="xiaohongshu">📕 小红书</option><option value="douyin">🎵 抖音</option><option value="toutiao">📰 今日头条</option><option value="zhihu">💡 知乎</option><option value="kuaishou">🔥 快手</option><option value="general">🌐 通用</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">内容类型</label>
                    <select value={formData.contentType} onChange={e => setFormData({ ...formData, contentType: e.target.value })} className="input">
                      <option value="copywriting">文案</option><option value="image">图片</option><option value="video">视频</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Prompt 模板内容 <span className="text-xs text-[var(--text-tertiary)] font-normal">支持变量：{'{{productName}}'} {'{{features}}'} 等</span></label>
                  <textarea value={formData.template} onChange={e => setFormData({ ...formData, template: e.target.value })} className="textarea font-mono" rows={10} placeholder="请输入 Prompt 模板内容..." required />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="flex-1 btn-primary">{editingTemplate ? '保存修改' : '创建模板'}</button>
                  <button type="button" onClick={() => { setShowForm(false); setEditingTemplate(null); }} className="btn-secondary">取消</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Test Dialog */}
        {showTestDialog && testingTemplate && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowTestDialog(false)}>
            <div className="bg-white rounded-xl shadow-[var(--shadow-xl)] max-w-2xl w-full overflow-hidden max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
                <h3 className="font-semibold text-[var(--text-primary)]">🧪 测试模板：{testingTemplate.name}</h3>
                <button onClick={() => setShowTestDialog(false)} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] text-2xl">×</button>
              </div>
              <div className="p-6 space-y-4">
                {/* Variable inputs */}
                {parseVariables(testingTemplate.variables).length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-[var(--text-primary)] mb-2">变量填写</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {parseVariables(testingTemplate.variables).map(v => (
                        <div key={v.name}>
                          <label className="block text-xs text-[var(--text-secondary)] mb-1">{v.label || v.name} {v.required && <span className="text-[var(--error)]">*</span>}</label>
                          <input type="text" value={testVars[v.name] || ''} onChange={e => setTestVars({ ...testVars, [v.name]: e.target.value })} className="input text-sm" placeholder={`请输入${v.label || v.name}`} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <button onClick={handleTest} disabled={testLoading} className="w-full btn-primary text-sm disabled:opacity-50">
                  {testLoading ? '⏳ AI 生成中...' : '🧪 开始测试'}
                </button>
                {testResult && (
                  <div>
                    <h4 className="text-sm font-medium text-[var(--text-primary)] mb-2">AI 生成结果</h4>
                    <div className="bg-[var(--bg-subtle)] rounded-lg p-4 text-sm text-[var(--text-primary)] whitespace-pre-wrap max-h-64 overflow-y-auto font-mono">
                      {testResult}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Multi-Generate Dialog */}
        {showMultiDialog && multiTemplate && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowMultiDialog(false)}>
            <div className="bg-white rounded-xl shadow-[var(--shadow-xl)] max-w-3xl w-full overflow-hidden max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
                <h3 className="font-semibold text-[var(--text-primary)]">🚀 多平台生成：{multiTemplate.name}</h3>
                <button onClick={() => setShowMultiDialog(false)} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] text-2xl">×</button>
              </div>
              <div className="p-6 space-y-4">
                {/* Variable inputs */}
                {parseVariables(multiTemplate.variables).length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-[var(--text-primary)] mb-2">变量填写</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {parseVariables(multiTemplate.variables).map(v => (
                        <div key={v.name}>
                          <label className="block text-xs text-[var(--text-secondary)] mb-1">{v.label || v.name} {v.required && <span className="text-[var(--error)]">*</span>}</label>
                          <input type="text" value={multiVars[v.name] || ''} onChange={e => setMultiVars({ ...multiVars, [v.name]: e.target.value })} className="input text-sm" placeholder={`请输入${v.label || v.name}`} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {/* Platform selection */}
                <div>
                  <h4 className="text-sm font-medium text-[var(--text-primary)] mb-2">选择目标平台</h4>
                  <div className="flex flex-wrap gap-2">
                    {['xiaohongshu', 'douyin', 'zhihu', 'toutiao', 'kuaishou'].map(p => (
                      <button key={p} onClick={() => toggleMultiPlatform(p)}
                        className={`px-3 py-1.5 rounded-lg text-sm border transition ${multiPlatforms.includes(p) ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>
                        {PLATFORM_ICONS[p]} {PLATFORM_NAMES[p]}
                      </button>
                    ))}
                  </div>
                </div>
                <button onClick={handleMultiGenerate} disabled={multiLoading || multiPlatforms.length === 0} className="w-full btn-primary text-sm disabled:opacity-50">
                  {multiLoading ? '⏳ 正在生成各平台内容...' : '🚀 一键生成'}
                </button>
                {/* Results */}
                {multiResults.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-[var(--text-primary)]">生成结果</h4>
                    {multiResults.map((r, i) => (
                      <div key={i} className={`border rounded-lg p-3 ${r.status === 'success' ? 'border-[var(--success)]/30' : 'border-[var(--error)]/30'}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm">{PLATFORM_ICONS[r.platform] || '🌐'}</span>
                          <span className="text-sm font-medium">{PLATFORM_NAMES[r.platform] || r.platform}</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded ${r.status === 'success' ? 'bg-[var(--success-light)] text-[var(--success)]' : 'bg-[var(--error-light)] text-[var(--error)]'}`}>
                            {r.status === 'success' ? '✅ 成功' : '❌ 失败'}
                          </span>
                        </div>
                        {r.status === 'success' ? (
                          <div className="bg-[var(--bg-subtle)] rounded p-3 text-sm text-[var(--text-primary)] whitespace-pre-wrap max-h-48 overflow-y-auto font-mono">
                            {r.content}
                          </div>
                        ) : (
                          <div className="text-sm text-[var(--error)]">{r.error}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
