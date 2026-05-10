'use client';

import { useState, useEffect } from 'react';
import { API_URL, getAuthHeaders } from '@/lib/config';

interface Video {
  name: string;
  path: string;
  size: number;
  created: string;
}

interface ContentResult {
  title?: string;
  script?: string[];
  imagePrompts?: string[];
}

const ASPECT_RATIOS = [
  { id: '9:16', name: '竖屏 (9:16)', desc: '适合抖音、小红书短视频' },
  { id: '16:9', name: '横屏 (16:9)', desc: '适合 YouTube、B 站' },
  { id: '1:1', name: '方形 (1:1)', desc: '适合 Instagram' },
];

const VOICES = [
  { id: 'zh-CN-female', name: '女声 (活泼)' },
  { id: 'zh-CN-male', name: '男声 (稳重)' },
  { id: 'zh-CN-emo', name: '情感女声' },
];

const THEMES = [
  { id: 'general', name: '通用主题' },
  { id: 'lifestyle', name: '生活方式' },
  { id: 'tech', name: '科技数码' },
  { id: 'education', name: '教育培训' },
  { id: 'business', name: '商业职场' },
  { id: 'entertainment', name: '娱乐搞笑' },
];

export default function VideoPage() {
  const [topic, setTopic] = useState('');
  const [theme, setTheme] = useState('general');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [voice, setVoice] = useState('');
  const [useBgm, setUseBgm] = useState(true);
  const [nScenes, setNScenes] = useState(5);
  const [isRunning, setIsRunning] = useState(false);
  const [health, setHealth] = useState<boolean | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generatingContent, setGeneratingContent] = useState(false);
  const [contentResult, setContentResult] = useState<ContentResult | null>(null);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [videos, setVideos] = useState<Video[]>([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    checkHealth();
    loadVideos();
  }, []);

  async function checkHealth() {
    try {
      const res = await fetch(`${API_URL}/api/video/health`);
      const data = await res.json();
      setIsRunning(data.running);
      setHealth(data.running);
    } catch {
      setHealth(false);
    }
  }

  async function loadVideos() {
    try {
      const res = await fetch(`${API_URL}/api/video/list`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setVideos(data.videos || []);
    } catch { /* ignore */ }
  }

  async function handleGenerateContent() {
    if (!topic) { setMessage('请输入视频主题'); return; }
    setGeneratingContent(true);
    setMessage('');
    setContentResult(null);
    try {
      const res = await fetch(`${API_URL}/api/video/content`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, nScenes }),
      });
      const data = await res.json();
      if (data.success) {
        setContentResult(data);
        setMessage('✅ 内容生成成功！');
      } else {
        setMessage('❌ 内容生成失败：' + (data.error || '未知错误'));
      }
    } catch (e: any) {
      setMessage('❌ 网络错误：' + e.message);
    } finally {
      setGeneratingContent(false);
    }
  }

  async function handleGenerateVideo() {
    if (!topic) { setMessage('请输入视频主题'); return; }
    setGenerating(true);
    setMessage('');
    setTaskId(null);
    setStatus('正在启动视频生成...');
    try {
      const res = await fetch(`${API_URL}/api/video/generate`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, theme, aspectRatio, voice, bgm: useBgm ? 'default' : '' }),
      });
      const data = await res.json();
      if (data.success) {
        setTaskId(data.taskId);
        setStatus('视频生成中，请稍候...');
        setMessage('🎬 视频生成任务已提交，PID: ' + data.taskId);
        if (data.videoUrl) {
          setStatus('✅ 视频生成完成！');
          loadVideos();
        }
      } else {
        setMessage('❌ 视频生成失败：' + (data.error || '未知错误'));
        setGenerating(false);
        setStatus('');
      }
    } catch (e: any) {
      setMessage('❌ 网络错误：' + e.message);
      setGenerating(false);
      setStatus('');
    }
  }

  async function handleCheckStatus() {
    if (!taskId) return;
    try {
      const res = await fetch(`${API_URL}/api/video/status/${taskId}`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        setStatus(`状态: ${data.status} | 进度: ${data.progress || 0}%`);
        if (data.status === 'completed') {
          setGenerating(false);
          loadVideos();
        }
      }
    } catch { /* ignore */ }
  }

  function formatSize(bytes: number) {
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Status Banner */}
      <div style={{
        padding: '16px',
        borderRadius: '12px',
        marginBottom: '24px',
        background: health === false ? '#fef2f2' : health === true ? '#f0fdf4' : '#f3f4f6',
        border: `1px solid ${health === false ? '#fecaca' : health === true ? '#bbf7d0' : '#e5e7eb'}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '24px' }}>
            {health === null ? '⏳' : health === false ? '❌' : '✅'}
          </span>
          <div>
            <div style={{ fontWeight: 600, color: '#374151' }}>
              {health === null ? '检查中...' : health === false ? 'Pixelle-Video 服务未启动' : 'Pixelle-Video 服务运行正常'}
            </div>
            <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>
              {health === false && (
                <>请先运行 <code style={{ background: '#fee2e2', padding: '2px 6px', borderRadius: '4px' }}>D:\OpenClawSandbox\Pixelle-Video\start_web.bat</code> 启动服务</>
              )}
            </div>
          </div>
          <button onClick={checkHealth} style={{ marginLeft: 'auto', padding: '8px 16px', background: '#e5e7eb', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            刷新状态
          </button>
        </div>
      </div>

      <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>🎬 AI 视频生成</h1>
      <p style={{ color: '#6b7280', marginBottom: '24px' }}>基于 Pixelle-Video 引擎，AI 全自动短视频创作</p>

      {/* Configuration */}
      <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>📝 视频配置</h2>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontWeight: 500, marginBottom: '8px' }}>视频主题 / 主题</label>
          <input
            type="text"
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="例如：为什么要养成阅读习惯"
            style={{ width: '100%', padding: '12px', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '15px', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '16px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 500, marginBottom: '8px' }}>主题风格</label>
            <select value={theme} onChange={e => setTheme(e.target.value)} style={{ width: '100%', padding: '10px', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
              {THEMES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 500, marginBottom: '8px' }}>画面比例</label>
            <select value={aspectRatio} onChange={e => setAspectRatio(e.target.value)} style={{ width: '100%', padding: '10px', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
              {ASPECT_RATIOS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 500, marginBottom: '8px' }}>配音音色</label>
            <select value={voice} onChange={e => setVoice(e.target.value)} style={{ width: '100%', padding: '10px', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
              <option value="">默认</option>
              {VOICES.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontWeight: 500, marginBottom: '8px' }}>分镜数量: {nScenes}</label>
            <input type="range" min="3" max="10" value={nScenes} onChange={e => setNScenes(parseInt(e.target.value))} style={{ width: '100%' }} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={useBgm} onChange={e => setUseBgm(e.target.checked)} />
            添加背景音乐
          </label>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
        <button
          onClick={handleGenerateContent}
          disabled={generatingContent || generating || !health}
          style={{
            flex: 1, padding: '14px', borderRadius: '10px', border: 'none', cursor: (generatingContent || !health) ? 'not-allowed' : 'pointer',
            background: (generatingContent || !health) ? '#e5e7eb' : '#f59e0b', color: '#fff', fontWeight: 600, fontSize: '15px',
          }}
        >
          {generatingContent ? '⏳ 生成中...' : '📝 生成内容脚本'}
        </button>
        <button
          onClick={handleGenerateVideo}
          disabled={generating || !health}
          style={{
            flex: 1, padding: '14px', borderRadius: '10px', border: 'none', cursor: (generating || !health) ? 'not-allowed' : 'pointer',
            background: (generating || !health) ? '#e5e7eb' : '#2563eb', color: '#fff', fontWeight: 600, fontSize: '15px',
          }}
        >
          {generating ? '⏳ 生成中...' : '🎬 生成视频'}
        </button>
        {taskId && (
          <button onClick={handleCheckStatus} style={{ padding: '14px 20px', borderRadius: '10px', border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer' }}>
            🔄 检查状态
          </button>
        )}
      </div>

      {/* Content Result */}
      {contentResult && (
        <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>📄 生成的内容</h2>
          {contentResult.title && (
            <div style={{ marginBottom: '16px', padding: '12px', background: '#eff6ff', borderRadius: '8px' }}>
              <div style={{ fontSize: '13px', color: '#6b7280' }}>标题</div>
              <div style={{ fontSize: '18px', fontWeight: 600 }}>{contentResult.title}</div>
            </div>
          )}
          {contentResult.script && contentResult.script.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '14px', fontWeight: 500, marginBottom: '8px', color: '#374151' }}>分镜文案 ({contentResult.script.length})</div>
              {contentResult.script.map((s, i) => (
                <div key={i} style={{ padding: '10px', borderBottom: '1px solid #f3f4f6', fontSize: '14px' }}>
                  <span style={{ background: '#e5e7eb', padding: '2px 8px', borderRadius: '4px', marginRight: '8px', fontSize: '12px' }}>{i + 1}</span>
                  {s}
                </div>
              ))}
            </div>
          )}
          {contentResult.imagePrompts && contentResult.imagePrompts.length > 0 && (
            <div>
              <div style={{ fontSize: '14px', fontWeight: 500, marginBottom: '8px', color: '#374151' }}>图像提示词</div>
              {contentResult.imagePrompts.map((p, i) => (
                <div key={i} style={{ padding: '8px', background: '#f9fafb', borderRadius: '6px', marginBottom: '6px', fontSize: '13px', color: '#6b7280' }}>
                  <span style={{ background: '#dbeafe', padding: '2px 8px', borderRadius: '4px', marginRight: '8px', fontSize: '12px' }}>{i + 1}</span>
                  {p}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Status */}
      {status && (
        <div style={{ padding: '12px 16px', background: '#eff6ff', borderRadius: '8px', marginBottom: '24px', fontSize: '14px' }}>
          {status}
        </div>
      )}

      {/* Message */}
      {message && (
        <div style={{ padding: '12px 16px', background: message.includes('✅') ? '#f0fdf4' : message.includes('❌') ? '#fef2f2' : '#f3f4f6', borderRadius: '8px', marginBottom: '24px' }}>
          {message}
        </div>
      )}

      {/* Video List */}
      <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>📁 生成的视频</h2>
        {videos.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>暂无生成记录</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {videos.map((v, i) => (
              <div key={i} style={{ border: '1px solid #e5e7eb', borderRadius: '12px', overflow: 'hidden' }}>
                <video src={`${API_URL}/api/files/${v.name}`} controls style={{ width: '100%', display: 'block' }} />
                <div style={{ padding: '12px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 500, marginBottom: '4px' }}>{v.name}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>{formatSize(v.size)} · {new Date(v.created).toLocaleDateString()}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}