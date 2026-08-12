import { toScriptValue } from './base.ts';

export function buildEpsilonDeltaTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const epsilonEl = document.getElementById('slider-epsilon');
    const deltaEl = document.getElementById('slider-delta');
    const epsilonValueEl = document.getElementById('value-epsilon');
    const deltaValueEl = document.getElementById('value-delta');
    const statementLabelEl = document.getElementById('statement-label');
    const maxGapLabelEl = document.getElementById('max-gap-label');
    const verdictLabelEl = document.getElementById('verdict-label');
    const deltaHintLabelEl = document.getElementById('delta-hint-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};

    function formatNumber(value, digits = 2) {
      return Number(value).toFixed(digits).replace(/\\.?0+$/, '');
    }

    function getPresetConfig(preset) {
      if (preset === 'absolute') {
        return {
          domain: { max: 1.25, min: -1.25 },
          label: '|x|',
          limit: 0,
          range: { max: 1.2, min: -1.05 },
          safeDelta(epsilon) { return Math.min(1.1, epsilon); },
          evaluate(x) { return Math.abs(x); },
        };
      }

      if (preset === 'sine') {
        return {
          domain: { max: 1.35, min: -1.35 },
          label: 'sin(2x)',
          limit: 0,
          range: { max: 1.15, min: -1.15 },
          safeDelta(epsilon) { return Math.min(1.1, Math.asin(Math.min(0.98, epsilon)) / 2); },
          evaluate(x) { return Math.sin(2 * x); },
        };
      }

      return {
        domain: { max: 1.25, min: -1.25 },
        label: 'x^2',
        limit: 0,
        range: { max: 1.2, min: -1.05 },
        safeDelta(epsilon) { return Math.min(1.1, Math.sqrt(epsilon)); },
        evaluate(x) { return x * x; },
      };
    }

    function xToSvg(x, domain) {
      return padding + ((x - domain.min) / (domain.max - domain.min)) * (width - padding * 2);
    }

    function yToSvg(y, range) {
      return height - padding - ((y - range.min) / (range.max - range.min)) * (height - padding * 2);
    }

    function buildGrid(domain, range) {
      const parts = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      for (let tick = -1; tick <= 1; tick += 0.5) {
        const sx = xToSvg(tick, domain);
        parts.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        parts.push('<text x="' + (sx - 8) + '" y="' + (height - padding + 18) + '" fill="#62708d" font-size="11">' + formatNumber(tick, 1) + '</text>');
      }
      const yTicks = range.min < -0.2 ? [-1, -0.5, 0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];
      yTicks.forEach((tick) => {
        if (tick < range.min || tick > range.max) return;
        const sy = yToSvg(tick, range);
        parts.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />');
        parts.push('<text x="' + (padding - 28) + '" y="' + (sy + 4) + '" fill="#62708d" font-size="11">' + formatNumber(tick, 2) + '</text>');
      });
      parts.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0, range) + '" y2="' + yToSvg(0, range) + '" stroke="#6d7da6" stroke-width="1.5" />');
      parts.push('<line x1="' + xToSvg(0, domain) + '" x2="' + xToSvg(0, domain) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.5" />');
      return parts.join('');
    }

    function buildObservation(maxGap, epsilon, delta, targetDelta) {
      if (maxGap <= epsilon) return '当前 delta 已经足够小，整个蓝色邻域的像都被压进绿色 epsilon 带里。';
      if (delta > targetDelta * 1.2) return '现在 delta 明显偏大，边界点已经把函数值带出了 epsilon 带。';
      return '继续略微缩小 delta，直到整个邻域内最远的点也落进 epsilon 带。';
    }

    function draw() {
      const preset = presetEl.value;
      const epsilon = Number(epsilonEl.value);
      const delta = Number(deltaEl.value);
      const config = getPresetConfig(preset);
      const safeDelta = config.safeDelta(epsilon);
      const samples = 240;
      const curve = [];
      let maxGap = 0;

      for (let index = 0; index <= samples; index += 1) {
        const x = config.domain.min + ((config.domain.max - config.domain.min) * index) / samples;
        const y = config.evaluate(x);
        curve.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(x, config.domain) + ' ' + yToSvg(y, config.range));
        if (Math.abs(x) <= delta) {
          maxGap = Math.max(maxGap, Math.abs(y - config.limit));
        }
      }

      const withinBand = maxGap <= epsilon;

      epsilonValueEl.textContent = formatNumber(epsilon);
      deltaValueEl.textContent = formatNumber(delta);
      statementLabelEl.textContent = '想证明当 x 接近 0 时，' + config.label + ' 接近 0；当前在尝试让 |f(x)-0| < ' + formatNumber(epsilon) + '。';
      maxGapLabelEl.textContent = '在 |x| < ' + formatNumber(delta) + ' 内，函数值与极限的最大偏差约为 ' + formatNumber(maxGap, 3) + '。';
      verdictLabelEl.textContent = withinBand
        ? '成立：当前 delta 足以保证整个邻域都落进 epsilon 带。'
        : '还不成立：当前 delta 邻域里至少还有一些点会把函数值带出 epsilon 带。';
      deltaHintLabelEl.textContent = '一个更稳的 delta 参考值大约是 ' + formatNumber(safeDelta, 3) + '。' + buildObservation(maxGap, epsilon, delta, safeDelta);
      focusEl.textContent = focusText;

      graph.innerHTML = [
        buildGrid(config.domain, config.range),
        '<rect x="' + xToSvg(-delta, config.domain) + '" y="' + padding + '" width="' + (xToSvg(delta, config.domain) - xToSvg(-delta, config.domain)) + '" height="' + (height - padding * 2) + '" fill="rgba(36,87,214,0.12)" stroke="rgba(36,87,214,0.35)" stroke-dasharray="8 6" rx="18" />',
        '<rect x="' + padding + '" y="' + yToSvg(epsilon, config.range) + '" width="' + (width - padding * 2) + '" height="' + (yToSvg(-epsilon, config.range) - yToSvg(epsilon, config.range)) + '" fill="rgba(15,157,122,0.16)" stroke="rgba(15,157,122,0.35)" stroke-dasharray="8 6" rx="18" />',
        '<path d="' + curve.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />',
        '<line x1="' + xToSvg(-delta, config.domain) + '" x2="' + xToSvg(-delta, config.domain) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#2457d6" stroke-width="2" stroke-dasharray="6 6" />',
        '<line x1="' + xToSvg(delta, config.domain) + '" x2="' + xToSvg(delta, config.domain) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#2457d6" stroke-width="2" stroke-dasharray="6 6" />',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(epsilon, config.range) + '" y2="' + yToSvg(epsilon, config.range) + '" stroke="#0f9d7a" stroke-width="2" stroke-dasharray="6 6" />',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(-epsilon, config.range) + '" y2="' + yToSvg(-epsilon, config.range) + '" stroke="#0f9d7a" stroke-width="2" stroke-dasharray="6 6" />',
        '<circle cx="' + xToSvg(-delta, config.domain) + '" cy="' + yToSvg(config.evaluate(-delta), config.range) + '" r="7" fill="#d97706" />',
        '<circle cx="' + xToSvg(delta, config.domain) + '" cy="' + yToSvg(config.evaluate(delta), config.range) + '" r="7" fill="#d97706" />',
        '<circle cx="' + xToSvg(0, config.domain) + '" cy="' + yToSvg(config.limit, config.range) + '" r="7" fill="#0f9d7a" />',
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    draw();
    presetEl.addEventListener('change', draw);
    epsilonEl.addEventListener('input', draw);
    deltaEl.addEventListener('input', draw);
  `;
}
