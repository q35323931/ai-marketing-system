'use client';

import { useState, useEffect } from 'react';
import { API_URL, getAuthHeaders } from '@/lib/config';
import Link from 'next/link';

interface AudioAsset {
  id: number;
  title: string;
  description: string | null;
  style: string | null;
  audioUrl: string | null;
  localPath: string | null;
  duration: number | null;
  status: string;
  source: string | null;
  createdAt: string;
}

const STYLES = [
  { id: 'cyberpunk', name: '赛博朋克电子', emoji: '🤖', prompt: 'Cyberpunk electronic music, futuristic, energetic, fast-paced, synthesizer, heavy bass, sci-fi atmosphere, instrumental' },
  { id: 'lofi', name: '治愈系 Lo-fi', emoji: '🌧️', prompt: 'Lo-fi chill hop, warm and cozy, relaxing piano with soft beat, rain ambience, gentle and peaceful, suitable for lifestyle and food vlogs, instrumental' },
  { id: 'chinese', name: '古风轻音乐', emoji: '🏯', prompt: 'Traditional Chinese guzheng and flute melody, elegant and serene, zen atmosphere, nature inspired, suitable for hanfu and cultural videos, instrumental' },
  { id: 'edm', name: '动感电子节奏', emoji: '⚡', prompt: 'Upbeat electronic dance music, energetic and motivational, driving rhythm, perfect for sports and fitness videos, modern pop-electronic, instrumental' },
  { id: 'vlog', name: '轻快 Vlog 配乐', emoji: '🌞', prompt: 'Bright and cheerful acoustic guitar with light percussion, happy and optimistic morning vibe, perfect for daily vlog and travel videos, instrumental' },
  { id: 'cinematic', name: '电影感配乐', emoji: '🎬', prompt: 'Cinematic orchestral music, epic and emotional, strings and brass, building tension, dramatic, suitable for movie trailer style videos, instrumental' },
  { id: 'jazz', name: '爵士轻松', emoji: '🎷', prompt: 'Smooth jazz, relaxed and sophisticated, piano and saxophone, cafe atmosphere, warm and inviting, instrumental' },
  { id: 'ambient', name: '环境白噪音', emoji: '🌊', prompt: 'Ambient nature sounds, ocean waves, gentle rain, forest ambience, peaceful and meditative, suitable for sleep and relaxation, instrumental' },
];

