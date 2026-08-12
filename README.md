# 晓数：数学与计算机成人自学 Agent

面向年满 18 周岁的成人自学者，将学习目标、基线诊断、知识检索、阶段计划、AI 导学、交互实验、针对性练习、阶段测评、长期记忆和个人报告连接成可追踪闭环。

## 环境要求

- Node.js 20 或更高版本
- npm 10 或更高版本
- Windows 推荐使用 PowerShell 7 (`pwsh`)

本地业务数据默认写入 `data/app.db`。SQLite、环境文件、运行密钥和评测原始输出均已排除在 Git 提交范围外。

## 全新安装

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

打开 `http://localhost:3000`。首次使用可注册成人学习账号；模型配置也可由管理员在后台维护。

`.env.local` 支持：

```env
OPENAI_API_KEY=
OPENAI_BASE_URL=
OPENAI_MODEL=gpt-4o-mini
OPENAI_REASONING_EFFORT=
OPENAI_TIMEOUT_MS=180000
OPENAI_MAX_RETRIES=0
MODEL_CONFIG_ENCRYPTION_KEY=
LEARNING_SYSTEM_DATABASE_PATH=data/app.db
TUTOR_TOOL_CALLING=auto
TUTOR_TOOL_PHASE_TIMEOUT_MS=12000
DEMO_MODE=false
COOKIE_SECURE=false
LOG_PERF=false
LOG_ERRORS=false
```

`TUTOR_TOOL_CALLING` 置 `off` 可在模型或网关拒绝函数调用时关掉导学工具阶段，回到确定性流程；`DEMO_MODE=true` 用于无 API Key 复现，见下节。

生产环境必须提供高强度 `MODEL_CONFIG_ENCRYPTION_KEY`。后台保存的模型密钥使用 AES-256-GCM 加密，管理 API 和界面只返回末四位。
迁移开发数据库时可将 `.runtime/model-config.key` 作为 `base64:<内容>` 存入生产 Secret Manager；该值不得提交或打印到日志。

## 比赛 Demo

```powershell
npm run dev
```

登录页点击“使用 Demo 账号进入”，即可用 `adult-demo` / `Demo@2026` 进入正式环境。首次进入会准备完整的卷积神经网络学习旅程；数据被修改后，可在个人资料页点击“恢复 CNN 标准演示”。

手动重建正常数据库中的 CNN 数据：

```powershell
npm run demo:seed:cnn
```

`npm run demo` 保留为离线兜底，它使用独立 `data/demo.db` 和确定性模型替代数据，不应在路演中伪装成真实模型结果。

## 没有 API Key 时能复现到什么程度

评审复现核心 Demo **不需要任何 API Key**。这一节把边界写清楚，避免「跑不起来」和「跑起来了但不知道看到的是什么」两种误解。

```powershell
npm install
Copy-Item .env.example .env.local
# 把 .env.local 里的 DEMO_MODE 改为 true，其余留空即可
npm run dev
```

`DEMO_MODE=true` 覆盖全部需要模型的入口，逐个都有确定性替代实现，不是只把首页糊过去：

| 环节 | 无 Key 时的行为 |
| --- | --- |
| 导学对话（`/api/chat`） | 返回内置演示回答，走完整的流式与会话保存链路 |
| 会话摘要（`/api/chat-sessions/[id]/summary`） | 确定性摘要 |
| 学习计划生成（`/api/learning-plans/generate`） | `createDemoLearningPlan` 产出结构合法的多阶段计划 |
| 测评出题与判分（`assessment/generate`、`assessment/submit`） | 确定性题目与判分，通过/需复习/未通过判定逻辑与真实链路一致 |
| 阶段进度刷新（`progress-refresh`） | 确定性结果 |
| 长期记忆归纳（`/api/memory`） | 确定性记忆条目 |
| 额度校验（`licenseAccessStore`） | 统一按 `demo` 档放行，不会被免费额度拦住 |
| 健康检查（`/api/health`） | `checks.model` 返回 `demo`，与 `configured`、`unconfigured` 明确区分 |
| 导学工具调用阶段 | 自动关闭（`isTutorToolPhaseEnabled` 无 Key 即返回 false），回到确定性导学路径 |

