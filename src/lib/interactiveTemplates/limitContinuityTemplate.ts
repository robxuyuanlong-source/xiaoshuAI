import { buildInteractiveShell } from './base.ts';
import { buildLimitContinuityTemplateScript } from './limitContinuityTemplateScript.ts';

interface LimitContinuityConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'continuous' || value === 'jump' ? value : 'removable';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">场景类型</label>
        <select id="preset">
          <option value="removable">可去间断</option>
          <option value="continuous">原本连续</option>
          <option value="jump">跳跃间断</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>左右逼近距离 h</span>
          <span class="slider-value" id="value-distance"></span>
        </div>
        <input id="slider-distance" max="1.2" min="0.08" step="0.02" type="range" value="0.6" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>函数在 x = 0 的点值 f(0)</span>
          <span class="slider-value" id="value-point-value"></span>
        </div>
        <input id="slider-point-value" max="2.6" min="-0.2" step="0.05" type="range" value="2" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">左侧逼近</div>
        <div class="metric-value" id="left-limit-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">右侧逼近</div>
        <div class="metric-value" id="right-limit-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">极限与点值</div>
        <div class="metric-value" id="limit-summary-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">连续性判断</div>
        <div class="metric-value" id="verdict-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="极限连续画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>函数曲线</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>左侧逼近点</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>右侧逼近点</span>
    <span class="legend-item"><span class="legend-chip" style="background:#ffffff;border:2px solid #2457d6;"></span>极限位置</span>
    <span class="legend-item"><span class="legend-chip" style="background:#7c3aed;"></span>函数值 f(0)</span>
  </div>
`;

export function renderLimitContinuityTemplate(config: LimitContinuityConfig) {
  const title = config.title?.trim() || '极限与连续实验';
  const subtitle =
    config.subtitle?.trim() ||
    '把左右逼近点、极限位置和函数在该点的真实取值放在同一张图里看，连续性的判断会直观很多。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先把 h 缩小，再改动 f(0)，看“左右趋势相同”与“点值对不上”到底是两件什么事。';
  const focus =
    config.focus?.trim() ||
    '先分开看左极限、右极限和 f(0)，再决定是否连续，不要把“逼近趋势”和“点上取值”混为一谈。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildLimitContinuityTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
