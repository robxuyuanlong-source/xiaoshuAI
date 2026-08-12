import { toScriptValue } from './base.ts';

export function buildWaveEquationTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const speedEl = document.getElementById('slider-speed');
    const timeEl = document.getElementById('slider-time');
    const speedValueEl = document.getElementById('value-speed');
    const timeValueEl = document.getElementById('value-time');
    const equationLabelEl = document.getElementById('equation-label');
    const modeLabelEl = document.getElementById('mode-label');
    const waveLabelEl = document.getElementById('wave-label');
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
        coeffs: [{ c: 0.62, n: 1 }, { c: 0.34, n: 2 }, { c: 0.22, n: 4 }],
        description: '多模态会互相叠加，所以弦形会在平滑与弯折之间周期性切换。',
      },
      mode: {
        coeffs: [{ c: 1, n: 1 }],
        description: '单一基模时，整条弦只是在固定振型上整体起伏，形状不会换成别的模态。',
      },
      pluck: {
        coeffs: [{ c: 0.92, n: 1 }, { c: 0.18, n: 2 }, { c: -0.24, n: 3 }, { c: 0.11, n: 5 }],
        description: '拨弦包含多种频率，所以会先看到整体起伏，再叠加局部细纹的往复摆动。',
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
    function sampleProfile(coeffs, speed, time) {
      const values = [];
      for (let index = 0; index <= 160; index += 1) {
        const x = index / 160;
        let initial = 0;
        let current = 0;
        coeffs.forEach((item) => {
          const basis = Math.sin(item.n * Math.PI * x);
          initial += item.c * basis;
          current += item.c * Math.cos(speed * item.n * Math.PI * time) * basis;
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
      const speed = Number(speedEl.value);
      const time = Number(timeEl.value);
      const profile = sampleProfile(preset.coeffs, speed, time);
      const rangeValues = profile.flatMap((point) => [point.initial, point.current]);
      const max = Math.max(...rangeValues, 0);
      const min = Math.min(...rangeValues, 0);
      const span = Math.max(0.4, max - min);
      const range = { max: max + span * 0.14, min: min - span * 0.14 };
      const modalBars = preset.coeffs.map((item) => ({
        initial: item.c,
        n: item.n,
        now: item.c * Math.cos(speed * item.n * Math.PI * time),
      }));
      const dominant = modalBars.reduce((best, current) => (Math.abs(current.now) > Math.abs(best.now) ? current : best), modalBars[0]);
      const maxBar = Math.max(...modalBars.map((item) => Math.abs(item.initial)), 0.2);

      speedValueEl.textContent = formatNumber(speed);
      timeValueEl.textContent = formatNumber(time, 2);
      equationLabelEl.textContent =
        'u_tt = ' + formatNumber(speed * speed) + ' u_xx，边界固定为 u(0,t)=u(1,t)=0，当前观察 t ≈ ' + formatNumber(time, 2) + '。';
      modeLabelEl.textContent =
        '当前最显眼的是第 ' +
        dominant.n +
        ' 模，瞬时贡献约 ' +
        formatNumber(dominant.now, 3) +
        '；它只是在正负之间往复，不会像热方程那样自行衰减。';
      waveLabelEl.textContent =
        preset.description +
        ' 因为每个模态只乘上 cos(c nπ t)，所以能量在不同相位里往复切换，但不会被指数因子直接抹掉。';
      focusEl.textContent = focusText;

      const barWidth = 52;
      const barGap = 18;
      const totalWidth = modalBars.length * barWidth + (modalBars.length - 1) * barGap;
      const startX = (width - totalWidth) / 2;
      const zeroY = (bottomPanel.min + bottomPanel.max) / 2;
      const bars = modalBars
        .map((item, index) => {
          const x = startX + index * (barWidth + barGap);
          const initialHeight = ((bottomPanel.max - bottomPanel.min - 32) * Math.abs(item.initial)) / maxBar;
          const currentHeight = ((bottomPanel.max - bottomPanel.min - 32) * Math.abs(item.now)) / maxBar;
          return [
            '<rect x="' + x + '" y="' + (item.initial >= 0 ? zeroY - initialHeight : zeroY) + '" width="' + barWidth + '" height="' + initialHeight + '" rx="8" fill="rgba(36,87,214,0.16)" stroke="rgba(36,87,214,0.34)" />',
            '<rect x="' + (x + 8) + '" y="' + (item.now >= 0 ? zeroY - currentHeight : zeroY) + '" width="' + (barWidth - 16) + '" height="' + currentHeight + '" rx="6" fill="rgba(15,157,122,0.84)" />',
            '<text x="' + (x + 14) + '" y="' + (bottomPanel.max + 16) + '" fill="#62708d" font-size="12" font-weight="700">n=' + item.n + '</text>',
          ].join('');
        })
        .join('');

      graph.innerHTML = [
        buildGrid(),
        '<text x="' + padding + '" y="' + (topPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">弦的位形</text>',
        '<text x="' + padding + '" y="' + (bottomPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">当前模态贡献</text>',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + zeroY + '" y2="' + zeroY + '" stroke="#6d7da6" stroke-width="1.2" />',
        '<path d="' + buildPath(profile, 'initial', range, topPanel) + '" fill="none" stroke="#2457d6" stroke-width="3" stroke-dasharray="10 6" />',
        '<path d="' + buildPath(profile, 'current', range, topPanel) + '" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round" />',
        bars,
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    draw();
    presetEl.addEventListener('change', draw);
    speedEl.addEventListener('input', draw);
    timeEl.addEventListener('input', draw);
  `;
}
