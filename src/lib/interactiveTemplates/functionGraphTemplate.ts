import { buildInteractiveShell, toScriptValue } from './base.ts';

interface FunctionGraphConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'sine' || value === 'exponential' ? value : 'quadratic';
}

export function renderFunctionGraphTemplate(config: FunctionGraphConfig) {
  const title = config.title?.trim() || '函数图像探索器';
  const subtitle =
    config.subtitle?.trim() ||
    '拖动参数，观察函数曲线、关键点和公式如何同时变化。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：先固定 b 和 c，只改变 a，看看图像开口方向与陡峭程度如何变化。';
  const focus =
    config.focus?.trim() ||
    '把图像变化、参数含义和关键点位置放在同一张图里一起观察。';
  const initialPreset = normalizePreset(config.preset);

  const controlsHtml = `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">函数模型</label>
        <select id="preset">
          <option value="quadratic">二次函数</option>
          <option value="sine">正弦函数</option>
          <option value="exponential">指数函数</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="label-a">参数 a</span>
          <span class="slider-value" id="value-a"></span>
        </div>
        <input id="slider-a" max="3" min="-3" step="0.1" type="range" value="1.2" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="label-b">参数 b</span>
          <span class="slider-value" id="value-b"></span>
        </div>
        <input id="slider-b" max="3" min="-3" step="0.1" type="range" value="0" />
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="label-c">参数 c</span>
          <span class="slider-value" id="value-c"></span>
        </div>
        <input id="slider-c" max="3" min="-3" step="0.1" type="range" value="0" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前公式</div>
        <div class="metric-value" id="formula"></div>
      </div>
      <div class="metric">
        <div class="metric-label">关键点</div>
        <div class="metric-value" id="key-point"></div>
      </div>
      <div class="metric">
        <div class="metric-label">观察重点</div>
        <div class="metric-value" id="focus">${focus}</div>
      </div>
    </div>
  `;

  const stageHtml = `
    <h2 class="panel-title">主画布</h2>
    <svg id="graph" viewBox="0 0 720 420" aria-label="函数图像画布"></svg>
    <div class="legend">
      <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>函数曲线</span>
      <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>关键点</span>
      <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>坐标轴与刻度</span>
    </div>
  `;

  const script = `
    const presetEl = document.getElementById('preset');
    const sliderA = document.getElementById('slider-a');
    const sliderB = document.getElementById('slider-b');
    const sliderC = document.getElementById('slider-c');
    const valueA = document.getElementById('value-a');
    const valueB = document.getElementById('value-b');
    const valueC = document.getElementById('value-c');
    const labelA = document.getElementById('label-a');
    const labelB = document.getElementById('label-b');
    const labelC = document.getElementById('label-c');
    const formulaEl = document.getElementById('formula');
    const keyPointEl = document.getElementById('key-point');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const xMin = -6;
    const xMax = 6;
    const yMin = -6;
    const yMax = 6;
    const focusText = ${toScriptValue(focus)};
    const initialPreset = ${toScriptValue(initialPreset)};
    const presets = {
      quadratic: {
        defaults: { a: 1.2, b: 0, c: 0 },
        labels: ['开口系数 a', '顶点横向位移 b', '顶点纵向位移 c'],
        ranges: [[-2.5, 2.5, 0.1], [-3, 3, 0.1], [-3, 3, 0.1]],
      },
      sine: {
        defaults: { a: 1.8, b: 1.2, c: 0 },
        labels: ['振幅 a', '频率 b', '相位位移 c'],
        ranges: [[0.5, 3, 0.1], [0.5, 2.5, 0.1], [-3, 3, 0.1]],
      },
      exponential: {
        defaults: { a: 1.1, b: 0.65, c: 0 },
        labels: ['缩放系数 a', '增长速率 b', '水平位移 c'],
        ranges: [[0.4, 2.4, 0.1], [-1.2, 1.2, 0.05], [-2.5, 2.5, 0.1]],
      },
    };

    function formatNumber(value) {
      return Number(value).toFixed(2).replace(/\\.00$/, '');
    }

    function xToSvg(x) {
      return padding + ((x - xMin) / (xMax - xMin)) * (width - padding * 2);
    }

    function yToSvg(y) {
      return height - padding - ((y - yMin) / (yMax - yMin)) * (height - padding * 2);
    }

    function evaluate(preset, a, b, c, x) {
      if (preset === 'sine') {
        return a * Math.sin(b * (x - c));
      }
      if (preset === 'exponential') {
        return a * Math.exp(b * (x - c));
      }
      return a * Math.pow(x - b, 2) + c;
    }

    function getFormula(preset, a, b, c) {
      if (preset === 'sine') {
        return 'y = ' + formatNumber(a) + ' sin(' + formatNumber(b) + ' (x - ' + formatNumber(c) + '))';
      }
      if (preset === 'exponential') {
        return 'y = ' + formatNumber(a) + ' e^(' + formatNumber(b) + ' (x - ' + formatNumber(c) + '))';
      }
      return 'y = ' + formatNumber(a) + ' (x - ' + formatNumber(b) + ')^2 + ' + formatNumber(c);
    }

    function getKeyPointText(preset, a, b, c) {
      if (preset === 'sine') {
        return '相位中心 x = ' + formatNumber(c) + '，此时曲线穿过 y = 0。';
      }
      if (preset === 'exponential') {
        return '当 x = ' + formatNumber(c) + ' 时，y = ' + formatNumber(a) + '。';
      }
      return '顶点在 (' + formatNumber(b) + ', ' + formatNumber(c) + ')。';
    }

    function setSlider(slider, range, value) {
      slider.min = String(range[0]);
      slider.max = String(range[1]);
      slider.step = String(range[2]);
      slider.value = String(value);
    }

    function applyPreset(preset) {
      const spec = presets[preset];
      labelA.textContent = spec.labels[0];
      labelB.textContent = spec.labels[1];
      labelC.textContent = spec.labels[2];
      setSlider(sliderA, spec.ranges[0], spec.defaults.a);
      setSlider(sliderB, spec.ranges[1], spec.defaults.b);
      setSlider(sliderC, spec.ranges[2], spec.defaults.c);
    }

    function draw() {
      const preset = presetEl.value;
      const a = Number(sliderA.value);
      const b = Number(sliderB.value);
      const c = Number(sliderC.value);
      valueA.textContent = formatNumber(a);
      valueB.textContent = formatNumber(b);
      valueC.textContent = formatNumber(c);
      formulaEl.textContent = getFormula(preset, a, b, c);
      keyPointEl.textContent = getKeyPointText(preset, a, b, c);
      document.getElementById('focus').textContent = focusText;

      const grid = [];
      for (let x = Math.ceil(xMin); x <= xMax; x += 1) {
        const sx = xToSvg(x);
        grid.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        grid.push('<text x="' + (sx + 4) + '" y="' + (height - padding + 18) + '" fill="#62708d" font-size="11">' + x + '</text>');
      }
      for (let y = Math.ceil(yMin); y <= yMax; y += 1) {
        const sy = yToSvg(y);
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />');
        if (y !== 0) {
          grid.push('<text x="' + (padding - 26) + '" y="' + (sy + 4) + '" fill="#62708d" font-size="11">' + y + '</text>');
        }
      }

      const axis = [
        '<line x1="' + xToSvg(0) + '" x2="' + xToSvg(0) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#0f9d7a" stroke-width="1.6" />',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#0f9d7a" stroke-width="1.6" />',
      ];

      const points = [];
      for (let step = 0; step <= 180; step += 1) {
        const x = xMin + ((xMax - xMin) * step) / 180;
        const y = Math.max(yMin, Math.min(yMax, evaluate(preset, a, b, c, x)));
        points.push((step === 0 ? 'M' : 'L') + ' ' + xToSvg(x) + ' ' + yToSvg(y));
      }

      let keyX = 0;
      let keyY = evaluate(preset, a, b, c, 0);
      if (preset === 'quadratic') {
        keyX = b;
        keyY = c;
      } else if (preset === 'sine') {
        keyX = c;
        keyY = 0;
      } else {
        keyX = c;
      }

      graph.innerHTML = [
        '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />',
        ...grid,
        ...axis,
        '<path d="' + points.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />',
        '<circle cx="' + xToSvg(keyX) + '" cy="' + yToSvg(Math.max(yMin, Math.min(yMax, keyY))) + '" r="7" fill="#d97706" />',
        '<text x="' + (xToSvg(keyX) + 12) + '" y="' + (yToSvg(Math.max(yMin, Math.min(yMax, keyY))) - 10) + '" fill="#d97706" font-size="13" font-weight="700">关键点</text>',
      ].join('');
    }

    presetEl.value = initialPreset;
    applyPreset(initialPreset);
    draw();
    presetEl.addEventListener('change', () => {
      applyPreset(presetEl.value);
      draw();
    });
    [sliderA, sliderB, sliderC].forEach((slider) => slider.addEventListener('input', draw));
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
