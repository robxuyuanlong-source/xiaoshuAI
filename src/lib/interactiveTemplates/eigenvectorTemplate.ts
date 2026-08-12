import { buildInteractiveShell } from './base.ts';
import { buildEigenvectorTemplateScript } from './eigenvectorTemplateScript.ts';

interface EigenvectorConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'symmetric' || value === 'coupled' ? value : 'diagonal';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">矩阵场景</label>
        <select id="preset">
          <option value="diagonal">对角拉伸</option>
          <option value="symmetric">对称耦合</option>
          <option value="coupled">一般耦合</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>探针向量角度</span>
          <span class="slider-value" id="value-angle"></span>
        </div>
        <input id="slider-angle" max="180" min="-180" step="1" type="range" value="24" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>探针向量长度</span>
          <span class="slider-value" id="value-length"></span>
        </div>
        <input id="slider-length" max="1.8" min="0.6" step="0.05" type="range" value="1.25" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前矩阵</div>
        <div class="metric-value" id="matrix-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">特征值与特征方向</div>
        <div class="metric-value" id="eigen-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">不变方向判断</div>
        <div class="metric-value" id="alignment-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="特征值向量画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>原向量 v</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>变换后 Av</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>特征方向</span>
  </div>
`;

export function renderEigenvectorTemplate(config: EigenvectorConfig) {
  const title = config.title?.trim() || '特征值与特征向量实验';
  const subtitle =
    config.subtitle?.trim() ||
    '旋转探针向量，观察哪些方向在线性变换后会保持同一条直线，哪些方向会被扭向别处。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定矩阵，只转动探针向量，找出“方向不变但长度改变”的那几条特殊方向。';
  const focus =
    config.focus?.trim() ||
    '把特征方向、特征值带来的拉伸倍数，以及一般向量为什么不会保持同线放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildEigenvectorTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
