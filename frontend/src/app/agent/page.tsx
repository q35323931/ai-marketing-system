'use client';

import { useState, useEffect } from 'react';
import { API_URL, getAuthHeaders } from '@/lib/config';

const AGENT_TEMPLATES = [
  { name: '📕 小红书日更 Agent', desc: '每天自动采集热点 → 生成文案配图 → 人工审核 → 发布到小红书', triggers: ['每日 9:00', '热点出现时'], platforms: ['小红书'], status: 'available', workflow: { type: 'daily', platform: 'xiaohongshu' } },
  { name: '🎵 抖音短视频 Agent', desc: '根据产品自动生成短视频 → 添加字幕 → 发布到抖音', triggers: ['每周 3 次'], platforms: ['抖音'], status: 'dev', workflow: { type: 'weekly', platform: 'douyin' } },
  { name: '🌐 全平台分发 Agent', desc: '一次生成内容，自动适配多平台格式，批量发布', triggers: ['手动触发'], platforms: ['小红书', '抖音', '知乎', '头条'], status: 'dev', workflow: { type: 'manual', platform: 'all' } },
  { name: '📊 数据监控 Agent', desc: '定时采集各平台数据，自动生成分析报告和优化建议', triggers: ['每日 18:00'], platforms: ['全平台'], status: 'dev', workflow: { type: 'daily', platform: 'all' } }
];

