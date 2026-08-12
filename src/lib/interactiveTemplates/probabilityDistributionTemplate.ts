import { buildInteractiveShell } from './base.ts';
import { buildProbabilityDistributionTemplateScript } from './probabilityDistributionTemplateScript.ts';

interface ProbabilityDistributionConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'binomial' ? 'binomial' : 'normal';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">分布类型</label>
        <select id="preset">
          <option value="normal">正态分布</option>
          <option value="binomial">二项分布</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="label-a">均值 μ</span>
          <span class="slider-value" id="value-a"></span>
        </div>
        <input id="slider-a" max="3" min="-3" step="0.1" type="range" value="0" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="label-b">标准差 σ</span>
          <span class="slider-value" id="value-b"></span>
        </div>
        <input id="slider-b" max="2.4" min="0.6" step="0.1" type="range" value="1" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>单次追加样本数</span>
          <span class="slider-value" id="value-sample-size"></span>
        </div>
        <input id="slider-sample-size" max="240" min="30" step="10" type="range" value="90" />
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button id="sample-button" type="button" style="border:none; border-radius:14px; background:#2457d6; color:#fff; padding:10px 14px; font:inherit; font-weight:700; cursor:pointer;">追加采样</button>
        <button id="reset-button" type="button" style="border:1px solid rgba(36,87,214,0.16); border-radius:14px; background:#fff; color:#172033; padding:10px 14px; font:inherit; font-weight:700; cursor:pointer;">重置样本</button>
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前分布</div>
        <div class="metric-value" id="distribution-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">理论统计量</div>
        <div class="metric-value" id="distribution-stats"></div>
      </div>
      <div class="metric">
        <div class="metric-label">区间概率</div>
        <div class="metric-value" id="interval-probability"></div>
      </div>
      <div class="metric">
        <div class="metric-label">采样观察</div>
        <div class="metric-value" id="sample-summary"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="概率分布画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>理论分布</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>样本频率</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>观察区间</span>
  </div>
`;

export function renderProbabilityDistributionTemplate(config: ProbabilityDistributionConfig) {
  const title = config.title?.trim() || '概率分布实验';
  const subtitle =
    config.subtitle?.trim() ||
    '切换分布类型、调节参数并追加采样，比较理论分布、样本频率和统计量如何一起变化。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定分布类型，只改变关键参数，再多次追加采样，看看图形形状和样本频率会如何一起变化。';
  const focus =
    config.focus?.trim() ||
    '把分布形状、均值方差、区间概率和采样频率放在同一张画布里一起观察。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildProbabilityDistributionTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
