import { toScriptValue } from './base.ts';

export function buildHeatEquationTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const kappaEl = document.getElementById('slider-kappa');
    const timeEl = document.getElementById('slider-time');
    const kappaValueEl = document.getElementById('value-kappa');
    const timeValueEl = document.getElementById('value-time');
    const equationLabelEl = document.getElementById('equation-label');
    const modeLabelEl = document.getElementById('mode-label');
    const smoothingLabelEl = document.getElementById('smoothing-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const topPanel = { min: 34, max: 194 };
    const bottomPanel = { min: 244, max: 384 };
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const presets = {
      mixed: {
        coeffs: [{ c: 0.85, n: 1 }, { c: 0.34, n: 3 }, { c: 0.18, n: 5 }],
        description: '多模叠加时，尖锐细节主要来自较高频的奇次模态。',
      },
      mode: {
        coeffs: [{ c: 1, n: 1 }],
        description: '只有基模时，形状几乎不变，只会整体按指数律衰减。',
      },
      step: {
        coeffs: [{ c: 1.27, n: 1 }, { c: 0.42, n: 3 }, { c: 0.25, n: 5 }, { c: 0.18, n: 7 }],
        description: '近似台阶包含更多高频模态，所以边缘会最先被热扩散抹圆。',
      },
    };

    function formatNumber(value, digits = 2) { return Number(value).toFixed(digits).replace(/\\.?0+$/, ''); }
    function xToSvg(x) { return padding + x * (width - padding * 2); }
    function mapY(value, range, panel) { return panel.max - ((value - range.min) / Math.max(1e-6, range.max - range.min)) * (panel.max - panel.min); }
    function buildGrid() {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      for (let x = 0; x <= 1; x += 0.125) {
        grid.push('<line x1="' + xToSvg(x) + '" x2="' + xToSvg(x) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      [topPanel, bottomPanel].forEach((panel) => {
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + ((panel.min + panel.max) / 2) + '" y2="' + ((panel.min + panel.max) / 2) + '" stroke="#6d7da6" stroke-width="1.2" />');
      });
      return grid.join('');
    }
    function sampleProfile(coeffs, kappa, time) {
      const values = [];
      for (let index = 0; index <= 160; index += 1) {
        const x = index / 160;
        let initial = 0;
        let current = 0;
        coeffs.forEach((item) => {
          const basis = Math.sin(item.n * Math.PI * x);
          initial += item.c * basis;
          current += item.c * Math.exp(-kappa * item.n * item.n * Math.PI * Math.PI * time) * basis;
        });
        values.push({ current, initial, x });
      }
      return values;
    }
    function buildPath(points, key, range, panel) {
      return points.map((point, index) => (index === 0 ? 'M' : 'L') + ' ' + xToSvg(point.x) + ' ' + mapY(point[key], range, panel)).join(' ');
    }
    function draw() {
      const preset = presets[presetEl.value];
      const kappa = Number(kappaEl.value);
      const time = Number(timeEl.value);
      const profile = sampleProfile(preset.coeffs, kappa, time);
      const rangeValues = profile.flatMap((point) => [point.initial, point.current]);
      const max = Math.max(...rangeValues, 0);
      const min = Math.min(...rangeValues, 0);
      const span = Math.max(0.4, max - min);
      const range = { max: max + span * 0.14, min: min - span * 0.14 };
      const modalBars = preset.coeffs.map((item) => ({
        initial: Math.abs(item.c),
        n: item.n,
        now: Math.abs(item.c * Math.exp(-kappa * item.n * item.n * Math.PI * Math.PI * time)),
      }));
      const dominant = modalBars.reduce((best, current) => (current.now > best.now ? current : best), modalBars[0]);
      const highest = modalBars[modalBars.length - 1];

      kappaValueEl.textContent = formatNumber(kappa);
      timeValueEl.textContent = formatNumber(time, 2);
      equationLabelEl.textContent =
        'u_t = ' + formatNumber(kappa) + ' u_xx，边界固定为 u(0,t)=u(1,t)=0，当前观察 t ≈ ' + formatNumber(time, 2) + '。';
      modeLabelEl.textContent =
        '当前剩下最明显的是第 ' +
        dominant.n +
        ' 模，幅度约 ' +
        formatNumber(dominant.now, 3) +
        '；第 ' +
        highest.n +
        ' 模只剩约 ' +
        formatNumber(highest.now, 3) +
        '。';
      smoothingLabelEl.textContent =
        preset.description +
        ' 因为衰减因子里有 n²，所以频率越高的模态越先被压平。';
      focusEl.textContent = focusText;

      const barWidth = 52;
      const barGap = 18;
      const totalWidth = modalBars.length * barWidth + (modalBars.length - 1) * barGap;
      const startX = (width - totalWidth) / 2;
      const maxBar = Math.max(...modalBars.map((item) => item.initial), 0.2);
      const bars = modalBars
        .map((item, index) => {
          const x = startX + index * (barWidth + barGap);
          const initialHeight = ((bottomPanel.max - bottomPanel.min - 28) * item.initial) / maxBar;
          const nowHeight = ((bottomPanel.max - bottomPanel.min - 28) * item.now) / maxBar;
          return [
            '<rect x="' + x + '" y="' + (bottomPanel.max - initialHeight) + '" width="' + barWidth + '" height="' + initialHeight + '" rx="8" fill="rgba(36,87,214,0.18)" stroke="rgba(36,87,214,0.34)" />',
            '<rect x="' + (x + 8) + '" y="' + (bottomPanel.max - nowHeight) + '" width="' + (barWidth - 16) + '" height="' + nowHeight + '" rx="6" fill="rgba(15,157,122,0.82)" />',
            '<text x="' + (x + 14) + '" y="' + (bottomPanel.max + 16) + '" fill="#62708d" font-size="12" font-weight="700">n=' + item.n + '</text>',
          ].join('');
        })
        .join('');

      graph.innerHTML = [
        buildGrid(),
        '<text x="' + padding + '" y="' + (topPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">杆上的温度分布</text>',
        '<text x="' + padding + '" y="' + (bottomPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">模态强度衰减</text>',
        '<path d="' + buildPath(profile, 'initial', range, topPanel) + '" fill="none" stroke="#2457d6" stroke-width="3" stroke-dasharray="10 6" />',
        '<path d="' + buildPath(profile, 'current', range, topPanel) + '" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round" />',
        bars,
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    draw();
    presetEl.addEventListener('change', draw);
    kappaEl.addEventListener('input', draw);
    timeEl.addEventListener('input', draw);
  `;
}
