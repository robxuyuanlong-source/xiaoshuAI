import { buildInteractiveShell } from './base.ts';
import { buildInverseLaplaceTemplateScript } from './inverseLaplaceTemplateScript.ts';

interface InverseLaplaceConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'complex' || value === 'repeated' ? value : 'distinct';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">分解场景</label>
        <select id="preset">
          <option value="distinct">不同实极点</option>
          <option value="repeated">重复极点</option>
          <option value="complex">共轭复极点</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>衰减率 a</span>
          <span class="slider-value" id="value-primary"></span>
        </div>
        <input id="slider-primary" max="2.2" min="0.4" step="0.05" type="range" value="1" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="secondary-label">第二极点间隔 Δ</span>
          <span class="slider-value" id="value-secondary"></span>
        </div>
        <input id="slider-secondary" max="2.5" min="0.4" step="0.05" type="range" value="1" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>观察时长 T</span>
          <span class="slider-value" id="value-horizon"></span>
        </div>
        <input id="slider-horizon" max="10" min="3" step="0.2" type="range" value="7" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前像函数</div>
        <div class="metric-value" id="image-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">部分分式 / 极点</div>
        <div class="metric-value" id="decomposition-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">时域响应直觉</div>
        <div class="metric-value" id="time-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="逆拉普拉斯画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>逆变换后的时域信号</span>
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>分项 / 包络</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>s 平面极点</span>
  </div>
`;

export function renderInverseLaplaceTemplate(config: InverseLaplaceConfig) {
  const title = config.title?.trim() || '逆拉普拉斯与部分分式实验';
  const subtitle =
    config.subtitle?.trim() ||
    '把像函数的极点和部分分式展开放回时间域，观察每个极点类型为什么会生成完全不同的时域响应。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定场景，只改衰减率 a，再比较极点离虚轴远近怎样改变时域里衰减速度；然后切换场景，看重复极点和共轭极点为什么会出现额外的 t 因子或振荡。';
  const focus =
    config.focus?.trim() ||
    '把像函数、部分分式展开、极点位置和逆变换后的时域结构放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildInverseLaplaceTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
