import { buildInteractiveShell, toScriptValue } from './base.ts';

interface IntegralTemplateConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'sine' || value === 'linear' ? value : 'quadratic';
}

export function renderIntegralAreaTemplate(config: IntegralTemplateConfig) {
  const title = config.title?.trim() || '积分面积累积实验';
  const subtitle =
    config.subtitle?.trim() ||
    '调节积分上限和分割数量，观察面积填充、黎曼矩形和面积近似值如何一起变化。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定函数模型，只增加分割数量，看看黎曼和是否会越来越接近稳定值。';
  const focus =
    config.focus?.trim() ||
    '把“曲线下的连续面积”与“很多小矩形的和”放在同一张图里比较。';
  const initialPreset = normalizePreset(config.preset);

  const controlsHtml = `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">函数模型</label>
        <select id="preset">
          <option value="quadratic">二次函数</option>
          <option value="linear">线性函数</option>
          <option value="sine">正弦函数</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>积分上限 b</span>
          <span class="slider-value" id="value-upper"></span>
        </div>
        <input id="slider-upper" max="5.8" min="0.8" step="0.1" type="range" value="4.2" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>分割数量 n</span>
          <span class="slider-value" id="value-steps"></span>
        </div>
        <input id="slider-steps" max="24" min="3" step="1" type="range" value="8" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前函数</div>
        <div class="metric-value" id="formula"></div>
      </div>
      <div class="metric">
        <div class="metric-label">黎曼和</div>
        <div class="metric-value" id="riemann"></div>
      </div>
      <div class="metric">
        <div class="metric-label">参考面积</div>
        <div class="metric-value" id="reference"></div>
      </div>
      <div class="metric">
        <div class="metric-label">观察重点</div>
        <div class="metric-value" id="focus">${focus}</div>
      </div>
    </div>
  `;

  const stageHtml = `
    <h2 class="panel-title">主画布</h2>
    <svg id="graph" viewBox="0 0 720 420" aria-label="积分面积画布"></svg>
    <div class="legend">
      <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>函数曲线</span>
      <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>面积填充</span>
      <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>黎曼矩形</span>
    </div>
  `;

  const script = `
    const presetEl = document.getElementById('preset');
    const upperEl = document.getElementById('slider-upper');
    const stepsEl = document.getElementById('slider-steps');
    const upperValue = document.getElementById('value-upper');
    const stepsValue = document.getElementById('value-steps');
    const formulaEl = document.getElementById('formula');
    const riemannEl = document.getElementById('riemann');
    const referenceEl = document.getElementById('reference');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const xMin = 0;
    const xMax = 6;
    const yMin = -3;
    const yMax = 6;
    const focusText = ${toScriptValue(focus)};
    const initialPreset = ${toScriptValue(initialPreset)};

    function formatNumber(value) {
      return Number(value).toFixed(3).replace(/0+$/, '').replace(/\\.$/, '');
    }

    function xToSvg(x) {
      return padding + ((x - xMin) / (xMax - xMin)) * (width - padding * 2);
    }

    function yToSvg(y) {
      return height - padding - ((y - yMin) / (yMax - yMin)) * (height - padding * 2);
    }

    function evaluate(preset, x) {
      if (preset === 'linear') {
        return 0.75 * x + 0.6;
      }
      if (preset === 'sine') {
        return 1.7 * Math.sin(1.25 * x);
      }
      return 0.16 * Math.pow(x - 2.2, 2) + 0.4;
    }

    function formulaLabel(preset) {
      if (preset === 'linear') {
        return 'f(x) = 0.75x + 0.6';
      }
      if (preset === 'sine') {
        return 'f(x) = 1.7 sin(1.25x)';
      }
      return 'f(x) = 0.16(x - 2.2)^2 + 0.4';
    }

    function buildGrid() {
      const grid = [];
      for (let x = 0; x <= xMax; x += 1) {
        const sx = xToSvg(x);
        grid.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      for (let y = Math.ceil(yMin); y <= yMax; y += 1) {
        const sy = yToSvg(y);
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />');
      }
      grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#6d7da6" stroke-width="1.5" />');
      grid.push('<line x1="' + xToSvg(0) + '" x2="' + xToSvg(0) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.5" />');
      return grid.join('');
    }

    function draw() {
      const preset = presetEl.value;
      const upper = Number(upperEl.value);
      const steps = Number(stepsEl.value);
      const dx = upper / steps;
      upperValue.textContent = formatNumber(upper);
      stepsValue.textContent = String(steps);
      formulaEl.textContent = formulaLabel(preset);
      document.getElementById('focus').textContent = focusText;

      const curvePoints = [];
      for (let step = 0; step <= 220; step += 1) {
        const x = xMin + ((xMax - xMin) * step) / 220;
        const y = evaluate(preset, x);
        curvePoints.push((step === 0 ? 'M' : 'L') + ' ' + xToSvg(x) + ' ' + yToSvg(y));
      }

      const fillPoints = ['M ' + xToSvg(0) + ' ' + yToSvg(0)];
      for (let step = 0; step <= 140; step += 1) {
        const x = (upper * step) / 140;
        fillPoints.push('L ' + xToSvg(x) + ' ' + yToSvg(evaluate(preset, x)));
      }
      fillPoints.push('L ' + xToSvg(upper) + ' ' + yToSvg(0));
      fillPoints.push('Z');

      let riemann = 0;
      let reference = 0;
      const rectangles = [];
      for (let index = 0; index < steps; index += 1) {
        const left = index * dx;
        const sample = left + dx / 2;
        const heightValue = evaluate(preset, sample);
        riemann += heightValue * dx;
        const rectY = Math.min(yToSvg(0), yToSvg(heightValue));
        const rectHeight = Math.abs(yToSvg(heightValue) - yToSvg(0));
        rectangles.push(
          '<rect x="' + xToSvg(left) + '" y="' + rectY + '" width="' + (xToSvg(left + dx) - xToSvg(left)) + '" height="' + rectHeight + '" fill="rgba(15,157,122,0.14)" stroke="rgba(15,157,122,0.42)" />',
        );
      }

      const sampleCount = 240;
      for (let index = 0; index < sampleCount; index += 1) {
        const x = (upper * index) / sampleCount;
        reference += evaluate(preset, x) * (upper / sampleCount);
      }

      riemannEl.textContent = '约 ' + formatNumber(riemann);
      referenceEl.textContent = '约 ' + formatNumber(reference);

      graph.innerHTML = [
        '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />',
        buildGrid(),
        '<path d="' + fillPoints.join(' ') + '" fill="rgba(217,119,6,0.16)" stroke="none" />',
        ...rectangles,
        '<path d="' + curvePoints.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />',
        '<line x1="' + xToSvg(upper) + '" x2="' + xToSvg(upper) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(evaluate(preset, upper)) + '" stroke="#d97706" stroke-width="2.5" stroke-dasharray="8 6" />',
      ].join('');
    }

    presetEl.value = initialPreset;
    draw();
    presetEl.addEventListener('change', draw);
    upperEl.addEventListener('input', draw);
    stepsEl.addEventListener('input', draw);
  `;

  return buildInteractiveShell({
    controlsHtml,
    footerNote,
    script,
    stageHtml,
    subtitle,
    title,
  });
}
