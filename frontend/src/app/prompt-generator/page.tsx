'use client';

import { useState } from 'react';
import Link from 'next/link';

// ============ Types ============

interface Template {
  id: string;
  name: string;
  mode: 't2v' | 'i2v' | 'r2v' | 'v2v';
  category: string;
  description: string;
  fields: TemplateField[];
  generate: (values: Record<string, string>) => string;
}

interface TemplateField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  placeholder?: string;
  options?: { value: string; label: string }[];
  required?: boolean;
}

// ============ Templates ============

const TEMPLATES: Template[] = [
  // --- T2V ---
  {
    id: 't2v-fpv',
    name: 'FPV 一镜到底',
    mode: 't2v',
    category: '文生视频',
    description: 'FPV 视角一镜到底镜头，适合城市景观、自然风光、产品环绕',
    fields: [
      { key: 'scene', label: '场景名称', type: 'text', placeholder: '如：纽约城市、巴黎街道', required: true },
      { key: 'style', label: '视觉风格', type: 'text', placeholder: '如：超现实主义、写实、电影感' },
      { key: 'startPos', label: '起始位置', type: 'text', placeholder: '如：紧贴地面的极低角度' },
      { key: 'motion', label: '运动轨迹', type: 'textarea', placeholder: '描述镜头运动路径、速度、高度变化' },
      { key: 'environment', label: '环境描述', type: 'textarea', placeholder: '两侧建筑、街道、光影等细节' },
      { key: 'ending', label: '收尾方式', type: 'text', placeholder: '如：淡出至纯白、定格在主体' },
    ],
    generate: (v) => {
      return `${v.scene || '场景'}·${v.style || '电影感'}FPV一镜到底镜头脚本

一镜到底，FPV 视角，${v.style || '电影感'}。镜头从${v.startPos || '极低角度'}猛然弹射而出，沿${v.scene || '场景'}${v.motion || '疾速飞行'}。
两侧${v.environment || '建筑和街道'}化作流动色块。摄像机保持低空飞行，轻微横向摇摆模拟手持呼吸感。
接近目标时，镜头减速滑行、缓缓抬升。推进至主体深处，运动转为慢动作凝滞。
瞬间，镜头急转，急速后拉并向下俯冲。
${v.ending || '最终平稳推进，缓缓淡出。'}`;
    }
  },
  {
    id: 't2v-dialogue',
    name: '对话场景',
    mode: 't2v',
    category: '文生视频',
    description: '角色对话+动作表演，适合剧情短片、广告对白',
    fields: [
      { key: 'scene', label: '场景环境', type: 'textarea', placeholder: '如：冷白灯光打下的审讯室，金属桌面反光' },
      { key: 'charA', label: '角色A描述', type: 'text', placeholder: '如：老刑警，西装褶皱，眼袋深重' },
      { key: 'charB', label: '角色B描述', type: 'text', placeholder: '如：嫌疑人，双臂交叉，眼神游移' },
      { key: 'action', label: '动作描述', type: 'textarea', placeholder: '如：老刑警将照片缓缓推过桌面' },
      { key: 'camera', label: '镜头运动', type: 'text', placeholder: '如：低角度平推，捕捉手部与表情对峙' },
      { key: 'lineA', label: '角色A台词', type: 'textarea', placeholder: '如：你知道我做这行多少年了吗' },
      { key: 'toneA', label: '角色A语气', type: 'text', placeholder: '如：语速极慢，每个字像钉子' },
      { key: 'lineB', label: '角色B台词', type: 'textarea', placeholder: '如：跟我有关系吗' },
      { key: 'toneB', label: '角色B语气', type: 'text', placeholder: '如：轻飘飘，刻意漫不经心' },
    ],
    generate: (v) => {
      return `【场景】${v.scene || '环境描述'}
【主体】左侧[${v.charA || '角色A'}]；右侧[${v.charB || '角色B'}]
【运动】${v.action || '动作描述'}，镜头${v.camera || '平推'}，捕捉细节
【音频】[${v.charA || '角色A'}，${v.toneA || '语气'}]："${v.lineA || '台词'}"
[短暂沉默/环境声]
[${v.charB || '角色B'}，${v.toneB || '语气'}]："${v.lineB || '台词'}"`;
    }
  },
  {
    id: 't2v-ecommerce',
    name: '电商口播',
    mode: 't2v',
    category: '文生视频',
    description: '电商直播带货口播视频，数字人主播推荐产品',
    fields: [
      { key: 'host', label: '主播形象', type: 'text', placeholder: '如：年轻气质女性主播，妆容干净自然' },
      { key: 'outfit', label: '穿搭描述', type: 'text', placeholder: '如：简约网红穿搭' },
      { key: 'scene', label: '直播场景', type: 'textarea', placeholder: '如：轻奢直播台前，背景简约ins风货架' },
      { key: 'lighting', label: '灯光描述', type: 'text', placeholder: '如：柔光补光灯、环形灯打光' },
      { key: 'product', label: '产品名称', type: 'text', placeholder: '如：男士运动T恤' },
    ],
    generate: (v) => {
      return `高清电商直播间，${v.host || '年轻气质女性主播'}，${v.outfit || '简约穿搭'}，坐在${v.scene || '直播台前'}。
背景${v.lighting || '柔光补光灯'}，画面明亮通透。
主播面带微笑，手势自然讲解${v.product || '产品'}、展示细节、手拿商品对着镜头推荐，
口播带货动作流畅，近距离上半身镜头，轻微缓慢运镜，画面流畅丝滑，
写实真人质感，4K超清，高饱和度，抖音快手短视频风格，沉浸式带货氛围。`;
    }
  },
  {
    id: 't2v-interview',
    name: '产品展示/采访',
    mode: 't2v',
    category: '文生视频',
    description: '人物采访、口播讲解，适合品牌故事、产品介绍',
    fields: [
      { key: 'person', label: '人物描述', type: 'text', placeholder: '如：年轻漂亮的女企业家' },
      { key: 'background', label: '背景环境', type: 'text', placeholder: '如：虚化的办公环境、书架、绿植' },
      { key: 'script', label: '口播内容', type: 'textarea', placeholder: '主播要说的内容' },
    ],
    generate: (v) => {
      return `一个${v.person || '年轻的漂亮女企业家'}优雅的坐在椅子上接受采访。
采访场景辅助背景，虚化的${v.background || '办公环境'}，轻微景深变化营造空间感，
光线柔和均匀不抢主体，镜头几乎静止仅有微呼吸感，专业访谈节目质感。
生成口播视频，主播说：${v.script || '口播内容'}`;
    }
  },
  {
    id: 't2v-animal',
    name: '动物拟人对话',
    mode: 't2v',
    category: '文生视频',
    description: '动物拟人化搞笑对话，适合社媒创意短视频',
    fields: [
      { key: 'animalA', label: '动物A', type: 'text', placeholder: '如：银色猫' },
      { key: 'lineA1', label: '动物A第一句台词', type: 'textarea', placeholder: '他说他要当网红' },
      { key: 'lineB1', label: '动物B第一句台词', type: 'textarea', placeholder: '靠什么火？' },
      { key: 'lineA2', label: '动物A第二句台词', type: 'textarea', placeholder: '拍我们' },
      { key: 'lineB2', label: '动物B第二句台词', type: 'textarea', placeholder: '那火的是我们，关他什么事' },
      { key: 'ending', label: '结尾动作', type: 'text', placeholder: '如：2只猫一起哈哈哈哈哈大笑' },
    ],
    generate: (v) => {
      return `直播间里，两只猫咪以拟人化形象做搞笑对话，要求写实。
${v.animalA || '银色猫'}先说话：台词"${v.lineA1 || '...'}"。【1-5秒】画面：${v.animalA || '银色猫'}扭头面向金色猫，身子站立，伸着一只前爪，尾巴摇动，动作自然。
金色猫说话：台词"${v.lineB1 || '...'}"。【5-10秒】画面：金色猫扭头看向${v.animalA || '银色猫'}后身子站立，伸着一只爪子，满脸不屑的表情，动作自然。
${v.animalA || '银色猫'}说话：台词"${v.lineA2 || '...'}"
金色猫说话：台词"${v.lineB2 || '...'}"
要求语速适中，不要抢话，最后${v.ending || '2只猫一起哈哈哈哈哈大笑'}。`;
    }
  },
  {
    id: 't2v-humor',
    name: '武侠/冷幽默',
    mode: 't2v',
    category: '文生视频',
    description: '严肃氛围+反差角色冷幽默，适合创意短剧',
    fields: [
      { key: 'style', label: '整体风格', type: 'text', placeholder: '如：严肃的中国古代武侠大片氛围' },
      { key: 'charA', label: '角色A', type: 'text', placeholder: '如：水獭皇帝' },
      { key: 'lineA', label: '角色A台词', type: 'textarea', placeholder: 'is this your handbag' },
      { key: 'charB', label: '角色B', type: 'text', placeholder: '如：橘猫' },
      { key: 'lineB1', label: '角色B第一句', type: 'textarea', placeholder: 'pardon' },
      { key: 'lineB2', label: '角色B第二句', type: 'textarea', placeholder: 'yes it is thank you very much' },
    ],
    generate: (v) => {
      return `这是一场具有电影级质感的AI生成视频，采用4K超高清画质。
画面呈现出一种${v.style || '严肃的中国古代武侠大片'}氛围，却通过角色形象与道具的极度反差营造出强烈的冷幽默感。

开场：中景镜头，${v.charA || '角色A'}威严地询问："${v.lineA || '...'}"，随后镜头快速切换到${v.charB || '角色B'}。

互动：采用经典的对白切镜。特写镜头捕捉${v.charB || '角色B'}惊愕、瞪圆双眼的丰富表情。${v.charB || '角色B'}先是充满疑惑地低声说："${v.lineB1 || '...'}"。

结尾：${v.charB || '角色B'}在确认后，表情瞬间转为惊喜和乖巧，微笑着点头回应："${v.lineB2 || '...'}"，并伸手准备接包。`;
    }
  },

  // --- I2V ---
  {
    id: 'i2v-simple',
    name: '简单动态',
    mode: 'i2v',
    category: '首帧图生视频',
    description: '让静态图片动起来，适合风景、人物微表情、产品展示',
    fields: [
      { key: 'subject', label: '主体', type: 'text', placeholder: '如：画面中的女孩' },
      { key: 'motion', label: '运动描述', type: 'textarea', placeholder: '如：缓缓转头微笑，微风吹动发丝' },
      { key: 'camera', label: '镜头运动', type: 'text', placeholder: '如：镜头保持不动 / 从俯拍缓慢拉远' },
      { key: 'style', label: '风格/光线', type: 'text', placeholder: '如：电影质感，自然光' },
    ],
    generate: (v) => {
      return `${v.subject || '画面中的主体'}${v.motion || '缓缓运动'}，镜头${v.camera || '保持不动'}，${v.style || '电影质感'}`;
    }
  },
  {
    id: 'i2v-dialogue',
    name: '对话+动作（图生视频）',
    mode: 'i2v',
    category: '首帧图生视频',
    description: '首帧图基础上加入对话和连续动作',
    fields: [
      { key: 'initialAction', label: '初始动作', type: 'textarea', placeholder: '如：穿着背心的猴子疯狂地敲击键盘' },
      { key: 'reaction', label: '反应动作', type: 'textarea', placeholder: '如：突然停下，露出无奈的神情，用爪子挠头' },
      { key: 'line1', label: '第一句台词', type: 'textarea', placeholder: '这年头，别说天王老子，就算是猴子来了都得工作！' },
      { key: 'closeup', label: '特写描述', type: 'textarea', placeholder: '如：猴子单手托腮陷入沉思，流露出悔恨的表情' },
      { key: 'line2', label: '第二句台词', type: 'textarea', placeholder: '早知道这边待遇这么差，之前就不从天庭辞职了' },
      { key: 'ending', label: '结尾动作', type: 'text', placeholder: '如：继续敲击键盘，镜头拉远' },
    ],
    generate: (v) => {
      return `${v.initialAction || '主体动作'}，随后${v.reaction || '反应动作'}，叹气说道："${v.line1 || '...'}"；
紧接着，镜头切近为面部特写，${v.closeup || '特写描述'}，说道："${v.line2 || '...'}"；
说完${v.ending || '继续动作，镜头拉远'}。`;
    }
  },
  {
    id: 'i2v-style-change',
    name: '风格转换',
    mode: 'i2v',
    category: '首帧图生视频',
    description: '在运动过程中发生风格转换（卡通→现实等）',
    fields: [
      { key: 'action', label: '运动/动作', type: 'text', placeholder: '如：跳舞，转了一圈' },
      { key: 'from', label: '起始风格', type: 'text', placeholder: '如：卡通' },
      { key: 'to', label: '目标风格', type: 'text', placeholder: '如：现实场景' },
    ],
    generate: (v) => {
      return `${v.action || '运动'}，${v.from || '卡通'}变成${v.to || '现实'}`;
    }
  },

  // --- R2V ---
  {
    id: 'r2v-character-scene',
    name: '角色+场景',
    mode: 'r2v',
    category: '参考图生视频',
    description: '将角色放入场景，适合角色动画、故事短片',
    fields: [
      { key: 'refChar', label: '角色参考图编号', type: 'select', options: [
        { value: '图片1', label: '图片1' }, { value: '图片2', label: '图片2' },
        { value: '图片3', label: '图片3' }, { value: '图片4', label: '图片4' },
        { value: '图片5', label: '图片5' }, { value: '图片6', label: '图片6' },
      ]},
      { key: 'refScene', label: '场景参考图编号', type: 'select', options: [
        { value: '图片1', label: '图片1' }, { value: '图片2', label: '图片2' },
        { value: '图片3', label: '图片3' }, { value: '图片4', label: '图片4' },
        { value: '图片5', label: '图片5' }, { value: '图片6', label: '图片6' },
      ]},
      { key: 'action', label: '动作描述', type: 'textarea', placeholder: '如：她走进场景，推开门后回头微笑' },
      { key: 'style', label: '风格', type: 'text', placeholder: '如：电影质感' },
    ],
    generate: (v) => {
      return `参考「${v.refChar || '图片1'}」中的角色形象，她走进「${v.refScene || '图片2'}」中的场景，${v.action || '推开门后回头微笑'}，镜头跟随，${v.style || '电影质感'}`;
    }
  },
  {
    id: 'r2v-multi-subject',
    name: '多主体交互',
    mode: 'r2v',
    category: '参考图生视频',
    description: '多张图片中的主体组合在一起互动',
    fields: [
      { key: 'ref1', label: '主体1参考图', type: 'select', options: [
        { value: '图1', label: '图1' }, { value: '图2', label: '图2' }, { value: '图3', label: '图3' },
        { value: '图4', label: '图4' }, { value: '图5', label: '图5' },
      ]},
      { key: 'ref2', label: '主体2参考图', type: 'select', options: [
        { value: '图1', label: '图1' }, { value: '图2', label: '图2' }, { value: '图3', label: '图3' },
        { value: '图4', label: '图4' }, { value: '图5', label: '图5' },
      ]},
      { key: 'ref3', label: '背景参考图（可选）', type: 'select', options: [
        { value: '', label: '无' }, { value: '图1', label: '图1' }, { value: '图2', label: '图2' },
        { value: '图3', label: '图3' }, { value: '图4', label: '图4' }, { value: '图5', label: '图5' },
      ]},
      { key: 'interaction', label: '交互描述', type: 'textarea', placeholder: '如：人骑着马奔驰' },
    ],
    generate: (v) => {
      let prompt = `让@${v.ref1}中的人${v.interaction || '互动'}`;
      if (v.ref3) prompt = `让@${v.ref1}中的人骑着@${v.ref2}中的马，在@${v.ref3}的背景下奔驰`;
      return prompt;
    }
  },
  {
    id: 'r2v-multi-angle',
    name: '角色多角度分镜',
    mode: 'r2v',
    category: '参考图生视频',
    description: '同一角色多角度图片生成连贯叙事视频',
    fields: [
      { key: 'ref1', label: '图1描述', type: 'textarea', placeholder: '如：女孩坐在电脑前若有所思' },
      { key: 'ref2', label: '图2描述', type: 'textarea', placeholder: '如：女孩脸部特写，百思不得其解' },
      { key: 'ref3', label: '图3描述', type: 'textarea', placeholder: '如：女孩眼前一亮，浮现惊喜笑意' },
      { key: 'ref4', label: '图4描述', type: 'textarea', placeholder: '如：女孩开心把脚翘到桌上' },
      { key: 'camera', label: '运镜方式', type: 'text', placeholder: '如：环绕运镜' },
    ],
    generate: (v) => {
      return `镜头围绕办公桌前的女孩${v.camera || '环绕运镜'}，女孩${v.ref1 || '坐在电脑前若有所思'}【图1】，
过程中切镜，特写${v.ref2 || '女孩的脸部特写'}【图2】，
女孩的表情体现出百思不得其解，
而突然${v.ref3 || '女孩眼前一亮，浮现惊喜的笑意'}【图3】，
体现出女孩想到了一个好主意，
而此时镜头继续${v.camera || '环绕运镜'}，${v.ref4 || '女孩开心的把脚翘到办公桌上'}【图4】，
体现出她非常愉悦放松的状态和心情。`;
    }
  },

  // --- V2V ---
  {
    id: 'v2v-style',
    name: '风格化改写',
    mode: 'v2v',
    category: '视频编辑',
    description: '将视频整体风格转换为目标风格，保持人物动作和镜头不变',
    fields: [
      { key: 'targetStyle', label: '目标风格', type: 'text', placeholder: '如：吉卜力动画风格、赛博朋克风格' },
      { key: 'styleDetail', label: '风格特征', type: 'textarea', placeholder: '如：手绘质感，饱和度提高，天空更蓝' },
    ],
    generate: (v) => {
      return `将视频整体风格转为${v.targetStyle || '目标风格'}，${v.styleDetail || '风格特征描述'}，保持人物动作和镜头不变。`;
    }
  },
  {
    id: 'v2v-replace',
    name: '主体替换',
    mode: 'v2v',
    category: '视频编辑',
    description: '用参考图替换视频中的主体（衣服、物品等）',
    fields: [
      { key: 'ref1', label: '替换物品参考图', type: 'select', options: [
        { value: '图1', label: '图1' }, { value: '图2', label: '图2' }, { value: '图3', label: '图3' },
      ]},
      { key: 'replace', label: '替换描述', type: 'textarea', placeholder: '如：把女孩的红色T恤换成白色亚麻衬衫' },
      { key: 'keep', label: '保留内容', type: 'textarea', placeholder: '如：场景、动作、光线、镜头都保持不变' },
    ],
    generate: (v) => {
      return `${v.replace || '替换描述'}，${v.keep || '其他所有元素保持不变'}`;
    }
  },
  {
    id: 'v2v-scene',
    name: '场景迁移',
    mode: 'v2v',
    category: '视频编辑',
    description: '将背景/场景替换为新场景，保持主体不变',
    fields: [
      { key: 'newScene', label: '新场景', type: 'textarea', placeholder: '如：海边黄昏，金色夕阳光' },
      { key: 'keep', label: '保留的主体', type: 'text', placeholder: '如：人物和桌上的咖啡杯' },
      { key: 'lighting', label: '光线调整', type: 'text', placeholder: '如：调整人物身上的光线匹配新场景' },
    ],
    generate: (v) => {
      return `将背景换成${v.newScene || '新场景'}，保留${v.keep || '人物'}，${v.lighting || '调整光线匹配新场景'}，人物动作和姿态保持不变。`;
    }
  },
  {
    id: 'v2v-multi',
    name: '多元素组合改写',
    mode: 'v2v',
    category: '视频编辑',
    description: '同时替换多个元素（最多3个，超过建议分两次）',
    fields: [
      { key: 'change1', label: '改动1', type: 'textarea', placeholder: '如：把女孩的衣服换成图1的白裙' },
      { key: 'change2', label: '改动2', type: 'textarea', placeholder: '如：场景换到图2的樱花林' },
      { key: 'change3', label: '改动3（可选）', type: 'textarea', placeholder: '如：光线换成图3这种柔和的午后逆光' },
      { key: 'keep', label: '保留内容', type: 'text', placeholder: '如：动作、镜头、表情保持不变' },
    ],
    generate: (v) => {
      let parts = [v.change1, v.change2];
      if (v.change3) parts.push(v.change3);
      return `${parts.filter(Boolean).join('，')}，${v.keep || '保持不变'}`;
    }
  },
];