界面不会隐瞒这一点：顶部横幅显式标注离线演示模式，并说明结果固定、可复现，想看真实模型效果需要配置 Key 并把 `DEMO_MODE` 改回 `false`。

**无 Key 时可复现的**：注册登录、`/setup/admin` 初始化、完整八步学习闭环、Agent 运行轨迹面板、练习与报告、账号删除、以及 `npm test`、`npx tsc --noEmit`、`npm run lint`、`npm run evaluate`（50 条离线用例，纯函数、不联网，任何机器结果一致）、`npm run build`。

**无 Key 时无法复现的**：只有 `npm run evaluate:live`（需要真实模型，且真实模型结果本身不可逐字复现，见 [competition/真实模型评测报告.md](./competition/真实模型评测报告.md)）；以及教学回复里 PlantUML 结构图的图片预览，它需要访问公共 `plantuml.com`，被网络策略阻断时降级为可复制的源码。两者都不在核心 Demo 路径上。

## 验证与评测

```powershell
npm test
npm run lint
npx tsc --noEmit --incremental false
npm run evaluate
npm run evaluate:live
npm run build
```

`npm run evaluate` 在确定性纯函数上执行 50 条离线用例，除结构合法率、模板命中率和评分误差外，还度量三个教育专属指标：前置知识补全率、薄弱点闭环命中率、越界拒答率与误拒率。指标口径与扩样本约束见 [docs/评测指标口径.md](./docs/评测指标口径.md)。

`npm run evaluate:live` 调用当前真实模型，评估计划结构、评分误差、延迟、失败率和 Token，并更新 `competition/真实模型评测报告.md`。两类评测不可混用：离线数字只证明产品逻辑正确且可复现，样本量有限，不代表全部学科的真实教学效果。

## 参赛材料

参赛交付索引位于 [competition/参赛交付索引.md](./competition/参赛交付索引.md)，包括作品简介、Agent 架构、合规说明、部署复现、Demo 失败分支、真实评测、路演讲稿、评委问答、第三方依赖和许可证。

## 生产部署

推荐在单实例 VPS 上使用 Docker Compose。复制示例配置后填入域名、独立加密密钥和真实模型凭据：

```powershell
Copy-Item infra/deploy.env.example infra/deploy.env
npm run deploy:up
```

该命令构建最小 standalone 镜像，启动应用与 Caddy，等待 `/api/health` 通过后才报告成功。SQLite 保存在 Docker 命名卷中；`infra/deploy.env` 被 Git 忽略且不得进入提交包。Caddy 在 `APP_ADDRESS` 为公网域名时自动申请和续期 HTTPS 证书。

不使用 Docker 时可手工运行：

```powershell
npm run build
$env:HOSTNAME='0.0.0.0'
$env:PORT='3000'
npm start
```

项目使用 Next.js standalone 输出。构建脚本会把 `public` 和 `.next/static` 复制到 standalone 目录，`npm start` 直接运行 `.next/standalone/server.js`。

- 健康检查：`GET /api/health`
- 生产错误：输出脱敏 JSON 日志，可由日志平台采集
- 数据持久化：生产环境应将 `data/` 或 `LEARNING_SYSTEM_DATABASE_PATH` 指向持久卷
- Cookie：HTTPS 部署时设置 `COOKIE_SECURE=true`
- 一键部署：`npm run deploy:up`，失败时自动输出容器状态和末尾日志
- 完整说明：[competition/部署与复现.md](./competition/部署与复现.md)

## 隐私边界

本版本仅面向年满 18 周岁的成人。用户主动上传的附件会发送到管理员配置的第三方 AI 模型服务；请勿上传身份证件、医疗记录、金融账户或商业机密。个人资料页支持永久删除账号及其会话、附件解析内容、诊断、计划、测评、报告、学习记忆和工作流记录。详见 `/privacy` 与 [competition/数据来源与合规.md](./competition/数据来源与合规.md)。
