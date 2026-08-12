import { toScriptValue } from './base.ts';

export function buildTaylorSeriesTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const orderEl = document.getElementById('slider-order');
    const centerEl = document.getElementById('slider-center');
    const orderValueEl = document.getElementById('value-order');
    const centerValueEl = document.getElementById('value-center');
    const seriesLabelEl = document.getElementById('series-label');
    const errorLabelEl = document.getElementById('error-label');
    const windowLabelEl = document.getElementById('window-label');
    const observationLabelEl = document.getElementById('observation-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};

    function factorial(value) {
      let result = 1;
      for (let index = 2; index <= value; index += 1) result *= index;
      return result;
    }

    function formatNumber(value, digits = 2) {
      return Number(value).toFixed(digits).replace(/\\.?0+$/, '');
    }

    function getPresetConfig(preset, center) {
      if (preset === 'sine') {
        return {
          domain: { max: 2.6, min: -2.6 },
          label: 'sin(x)',
          safeCenter: center,
          windowRadius: 1,
          yRange: { max: 2.8, min: -2.8 },
          coefficient(order, a) {
            const mod = order % 4;
            const derivative =
              mod === 0 ? Math.sin(a) :
              mod === 1 ? Math.cos(a) :
              mod === 2 ? -Math.sin(a) :
              -Math.cos(a);
            return derivative / factorial(order);
          },
          evaluate(x) { return Math.sin(x); },
        };
      }

      if (preset === 'log1p') {
        const safeCenter = Math.max(-0.75, Math.min(1.2, center));
        return {
          domain: { max: 2.2, min: -0.95 },
          label: 'ln(1+x)',
          safeCenter,
          windowRadius: Math.max(0.22, Math.min(0.9, (1 + safeCenter) * 0.72)),
          yRange: { max: 1.8, min: -3.2 },
          coefficient(order, a) {
            if (order === 0) return Math.log1p(a);
            const sign = order % 2 === 1 ? 1 : -1;
            return sign / (order * Math.pow(1 + a, order));
          },
          evaluate(x) { return Math.log1p(x); },
        };
      }

      return {
        domain: { max: 2.2, min: -2.2 },
        label: 'e^x',
        safeCenter: center,
        windowRadius: 0.9,
        yRange: { max: 9.6, min: -1.2 },
        coefficient(order, a) { return Math.exp(a) / factorial(order); },
        evaluate(x) { return Math.exp(x); },
      };
    }

    function evaluateTaylor(config, center, order, x) {
      let sum = 0;
      for (let index = 0; index <= order; index += 1) {
        sum += config.coefficient(index, center) * Math.pow(x - center, index);
      }
      return sum;
    }

    function xToSvg(x, domain) {
      return padding + ((x - domain.min) / (domain.max - domain.min)) * (width - padding * 2);
    }

    function yToSvg(y, yRange) {
      return height - padding - ((y - yRange.min) / (yRange.max - yRange.min)) * (height - padding * 2);
    }

    function buildGrid(domain, yRange) {
      const lines = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      const xStep = domain.max > 2.3 ? 1 : 0.5;
      for (let tick = Math.ceil(domain.min); tick <= Math.floor(domain.max); tick += xStep) {
        const sx = xToSvg(tick, domain);
        lines.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        lines.push('<text x="' + (sx - 8) + '" y="' + (height - padding + 18) + '" fill="#62708d" font-size="11">' + formatNumber(tick, 1) + '</text>');
      }
      const yTicks = yRange.max <= 3 ? [-3, -2, -1, 0, 1, 2] : [-1, 0, 2, 4, 6, 8];
      yTicks.forEach((tick) => {
        if (tick < yRange.min || tick > yRange.max) return;
        const sy = yToSvg(tick, yRange);
        lines.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />');
        lines.push('<text x="' + (padding - 28) + '" y="' + (sy + 4) + '" fill="#62708d" font-size="11">' + formatNumber(tick, 1) + '</text>');
      });
      lines.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0, yRange) + '" y2="' + yToSvg(0, yRange) + '" stroke="#6d7da6" stroke-width="1.5" />');
      lines.push('<line x1="' + xToSvg(0, domain) + '" x2="' + xToSvg(0, domain) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.5" />');
      return lines.join('');
    }

    function buildObservation(preset, order, error) {
      if (preset === 'log1p') {
        return error < 0.08
          ? 'ln(1+x) 在展开中心附近贴得很紧，但离 x = -1 越近，可稳定近似的窗口会越小。'
          : '现在误差主要是因为你离展开中心太远，或者靠近了 ln(1+x) 的奇点 x = -1。';
      }
      if (order <= 1) return '低阶项先负责搭出切线或基本走势，高阶项再慢慢补弯曲和细节。';
      if (preset === 'sine') return error < 0.08 ? 'sin(x) 的泰勒多项式在中心附近已经很贴近，但离开 a 后仍会逐渐跑偏。' : '把展开中心挪到你最关心的位置，再比较同样阶数时误差怎么变化。';
      return error < 0.12 ? 'e^x 的高阶导数信息正在帮你把局部曲率也补进去。' : '继续提高阶数，或者把展开中心移向你正在观察的区域，近似会明显变好。';
    }

    function draw() {
      const order = Number(orderEl.value);
      const requestedCenter = Number(centerEl.value);
      const preset = presetEl.value;
      const config = getPresetConfig(preset, requestedCenter);
      if (config.safeCenter !== requestedCenter) centerEl.value = String(config.safeCenter);

      const center = Number(centerEl.value);
      const windowStart = Math.max(config.domain.min, center - config.windowRadius);
      const windowEnd = Math.min(config.domain.max, center + config.windowRadius);
      const samples = 240;
      const targetPoints = [];
      const approxPoints = [];
      let localMaxError = 0;

      for (let index = 0; index <= samples; index += 1) {
        const x = config.domain.min + ((config.domain.max - config.domain.min) * index) / samples;
        const target = config.evaluate(x);
        const approx = evaluateTaylor(config, center, order, x);
        targetPoints.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(x, config.domain) + ' ' + yToSvg(Math.max(config.yRange.min, Math.min(config.yRange.max, target)), config.yRange));
        approxPoints.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(x, config.domain) + ' ' + yToSvg(Math.max(config.yRange.min, Math.min(config.yRange.max, approx)), config.yRange));
        if (x >= windowStart && x <= windowEnd) {
          localMaxError = Math.max(localMaxError, Math.abs(target - approx));
        }
      }

      orderValueEl.textContent = String(order);
      centerValueEl.textContent = formatNumber(center);
      seriesLabelEl.textContent = config.label + ' 在 a = ' + formatNumber(center) + ' 的 ' + order + ' 阶泰勒多项式。';
      errorLabelEl.textContent = '在局部窗口内，最大误差约 ' + formatNumber(localMaxError, 3) + '。';
      windowLabelEl.textContent = '[' + formatNumber(windowStart) + ', ' + formatNumber(windowEnd) + '] 是当前重点观察的“局部附近”。';
      observationLabelEl.textContent = buildObservation(preset, order, localMaxError);
      focusEl.textContent = focusText;

      const centerY = config.evaluate(center);
      graph.innerHTML = [
        buildGrid(config.domain, config.yRange),
        '<rect x="' + xToSvg(windowStart, config.domain) + '" y="' + padding + '" width="' + (xToSvg(windowEnd, config.domain) - xToSvg(windowStart, config.domain)) + '" height="' + (height - padding * 2) + '" fill="rgba(36,87,214,0.12)" stroke="rgba(36,87,214,0.28)" stroke-dasharray="8 6" rx="18" />',
        '<line x1="' + xToSvg(center, config.domain) + '" x2="' + xToSvg(center, config.domain) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#0f9d7a" stroke-width="2.5" stroke-dasharray="9 7" />',
        '<path d="' + targetPoints.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />',
        '<path d="' + approxPoints.join(' ') + '" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round" />',
        '<circle cx="' + xToSvg(center, config.domain) + '" cy="' + yToSvg(centerY, config.yRange) + '" r="7" fill="#0f9d7a" />',
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    draw();
    presetEl.addEventListener('change', draw);
    orderEl.addEventListener('input', draw);
    centerEl.addEventListener('input', draw);
  `;
}
