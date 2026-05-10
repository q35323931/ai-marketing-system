'use client';

import { useState, useEffect } from 'react';
import { getBrandVoices, createBrandVoice, updateBrandVoice, deleteBrandVoice, getActiveBrandVoice } from '@/lib/api';

const TONE_OPTIONS = [
  { value: 'professional', label: '专业权威', desc: '像资深行业专家', emoji: '🎓' },
  { value: 'casual', label: '轻松活泼', desc: '像朋友推荐', emoji: '😊' },
  { value: 'authoritative', label: '权威严肃', desc: '像官方公告', emoji: '📢' },
  { value: 'warm', label: '温暖亲切', desc: '像贴心顾问', emoji: '❤️' },
  { value: 'humorous', label: '幽默风趣', desc: '像段子手', emoji: '😄' },
];

export default function BrandVoicesPage() {
  const [voices, setVoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [activeVoiceName, setActiveVoiceName] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', tone: 'professional', description: '', keywords: '', styleRules: '', forbiddenWords: '', examples: '' });

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try { const [voicesRes, activeRes] = await Promise.all([getBrandVoices(), getActiveBrandVoice()]); if (voicesRes.success) setVoices(voicesRes.data || []); if (activeRes.success && activeRes.data) setActiveVoiceName(activeRes.data.name); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handleCreate() {
    const r = await createBrandVoice({ ...form, keywords: form.keywords ? form.keywords.split(',').map(s => s.trim()) : [], styleRules: form.styleRules ? form.styleRules.split('\n').filter(Boolean) : [], forbiddenWords: form.forbiddenWords ? form.forbiddenWords.split(',').map(s => s.trim()) : [], examples: form.examples ? form.examples.split('\n---\n').filter(Boolean) : [], isActive: voices.filter(v => v.isActive).length === 0 });
    if (r.success) { resetForm(); setShowCreate(false); loadData(); }
  }

  async function handleActivate(id: number) { await updateBrandVoice(id, { isActive: true }); loadData(); }
  async function handleDelete(id: number) { if (!confirm('确定删除？')) return; await deleteBrandVoice(id); loadData(); }
  function resetForm() { setForm({ name: '', tone: 'professional', description: '', keywords: '', styleRules: '', forbiddenWords: '', examples: '' }); }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">🎭</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">品牌语气</h1>
          </div>
          <div className="flex items-center gap-2">
            {activeVoiceName && (<span className="badge badge-success text-xs">✅ 当前: {activeVoiceName}</span>)}
            <button onClick={() => { resetForm(); setShowCreate(true); }} className="btn-primary text-sm">+ 新建语气</button>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {loading ? (
          <div className="text-center py-12 text-[var(--text-tertiary)]">加载中...</div>
        ) : voices.length === 0 ? (
          <div className="bg-white border border-[var(--border)] rounded-xl p-12 text-center">
            <span className="text-4xl">🎭</span>
            <p className="text-[var(--text-secondary)] mt-3">还没有创建品牌语气</p>
            <button onClick={() => { resetForm(); setShowCreate(true); }} className="mt-3 btn-primary">创建第一个语气</button>
          </div>
        ) : (
          <div className="grid gap-4 max-w-3xl">
            {voices.map(v => (
              <div key={v.id} className={`bg-white rounded-xl border p-5 shadow-[var(--shadow-xs)] ${v.isActive ? 'border-[var(--success)]/30 bg-[var(--success-light)]/20' : ''}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-[var(--text-primary)]">{v.name}</h3>
                      {v.isActive && <span className="badge badge-success text-xs">使用中</span>}
                    </div>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      <span className="text-lg">{TONE_OPTIONS.find(t => t.value === v.tone)?.emoji}</span>{' '}
                      {TONE_OPTIONS.find(t => t.value === v.tone)?.label} — {TONE_OPTIONS.find(t => t.value === v.tone)?.desc}
                    </p>
                    {v.description && <p className="text-xs text-[var(--text-tertiary)] mt-1">{v.description}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    {!v.isActive && (<button onClick={() => handleActivate(v.id)} className="px-2.5 py-1.5 text-xs bg-[var(--success-light)] text-[var(--success)] rounded-lg hover:bg-[var(--success)]/20 transition">激活</button>)}
                    <button onClick={() => handleDelete(v.id)} className="px-2.5 py-1.5 text-xs text-[var(--text-tertiary)] hover:text-[var(--error)] transition">删除</button>
                  </div>
                </div>
                {v.keywords && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {(() => { try { const kws = JSON.parse(v.keywords); return Array.isArray(kws) ? kws.map((k: string, i: number) => (<span key={i} className="badge badge-primary">{k}</span>)) : null; } catch { return null; } })()}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Create Modal */}
        {showCreate && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowCreate(false)}>
            <div className="bg-white rounded-xl shadow-[var(--shadow-xl)] p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <h2 className="text-lg font-bold text-[var(--text-primary)] mb-4">新建品牌语气</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">名称</label>
                  <input className="input" placeholder="如：搏胜专业评测" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">语气类型</label>
                  <div className="grid grid-cols-5 gap-2">
                    {TONE_OPTIONS.map(t => (<button key={t.value} onClick={() => setForm({...form, tone: t.value})} className={`p-2 rounded-lg text-center text-xs transition border ${form.tone === t.value ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}><div className="text-lg">{t.emoji}</div><div className="mt-1">{t.label}</div></button>))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">描述</label>
                  <input className="input" placeholder="如：专业汽车评测语气，有数据支撑" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">品牌关键词（逗号分隔）</label>
                  <input className="input" placeholder="如：重汽, 搏胜, 潍柴动力" value={form.keywords} onChange={e => setForm({...form, keywords: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">风格规则（每行一条）</label>
                  <textarea className="textarea" rows={3} placeholder={"用具体数据说话\n有竞品对比\n像真人试驾体验"} value={form.styleRules} onChange={e => setForm({...form, styleRules: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">禁用词（逗号分隔）</label>
                  <input className="input" placeholder="如：绝绝子, yyds, 太香了" value={form.forbiddenWords} onChange={e => setForm({...form, forbiddenWords: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">内容示例（用 --- 分隔多条）</label>
                  <textarea className="textarea" rows={3} placeholder="示例文案 1\n---\n示例文案 2" value={form.examples} onChange={e => setForm({...form, examples: e.target.value})} />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-5">
                <button onClick={() => setShowCreate(false)} className="btn-secondary">取消</button>
                <button onClick={handleCreate} disabled={!form.name.trim()} className={`btn-primary ${!form.name.trim() ? 'opacity-50 cursor-not-allowed' : ''}`}>创建</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
