import { buildInteractiveShell } from './base.ts';
import { buildDirectionFieldTemplateScript } from './directionFieldTemplateScript.ts';

interface DirectionFieldConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'logistic' || value === 'forcing' ? value : 'linear';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">方程场景</label>
        <select id="preset">
          <option value="linear">y' = x - y</option>
          <option value="logistic">y' = y(1 - y)</option>
          <option value="forcing">y' = sin(x) - 0.6y</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>初值 y(0)</span>
          <span class="slider-value" id="value-y0"></span>
        </div>
        <input id="slider-y0" max="2.4" min="-2.4" step="0.05" type="range" value="1.1" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>Euler 步长 h</span>
          <span class="slider-value" id="value-step"></span>
        </div>
        <input id="slider-step" max="0.5" min="0.08" step="0.02" type="range" value="0.24" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前方程与初值</div>
        <div class="metric-value" id="equation-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">局部斜率与趋势</div>
        <div class="metric-value" id="slope-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">方向场解读</div>
        <div class="metric-value" id="trend-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="微分方程方向场画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>方向场短线</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>Euler 近似轨迹</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>初值点</span>
  </div>
`;

export function renderDirectionFieldTemplate(config: DirectionFieldConfig) {
  const title = config.title?.trim() || '微分方程方向场实验';
  const subtitle =
    config.subtitle?.trim() ||
    '先看每个点上的局部斜率，再从一个初值出发观察解曲线会怎样顺着方向场流动。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定方程，只改变 y(0)，看看不同初值为什么会沿着同一片方向场走出完全不同的轨迹。';
  const focus =
    config.focus?.trim() ||
    '把局部斜率、初值条件和 Euler 近似解如何顺着方向场前进放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildDirectionFieldTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
