'use client';

import { useState, useEffect } from 'react';
import { API_URL, getAuthHeaders } from '@/lib/config';

interface SoundPack {
  id: number;
  name: string;
  category: string;
  tags: string[];
  mood: string;
  duration: number;
  bpm: number;
  description: string;
}

interface AudioAsset {
  id: number;
  title: string;
  description: string | null;
  style: string | null;
  audioUrl: string | null;
  status: string;
  createdAt: string;
}

const CATEGORY_NAMES: Record<string, { name: string; emoji: string }> = {
  bgm: { name: '背景音乐', emoji: '🎵' },
  ambient: { name: '环境音', emoji: '🌊' },
  sfx: { name: '音效', emoji: '🔔' },
};

const MOOD_COLORS: Record<string, string> = {
  '欢快': 'bg-yellow-100 text-yellow-700',
  '温暖': 'bg-orange-100 text-orange-700',
  '优雅': 'bg-purple-100 text-purple-700',
  '燃': 'bg-red-100 text-red-700',
  '活力': 'bg-green-100 text-green-700',
  '宁静': 'bg-blue-100 text-blue-700',
  '紧张': 'bg-gray-100 text-gray-700',
  '有趣': 'bg-pink-100 text-pink-700',
  '开心': 'bg-emerald-100 text-emerald-700',
};

