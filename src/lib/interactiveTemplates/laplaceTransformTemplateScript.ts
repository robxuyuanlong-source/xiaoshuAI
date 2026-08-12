import { toScriptValue } from './base.ts';

export function buildLaplaceTransformTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const sEl = document.getElementById('slider-s');
    const horizonEl = document.getElementById('slider-horizon');
    const sValueEl = document.getElementById('value-s');
    const horizonValueEl = document.getElementById('value-horizon');
    const signalLabelEl = document.getElementById('signal-label');
    const transformLabelEl = document.getElementById('transform-label');
    const convergenceLabelEl = document.getElementById('convergence-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const tMin = 0;
    const tMax = 8;
    const topPanel = { min: 34, max: 176 };
    const bottomPanel = { min: 236, max: 384 };
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const presets = {
      decay: {
        closedForm: (s) => 1 / (s + 1),
        description: '指数衰减本身已经在收敛，e^{-st} 只会让尾部更快压低。',
        equation: 'f(t) = e^{-t}',
        fn: (t) => Math.exp(-t),
      },
      pulse: {
        closedForm: (s) => (s === 0 ? 2 : (1 - Math.exp(-2 * s)) / s),
        description: '有限脉冲只有一段有限面积，所以 T 只要覆盖脉冲区间，近似值就会很快稳定。',
        equation: 'f(t) = 1 (0 <= t <= 2), 其余为 0',
        fn: (t) => (t >= 0 && t <= 2 ? 1 : 0),
      },
      sine: {
        closedForm: (s) => 2 / (s * s + 4),
        description: '正弦信号本来一直振荡，但乘上 e^{-st} 后，远处的摆动会被权重慢慢压平。',
        equation: 'f(t) = sin(2t)',
        fn: (t) => Math.sin(2 * t),
      },
    };

    function formatNumber(value, digits = 3) {
      return Number(value).toFixed(digits).replace(/\\.?0+$/, '');
    }
    function tToSvg(t) {
      return padding + ((t - tMin) / (tMax - tMin)) * (width - padding * 2);
    }
    function mapY(value, range, panel) {
      return panel.max - ((value - range.min) / Math.max(1e-6, range.max - range.min)) * (panel.max - panel.min);
    }
    function expandRange(values) {
      const min = Math.min(...values, 0);
      const max = Math.max(...values, 0);
      const span = Math.max(0.5, max - min);
      return {
        max: max + span * 0.16,
        min: min - span * 0.16,
      };
    }
    function sampleSignal(fn, s) {
      const signal = [];
      const weighted = [];
      for (let index = 0; index <= 160; index += 1) {
        const t = tMin + ((tMax - tMin) * index) / 160;
        const signalValue = fn(t);
        signal.push({ t, value: signalValue });
        weighted.push({ t, value: Math.exp(-s * t) * signalValue });
      }
      return { signal, weighted };
    }
    function integrate(weighted, horizon) {
      let total = 0;
      for (let index = 0; index < weighted.length - 1; index += 1) {
        const left = weighted[index];
        const right = weighted[index + 1];
        if (left.t >= horizon) {
          break;
        }
        const clippedRightT = Math.min(right.t, horizon);
        const ratio = (clippedRightT - left.t) / Math.max(1e-6, right.t - left.t);
        const clippedRightValue = left.value + (right.value - left.value) * ratio;
        total += ((left.value + clippedRightValue) / 2) * (clippedRightT - left.t);
        if (right.t >= horizon) {
          break;
        }
      }
      return total;
    }
    function buildPath(points, range, panel) {
      return points
        .map((point, index) => (index === 0 ? 'M' : 'L') + ' ' + tToSvg(point.t) + ' ' + mapY(point.value, range, panel))
        .join(' ');
    }
    function buildArea(points, range, panel, horizon) {
      const filtered = points.filter((point) => point.t <= horizon);
      if (filtered.length === 0) {
        return '';
      }
      const last = filtered[filtered.length - 1];
      if (last.t < horizon) {
        const next = points.find((point) => point.t > horizon);
        if (next) {
          const prev = last;
          const ratio = (horizon - prev.t) / Math.max(1e-6, next.t - prev.t);
          filtered.push({
            t: horizon,
            value: prev.value + (next.value - prev.value) * ratio,
          });
        }
      }
      const baseline = mapY(0, range, panel);
      const path = filtered
        .map((point, index) => (index === 0 ? 'M' : 'L') + ' ' + tToSvg(point.t) + ' ' + mapY(point.value, range, panel))
        .join(' ');
      return (
        '<path d="' +
        path +
        ' L ' +
        tToSvg(filtered[filtered.length - 1].t) +
        ' ' +
        baseline +
        ' L ' +
        tToSvg(filtered[0].t) +
        ' ' +
        baseline +
        ' Z" fill="rgba(217,119,6,0.14)" stroke="none" />'
      );
    }
    function buildGrid() {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      for (let t = 0; t <= 8; t += 1) {
        grid.push('<line x1="' + tToSvg(t) + '" x2="' + tToSvg(t) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      [topPanel, bottomPanel].forEach((panel) => {
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + ((panel.min + panel.max) / 2) + '" y2="' + ((panel.min + panel.max) / 2) + '" stroke="#6d7da6" stroke-width="1.2" />');
      });
      return grid.join('');
    }
    function draw() {
      const preset = presets[presetEl.value];
      const s = Number(sEl.value);
      const horizon = Number(horizonEl.value);
      const samples = sampleSignal(preset.fn, s);
      const signalRange = expandRange(samples.signal.map((point) => point.value));
      const weightedRange = expandRange(samples.weighted.map((point) => point.value));
      const approx = integrate(samples.weighted, horizon);
      const closed = preset.closedForm(s);
      const error = Math.abs(approx - closed);

      sValueEl.textContent = formatNumber(s, 2);
      horizonValueEl.textContent = formatNumber(horizon, 1);
      signalLabelEl.textContent = preset.equation + '，当前把它乘上核函数 e^{-st}，其中 s ≈ ' + formatNumber(s, 2) + '。';
      transformLabelEl.textContent =
        '数值近似 F(s) ≈ ' +
        formatNumber(approx, 4) +
        '；已知闭式约为 ' +
        formatNumber(closed, 4) +
        '；当前误差约 ' +
        formatNumber(error, 4) +
        '。';
      convergenceLabelEl.textContent =
        preset.description +
        ' 当 T 增大到约 ' +
        formatNumber(horizon, 1) +
        ' 时，近似值会朝稳定的 F(s) 收敛。';
      focusEl.textContent = focusText;

      graph.innerHTML = [
        buildGrid(),
        '<text x="' + padding + '" y="' + (topPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">原信号 f(t)</text>',
        '<text x="' + padding + '" y="' + (bottomPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">加权后的 e^{-st}f(t)</text>',
        buildArea(samples.weighted, weightedRange, bottomPanel, horizon),
        '<path d="' +
          buildPath(samples.signal, signalRange, topPanel) +
          '" fill="none" stroke="#2457d6" stroke-width="3.4" stroke-linecap="round" />',
        '<path d="' +
          buildPath(samples.weighted, weightedRange, bottomPanel) +
          '" fill="none" stroke="#d97706" stroke-width="3.2" stroke-linecap="round" />',
        '<line x1="' +
          tToSvg(horizon) +
          '" x2="' +
          tToSvg(horizon) +
          '" y1="' +
          padding +
          '" y2="' +
          (height - padding) +
          '" stroke="#0f9d7a" stroke-width="2.4" stroke-dasharray="8 6" />',
        '<text x="' + (tToSvg(horizon) + 8) + '" y="' + (padding + 14) + '" fill="#0f9d7a" font-size="12" font-weight="700">T</text>',
      ].join('');
    }
    function applyPreset(preset) {
      if (preset === 'decay') {
        sEl.value = '0.8';
      } else if (preset === 'sine') {
        sEl.value = '0.45';
      } else {
        sEl.value = '0.3';
      }
    }

    presetEl.value = initialTemplatePreset;
    applyPreset(initialTemplatePreset);
    draw();
    presetEl.addEventListener('change', () => {
      applyPreset(presetEl.value);
      draw();
    });
    sEl.addEventListener('input', draw);
    horizonEl.addEventListener('input', draw);
  `;
}