export default function AgentPage() {
  const [activeTab, setActiveTab] = useState<'workflow' | 'templates' | 'logs' | 'tasks'>('workflow');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [agentMode, setAgentMode] = useState<'manual' | 'auto'>('manual');
  const [tasks, setTasks] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [tasksRes, logsRes] = await Promise.all([
        fetch(`${API_URL}/api/agent/tasks?userId=1`, { headers: getAuthHeaders() }).then(r => r.json()),
        fetch(`${API_URL}/api/audit?userId=1&limit=20`, { headers: getAuthHeaders() }).then(r => r.json())
      ]);
      if (tasksRes.success) setTasks(tasksRes.data || []);
      if (logsRes.success) setAuditLogs(logsRes.data || []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }

  async function enableTemplate(template: any) {
    try {
      const res = await fetch(`${API_URL}/api/agent/tasks`, { method: 'POST', headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: 1, workflow: template.workflow, triggerType: 'manual' }) });
      const data = await res.json();
      if (data.success) { loadData(); alert('✅ Agent 已启用！'); }
    } catch { alert('启用失败'); }
  }

  const WORKFLOW_NODES = [
    { id: 'trigger', label: '📥 触发器', desc: '定时/热点/手动', x: 60, y: 140, ready: true },
    { id: 'trends', label: '🔥 热点监控', desc: '微博/百度/小红书', x: 240, y: 60, ready: true },
    { id: 'analysis', label: '🧠 差距诊断', desc: 'AI分析能力缺口', x: 240, y: 220, ready: true },
    { id: 'generate', label: '✏️ 内容生成', desc: '文案/图片/视频', x: 440, y: 140, ready: true },
    { id: 'review', label: '👁👁️ 审核确认', desc: '人工审核/自动', x: 620, y: 60, ready: false },
    { id: 'distribute', label: '🚀 一键分发', desc: '多平台发布', x: 620, y: 220, ready: true },
    { id: 'track', label: '📊 数据追踪', desc: '效果监控回传', x: 800, y: 140, ready: true }
  ];

  const WORKFLOW_CONNECTIONS = [
    { from: 'trigger', to: 'trends' }, { from: 'trigger', to: 'analysis' }, { from: 'trends', to: 'generate' },
    { from: 'analysis', to: 'generate' }, { from: 'generate', to: 'review' }, { from: 'generate', to: 'distribute' },
    { from: 'review', to: 'distribute' }, { from: 'distribute', to: 'track' }, { from: 'track', to: 'analysis' }
  ];

  const statusLabels: Record<string, string> = { pending: '⏳ 待执行', running: '🔄 执行中', success: '✅ 成功', failed: '❌ 失败' };
  const statusColors: Record<string, string> = { pending: 'badge badge-warning', running: 'badge badge-primary', success: 'badge badge-success', failed: 'badge-error' };

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">🤖</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">智能体引擎</h1>
          </div>
          <div className="flex gap-1 bg-[var(--bg-subtle)] rounded-lg p-1">
            <button onClick={() => setAgentMode('manual')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${agentMode === 'manual' ? 'bg-white shadow text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'}`}>🔒 审核模式</button>
            <button onClick={() => setAgentMode('auto')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${agentMode === 'auto' ? 'bg-white shadow text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'}`}>⚡ 自动模式</button>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Stats Bar */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          {[{ label: '任务总数', value: tasks.length, icon: '📋' }, { label: '待执行中', value: tasks.filter(t => t.status === 'pending').length, icon: '⏳' }, { label: '成功', value: tasks.filter(t => t.status === 'success').length, icon: '✅' }, { label: '失败', value: tasks.filter(t => t.status === 'failed').length, icon: '❌' }].map((stat, i) => (
            <div key={i} className="bg-white border border-[var(--border)] rounded-xl p-4 shadow-[var(--shadow-xs)]">
              <div className="flex items-center gap-2">
                <span className="text-xl">{stat.icon}</span>
                <div><div className="text-xl font-bold text-[var(--text-primary)]">{loading ? '-' : stat.value}</div><div className="text-xs text-[var(--text-secondary)]">{stat.label}</div></div>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white border border-[var(--border)] rounded-lg p-1 mb-5">
          {[{ key: 'workflow' as const, label: '🔗 工作流' }, { key: 'templates' as const, label: '📦 模板' }, { key: 'logs' as const, label: '📜 日志' }, { key: 'tasks' as const, label: `📋 任务 (${tasks.length})` }].map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`flex-1 py-2.5 rounded-md text-sm font-medium transition ${activeTab === tab.key ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'}`}>{tab.label}</button>
          ))}
        </div>

        {/* Workflow Tab */}
        {activeTab === 'workflow' && (
          <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-[var(--text-primary)]">营销自动化工作流</h3>
              <div className="flex items-center gap-2 text-xs">
                <span className="flex items-center gap-1"><span className="w-3 h-3 bg-[var(--success)] rounded-full"></span> 已完成</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 bg-[var(--border)] rounded-full"></span> 待配置</span>
              </div>
            </div>
            <div className="relative overflow-x-auto pb-4">
              <svg width="880" height="300" className="mx-auto">
                {WORKFLOW_CONNECTIONS.map((conn, i) => { const fromNode = WORKFLOW_NODES.find(n => n.id === conn.from); const toNode = WORKFLOW_NODES.find(n => n.id === conn.to); if (!fromNode || !toNode) return null; return <line key={i} x1={fromNode.x + 60} y1={fromNode.y + 25} x2={toNode.x} y2={toNode.y + 25} stroke="var(--border)" strokeWidth="2" strokeDasharray={conn.from === 'track' && conn.to === 'analysis' ? '6,4' : 'none'} />; })}
                {WORKFLOW_NODES.map(node => (<g key={node.id} onClick={() => setSelectedNode(node.id)} className="cursor-pointer"><rect x={node.x} y={node.y} width="120" height="50" rx="8" fill={selectedNode === node.id ? 'var(--primary-light)' : node.ready ? 'var(--success-light)' : 'var(--bg-subtle)'} stroke={selectedNode === node.id ? 'var(--primary)' : node.ready ? 'var(--success)' : 'var(--border)'} strokeWidth="2" /><text x={node.x + 60} y={node.y + 22} textAnchor="middle" fontSize="12" fill="var(--text-primary)">{node.label}</text><text x={node.x + 60} y={node.y + 38} textAnchor="middle" fontSize="9" fill="var(--text-tertiary)">{node.desc}</text></g>))}
              </svg>
            </div>
            {selectedNode && (<div className="mt-4 p-4 bg-[var(--primary-light)] border border-[var(--primary)]/20 rounded-lg"><h4 className="font-medium text-sm text-[var(--primary)]">{WORKFLOW_NODES.find(n => n.id === selectedNode)?.label} 详情</h4><p className="text-xs text-[var(--text-secondary)] mt-1">{WORKFLOW_NODES.find(n => n.id === selectedNode)?.desc}</p></div>)}
          </div>
        )}

        {/* Templates Tab */}
        {activeTab === 'templates' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {AGENT_TEMPLATES.map((tpl, i) => (
              <div key={i} className="bg-white border border-[var(--border)] rounded-xl p-5 shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-md)] transition-shadow">
                <div className="flex items-start justify-between">
                  <h4 className="font-semibold text-[var(--text-primary)]">{tpl.name}</h4>
                  <span className={`badge ${tpl.status === 'available' ? 'badge-success' : 'badge-warning'}`}>{tpl.status === 'available' ? '✅ 可用' : '🚧 开发中'}</span>
                </div>
                <p className="text-sm text-[var(--text-secondary)] mt-2">{tpl.desc}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {tpl.triggers.map((t, j) => (<span key={j} className="text-xs px-2 py-0.5 bg-[var(--primary-light)] text-[var(--primary)] rounded-full">⏰ {t}</span>))}
                  {tpl.platforms.map((p, j) => (<span key={j} className="text-xs px-2 py-0.5 bg-purple-50 text-purple-600 rounded-full">{p}</span>))}
                </div>
                <button disabled={tpl.status !== 'available'} onClick={() => enableTemplate(tpl)} className={`mt-4 w-full py-2 rounded-lg text-sm font-medium transition ${tpl.status === 'available' ? 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]' : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)] cursor-not-allowed'}`}>{tpl.status === 'available' ? '🚀 启用该 Agent' : '开发中'}</button>
              </div>
            ))}
          </div>
        )}

        {/* Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="bg-white border border-[var(--border)] rounded-xl shadow-[var(--shadow-xs)]">
            <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
              <h3 className="font-semibold text-sm text-[var(--text-primary)]">任务列表</h3>
              <button onClick={loadData} className="text-xs text-[var(--primary)] hover:underline">🔄 刷新</button>
            </div>
            {tasks.length === 0 ? (<div className="text-center py-12 text-[var(--text-tertiary)]"><p className="text-lg mb-2">📋 暂无任务</p><p className="text-sm">启用智能体模板后，任务会出现在这里</p></div>) : (
              <div className="divide-y divide-[var(--border)]">
                {tasks.map(task => (<div key={task.id} className="p-4 flex items-start justify-between hover:bg-[var(--bg-subtle)] transition"><div><div className="text-sm font-medium text-[var(--text-primary)]">任务 #{task.id}</div><div className="text-xs text-[var(--text-tertiary)] mt-0.5">触发类型: {task.triggerType} · {new Date(task.createdAt).toLocaleString('zh-CN')}</div></div><span className={statusColors[task.status] || 'badge badge-warning'}>{statusLabels[task.status] || task.status}</span></div>))}
              </div>
            )}
          </div>
        )}

        {/* Logs Tab */}
        {activeTab === 'logs' && (
          <div className="bg-white border border-[var(--border)] rounded-xl shadow-[var(--shadow-xs)]">
            <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
              <h3 className="font-semibold text-sm text-[var(--text-primary)]">审计日志</h3>
              <button onClick={loadData} className="text-xs text-[var(--primary)] hover:underline">🔄 刷新</button>
            </div>
            {auditLogs.length === 0 ? (<div className="text-center py-12 text-[var(--text-tertiary)]">暂无审计日志</div>) : (
              <div className="divide-y divide-[var(--border)]">
                {auditLogs.map((log, i) => (<div key={i} className="p-4 flex items-start gap-3 hover:bg-[var(--bg-subtle)] transition"><span className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${log.result === 'success' ? 'bg-[var(--success)]' : 'bg-[var(--error)]'}`} /><div className="flex-1 min-w-0"><div className="flex items-center gap-2"><span className="text-sm font-medium text-[var(--text-primary)]">{log.action}</span>{log.resource && (<span className="text-xs px-1.5 py-0.5 bg-[var(--bg-subtle)] text-[var(--text-tertiary)] rounded">{log.resource}</span>)}</div><p className="text-xs text-[var(--text-tertiary)] mt-0.5">{log.result === 'success' ? '✅ 成功' : '❌ 失败'} · {new Date(log.createdAt).toLocaleString('zh-CN')}</p></div></div>))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
