import { buildInteractiveShell } from './base.ts';
import { buildNewtonIterationTemplateScript } from './newtonIterationTemplateScript.ts';

interface NewtonIterationConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'cubic' || value === 'cosine' ? value : 'quadratic';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">求根场景</label>
        <select id="preset">
          <option value="quadratic">x² - 2 = 0</option>
          <option value="cubic">x³ - x - 2 = 0</option>
          <option value="cosine">cos(x) - x = 0</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>初始猜测 x₀</span>
          <span class="slider-value" id="value-guess"></span>
        </div>
        <input id="slider-guess" max="2.4" min="0.4" step="0.05" type="range" value="1.8" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>迭代步数 N</span>
          <span class="slider-value" id="value-steps"></span>
        </div>
        <input id="slider-steps" max="6" min="1" step="1" type="range" value="3" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前迭代公式</div>
        <div class="metric-value" id="formula-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">当前估计与下一步</div>
        <div class="metric-value" id="estimate-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">收敛判断</div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="牛顿迭代画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>目标函数</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>当前切线</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>迭代路径</span>
  </div>
`;

export function renderNewtonIterationTemplate(config: NewtonIterationConfig) {
  const title = config.title?.trim() || '牛顿迭代求根实验';
  const subtitle =
    config.subtitle?.trim() ||
    '从一个初始猜测出发，用“函数值 + 切线斜率”一步步把零点位置逼近出来。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定函数，只改变初始猜测，比较哪些起点会更快贴近零点，哪些起点会让迭代变慢。';
  const focus =
    config.focus?.trim() ||
    '把函数图像、切线落到 x 轴的位置和迭代数值更新放在同一张图里一起看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildNewtonIterationTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
