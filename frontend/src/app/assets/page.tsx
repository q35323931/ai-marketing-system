'use client';
import { useState, useEffect } from 'react';

const API = 'http://localhost:3003';
const getHeaders = () => {
  const token = localStorage.getItem('token') || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOiJkZXYiLCJpYXQiOjE3NzYzOTcxODgsImV4cCI6MTgwNzkzMzE4OH0.pTwOWz8E1x0yo9pqnKIkN5DwH4TBdqSMQQkhTF9Cb6Y';
  return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
};

type AssetTab = 'products' | 'persons' | 'scenes';

export default function AssetsPage() {
  const [activeTab, setActiveTab] = useState<AssetTab>('products');
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadData, setUploadData] = useState({ name: '', description: '', category: '', tags: '' });
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');

  const tabConfig: Record<AssetTab, { label: string; icon: string }> = {
    products: { label: '产品素材', icon: '📦' },
    persons: { label: '人物素材', icon: '👤' },
    scenes: { label: '场景素材', icon: '🏞️' },
  };

  useEffect(() => { loadAssets(); }, [activeTab]);

  async function loadAssets() {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/assets/${activeTab}`, { headers: getHeaders() });
      const data = await res.json();
      setAssets(data.success ? data.data : []);
    } catch { setAssets([]); }
    finally { setLoading(false); }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault(); setMessage('');
    if (!uploadFile) { setMessage('请选择图片'); return; }
    const formData = new FormData();
    formData.append('image', uploadFile);
    formData.append('name', uploadData.name);
    formData.append('description', uploadData.description);
    if (activeTab === 'products') formData.append('category', uploadData.category);
    formData.append('tags', uploadData.tags);
    try {
      const res = await fetch(`${API}/api/assets/${activeTab}/upload`, { method: 'POST', headers: { Authorization: getHeaders().Authorization }, body: formData });
      const data = await res.json();
      if (data.success) { setMessage('✅ 上传成功'); setShowUpload(false); setUploadData({ name: '', description: '', category: '', tags: '' }); setUploadFile(null); loadAssets(); }
      else { setMessage('❌ ' + data.message); }
    } catch { setMessage('❌ 上传失败'); }
  }

  async function handleDelete(id: number) {
    if (!confirm('确定删除？')) return;
    try { const res = await fetch(`${API}/api/assets/${activeTab}/${id}`, { method: 'DELETE', headers: getHeaders() }); if ((await res.json()).success) loadAssets(); } catch {}
  }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">📦</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">素材管理</h1>
          </div>
          <button onClick={() => setShowUpload(!showUpload)} className="btn-primary text-sm">+ 上传素材</button>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Tabs */}
        <div className="flex gap-1 bg-white border border-[var(--border)] rounded-lg p-1 w-fit mb-5">
          {(Object.keys(tabConfig) as AssetTab[]).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === tab ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>
              {tabConfig[tab].icon} {tabConfig[tab].label}
            </button>
          ))}
        </div>

        {/* Upload Form */}
        {showUpload && (
          <div className="bg-white border border-[var(--border)] rounded-xl p-6 mb-5 shadow-[var(--shadow-xs)]">
            <h3 className="font-semibold text-[var(--text-primary)] mb-4">上传{tabConfig[activeTab].label}</h3>
            <form onSubmit={handleUpload} className="space-y-4 max-w-lg">
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">图片 *</label>
                <input type="file" accept="image/*" onChange={(e) => setUploadFile(e.target.files?.[0] || null)} className="w-full text-sm" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">名称</label>
                <input type="text" value={uploadData.name} onChange={(e) => setUploadData({ ...uploadData, name: e.target.value })} className="input" placeholder="素材名称" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">描述</label>
                <textarea value={uploadData.description} onChange={(e) => setUploadData({ ...uploadData, description: e.target.value })} className="textarea" rows={2} placeholder="描述（可选）" />
              </div>
              {activeTab === 'products' && (
                <div>
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">分类</label>
                  <input type="text" value={uploadData.category} onChange={(e) => setUploadData({ ...uploadData, category: e.target.value })} className="input" placeholder="产品类目" />
                </div>
              )}
              {message && (<div className={`text-sm ${message.startsWith('✅') ? 'text-[var(--success)]' : 'text-[var(--error)]'}`}>{message}</div>)}
              <div className="flex gap-2">
                <button type="submit" className="btn-primary">上传</button>
                <button type="button" onClick={() => setShowUpload(false)} className="btn-secondary">取消</button>
              </div>
            </form>
          </div>
        )}

        {/* Asset Grid */}
        {loading ? (
          <div className="text-center py-12 text-[var(--text-tertiary)]">加载中...</div>
        ) : assets.length === 0 ? (
          <div className="bg-white border border-[var(--border)] rounded-xl p-12 text-center">
            <span className="text-4xl">{tabConfig[activeTab].icon}</span>
            <p className="text-[var(--text-secondary)] mt-3">暂无{tabConfig[activeTab].label}，点击"上传素材"添加</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {assets.map((asset) => (
              <div key={asset.id} className="bg-white border border-[var(--border)] rounded-xl overflow-hidden group shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-md)] transition-shadow">
                <div className="aspect-square bg-[var(--bg-subtle)] relative">
                  {asset.imageUrl ? (
                    <img src={`${API}${asset.imageUrl}`} alt={asset.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-[var(--text-tertiary)] text-4xl">{tabConfig[activeTab].icon}</div>
                  )}
                  <button onClick={() => handleDelete(asset.id)} className="absolute top-2 right-2 bg-[var(--error)] text-white rounded-full w-6 h-6 text-xs opacity-0 group-hover:opacity-100 transition shadow">✕</button>
                </div>
                <div className="p-3">
                  <div className="text-sm font-medium truncate text-[var(--text-primary)]">{asset.name || '未命名'}</div>
                  <div className="mt-1">
                    <span className={`badge ${asset.status === 'ready' ? 'badge-success' : 'badge-warning'}`}>{asset.status === 'ready' ? '就绪' : asset.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
