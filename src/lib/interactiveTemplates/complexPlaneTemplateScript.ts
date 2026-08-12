import { toScriptValue } from './base.ts';

export function buildComplexPlaneTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const radiusEl = document.getElementById('slider-radius');
    const angleEl = document.getElementById('slider-angle');
    const radiusValueEl = document.getElementById('value-radius');
    const angleValueEl = document.getElementById('value-angle');
    const cartesianLabelEl = document.getElementById('cartesian-label');
    const polarLabelEl = document.getElementById('polar-label');
    const transformLabelEl = document.getElementById('transform-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 44;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const presets = {
      polar: {
        label: '极坐标表达',
        transform: (z) => ({
          angle: z.angle,
          description: '这里先只观察 z 本身：模长决定离原点多远，辐角决定它朝向哪一边。',
          im: z.im,
          operator: 'w = z',
          radius: z.radius,
          re: z.re,
        }),
      },
      'multiply-i': {
        label: '乘以 i',
        transform: (z) => ({
          angle: normalizeAngle(z.angle + 90),
          description: '乘以 i 会把辐角整体加 90°，所以图上表现为逆时针旋转 90°，模长保持不变。',
          im: z.re,
          operator: 'w = i z',
          radius: z.radius,
          re: -z.im,
        }),
      },
      square: {
        label: '平方 z²',
        transform: (z) => ({
          angle: normalizeAngle(z.angle * 2),
          description: '平方会把模长变成 r²，把辐角变成 2θ，所以图上既拉伸又转向。',
          im: 2 * z.re * z.im,
          operator: 'w = z²',
          radius: z.radius * z.radius,
          re: z.re * z.re - z.im * z.im,
        }),
      },
    };

    function formatNumber(value, digits = 2) {
      return Number(value).toFixed(digits).replace(/\\.?0+$/, '');
    }
    function normalizeAngle(value) {
      let angle = value;
      while (angle > 180) angle -= 360;
      while (angle <= -180) angle += 360;
      return angle;
    }
    function polarToComplex(radius, angleDegrees) {
      const radians = (angleDegrees * Math.PI) / 180;
      return {
        angle: angleDegrees,
        im: radius * Math.sin(radians),
        radius,
        re: radius * Math.cos(radians),
      };
    }
    function xToSvg(x, limit) {
      return padding + ((x + limit) / (limit * 2)) * (width - padding * 2);
    }
    function yToSvg(y, limit) {
      return height - padding - ((y + limit) / (limit * 2)) * (height - padding * 2);
    }
    function buildGrid(limit) {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      const roundedLimit = Math.ceil(limit);
      for (let value = -roundedLimit; value <= roundedLimit; value += 1) {
        const sx = xToSvg(value, limit);
        const sy = yToSvg(value, limit);
        grid.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />');
      }
      grid.push('<line x1="' + xToSvg(0, limit) + '" x2="' + xToSvg(0, limit) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.4" />');
      grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0, limit) + '" y2="' + yToSvg(0, limit) + '" stroke="#6d7da6" stroke-width="1.4" />');
      return grid.join('');
    }
    function buildArc(angleDegrees, radiusPx, limit, color, label) {
      if (Math.abs(angleDegrees) < 2) {
        return '';
      }
      const radians = (angleDegrees * Math.PI) / 180;
      const startX = xToSvg(0, limit) + radiusPx;
      const startY = yToSvg(0, limit);
      const endX = xToSvg(0, limit) + radiusPx * Math.cos(radians);
      const endY = yToSvg(0, limit) - radiusPx * Math.sin(radians);
      const largeArcFlag = Math.abs(angleDegrees) > 180 ? 1 : 0;
      const sweepFlag = angleDegrees >= 0 ? 0 : 1;
      return [
        '<path d="M ' +
          startX +
          ' ' +
          startY +
          ' A ' +
          radiusPx +
          ' ' +
          radiusPx +
          ' 0 ' +
          largeArcFlag +
          ' ' +
          sweepFlag +
          ' ' +
          endX +
          ' ' +
          endY +
          '" fill="none" stroke="' +
          color +
          '" stroke-width="2.4" stroke-linecap="round" />',
        '<text x="' + (endX + 8) + '" y="' + (endY - 8) + '" fill="' + color + '" font-size="12" font-weight="700">' + label + '</text>',
      ].join('');
    }
    function buildVector(limit, point, color, label) {
      return [
        '<line x1="' + xToSvg(0, limit) + '" y1="' + yToSvg(0, limit) + '" x2="' + xToSvg(point.re, limit) + '" y2="' + yToSvg(point.im, limit) + '" stroke="' + color + '" stroke-width="4" stroke-linecap="round" />',
        '<circle cx="' + xToSvg(point.re, limit) + '" cy="' + yToSvg(point.im, limit) + '" r="6" fill="' + color + '" />',
        '<text x="' + (xToSvg(point.re, limit) + 10) + '" y="' + (yToSvg(point.im, limit) - 10) + '" fill="' + color + '" font-size="12" font-weight="700">' + label + '</text>',
      ].join('');
    }
    function buildGuides(limit, point, color) {
      return [
        '<line x1="' + xToSvg(point.re, limit) + '" x2="' + xToSvg(point.re, limit) + '" y1="' + yToSvg(0, limit) + '" y2="' + yToSvg(point.im, limit) + '" stroke="' + color + '" stroke-width="2.2" stroke-dasharray="8 6" />',
        '<line x1="' + xToSvg(0, limit) + '" x2="' + xToSvg(point.re, limit) + '" y1="' + yToSvg(point.im, limit) + '" y2="' + yToSvg(point.im, limit) + '" stroke="' + color + '" stroke-width="2.2" stroke-dasharray="8 6" />',
      ].join('');
    }
    function formatComplex(point) {
      const sign = point.im >= 0 ? '+' : '-';
      return formatNumber(point.re) + ' ' + sign + ' ' + formatNumber(Math.abs(point.im)) + 'i';
    }
    function draw() {
      const preset = presets[presetEl.value];
      const radius = Number(radiusEl.value);
      const angle = Number(angleEl.value);
      const z = polarToComplex(radius, angle);
      const w = preset.transform(z);
      const limit = Math.max(
        2.2,
        Math.abs(z.re),
        Math.abs(z.im),
        Math.abs(w.re),
        Math.abs(w.im),
        z.radius,
        w.radius,
      ) * 1.4;

      radiusValueEl.textContent = formatNumber(radius);
      angleValueEl.textContent = formatNumber(angle, 0) + '°';
      cartesianLabelEl.textContent = 'z ≈ ' + formatComplex(z);
      polarLabelEl.textContent =
        '|z| = r ≈ ' +
        formatNumber(z.radius) +
        '，arg(z) ≈ ' +
        formatNumber(z.angle, 0) +
        '°，所以 z = r(cos θ + i sin θ)。';
      transformLabelEl.textContent =
        preset.label +
        '：' +
        w.operator +
        ' ≈ ' +
        formatComplex(w) +
        '；|w| ≈ ' +
        formatNumber(w.radius) +
        '，arg(w) ≈ ' +
        formatNumber(w.angle, 0) +
        '°。' +
        w.description;
      focusEl.textContent = focusText;

      graph.innerHTML = [
        buildGrid(limit),
        '<circle cx="' +
          xToSvg(0, limit) +
          '" cy="' +
          yToSvg(0, limit) +
          '" r="' +
          (xToSvg(1, limit) - xToSvg(0, limit)) +
          '" fill="rgba(36,87,214,0.05)" stroke="rgba(36,87,214,0.24)" stroke-width="2" />',
        buildGuides(limit, z, '#0f9d7a'),
        buildVector(limit, z, '#2457d6', 'z'),
        buildVector(limit, w, '#d97706', 'w'),
        buildArc(z.angle, 46, limit, '#2457d6', 'θ'),
        presetEl.value === 'polar' ? '' : buildArc(w.angle, 76, limit, '#d97706', '变换后角度'),
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    draw();
    presetEl.addEventListener('change', draw);
    radiusEl.addEventListener('input', draw);
    angleEl.addEventListener('input', draw);
  `;
}
