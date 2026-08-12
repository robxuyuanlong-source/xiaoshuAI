import { buildInteractiveShell } from './base.ts';
import { buildFourierSeriesTemplateScript } from './fourierSeriesTemplateScript.ts';

interface FourierSeriesConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'sawtooth' || value === 'triangle' ? value : 'square';
}

function buildControlsHtml(focus: string) {
  return `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">目标波形</label>
        <select id="preset">
          <option value="square">方波</option>
          <option value="sawtooth">锯齿波</option>
          <option value="triangle">三角波</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>保留项数 N</span>
          <span class="slider-value" id="value-terms"></span>
        </div>
        <input id="slider-terms" max="25" min="1" step="1" type="range" value="5" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>水平相位偏移</span>
          <span class="slider-value" id="value-phase"></span>
        </div>
        <input id="slider-phase" max="3.14" min="-3.14" step="0.05" type="range" value="0" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前部分和</div>
        <div class="metric-value" id="series-label"></div>
      </div>
      <div class="metric">
        <div class="metric-label">逼近误差</div>
        <div class="metric-value" id="error-label"></div>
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
  <svg id="graph" viewBox="0 0 720 420" aria-label="傅里叶级数画布"></svg>
  <div class="legend">
    <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>部分和近似</span>
    <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>目标波形</span>
    <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>跳跃/尖角位置</span>
  </div>
`;

export function renderFourierSeriesTemplate(config: FourierSeriesConfig) {
  const title = config.title?.trim() || '傅里叶级数实验';
  const subtitle =
    config.subtitle?.trim() ||
    '切换目标波形并增加部分和项数，观察“很多正弦波叠加”如何逐渐逼近周期函数。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定波形，只增加项数，看看跳跃附近为什么一直会留下小波纹。';
  const focus =
    config.focus?.trim() ||
    '把目标波形、部分和曲线和“高频项在修补什么细节”这件事放在同一张图里观察。';

  return buildInteractiveShell({
    controlsHtml: buildControlsHtml(focus),
    footerNote,
    script: buildFourierSeriesTemplateScript(focus, normalizePreset(config.preset)),
    stageHtml,
    subtitle,
    title,
  });
}
