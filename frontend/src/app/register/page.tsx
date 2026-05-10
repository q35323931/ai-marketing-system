'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const API = 'http://localhost:3003';

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (password !== confirmPassword) { setError('两次密码输入不一致'); return; }
    if (password.length < 6) { setError('密码至少 6 位'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/users/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, email: email || undefined, password }) });
      const data = await res.json();
      if (!data.success) { setError(data.message || '注册失败'); return; }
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
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-3">创建账号</h1>
          <p className="text-[var(--text-secondary)] mt-1">注册 AI 营销系统</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">用户名 <span className="text-[var(--error)]">*</span></label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="input" placeholder="请输入用户名" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">邮箱</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="选填" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">密码 <span className="text-[var(--error)]">*</span></label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="至少 6 位" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">确认密码 <span className="text-[var(--error)]">*</span></label>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="input" placeholder="再次输入密码" required />
          </div>
          {error && (<div className="text-sm p-3 bg-[var(--error-light)] text-[var(--error)] rounded-lg border border-[var(--error)]/20">{error}</div>)}
          <button type="submit" disabled={loading} className={`w-full py-3 rounded-lg font-medium transition ${loading ? 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed' : 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] active:scale-[0.98]'}`}>
            {loading ? '注册中...' : '注册'}
          </button>
        </form>
        <div className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          已有账号？{' '}<Link href="/login" className="text-[var(--primary)] hover:underline">立即登录</Link>
        </div>
      </div>
    </div>
  );
}
