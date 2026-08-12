import { buildInteractiveShell } from './base.ts';
import { buildWaveEquationTemplateScript } from './waveEquationTemplateScript.ts';

interface WaveEquationConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'mixed' || value === 'pluck' ? value : 'mode';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">初始位形</label>
        <select id="preset">
          <option value="mode">单一基模</option>
          <option value="mixed">多模叠加</option>
          <option value="pluck">拨弦形状</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>波速 c</span>
          <span class="slider-value" id="value-speed"></span>
        </div>
        <input id="slider-speed" max="2.4" min="0.4" step="0.05" type="range" value="1" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>观察时间 t</span>
          <span class="slider-value" id="value-time"></span>
        </div>
        <input id="slider-time" max="1.2" min="0" step="0.02" type="range" value="0.24" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前方程与边界</div>
        <div class="metric-value" id="equation-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">主导振型</div>
        <div class="metric-value" id="mode-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">振荡直觉</div>
        <div class="metric-value" id="wave-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="波动方程画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>初始位形</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>当前位形</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>当前模态贡献</span>
  </div>
`;

export function renderWaveEquationTemplate(config: WaveEquationConfig) {
  const title = config.title?.trim() || '偏微分方程与波动方程实验';
  const subtitle =
    config.subtitle?.trim() ||
    '观察固定两端的弦怎样在不同模态之间振荡，以及为什么波动方程会保留形状的来回传播而不是把它抹平。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定初始位形，只改变时间 t，看看每个模态怎样在正负之间往复；再调大波速 c，比较整根弦完成一次往返需要多久。';
  const focus =
    config.focus?.trim() ||
    '把波动方程里的空间位形、时间振荡和模态相位如何往复切换放在同一张图里看。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildWaveEquationTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
