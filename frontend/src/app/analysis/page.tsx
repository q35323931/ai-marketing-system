'use client';

import { useEffect, useState } from 'react';
import { getSurveys, createAnalysis, getAnalysis } from '@/lib/api';

interface Dimension { name: string; score: number; level: string; gaps?: string[]; recommendations?: string[]; }
interface ActionItem { action: string; priority: string; rank: number; impact?: string; }

function RadarChart({ dimensions }: { dimensions: Dimension[] }) {
  const size = 280; const center = size / 2; const radius = 110; const n = dimensions.length;
  if (n === 0) return null;
  const angleStep = (2 * Math.PI) / n; const startAngle = -Math.PI / 2;
  function getPoint(index: number, value: number) { const angle = startAngle + index * angleStep; const r = (value / 100) * radius; return { x: center + r * Math.cos(angle), y: center + r * Math.sin(angle) }; }
  const gridLevels = [20, 40, 60, 80, 100];
  const dataPoints = dimensions.map((d, i) => getPoint(i, d.score));
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {gridLevels.map(level => { const pts = Array.from({ length: n }, (_, i) => getPoint(i, level)); return <polygon key={level} points={pts.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="var(--border)" strokeWidth="1" />; })}
      {dimensions.map((_, i) => { const end = getPoint(i, 100); return <line key={i} x1={center} y1={center} x2={end.x} y2={end.y} stroke="var(--border)" strokeWidth="1" />; })}
      <path d={dataPath} fill="rgba(37, 99, 235, 0.12)" stroke="var(--primary)" strokeWidth="2" />
      {dataPoints.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="4" fill="var(--primary)" />)}
      {dimensions.map((d, i) => { const labelPt = getPoint(i, 125); return <text key={i} x={labelPt.x} y={labelPt.y} textAnchor="middle" dominantBaseline="middle" fill="var(--text-secondary)" fontSize="11">{d.name.length > 4 ? d.name.slice(0, 4) : d.name}</text>; })}
    </svg>
  );
}

