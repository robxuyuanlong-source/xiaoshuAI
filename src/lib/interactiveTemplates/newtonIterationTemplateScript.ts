import { toScriptValue } from './base.ts';

export function buildNewtonIterationTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const guessEl = document.getElementById('slider-guess');
    const stepsEl = document.getElementById('slider-steps');
    const guessValueEl = document.getElementById('value-guess');
    const stepsValueEl = document.getElementById('value-steps');
    const formulaLabelEl = document.getElementById('formula-label');
    const estimateLabelEl = document.getElementById('estimate-label');
    const convergenceLabelEl = document.getElementById('convergence-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 44;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const presets = {
      quadratic: {
        defaultGuess: 1.8,
        derivative: (x) => 2 * x,
        domain: [-0.4, 2.4],
        fn: (x) => x * x - 2,
        formula: 'xₙ₊₁ = xₙ - (xₙ² - 2) / (2xₙ)',
        guessRange: [0.4, 2.4, 0.05],
        label: 'f(x) = x² - 2',
        root: Math.SQRT2,
      },
      cubic: {
        defaultGuess: 1.7,
        derivative: (x) => 3 * x * x - 1,
        domain: [0.8, 2.1],
        fn: (x) => x * x * x - x - 2,
        formula: 'xₙ₊₁ = xₙ - (xₙ³ - xₙ - 2) / (3xₙ² - 1)',
        guessRange: [0.8, 2.1, 0.05],
        label: 'f(x) = x³ - x - 2',
        root: 1.5213797,
      },
      cosine: {
        defaultGuess: 1.0,
        derivative: (x) => -Math.sin(x) - 1,
        domain: [-0.2, 1.4],
        fn: (x) => Math.cos(x) - x,
        formula: 'xₙ₊₁ = xₙ - (cos xₙ - xₙ) / (-sin xₙ - 1)',
        guessRange: [0.0, 1.4, 0.02],
        label: 'f(x) = cos(x) - x',
        root: 0.7390851,
      },
    };

    function formatNumber(value, digits = 3) {
      return Number(value).toFixed(digits).replace(/\\.?0+$/, '');
    }
    function expandRange(min, max) {
      const span = Math.max(0.4, max - min);
      return { min: min - span * 0.14, max: max + span * 0.14 };
    }
    function xToSvg(x, domain) {
      return padding + ((x - domain[0]) / Math.max(1e-6, domain[1] - domain[0])) * (width - padding * 2);
    }
    function yToSvg(y, range) {
      return height - padding - ((y - range.min) / Math.max(1e-6, range.max - range.min)) * (height - padding * 2);
    }
    function buildGrid(domain, range) {
      const lines = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      for (let index = 0; index <= 6; index += 1) {
        const x = domain[0] + ((domain[1] - domain[0]) * index) / 6;
        const y = range.min + ((range.max - range.min) * index) / 6;
        lines.push('<line x1="' + xToSvg(x, domain) + '" x2="' + xToSvg(x, domain) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        lines.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(y, range) + '" y2="' + yToSvg(y, range) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      lines.push('<line x1="' + xToSvg(0, domain) + '" x2="' + xToSvg(0, domain) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.3" />');
      lines.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0, range) + '" y2="' + yToSvg(0, range) + '" stroke="#6d7da6" stroke-width="1.3" />');
      return lines.join('');
    }
    function buildCurve(spec, domain, range) {
      const points = [];
      for (let index = 0; index <= 160; index += 1) {
        const x = domain[0] + ((domain[1] - domain[0]) * index) / 160;
        points.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(x, domain) + ' ' + yToSvg(spec.fn(x), range));
      }
      return '<path d="' + points.join(' ') + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />';
    }
    function buildTangent(spec, current, fx, slope, domain, range) {
      const startX = domain[0];
      const endX = domain[1];
      const startY = fx + slope * (startX - current);
      const endY = fx + slope * (endX - current);
      return '<line x1="' + xToSvg(startX, domain) + '" y1="' + yToSvg(startY, range) + '" x2="' + xToSvg(endX, domain) + '" y2="' + yToSvg(endY, range) + '" stroke="#d97706" stroke-width="2.8" stroke-linecap="round" />';
    }
    function getIterations(spec, initialGuess, steps) {
      const transitions = [];
      let current = initialGuess;
      for (let index = 0; index < steps; index += 1) {
        const fx = spec.fn(current);
        const slope = spec.derivative(current);
        if (Math.abs(slope) < 1e-6) {
          break;
        }
        const next = current - fx / slope;
        transitions.push({ current, fx, next, slope });
        current = next;
      }
      return transitions;
    }
    function getConvergenceText(spec, transition, stepSize) {
      const residual = Math.abs(transition.fx);
      const rootError = Math.abs(transition.next - spec.root);
      if (Math.abs(transition.slope) < 0.08) {
        return '当前切线几乎水平，更新会变得不稳定，说明初始猜测落在危险区域附近。';
      }
      if (stepSize < 0.0005) {
        return 'xₙ 与 xₙ₊₁ 已几乎重合，迭代正在稳定收敛到零点附近。';
      }
      if (residual < 0.01) {
        return '当前函数值已经很小，说明切线给出的下一个落点非常接近真实零点。';
      }
      if (rootError > Math.abs(transition.current - spec.root)) {
        return '这一步没有更靠近真实零点，说明当前起点还不在最理想的吸引区。';
      }
      return '切线把曲线局部近似成直线，再把直线与 x 轴的交点当作更好的下一次估计。';
    }
    function draw() {
      const spec = presets[presetEl.value];
      const initialGuess = Number(guessEl.value);
      const steps = Number(stepsEl.value);
      const transitions = getIterations(spec, initialGuess, steps);
      const activeTransition = transitions[transitions.length - 1] || {
        current: initialGuess,
        fx: spec.fn(initialGuess),
        next: initialGuess,
        slope: spec.derivative(initialGuess),
      };
      const values = [];
      for (let index = 0; index <= 120; index += 1) {
        const x = spec.domain[0] + ((spec.domain[1] - spec.domain[0]) * index) / 120;
        values.push(spec.fn(x));
      }
      transitions.forEach((transition) => {
        values.push(transition.fx);
        values.push(0);
      });
      const range = expandRange(Math.min(...values), Math.max(...values));
      const stepSize = Math.abs(activeTransition.next - activeTransition.current);

      guessValueEl.textContent = formatNumber(initialGuess, 2);
      stepsValueEl.textContent = String(steps);
      formulaLabelEl.textContent = spec.label + '，' + spec.formula;
      estimateLabelEl.textContent =
        'xₙ ≈ ' +
        formatNumber(activeTransition.current) +
        '，f(xₙ) ≈ ' +
        formatNumber(activeTransition.fx) +
        '，xₙ₊₁ ≈ ' +
        formatNumber(activeTransition.next) +
        '。';
      convergenceLabelEl.textContent =
        getConvergenceText(spec, activeTransition, stepSize) +
        ' 真实零点误差约 ' +
        formatNumber(Math.abs(activeTransition.next - spec.root), 4) +
        '。';
      focusEl.textContent = focusText;

      const paths = transitions.map((transition, index) => {
        const opacity = index === transitions.length - 1 ? 1 : 0.26 + index * 0.12;
        const axisX = xToSvg(transition.current, spec.domain);
        const curveY = yToSvg(transition.fx, range);
        const nextX = xToSvg(transition.next, spec.domain);
        const axisY = yToSvg(0, range);
        const label = index === transitions.length - 1 ? 'xₙ' : 'x' + index;
        return [
          '<line x1="' + axisX + '" y1="' + axisY + '" x2="' + axisX + '" y2="' + curveY + '" stroke="rgba(15,157,122,' + opacity + ')" stroke-width="3" stroke-dasharray="8 6" />',
          '<line x1="' + axisX + '" y1="' + curveY + '" x2="' + nextX + '" y2="' + axisY + '" stroke="rgba(15,157,122,' + opacity + ')" stroke-width="4" stroke-linecap="round" />',
          '<circle cx="' + axisX + '" cy="' + curveY + '" r="6" fill="rgba(15,157,122,' + opacity + ')" />',
          '<text x="' + (axisX + 10) + '" y="' + (curveY - 10) + '" fill="rgba(15,157,122,' + Math.max(opacity, 0.55) + ')" font-size="12" font-weight="700">' + label + '</text>',
        ].join('');
      }).join('');

      graph.innerHTML = [
        buildGrid(spec.domain, range),
        buildCurve(spec, spec.domain, range),
        buildTangent(spec, activeTransition.current, activeTransition.fx, activeTransition.slope, spec.domain, range),
        paths,
        '<circle cx="' + xToSvg(spec.root, spec.domain) + '" cy="' + yToSvg(0, range) + '" r="6" fill="#8b5cf6" />',
        '<text x="' + (xToSvg(spec.root, spec.domain) + 10) + '" y="' + (yToSvg(0, range) - 12) + '" fill="#8b5cf6" font-size="12" font-weight="700">真实零点</text>',
        '<circle cx="' + xToSvg(activeTransition.next, spec.domain) + '" cy="' + yToSvg(0, range) + '" r="7" fill="#d97706" />',
        '<text x="' + (xToSvg(activeTransition.next, spec.domain) + 10) + '" y="' + (yToSvg(0, range) + 24) + '" fill="#d97706" font-size="12" font-weight="700">xₙ₊₁</text>',
      ].join('');
    }
    function applyPreset(preset) {
      const spec = presets[preset];
      guessEl.min = String(spec.guessRange[0]);
      guessEl.max = String(spec.guessRange[1]);
      guessEl.step = String(spec.guessRange[2]);
      guessEl.value = String(spec.defaultGuess);
    }

    presetEl.value = initialTemplatePreset;
    applyPreset(initialTemplatePreset);
    draw();
    presetEl.addEventListener('change', () => { applyPreset(presetEl.value); draw(); });
    guessEl.addEventListener('input', draw);
    stepsEl.addEventListener('input', draw);
  `;
}
