import { toScriptValue } from './base.ts';

export function buildLimitContinuityTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const distanceEl = document.getElementById('slider-distance');
    const pointValueEl = document.getElementById('slider-point-value');
    const distanceValueEl = document.getElementById('value-distance');
    const pointValueValueEl = document.getElementById('value-point-value');
    const leftLimitLabelEl = document.getElementById('left-limit-label');
    const rightLimitLabelEl = document.getElementById('right-limit-label');
    const limitSummaryLabelEl = document.getElementById('limit-summary-label');
    const verdictLabelEl = document.getElementById('verdict-label');
    const observationLabelEl = document.getElementById('observation-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 44;
    const xMin = -2.4;
    const xMax = 2.4;
    const yMin = -0.7;
    const yMax = 3.1;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const pointDefaults = { continuous: 1, jump: 1.6, removable: 2 };

    function formatNumber(value, digits = 2) {
      return Number(value).toFixed(digits).replace(/\\.?0+$/, '');
    }

    function approxEqual(a, b, tolerance = 0.04) {
      return Math.abs(a - b) <= tolerance;
    }

    function xToSvg(x) {
      return padding + ((x - xMin) / (xMax - xMin)) * (width - padding * 2);
    }

    function yToSvg(y) {
      return height - padding - ((y - yMin) / (yMax - yMin)) * (height - padding * 2);
    }

    function buildScenario(preset) {
      if (preset === 'continuous') {
        return {
          defaultPointValue: pointDefaults.continuous,
          evaluate(x) { return 0.35 * x * x + 0.85 * x + 1; },
          label: '原本连续',
          leftLimit: 1,
          openPoints: [1],
          rightLimit: 1,
        };
      }

      if (preset === 'jump') {
        return {
          defaultPointValue: pointDefaults.jump,
          evaluate(x) { return x < 0 ? x + 0.4 : x + 1.6; },
          label: '跳跃间断',
          leftLimit: 0.4,
          openPoints: [0.4, 1.6],
          rightLimit: 1.6,
        };
      }

      return {
        defaultPointValue: pointDefaults.removable,
        evaluate(x) { return x + 1; },
        label: '可去间断',
        leftLimit: 1,
        openPoints: [1],
        rightLimit: 1,
      };
    }

    function buildGrid() {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      [-2, -1, 0, 1, 2].forEach((tick) => {
        const sx = xToSvg(tick);
        grid.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        grid.push('<text x="' + (sx - 6) + '" y="' + (height - padding + 18) + '" fill="#62708d" font-size="11">' + tick + '</text>');
      });
      [0, 1, 2, 3].forEach((tick) => {
        const sy = yToSvg(tick);
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />');
        grid.push('<text x="' + (padding - 24) + '" y="' + (sy + 4) + '" fill="#62708d" font-size="11">' + tick + '</text>');
      });
      grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#6d7da6" stroke-width="1.5" />');
      grid.push('<line x1="' + xToSvg(0) + '" x2="' + xToSvg(0) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.5" stroke-dasharray="7 6" />');
      return grid.join('');
    }

    function buildPath(scenario, start, end) {
      const commands = [];
      const samples = 140;
      for (let index = 0; index <= samples; index += 1) {
        const x = start + ((end - start) * index) / samples;
        const y = scenario.evaluate(x);
        commands.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(x) + ' ' + yToSvg(y));
      }
      return commands.join(' ');
    }

    function buildVerdict(state) {
      if (!state.hasTwoSidedLimit) {
        return '左右极限不相等，所以这里无论把 f(0) 改成多少，都不连续。';
      }

      if (state.isContinuous) {
        return '左极限、右极限和 f(0) 一致，这一点连续。';
      }

      return '左右极限已经对齐，但 f(0) 还没落在同一个值上，所以连续性被点值破坏。';
    }

    function buildObservation(state) {
      if (!state.hasTwoSidedLimit) {
        return '先别急着看点值；只要左右两边靠近的目标不同，连续性就已经失败了。';
      }

      if (state.scenario.label === '可去间断' && state.isContinuous) {
        return '你已经把“洞”补到了极限位置，可去间断被修复了。';
      }

      if (state.scenario.label === '原本连续' && !state.isContinuous) {
        return '底层曲线其实是顺滑的，但单独把 f(0) 改坏，连续性也会被打断。';
      }

      return state.h > 0.2
        ? '继续缩小 h，会更清楚地看到左右取值都在朝哪个数靠近。'
        : '现在 h 已经很小，可以把“逼近趋势”和“点上取值”分开判断。';
    }

    function createState(scenario) {
      const h = Number(distanceEl.value);
      const pointValue = Number(pointValueEl.value);
      const leftX = -h;
      const rightX = h;
      const leftValue = scenario.evaluate(leftX);
      const rightValue = scenario.evaluate(rightX);
      const hasTwoSidedLimit = approxEqual(scenario.leftLimit, scenario.rightLimit);
      const isContinuous = hasTwoSidedLimit && approxEqual(pointValue, scenario.leftLimit);

      return {
        h,
        hasTwoSidedLimit,
        isContinuous,
        leftValue,
        leftX,
        pointValue,
        rightValue,
        rightX,
        scenario,
      };
    }

    function updateMetrics(state) {
      distanceValueEl.textContent = formatNumber(state.h);
      pointValueValueEl.textContent = formatNumber(state.pointValue);
      leftLimitLabelEl.textContent = 'x = ' + formatNumber(state.leftX) + ' 时，f(x) = ' + formatNumber(state.leftValue) + '，左侧趋势朝 ' + formatNumber(state.scenario.leftLimit) + ' 靠近。';
      rightLimitLabelEl.textContent = 'x = ' + formatNumber(state.rightX) + ' 时，f(x) = ' + formatNumber(state.rightValue) + '，右侧趋势朝 ' + formatNumber(state.scenario.rightLimit) + ' 靠近。';
      limitSummaryLabelEl.textContent = '左极限 = ' + formatNumber(state.scenario.leftLimit) + '，右极限 = ' + formatNumber(state.scenario.rightLimit) + '，当前 f(0) = ' + formatNumber(state.pointValue) + '。';
      verdictLabelEl.textContent = buildVerdict(state);
      observationLabelEl.textContent = buildObservation(state);
      focusEl.textContent = focusText;
    }

    function buildOpenPoint(y) {
      return '<circle cx="' + xToSvg(0) + '" cy="' + yToSvg(y) + '" r="8" fill="#ffffff" stroke="#2457d6" stroke-width="3" />';
    }

    function renderGraph(state) {
      const leftPath = buildPath(state.scenario, xMin, -0.02);
      const rightPath = buildPath(state.scenario, 0.02, xMax);
      const openPoints = state.scenario.openPoints.map((point) => buildOpenPoint(point)).join('');

      graph.innerHTML = [
        buildGrid(),
        '<path d="' + leftPath + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />',
        '<path d="' + rightPath + '" fill="none" stroke="#2457d6" stroke-width="4" stroke-linecap="round" />',
        '<line x1="' + xToSvg(state.leftX) + '" x2="' + xToSvg(state.leftX) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(state.leftValue) + '" stroke="rgba(217,119,6,0.28)" stroke-dasharray="6 5" />',
        '<line x1="' + xToSvg(state.rightX) + '" x2="' + xToSvg(state.rightX) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(state.rightValue) + '" stroke="rgba(15,157,122,0.28)" stroke-dasharray="6 5" />',
        openPoints,
        '<circle cx="' + xToSvg(state.leftX) + '" cy="' + yToSvg(state.leftValue) + '" r="8" fill="#d97706" />',
        '<circle cx="' + xToSvg(state.rightX) + '" cy="' + yToSvg(state.rightValue) + '" r="8" fill="#0f9d7a" />',
        '<circle cx="' + xToSvg(0) + '" cy="' + yToSvg(state.pointValue) + '" r="8" fill="#7c3aed" />',
      ].join('');
    }

    function draw(resetPointValue = false) {
      const scenario = buildScenario(presetEl.value);
      if (resetPointValue) {
        pointValueEl.value = String(scenario.defaultPointValue);
      }
      const state = createState(scenario);
      updateMetrics(state);
      renderGraph(state);
    }

    presetEl.value = initialTemplatePreset;
    pointValueEl.value = String(pointDefaults[initialTemplatePreset] ?? pointDefaults.removable);
    draw();
    presetEl.addEventListener('change', () => draw(true));
    distanceEl.addEventListener('input', () => draw());
    pointValueEl.addEventListener('input', () => draw());
  `;
}