export default function AnalysisPage() {
  const [surveys, setSurveys] = useState<any[]>([]);
  const [selectedSurvey, setSelectedSurvey] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'gaps' | 'actions'>('overview');

  useEffect(() => { loadSurveys(); }, []);

  async function loadSurveys() { try { const res = await getSurveys(1); if (res.success) setSurveys(res.data); } catch { /* ignore */ } }

  async function handleSelectSurvey(surveyId: number) {
    setSelectedSurvey(surveyId); setLoading(true); setAnalysis(null);
    try { const existing = await getAnalysis(surveyId); if (existing.success && existing.data) { setAnalysis(existing.data); } else { setAnalyzing(true); const result = await createAnalysis(surveyId); if (result.success) setAnalysis(result.data); } }
    catch { try { const existing = await getAnalysis(surveyId); if (existing.success) setAnalysis(existing.data); } catch { /* ignore */ } }
    finally { setLoading(false); setAnalyzing(false); }
  }

  const dimensions: Dimension[] = analysis?.dimensions || [];
  const overallScore = analysis?.overall_score || analysis?.overallScore || 0;
  const overallLevel = analysis?.overall_level || '待评估';
  const actions: ActionItem[] = analysis?.top_3_actions || analysis?.actions || [];
  const allGaps = analysis?.gaps || [];

  function getScoreColor(score: number) {
    if (score >= 70) return { bg: 'var(--success)', text: 'var(--success)', light: 'bg-[var(--success-light)] text-[var(--success)]' };
    if (score >= 50) return { bg: 'var(--warning)', text: 'var(--warning)', light: 'bg-[var(--warning-light)] text-[var(--warning)]' };
    return { bg: 'var(--error)', text: 'var(--error)', light: 'bg-[var(--error-light)] text-[var(--error)]' };
  }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">📊</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">差距分析看板</h1>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Survey Selection */}
        <div className="bg-white border border-[var(--border)] rounded-xl p-4 mb-5 shadow-[var(--shadow-xs)]">
          <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-3">选择调研记录</h3>
          {surveys.length === 0 ? (
            <div className="text-center py-8 text-[var(--text-tertiary)]">
              <p className="text-lg mb-2">📋 暂无调研记录</p>
              <p className="text-sm">完成调研表单后，AI 会自动生成分析报告</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {surveys.map(s => { const industry = JSON.parse(s.industry || '{}'); return (
                <button key={s.id} onClick={() => handleSelectSurvey(s.id)} className={`text-left p-4 rounded-xl border-2 transition ${selectedSurvey === s.id ? 'border-[var(--primary)] bg-[var(--primary-light)]' : 'border-[var(--border)] hover:border-[var(--primary)]/50'}`}>
                  <div className="font-medium text-sm text-[var(--text-primary)]">{industry.productName || '未命名产品'}</div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">{industry.category || '未选择行业'}</div>
                  <div className="text-[10px] text-[var(--text-tertiary)] mt-1">{new Date(s.createdAt).toLocaleDateString('zh-CN')}</div>
                </button>
              ); })}
            </div>
          )}
        </div>

        {(loading || analyzing) && (
          <div className="bg-white border border-[var(--border)] rounded-xl p-16 text-center">
            <div className="text-5xl mb-4 animate-pulse">🤖</div>
            <p className="text-lg font-medium text-[var(--text-primary)]">{analyzing ? 'AI 正在分析你的营销能力...' : '加载分析报告中...'}</p>
            <p className="text-sm text-[var(--text-secondary)] mt-2">这可能需要 10-30 秒</p>
          </div>
        )}

        {analysis && !loading && (
          <div className="space-y-5">
            {/* Score + Radar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
                <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-4">总体评分</h3>
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border)" strokeWidth="8" />
                      <circle cx="50" cy="50" r="40" fill="none" stroke={getScoreColor(overallScore).bg} strokeWidth="8" strokeDasharray={`${overallScore * 2.51} 251`} strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-bold text-[var(--text-primary)]">{overallScore}</span>
                      <span className="text-xs text-[var(--text-tertiary)]">/100</span>
                    </div>
                  </div>
                  <div>
                    <div className={`text-lg font-bold`} style={{ color: getScoreColor(overallScore).text }}>{overallLevel}</div>
                    <div className="text-xs text-[var(--text-secondary)] mt-1">营销能力评级</div>
                    <div className="mt-3 space-y-1">
                      <div className="text-xs text-[var(--text-tertiary)]">维度数: {dimensions.length}</div>
                      <div className="text-xs text-[var(--text-tertiary)]">差距数: {allGaps.length}</div>
                      <div className="text-xs text-[var(--text-tertiary)]">建议数: {actions.length}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-2 bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
                <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-4">能力雷达图</h3>
                <div className="flex justify-center"><RadarChart dimensions={dimensions} /></div>
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white border border-[var(--border)] rounded-xl shadow-[var(--shadow-xs)]">
              <div className="flex border-b border-[var(--border)]">
                {[{ key: 'overview' as const, label: '📐 维度评分' }, { key: 'gaps' as const, label: '🔍 差距清单' }, { key: 'actions' as const, label: '🎯 行动建议' }].map(tab => (
                  <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`flex-1 py-3 text-sm font-medium transition border-b-2 ${activeTab === tab.key ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>{tab.label}</button>
                ))}
              </div>

              <div className="p-6">
                {activeTab === 'overview' && (
                  <div className="space-y-5">
                    {dimensions.map((dim, i) => { const colors = getScoreColor(dim.score); return (
                      <div key={i} className="border-b border-[var(--border)] pb-5 last:border-0 last:pb-0">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-[var(--text-primary)]">{dim.name}</span>
                          <div className="flex items-center gap-3">
                            <span className={`text-xs px-2.5 py-1 rounded-full ${colors.light}`}>{dim.level}</span>
                            <span className="text-2xl font-bold" style={{ color: colors.text }}>{dim.score}</span>
                          </div>
                        </div>
                        <div className="w-full bg-[var(--bg-subtle)] rounded-full h-3">
                          <div className="h-3 rounded-full transition-all duration-500" style={{ width: `${dim.score}%`, backgroundColor: colors.bg }} />
                        </div>
                        {dim.gaps && dim.gaps.length > 0 && (<div className="mt-2 text-sm"><span className="text-[var(--error)]">差距：</span><span className="text-[var(--text-secondary)]">{dim.gaps.join('；')}</span></div>)}
                        {dim.recommendations && dim.recommendations.length > 0 && (<div className="mt-1 text-sm"><span className="text-[var(--success)]">建议：</span><span className="text-[var(--text-secondary)]">{dim.recommendations.join('；')}</span></div>)}
                      </div>
                    ); })}
                  </div>
                )}

                {activeTab === 'gaps' && (
                  <div className="space-y-3">
                    {allGaps.length === 0 ? (<div className="text-center py-8 text-[var(--text-tertiary)]">暂无差距数据</div>) : allGaps.map((gap: any, i: number) => (
                      <div key={i} className="flex items-start gap-3 p-3 bg-[var(--error-light)] rounded-lg border border-[var(--error)]/20">
                        <span className="text-[var(--error)] mt-0.5">⚠️</span>
                        <div className="flex-1">
                          <p className="text-sm text-[var(--text-primary)]">{gap.description || gap}</p>
                          {gap.impact && (<p className="text-xs text-[var(--error)] mt-1">影响：{gap.impact}</p>)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'actions' && (
                  <div className="space-y-3">
                    {actions.length === 0 ? (<div className="text-center py-8 text-[var(--text-tertiary)]">暂无行动建议</div>) : actions.map((action, i) => {
                      const priorityColors: Record<string, string> = { '紧急': 'bg-[var(--error)]', '高': 'bg-[var(--warning)]', '中': 'bg-[var(--primary)]', '低': 'bg-[var(--text-tertiary)]' };
                      return (
                        <div key={i} className="flex items-start gap-4 p-4 bg-[var(--bg-subtle)] rounded-lg border border-[var(--border)]">
                          <span className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 ${priorityColors[action.priority] || 'bg-[var(--text-tertiary)]'}`}>{action.rank || i + 1}</span>
                          <div className="flex-1">
                            <p className="font-medium text-sm text-[var(--text-primary)]">{action.action}</p>
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className={`text-xs px-2 py-0.5 rounded ${action.priority === '紧急' ? 'bg-[var(--error-light)] text-[var(--error)]' : action.priority === '高' ? 'bg-[var(--warning-light)] text-[var(--warning)]' : 'bg-[var(--primary-light)] text-[var(--primary)]'}`}>{action.priority}</span>
                              {action.impact && (<span className="text-xs text-[var(--text-tertiary)]">预期影响：{action.impact}</span>)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
