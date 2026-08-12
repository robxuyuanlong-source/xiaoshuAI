import { toScriptValue } from './base.ts';

export function buildTransferFunctionTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const parameterEl = document.getElementById('slider-parameter');
    const horizonEl = document.getElementById('slider-horizon');
    const parameterLabelEl = document.getElementById('parameter-label');
    const parameterValueEl = document.getElementById('value-parameter');
    const horizonValueEl = document.getElementById('value-horizon');
    const transferLabelEl = document.getElementById('transfer-label');
    const poleLabelEl = document.getElementById('pole-label');
    const responseLabelEl = document.getElementById('response-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const topPanel = { min: 34, max: 194 };
    const bottomPanel = { min: 244, max: 384 };
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const naturalFrequency = 2;
    const specs = {
      'first-order': { label: '时间常数 τ', range: [0.3, 3, 0.05, 1] },
      overdamped: { label: '阻尼比 ζ', range: [1.1, 2.2, 0.05, 1.45] },
      underdamped: { label: '阻尼比 ζ', range: [0.1, 0.9, 0.05, 0.35] },
    };

    function formatNumber(value, digits = 2) { return Number(value).toFixed(digits).replace(/\\.?0+$/, ''); }
    function tToSvg(t, horizon) { return padding + (t / Math.max(1e-6, horizon)) * (width - padding * 2); }
    function mapY(value, range, panel) { return panel.max - ((value - range.min) / Math.max(1e-6, range.max - range.min)) * (panel.max - panel.min); }
    function expandRange(values) {
      const min = Math.min(...values, 0);
      const max = Math.max(...values, 0, 1);
      const span = Math.max(0.4, max - min);
      return { max: max + span * 0.14, min: min - span * 0.14 };
    }
    function xToSvg(real, limit) { return padding + ((real + limit) / (limit * 2)) * (width - padding * 2); }
    function yToSvg(imag, limit) { return bottomPanel.max - ((imag + limit) / (limit * 2)) * (bottomPanel.max - bottomPanel.min); }
    function getSystemData(preset, parameter) {
      if (preset === 'first-order') {
        const pole = -1 / parameter;
        return {
          label: 'G(s) = 1 / (' + formatNumber(parameter) + 's + 1)',
          poles: [{ imag: 0, real: pole }],
          response: (t) => 1 - Math.exp(-t / parameter),
          responseText: '单极点在实轴上，响应单调贴近 1，不会振荡，也不会超调。',
        };
      }
      const zeta = parameter;
      if (preset === 'underdamped') {
        const wd = naturalFrequency * Math.sqrt(1 - zeta * zeta);
        return {
          label: 'G(s) = ' + formatNumber(naturalFrequency * naturalFrequency) + ' / (s^2 + ' + formatNumber(2 * zeta * naturalFrequency) + 's + ' + formatNumber(naturalFrequency * naturalFrequency) + ')',
          poles: [
            { imag: wd, real: -zeta * naturalFrequency },
            { imag: -wd, real: -zeta * naturalFrequency },
          ],
          response: (t) => 1 - Math.exp(-zeta * naturalFrequency * t) * (Math.cos(wd * t) + (zeta / Math.max(1e-6, Math.sqrt(1 - zeta * zeta))) * Math.sin(wd * t)),
          responseText: '极点带虚部，所以响应会振荡并可能超调；阻尼越小，摆动越明显。',
        };
      }
      const a = naturalFrequency * (zeta - Math.sqrt(zeta * zeta - 1));
      const b = naturalFrequency * (zeta + Math.sqrt(zeta * zeta - 1));
      return {
        label: 'G(s) = ' + formatNumber(naturalFrequency * naturalFrequency) + ' / (s^2 + ' + formatNumber(2 * zeta * naturalFrequency) + 's + ' + formatNumber(naturalFrequency * naturalFrequency) + ')',
        poles: [{ imag: 0, real: -a }, { imag: 0, real: -b }],
        response: (t) => 1 - (b * Math.exp(-a * t) - a * Math.exp(-b * t)) / Math.max(1e-6, b - a),
        responseText: '两个极点都在负实轴上，所以响应不振荡，但靠近虚轴的那个极点会拖慢收敛速度。',
      };
    }
    function buildPath(values, range, panel, horizon) {
      return values.map((value, index) => {
        const t = (horizon * index) / Math.max(1, values.length - 1);
        return (index === 0 ? 'M' : 'L') + ' ' + tToSvg(t, horizon) + ' ' + mapY(value, range, panel);
      }).join(' ');
    }
    function buildGrid(horizon) {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      for (let t = 0; t <= Math.floor(horizon); t += 1) {
        grid.push('<line x1="' + tToSvg(t, horizon) + '" x2="' + tToSvg(t, horizon) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      [topPanel, bottomPanel].forEach((panel) => grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + ((panel.min + panel.max) / 2) + '" y2="' + ((panel.min + panel.max) / 2) + '" stroke="#6d7da6" stroke-width="1.2" />'));
      return grid.join('');
    }
    function draw() {
      const preset = presetEl.value;
      const parameter = Number(parameterEl.value);
      const horizon = Number(horizonEl.value);
      const system = getSystemData(preset, parameter);
      const responseValues = [];
      for (let index = 0; index <= 160; index += 1) {
        const t = (horizon * index) / 160;
        responseValues.push(system.response(t));
      }
      const responseRange = expandRange(responseValues);
      const poleLimit = Math.max(1.8, ...system.poles.map((pole) => Math.max(Math.abs(pole.real), Math.abs(pole.imag)))) * 1.35;
      const finalValue = responseValues[responseValues.length - 1];
      const peakValue = Math.max(...responseValues);

      parameterLabelEl.textContent = specs[preset].label;
      parameterValueEl.textContent = formatNumber(parameter);
      horizonValueEl.textContent = formatNumber(horizon, 1);
      transferLabelEl.textContent = system.label;
      poleLabelEl.textContent = system.poles.map((pole) => 'p = ' + formatNumber(pole.real, 3) + (pole.imag === 0 ? '' : (pole.imag > 0 ? ' + ' : ' - ') + formatNumber(Math.abs(pole.imag), 3) + 'i')).join('；');
      responseLabelEl.textContent = system.responseText + ' 当前 y(T) ≈ ' + formatNumber(finalValue, 3) + (peakValue > 1.02 ? '，峰值约 ' + formatNumber(peakValue, 3) + '。' : '。');
      focusEl.textContent = focusText;

      const poles = system.poles.map((pole, index) => '<circle cx="' + xToSvg(pole.real, poleLimit) + '" cy="' + yToSvg(pole.imag, poleLimit) + '" r="6.4" fill="#0f9d7a" />' + '<text x="' + (xToSvg(pole.real, poleLimit) + 8) + '" y="' + (yToSvg(pole.imag, poleLimit) - 8) + '" fill="#0f9d7a" font-size="12" font-weight="700">p' + (index + 1) + '</text>').join('');

      graph.innerHTML = [
        buildGrid(horizon),
        '<text x="' + padding + '" y="' + (topPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">单位阶跃输入与输出响应</text>',
        '<text x="' + padding + '" y="' + (bottomPanel.min - 10) + '" fill="#62708d" font-size="12" font-weight="700">s 平面极点位置</text>',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + mapY(1, responseRange, topPanel) + '" y2="' + mapY(1, responseRange, topPanel) + '" stroke="#2457d6" stroke-width="2.2" stroke-dasharray="8 6" />',
        '<path d="' + buildPath(responseValues, responseRange, topPanel, horizon) + '" fill="none" stroke="#d97706" stroke-width="3.4" stroke-linecap="round" />',
        '<line x1="' + xToSvg(0, poleLimit) + '" x2="' + xToSvg(0, poleLimit) + '" y1="' + bottomPanel.min + '" y2="' + bottomPanel.max + '" stroke="#6d7da6" stroke-width="1.3" />',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0, poleLimit) + '" y2="' + yToSvg(0, poleLimit) + '" stroke="#6d7da6" stroke-width="1.3" />',
        poles,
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
    presetEl.addEventListener('change', () => { applyPreset(presetEl.value); draw(); });
    parameterEl.addEventListener('input', draw);
    horizonEl.addEventListener('input', draw);
  `;
}
