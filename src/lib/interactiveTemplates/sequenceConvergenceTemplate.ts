import { buildInteractiveShell } from './base.ts';
import { buildSequenceConvergenceTemplateScript } from './sequenceConvergenceTemplateScript.ts';

interface SequenceConvergenceConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'p-series' || value === 'alternating' ? value : 'geometric';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">数列 / 级数类型</label>
        <select id="preset">
          <option value="geometric">等比数列与级数</option>
          <option value="p-series">p-级数</option>
          <option value="alternating">交错级数</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>观察项数 N</span>
          <span class="slider-value" id="value-terms"></span>
        </div>
        <input id="slider-terms" max="40" min="4" step="1" type="range" value="14" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="parameter-label">公比 r</span>
          <span class="slider-value" id="value-parameter"></span>
        </div>
        <input id="slider-parameter" max="0.95" min="0.2" step="0.01" type="range" value="0.65" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前定义</div>
        <div class="metric-value" id="sequence-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">第 N 项与部分和</div>
        <div class="metric-value" id="term-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="数列收敛画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>数列项 a_n</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>部分和 S_n</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>极限 / 参考线</span>
  </div>
`;

export function renderSequenceConvergenceTemplate(config: SequenceConvergenceConfig) {
  const title = config.title?.trim() || '数列与级数收敛实验';
  const subtitle =
    config.subtitle?.trim() ||
    '切换不同类型的数列与级数，观察单项 a_n 和部分和 S_n 是否真的在“靠近一个稳定值”。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定类型，只改变参数，再比较“a_n 收敛到 0”和“级数一定收敛”是不是一回事。';
  const focus =
    config.focus?.trim() ||
    '把单项变化、部分和轨迹和“为什么收敛 / 发散”的判断放在同一张图里观察。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildSequenceConvergenceTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
