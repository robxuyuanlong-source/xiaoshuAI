import { buildInteractiveShell } from './base.ts';
import { buildConfidenceIntervalTemplateScript } from './confidenceIntervalTemplateScript.ts';

interface ConfidenceIntervalConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === '99' || value === '90' ? value : '95';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">置信水平</label>
        <select id="preset">
          <option value="90">90%</option>
          <option value="95">95%</option>
          <option value="99">99%</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>样本量 n</span>
          <span class="slider-value" id="value-sample-size"></span>
        </div>
        <input id="slider-sample-size" max="120" min="10" step="5" type="range" value="30" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>区间条数</span>
          <span class="slider-value" id="value-interval-count"></span>
        </div>
        <input id="slider-interval-count" max="30" min="8" step="1" type="range" value="18" />
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button id="rerun-button" type="button" style="border:none; border-radius:14px; background:#2457d6; color:#fff; padding:10px 14px; font:inherit; font-weight:700; cursor:pointer;">重新抽样</button>
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">总体设定</div>
        <div class="metric-value" id="population-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">当前覆盖情况</div>
        <div class="metric-value" id="coverage-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">误差范围</div>
        <div class="metric-value" id="margin-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="置信区间画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>覆盖真实均值的区间</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>未覆盖的区间</span>
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>真实均值</span>
  </div>
`;

export function renderConfidenceIntervalTemplate(config: ConfidenceIntervalConfig) {
  const title = config.title?.trim() || '置信区间实验';
  const subtitle =
    config.subtitle?.trim() ||
    '重复抽样并画出一批均值置信区间，观察“95% 置信”并不意味着每一条区间都覆盖真实均值。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定置信水平，只增加样本量 n，看看区间为什么会明显变窄。';
  const focus =
    config.focus?.trim() ||
    '把真实均值、样本均值区间和“覆盖率不是单条区间概率”这件事放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildConfidenceIntervalTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
