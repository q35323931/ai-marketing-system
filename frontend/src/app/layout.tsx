import Link from 'next/link';
import './globals.css';

const NAV_ITEMS = [
  // 内容
  { label: '调研', href: '/survey', iconName: 'ClipboardList' },
  { label: '分析', href: '/analysis', iconName: 'BarChart3' },
  { label: '趋势', href: '/trends', iconName: 'TrendingUp' },
  { label: '生成', href: '/generate', iconName: 'Sparkles' },
  { label: '提示词', href: '/prompt-generator', iconName: 'Wand2' },
  { label: 'Prompt 库', href: '/prompts', iconName: 'FileText' },
  // 分发
  { label: '分发', href: '/distribute', iconName: 'Share2' },
  { label: '发布', href: '/publish', iconName: 'Send' },
  { label: '日历', href: '/calendar', iconName: 'Calendar' },
  { label: '平台', href: '/platforms', iconName: 'LayoutGrid' },
  { label: '账号', href: '/accounts', iconName: 'KeyRound' },
  // 资产
  { label: '素材库', href: '/assets', iconName: 'Image' },
  { label: '品牌语气', href: '/brand-voices', iconName: 'MessageSquare' },
  { label: 'Remix', href: '/remix', iconName: 'Repeat' },
  { label: 'AI 音乐', href: '/music', iconName: 'Music' },
  { label: 'AI 视频', href: '/video', iconName: 'Video' },
  { label: '音效包', href: '/sound-packs', iconName: 'Headphones' },
  // 数据
  { label: '数据', href: '/analytics', iconName: 'PieChart' },
  { label: '智能体', href: '/agent', iconName: 'Bot' },
];

// Icon 映射 — 避免 SSR 问题，用动态 import
import { ClipboardList, BarChart3, TrendingUp, Sparkles, Wand2, FileText, Share2, Send, Calendar, LayoutGrid, KeyRound, Image, MessageSquare, Repeat, Music, Headphones, PieChart, Bot, Settings, ChevronRight, LayoutDashboard, Video } from 'lucide-react';

const ICON_MAP: Record<string, any> = {
  ClipboardList, BarChart3, TrendingUp, Sparkles, Wand2, FileText,
  Share2, Send, Calendar, LayoutGrid, KeyRound, Image,
  MessageSquare, Repeat, Music, Headphones, PieChart, Bot,
  Settings, ChevronRight, LayoutDashboard, Video
};

function NavIcon({ name, size = 16 }: { name: string; size?: number }) {
  const Icon = ICON_MAP[name];
  if (!Icon) return null;
  return <Icon size={size} strokeWidth={1.75} />;
}

const NAV_GROUPS = [
  {
    label: '导航',
    items: [{ label: '工作台', href: '/', iconName: 'LayoutDashboard' }],
  },
  {
    label: '内容',
    items: NAV_ITEMS.filter(item =>
      ['/survey', '/analysis', '/trends', '/generate', '/prompt-generator', '/prompts'].includes(item.href)
    ),
  },
  {
    label: '分发',
    items: NAV_ITEMS.filter(item =>
      ['/distribute', '/publish', '/calendar', '/platforms', '/accounts'].includes(item.href)
    ),
  },
  {
    label: '资产',
    items: NAV_ITEMS.filter(item =>
      ['/assets', '/brand-voices', '/remix', '/music', '/sound-packs'].includes(item.href)
    ),
  },
  {
    label: '数据',
    items: NAV_ITEMS.filter(item =>
      ['/analytics', '/agent'].includes(item.href)
    ),
  },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <div className="flex min-h-screen bg-[#F7F8FA]">
          {/* Sidebar */}
          <aside className="fixed left-0 top-0 bottom-0 w-[220px] bg-white border-r border-[#E5E7EB] flex flex-col z-40">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2.5 px-5 py-4 border-b border-[#E5E7EB] hover:bg-[#F9FAFB] transition-colors">
              <span className="w-7 h-7 rounded-lg bg-[#2563EB] flex items-center justify-center">
                <span className="text-white text-[13px] font-bold">AI</span>
              </span>
              <span className="font-semibold text-[14px] text-[#0F172A]">AI 营销系统</span>
            </Link>

            {/* Nav */}
            <nav className="flex-1 overflow-y-auto py-3 px-2">
              {NAV_GROUPS.map(group => (
                <div key={group.label} className="mb-4">
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                    {group.label}
                  </div>
                  {group.items.map(item => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937] transition-colors"
                    >
                      <NavIcon name={item.iconName} size={15} />
                      <span>{item.label}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </nav>

            {/* Bottom */}
            <div className="border-t border-[#E5E7EB] p-2">
              <Link
                href="/settings"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937] transition-colors"
              >
                <NavIcon name="Settings" size={15} />
                <span>设置</span>
              </Link>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 ml-[220px]">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}