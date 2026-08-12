import { toScriptValue } from './base.ts';

export function buildDirectionFieldTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const y0El = document.getElementById('slider-y0');
    const stepEl = document.getElementById('slider-step');
    const y0ValueEl = document.getElementById('value-y0');
    const stepValueEl = document.getElementById('value-step');
    const equationLabelEl = document.getElementById('equation-label');
    const slopeLabelEl = document.getElementById('slope-label');
    const trendLabelEl = document.getElementById('trend-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const xMin = -3.6;
    const xMax = 3.6;
    const yMin = -2.8;
    const yMax = 2.8;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const presets = {
      linear: {
        description: '斜率由 x 和 y 的差决定：当 y 比 x 大时往下走，反过来就往上走。',
        equation: "y' = x - y",
        fn: (x, y) => x - y,
        trend: (slope, y0) =>
          '在 x = 0, y = ' +
          formatNumber(y0) +
          ' 附近，局部斜率约为 ' +
          formatNumber(slope) +
          '。解会朝着直线 y = x 的方向逐步贴近。',
      },
      logistic: {
        description: '这是一个典型的增长-抑制模型：0 < y < 1 时向上增长，y > 1 时又会被拉回去。',
        equation: "y' = y(1 - y)",
        fn: (_x, y) => y * (1 - y),
        trend: (slope, y0) =>
          '当前斜率约为 ' +
          formatNumber(slope) +
          '。当初值落在 0 和 1 之间时解会往平衡态 y = 1 靠近；过高时会被压回去。',
      },
      forcing: {
        description: '这个场景同时受外部驱动 sin(x) 和阻尼 -0.6y 影响，所以斜率会随着位置来回变化。',
        equation: "y' = sin(x) - 0.6y",
        fn: (x, y) => Math.sin(x) - 0.6 * y,
        trend: (slope, y0) =>
          '当前斜率约为 ' +
          formatNumber(slope) +
          '。解会一边受正弦驱动上下摆动，一边被阻尼项缓慢拉回中间区域。',
      },
    };

    function formatNumber(value, digits = 2) {
      return Number(value).toFixed(digits).replace(/\\.?0+$/, '');
    }
    function xToSvg(x) {
      return padding + ((x - xMin) / (xMax - xMin)) * (width - padding * 2);
    }
    function yToSvg(y) {
      return height - padding - ((y - yMin) / (yMax - yMin)) * (height - padding * 2);
    }
    function buildGrid() {
      const lines = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      for (let x = -3; x <= 3; x += 1) {
        lines.push('<line x1="' + xToSvg(x) + '" x2="' + xToSvg(x) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      for (let y = -2; y <= 2; y += 1) {
        lines.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(y) + '" y2="' + yToSvg(y) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      lines.push('<line x1="' + xToSvg(0) + '" x2="' + xToSvg(0) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.3" />');
      lines.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#6d7da6" stroke-width="1.3" />');
      return lines.join('');
    }
    function segment(x, y, slope) {
      const theta = Math.atan(slope);
      const dx = 0.16 * Math.cos(theta);
      const dy = 0.16 * Math.sin(theta);
      return '<line x1="' + xToSvg(x - dx) + '" y1="' + yToSvg(y - dy) + '" x2="' + xToSvg(x + dx) + '" y2="' + yToSvg(y + dy) + '" stroke="rgba(36,87,214,0.72)" stroke-width="2.2" stroke-linecap="round" />';
    }
    function eulerPath(fn, y0, h, direction) {
      const points = [{ x: 0, y: y0 }];
      const maxSteps = Math.max(8, Math.floor((direction > 0 ? xMax : -xMin) / h));
      let x = 0;
      let y = y0;
      for (let step = 0; step < maxSteps; step += 1) {
        const slope = fn(x, y);
        x += direction * h;
        y += direction * h * slope;
        if (x < xMin - 0.02 || x > xMax + 0.02 || y < yMin - 0.3 || y > yMax + 0.3) {
          break;
        }
        points.push({ x, y });
      }
      return points;
    }
    function buildPath(points) {
      return points
        .map((point, index) => (index === 0 ? 'M' : 'L') + ' ' + xToSvg(point.x) + ' ' + yToSvg(point.y))
        .join(' ');
    }
    function draw() {
      const preset = presets[presetEl.value];
      const y0 = Number(y0El.value);
      const h = Number(stepEl.value);
      const slopeAtInitial = preset.fn(0, y0);
      const left = eulerPath(preset.fn, y0, h, -1).reverse();
      const right = eulerPath(preset.fn, y0, h, 1);
      const pathPoints = left.concat(right.slice(1));
      const field = [];
      for (let x = -3; x <= 3; x += 0.6) {
        for (let y = -2.4; y <= 2.4; y += 0.6) {
          field.push(segment(x, y, preset.fn(x, y)));
        }
      }

      y0ValueEl.textContent = formatNumber(y0);
      stepValueEl.textContent = formatNumber(h);
      equationLabelEl.textContent =
        preset.equation + '，并设置初值 y(0) ≈ ' + formatNumber(y0) + '。';
      slopeLabelEl.textContent =
        '在初值点附近，y\' ≈ ' + formatNumber(slopeAtInitial) + '；Euler 每一步按 h ≈ ' + formatNumber(h) + ' 沿当前短线方向前进。';
      trendLabelEl.textContent = preset.trend(slopeAtInitial, y0) + ' ' + preset.description;
      focusEl.textContent = focusText;

      graph.innerHTML = [
        buildGrid(),
        ...field,
        '<path d="' + buildPath(pathPoints) + '" fill="none" stroke="#d97706" stroke-width="3.5" stroke-linecap="round" />',
        '<circle cx="' + xToSvg(0) + '" cy="' + yToSvg(y0) + '" r="7" fill="#0f9d7a" />',
        '<text x="' + (xToSvg(0) + 10) + '" y="' + (yToSvg(y0) - 10) + '" fill="#0f9d7a" font-size="12" font-weight="700">初值点</text>',
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    draw();
    presetEl.addEventListener('change', draw);
    y0El.addEventListener('input', draw);
    stepEl.addEventListener('input', draw);
  `;
}
