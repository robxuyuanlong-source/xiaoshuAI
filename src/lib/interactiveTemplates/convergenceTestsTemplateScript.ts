import { toScriptValue } from './base.ts';

export function buildConvergenceTestsTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const termsEl = document.getElementById('slider-terms');
    const parameterEl = document.getElementById('slider-parameter');
    const parameterLabelEl = document.getElementById('parameter-label');
    const termsValueEl = document.getElementById('value-terms');
    const parameterValueEl = document.getElementById('value-parameter');
    const seriesLabelEl = document.getElementById('series-label');
    const testLabelEl = document.getElementById('test-label');
    const decisionLabelEl = document.getElementById('decision-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const topPanel = { min: 34, max: 184 };
    const bottomPanel = { min: 236, max: 384 };
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const specs = {
      integral: {
        buildDecision: (parameter) =>
          parameter > 1
            ? '因为 p > 1，积分尾部有限，所以 1/n^p 级数收敛。'
            : '因为 p <= 1，积分面积会一直累加发散，所以级数也发散。',
        buildObservation: (parameter) =>
          parameter > 1
            ? '尾部积分会慢慢压到 0，这对应“剩余尾和可以被控制住”。'
            : '尾部面积迟迟压不下来，说明后面的项总量仍然太大。',
        buildStatistic: (n, parameter) =>
          parameter > 1
            ? Math.pow(n, 1 - parameter) / (parameter - 1)
            : parameter === 1
              ? Math.log(n)
              : (Math.pow(n, 1 - parameter) - 1) / (1 - parameter),
        buildTerm: (n, parameter) => 1 / Math.pow(n, parameter),
        equation: (parameter) => 'Σ 1 / n^' + formatNumber(parameter),
        parameterLabel: '指数 p',
        range: [0.6, 1.8, 0.05, 1.2],
        statisticLabel: (parameter) =>
          parameter > 1 ? '尾部积分 ∫_N^∞ 1/x^p dx' : '累计积分 ∫_1^N 1/x^p dx',
        threshold: null,
      },
      ratio: {
        buildDecision: (parameter) =>
          parameter < 1
            ? '比值极限小于 1，所以级数会几何式收敛。'
            : '比值极限不小于 1，所以项衰减不够快，级数不会收敛。',
        buildObservation: (parameter) =>
          parameter < 1
            ? '每往后一步都再乘一个小于 1 的比例，项会快速缩小。'
            : '相邻项之比没有压到 1 以下，意味着尾部不会被有效缩住。',
        buildStatistic: (_n, parameter) => parameter,
        buildTerm: (n, parameter) => Math.pow(parameter, n - 1),
        equation: (parameter) => 'Σ (' + formatNumber(parameter) + ')^(n-1)',
        parameterLabel: '比值极限 r',
        range: [0.45, 1.2, 0.01, 0.72],
        statisticLabel: () => '|a_(n+1) / a_n|',
        threshold: 1,
      },
      root: {
        buildDecision: (parameter) =>
          parameter < 1
            ? 'n 次根极限小于 1，所以级数绝对收敛。'
            : 'n 次根极限不小于 1，所以级数不会收敛。',
        buildObservation: (parameter) =>
          parameter < 1
            ? '即使前几项变化不大，根值轨迹最终会往小于 1 的位置贴近。'
            : '根值极限顶在 1 或以上，说明项的指数衰减还不够强。',
        buildStatistic: (n, parameter) => parameter / Math.pow(n, 1 / n),
        buildTerm: (n, parameter) => Math.pow(parameter, n) / Math.max(1, n),
        equation: (parameter) => 'Σ ' + formatNumber(parameter) + '^n / n',
        parameterLabel: '指数底 q',
        range: [0.55, 1.22, 0.01, 0.84],
        statisticLabel: () => 'n 次根 |a_n|^(1/n)',
        threshold: 1,
      },
    };

    function formatNumber(value, digits = 2) {
      return Number(value).toFixed(digits).replace(/\\.?0+$/, '');
    }
    function xToSvg(index, count) {
      return padding + ((index - 1) / Math.max(1, count - 1)) * (width - padding * 2);
    }
    function mapY(value, range, panel) {
      return panel.max - ((value - range.min) / Math.max(1e-6, range.max - range.min)) * (panel.max - panel.min);
    }
    function buildRange(values) {
      const min = Math.min(...values, 0);
      const max = Math.max(...values, 0);
      const span = Math.max(0.24, max - min);
      return {
        max: max + span * 0.16,
        min: min - span * 0.16,
      };
    }
    function buildPath(values, range, panel) {
      return values
        .map((value, index) => (index === 0 ? 'M' : 'L') + ' ' + xToSvg(index + 1, values.length) + ' ' + mapY(value, range, panel))
        .join(' ');
    }
    function draw() {
      const spec = specs[presetEl.value];
      const terms = Number(termsEl.value);
      const parameter = Number(parameterEl.value);
      const seriesValues = [];
      const testValues = [];
      for (let n = 1; n <= terms; n += 1) {
        seriesValues.push(spec.buildTerm(n, parameter));
        testValues.push(spec.buildStatistic(n, parameter));
      }
      const seriesRange = buildRange(seriesValues);
      const testRange = buildRange(
        spec.threshold === null ? testValues : testValues.concat([spec.threshold]),
      );

      termsValueEl.textContent = String(terms);
      parameterValueEl.textContent = formatNumber(parameter);
      parameterLabelEl.textContent = spec.parameterLabel;
      seriesLabelEl.textContent = spec.equation(parameter) + '，当前观察前 ' + terms + ' 项。';
      testLabelEl.textContent =
        spec.statisticLabel(parameter) +
        ' 在 N = ' +
        terms +
        ' 时约为 ' +
        formatNumber(testValues[testValues.length - 1], 3) +
        '。';
      decisionLabelEl.textContent = spec.buildDecision(parameter) + ' ' + spec.buildObservation(parameter);
      focusEl.textContent = focusText;

      const grid = [];
      for (let n = 1; n <= terms; n += Math.max(1, Math.floor(terms / 6))) {
        const x = xToSvg(n, terms);
        grid.push('<line x1="' + x + '" x2="' + x + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      [topPanel, bottomPanel].forEach((panel) => {
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + ((panel.min + panel.max) / 2) + '" y2="' + ((panel.min + panel.max) / 2) + '" stroke="#6d7da6" stroke-width="1.2" />');
      });

      const barWidth = Math.max(8, ((width - padding * 2) / terms) * 0.45);
      const bars = seriesValues
        .map((value, index) => {
          const x = xToSvg(index + 1, terms);
          const y = mapY(value, seriesRange, topPanel);
          const base = mapY(0, seriesRange, topPanel);
          return '<rect x="' + (x - barWidth / 2) + '" y="' + Math.min(y, base) + '" width="' + barWidth + '" height="' + Math.max(1.5, Math.abs(base - y)) + '" rx="4" fill="rgba(36,87,214,0.8)" />';
        })
        .join('');

      graph.innerHTML = [
        '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />',
        ...grid,
        '<text x="' + padding + '" y="' + (topPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">级数项 a_n</text>',
        '<text x="' + padding + '" y="' + (bottomPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">判别量轨迹</text>',
        bars,
        '<path d="' + buildPath(testValues, testRange, bottomPanel) + '" fill="none" stroke="#d97706" stroke-width="3.4" stroke-linecap="round" />',
        spec.threshold === null
          ? ''
          : '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + mapY(spec.threshold, testRange, bottomPanel) + '" y2="' + mapY(spec.threshold, testRange, bottomPanel) + '" stroke="#0f9d7a" stroke-width="1.8" stroke-dasharray="8 6" />' +
            '<text x="' + (width - padding - 26) + '" y="' + (mapY(spec.threshold, testRange, bottomPanel) - 8) + '" fill="#0f9d7a" font-size="12" font-weight="700">阈值 1</text>',
      ].join('');
    }
    function applyPreset(preset) {
      const spec = specs[preset];
      parameterEl.min = String(spec.range[0]);
      parameterEl.max = String(spec.range[1]);
      parameterEl.step = String(spec.range[2]);
      parameterEl.value = String(spec.range[3]);
    }

    presetEl.value = initialTemplatePreset;
    applyPreset(initialTemplatePreset);
    draw();
    presetEl.addEventListener('change', () => {
      applyPreset(presetEl.value);
      draw();
    });
    termsEl.addEventListener('input', draw);
    parameterEl.addEventListener('input', draw);
  `;
}
