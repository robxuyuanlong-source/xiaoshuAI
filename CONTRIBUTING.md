# 贡献指南

本项目是面向成人自学者的 AI 学习系统，MIT 许可。欢迎 issue 与 pull request。这份文档写的是**这个仓库里实际生效的约定**，不是通用模板——照着做能让改动一次通过验证。

## 环境

- Node.js 20 或更高（依赖内置 `node:sqlite` 与 `node:test`，这两个 API 需要较新的 Node）
- npm 10 或更高
- Windows 推荐 PowerShell 7（`pwsh`）

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

**没有 API Key 也能完整开发。** 把 `.env.local` 的 `DEMO_MODE` 改为 `true`，所有需要模型的入口都走确定性替代实现，界面会明确标注离线演示模式。覆盖范围见 [README.md](./README.md) 的「没有 API Key 时能复现到什么程度」。

## 提交前必须全绿的四道门

```bash
npm test
npx tsc --noEmit --incremental false
npx eslint .
npm run build
```

四条都要跑，顺序不重要。补充说明：

- `npm test` 走 `node --test --experimental-strip-types`，直接执行 `tests/*.test.mjs`，没有测试框架。
- `npm run evaluate` 是离线评测（50 条用例、纯函数、不联网），改动涉及计划生成、评分、知识检索、薄弱点闭环或边界守卫时请一并跑，指标口径见 [docs/评测指标口径.md](./docs/评测指标口径.md)。
- `npm run evaluate:live` 会真实调用模型并**覆写** `competition/真实模型评测报告.md`，需要 API Key 且要花钱。除非你就是要更新那份报告，否则不要跑。

## 三条容易踩的硬性约定

### 1. 先读 `node_modules/next/dist/docs/`，再写 Next.js 代码

见 [AGENTS.md](./AGENTS.md)。本项目用的 Next.js 版本与多数教程、以及多数模型的训练数据都不一致，API 与文件约定都有破坏性变更。凭记忆写路由或配置基本会踩坑。

### 2. `src/lib/*.ts` 与 `scripts/*.mjs` 里的相对导入必须带 `.ts` 后缀

```ts
import { summarizeAgentPayload } from './agentWorkflow.ts';   // 对
import { summarizeAgentPayload } from './agentWorkflow';       // 错，运行时 ERR_MODULE_NOT_FOUND
```

原因是这些文件会被 `node --experimental-strip-types` 直接执行（测试与脚本路径），Node 的 ESM 解析不做扩展名补全。应用代码里的 `@/lib/...` 路径别名走打包器，不受这条限制。

### 3. 字母序

接口字段、对象字面量的键、组件 props、返回对象的键都按字母序排列。这不是洁癖：它让 diff 只显示真实改动，也让「这个字段是否已存在」可以扫一眼确认。新增字段插到正确位置，不要追加到末尾。

## 代码组织

- **可测逻辑放 `src/lib/*.ts` 的纯函数里**，路由与组件只做编排与渲染。这是本项目能有 50 个测试文件而不依赖浏览器自动化的原因，也是评测脚本能离线跑的前提。
- **教学法约束写进代码，不写进提示词。** 学习闭环的状态顺序由 `src/lib/agentWorkflow.ts` 的 `ALLOWED_TRANSITIONS` 强制，模型无法跳步。要改流程顺序就改状态机并补测试，不要靠提示词请求模型遵守。
- **模型输出一律经过结构校验与归一化**再进业务逻辑，不信任模型直接返回的 JSON。
- **失败降级，不抛错给用户。** 工具调用失败、模型不支持某能力、结构校验失败，都应该有明确的降级路径与留痕，而不是把异常冒泡到界面。

## 文案约定

界面与文档文案是成人语气：克制、具体、不用感叹号、不哄人。中文引号用 「」。错误提示要说明**下一步能做什么**，而不只是报告出错。

## 三条不能碰的产品边界

这些不是风格问题，是产品定位。PR 若触碰其中任何一条会被直接拒绝：

1. **不服务未成年人。** 注册强制成人确认，`src/lib/learningScopeGuard.ts` 拦截面向未成年人的请求。不要新增家长/监护人视角功能或低龄化界面——历史上的这类模块已整体移除，并由 `tests/adult-scope-cleanup.test.mjs` 锁定。
2. **不替代教师、学校与考试评价。** 评分只用于定位薄弱点和决定下一步学习动作，证据不足时降级为复习建议。不要新增「出具成绩单/证书」「把分数上报给学校」这类功能。
3. **不把固定输出伪装成真实模型结果。** Demo 种子数据带 `demoSeed` 标记，离线模式有显式横幅。这条是可信度的基础。

相关背景见 [competition/数据来源与合规.md](./competition/数据来源与合规.md)。

## 安全

- 不提交 `.env*`、`data/*.db`、`.runtime/`、`evaluation-output/`。这些已在 `.gitignore` 内，不要用 `-f` 绕过。
- API Key 只在服务端使用，AES-256-GCM 加密落库，对外只返回末四位。不要新增任何会打印或返回完整密钥的代码路径。
- 新增写入 Agent 轨迹的字段时，确认它能通过 `summarizeAgentPayload` 的脱敏（键名含 password / token / api key / secret / authorization / conversation / attachment 会被过滤，字符串截断到 160 字符）。轨迹长期留存的前提就是它不含敏感内容。
- 发现安全问题请私下联系维护者，不要开公开 issue。

## Pull request

- 一个 PR 解决一件事。顺手的重构请单独开。
- 说明**为什么**改，不只说改了什么；涉及取舍的地方写清取舍。
- 行为变更必须带测试。修 bug 的 PR 请先写一个能复现该 bug 的失败用例。
- 改了文档里已声明的数字（测试数、用例数、评测指标）就同步更新对应文档，别留下互相矛盾的两处数字。
- 提交信息与代码注释可用中文或英文，保持文件内一致。

## 想复用其中一部分

`src/lib/` 里有若干零依赖的纯函数模块可以单独复制使用（教育边界守卫、长任务等待期文案、评测指标口径、轨迹脱敏、附件策略等），也有若干不建议直接复用的部分。清单与理由见 [competition/开放与复用计划.md](./competition/开放与复用计划.md)。
