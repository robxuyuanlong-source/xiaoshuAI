import { buildInteractiveShell, toScriptValue } from './base.ts';

interface VectorTransformConfig {
  focus?: string;
  observationPrompt?: string;
  preset?: string;
  subtitle?: string;
  title?: string;
}

function normalizePreset(value: string | undefined) {
  return value === 'shear' || value === 'scale' ? value : 'rotation';
}

export function renderVectorTransformTemplate(config: VectorTransformConfig) {
  const title = config.title?.trim() || '向量与线性变换实验';
  const subtitle =
    config.subtitle?.trim() ||
    '观察矩阵参数变化时，原向量、基向量和单位正方形如何一起被拉伸、旋转或剪切。';
  const footerNote =
    config.observationPrompt?.trim() ||
    '观察任务：切换不同变换，再比较基向量方向和单位正方形面积的变化。';
  const focus =
    config.focus?.trim() ||
    '把“矩阵作用在向量上”同时映射成箭头、基向量和单位正方形的变化。';
  const initialPreset = normalizePreset(config.preset);

  const controlsHtml = `
    <h2 class="panel-title">控制台</h2>
    <div class="control-stack">
      <div class="field">
        <label for="preset">变换类型</label>
        <select id="preset">
          <option value="rotation">旋转</option>
          <option value="shear">剪切</option>
          <option value="scale">缩放</option>
        </select>
      </div>
      <div class="slider-row">
        <div class="slider-header">
          <span id="parameter-label">参数</span>
          <span class="slider-value" id="parameter-value"></span>
        </div>
        <input id="slider-parameter" max="1.4" min="-1.4" step="0.05" type="range" value="0.6" />
      </div>
    </div>
    <h2 class="panel-title" style="margin-top:18px;">观察面板</h2>
    <div class="metric-stack">
      <div class="metric">
        <div class="metric-label">当前矩阵</div>
        <div class="metric-value" id="matrix"></div>
      </div>
      <div class="metric">
        <div class="metric-label">变换后向量</div>
        <div class="metric-value" id="vector"></div>
      </div>
      <div class="metric">
        <div class="metric-label">行列式</div>
        <div class="metric-value" id="determinant"></div>
      </div>
      <div class="metric">
        <div class="metric-label">观察重点</div>
        <div class="metric-value" id="focus">${focus}</div>
      </div>
    </div>
  `;

  const stageHtml = `
    <h2 class="panel-title">主画布</h2>
    <svg id="graph" viewBox="0 0 720 420" aria-label="向量变换画布"></svg>
    <div class="legend">
      <span class="legend-item"><span class="legend-chip" style="background:#2457d6;"></span>原向量与原方格</span>
      <span class="legend-item"><span class="legend-chip" style="background:#d97706;"></span>变换后向量与方格</span>
      <span class="legend-item"><span class="legend-chip" style="background:#0f9d7a;"></span>基向量</span>
    </div>
  `;

  const script = `
    const presetEl = document.getElementById('preset');
    const parameterEl = document.getElementById('slider-parameter');
    const parameterLabel = document.getElementById('parameter-label');
    const parameterValue = document.getElementById('parameter-value');
    const matrixEl = document.getElementById('matrix');
    const vectorEl = document.getElementById('vector');
    const determinantEl = document.getElementById('determinant');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const xMin = -4;
    const xMax = 4;
    const yMin = -3.5;
    const yMax = 3.5;
    const baseVector = [2.1, 1.2];
    const focusText = ${toScriptValue(focus)};
    const initialPreset = ${toScriptValue(initialPreset)};

    function xToSvg(x) {
      return padding + ((x - xMin) / (xMax - xMin)) * (width - padding * 2);
    }

    function yToSvg(y) {
      return height - padding - ((y - yMin) / (yMax - yMin)) * (height - padding * 2);
    }

    function formatNumber(value) {
      return Number(value).toFixed(2).replace(/\\.00$/, '');
    }

    function getMatrix(mode, value) {
      if (mode === 'shear') {
        return [[1, value], [0, 1]];
      }
      if (mode === 'scale') {
        return [[1 + value, 0], [0, 1 - value * 0.45]];
      }
      const angle = value;
      return [
        [Math.cos(angle), -Math.sin(angle)],
        [Math.sin(angle), Math.cos(angle)],
      ];
    }

    function multiply(matrix, vector) {
      return [
        matrix[0][0] * vector[0] + matrix[0][1] * vector[1],
        matrix[1][0] * vector[0] + matrix[1][1] * vector[1],
      ];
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

    function arrow(x, y, color, label) {
      return [
        '<line x1="' + xToSvg(0) + '" y1="' + yToSvg(0) + '" x2="' + xToSvg(x) + '" y2="' + yToSvg(y) + '" stroke="' + color + '" stroke-width="4" />',
        '<circle cx="' + xToSvg(x) + '" cy="' + yToSvg(y) + '" r="6" fill="' + color + '" />',
        '<text x="' + (xToSvg(x) + 10) + '" y="' + (yToSvg(y) - 10) + '" fill="' + color + '" font-size="13" font-weight="700">' + label + '</text>',
      ].join('');
    }

    function polygon(points, fill, stroke) {
      return '<polygon points="' + points.map((point) => xToSvg(point[0]) + ',' + yToSvg(point[1])).join(' ') + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.2" />';
    }

    function draw() {
      const mode = presetEl.value;
      const parameter = Number(parameterEl.value);
      const matrix = getMatrix(mode, parameter);
      const e1 = multiply(matrix, [1, 0]);
      const e2 = multiply(matrix, [0, 1]);
      const vector = multiply(matrix, baseVector);
      const det = matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];

      parameterValue.textContent = mode === 'rotation' ? formatNumber(parameter) + ' rad' : formatNumber(parameter);
      parameterLabel.textContent = mode === 'rotation' ? '旋转角度' : mode === 'shear' ? '剪切系数' : '缩放参数';
      matrixEl.textContent =
        '[[' + formatNumber(matrix[0][0]) + ', ' + formatNumber(matrix[0][1]) + '], [' +
        formatNumber(matrix[1][0]) + ', ' + formatNumber(matrix[1][1]) + ']]';
      vectorEl.textContent = '[' + formatNumber(vector[0]) + ', ' + formatNumber(vector[1]) + ']';
      determinantEl.textContent = formatNumber(det);
      document.getElementById('focus').textContent = focusText;

      const transformedSquare = [[0, 0], e1, [e1[0] + e2[0], e1[1] + e2[1]], e2];
      const originalSquare = [[0, 0], [1, 0], [1, 1], [0, 1]];

      graph.innerHTML = [
        '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />',
        buildGrid(),
        polygon(originalSquare, 'rgba(36,87,214,0.12)', 'rgba(36,87,214,0.35)'),
        polygon(transformedSquare, 'rgba(217,119,6,0.16)', 'rgba(217,119,6,0.45)'),
        arrow(baseVector[0], baseVector[1], '#2457d6', 'v'),
        arrow(vector[0], vector[1], '#d97706', 'Av'),
        arrow(e1[0], e1[1], '#0f9d7a', 'Ae1'),
        arrow(e2[0], e2[1], '#0f9d7a', 'Ae2'),
      ].join('');
    }

    presetEl.value = initialPreset;
    if (initialPreset === 'rotation') {
      parameterEl.min = '-1.57';
      parameterEl.max = '1.57';
      parameterEl.step = '0.05';
      parameterEl.value = '0.6';
    }

    presetEl.addEventListener('change', () => {
      if (presetEl.value === 'rotation') {
        parameterEl.min = '-1.57';
        parameterEl.max = '1.57';
        parameterEl.step = '0.05';
        parameterEl.value = '0.6';
      } else if (presetEl.value === 'shear') {
        parameterEl.min = '-1.4';
        parameterEl.max = '1.4';
        parameterEl.step = '0.05';
        parameterEl.value = '0.8';
      } else {
        parameterEl.min = '-0.8';
        parameterEl.max = '1.2';
        parameterEl.step = '0.05';
        parameterEl.value = '0.35';
      }
      draw();
    });
    parameterEl.addEventListener('input', draw);
    draw();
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