export default function SoundPacksPage() {
  const [packs, setPacks] = useState<SoundPack[]>([]);
  const [myLibrary, setMyLibrary] = useState<AudioAsset[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeTag, setActiveTag] = useState('');
  const [currentAudio, setCurrentAudio] = useState<string | null>(null);
  const [generating, setGenerating] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'packs' | 'library'>('packs');

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [packsRes, catsRes, tagsRes, libRes] = await Promise.all([
        fetch(`${API_URL}/api/sound-packs`, { headers: getAuthHeaders() }),
        fetch(`${API_URL}/api/sound-packs/categories`, { headers: getAuthHeaders() }),
        fetch(`${API_URL}/api/sound-packs/tags`, { headers: getAuthHeaders() }),
        fetch(`${API_URL}/api/sound-packs/my-library`, { headers: getAuthHeaders() }),
      ]);
      const packsData = await packsRes.json();
      const catsData = await catsRes.json();
      const tagsData = await tagsRes.json();
      const libData = await libRes.json();
      if (packsData.success) setPacks(packsData.data);
      if (catsData.success) setCategories(catsData.data);
      if (tagsData.success) setTags(tagsData.data);
      if (libData.success) setMyLibrary(libData.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handleUsePack(pack: SoundPack) {
    setGenerating(pack.id); setMessage('');
    try {
      const res = await fetch(`${API_URL}/api/sound-packs/${pack.id}/use`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`✅ ${pack.name} 已生成并添加到你的库`);
        loadData();
      } else {
        setMessage('❌ 生成失败：' + (data.message || '未知错误'));
      }
    } catch (e: any) { setMessage('❌ 网络错误：' + e.message); }
    setGenerating(null);
  }

  async function handleDelete(id: number) {
    if (!confirm('确定删除？')) return;
    try {
      const res = await fetch(`${API_URL}/api/sound-packs/my-library/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) { setMessage('✅ 已删除'); loadData(); }
    } catch { /* ignore */ }
  }

  const filtered = packs.filter(p => {
    if (activeCategory !== 'all' && p.category !== activeCategory) return false;
    if (activeTag && !p.tags.includes(activeTag)) return false;
    return true;
  });

  const formatDuration = (seconds: number) => {
    if (seconds >= 60) return `${Math.floor(seconds / 60)}分${seconds % 60}秒`;
    return `${seconds}秒`;
  };

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">🎧</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">音效包</h1>
          </div>
          <div className="flex gap-1 bg-[var(--bg-subtle)] rounded-lg p-1">
            <button onClick={() => setActiveTab('packs')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${activeTab === 'packs' ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'}`}>
              📦 音效库
            </button>
            <button onClick={() => setActiveTab('library')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${activeTab === 'library' ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'}`}>
              🎵 我的库 ({myLibrary.length})
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm ${message.includes('✅') ? 'bg-[var(--success-light)] text-[var(--success)] border border-[var(--success)]/20' : 'bg-[var(--error-light)] text-[var(--error)] border border-[var(--error)]/20'}`}>{message}</div>
        )}

        {activeTab === 'packs' ? (
          <>
            {/* Category Filter */}
            <div className="flex items-center gap-2 mb-4">
              <button onClick={() => { setActiveCategory('all'); setActiveTag(''); }}
                className={`px-3 py-1.5 rounded-lg text-sm transition border ${activeCategory === 'all' ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>
                🌐 全部
              </button>
              {categories.map(c => (
                <button key={c.key} onClick={() => { setActiveCategory(c.key); setActiveTag(''); }}
                  className={`px-3 py-1.5 rounded-lg text-sm transition border ${activeCategory === c.key ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>
                  {c.emoji} {c.name} ({c.count})
                </button>
              ))}
            </div>

            {/* Tag Filter */}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-5">
                <span className="text-xs text-[var(--text-tertiary)] py-1.5">标签：</span>
                {tags.map(t => (
                  <button key={t} onClick={() => setActiveTag(activeTag === t ? '' : t)}
                    className={`px-2 py-1 rounded-full text-xs transition ${activeTag === t ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--border)]'}`}>
                    {t}
                  </button>
                ))}
              </div>
            )}

            {/* Sound Packs Grid */}
            {loading ? (
              <div className="text-center py-12 text-[var(--text-tertiary)]">加载中...</div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-12 text-[var(--text-tertiary)]">暂无匹配的音效</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map(pack => {
                  const cat = CATEGORY_NAMES[pack.category] || { emoji: '🎵', name: pack.category };
                  return (
                    <div key={pack.id} className="bg-white border border-[var(--border)] rounded-xl overflow-hidden shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-md)] transition-shadow">
                      <div className="px-4 py-3 flex items-center gap-2 bg-[var(--bg-surface)] border-b border-[var(--border)]">
                        <span className="text-xl">{cat.emoji}</span>
                        <div className="flex-1">
                          <div className="font-medium text-sm text-[var(--text-primary)]">{pack.name}</div>
                          <div className="text-xs text-[var(--text-tertiary)]">{cat.name}</div>
                        </div>
                        {pack.mood && MOOD_COLORS[pack.mood] && (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${MOOD_COLORS[pack.mood]}`}>{pack.mood}</span>
                        )}
                      </div>
                      <div className="p-4">
                        <p className="text-xs text-[var(--text-secondary)] mb-3">{pack.description}</p>
                        <div className="flex items-center gap-3 text-xs text-[var(--text-tertiary)] mb-3">
                          <span>⏱ {formatDuration(pack.duration)}</span>
                          {pack.bpm > 0 && <span>🥁 {pack.bpm} BPM</span>}
                        </div>
                        <div className="flex flex-wrap gap-1 mb-3">
                          {pack.tags.map(t => (
                            <span key={t} className="text-[10px] px-1.5 py-0.5 bg-[var(--bg-subtle)] text-[var(--text-tertiary)] rounded">{t}</span>
                          ))}
                        </div>
                        <button onClick={() => handleUsePack(pack)} disabled={generating === pack.id}
                          className={`w-full py-2 rounded-lg text-sm font-medium transition ${generating === pack.id ? 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed' : 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] active:scale-[0.98]'}`}>
                          {generating === pack.id ? '🎵 生成中...' : '✨ 使用此音效'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* My Library */
          <>
            {myLibrary.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-3">🎵</div>
                <p className="text-[var(--text-tertiary)] mb-3">还没有音频</p>
                <p className="text-sm text-[var(--text-secondary)]">去音效库选择并生成你的第一个音效吧</p>
              </div>
            ) : (
              <div className="space-y-2">
                {myLibrary.map(a => (
                  <div key={a.id} className="flex items-center gap-3 p-3 bg-white border border-[var(--border)] rounded-lg hover:bg-[var(--bg-subtle)] transition">
                    <button onClick={() => a.audioUrl && setCurrentAudio(a.audioUrl)}
                      className="w-10 h-10 rounded-full bg-[var(--primary-light)] text-[var(--primary)] flex items-center justify-center hover:bg-[var(--primary)] hover:text-white transition">
                      {currentAudio === a.audioUrl ? '⏸' : '▶'}
                    </button>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-[var(--text-primary)]">{a.title}</div>
                      <div className="text-xs text-[var(--text-tertiary)]">{a.style} · {new Date(a.createdAt).toLocaleDateString('zh-CN')}</div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${a.status === 'generated' ? 'bg-[var(--success-light)] text-[var(--success)]' : 'bg-[var(--warning-light)] text-[var(--warning)]'}`}>
                      {a.status === 'generated' ? '✅ 就绪' : '⏳ 生成中'}
                    </span>
                    <button onClick={() => handleDelete(a.id)} className="text-[var(--text-tertiary)] hover:text-[var(--error)] transition">🗑️</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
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
