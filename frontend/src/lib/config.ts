// API 配置 — 从 localStorage 动态获取 token
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003';

/** 从 localStorage 获取 token */
export function getToken(): string {
  if (typeof window === 'undefined') return ''; // SSR 保护
  return localStorage.getItem('token') || '';
}

/** 构建认证请求头 */
export function getAuthHeaders(): Record<string, string> {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
  };
}