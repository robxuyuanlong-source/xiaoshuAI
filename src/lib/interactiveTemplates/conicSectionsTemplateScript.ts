import { toScriptValue } from './base.ts';

export function buildConicSectionsTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const sliderA = document.getElementById('slider-a');
    const sliderB = document.getElementById('slider-b');
    const labelA = document.getElementById('label-a');
    const labelB = document.getElementById('label-b');
    const valueA = document.getElementById('value-a');
    const valueB = document.getElementById('value-b');
    const equationLabelEl = document.getElementById('equation-label');
    const focusLabelEl = document.getElementById('focus-label');
    const eccentricityLabelEl = document.getElementById('eccentricity-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const xMin = -5.2;
    const xMax = 5.2;
    const yMin = -3.8;
    const yMax = 3.8;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const specs = {
      parabola: { labels: ['参数 p', '位移 h'], defaults: [1.1, 0], ranges: [[0.6, 2.2, 0.05], [-1.6, 1.6, 0.05]] },
      ellipse: { labels: ['长半轴 a', '短半轴 b'], defaults: [2.4, 1.4], ranges: [[1.6, 3.4, 0.05], [0.6, 2.2, 0.05]] },
      hyperbola: { labels: ['实轴半长 a', '虚轴半长 b'], defaults: [1.4, 1.1], ranges: [[0.8, 2.4, 0.05], [0.6, 2.0, 0.05]] },
    };

    function formatNumber(value, digits = 2) { return Number(value).toFixed(digits).replace(/\\.?0+$/, ''); }
    function xToSvg(value) { return padding + ((value - xMin) / (xMax - xMin)) * (width - padding * 2); }
    function yToSvg(value) { return height - padding - ((value - yMin) / (yMax - yMin)) * (height - padding * 2); }
    function applyPreset(preset) {
      const spec = specs[preset];
      labelA.textContent = spec.labels[0];
      labelB.textContent = spec.labels[1];
      sliderA.min = String(spec.ranges[0][0]); sliderA.max = String(spec.ranges[0][1]); sliderA.step = String(spec.ranges[0][2]); sliderA.value = String(spec.defaults[0]);
      sliderB.min = String(spec.ranges[1][0]); sliderB.max = String(spec.ranges[1][1]); sliderB.step = String(spec.ranges[1][2]); sliderB.value = String(spec.defaults[1]);
    }
    function buildGrid() {
      const lines = [];
      for (let x = -5; x <= 5; x += 1) lines.push('<line x1="' + xToSvg(x) + '" x2="' + xToSvg(x) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      for (let y = -3; y <= 3; y += 1) lines.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(y) + '" y2="' + yToSvg(y) + '" stroke="rgba(23,32,51,0.08)" />');
      lines.push('<line x1="' + xToSvg(0) + '" x2="' + xToSvg(0) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.4" />');
      lines.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#6d7da6" stroke-width="1.4" />');
      return lines.join('');
    }
    function draw() {
      const preset = presetEl.value;
      const a = Number(sliderA.value);
      const b = Number(sliderB.value);
      valueA.textContent = formatNumber(a);
      valueB.textContent = formatNumber(b);
      focusEl.textContent = focusText;

      let path = '';
      let markers = '';
      let equation = '';
      let focusTextValue = '';
      let e = 1;
      if (preset === 'parabola') {
        const p = a;
        const h = b;
        const points = [];
        for (let index = 0; index <= 180; index += 1) {
          const y = -3.2 + (6.4 * index) / 180;
          const x = h + (y * y) / (4 * p);
          points.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(x) + ' ' + yToSvg(y));
        }
        path = '<path d="' + points.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />';
        markers = [
          '<circle cx="' + xToSvg(h + p) + '" cy="' + yToSvg(0) + '" r="7" fill="#d97706" />',
          '<text x="' + (xToSvg(h + p) + 10) + '" y="' + (yToSvg(0) - 10) + '" fill="#d97706" font-size="13" font-weight="700">焦点</text>',
          '<line x1="' + xToSvg(h - p) + '" x2="' + xToSvg(h - p) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#0f9d7a" stroke-width="2.5" stroke-dasharray="8 6" />',
          '<text x="' + (xToSvg(h - p) + 8) + '" y="' + (padding + 18) + '" fill="#0f9d7a" font-size="13" font-weight="700">准线</text>',
        ].join('');
        equation = 'y² = 4' + formatNumber(p) + '(x - ' + formatNumber(h) + ')';
        focusTextValue = '焦点在 (' + formatNumber(h + p) + ', 0)，准线 x = ' + formatNumber(h - p) + '。';
        e = 1;
      } else if (preset === 'ellipse') {
        const semiMajor = Math.max(a, b + 0.2);
        const semiMinor = Math.min(b, semiMajor - 0.2);
        const c = Math.sqrt(semiMajor * semiMajor - semiMinor * semiMinor);
        const points = [];
        for (let index = 0; index <= 240; index += 1) {
          const t = (Math.PI * 2 * index) / 240;
          points.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(semiMajor * Math.cos(t)) + ' ' + yToSvg(semiMinor * Math.sin(t)));
        }
        path = '<path d="' + points.join(' ') + '" fill="rgba(36,87,214,0.06)" stroke="#2457d6" stroke-width="4" />';
        markers = [
          '<circle cx="' + xToSvg(c) + '" cy="' + yToSvg(0) + '" r="6.5" fill="#d97706" />',
          '<circle cx="' + xToSvg(-c) + '" cy="' + yToSvg(0) + '" r="6.5" fill="#d97706" />',
          '<line x1="' + xToSvg(-semiMajor) + '" x2="' + xToSvg(semiMajor) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#0f9d7a" stroke-width="2" stroke-dasharray="8 6" />',
        ].join('');
        equation = 'x²/' + formatNumber(semiMajor * semiMajor) + ' + y²/' + formatNumber(semiMinor * semiMinor) + ' = 1';
        focusTextValue = '两个焦点在 (' + formatNumber(c) + ', 0) 与 (' + formatNumber(-c) + ', 0)。';
        e = c / semiMajor;
      } else {
        const c = Math.sqrt(a * a + b * b);
        const right = [];
        const left = [];
        for (let index = 0; index <= 160; index += 1) {
          const t = -1.5 + (3 * index) / 160;
          const x = a * Math.cosh(t);
          const y = b * Math.sinh(t);
          right.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(x) + ' ' + yToSvg(y));
          left.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(-x) + ' ' + yToSvg(y));
        }
        path = '<path d="' + right.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" /><path d="' + left.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" />';
        markers = [
          '<circle cx="' + xToSvg(c) + '" cy="' + yToSvg(0) + '" r="6.5" fill="#d97706" />',
          '<circle cx="' + xToSvg(-c) + '" cy="' + yToSvg(0) + '" r="6.5" fill="#d97706" />',
          '<line x1="' + xToSvg(-5) + '" x2="' + xToSvg(5) + '" y1="' + yToSvg((b / a) * 5) + '" y2="' + yToSvg((b / a) * -5) + '" stroke="#0f9d7a" stroke-width="2" stroke-dasharray="8 6" />',
          '<line x1="' + xToSvg(-5) + '" x2="' + xToSvg(5) + '" y1="' + yToSvg((-b / a) * 5) + '" y2="' + yToSvg((-b / a) * -5) + '" stroke="#0f9d7a" stroke-width="2" stroke-dasharray="8 6" />',
        ].join('');
        equation = 'x²/' + formatNumber(a * a) + ' - y²/' + formatNumber(b * b) + ' = 1';
        focusTextValue = '焦点在 (' + formatNumber(c) + ', 0) 与 (' + formatNumber(-c) + ', 0)，绿线是渐近线。';
        e = c / a;
      }

      equationLabelEl.textContent = equation;
      focusLabelEl.textContent = focusTextValue;
      eccentricityLabelEl.textContent = '离心率 e ≈ ' + formatNumber(e, 3) + (preset === 'ellipse' ? '，越接近 1 越扁长。' : preset === 'hyperbola' ? '，双曲线总满足 e > 1。' : '，抛物线恒有 e = 1。');

      graph.innerHTML = [
        '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />',
        buildGrid(),
        path,
        markers,
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    applyPreset(initialTemplatePreset);
    draw();
    presetEl.addEventListener('change', () => { applyPreset(presetEl.value); draw(); });
    sliderA.addEventListener('input', draw);
    sliderB.addEventListener('input', draw);
  `;
}
