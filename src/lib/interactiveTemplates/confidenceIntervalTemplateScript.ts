import { toScriptValue } from './base.ts';

export function buildConfidenceIntervalTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const sampleSizeEl = document.getElementById('slider-sample-size');
    const intervalCountEl = document.getElementById('slider-interval-count');
    const rerunButton = document.getElementById('rerun-button');
    const sampleSizeValueEl = document.getElementById('value-sample-size');
    const intervalCountValueEl = document.getElementById('value-interval-count');
    const populationLabelEl = document.getElementById('population-label');
    const coverageLabelEl = document.getElementById('coverage-label');
    const marginLabelEl = document.getElementById('margin-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const trueMean = 0.8;
    const sigma = 1.2;
    const xMin = -2.6;
    const xMax = 4.2;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};

    function formatNumber(value, digits = 2) { return Number(value).toFixed(digits).replace(/\\.?0+$/, ''); }
    function xToSvg(value) { return padding + ((value - xMin) / (xMax - xMin)) * (width - padding * 2); }
    function zValue(level) { return level === '90' ? 1.645 : level === '99' ? 2.576 : 1.96; }
    function randomNormal() {
      const u1 = 1 - Math.random();
      const u2 = Math.random();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    function simulateIntervals() {
      const level = presetEl.value;
      const sampleSize = Number(sampleSizeEl.value);
      const count = Number(intervalCountEl.value);
      const margin = zValue(level) * sigma / Math.sqrt(sampleSize);
      const intervals = [];
      for (let index = 0; index < count; index += 1) {
        let sum = 0;
        for (let sampleIndex = 0; sampleIndex < sampleSize; sampleIndex += 1) {
          sum += trueMean + sigma * randomNormal();
        }
        const mean = sum / sampleSize;
        intervals.push({
          lower: mean - margin,
          mean,
          upper: mean + margin,
        });
      }
      return { intervals, margin };
    }
    function draw() {
      const { intervals, margin } = simulateIntervals();
      const covered = intervals.filter((interval) => interval.lower <= trueMean && interval.upper >= trueMean).length;
      sampleSizeValueEl.textContent = String(sampleSizeEl.value);
      intervalCountValueEl.textContent = String(intervalCountEl.value);
      populationLabelEl.textContent = '总体均值 μ = ' + formatNumber(trueMean) + '，总体标准差 σ = ' + formatNumber(sigma) + '。';
      coverageLabelEl.textContent = covered + ' / ' + intervals.length + ' 条区间覆盖了真实均值，经验覆盖率约 ' + formatNumber((covered / intervals.length) * 100, 1) + '%。';
      marginLabelEl.textContent = '单条区间半宽约 ' + formatNumber(margin, 3) + '。样本量越大，半宽通常越小。';
      focusEl.textContent = focusText;

      const rows = intervals.map((interval, index) => {
        const y = padding + 18 + index * ((height - padding * 2 - 20) / intervals.length);
        const covers = interval.lower <= trueMean && interval.upper >= trueMean;
        const color = covers ? '#0f9d7a' : '#d97706';
        return [
          '<line x1="' + xToSvg(interval.lower) + '" x2="' + xToSvg(interval.upper) + '" y1="' + y + '" y2="' + y + '" stroke="' + color + '" stroke-width="4" stroke-linecap="round" />',
          '<circle cx="' + xToSvg(interval.mean) + '" cy="' + y + '" r="4.5" fill="' + color + '" />',
        ].join('');
      }).join('');

      const axisTicks = [];
      for (let tick = -2; tick <= 4; tick += 1) {
        const x = xToSvg(tick);
        axisTicks.push('<line x1="' + x + '" x2="' + x + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        axisTicks.push('<text x="' + (x - 6) + '" y="' + (height - padding + 18) + '" fill="#62708d" font-size="11">' + tick + '</text>');
      }

      graph.innerHTML = [
        '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />',
        ...axisTicks,
        '<line x1="' + xToSvg(trueMean) + '" x2="' + xToSvg(trueMean) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#2457d6" stroke-width="3" stroke-dasharray="8 6" />',
        '<text x="' + (xToSvg(trueMean) + 8) + '" y="' + (padding + 16) + '" fill="#2457d6" font-size="13" font-weight="700">真实均值 μ</text>',
        rows,
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    draw();
    presetEl.addEventListener('change', draw);
    sampleSizeEl.addEventListener('input', draw);
    intervalCountEl.addEventListener('input', draw);
    rerunButton.addEventListener('click', draw);
  `;
}
