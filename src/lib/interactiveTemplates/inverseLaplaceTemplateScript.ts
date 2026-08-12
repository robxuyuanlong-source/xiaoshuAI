import { toScriptValue } from './base.ts';

export function buildInverseLaplaceTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const primaryEl = document.getElementById('slider-primary');
    const secondaryEl = document.getElementById('slider-secondary');
    const horizonEl = document.getElementById('slider-horizon');
    const secondaryLabelEl = document.getElementById('secondary-label');
    const primaryValueEl = document.getElementById('value-primary');
    const secondaryValueEl = document.getElementById('value-secondary');
    const horizonValueEl = document.getElementById('value-horizon');
    const imageLabelEl = document.getElementById('image-label');
    const decompositionLabelEl = document.getElementById('decomposition-label');
    const timeLabelEl = document.getElementById('time-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const topPanel = { min: 34, max: 194 };
    const bottomPanel = { min: 244, max: 384 };
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const specs = {
      complex: { label: '振荡频率 ω', range: [0.6, 4, 0.05, 1.9] },
      distinct: { label: '第二极点间隔 Δ', range: [0.4, 2.5, 0.05, 1] },
      repeated: { label: '系数 C', range: [0.5, 2.5, 0.05, 1.2] },
    };

    function formatNumber(value, digits = 2) { return Number(value).toFixed(digits).replace(/\\.?0+$/, ''); }
    function tToSvg(t, horizon) { return padding + (t / Math.max(1e-6, horizon)) * (width - padding * 2); }
    function mapY(value, range, panel) { return panel.max - ((value - range.min) / Math.max(1e-6, range.max - range.min)) * (panel.max - panel.min); }
    function expandRange(values) {
      const min = Math.min(...values, 0);
      const max = Math.max(...values, 0);
      const span = Math.max(0.5, max - min);
      return { max: max + span * 0.15, min: min - span * 0.15 };
    }
    function xToSvg(real, limit) { return padding + ((real + limit) / (limit * 2)) * (width - padding * 2); }
    function yToSvg(imag, limit) { return bottomPanel.max - ((imag + limit) / (limit * 2)) * (bottomPanel.max - bottomPanel.min); }
    function buildCase(preset, a, secondary) {
      if (preset === 'repeated') {
        const c = secondary;
        return {
          auxCurves: [
            { label: 'C e^{-at}', stroke: 'rgba(36,87,214,0.45)', values: sample((t) => c * Math.exp(-a * t)) },
          ],
          decomposition: 'F(s) = ' + formatNumber(c) + ' / (s + ' + formatNumber(a) + ')^2，对应重极点 p = -' + formatNumber(a) + '。',
          image: 'F(s) = ' + formatNumber(c) + ' / (s + ' + formatNumber(a) + ')^2',
          poles: [{ imag: 0, real: -a }],
          response: (t) => c * t * Math.exp(-a * t),
          timeText: '重极点会把 e^{-at} 前面再乘一个 t，所以起步更慢，但总体仍会被实部 -a 控制着衰减。',
        };
      }
      if (preset === 'complex') {
        const w = secondary;
        return {
          auxCurves: [
            { label: '+包络', stroke: 'rgba(36,87,214,0.5)', values: sample((t) => Math.exp(-a * t)) },
            { label: '-包络', stroke: 'rgba(36,87,214,0.32)', values: sample((t) => -Math.exp(-a * t)) },
          ],
          decomposition:
            '极点为 p = -' +
            formatNumber(a) +
            ' ± ' +
            formatNumber(w) +
            'i，可写成 1/(2i)[1/(s + ' +
            formatNumber(a) +
            ' - i' +
            formatNumber(w) +
            ') - 1/(s + ' +
            formatNumber(a) +
            ' + i' +
            formatNumber(w) +
            ')]。',
          image: 'F(s) = ' + formatNumber(w) + ' / ((s + ' + formatNumber(a) + ')^2 + ' + formatNumber(w * w) + ')',
          poles: [{ imag: w, real: -a }, { imag: -w, real: -a }],
          response: (t) => Math.exp(-a * t) * Math.sin(w * t),
          timeText: '共轭复极点带来振荡，实部 -a 决定包络收紧速度，虚部 ±iω 决定摆动频率。',
        };
      }

      const delta = secondary;
      const faster = a + delta;
      const residue = 1 / delta;
      return {
        auxCurves: [
          { label: 'A e^{-at}', stroke: 'rgba(36,87,214,0.55)', values: sample((t) => residue * Math.exp(-a * t)) },
          { label: 'B e^{-(a+Δ)t}', stroke: 'rgba(36,87,214,0.3)', values: sample((t) => -residue * Math.exp(-faster * t)) },
        ],
        decomposition:
          'F(s) = 1 / ((s + ' +
          formatNumber(a) +
          ')(s + ' +
          formatNumber(faster) +
          ')) = ' +
          formatNumber(residue) +
          '/(s + ' +
          formatNumber(a) +
          ') - ' +
          formatNumber(residue) +
          '/(s + ' +
          formatNumber(faster) +
          ')。',
        image: 'F(s) = 1 / ((s + ' + formatNumber(a) + ')(s + ' + formatNumber(faster) + '))',
        poles: [{ imag: 0, real: -a }, { imag: 0, real: -faster }],
        response: (t) => residue * Math.exp(-a * t) - residue * Math.exp(-faster * t),
        timeText: '两个不同实极点对应两种衰减速度，相减后会形成“先快后慢”的过渡响应。',
      };

      function sample(fn) {
        const values = [];
        for (let index = 0; index <= 160; index += 1) {
          values.push(fn(index / 20));
        }
        return values;
      }
    }
    function buildPath(values, range, panel, horizon) {
      return values.map((value, index) => {
        const t = (horizon * index) / Math.max(1, values.length - 1);
        return (index === 0 ? 'M' : 'L') + ' ' + tToSvg(t, horizon) + ' ' + mapY(value, range, panel);
      }).join(' ');
    }
    function buildGrid(horizon) {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      for (let t = 0; t <= Math.floor(horizon); t += 1) {
        grid.push('<line x1="' + tToSvg(t, horizon) + '" x2="' + tToSvg(t, horizon) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      [topPanel, bottomPanel].forEach((panel) => grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + ((panel.min + panel.max) / 2) + '" y2="' + ((panel.min + panel.max) / 2) + '" stroke="#6d7da6" stroke-width="1.2" />'));
      return grid.join('');
    }
    function draw() {
      const preset = presetEl.value;
      const a = Number(primaryEl.value);
      const secondary = Number(secondaryEl.value);
      const horizon = Number(horizonEl.value);
      const current = buildCase(preset, a, secondary);
      const responseValues = [];
      for (let index = 0; index <= 160; index += 1) {
        const t = (horizon * index) / 160;
        responseValues.push(current.response(t));
      }
      const auxValues = current.auxCurves.flatMap((curve) => curve.values.slice(0, responseValues.length));
      const responseRange = expandRange(responseValues.concat(auxValues));
      const poleLimit = Math.max(1.6, ...current.poles.map((pole) => Math.max(Math.abs(pole.real), Math.abs(pole.imag)))) * 1.35;
      const finalValue = responseValues[responseValues.length - 1];

      primaryValueEl.textContent = formatNumber(a);
      secondaryValueEl.textContent = formatNumber(secondary);
      horizonValueEl.textContent = formatNumber(horizon, 1);
      imageLabelEl.textContent = current.image;
      decompositionLabelEl.textContent = current.decomposition;
      timeLabelEl.textContent = current.timeText + ' 当前 x(T) ≈ ' + formatNumber(finalValue, 3) + '。';
      focusEl.textContent = focusText;

      const auxPaths = current.auxCurves
        .map((curve) => '<path d="' + buildPath(curve.values, responseRange, topPanel, horizon) + '" fill="none" stroke="' + curve.stroke + '" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="8 6" />')
        .join('');
      const poles = current.poles
        .map((pole, index) => '<circle cx="' + xToSvg(pole.real, poleLimit) + '" cy="' + yToSvg(pole.imag, poleLimit) + '" r="6.2" fill="#0f9d7a" />' + '<text x="' + (xToSvg(pole.real, poleLimit) + 8) + '" y="' + (yToSvg(pole.imag, poleLimit) - 8) + '" fill="#0f9d7a" font-size="12" font-weight="700">p' + (index + 1) + '</text>').join('');

      graph.innerHTML = [
        buildGrid(horizon),
        '<text x="' + padding + '" y="' + (topPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">逆变换后的时域结构</text>',
        '<text x="' + padding + '" y="' + (bottomPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">s 平面极点位置</text>',
        auxPaths,
        '<path d="' + buildPath(responseValues, responseRange, topPanel, horizon) + '" fill="none" stroke="#d97706" stroke-width="3.5" stroke-linecap="round" />',
        '<line x1="' + xToSvg(0, poleLimit) + '" x2="' + xToSvg(0, poleLimit) + '" y1="' + bottomPanel.min + '" y2="' + bottomPanel.max + '" stroke="#6d7da6" stroke-width="1.3" />',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0, poleLimit) + '" y2="' + yToSvg(0, poleLimit) + '" stroke="#6d7da6" stroke-width="1.3" />',
        poles,
      ].join('');
    }
    function applyPreset(preset) {
      const spec = specs[preset];
      secondaryLabelEl.textContent = spec.label;
      secondaryEl.min = String(spec.range[0]);
      secondaryEl.max = String(spec.range[1]);
      secondaryEl.step = String(spec.range[2]);
      secondaryEl.value = String(spec.range[3]);
    }

    presetEl.value = initialTemplatePreset;
    applyPreset(initialTemplatePreset);
    draw();
    presetEl.addEventListener('change', () => { applyPreset(presetEl.value); draw(); });
    primaryEl.addEventListener('input', draw);
    secondaryEl.addEventListener('input', draw);
    horizonEl.addEventListener('input', draw);
  `;
}
