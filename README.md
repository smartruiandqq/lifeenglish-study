# 生活英语小乐园

面向小学三年级英语初学者的手机 H5 学习应用。支持拍照识物、中文问英语、慢速点读、磨耳朵训练、开口跟读和浏览器本地学习记录，无需注册账号。

> 说明：学习数据、导入内容和已生成的 TTS 音频都保存在浏览器 IndexedDB 中；清除网站数据会一并清除。录音只在当前页面临时保留，不上传、不写库。

## 功能特性

- **拍一拍**：拍照或从相册选图，浏览器压缩后上传识别，一次列出画面中有把握辨认的物品，同类去重；结果页每项可慢速点读。
- **问一问**：键盘或手机语音输入中文，一次提交后按输入顺序逐条显示中英文和播放按钮，支持词、动作、整句混输。
- **磨耳朵**：
  - 每日 5 个到期或待学习单词；资产库为空时，从内置 200 个小学 1–6 年级日常词汇中每日轮换。
  - 听音选卡：听发音后从四张中英文卡片中选择，结果更新复习时间。
  - 对话故事：按 1–6 年级分组，每年级 3 篇生活对话 + 3 篇英语故事，每篇≥5 句；支持逐句点播、整篇连播、当前句高亮、三档语速和中文字幕开关。
  - 我的内容：只需填写英文，中文可留空；支持导入 UTF-8 的 TXT / MD / JSON，兼容 `英文 | 中文` 格式。
- **开口练习**：单词跟读、句子跟读、看图说话和情景对话。支持标准发音、浏览器录音、回放和重录；不接 ASR，不做机器评分。
- **间隔复习**：单词卡记录学习阶段、下次复习时间、正确/错误次数；“再练练”让卡片更早出现，“我记住了”逐步延长间隔。
- **学习统计**：本地记录累计学习分钟、连续学习天数、每日收听次数和答对次数。

## 技术栈

