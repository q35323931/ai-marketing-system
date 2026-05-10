'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const API = 'http://localhost:3003';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/api/users/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      const data = await res.json();
      if (!data.success) { setError(data.message || '登录失败'); return; }
      localStorage.setItem('token', data.data.token);
      localStorage.setItem('user', JSON.stringify(data.data.user));
      router.push('/');
    } catch { setError('网络错误，请稍后重试'); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-[var(--shadow-lg)] border border-[var(--border)] p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <span className="text-4xl">🚀</span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-3">AI 营销系统</h1>
          <p className="text-[var(--text-secondary)] mt-1">登录你的账号</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">用户名</label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="input" placeholder="请输入用户名" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">密码</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="请输入密码" required />
          </div>
          {error && (<div className="text-sm p-3 bg-[var(--error-light)] text-[var(--error)] rounded-lg border border-[var(--error)]/20">{error}</div>)}
          <button type="submit" disabled={loading} className={`w-full py-3 rounded-lg font-medium transition ${loading ? 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed' : 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] active:scale-[0.98]'}`}>
            {loading ? '登录中...' : '登录'}
          </button>
        </form>
        <div className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          还没有账号？{' '}<Link href="/register" className="text-[var(--primary)] hover:underline">立即注册</Link>
        </div>
      </div>
    </div>
  );
}
