import { buildInteractiveShell } from './base.ts';
import { buildConicSectionsTemplateScript } from './conicSectionsTemplateScript.ts';

interface ConicSectionsConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'ellipse' || value === 'hyperbola' ? value : 'parabola';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">圆锥曲线类型</label>
        <select id="preset">
          <option value="parabola">抛物线</option>
          <option value="ellipse">椭圆</option>
          <option value="hyperbola">双曲线</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="label-a">参数 p</span>
          <span class="slider-value" id="value-a"></span>
        </div>
        <input id="slider-a" max="2.2" min="0.6" step="0.05" type="range" value="1.1" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="label-b">位移 h</span>
          <span class="slider-value" id="value-b"></span>
        </div>
        <input id="slider-b" max="1.6" min="-1.6" step="0.05" type="range" value="0" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前方程</div>
        <div class="metric-value" id="equation-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">焦点 / 准线</div>
        <div class="metric-value" id="focus-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">离心率</div>
        <div class="metric-value" id="eccentricity-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="圆锥曲线画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>圆锥曲线</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>焦点</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>准线 / 参考轴</span>
  </div>
`;

export function renderConicSectionsTemplate(config: ConicSectionsConfig) {
  const title = config.title?.trim() || '圆锥曲线实验';
  const subtitle =
    config.subtitle?.trim() ||
    '切换抛物线、椭圆、双曲线并调节参数，观察焦点、准线和离心率如何共同决定曲线形状。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定曲线类型，只改变参数，看看焦点距离变化时曲线会变宽、变扁还是变开。';
  const focus =
    config.focus?.trim() ||
    '把方程参数、焦点位置和曲线几何形状放在同一张坐标图上一起看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildConicSectionsTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
