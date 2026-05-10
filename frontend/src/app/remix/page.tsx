'use client';

import { useState } from 'react';
import { contentRemix, contentRemixPreview } from '@/lib/api';

const PLATFORMS = [
  { key: 'xiaohongshu', name: '小红书', emoji: '📕' },
  { key: 'zhihu', name: '知乎', emoji: '💡' },
  { key: 'toutiao', name: '头条', emoji: '📰' },
  { key: 'douyin', name: '抖音', emoji: '🎵' },
  { key: 'xianyu', name: '闲鱼', emoji: '🐟' },
  { key: 'taobao', name: '淘宝', emoji: '🛒' },
  { key: '58tongcheng', name: '58同城', emoji: '🏠' },
];

export default function RemixPage() {
  const [source, setSource] = useState('');
  const [selected, setSelected] = useState<string[]>(PLATFORMS.map(p => p.key));
  const [productName, setProductName] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewPlatform, setPreviewPlatform] = useState<string | null>(null);
  const [previewContent, setPreviewContent] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [expandedResult, setExpandedResult] = useState<number | null>(null);

  async function handleRemix() {
    if (!source.trim()) return;
    setLoading(true); setResults([]);
    try { const r = await contentRemix({ sourceContent: source, platforms: selected, productName }); if (r.success) setResults(r.data.results || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handlePreview(platform: string) {
    setPreviewPlatform(platform); setPreviewContent(''); setPreviewLoading(true);
    try { const r = await contentRemixPreview({ sourceContent: source, platform, productName }); if (r.success) setPreviewContent(r.data.content || ''); }
    catch (e) { setPreviewContent('生成失败: ' + e); }
    finally { setPreviewLoading(false); }
  }

  function togglePlatform(key: string) { setSelected(prev => prev.includes(key) ? prev.filter(p => p !== key) : [...prev, key]); }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">🔄</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">Content Remix</h1>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: Input */}
          <div className="space-y-5">
            <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
              <h3 className="font-semibold text-[var(--text-primary)] mb-3">📝 原始内容</h3>
              <textarea className="textarea" style={{ minHeight: '16rem' }} placeholder="粘贴你的原始内容（产品介绍、博客文章、长文案等）..." value={source} onChange={e => setSource(e.target.value)} />
              <input className="input mt-3" placeholder="产品名称（可选，用于内容匹配）" value={productName} onChange={e => setProductName(e.target.value)} />
            </div>

            <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
              <h3 className="font-semibold text-[var(--text-primary)] mb-3">📱 目标平台</h3>
              <div className="flex flex-wrap gap-2">
                {PLATFORMS.map(p => (<button key={p.key} onClick={() => togglePlatform(p.key)} className={`px-3 py-2 rounded-lg text-sm transition ${selected.includes(p.key) ? 'bg-[var(--primary)] text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--border)]'}`}>{p.emoji} {p.name}</button>))}
              </div>
              <p className="text-xs text-[var(--text-tertiary)] mt-2">已选 {selected.length} 个平台</p>
            </div>

            <button onClick={handleRemix} disabled={!source.trim() || loading} className={`w-full py-3 rounded-xl text-sm font-medium transition ${loading || !source.trim() ? 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed' : 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]'}`}>
              {loading ? '⏳ 生成中...' : `🚀 一键生成 ${selected.length} 个平台版本`}
            </button>

            {/* Preview */}
            {source.trim() && (
              <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
                <h3 className="font-semibold text-[var(--text-primary)] mb-3">👁️ 快速预览</h3>
                <div className="flex flex-wrap gap-2 mb-3">
                  {PLATFORMS.map(p => (<button key={p.key} onClick={() => handlePreview(p.key)} disabled={previewLoading} className={`px-2.5 py-1.5 rounded-lg text-xs transition ${previewPlatform === p.key ? 'bg-[var(--primary)] text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--border)]'}`}>{p.emoji} {p.name}</button>))}
                </div>
                {previewLoading && <div className="text-sm text-[var(--text-tertiary)]">生成中...</div>}
                {previewContent && (<div className="bg-[var(--bg-subtle)] rounded-lg p-3 text-sm whitespace-pre-wrap max-h-64 overflow-y-auto text-[var(--text-secondary)]">{previewContent}</div>)}
              </div>
            )}
          </div>

          {/* Right: Results */}
          <div className="space-y-4">
            {results.length === 0 && !loading ? (
              <div className="bg-white border border-[var(--border)] rounded-xl p-12 text-center shadow-[var(--shadow-xs)]">
                <span className="text-4xl">🔄</span>
                <p className="text-[var(--text-secondary)] mt-3">输入内容后点击「一键生成」</p>
                <p className="text-xs text-[var(--text-tertiary)] mt-1">一篇内容自动适配小红书/知乎/头条/抖音等平台格式</p>
              </div>
            ) : (
              results.map((r, i) => { const p = PLATFORMS.find(pl => pl.key === r.platform); return (
                <div key={i} className="bg-white border border-[var(--border)] rounded-xl overflow-hidden shadow-[var(--shadow-xs)]">
                  <div className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-[var(--bg-subtle)] transition" onClick={() => setExpandedResult(expandedResult === i ? null : i)}>
                    <div className="flex items-center gap-2">
                      <span>{p?.emoji}</span>
                      <span className="font-medium text-sm text-[var(--text-primary)]">{p?.name}</span>
                      <span className="text-xs text-[var(--text-tertiary)]">{r.length} 字</span>
                    </div>
                    <span className="text-xs text-[var(--text-tertiary)]">{expandedResult === i ? '收起 ▲' : '展开 ▼'}</span>
                  </div>
                  {expandedResult === i && (<div className="px-4 pb-4 border-t border-[var(--border)]"><div className="bg-[var(--bg-subtle)] rounded-lg p-3 mt-3 text-sm whitespace-pre-wrap max-h-96 overflow-y-auto text-[var(--text-secondary)]">{r.content}</div></div>)}
                </div>
              ); })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
