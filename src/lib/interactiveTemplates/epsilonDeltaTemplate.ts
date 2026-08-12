import { buildInteractiveShell } from './base.ts';
import { buildEpsilonDeltaTemplateScript } from './epsilonDeltaTemplateScript.ts';

interface EpsilonDeltaConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'absolute' || value === 'sine' ? value : 'quadratic';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">目标函数</label>
        <select id="preset">
          <option value="quadratic">f(x) = x^2</option>
          <option value="absolute">f(x) = |x|</option>
          <option value="sine">f(x) = sin(2x)</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>epsilon 宽度</span>
          <span class="slider-value" id="value-epsilon"></span>
        </div>
        <input id="slider-epsilon" max="0.9" min="0.08" step="0.02" type="range" value="0.3" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>delta 半径</span>
          <span class="slider-value" id="value-delta"></span>
        </div>
        <input id="slider-delta" max="1.1" min="0.05" step="0.01" type="range" value="0.4" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前命题</div>
        <div class="metric-value" id="statement-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">邻域内最大偏差</div>
        <div class="metric-value" id="max-gap-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">当前判断</div>
        <div class="metric-value" id="verdict-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">delta 调整建议</div>
        <div class="metric-value" id="delta-hint-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="epsilon-delta 画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:rgba(15,157,122,0.16);border:1px solid rgba(15,157,122,0.35);"></span>epsilon 带</span>
    <span class="legend-item"><span class="legend-chip" style="background:rgba(36,87,214,0.12);border:1px solid rgba(36,87,214,0.35);"></span>delta 邻域</span>
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>函数曲线</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>x = ±delta 的像</span>
  </div>
`;

export function renderEpsilonDeltaTemplate(config: EpsilonDeltaConfig) {
  const title = config.title?.trim() || 'epsilon-delta 直觉实验';
  const subtitle =
    config.subtitle?.trim() ||
    '先固定 epsilon，再试着把 delta 调到足够小，观察“横向邻域”怎样把函数值压进“纵向带状区域”。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先缩小 epsilon，再尝试寻找新的 delta；注意证明里真正要保证的是整个 delta 邻域都落进 epsilon 带。';
  const focus =
    config.focus?.trim() ||
    '把“x 离 a 很近”与“f(x) 离 L 很近”同时画出来，体会 epsilon-delta 证明是在匹配两个邻域。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildEpsilonDeltaTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
