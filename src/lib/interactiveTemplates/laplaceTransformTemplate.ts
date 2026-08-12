import { buildInteractiveShell } from './base.ts';
import { buildLaplaceTransformTemplateScript } from './laplaceTransformTemplateScript.ts';

interface LaplaceTransformConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'sine' || value === 'pulse' ? value : 'decay';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">信号场景</label>
        <select id="preset">
          <option value="decay">指数衰减</option>
          <option value="sine">正弦信号</option>
          <option value="pulse">有限脉冲</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>s 的取值</span>
          <span class="slider-value" id="value-s"></span>
        </div>
        <input id="slider-s" max="3.2" min="0" step="0.05" type="range" value="0.8" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>积分观察上限 T</span>
          <span class="slider-value" id="value-horizon"></span>
        </div>
        <input id="slider-horizon" max="8" min="2" step="0.2" type="range" value="6" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前信号</div>
        <div class="metric-value" id="signal-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">近似 F(s)</div>
        <div class="metric-value" id="transform-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">收敛直觉</div>
        <div class="metric-value" id="convergence-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">观察重点</div>
        <div class="metric-value" id="focus">${focus}</div>
      </div>
    </div>
  `;
}

const stageHtml = `
  <h2 class="panel-title">主画布</h2>
  <svg id="graph" viewBox="0 0 720 420" aria-label="拉普拉斯变换画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>原信号 f(t)</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>加权后 e^{-st}f(t)</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>积分观察上限</span>
  </div>
`;

export function renderLaplaceTransformTemplate(config: LaplaceTransformConfig) {
  const title = config.title?.trim() || '拉普拉斯变换实验';
  const subtitle =
    config.subtitle?.trim() ||
    '观察信号乘上 e^{-st} 之后怎样逐渐衰减，再把这片加权面积累积成像函数 F(s)。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定信号，只调大 s，看看加权后的尾部为什么会更快贴近 0；再调大 T，比较近似 F(s) 怎样逐渐稳定。';
  const focus =
    config.focus?.trim() ||
    '把原信号、指数加权和面积累积成 F(s) 的过程放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildLaplaceTransformTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
