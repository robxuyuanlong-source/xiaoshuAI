/**
 * 手册红线是“按 README 能复现核心 Demo”。这里保证没有 Key 的克隆环境
 * 会在界面上直接说明状态和下一步，而不是只在接口里报错。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  getModelReadinessNotice,
  resolveModelReadinessState,
} from '../src/lib/modelReadiness.ts';

const root = process.cwd();

function readProjectFile(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8');
}

test('模型可用性状态按演示模式优先、其次 Key 是否存在判定', () => {
  assert.equal(resolveModelReadinessState({ demoMode: true, hasApiKey: false }), 'demo');
  assert.equal(resolveModelReadinessState({ demoMode: true, hasApiKey: true }), 'demo');
  assert.equal(resolveModelReadinessState({ demoMode: false, hasApiKey: true }), 'configured');
  assert.equal(resolveModelReadinessState({ demoMode: false, hasApiKey: false }), 'unconfigured');
});

test('配置完成后横幅不显示，未配置时给出可执行的复现步骤', () => {
  assert.equal(getModelReadinessNotice('configured'), null);

  const unconfigured = getModelReadinessNotice('unconfigured');
  assert.equal(unconfigured.severity, 'warning');
  assert.ok(unconfigured.steps.length >= 2);
  const unconfiguredText = [unconfigured.title, unconfigured.detail, ...unconfigured.steps].join('\n');
  assert.match(unconfiguredText, /\.env\.example/);
  assert.match(unconfiguredText, /OPENAI_API_KEY/);
  assert.match(unconfiguredText, /OPENAI_BASE_URL/);
  assert.match(unconfiguredText, /模型设置/);
  assert.match(unconfiguredText, /DEMO_MODE=true/);
});

test('离线演示模式明确声明结果来自内置数据，不冒充真实模型', () => {
  const demo = getModelReadinessNotice('demo');

  assert.equal(demo.severity, 'info');
  assert.match(demo.detail, /演示数据/);
  assert.match(demo.detail, /不会调用真实模型/);
  assert.match(demo.steps.join('\n'), /DEMO_MODE/);
});

test('横幅挂在根布局上，并在运行时读取模型配置', () => {
  const banner = readProjectFile('src/components/ModelReadinessBanner.tsx');
  const layout = readProjectFile('src/app/layout.tsx');

  // 不 await connection() 会让横幅状态被构建期固定，配置好 Key 之后也不消失。
  assert.match(banner, /import \{ connection \} from 'next\/server'/);
  assert.match(banner, /await connection\(\)/);
  assert.match(banner, /DEMO_MODE === 'true'/);
  assert.match(banner, /readOpenAIClientConfig\(\)\.apiKey/);
  assert.match(banner, /if \(!notice\) \{\s*return null;/);
  assert.match(layout, /<ModelReadinessBanner \/>/);
});
