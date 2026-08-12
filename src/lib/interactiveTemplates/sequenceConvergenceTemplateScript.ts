import { toScriptValue } from './base.ts';

export function buildSequenceConvergenceTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const termsEl = document.getElementById('slider-terms');
    const parameterEl = document.getElementById('slider-parameter');
    const parameterLabelEl = document.getElementById('parameter-label');
    const termsValueEl = document.getElementById('value-terms');
    const parameterValueEl = document.getElementById('value-parameter');
    const sequenceLabelEl = document.getElementById('sequence-label');
    const termLabelEl = document.getElementById('term-label');
    const convergenceLabelEl = document.getElementById('convergence-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const topY = { min: 36, max: 184 };
    const bottomY = { min: 236, max: 384 };
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const presetSpecs = {
      geometric: { label: '公比 r', range: [0.2, 0.95, 0.01], value: 0.65 },
      'p-series': { label: '指数 p', range: [0.6, 2.4, 0.05], value: 1.2 },
      alternating: { label: '指数 p', range: [0.6, 2.2, 0.05], value: 1.0 },
    };

    function formatNumber(value, digits = 2) { return Number(value).toFixed(digits).replace(/\\.?0+$/, ''); }
    function xToSvg(index, terms) { return padding + (index / Math.max(1, terms - 1)) * (width - padding * 2); }
    function mapY(value, range, panel) { return panel.max - ((value - range.min) / Math.max(1e-6, range.max - range.min)) * (panel.max - panel.min); }
    function getTerm(preset, parameter, n) {
      if (preset === 'p-series') return 1 / Math.pow(n, parameter);
      if (preset === 'alternating') return (n % 2 === 1 ? 1 : -1) / Math.pow(n, parameter);
      return Math.pow(parameter, n - 1);
    }
    function getSeriesLabel(preset, parameter) {
      if (preset === 'p-series') return 'a_n = 1 / n^' + formatNumber(parameter);
      if (preset === 'alternating') return 'a_n = (-1)^(n-1) / n^' + formatNumber(parameter);
      return 'a_n = ' + formatNumber(parameter) + '^(n-1)';
    }
    function getConvergenceText(preset, parameter) {
      if (preset === 'p-series') return parameter > 1 ? 'a_n → 0，且 p > 1，所以级数收敛。' : 'a_n → 0，但 p ≤ 1，所以级数仍会发散。';
      if (preset === 'alternating') return 'a_n 交替靠近 0，部分和在两侧来回摆动并逐渐收敛。';
      return '因为 |r| < 1，所以 a_n 与部分和都会很快靠近稳定值。';
    }
    function buildObservation(preset, parameter) {
      if (preset === 'p-series') return parameter > 1 ? '指数变大后，单项衰减更快，部分和更早稳定。' : '这正是“a_n → 0 仍不足以保证级数收敛”的经典例子。';
      if (preset === 'alternating') return '交错级数会先在极限两侧震荡，再随着项变小逐步收紧。';
      return parameter > 0.8 ? '公比接近 1 时，收敛会明显变慢。' : '公比较小时，前几项就能看到很快贴近极限。';
    }
    function draw() {
      const preset = presetEl.value;
      const terms = Number(termsEl.value);
      const parameter = Number(parameterEl.value);
      const termsList = [];
      const sums = [];
      let running = 0;
      for (let n = 1; n <= terms; n += 1) {
        const term = getTerm(preset, parameter, n);
        running += term;
        termsList.push(term);
        sums.push(running);
      }
      const termRange = { min: Math.min(...termsList, 0), max: Math.max(...termsList, 0) };
      const sumRange = { min: Math.min(...sums, 0), max: Math.max(...sums, 0) };
      const termPath = termsList.map((value, index) => {
        const x = xToSvg(index, terms);
        const y = mapY(value, termRange, topY);
        return '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#2457d6" />';
      }).join('');
      const sumPath = sums.map((value, index) => (index === 0 ? 'M' : 'L') + ' ' + xToSvg(index, terms) + ' ' + mapY(value, sumRange, bottomY)).join(' ');
      termsValueEl.textContent = String(terms);
      parameterValueEl.textContent = formatNumber(parameter);
      sequenceLabelEl.textContent = getSeriesLabel(preset, parameter);
      termLabelEl.textContent = 'a_N ≈ ' + formatNumber(termsList[termsList.length - 1], 3) + '，S_N ≈ ' + formatNumber(sums[sums.length - 1], 3) + '。';
      convergenceLabelEl.textContent = getConvergenceText(preset, parameter) + ' ' + buildObservation(preset, parameter);
      focusEl.textContent = focusText;

      const grid = [];
      for (let n = 0; n < terms; n += Math.max(1, Math.floor(terms / 6))) {
        const x = xToSvg(n, terms);
        grid.push('<line x1="' + x + '" x2="' + x + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      [topY, bottomY].forEach((panel) => grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + ((panel.min + panel.max) / 2) + '" y2="' + ((panel.min + panel.max) / 2) + '" stroke="#6d7da6" stroke-width="1.2" />'));
      const termZero = mapY(0, termRange, topY);
      const sumZero = mapY(0, sumRange, bottomY);

      graph.innerHTML = [
        '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />',
        ...grid,
        '<text x="' + padding + '" y="' + (topY.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">数列项 a_n</text>',
        '<text x="' + padding + '" y="' + (bottomY.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">部分和 S_n</text>',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + termZero + '" y2="' + termZero + '" stroke="#0f9d7a" stroke-width="1.6" stroke-dasharray="8 6" />',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sumZero + '" y2="' + sumZero + '" stroke="#0f9d7a" stroke-width="1.6" stroke-dasharray="8 6" />',
        termPath,
        '<path d="' + sumPath + '" fill="none" stroke="#d97706" stroke-width="3.5" stroke-linecap="round" />',
      ].join('');
    }
    function applyPreset(preset) {
      const spec = presetSpecs[preset];
      parameterLabelEl.textContent = spec.label;
      parameterEl.min = String(spec.range[0]);
      parameterEl.max = String(spec.range[1]);
      parameterEl.step = String(spec.range[2]);
      parameterEl.value = String(spec.value);
    }

    presetEl.value = initialTemplatePreset;
    applyPreset(initialTemplatePreset);
    draw();
    presetEl.addEventListener('change', () => { applyPreset(presetEl.value); draw(); });
    termsEl.addEventListener('input', draw);
    parameterEl.addEventListener('input', draw);
  `;
}
