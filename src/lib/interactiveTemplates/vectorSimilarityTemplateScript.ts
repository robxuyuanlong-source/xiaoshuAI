import { toScriptValue } from './base.ts';

export function buildVectorSimilarityTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const angleEl = document.getElementById('slider-angle');
    const lengthEl = document.getElementById('slider-length');
    const angleValueEl = document.getElementById('value-angle');
    const lengthValueEl = document.getElementById('value-length');
    const pairLabelEl = document.getElementById('pair-label');
    const cosineValueEl = document.getElementById('cosine-value');
    const dotValueEl = document.getElementById('dot-value');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const axisLimit = 2.2;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const baseLength = 1.25;
    const scenarios = {
      related: { angle: 18, length: 1.15, label: '“猫” vs “小猫”' },
      topical: { angle: 46, length: 1.2, label: '“猫” vs “宠物”' },
      unrelated: { angle: 92, length: 1.0, label: '“猫” vs “微积分”' },
      opposite: { angle: 156, length: 1.1, label: '“上升” vs “下降”' },
    };

    function formatNumber(value, digits = 2) { return Number(value).toFixed(digits).replace(/\\.?0+$/, ''); }
    function xToSvg(x) { return padding + ((x + axisLimit) / (axisLimit * 2)) * (width - padding * 2); }
    function yToSvg(y) { return height - padding - ((y + axisLimit) / (axisLimit * 2)) * (height - padding * 2); }
    function degreesToRadians(value) { return (value * Math.PI) / 180; }
    function getSimilarityReading(cosine) {
      if (cosine > 0.86) return '方向非常接近，通常可理解为语义高度相似。';
      if (cosine > 0.5) return '方向仍比较接近，常见于主题相关或上下位概念。';
      if (cosine > 0.1) return '方向只部分重合，说明有一定联系，但不算非常像。';
      if (cosine > -0.25) return '几乎正交，说明两者共享信息很少。';
      return '方向明显相反，表示语义或趋势上可能相互对立。';
    }
    function buildGrid() {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      for (let value = -2; value <= 2; value += 1) {
        const sx = xToSvg(value);
        const sy = yToSvg(value);
        grid.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />');
      }
      grid.push('<line x1="' + xToSvg(0) + '" x2="' + xToSvg(0) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.5" />');
      grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#6d7da6" stroke-width="1.5" />');
      return grid.join('');
    }
    function vectorPath(x, y, color, label) {
      return [
        '<line x1="' + xToSvg(0) + '" y1="' + yToSvg(0) + '" x2="' + xToSvg(x) + '" y2="' + yToSvg(y) + '" stroke="' + color + '" stroke-width="4" stroke-linecap="round" />',
        '<circle cx="' + xToSvg(x) + '" cy="' + yToSvg(y) + '" r="7" fill="' + color + '" />',
        '<text x="' + (xToSvg(x) + 10) + '" y="' + (yToSvg(y) - 10) + '" fill="' + color + '" font-size="13" font-weight="700">' + label + '</text>',
      ].join('');
    }
    function draw() {
      const angle = Number(angleEl.value);
      const candidateLength = Number(lengthEl.value);
      const radians = degreesToRadians(angle);
      const vectorA = { x: baseLength, y: 0 };
      const vectorB = {
        x: candidateLength * Math.cos(radians),
        y: candidateLength * Math.sin(radians),
      };
      const projectionLength = candidateLength * Math.cos(radians);
      const cosine = Math.cos(radians);
      const dot = baseLength * projectionLength;

      angleValueEl.textContent = formatNumber(angle, 0) + '°';
      lengthValueEl.textContent = formatNumber(candidateLength);
      pairLabelEl.textContent = scenarios[presetEl.value].label;
      cosineValueEl.textContent = 'cos θ ≈ ' + formatNumber(cosine) + '。' + getSimilarityReading(cosine);
      dotValueEl.textContent = '点积 ≈ ' + formatNumber(dot) + '，投影长度 ≈ ' + formatNumber(projectionLength) + '。';
      focusEl.textContent = focusText;

      const arcRadius = 58;
      const arcPoints = [];
      const steps = Math.max(8, Math.round(angle / 6));
      for (let index = 0; index <= steps; index += 1) {
        const stepAngle = degreesToRadians((angle * index) / steps);
        const x = arcRadius * Math.cos(stepAngle);
        const y = arcRadius * Math.sin(stepAngle);
        arcPoints.push((index === 0 ? 'M' : 'L') + ' ' + (xToSvg(0) + x * 0.65) + ' ' + (yToSvg(0) - y * 0.65));
      }

      graph.innerHTML = [
        buildGrid(),
        '<line x1="' + xToSvg(vectorB.x) + '" y1="' + yToSvg(vectorB.y) + '" x2="' + xToSvg(projectionLength) + '" y2="' + yToSvg(0) + '" stroke="#0f9d7a" stroke-width="3" stroke-dasharray="8 6" />',
        '<line x1="' + xToSvg(0) + '" y1="' + yToSvg(0) + '" x2="' + xToSvg(projectionLength) + '" y2="' + yToSvg(0) + '" stroke="#0f9d7a" stroke-width="4" stroke-linecap="round" />',
        vectorPath(vectorA.x, vectorA.y, '#2457d6', '查询词向量'),
        vectorPath(vectorB.x, vectorB.y, '#d97706', '候选词向量'),
        '<path d="' + arcPoints.join(' ') + '" fill="none" stroke="#8b5cf6" stroke-width="3" stroke-linecap="round" />',
        '<text x="' + (xToSvg(0) + 48) + '" y="' + (yToSvg(0) - 18) + '" fill="#8b5cf6" font-size="13" font-weight="700">θ</text>',
        '<text x="' + (xToSvg(projectionLength) + 8) + '" y="' + (yToSvg(0) - 10) + '" fill="#0f9d7a" font-size="13" font-weight="700">投影</text>',
      ].join('');
    }
    function applyPreset(preset) {
      const scenario = scenarios[preset];
      angleEl.value = String(scenario.angle);
      lengthEl.value = String(scenario.length);
    }

    presetEl.value = initialTemplatePreset;
    applyPreset(initialTemplatePreset);
    draw();
    presetEl.addEventListener('change', () => { applyPreset(presetEl.value); draw(); });
    angleEl.addEventListener('input', draw);
    lengthEl.addEventListener('input', draw);
  `;
}
