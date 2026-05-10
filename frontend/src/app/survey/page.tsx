'use client';

import { useState } from 'react';
import { createOrUpdateSurvey, createAnalysis } from '@/lib/api';

const STEPS = [
  { id: 1, title: '行业与产品', icon: '🏢' },
  { id: 2, title: '目标人群', icon: '👥' },
  { id: 3, title: '营销手段', icon: '📢' },
  { id: 4, title: '营销数据', icon: '📊' },
  { id: 5, title: '素材现状', icon: '📁' }
];

const INDUSTRIES = ['服装鞋帽', '3C 数码', '家居日用', '美妆个护', '食品保健', '运动户外', '母婴用品', '宠物用品', '汽摩配件', '本地服务', '二手交易', '其他'];
const PLATFORMS = [
  { value: 'instagram', label: 'Instagram' }, { value: 'tiktok', label: 'TikTok' }, { value: 'facebook', label: 'Facebook' },
  { value: 'pinterest', label: 'Pinterest' }, { value: 'xiaohongshu', label: '小红书' }, { value: 'douyin', label: '抖音' },
  { value: 'kuaishou', label: '快手' }, { value: 'zhihu', label: '知乎' }, { value: 'toutiao', label: '今日头条' },
  { value: 'weixin', label: '微信公众号' }, { value: 'ali', label: '阿里国际站' }, { value: 'amazon', label: 'Amazon' },
  { value: 'shopee', label: 'Shopee' }, { value: 'independent', label: '独立站' }, { value: 'google', label: '搜索引擎' },
  { value: 'email', label: '邮件营销' }, { value: 'kol', label: 'KOL/KOC' }, { value: 'paid_ads', label: '付费广告' }
];
const FREQUENCY_OPTIONS = ['每天', '每周 3-5 次', '每周 1-2 次', '每月几次', '不固定'];

