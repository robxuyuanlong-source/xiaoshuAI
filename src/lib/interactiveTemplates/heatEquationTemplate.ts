import { buildInteractiveShell } from './base.ts';
import { buildHeatEquationTemplateScript } from './heatEquationTemplateScript.ts';

interface HeatEquationConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'mixed' || value === 'step' ? value : 'mode';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">初始温度形状</label>
        <select id="preset">
          <option value="mode">单一基模</option>
          <option value="mixed">多模叠加</option>
          <option value="step">近似台阶</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>扩散系数 κ</span>
          <span class="slider-value" id="value-kappa"></span>
        </div>
        <input id="slider-kappa" max="0.65" min="0.05" step="0.01" type="range" value="0.18" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>观察时间 t</span>
          <span class="slider-value" id="value-time"></span>
        </div>
        <input id="slider-time" max="0.8" min="0" step="0.02" type="range" value="0.18" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前方程与边界</div>
        <div class="metric-value" id="equation-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">主导模态</div>
        <div class="metric-value" id="mode-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">平滑直觉</div>
        <div class="metric-value" id="smoothing-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="热方程画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>初始温度</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>当前温度</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>模态强度</span>
  </div>
`;

export function renderHeatEquationTemplate(config: HeatEquationConfig) {
  const title = config.title?.trim() || '偏微分方程与热方程实验';
  const subtitle =
    config.subtitle?.trim() ||
    '观察温度分布怎样在时间推进中被逐渐抹平，并看到高频模态为什么总是比低频模态衰减得更快。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定初始形状，只慢慢增加 t，看看尖锐拐角会先消失在哪；再调大 κ，比一比整体平滑速度如何变化。';
  const focus =
    config.focus?.trim() ||
    '把热方程里的空间温度分布、时间推进和平滑高频模态这三件事放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildHeatEquationTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
