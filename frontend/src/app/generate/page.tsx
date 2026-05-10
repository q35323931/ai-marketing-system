'use client';

import { useState, useEffect } from 'react';
import { generateText, generateImage, generateVideo, getContents, publishContent } from '@/lib/api';
import { API_URL, getAuthHeaders } from '@/lib/config';
import {
  Sparkles, Send, Wand2, Video, BookOpen, Music, Lightbulb,
  FileText, Camera, Globe, AlertTriangle, Copy, Download,
  CheckCircle, XCircle, ChevronDown
} from 'lucide-react';

const PLATFORMS = [
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'douyin', label: '抖音' },
  { value: 'zhihu', label: '知乎' },
  { value: 'toutiao', label: '头条' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'instagram', label: 'IG' },
  { value: 'general', label: '通用' }
];

const TONES = [
  { value: 'professional', label: '专业', desc: '适合B2B、高端品牌' },
  { value: 'casual', label: '活泼', desc: '适合年轻受众' },
  { value: 'friendly', label: '亲和', desc: '适合日常种草' },
  { value: 'premium', label: '高端', desc: '适合奢侈品类' }
];

const CONTENT_TYPES = [
  { value: 'text', label: '文案', Icon: FileText, active: 'border-[var(--primary)] bg-[var(--primary-light)] text-[var(--primary)]' },
  { value: 'image', label: '图片', Icon: Wand2, active: 'border-purple-500 bg-purple-50 text-purple-700' },
  { value: 'video', label: '视频', Icon: Video, active: 'border-[var(--accent)] bg-[var(--accent-light)] text-[var(--accent)]' },
];

interface ContentItem {
  id: number;
  title: string;
  type: string;
  platform: string;
  contentData: string;
  status: string;
  createdAt: string;
}

const TypeIcon = ({ type, className }: { type: string; className?: string }) => {
  switch (type) {
    case 'text': return <FileText className={className} />;
    case 'image': return <Wand2 className={className} />;
    case 'video': return <Video className={className} />;
    default: return <FileText className={className} />;
  }
};

