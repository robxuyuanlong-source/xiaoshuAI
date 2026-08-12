import { buildInteractiveShell, toScriptValue } from './base.ts';

interface DerivativeTemplateConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'cubic' || value === 'sine' ? value : 'quadratic';
}

export function renderDerivativeTangentTemplate(config: DerivativeTemplateConfig) {
  const title = config.title?.trim() || '导数与切线实验';
  const subtitle =
    config.subtitle?.trim() ||
    '拖动观察点和 secant 间隔 h，比较割线斜率与切线斜率如何逐渐靠近。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：让 h 逐渐逼近 0，再看割线和切线的斜率读数会不会稳定到同一个值。';
  const focus =
    config.focus?.trim() ||
    '把“局部变化趋势”同时放在图像、割线、切线和斜率数字上一起看。';
  const initialPreset = normalizePreset(config.preset);

  const controlsHtml = `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">函数模型</label>
        <select id="preset">
          <option value="quadratic">二次函数</option>
          <option value="cubic">三次函数</option>
          <option value="sine">正弦函数</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>观察点 x0</span>
          <span class="slider-value" id="value-x0"></span>
        </div>
        <input id="slider-x0" max="3.6" min="-3.6" step="0.1" type="range" value="0.8" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span>割线间隔 h</span>
          <span class="slider-value" id="value-h"></span>
        </div>
        <input id="slider-h" max="2.4" min="0.1" step="0.05" type="range" value="1.2" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">函数与当前点</div>
        <div class="metric-value" id="formula"></div>
      </div>
      <div class="metric">
        <div class="metric-label">切线斜率</div>
        <div class="metric-value" id="tangent-slope"></div>
      </div>
      <div class="metric">
        <div class="metric-label">割线斜率</div>
        <div class="metric-value" id="secant-slope"></div>
      </div>
      <div class="metric">
        <div class="metric-label">观察重点</div>
        <div class="metric-value" id="focus">${focus}</div>
      </div>
    </div>
  `;

  const stageHtml = `
    <h2 class="panel-title">主画布</h2>
    <svg id="graph" viewBox="0 0 720 420" aria-label="导数与切线画布"></svg>
    <div class="legend">
      <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>函数曲线</span>
      <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>切线</span>
      <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>割线</span>
    </div>
  `;

  const script = `
    const presetEl = document.getElementById('preset');
    const x0El = document.getElementById('slider-x0');
    const hEl = document.getElementById('slider-h');
    const x0Value = document.getElementById('value-x0');
    const hValue = document.getElementById('value-h');
    const formulaEl = document.getElementById('formula');
    const tangentSlopeEl = document.getElementById('tangent-slope');
    const secantSlopeEl = document.getElementById('secant-slope');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const xMin = -5;
    const xMax = 5;
    const yMin = -6;
    const yMax = 6;
    const focusText = ${toScriptValue(focus)};
    const initialPreset = ${toScriptValue(initialPreset)};

    function formatNumber(value) {
      return Number(value).toFixed(2).replace(/\\.00$/, '');
    }

    function xToSvg(x) {
      return padding + ((x - xMin) / (xMax - xMin)) * (width - padding * 2);
    }

    function yToSvg(y) {
      return height - padding - ((y - yMin) / (yMax - yMin)) * (height - padding * 2);
    }

    function evaluate(preset, x) {
      if (preset === 'cubic') {
        return 0.16 * Math.pow(x, 3) - 1.2 * x;
      }
      if (preset === 'sine') {
        return 2.1 * Math.sin(1.1 * x);
      }
      return 0.55 * Math.pow(x - 0.8, 2) - 2.1;
    }

    function derivative(preset, x) {
      if (preset === 'cubic') {
        return 0.48 * Math.pow(x, 2) - 1.2;
      }
      if (preset === 'sine') {
        return 2.31 * Math.cos(1.1 * x);
      }
      return 1.1 * (x - 0.8);
    }

    function formulaLabel(preset) {
      if (preset === 'cubic') {
        return 'f(x) = 0.16x^3 - 1.2x';
      }
      if (preset === 'sine') {
        return 'f(x) = 2.1 sin(1.1x)';
      }
      return 'f(x) = 0.55(x - 0.8)^2 - 2.1';
    }

    function linePath(m, x1, y1) {
      const leftX = xMin;
      const rightX = xMax;
      const leftY = y1 + m * (leftX - x1);
      const rightY = y1 + m * (rightX - x1);
      return 'M ' + xToSvg(leftX) + ' ' + yToSvg(leftY) + ' L ' + xToSvg(rightX) + ' ' + yToSvg(rightY);
    }

    function buildGrid() {
      const grid = [];
      for (let x = Math.ceil(xMin); x <= xMax; x += 1) {
        const sx = xToSvg(x);
        grid.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      for (let y = Math.ceil(yMin); y <= yMax; y += 1) {
        const sy = yToSvg(y);
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />');
      }
      grid.push('<line x1="' + xToSvg(0) + '" x2="' + xToSvg(0) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.5" />');
      grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#6d7da6" stroke-width="1.5" />');
      return grid.join('');
    }

    function draw() {
      const preset = presetEl.value;
      const x0 = Number(x0El.value);
      const h = Number(hEl.value);
      const x1 = Math.max(xMin, Math.min(xMax, x0 + h));
      const y0 = evaluate(preset, x0);
      const y1 = evaluate(preset, x1);
      const tangentSlope = derivative(preset, x0);
      const secantSlope = (y1 - y0) / (x1 - x0 || 1);
      x0Value.textContent = formatNumber(x0);
      hValue.textContent = formatNumber(x1 - x0);
      formulaEl.textContent = formulaLabel(preset) + '，当前点 P(' + formatNumber(x0) + ', ' + formatNumber(y0) + ')';
      tangentSlopeEl.textContent = 'f\\'(x0) ≈ ' + formatNumber(tangentSlope);
      secantSlopeEl.textContent = 'Δy / Δx ≈ ' + formatNumber(secantSlope);
      document.getElementById('focus').textContent = focusText;

      const points = [];
      for (let step = 0; step <= 200; step += 1) {
        const x = xMin + ((xMax - xMin) * step) / 200;
        const y = evaluate(preset, x);
        points.push((step === 0 ? 'M' : 'L') + ' ' + xToSvg(x) + ' ' + yToSvg(y));
      }

      graph.innerHTML = [
        '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />',
        buildGrid(),
        '<path d="' + points.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />',
        '<path d="' + linePath(secantSlope, x0, y0) + '" fill="none" stroke="#0f9d7a" stroke-width="3" stroke-dasharray="10 8" />',
        '<path d="' + linePath(tangentSlope, x0, y0) + '" fill="none" stroke="#d97706" stroke-width="3.2" />',
        '<circle cx="' + xToSvg(x0) + '" cy="' + yToSvg(y0) + '" r="7" fill="#d97706" />',
        '<circle cx="' + xToSvg(x1) + '" cy="' + yToSvg(y1) + '" r="6" fill="#0f9d7a" />',
        '<text x="' + (xToSvg(x0) + 10) + '" y="' + (yToSvg(y0) - 12) + '" fill="#d97706" font-size="13" font-weight="700">P</text>',
        '<text x="' + (xToSvg(x1) + 10) + '" y="' + (yToSvg(y1) - 12) + '" fill="#0f9d7a" font-size="13" font-weight="700">Q</text>',
      ].join('');
    }

    presetEl.value = initialPreset;
    draw();
    presetEl.addEventListener('change', draw);
    x0El.addEventListener('input', draw);
    hEl.addEventListener('input', draw);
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
