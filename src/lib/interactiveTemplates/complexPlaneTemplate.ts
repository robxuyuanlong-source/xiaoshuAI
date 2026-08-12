import { buildInteractiveShell } from './base.ts';
import { buildComplexPlaneTemplateScript } from './complexPlaneTemplateScript.ts';

interface ComplexPlaneConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'multiply-i' || value === 'square' ? value : 'polar';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">观察模式</label>
        <select id="preset">
          <option value="polar">极坐标表达</option>
          <option value="multiply-i">乘以 i</option>
          <option value="square">平方 z²</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>模长 r</span>
          <span class="slider-value" id="value-radius"></span>
        </div>
        <input id="slider-radius" max="2.2" min="0.4" step="0.05" type="range" value="1.35" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>辐角 θ</span>
          <span class="slider-value" id="value-angle"></span>
        </div>
        <input id="slider-angle" max="180" min="-180" step="1" type="range" value="38" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">直角坐标表达</div>
        <div class="metric-value" id="cartesian-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">极坐标表达</div>
        <div class="metric-value" id="polar-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">变换结果</div>
        <div class="metric-value" id="transform-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="复数平面画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>原复数 z</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>变换后 w</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>模长 / 角度辅助线</span>
  </div>
`;

export function renderComplexPlaneTemplate(config: ComplexPlaneConfig) {
  const title = config.title?.trim() || '复数平面与极坐标实验';
  const subtitle =
    config.subtitle?.trim() ||
    '拖动模长和辐角，观察复数在直角坐标与极坐标之间如何对应，以及乘法为什么会带来旋转与缩放。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定模长，只改变辐角，再切换“乘以 i”或“平方”，比较角度和模长是怎样一起变化的。';
  const focus =
    config.focus?.trim() ||
    '把复数的位置、模长、辐角和乘法带来的旋转 / 缩放放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildComplexPlaneTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