// ============ Mode Config ============

const MODES = [
  { value: 't2v' as const, label: '文生视频', emoji: '📝', desc: '无需图片，纯文本生成', color: 'blue' },
  { value: 'i2v' as const, label: '首帧图生视频', emoji: '🖼️', desc: '一张图片 + 运动描述', color: 'purple' },
  { value: 'r2v' as const, label: '参考图生视频', emoji: '🎭', desc: '1-9张参考图组合', color: 'green' },
  { value: 'v2v' as const, label: '视频编辑', emoji: '✂️', desc: '编辑已有视频', color: 'orange' },
];

// ============ Page ============

export default function PromptGeneratorPage() {
  const [selectedMode, setSelectedMode] = useState<'t2v' | 'i2v' | 'r2v' | 'v2v' | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredTemplates = selectedMode
    ? TEMPLATES.filter(t => t.mode === selectedMode)
    : [];

  function handleSelectTemplate(template: Template) {
    setSelectedTemplate(template);
    setFormValues({});
    setGeneratedPrompt('');
  }

  function handleFieldChange(key: string, value: string) {
    setFormValues(prev => ({ ...prev, [key]: value }));
  }

  function handleGenerate() {
    if (!selectedTemplate) return;
    const prompt = selectedTemplate.generate(formValues);
    setGeneratedPrompt(prompt);
  }

  function handleCopy() {
    navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // ============ Mode Selection ============
  if (!selectedMode) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)]">
        <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🎬</span>
              <div>
                <h1 className="text-lg font-bold">视频提示词生产工具</h1>
                <p className="text-xs text-[var(--text-secondary)]">选择生成模式，快速创建高质量视频提示词</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/generate" className="text-sm text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]">内容工坊</Link>
              <span className="text-gray-300">|</span>
              <Link href="/" className="text-sm text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]">首页</Link>
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-6 py-12">
          <h2 className="text-xl font-bold mb-2">选择生成模式</h2>
          <p className="text-sm text-[var(--text-secondary)] mb-8">根据你的素材情况选择最合适的模式</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MODES.map(mode => {
              const count = TEMPLATES.filter(t => t.mode === mode.value).length;
              return (
                <button
                  key={mode.value}
                  onClick={() => setSelectedMode(mode.value)}
                  className={`p-6 rounded-xl border border-[var(--border)]-2 text-left transition hover:shadow-md ${
                    mode.color === 'blue' ? 'border-[var(--primary)]/20 hover:border-[var(--primary)] bg-[var(--primary-lighter)]' :
                    mode.color === 'purple' ? 'border-purple-200 hover:border-purple-400 bg-purple-50' :
                    mode.color === 'green' ? 'border-green-200 hover:border-green-400 bg-green-50' :
                    'border-orange-200 hover:border-orange-400 bg-orange-50'
                  }`}
                >
                  <span className="text-3xl block mb-3">{mode.emoji}</span>
                  <h3 className="text-base font-bold mb-1">{mode.label}</h3>
                  <p className="text-xs text-[var(--text-secondary)] mb-2">{mode.desc}</p>
                  <span className="text-xs text-[var(--text-tertiary)]">{count} 个模板</span>
                </button>
              );
            })}
          </div>

          {/* Quick Tips */}
          <div className="mt-10 bg-white rounded-xl border border-[var(--border)] p-5">
            <h3 className="font-bold text-sm mb-3">快速指南：如何选择</h3>
            <div className="space-y-2 text-sm text-[var(--text-secondary)]">
              <p><strong>只有文字描述？</strong> 选「文生视频」，从零生成完整视频</p>
              <p><strong>有一张首图想让它动起来？</strong> 选「首帧图生视频」</p>
              <p><strong>有多张图片想组合？</strong> 选「参考图生视频」，角色+场景+道具</p>
              <p><strong>已有视频想修改？</strong> 选「视频编辑」，风格/主体/场景替换</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============ Template Selection ============
  if (!selectedTemplate) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)]">
        <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setSelectedMode(null)} className="text-sm text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]">← 返回</button>
              <span className="text-gray-300">|</span>
              <span className="text-lg font-bold">{MODES.find(m => m.value === selectedMode)?.emoji} {MODES.find(m => m.value === selectedMode)?.label}</span>
            </div>
            <Link href="/generate" className="text-sm text-[var(--primary)] hover:underline">内容工坊 →</Link>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-6 py-8">
          <h2 className="text-xl font-bold mb-2">选择模板</h2>
          <p className="text-sm text-[var(--text-secondary)] mb-6">{filteredTemplates.length} 个可用模板</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTemplates.map(template => (
              <button
                key={template.id}
                onClick={() => handleSelectTemplate(template)}
                className="p-5 bg-white rounded-xl border border-[var(--border)] text-left hover:shadow-md transition"
              >
                <h3 className="font-bold text-sm mb-1">{template.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] mb-2">{template.description}</p>
                <span className="text-[10px] px-2 py-0.5 bg-[var(--bg-subtle)] text-[var(--text-secondary)] rounded">{template.category}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============ Template Form ============
  return (
    <div className="min-h-screen bg-[var(--bg-app)]">
      <div className="bg-white border-b border-[var(--border)] sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => { setSelectedTemplate(null); setGeneratedPrompt(''); setFormValues({}); }} className="text-sm text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]">← 返回</button>
            <span className="text-gray-300">|</span>
            <span className="text-lg font-bold">{selectedTemplate.name}</span>
          </div>
          <Link href="/generate" className="text-sm text-[var(--primary)] hover:underline">内容工坊 →</Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-[var(--border)] p-5">
              <h3 className="font-bold text-sm mb-1">{selectedTemplate.name}</h3>
              <p className="text-xs text-[var(--text-secondary)] mb-4">{selectedTemplate.description}</p>

              <div className="space-y-3">
                {selectedTemplate.fields.map(field => (
                  <div key={field.key}>
                    <label className="block text-xs font-medium mb-1">
                      {field.label} {field.required && <span className="text-red-400">*</span>}
                    </label>
                    {field.type === 'textarea' ? (
                      <textarea
                        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[var(--primary)] outline-none"
                        rows={3}
                        placeholder={field.placeholder}
                        value={formValues[field.key] || ''}
                        onChange={e => handleFieldChange(field.key, e.target.value)}
                      />
                    ) : field.type === 'select' && field.options ? (
                      <select
                        className="w-full px-3 py-2 border rounded-lg text-sm"
                        value={formValues[field.key] || ''}
                        onChange={e => handleFieldChange(field.key, e.target.value)}
                      >
                        {field.options.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[var(--primary)] outline-none"
                        placeholder={field.placeholder}
                        value={formValues[field.key] || ''}
                        onChange={e => handleFieldChange(field.key, e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </div>

              <button
                onClick={handleGenerate}
                className="w-full mt-4 py-2.5 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:bg-[var(--primary-hover)] transition active:scale-[0.98]"
              >
                生成提示词
              </button>
            </div>

            {/* Tips */}
            <div className="bg-white rounded-xl border border-[var(--border)] p-4">
              <h4 className="text-xs font-bold mb-2">提示词公式</h4>
              <div className="text-xs text-[var(--text-secondary)] space-y-1">
                <p>场景 + 主体 + 运动 + 音频</p>
                <p className="mt-2">按「主体→动作→场景→镜头→风格」顺序描述</p>
                <p>简单动作 3-5 秒，复杂剧情 8-15 秒</p>
              </div>
            </div>
          </div>

          {/* Result */}
          <div>
            <div className="bg-white rounded-xl border border-[var(--border)] p-5 sticky top-20">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm">生成的提示词</h3>
                {generatedPrompt && (
                  <button
                    onClick={handleCopy}
                    className={`text-xs px-3 py-1.5 rounded-lg transition ${
                      copied ? 'bg-[var(--success-light)] text-[var(--success)]' : 'bg-[var(--bg-subtle)] hover:bg-[var(--border)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {copied ? '已复制' : '复制'}
                  </button>
                )}
              </div>

              {generatedPrompt ? (
                <div className="bg-[var(--bg-app)] rounded-lg p-4">
                  <pre className="whitespace-pre-wrap text-sm text-[var(--text-primary)] font-sans leading-relaxed">
                    {generatedPrompt}
                  </pre>
                </div>
              ) : (
                <div className="text-center py-12 text-[var(--text-tertiary)] text-sm">
                  填写左侧字段后点击「生成提示词」<br />
                  提示词将在此处显示
                </div>
              )}

              {generatedPrompt && (
                <div className="mt-4 p-3 bg-[var(--warning-light)] border border-[var(--warning)]/20 rounded-lg">
                  <h4 className="text-xs font-bold text-[var(--warning)] mb-1">使用提示</h4>
                  <ul className="text-xs text-[var(--warning)] space-y-1">
                    <li>· 将提示词复制到视频生成工具中使用</li>
                    <li>· 如有参考图，按模板指代的顺序上传</li>
                    <li>· V2V编辑改动不要超过3个，建议分两次完成</li>
                    <li>· 图片短边建议≥400像素，720P以上</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
