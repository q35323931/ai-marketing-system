'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { API_URL, getAuthHeaders } from '@/lib/config';
import { LayoutDashboard, ClipboardList, BarChart3, TrendingUp, Sparkles, FileText, Share2, Send, Calendar, LayoutGrid, KeyRound, Image, MessageSquare, Repeat, Music, Headphones, PieChart, Bot } from 'lucide-react';

// Use Lucide icon components, no emoji
const modules = [
  { href: '/survey', icon: ClipboardList, title: '调研表单', desc: '5步向导式调研，建立营销能力画像', color: 'bg-blue-50 text-blue-600' },
  { href: '/analysis', icon: BarChart3, title: '差距分析', desc: 'AI 自动诊断，雷达图可视化', color: 'bg-cyan-50 text-cyan-600' },
  { href: '/generate', icon: Sparkles, title: '内容工坊', desc: '文案/图片一键生成', color: 'bg-orange-50 text-orange-600' },
  { href: '/remix', icon: Repeat, title: 'Content Remix', desc: '一篇内容自动适配多平台格式', color: 'bg-emerald-50 text-emerald-600' },
  { href: '/calendar', icon: Calendar, title: '内容日历', desc: '排期管理 · 批量生成 · 状态追踪', color: 'bg-amber-50 text-amber-600' },
  { href: '/distribute', icon: Share2, title: '分发中心', desc: '多平台一键发布，状态实时追踪', color: 'bg-blue-50 text-blue-600' },
  { href: '/publish', icon: Send, title: '发布中心', desc: '发布任务管理，定时发布，多平台账号', color: 'bg-emerald-50 text-emerald-600' },
  { href: '/accounts', icon: KeyRound, title: '账号管理', desc: '多平台登录态维护，一键登录', color: 'bg-emerald-50 text-emerald-600' },
  { href: '/brand-voices', icon: MessageSquare, title: '品牌语气', desc: '管理 AI 生成的品牌语气和风格', color: 'bg-cyan-50 text-cyan-600' },
  { href: '/assets', icon: Image, title: '素材管理', desc: '产品/人物/场景素材库', color: 'bg-amber-50 text-amber-600' },
  { href: '/analytics', icon: PieChart, title: '数据追踪', desc: '效果看板 + AI 优化建议', color: 'bg-blue-50 text-blue-600' },
  { href: '/agent', icon: Bot, title: '智能体引擎', desc: '工作流自动化，智能体模板', color: 'bg-emerald-50 text-emerald-600', badge: 'Beta' },
];

export default function Home() {
  const stats = [
    { label: '调研记录', value: '0', change: '暂无数据', positive: false },
    { label: '内容总数', value: '0', change: '暂无数据', positive: false },
    { label: '已发布', value: '0', change: '尚未发布', positive: false },
    { label: '趋势数据', value: '0', change: '等待采集', positive: false },
  ];

  return (
    <div className="min-h-screen">
      {/* Top Bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">工作台</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full font-medium">v3.0</span>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Welcome */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-1">早上好</h2>
          <p className="text-gray-600 text-sm">今天准备做点什么？</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((s, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all">
              <div className="text-sm text-gray-600 font-medium mb-1">{s.label}</div>
              <div className="text-3xl font-bold text-gray-900">{s.value}</div>
              <div className={`text-xs mt-2 ${s.positive ? 'text-emerald-600' : 'text-gray-400'}`}>
                {s.change}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h3 className="text-base font-semibold text-gray-900 mb-3">快捷操作</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Link href="/survey" className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md hover:border-blue-200 transition-all group">
              <ClipboardList className="w-5 h-5 text-blue-600" />
              <div className="text-sm font-medium text-gray-900">开始调研</div>
            </Link>
            <Link href="/generate" className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md hover:border-orange-200 transition-all group">
              <Sparkles className="w-5 h-5 text-orange-600" />
              <div className="text-sm font-medium text-gray-900">生成文案</div>
            </Link>
            <Link href="/publish" className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md hover:border-emerald-200 transition-all group">
              <Send className="w-5 h-5 text-emerald-600" />
              <div className="text-sm font-medium text-gray-900">发布任务</div>
            </Link>
            <Link href="/analytics" className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md hover:border-blue-200 transition-all group">
              <PieChart className="w-5 h-5 text-blue-600" />
              <div className="text-sm font-medium text-gray-900">查看数据</div>
            </Link>
          </div>
        </div>

        {/* Modules */}
        <div>
          <h3 className="text-base font-semibold text-gray-900 mb-3">功能模块</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {modules.map(m => (
              <Link
                key={m.href}
                href={m.href}
                className="group block bg-white border border-gray-200 rounded-xl p-5 transition-all hover:shadow-md hover:border-blue-200 hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-blue-50 text-blue-600">
                    <m.icon size={20} />
                  </div>
                  {m.badge && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-50 text-amber-600">
                      {m.badge}
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">{m.title}</h4>
                <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">{m.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}