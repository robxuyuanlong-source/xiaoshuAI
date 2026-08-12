import { buildInteractiveShell } from './base.ts';
import { buildTriangleGeometryTemplateScript } from './triangleGeometryTemplateScript.ts';

interface TriangleGeometryConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'altitude' || value === 'angle-bisector' ? value : 'median';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">几何构造</label>
        <select id="preset">
          <option value="median">三条中线</option>
          <option value="altitude">三条高线</option>
          <option value="angle-bisector">三条角平分线</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>顶点 A 的横向位置</span>
          <span class="slider-value" id="value-apex-x"></span>
        </div>
        <input id="slider-apex-x" max="1.2" min="-1.2" step="0.05" type="range" value="0" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>顶点 A 的高度</span>
          <span class="slider-value" id="value-apex-y"></span>
        </div>
        <input id="slider-apex-y" max="2.8" min="0.9" step="0.05" type="range" value="2.1" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">三角形类型</div>
        <div class="metric-value" id="type-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">交点与性质</div>
        <div class="metric-value" id="center-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">面积与周长</div>
        <div class="metric-value" id="measure-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="三角形几何画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>三角形边</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>当前几何构造</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>交点与辅助点</span>
  </div>
`;

export function renderTriangleGeometryTemplate(config: TriangleGeometryConfig) {
  const title = config.title?.trim() || '三角形几何实验';
  const subtitle =
    config.subtitle?.trim() ||
    '拖动顶点 A 并切换中线、高线、角平分线，观察三条线为什么总会交于同一个关键点。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定一种构造，只移动顶点 A，看看交点是否始终留在三角形内部。';
  const focus =
    config.focus?.trim() ||
    '把三角形形状变化、特殊线构造和关键交点性质放在同一张图里一起看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildTriangleGeometryTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
