import { buildInteractiveShell } from './base.ts';
import { buildTaylorSeriesTemplateScript } from './taylorSeriesTemplateScript.ts';

interface TaylorSeriesConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'sine' || value === 'log1p' ? value : 'exp';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">目标函数</label>
        <select id="preset">
          <option value="exp">e^x</option>
          <option value="sine">sin(x)</option>
          <option value="log1p">ln(1+x)</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>展开阶数 N</span>
          <span class="slider-value" id="value-order"></span>
        </div>
        <input id="slider-order" max="8" min="0" step="1" type="range" value="3" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>展开中心 a</span>
          <span class="slider-value" id="value-center"></span>
        </div>
        <input id="slider-center" max="1.6" min="-0.8" step="0.05" type="range" value="0" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前近似</div>
        <div class="metric-value" id="series-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">局部最大误差</div>
        <div class="metric-value" id="error-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">局部观察窗口</div>
        <div class="metric-value" id="window-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">观察提示</div>
        <div class="metric-value" id="observation-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="泰勒展开画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>目标函数</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>泰勒多项式</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>展开中心</span>
    <span class="legend-item"><span class="legend-chip" style="background:rgba(36,87,214,0.12);border:1px solid rgba(36,87,214,0.35);"></span>局部观察窗口</span>
  </div>
`;

export function renderTaylorSeriesTemplate(config: TaylorSeriesConfig) {
  const title = config.title?.trim() || '泰勒展开实验';
  const subtitle =
    config.subtitle?.trim() ||
    '切换目标函数、展开中心和阶数，观察“局部信息”如何拼出一个越来越像原函数的多项式近似。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定展开中心，只增加阶数；再固定阶数、挪动展开中心，看近似最准确的区域为什么总在 a 附近。';
  const focus =
    config.focus?.trim() ||
    '把“在某一点知道函数和导数信息”与“只能在附近近似得更好”这两件事同时放到图上观察。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildTaylorSeriesTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
