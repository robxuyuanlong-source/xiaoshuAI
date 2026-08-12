import { buildInteractiveShell } from './base.ts';
import { buildConvergenceTestsTemplateScript } from './convergenceTestsTemplateScript.ts';

interface ConvergenceTestsConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'root' || value === 'integral' ? value : 'ratio';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">判别法场景</label>
        <select id="preset">
          <option value="ratio">比值判别法</option>
          <option value="root">根值判别法</option>
          <option value="integral">积分判别法</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>观察项数 N</span>
          <span class="slider-value" id="value-terms"></span>
        </div>
        <input id="slider-terms" max="24" min="6" step="1" type="range" value="12" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="parameter-label">参数</span>
          <span class="slider-value" id="value-parameter"></span>
        </div>
        <input id="slider-parameter" max="1.2" min="0.4" step="0.01" type="range" value="0.72" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前级数</div>
        <div class="metric-value" id="series-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">判别量</div>
        <div class="metric-value" id="test-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">收敛判断</div>
        <div class="metric-value" id="decision-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="收敛判别法画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>级数项 a_n</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>判别量轨迹</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>关键阈值 / 参考线</span>
  </div>
`;

export function renderConvergenceTestsTemplate(config: ConvergenceTestsConfig) {
  const title = config.title?.trim() || '级数收敛判别法实验';
  const subtitle =
    config.subtitle?.trim() ||
    '把前几项的衰减速度和判别量轨迹放在同一张图里，看比值、根值或积分为什么能判断级数收敛。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定判别法，只微调参数，找出判别量跨过关键阈值时，级数判断是怎样翻转的。';
  const focus =
    config.focus?.trim() ||
    '把级数项的衰减、判别量接近的极限和“为什么判为收敛或发散”放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildConvergenceTestsTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
