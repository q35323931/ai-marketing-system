# Bug 1 修复报告 - AI 文本生成

**修复时间**: 2026-04-28 08:20
**修复人**: 小小 🦐

---

## 问题

AI 文本生成返回 500 错误："AI 生成失败，未返回有效内容"

## 根因

两个问题叠加：

### 1. DashScope coding 端点 JSON 格式要求
`response_format: { type: 'json_object' }` 要求 message 中必须包含英文 "json" 字样。
原 prompt 用的是中文 "JSON"，DashScope 不识别。

### 2. 路由解析逻辑不兼容
`generateText()` 返回的是**解析后的 JSON 对象**（如 `{"introduction": "..."}`），
但路由只认 `result.choices[0].message.content` 和 `result.content`，
当 JSON 没有 `content` 字段时直接返回 500。

## 修复

### 文件 1: `backend/src/services/aiService.ts`
- `generateText()`: system prompt 追加 "Please respond in valid json format."
- `generateText()`: user prompt 追加 "Please return the result as a valid json object."
- `generateContent()`: 将 "JSON 格式" 改为 "json 格式"，追加英文提示

### 文件 2: `backend/src/routes/generate.ts`
- 扩展内容解析逻辑：兼容 `result.text`、`result.introduction`、`result.description`、`result.answer` 等字段
- 兜底策略：当找不到特定字段时，将整个 JSON 对象序列化输出

## 验证结果

| 测试 | 状态 | 结果 |
|------|------|------|
| 直接调用 generateText() | ✅ | `{"introduction": "我是一个大型语言模型..."}` |
| POST /api/generate/text | ✅ 200 | 769字小红书文案（含标题/卖点/CTA/标签） |
| POST /api/generate/copywriting (知乎) | ✅ 200 | 1735字知乎风格文案 |

## 示例输出

```
🏃♂️马拉松训练必备！这双轻透速干跑鞋，穿上就不想脱～

跑长距离还在闷脚沉重？换这双就对了！
☁️ 极致轻量：步伐轻盈如风，马拉松后程不累脚
🌬️ 3D透气速干：跑动间自带"小风扇"
🛡️ 稳支撑缓震：高弹中底科技
👟 随性百搭：训练场/日常通勤一双搞定

#跑步鞋推荐 #马拉松训练 #男士跑鞋 #轻透速干
```
