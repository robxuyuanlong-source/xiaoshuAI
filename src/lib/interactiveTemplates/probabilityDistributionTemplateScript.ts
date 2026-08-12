import { toScriptValue } from './base.ts';

export function buildProbabilityDistributionTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const sliderA = document.getElementById('slider-a');
    const sliderB = document.getElementById('slider-b');
    const sampleSizeEl = document.getElementById('slider-sample-size');
    const labelA = document.getElementById('label-a');
    const labelB = document.getElementById('label-b');
    const valueA = document.getElementById('value-a');
    const valueB = document.getElementById('value-b');
    const sampleSizeValue = document.getElementById('value-sample-size');
    const distributionLabelEl = document.getElementById('distribution-label');
    const distributionStatsEl = document.getElementById('distribution-stats');
    const intervalProbabilityEl = document.getElementById('interval-probability');
    const sampleSummaryEl = document.getElementById('sample-summary');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const sampleButton = document.getElementById('sample-button');
    const resetButton = document.getElementById('reset-button');
    const width = 720;
    const height = 420;
    const padding = 42;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const state = { samples: [] };
    const presetSpecs = {
      normal: { defaults: { a: 0, b: 1.1, sampleSize: 90 }, labels: ['均值 μ', '标准差 σ'], ranges: [[-3, 3, 0.1], [0.6, 2.4, 0.1]] },
      binomial: { defaults: { a: 12, b: 0.45, sampleSize: 90 }, labels: ['试验次数 n', '成功概率 p'], ranges: [[4, 24, 1], [0.1, 0.9, 0.05]] },
    };

    function formatNumber(value, digits = 2) { return Number(value).toFixed(digits).replace(/\\.?0+$/, ''); }
    function formatPercent(value) { return (value * 100).toFixed(1).replace(/\\.0$/, '') + '%'; }
    function setSlider(slider, range, value) {
      slider.min = String(range[0]); slider.max = String(range[1]); slider.step = String(range[2]); slider.value = String(value);
    }
    function standardNormalCdf(z) {
      const sign = z < 0 ? -1 : 1;
      const x = Math.abs(z);
      const t = 1 / (1 + 0.2316419 * x);
      const poly = (((1.330274429 * t - 1.821255978) * t + 1.781477937) * t - 0.356563782) * t + 0.31938153;
      const density = 0.3989422804014327 * Math.exp(-0.5 * x * x);
      const approx = 1 - density * poly * t;
      return sign === 1 ? approx : 1 - approx;
    }
    function buildGrid(xToSvg, yToSvg, xTicks, yMax) {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      xTicks.forEach((tick) => {
        const sx = xToSvg(tick.value);
        grid.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        grid.push('<text x="' + (sx - 8) + '" y="' + (height - padding + 18) + '" fill="#62708d" font-size="11">' + tick.label + '</text>');
      });
      for (let index = 0; index <= 4; index += 1) {
        const value = (yMax * index) / 4;
        const sy = yToSvg(value);
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />');
        if (index > 0) grid.push('<text x="' + (padding - 30) + '" y="' + (sy + 4) + '" fill="#62708d" font-size="11">' + formatNumber(value) + '</text>');
      }
      grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#6d7da6" stroke-width="1.5" />');
      return grid.join('');
    }
    function createNormalModel(mean, sigma) {
      const left = mean - sigma;
      const right = mean + sigma;
      const note = Math.abs(mean) > 1.2
        ? '均值在移动，整条曲线会整体向左或向右平移。'
        : sigma < 0.9
          ? '标准差变小后，曲线更尖，样本会更集中在均值附近。'
          : sigma > 1.6
            ? '标准差变大后，曲线更宽，样本更容易分散到两侧。'
            : '标准差适中时，分布既保持集中，也保留一定离散度。';
      return {
        interval: [left, right],
        intervalProbability: standardNormalCdf((right - mean) / sigma) - standardNormalCdf((left - mean) / sigma),
        intervalText: 'P(' + formatNumber(left) + ' ≤ X ≤ ' + formatNumber(right) + ')',
        kind: 'continuous',
        label: '正态分布 N(μ, σ²)',
        mean,
        note,
        params: 'μ = ' + formatNumber(mean) + '，σ = ' + formatNumber(sigma),
        sampleOne() {
          const u1 = 1 - Math.random();
          const u2 = Math.random();
          const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
          return mean + sigma * z;
        },
        variance: sigma * sigma,
        xMax: mean + sigma * 4,
        xMin: mean - sigma * 4,
        yAt(x) { return Math.exp(-0.5 * Math.pow((x - mean) / sigma, 2)) / (sigma * Math.sqrt(2 * Math.PI)); },
      };
    }
    function createBinomialModel(trials, probability) {
      const masses = [Math.pow(1 - probability, trials)];
      for (let index = 1; index <= trials; index += 1) masses[index] = masses[index - 1] * ((trials - index + 1) / index) * (probability / (1 - probability));
      const mean = trials * probability;
      const variance = trials * probability * (1 - probability);
      const deviation = Math.sqrt(variance);
      const left = Math.max(0, Math.floor(mean - deviation));
      const right = Math.min(trials, Math.ceil(mean + deviation));
      const note = probability < 0.35
        ? '成功概率偏小时，分布重心更靠左，右尾会更明显。'
        : probability > 0.65
          ? '成功概率偏大时，分布重心更靠右，左尾会更明显。'
          : '当 p 接近 0.5 时，分布会更接近对称。';
      return {
        interval: [left, right],
        intervalProbability: masses.slice(left, right + 1).reduce((sum, value) => sum + value, 0),
        intervalText: 'P(' + left + ' ≤ X ≤ ' + right + ')',
        kind: 'discrete',
        label: '二项分布 B(n, p)',
        masses,
        mean,
        note,
        params: 'n = ' + trials + '，p = ' + formatNumber(probability),
        sampleOne() {
          let successes = 0;
          for (let index = 0; index < trials; index += 1) if (Math.random() < probability) successes += 1;
          return successes;
        },
        variance,
        xMax: trials + 0.5,
        xMin: -0.5,
      };
    }
    function getModel() {
      return presetEl.value === 'binomial'
        ? createBinomialModel(Math.round(Number(sliderA.value)), Number(sliderB.value))
        : createNormalModel(Number(sliderA.value), Number(sliderB.value));
    }
    function summarizeSamples(samples) {
      if (!samples.length) return '还没有样本，先点击“追加采样”，再对照理论分布看频率是否开始贴近。';
      const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
      const variance = samples.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / samples.length;
      return '已采样 ' + samples.length + ' 个样本，样本均值约 ' + formatNumber(mean) + '，样本方差约 ' + formatNumber(variance) + '。';
    }
    function renderContinuous(model) {
      const binCount = 16;
      const total = state.samples.length;
      const binWidth = (model.xMax - model.xMin) / binCount;
      const counts = Array.from({ length: binCount }, () => 0);
      state.samples.forEach((sample) => {
        if (sample < model.xMin || sample > model.xMax) return;
        const index = Math.min(binCount - 1, Math.max(0, Math.floor((sample - model.xMin) / binWidth)));
        counts[index] += 1;
      });
      const densities = counts.map((count) => (total ? count / (total * binWidth) : 0));
      const yMax = Math.max(model.yAt(model.mean), ...densities, 0.12) * 1.28;
      const xToSvg = (x) => padding + ((x - model.xMin) / (model.xMax - model.xMin)) * (width - padding * 2);
      const yToSvg = (y) => height - padding - (y / yMax) * (height - padding * 2);
      const xTicks = Array.from({ length: 9 }, (_, index) => {
        const value = model.xMin + ((model.xMax - model.xMin) * index) / 8;
        return { label: formatNumber(value), value };
      });
      const bars = densities.map((value, index) => {
        const left = model.xMin + index * binWidth;
        const right = left + binWidth;
        const x = xToSvg(left) + 2;
        const y = yToSvg(value);
        return '<rect x="' + x + '" y="' + y + '" width="' + (xToSvg(right) - xToSvg(left) - 4) + '" height="' + (height - padding - y) + '" fill="rgba(217,119,6,0.34)" rx="6" />';
      });
      const curvePoints = [];
      for (let index = 0; index <= 220; index += 1) {
        const x = model.xMin + ((model.xMax - model.xMin) * index) / 220;
        curvePoints.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(x) + ' ' + yToSvg(model.yAt(x)));
      }
      return [
        buildGrid(xToSvg, yToSvg, xTicks, yMax),
        '<rect x="' + xToSvg(model.interval[0]) + '" y="' + padding + '" width="' + (xToSvg(model.interval[1]) - xToSvg(model.interval[0])) + '" height="' + (height - padding * 2) + '" fill="rgba(15,157,122,0.08)" />',
        ...bars,
        '<path d="' + curvePoints.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />',
        '<line x1="' + xToSvg(model.mean) + '" x2="' + xToSvg(model.mean) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#0f9d7a" stroke-width="2.2" stroke-dasharray="8 6" />',
      ].join('');
    }
    function renderDiscrete(model) {
      const total = state.samples.length;
      const sampleCounts = Array.from({ length: model.masses.length }, () => 0);
      state.samples.forEach((sample) => { if (sample >= 0 && sample < sampleCounts.length) sampleCounts[sample] += 1; });
      const sampleFrequencies = sampleCounts.map((count) => (total ? count / total : 0));
      const yMax = Math.max(...model.masses, ...sampleFrequencies, 0.12) * 1.28;
      const xToSvg = (x) => padding + ((x - model.xMin) / (model.xMax - model.xMin)) * (width - padding * 2);
      const yToSvg = (y) => height - padding - (y / yMax) * (height - padding * 2);
      const tickStep = model.masses.length > 16 ? 2 : 1;
      const xTicks = Array.from({ length: model.masses.length }, (_, index) => ({ label: String(index), value: index })).filter((tick) => tick.value % tickStep === 0);
      const cellWidth = (width - padding * 2) / model.masses.length;
      const bars = [];
      for (let index = 0; index < model.masses.length; index += 1) {
        const center = xToSvg(index);
        const theoryY = yToSvg(model.masses[index]);
        const sampleY = yToSvg(sampleFrequencies[index]);
        bars.push('<rect x="' + (center - cellWidth * 0.34) + '" y="' + theoryY + '" width="' + (cellWidth * 0.26) + '" height="' + (height - padding - theoryY) + '" fill="rgba(36,87,214,0.9)" rx="6" />');
        bars.push('<rect x="' + (center + cellWidth * 0.04) + '" y="' + sampleY + '" width="' + (cellWidth * 0.26) + '" height="' + (height - padding - sampleY) + '" fill="rgba(217,119,6,0.42)" rx="6" />');
      }
      return [
        buildGrid(xToSvg, yToSvg, xTicks, yMax),
        '<rect x="' + xToSvg(model.interval[0] - 0.5) + '" y="' + padding + '" width="' + (xToSvg(model.interval[1] + 0.5) - xToSvg(model.interval[0] - 0.5)) + '" height="' + (height - padding * 2) + '" fill="rgba(15,157,122,0.08)" />',
        ...bars,
      ].join('');
    }
    function draw() {
      const model = getModel();
      valueA.textContent = formatNumber(sliderA.value, presetEl.value === 'binomial' ? 0 : 2);
      valueB.textContent = formatNumber(sliderB.value);
      sampleSizeValue.textContent = String(sampleSizeEl.value);
      distributionLabelEl.textContent = model.label + '，' + model.params;
      distributionStatsEl.textContent = '均值 ' + formatNumber(model.mean) + '，方差 ' + formatNumber(model.variance);
      intervalProbabilityEl.textContent = model.intervalText + ' ≈ ' + formatPercent(model.intervalProbability);
      sampleSummaryEl.textContent = summarizeSamples(state.samples) + ' ' + model.note;
      focusEl.textContent = focusText;
      graph.innerHTML = model.kind === 'continuous' ? renderContinuous(model) : renderDiscrete(model);
    }
    function applyPreset(preset) {
      const spec = presetSpecs[preset];
      labelA.textContent = spec.labels[0];
      labelB.textContent = spec.labels[1];
      setSlider(sliderA, spec.ranges[0], spec.defaults.a);
      setSlider(sliderB, spec.ranges[1], spec.defaults.b);
      sampleSizeEl.value = String(spec.defaults.sampleSize);
      state.samples = [];
    }
    function handleModelChange() { state.samples = []; draw(); }
    function addSamples() {
      const model = getModel();
      for (let index = 0; index < Number(sampleSizeEl.value); index += 1) state.samples.push(model.sampleOne());
      draw();
    }

    presetEl.value = initialTemplatePreset;
    applyPreset(initialTemplatePreset);
    draw();
    presetEl.addEventListener('change', () => { applyPreset(presetEl.value); draw(); });
    sliderA.addEventListener('input', handleModelChange);
    sliderB.addEventListener('input', handleModelChange);
    sampleSizeEl.addEventListener('input', draw);
    sampleButton.addEventListener('click', addSamples);
    resetButton.addEventListener('click', () => { state.samples = []; draw(); });
  `;
}