export default function GeneratePage() {
  const [activeType, setActiveType] = useState<'text' | 'image' | 'video'>('text');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [editingContent, setEditingContent] = useState<string>('');
  const [contentLibrary, setContentLibrary] = useState<ContentItem[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState('xiaohongshu');
  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<string>('');
  const [viewingContent, setViewingContent] = useState<any>(null);

  const [textForm, setTextForm] = useState({ title: '', input: '', platform: 'xiaohongshu', tone: 'casual' });
  const [imageForm, setImageForm] = useState({ title: '', prompt: '', size: '2048x2048' });
  const [videoForm, setVideoForm] = useState({ title: '', prompt: '', scheme: 'C' });

  useEffect(() => { loadContents(); }, []);

  async function loadContents() {
    try {
      const res = await getContents(1);
      if (res.success) setContentLibrary(res.data || []);
    } catch { /* ignore */ }
  }

  async function handleViewContent(item: ContentItem) {
    try {
      const res = await fetch(`${API_URL}/api/generate/${item.id}`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setViewingContent(data.data);
    } catch { /* ignore */ }
  }

  async function handleGenerate() {
    setLoading(true);
    setResult(null);
    setPublishResult('');
    try {
      if (activeType === 'text') {
        const res = await generateText({ input: textForm.input, platform: textForm.platform, options: { tone: textForm.tone }, targetLanguages: ['zh'], userId: 1 });
        setResult({ type: 'text', data: res });
        setEditingContent(res?.data?.zh?.description || JSON.stringify(res?.data, null, 2));
      } else if (activeType === 'image') {
        const res = await generateImage({ prompt: imageForm.prompt, size: imageForm.size, userId: 1, title: imageForm.title || 'Generated Image' });
        setResult({ type: 'image', data: res });
      } else if (activeType === 'video') {
        const res = await generateVideo({ prompt: videoForm.prompt, scheme: videoForm.scheme, userId: 1, title: videoForm.title || 'Generated Video' });
        setResult({ type: 'video', data: res });
      }
      await loadContents();
    } catch (e: any) {
      setResult({ error: e.message });
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish() {
    if (!result?.data) return;
    setPublishing(true);
    setPublishResult('');
    try {
      const contentId = result.data.contentId;
      if (!contentId) { setPublishResult('error: 没有可用的内容ID'); return; }
      const res = await publishContent(contentId, [selectedPlatform]);
      if (res.success) {
        setPublishResult('success: 已提交发布到 ' + PLATFORMS.find(p => p.value === selectedPlatform)?.label);
        await loadContents();
      } else {
        setPublishResult('error: ' + (res.error || '发布失败'));
      }
    } catch (e: any) {
      setPublishResult('error: ' + e.message);
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[var(--primary)]" />
            <div>
              <h1 className="text-base font-semibold text-[var(--text-primary)]">AI 内容工坊</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Generation Panel */}
          <div className="lg:col-span-2 space-y-5">
            {/* Content Type Selector */}
            <div className="flex gap-2">
              {CONTENT_TYPES.map(ct => {
                const Icon = ct.Icon;
                return (
                  <button
                    key={ct.value}
                    onClick={() => { setActiveType(ct.value as any); setResult(null); setPublishResult(''); }}
                    className={`flex-1 py-3 rounded-xl text-center transition border-2 ${
                      activeType === ct.value ? ct.active : 'border-[var(--border)] text-[var(--text-tertiary)] hover:border-[var(--border-hover)]'
                    }`}
                  >
                    <Icon className="w-5 h-5 mx-auto mb-1" />
                    <span className="text-sm font-medium">{ct.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Input Form */}
            <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
              {/* Text Generation */}
              {activeType === 'text' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">标题 <span className="text-[var(--text-tertiary)] font-normal">(可选)</span></label>
                    <input className="input" placeholder="内容标题（留空自动生成）" value={textForm.title} onChange={e => setTextForm({ ...textForm, title: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">产品/内容描述 *</label>
                    <textarea className="textarea" rows={5} placeholder="描述你的产品或内容，AI 会根据描述生成多平台文案" value={textForm.input} onChange={e => setTextForm({ ...textForm, input: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">目标平台</label>
                      <select className="input" value={textForm.platform} onChange={e => setTextForm({ ...textForm, platform: e.target.value })}>
                        {PLATFORMS.map(p => (<option key={p.value} value={p.value}>{p.label}</option>))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">品牌调性</label>
                      <div className="flex gap-2">
                        {TONES.map(t => (
                          <button key={t.value} onClick={() => setTextForm({ ...textForm, tone: t.value })}
                            className={`flex-1 py-2 rounded-lg text-xs font-medium transition border ${textForm.tone === t.value ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]'}`}
                          >{t.label}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <button onClick={handleGenerate} disabled={loading || !textForm.input}
                    className={`w-full py-3 rounded-lg font-medium transition flex items-center justify-center gap-2 ${loading || !textForm.input ? 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed' : 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] active:scale-[0.98]'}`}
                  >
                    {loading ? (<><span className="loading-spinner"></span> AI 生成中...</>) : (<><Sparkles className="w-4 h-4" /> 生成文案</>)}
                  </button>
                </div>
              )}

              {/* Image Generation */}
              {activeType === 'image' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">标题</label>
                    <input className="input" placeholder="图片标题（可选）" value={imageForm.title} onChange={e => setImageForm({ ...imageForm, title: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">图片描述 (Prompt) *</label>
                    <textarea className="textarea" rows={5} placeholder="描述你想要的图片，越详细效果越好" value={imageForm.prompt} onChange={e => setImageForm({ ...imageForm, prompt: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">图片尺寸</label>
                    <div className="flex gap-2">
                      {[{ value: '2048x2048', label: '1:1 方图' }, { value: '2048x1536', label: '4:3 横图' }, { value: '1536x2048', label: '3:4 竖图' }].map(s => (
                        <button key={s.value} onClick={() => setImageForm({ ...imageForm, size: s.value })}
                          className={`flex-1 py-2 rounded-lg text-xs font-medium transition border ${imageForm.size === s.value ? 'bg-purple-500 text-white border-purple-500' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]'}`}>
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button onClick={handleGenerate} disabled={loading || !imageForm.prompt}
                    className={`w-full py-3 rounded-lg font-medium transition flex items-center justify-center gap-2 ${loading || !imageForm.prompt ? 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed' : 'bg-purple-500 text-white hover:bg-purple-600 active:scale-[0.98]'}`}
                  >
                    {loading ? (<><span className="loading-spinner"></span> 生成中...</>) : (<><Wand2 className="w-4 h-4" /> 生成图片</>)}
                  </button>
                </div>
              )}

              {/* Video Generation */}
              {activeType === 'video' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">标题</label>
                    <input className="input" placeholder="视频标题（可选）" value={videoForm.title} onChange={e => setVideoForm({ ...videoForm, title: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">视频描述 (Prompt) *</label>
                    <textarea className="textarea" rows={5} placeholder="描述你想要的视频内容" value={videoForm.prompt} onChange={e => setVideoForm({ ...videoForm, prompt: e.target.value })} />
                  </div>
                  <div className="bg-[var(--accent-light)] border border-[var(--accent)]/20 rounded-lg p-3">
                    <p className="text-xs text-[var(--accent)] flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      视频生成需要 2-5 分钟，请耐心等待
                    </p>
                  </div>
                  <button onClick={handleGenerate} disabled={loading || !videoForm.prompt}
                    className={`w-full py-3 rounded-lg font-medium transition flex items-center justify-center gap-2 ${loading || !videoForm.prompt ? 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed' : 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] active:scale-[0.98]'}`}
                  >
                    {loading ? (<><span className="loading-spinner"></span> 生成中 (可能需要几分钟)...</>) : (<><Video className="w-4 h-4" /> 生成视频</>)}
                  </button>
                </div>
              )}
            </div>

            {/* Result Panel */}
            {result && (
              <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-[var(--text-primary)]">生成结果</h3>
                  <div className="flex gap-2">
                    {result?.type === 'text' && editingContent && (
                      <button onClick={() => navigator.clipboard.writeText(editingContent)} className="btn-secondary text-xs flex items-center gap-1">
                        <Copy className="w-3.5 h-3.5" /> 复制
                      </button>
                    )}
                    {result?.data?.contentId && (
                      <div className="flex items-center gap-2">
                        <select value={selectedPlatform} onChange={e => setSelectedPlatform(e.target.value)} className="input text-xs py-1.5">
                          {PLATFORMS.map(p => (<option key={p.value} value={p.value}>{p.label}</option>))}
                        </select>
                        <button onClick={handlePublish} disabled={publishing} className="btn-accent text-xs flex items-center gap-1">
                          {publishing ? '发布中...' : (<><Send className="w-3.5 h-3.5" /> 发布</>)}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {publishResult && (
                  <div className={`mb-4 p-3 rounded-lg text-sm ${publishResult.startsWith('success') ? 'bg-[var(--success-light)] text-[var(--success)] border border-[var(--success)]/20' : 'bg-[var(--error-light)] text-[var(--error)] border border-[var(--error)]/20'}`}>
                    {publishResult}
                  </div>
                )}

                {result?.error && (
                  <div className="text-center py-12">
                    <XCircle className="w-12 h-12 text-[var(--error)] mx-auto mb-3" />
                    <p className="text-[var(--error)]">{result.error}</p>
                  </div>
                )}

                {!loading && result?.type === 'text' && result.data && (
                  <textarea className="textarea font-mono bg-[var(--bg-subtle)]" rows={10} value={editingContent} onChange={e => setEditingContent(e.target.value)} />
                )}

                {!loading && result?.type === 'image' && result.data?.urls?.length > 0 && (
                  <div className="grid grid-cols-2 gap-3">
                    {result.data.urls.map((url: string, i: number) => (
                      <div key={i} className="relative group rounded-lg overflow-hidden border border-[var(--border)]">
                        <img src={url} alt={`Generated ${i + 1}`} className="w-full" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition flex items-center justify-center">
                          <a href={url} download className="opacity-0 group-hover:opacity-100 transition bg-white px-3 py-1.5 rounded-lg text-sm shadow flex items-center gap-1">
                            <Download className="w-3.5 h-3.5" /> 下载
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!loading && result?.type === 'video' && result.data?.url && (
                  <div>
                    <video src={result.data.url} controls className="w-full rounded-lg border border-[var(--border)]" />
                    <div className="mt-2">
                      <a href={result.data.url} download className="btn-secondary text-xs flex items-center gap-1">
                        <Download className="w-3.5 h-3.5" /> 下载视频
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Content Library */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-[var(--border)] rounded-xl p-4 shadow-[var(--shadow-xs)] sticky top-20">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-sm text-[var(--text-primary)]">内容库</h3>
                <span className="text-xs text-[var(--text-tertiary)]">{contentLibrary.length} 条</span>
              </div>
              {contentLibrary.length === 0 ? (
                <div className="text-center py-8 text-[var(--text-tertiary)] text-sm">还没有内容，生成第一条内容开始吧</div>
              ) : (
                <div className="space-y-2 max-h-[600px] overflow-auto">
                  {contentLibrary.map(item => {
                    const statusBadge: Record<string, string> = {
                      draft: 'badge badge-warning',
                      published: 'badge badge-success',
                      scheduled: 'badge badge-info'
                    };
                    const statusLabels: Record<string, string> = { draft: '草稿', published: '已发布', scheduled: '已排期' };
                    return (
                      <div key={item.id} className="p-3 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-subtle)] transition cursor-pointer" onClick={() => handleViewContent(item)}>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium truncate flex-1 text-[var(--text-primary)] flex items-center gap-1.5">
                            <TypeIcon type={item.type} className="w-3.5 h-3.5 shrink-0" />
                            {item.title || '未命名'}
                          </p>
                          <span className={statusBadge[item.status] || 'badge badge-warning'}>{statusLabels[item.status] || item.status}</span>
                        </div>
                        <p className="text-xs text-[var(--text-tertiary)] mt-1">
                          {PLATFORMS.find(p => p.value === item.platform)?.label || item.platform} · {new Date(item.createdAt).toLocaleDateString('zh-CN')}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content Detail Modal */}
      {viewingContent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setViewingContent(null)}>
          <div className="bg-white rounded-xl shadow-[var(--shadow-xl)] max-w-2xl w-full max-h-[80vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <div>
                <h3 className="text-lg font-bold text-[var(--text-primary)]">{viewingContent.title || '未命名'}</h3>
                <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                  {PLATFORMS.find(p => p.value === viewingContent.platform)?.label || viewingContent.platform} · {new Date(viewingContent.createdAt).toLocaleString('zh-CN')}
                </p>
              </div>
              <button onClick={() => setViewingContent(null)} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] text-2xl leading-none">×</button>
            </div>
            <div className="p-6 overflow-auto max-h-[60vh]">
              {(() => {
                try {
                  const data = typeof viewingContent.contentData === 'string' ? JSON.parse(viewingContent.contentData) : viewingContent.contentData;
                  if (viewingContent.type === 'text') {
                    const text = data?.zh?.description || data?.zh?.content || data?.description || JSON.stringify(data, null, 2);
                    return <pre className="whitespace-pre-wrap text-sm text-[var(--text-secondary)] bg-[var(--bg-subtle)] p-4 rounded-lg">{text}</pre>;
                  }
                  if (viewingContent.type === 'image') {
                    return (<div>
                      <p className="text-sm text-[var(--text-secondary)] mb-3">Prompt: {data?.prompt}</p>
                      <div className="grid grid-cols-2 gap-3">{(data?.urls || []).map((url: string, i: number) => (<img key={i} src={url} alt={`Image ${i + 1}`} className="w-full rounded-lg border border-[var(--border)]" />))}</div>
                    </div>);
                  }
                  if (viewingContent.type === 'video') {
                    return (<div>
                      <p className="text-sm text-[var(--text-secondary)] mb-3">Prompt: {data?.prompt}</p>
                      {data?.url && <video src={data.url} controls className="w-full rounded-lg border border-[var(--border)]" />}
                    </div>);
                  }
                  return <pre className="whitespace-pre-wrap text-sm text-[var(--text-secondary)] bg-[var(--bg-subtle)] p-4 rounded-lg">{JSON.stringify(data, null, 2)}</pre>;
                } catch {
                  return <pre className="whitespace-pre-wrap text-sm text-[var(--text-secondary)] bg-[var(--bg-subtle)] p-4 rounded-lg">{String(viewingContent.contentData)}</pre>;
                }
              })()}
            </div>
            <div className="px-6 py-3 border-t border-[var(--border)] flex items-center justify-between">
              <span className={`badge ${viewingContent.status === 'published' ? 'badge-success' : viewingContent.status === 'scheduled' ? 'badge-info' : 'badge-warning'}`}>
                {viewingContent.status === 'published' ? '已发布' : viewingContent.status === 'scheduled' ? '已排期' : '草稿'}
              </span>
              {viewingContent.type === 'text' && (() => {
                try {
                  const data = typeof viewingContent.contentData === 'string' ? JSON.parse(viewingContent.contentData) : viewingContent.contentData;
                  const text = data?.zh?.description || data?.zh?.content || data?.description || '';
                  return <button onClick={() => { navigator.clipboard.writeText(text); }} className="btn-primary text-xs flex items-center gap-1"><Copy className="w-3.5 h-3.5" /> 复制</button>;
                } catch { return null; }
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}