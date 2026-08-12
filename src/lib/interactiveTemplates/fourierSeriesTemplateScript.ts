import { toScriptValue } from './base.ts';

export function buildFourierSeriesTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const termsEl = document.getElementById('slider-terms');
    const phaseEl = document.getElementById('slider-phase');
    const termsValueEl = document.getElementById('value-terms');
    const phaseValueEl = document.getElementById('value-phase');
    const seriesLabelEl = document.getElementById('series-label');
    const errorLabelEl = document.getElementById('error-label');
    const observationLabelEl = document.getElementById('observation-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const xMin = -Math.PI;
    const xMax = Math.PI;
    const yMin = -1.35;
    const yMax = 1.35;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};

    function formatNumber(value, digits = 2) { return Number(value).toFixed(digits).replace(/\\.?0+$/, ''); }
    function xToSvg(x) { return padding + ((x - xMin) / (xMax - xMin)) * (width - padding * 2); }
    function yToSvg(y) { return height - padding - ((y - yMin) / (yMax - yMin)) * (height - padding * 2); }
    function waveformLabel(preset) {
      if (preset === 'triangle') return '三角波';
      if (preset === 'sawtooth') return '锯齿波';
      return '方波';
    }
    function targetValue(preset, x) {
      if (preset === 'triangle') return (2 / Math.PI) * Math.asin(Math.sin(x));
      if (preset === 'sawtooth') return x / Math.PI;
      return Math.sin(x) >= 0 ? 1 : -1;
    }
    function partialSum(preset, x, terms) {
      if (preset === 'triangle') {
        let sum = 0;
        for (let index = 0; index < terms; index += 1) {
          const harmonic = 2 * index + 1;
          const sign = index % 2 === 0 ? 1 : -1;
          sum += sign * Math.sin(harmonic * x) / (harmonic * harmonic);
        }
        return (8 / (Math.PI * Math.PI)) * sum;
      }
      if (preset === 'sawtooth') {
        let sum = 0;
        for (let harmonic = 1; harmonic <= terms; harmonic += 1) {
          const sign = harmonic % 2 === 0 ? -1 : 1;
          sum += sign * Math.sin(harmonic * x) / harmonic;
        }
        return (2 / Math.PI) * sum;
      }
      let sum = 0;
      for (let index = 0; index < terms; index += 1) {
        const harmonic = 2 * index + 1;
        sum += Math.sin(harmonic * x) / harmonic;
      }
      return (4 / Math.PI) * sum;
    }
    function buildGrid() {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      const ticks = [
        { label: '-π', value: -Math.PI },
        { label: '-π/2', value: -Math.PI / 2 },
        { label: '0', value: 0 },
        { label: 'π/2', value: Math.PI / 2 },
        { label: 'π', value: Math.PI },
      ];
      ticks.forEach((tick) => {
        const sx = xToSvg(tick.value);
        grid.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        grid.push('<text x="' + (sx - 12) + '" y="' + (height - padding + 18) + '" fill="#62708d" font-size="11">' + tick.label + '</text>');
      });
      [-1, -0.5, 0, 0.5, 1].forEach((tick) => {
        const sy = yToSvg(tick);
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />');
      });
      grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#6d7da6" stroke-width="1.5" />');
      grid.push('<line x1="' + xToSvg(0) + '" x2="' + xToSvg(0) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.5" />');
      return grid.join('');
    }
    function buildObservation(preset, terms) {
      if (preset === 'triangle') {
        return terms < 6
          ? '三角波比较平滑，少量低频谐波就能先搭出轮廓。'
          : '三角波高频系数衰减更快，所以逼近通常比方波更快更稳。';
      }
      if (terms < 5) return '现在主要是低频项在搭骨架，所以只能先看到整体轮廓。';
      if (preset === 'square' || preset === 'sawtooth') return '项数增加后跳跃附近仍会保留波纹，这就是典型的 Gibbs 现象。';
      return '继续增加项数，局部尖角会被逐渐修补，但高频细节需要更多谐波。';
    }
    function draw() {
      const preset = presetEl.value;
      const terms = Number(termsEl.value);
      const phase = Number(phaseEl.value);
      termsValueEl.textContent = String(terms);
      phaseValueEl.textContent = formatNumber(phase);
      focusEl.textContent = focusText;

      const targetPoints = [];
      const approxPoints = [];
      let error = 0;
      const samples = 240;
      for (let index = 0; index <= samples; index += 1) {
        const x = xMin + ((xMax - xMin) * index) / samples;
        const shifted = x - phase;
        const target = targetValue(preset, shifted);
        const approx = partialSum(preset, shifted, terms);
        targetPoints.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(x) + ' ' + yToSvg(target));
        approxPoints.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(x) + ' ' + yToSvg(approx));
        error += Math.pow(target - approx, 2);
      }
      const mse = error / (samples + 1);

      seriesLabelEl.textContent = waveformLabel(preset) + ' 的前 ' + terms + ' 项部分和，当前相位偏移约 ' + formatNumber(phase) + '。';
      errorLabelEl.textContent = '采样均方误差约 ' + formatNumber(mse, 3) + '。';
      observationLabelEl.textContent = buildObservation(preset, terms);

      graph.innerHTML = [
        buildGrid(),
        '<line x1="' + xToSvg(-Math.PI) + '" x2="' + xToSvg(-Math.PI) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(15,157,122,0.3)" stroke-width="2" />',
        '<line x1="' + xToSvg(Math.PI) + '" x2="' + xToSvg(Math.PI) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(15,157,122,0.3)" stroke-width="2" />',
        '<path d="' + targetPoints.join(' ') + '" fill="none" stroke="#d97706" stroke-width="3" stroke-dasharray="10 6" />',
        '<path d="' + approxPoints.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />',
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    draw();
    presetEl.addEventListener('change', draw);
    termsEl.addEventListener('input', draw);
    phaseEl.addEventListener('input', draw);
  `;
}
