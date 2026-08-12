import { buildInteractiveShell } from './base.ts';
import { buildComplexRootsTemplateScript } from './complexRootsTemplateScript.ts';

interface ComplexRootsConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'rotated' || value === 'scaled' ? value : 'unit';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">目标场景</label>
        <select id="preset">
          <option value="unit">zⁿ = 1</option>
          <option value="rotated">zⁿ = e^{iφ}</option>
          <option value="scaled">zⁿ = Re^{iφ}</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>根的个数 n</span>
          <span class="slider-value" id="value-count"></span>
        </div>
        <input id="slider-count" max="10" min="2" step="1" type="range" value="4" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>目标模长 |w|</span>
          <span class="slider-value" id="value-radius"></span>
        </div>
        <input id="slider-radius" max="6" min="0.3" step="0.1" type="range" value="1" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>目标辐角 φ</span>
          <span class="slider-value" id="value-angle"></span>
        </div>
        <input id="slider-angle" max="180" min="-180" step="1" type="range" value="0" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">目标复数 w</div>
        <div class="metric-value" id="target-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">根的表达</div>
        <div class="metric-value" id="root-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">对称结构</div>
        <div class="metric-value" id="symmetry-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="复数单位根画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>目标复数 w</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>n 个根 zₖ</span>
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>根圆与角度辅助线</span>
  </div>
`;

export function renderComplexRootsTemplate(config: ComplexRootsConfig) {
  const title = config.title?.trim() || '复数单位根实验';
  const subtitle =
    config.subtitle?.trim() ||
    '观察 zⁿ = w 的 n 个根为什么会均匀分布在同一个圆上，以及目标的模长和角度怎样被“拆成”根的模长和角度。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定 n，只改变 φ，再观察所有根为什么会整体旋转 φ/n；然后再改变 |w|，看看根圆半径为什么只变成 |w|^(1/n)。';
  const focus =
    config.focus?.trim() ||
    '把目标复数 w、n 个根的等角分布，以及模长与辐角如何按 n 次根拆分放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildComplexRootsTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