- [Next.js 16](https://nextjs.org/)（App Router）+ React 19 + TypeScript
- 服务端 API Routes：`/api/photo`、`/api/ask`、`/api/phonetics`、`/api/tts`
- OpenAI 兼容大模型适配（内置百炼、火山方舟、智谱、DeepSeek、Kimi、MiniMax、OpenAI、Gemini、xAI、Mistral 预设）
- 微软 Edge TTS（`@andresaya/edge-tts`，免费、无需密钥）负责点读发音
- 浏览器 IndexedDB 负责历史、单词资产、学习进度和音频缓存

## 项目结构

```
.
├── app/                  # Next.js 页面与 API Routes
│   ├── api/
│   │   ├── ask/          # 中文问英语
│   │   ├── photo/        # 拍照识物
│   │   ├── phonetics/    # 音标
│   │   └── tts/          # Edge TTS 语音合成
│   ├── layout.tsx
│   └── page.tsx
├── components/           # 前端界面组件
│   ├── EnglishApp.tsx
│   ├── EarTraining.tsx
│   └── SpeakingPractice.tsx
├── lib/                  # 业务逻辑、配置与内置词库
│   ├── ai-config.ts      # 各模型供应商预设
│   ├── ai.ts             # 模型调用适配
│   ├── builtin-*.ts      # 内置词汇/听力内容
│   ├── history.ts        # 本地学习记录
│   └── types.ts
├── 文档/                  # 开发、部署、功能说明
├── .env.example          # 环境变量示例（复制为 .env 使用）
├── edgeone.json          # 腾讯 EdgeOne 构建配置
└── package.json
```

## 环境要求

- Node.js 20 或更高版本（Next.js 16 要求）
- npm（随 Node 安装）

## 安装依赖

```bash
npm install
```

## 环境变量配置

复制示例文件并按需填写：

```bash
cp .env.example .env
```

| 变量 | 必填 | 说明 |
|---|---|---|
| `AI_PROVIDER` | 是 | 内置预设：`bailian` / `volcengine` / `zhipu` / `deepseek` / `kimi` / `minimax` / `openai` / `gemini` / `xai` / `mistral` |
| `AI_API_KEY` | 是 | 服务端模型密钥，仅服务端使用，不会下发到浏览器 |
| `AI_API_URL` | 否 | 覆盖预设接口地址，留空使用预设 |
| `AI_MODEL` | 否 | 覆盖“问一问/翻译/音标”默认模型 |
| `AI_VISION_MODEL` | 否 | 覆盖“拍一拍”视觉模型，留空优先用预设视觉模型 |
| `AI_PROVIDER_NAME` | 否 | 覆盖界面与错误提示中的供应商名称 |
| `AI_IMAGE_BASE64_PREFIX` | 否 | 兼容要求图片 data URL 不带前缀的服务，默认 `true` |

除 `AI_API_KEY` 外的 URL 和模型信息已写在 `lib/ai-config.ts`；外部覆盖值为空字符串时自动回落预设。

> 火山方舟通常要求使用「推理接入点 ID」（`ep-` 开头）调用，请把 `AI_MODEL` / `AI_VISION_MODEL` 覆盖为控制台生成的接入点 ID。

## 本地运行

```bash
npm run dev
```

打开 <http://localhost:3000>。手机与电脑在同一局域网时，可用电脑局域网 IP 访问测试拍照功能。

其他命令：

```bash
npm run build      # 生产构建
npm run start      # 启动生产服务
npm run typecheck  # TypeScript 类型检查
```

## 使用说明

1. 首页进入「拍一拍」，允许拍照或从相册选图，等待识别结果。
2. 进入「问一问」，输入中文（可含多个顿号/逗号分隔项），点击「看英文」。
3. 进入「磨耳朵」，选择每日单词、听音选卡或对话故事；内置内容按年级分组。
4. 在「我的内容」中新建或导入自己的对话/故事。
5. 进入「开口练习」，选择模式后允许麦克风权限，录制并回放。
6. 通过「学习记录」查看历史、复习进度和统计。

## 语音策略

- 单词与普通点读固定使用 Edge TTS，不以 Seed TTS 作为默认。
- 短句、对话、故事当前也走 Edge TTS；接入 Seed TTS 后仅将 `purpose: "sentence"` 路由到 Seed。
- 电脑端优先使用浏览器原生 `speechSynthesis`，不支持或 900ms 内未出声则回退服务端 Edge TTS；手机端统一走服务端 Edge TTS。
- 客户端以「用途 + 文本」为键把 MP3 缓存到 IndexedDB，重复播放不再请求服务端。

## 部署

### WorkBuddy 云部署（当前线上方式）

- 运行环境：Node.js，端口 `3000`（注入 `PORT` 环境变量）
- 安装 + 构建：`npm ci --include=dev && npm run build`
- 启动命令：`node node_modules/next/dist/bin/next start`
- 应用目录：项目根目录

> 启动命令直接调用 Next CLI，不要写成 `npx next start -p $PORT`（`-p` 参数会被吞掉导致启动失败）。Next CLI 会自动读取 `PORT` 环境变量，主机名默认 `0.0.0.0`。

### Vercel

1. 将仓库导入 Vercel。
2. 在项目设置中配置上表环境变量（至少 `AI_PROVIDER` 和 `AI_API_KEY`）。
3. 使用默认 Next.js 构建即可，`/api/tts` 需要 Node.js Runtime。

### 腾讯 EdgeOne

仓库根目录已提供 `edgeone.json`：

```json
{
  "installCommand": "npm ci",
  "buildCommand": "npm run build",
  "cloudFunctions": { "maxDuration": 90 }
}
```

### 其他平台 / 自托管

```bash
npm ci --include=dev
npm run build
PORT=3000 node node_modules/next/dist/bin/next start
```

生产环境请通过平台的环境变量或密钥管理注入 `AI_API_KEY`，不要写进代码仓库。

## 安全与隐私

- `.env` 及 `.env.*`（除 `.env.example`）已加入 `.gitignore`，不会提交到仓库。
- API Key 只在服务端使用，前端与 `/api/ask`、`/api/photo` 不感知具体供应商。
- 学习数据、历史照片与录音均留在浏览器本地，不上传服务器。
- 发布前请确认 `.env` 未被 `git add`；如曾误提交密钥，请立即在供应商控制台轮换并清理 git 历史。

## 相关文档

- [部署说明](文档/生活英语-部署说明.md)
- [开发说明](文档/生活英语-开发说明.md)
- [磨耳朵功能说明](文档/磨耳朵功能说明.md)
- [开口训练功能说明](文档/开口训练功能说明.md)
- [大模型与多模态服务调研](文档/大模型与多模态服务调研.md)