export default function MusicPage() {
  const [audios, setAudios] = useState<AudioAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [isInstrumental, setIsInstrumental] = useState(true);
  const [message, setMessage] = useState('');
  const [currentAudio, setCurrentAudio] = useState<string | null>(null);

  useEffect(() => { loadAudios(); }, []);

  async function loadAudios() {
    try {
      const res = await fetch(`${API_URL}/api/music`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setAudios(data.data || []);
    } catch (e) { /* ignore */ }
  }

  async function handleGenerate() {
    const prompt = customPrompt || STYLES.find(s => s.id === selectedStyle)?.prompt;
    if (!prompt) { setMessage('请选择风格或输入自定义描述'); return; }
    setGenerating(true); setMessage('');
    try {
      const res = await fetch(`${API_URL}/api/music/generate`, { method: 'POST', headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, isInstrumental, style: selectedStyle || 'custom' }) });
      const data = await res.json();
      if (data.success) { setMessage('✅ 生成成功！'); loadAudios(); setCustomPrompt(''); }
      else { setMessage('❌ 生成失败：' + (data.message || '未知错误')); }
    } catch (e: any) { setMessage('❌ 网络错误：' + e.message); }
    setGenerating(false);
  }

  async function handleDelete(id: number) {
    if (!confirm('确定删除？')) return;
    try { const res = await fetch(`${API_URL}/api/music/${id}`, { method: 'DELETE', headers: getAuthHeaders() }); const data = await res.json(); if (data.success) { setMessage('✅ 已删除'); loadAudios(); } }
    catch { /* ignore */ }
  }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">🎵</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">AI 音乐生成</h1>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm ${message.includes('✅') ? 'bg-[var(--success-light)] text-[var(--success)] border border-[var(--success)]/20' : 'bg-[var(--error-light)] text-[var(--error)] border border-[var(--error)]/20'}`}>{message}</div>
        )}

        {/* Style Selection */}
        <div className="bg-white border border-[var(--border)] rounded-xl p-6 mb-5 shadow-[var(--shadow-xs)]">
          <h3 className="font-semibold text-[var(--text-primary)] mb-4">选择风格</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {STYLES.map(s => (
              <button key={s.id} onClick={() => { setSelectedStyle(s.id); setCustomPrompt(''); }}
                className={`p-4 rounded-xl border-2 text-left transition ${selectedStyle === s.id ? 'border-[var(--primary)] bg-[var(--primary-light)]' : 'border-[var(--border)] hover:border-[var(--primary)]/50 hover:bg-[var(--bg-subtle)]'}`}>
                <span className="text-2xl block mb-1">{s.emoji}</span>
                <div className="text-sm font-medium text-[var(--text-primary)]">{s.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Prompt */}
        <div className="bg-white border border-[var(--border)] rounded-xl p-6 mb-5 shadow-[var(--shadow-xs)]">
          <h3 className="font-semibold text-[var(--text-primary)] mb-3">自定义描述（可选）</h3>
          <textarea className="textarea" rows={3} placeholder="描述你想要的音乐风格..." value={customPrompt} onChange={e => { setCustomPrompt(e.target.value); setSelectedStyle(''); }} />
          <label className="flex items-center gap-2 mt-3 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 rounded" checked={isInstrumental} onChange={e => setIsInstrumental(e.target.checked)} />
            <span className="text-sm text-[var(--text-secondary)]">纯音乐（无人声）</span>
          </label>
          <button onClick={handleGenerate} disabled={generating}
            className={`mt-4 btn-accent ${generating ? 'opacity-50 cursor-not-allowed' : ''}`}>
            {generating ? '🎵 生成中...' : '🎵 生成音乐'}
          </button>
        </div>

        {/* Audio List */}
        <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
          <h3 className="font-semibold text-[var(--text-primary)] mb-4">已生成的音频</h3>
          {audios.length === 0 ? (
            <div className="text-center py-8 text-[var(--text-tertiary)] text-sm">暂无音频，点击上方按钮生成</div>
          ) : (
            <div className="space-y-2">
              {audios.map(a => (
                <div key={a.id} className="flex items-center gap-3 p-3 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-subtle)] transition">
                  <button onClick={() => a.audioUrl && setCurrentAudio(a.audioUrl)}
                    className="w-10 h-10 rounded-full bg-[var(--primary-light)] text-[var(--primary)] flex items-center justify-center hover:bg-[var(--primary)] hover:text-white transition">
                    {currentAudio === a.audioUrl ? '⏸' : '▶'}
                  </button>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-[var(--text-primary)]">{a.title}</div>
                    <div className="text-xs text-[var(--text-tertiary)]">{a.style} · {new Date(a.createdAt).toLocaleDateString('zh-CN')}</div>
                  </div>
                  <span className={`badge ${a.status === 'generated' ? 'badge-success' : 'badge-warning'}`}>{a.status}</span>
                  <button onClick={() => handleDelete(a.id)} className="text-[var(--text-tertiary)] hover:text-[var(--error)] transition">🗑️</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Audio Player */}
      {currentAudio && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[var(--border)] p-3 shadow-[var(--shadow-lg)]">
          <div className="max-w-[1280px] mx-auto flex items-center gap-4">
            <audio src={currentAudio} controls autoPlay className="flex-1" />
            <button onClick={() => setCurrentAudio(null)} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] text-xl">×</button>
          </div>
        </div>
      )}
    </div>
  );
}