export default function SurveyPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [surveyId, setSurveyId] = useState<number | null>(null);
  const [form, setForm] = useState({
    industry: '', industryOther: '', productName: '', productFeatures: '', priceRange: '', targetMarkets: [] as string[],
    ageGroups: [] as string[], gender: 'balanced', interests: [] as string[], decisionFactors: [] as string[],
    channels: [] as string[], budgetAllocation: {} as Record<string, number>, postingFrequency: {} as Record<string, string>,
    socialData: {} as Record<string, any>, conversionRate: '', cac: '', monthlyBudget: '',
    imageCount: 0, imageQuality: 3, videoCount: 0, videoQuality: 3, copyCount: 0, copyQuality: 3, hasBrandAssets: false, hasContentCalendar: false
  });

  const updateForm = (key: string, value: any) => setForm(prev => ({ ...prev, [key]: value }));
  const toggleArray = (key: string, value: string) => setForm(prev => { const arr = (prev as any)[key] || []; return { ...prev, [key]: arr.includes(value) ? arr.filter((v: string) => v !== value) : [...arr, value] }; });
  const canProceed = () => { switch (step) { case 1: return form.industry && form.productName; case 2: return form.ageGroups.length > 0; case 3: return form.channels.length > 0; default: return true; } };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const result = await createOrUpdateSurvey({
        userId: 1,
        industry: { category: form.industry === '其他' ? form.industryOther : form.industry, productName: form.productName, features: form.productFeatures, priceRange: form.priceRange, targetMarkets: form.targetMarkets },
        audience: { ageGroups: form.ageGroups, gender: form.gender, interests: form.interests, decisionFactors: form.decisionFactors },
        marketing: { channels: form.channels, budgetAllocation: form.budgetAllocation, postingFrequency: form.postingFrequency },
        data: { socialData: form.socialData, conversionRate: form.conversionRate, cac: form.cac, monthlyBudget: form.monthlyBudget },
        assets: { imageCount: form.imageCount, imageQuality: form.imageQuality, videoCount: form.videoCount, videoQuality: form.videoQuality, copyCount: form.copyCount, copyQuality: form.copyQuality, hasBrandAssets: form.hasBrandAssets, hasContentCalendar: form.hasContentCalendar },
        completedAt: new Date().toISOString()
      });
      if (result.success) { setSurveyId(result.data.id); setAnalyzing(true); const ar = await createAnalysis(result.data.id); setAnalyzing(false); if (ar.success) setAnalysisResult(ar.data); }
    } catch (error: any) { alert('提交失败：' + error.message); }
    finally { setLoading(false); }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">所属行业 *</label>
              <div className="grid grid-cols-3 gap-2">
                {INDUSTRIES.map(ind => (<button key={ind} onClick={() => updateForm('industry', ind)} className={`px-3 py-2 rounded-lg text-sm border transition ${form.industry === ind ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'bg-white text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--primary)]/50'}`}>{ind}</button>))}
              </div>
              {form.industry === '其他' && (<input type="text" className="input mt-2" placeholder="请输入行业名称" value={form.industryOther} onChange={e => updateForm('industryOther', e.target.value)} />)}
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">主营产品名称 *</label>
              <input type="text" className="input" placeholder="例如：男士速干跑步鞋" value={form.productName} onChange={e => updateForm('productName', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">产品核心卖点</label>
              <textarea className="textarea" rows={3} placeholder="例如：速干、透气、轻量、防滑" value={form.productFeatures} onChange={e => updateForm('productFeatures', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">产品价位带</label>
              <input className="input" placeholder="输入价格范围，如：¥50-200 / $1000-5000" value={form.priceRange} onChange={e => updateForm('priceRange', e.target.value)} />
              <p className="text-xs text-[var(--text-tertiary)] mt-1">自定义填写，适用于任何价位的产品</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">目标市场（可多选）</label>
              <div className="flex flex-wrap gap-2">
                {['北美', '欧洲', '东南亚', '南美', '中东', '日韩', '澳洲', '本地市场'].map(m => (<button key={m} onClick={() => toggleArray('targetMarkets', m)} className={`px-3 py-1.5 rounded-full text-sm border transition ${form.targetMarkets.includes(m) ? 'bg-[var(--success)] text-white border-[var(--success)]' : 'bg-white text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--success)]/50'}`}>{m}</button>))}
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">目标用户年龄段（可多选）*</label>
              <div className="flex flex-wrap gap-2">
                {['18-24', '25-34', '35-44', '45-54', '55+'].map(a => (<button key={a} onClick={() => toggleArray('ageGroups', a)} className={`px-4 py-2 rounded-lg text-sm border transition ${form.ageGroups.includes(a) ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'bg-white text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--primary)]/50'}`}>{a}</button>))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">目标用户性别</label>
              <div className="grid grid-cols-3 gap-2">
                {[{ value: 'male', label: '👨 男性为主' }, { value: 'female', label: '👩 女性为主' }, { value: 'balanced', label: '👫 男女均衡' }].map(g => (<button key={g.value} onClick={() => updateForm('gender', g.value)} className={`px-3 py-2 rounded-lg text-sm border transition ${form.gender === g.value ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'bg-white text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--primary)]/50'}`}>{g.label}</button>))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">用户兴趣标签（可多选）</label>
              <div className="flex flex-wrap gap-2">
                {['科技爱好者', '时尚达人', '健身达人', '家庭主妇', '学生党', '商务人士', '户外爱好者', '美食爱好者', '游戏玩家', '音乐爱好者'].map(t => (<button key={t} onClick={() => toggleArray('interests', t)} className={`px-3 py-1.5 rounded-full text-sm border transition ${form.interests.includes(t) ? 'bg-purple-500 text-white border-purple-500' : 'bg-white text-[var(--text-secondary)] border-[var(--border)] hover:border-purple-300'}`}>{t}</button>))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">购买决策因素（多选）</label>
              <div className="grid grid-cols-4 gap-2">
                {['价格', '品质', '品牌', '外观', '功能', '口碑', '物流', '售后'].map(f => (<button key={f} onClick={() => toggleArray('decisionFactors', f)} className={`px-3 py-2 rounded-lg text-sm border transition ${form.decisionFactors.includes(f) ? 'bg-[var(--accent)] text-white border-[var(--accent)]' : 'bg-white text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--accent)]/50'}`}>{f}</button>))}
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">当前使用的营销渠道（可多选）</label>
              <div className="grid grid-cols-3 gap-2">
                {PLATFORMS.map(p => (<button key={p.value} onClick={() => toggleArray('channels', p.value)} className={`px-3 py-2 rounded-lg text-sm border transition text-left ${form.channels.includes(p.value) ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'bg-white text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--primary)]/50'}`}>{p.label}</button>))}
              </div>
            </div>
            {form.channels.map(channel => {
              const platform = PLATFORMS.find(p => p.value === channel);
              return (
                <div key={channel} className="border border-[var(--border)] rounded-lg p-4 bg-[var(--bg-subtle)]">
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1">{platform?.label} - 发布频率</label>
                  <div className="flex gap-2">
                    {FREQUENCY_OPTIONS.map(f => (<button key={f} onClick={() => updateForm('postingFrequency', { ...form.postingFrequency, [channel]: f })} className={`px-2 py-1 rounded text-xs border transition ${form.postingFrequency[channel] === f ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'bg-white text-[var(--text-secondary)] border-[var(--border)]'}`}>{f}</button>))}
                  </div>
                </div>
              );
            })}
          </div>
        );
      case 4:
        return (
          <div className="space-y-5">
            <div className="bg-[var(--primary-light)] border border-[var(--primary)]/20 rounded-lg p-4">
              <p className="text-sm text-[var(--primary)]">💡 以下数据可选填，有助于 AI 更精准地分析你的营销能力缺口。</p>
            </div>
            {form.channels.map(channel => {
              const platform = PLATFORMS.find(p => p.value === channel);
              return (
                <div key={channel} className="border border-[var(--border)] rounded-lg p-4">
                  <h4 className="font-medium text-[var(--text-primary)] mb-3">{platform?.label} 数据</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">粉丝/关注者数</label>
                      <input type="number" className="input" placeholder="例如：5000" value={(form.socialData as any)[channel]?.followers || ''} onChange={e => { const data = { ...form.socialData }; data[channel] = { ...(data[channel] || {}), followers: parseInt(e.target.value) || 0 }; updateForm('socialData', data); }} />
                    </div>
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">近 30 天浏览量</label>
                      <input type="number" className="input" placeholder="例如：20000" value={(form.socialData as any)[channel]?.views || ''} onChange={e => { const data = { ...form.socialData }; data[channel] = { ...(data[channel] || {}), views: parseInt(e.target.value) || 0 }; updateForm('socialData', data); }} />
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1">转化率（%）</label>
                <input type="number" step="0.1" className="input" placeholder="例如：2.1" value={form.conversionRate} onChange={e => updateForm('conversionRate', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1">获客成本（元）</label>
                <input type="number" className="input" placeholder="例如：15.5" value={form.cac} onChange={e => updateForm('cac', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1">月营销预算（元）</label>
                <input type="number" className="input" placeholder="例如：3000" value={form.monthlyBudget} onChange={e => updateForm('monthlyBudget', e.target.value)} />
              </div>
            </div>
          </div>
        );
      case 5:
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              {[{ label: '产品图片', countKey: 'imageCount', qualityKey: 'imageQuality' }, { label: '产品视频', countKey: 'videoCount', qualityKey: 'videoQuality' }].map(item => (
                <div key={item.label} className="border border-[var(--border)] rounded-lg p-4">
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-3">{item.label}</label>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">数量</label>
                      <input type="number" className="input" value={(form as any)[item.countKey]} onChange={e => updateForm(item.countKey, parseInt(e.target.value) || 0)} />
                    </div>
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">质量评分（1-5 分）</label>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map(s => (<button key={s} onClick={() => updateForm(item.qualityKey, s)} className={`w-8 h-8 rounded-full text-sm font-medium transition ${(form as any)[item.qualityKey] >= s ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)]'}`}>{s}</button>))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="border border-[var(--border)] rounded-lg p-4">
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-3">产品文案</label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">数量</label>
                  <input type="number" className="input" value={form.copyCount} onChange={e => updateForm('copyCount', parseInt(e.target.value) || 0)} />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">质量评分（1-5 分）</label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(s => (<button key={s} onClick={() => updateForm('copyQuality', s)} className={`w-8 h-8 rounded-full text-sm font-medium transition ${form.copyQuality >= s ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)]'}`}>{s}</button>))}
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded" checked={form.hasBrandAssets} onChange={e => updateForm('hasBrandAssets', e.target.checked)} />
                <span className="text-sm text-[var(--text-primary)]">是否有品牌视觉资产（Logo / VI / 调色板）</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded" checked={form.hasContentCalendar} onChange={e => updateForm('hasContentCalendar', e.target.checked)} />
                <span className="text-sm text-[var(--text-primary)]">是否有内容日历 / 排期计划</span>
              </label>
            </div>
          </div>
        );
      default: return null;
    }
  };

  // Analysis result view
  if (analysisResult) {
    return (
      <div className="max-w-[1280px] mx-auto px-6 py-6">
        <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)] mb-5">
          <h2 className="text-xl font-bold text-[var(--text-primary)] mb-4">📊 营销能力分析报告</h2>
          <div className="flex items-center gap-4 mb-6 p-4 bg-[var(--primary-light)] rounded-lg">
            <div className="text-5xl font-bold text-[var(--primary)]">{analysisResult.overall_score || 0}</div>
            <div>
              <div className="text-lg font-medium text-[var(--text-primary)]">{analysisResult.overall_level || '待评估'}</div>
              <div className="text-sm text-[var(--text-secondary)]">总体评分</div>
            </div>
          </div>
          {analysisResult.dimensions?.map((dim: any, i: number) => (
            <div key={i} className="border-t border-[var(--border)] py-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-[var(--text-primary)]">{dim.name}</span>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-xs ${dim.score >= 70 ? 'bg-[var(--success-light)] text-[var(--success)]' : dim.score >= 50 ? 'bg-[var(--warning-light)] text-[var(--warning)]' : 'bg-[var(--error-light)] text-[var(--error)]'}`}>{dim.level}</span>
                  <span className="text-lg font-bold text-[var(--text-primary)]">{dim.score}分</span>
                </div>
              </div>
              {dim.gaps?.length > 0 && (<div className="text-sm text-[var(--error)] mb-1">差距：{dim.gaps.join('；')}</div>)}
              {dim.recommendations?.length > 0 && (<div className="text-sm text-[var(--success)]">建议：{dim.recommendations.join('；')}</div>)}
            </div>
          ))}
        </div>
        {analysisResult.top_3_actions?.length > 0 && (
          <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
            <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4">🎯 Top 3 行动清单</h3>
            {analysisResult.top_3_actions.map((action: any, i: number) => (
              <div key={i} className="flex items-start gap-3 py-3 border-t border-[var(--border)]">
                <span className="w-6 h-6 rounded-full bg-[var(--primary)] text-white flex items-center justify-center text-sm font-bold flex-shrink-0">{action.rank}</span>
                <div>
                  <div className="font-medium text-[var(--text-primary)]">{action.action}</div>
                  <span className={`text-xs px-2 py-0.5 rounded ${action.priority === '紧急' ? 'bg-[var(--error-light)] text-[var(--error)]' : action.priority === '高' ? 'bg-[var(--warning-light)] text-[var(--warning)]' : 'bg-[var(--primary-light)] text-[var(--primary)]'}`}>{action.priority}</span>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-5 text-center">
          <button onClick={() => { setAnalysisResult(null); setStep(1); }} className="btn-primary">返回修改</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">📋</span>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">用户营销能力调研表</h1>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 py-6">
        {/* Stepper */}
        <div className="flex items-center justify-between mb-6">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${s.id === step ? 'bg-[var(--primary)] text-white' : s.id < step ? 'bg-[var(--success)] text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)]'}`}>
                {s.id < step ? '✓' : s.icon}
              </div>
              <span className={`ml-2 text-sm hidden sm:inline ${s.id === step ? 'text-[var(--primary)] font-medium' : s.id < step ? 'text-[var(--success)]' : 'text-[var(--text-tertiary)]'}`}>{s.title}</span>
              {i < STEPS.length - 1 && (<div className={`w-8 sm:w-12 h-0.5 mx-2 ${s.id < step ? 'bg-[var(--success)]' : 'bg-[var(--border)]'}`} />)}
            </div>
          ))}
        </div>

        {/* Content */}
        <div className="max-w-3xl mx-auto">
          <div className="bg-white border border-[var(--border)] rounded-xl p-6 shadow-[var(--shadow-xs)]">
            <h2 className="text-lg font-bold text-[var(--text-primary)] mb-5">{STEPS[step - 1].icon} {STEPS[step - 1].title}</h2>
            {renderStep()}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-5">
            <button onClick={() => setStep(step - 1)} disabled={step === 1} className={`btn-secondary ${step === 1 ? 'opacity-50 cursor-not-allowed' : ''}`}>上一步</button>
            {step < 5 ? (
              <button onClick={() => setStep(step + 1)} disabled={!canProceed()} className={`btn-primary ${!canProceed() ? 'opacity-50 cursor-not-allowed bg-[var(--bg-subtle)] text-[var(--text-tertiary)]' : ''}`}>下一步</button>
            ) : (
              <button onClick={handleSubmit} disabled={loading} className={`btn-accent ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}>{loading ? '提交中...' : analyzing ? 'AI 分析中...' : '提交调研并生成报告'}</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
