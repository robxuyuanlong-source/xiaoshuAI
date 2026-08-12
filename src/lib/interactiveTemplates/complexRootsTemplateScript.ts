import { toScriptValue } from './base.ts';

export function buildComplexRootsTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const countEl = document.getElementById('slider-count');
    const radiusEl = document.getElementById('slider-radius');
    const angleEl = document.getElementById('slider-angle');
    const countValueEl = document.getElementById('value-count');
    const radiusValueEl = document.getElementById('value-radius');
    const angleValueEl = document.getElementById('value-angle');
    const targetLabelEl = document.getElementById('target-label');
    const rootLabelEl = document.getElementById('root-label');
    const symmetryLabelEl = document.getElementById('symmetry-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 44;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const presets = {
      unit: {
        angle: 0,
        description: '单位根都落在单位圆上，角度平均分成 n 份。',
        radius: 1,
      },
      rotated: {
        angle: 90,
        description: '当目标只旋转不放缩时，所有根会整体旋转 φ/n，但仍落在同一个单位圆上。',
        radius: 1,
      },
      scaled: {
        angle: 120,
        description: '当目标模长变成 |w| 时，所有根的半径只会变成 |w|^(1/n)，而不是直接等于 |w|。',
        radius: 4,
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
    function polarToPoint(radius, angleDegrees) {
      const radians = (angleDegrees * Math.PI) / 180;
      return {
        angle: normalizeAngle(angleDegrees),
        im: radius * Math.sin(radians),
        radius,
        re: radius * Math.cos(radians),
      };
    }
    function formatComplex(point) {
      const sign = point.im >= 0 ? '+' : '-';
      return formatNumber(point.re) + ' ' + sign + ' ' + formatNumber(Math.abs(point.im)) + 'i';
    }
    function xToSvg(x, limit) {
      return padding + ((x + limit) / (limit * 2)) * (width - padding * 2);
    }
    function yToSvg(y, limit) {
      return height - padding - ((y + limit) / (limit * 2)) * (height - padding * 2);
    }
    function buildGrid(limit) {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      const rounded = Math.ceil(limit);
      for (let value = -rounded; value <= rounded; value += 1) {
        grid.push('<line x1="' + xToSvg(value, limit) + '" x2="' + xToSvg(value, limit) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(value, limit) + '" y2="' + yToSvg(value, limit) + '" stroke="rgba(23,32,51,0.08)" />');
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
          ' 0 0 ' +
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
    function buildRoots(targetRadius, targetAngle, count) {
      const rootRadius = Math.pow(targetRadius, 1 / count);
      const roots = [];
      for (let index = 0; index < count; index += 1) {
        roots.push(polarToPoint(rootRadius, (targetAngle + 360 * index) / count));
      }
      return { rootRadius, roots };
    }
    function buildPolygon(roots, limit) {
      if (roots.length < 2) {
        return '';
      }
      const closed = roots.concat([roots[0]]);
      const points = closed
        .map((point, index) => (index === 0 ? 'M' : 'L') + ' ' + xToSvg(point.re, limit) + ' ' + yToSvg(point.im, limit))
        .join(' ');
      return '<path d="' + points + '" fill="rgba(15,157,122,0.08)" stroke="rgba(15,157,122,0.38)" stroke-width="2.2" />';
    }
    function draw() {
      const preset = presets[presetEl.value];
      const count = Number(countEl.value);
      const targetRadius = Number(radiusEl.value);
      const targetAngle = Number(angleEl.value);
      const target = polarToPoint(targetRadius, targetAngle);
      const rootData = buildRoots(targetRadius, targetAngle, count);
      const firstRoot = rootData.roots[0];
      const spacing = 360 / count;
      const limit = Math.max(2.2, targetRadius, rootData.rootRadius, Math.abs(target.re), Math.abs(target.im)) * 1.35;

      countValueEl.textContent = String(count);
      radiusValueEl.textContent = formatNumber(targetRadius);
      angleValueEl.textContent = formatNumber(targetAngle, 0) + '°';
      targetLabelEl.textContent =
        'w ≈ ' +
        formatComplex(target) +
        '，也可以写成 |w| ≈ ' +
        formatNumber(targetRadius) +
        '，arg(w) ≈ ' +
        formatNumber(targetAngle, 0) +
        '°。';
      rootLabelEl.textContent =
        '|zₖ| ≈ ' +
        formatNumber(rootData.rootRadius) +
        '，arg(zₖ) = (' +
        formatNumber(targetAngle, 0) +
        '° + 360°k) / ' +
        count +
        '。例如 z₀ 的角度约为 ' +
        formatNumber(firstRoot.angle, 1) +
        '°。';
      symmetryLabelEl.textContent =
        '相邻两个根相差约 ' +
        formatNumber(spacing, 1) +
        '°，它们均匀分布在半径约 ' +
        formatNumber(rootData.rootRadius) +
        ' 的圆上。' +
        preset.description;
      focusEl.textContent = focusText;

      const rootPoints = rootData.roots
        .map((point, index) =>
          '<circle cx="' +
          xToSvg(point.re, limit) +
          '" cy="' +
          yToSvg(point.im, limit) +
          '" r="5.6" fill="#0f9d7a" />' +
          (index === 0
            ? '<text x="' +
              (xToSvg(point.re, limit) + 8) +
              '" y="' +
              (yToSvg(point.im, limit) - 10) +
              '" fill="#0f9d7a" font-size="12" font-weight="700">z₀</text>'
            : '')
        )
        .join('');

      graph.innerHTML = [
        buildGrid(limit),
        '<circle cx="' +
          xToSvg(0, limit) +
          '" cy="' +
          yToSvg(0, limit) +
          '" r="' +
          (xToSvg(rootData.rootRadius, limit) - xToSvg(0, limit)) +
          '" fill="rgba(36,87,214,0.05)" stroke="rgba(36,87,214,0.26)" stroke-width="2" stroke-dasharray="8 6" />',
        buildPolygon(rootData.roots, limit),
        '<line x1="' + xToSvg(0, limit) + '" y1="' + yToSvg(0, limit) + '" x2="' + xToSvg(target.re, limit) + '" y2="' + yToSvg(target.im, limit) + '" stroke="#d97706" stroke-width="4" stroke-linecap="round" />',
        '<circle cx="' + xToSvg(target.re, limit) + '" cy="' + yToSvg(target.im, limit) + '" r="6" fill="#d97706" />',
        '<text x="' + (xToSvg(target.re, limit) + 8) + '" y="' + (yToSvg(target.im, limit) - 10) + '" fill="#d97706" font-size="12" font-weight="700">w</text>',
        '<line x1="' + xToSvg(0, limit) + '" y1="' + yToSvg(0, limit) + '" x2="' + xToSvg(firstRoot.re, limit) + '" y2="' + yToSvg(firstRoot.im, limit) + '" stroke="rgba(36,87,214,0.72)" stroke-width="3" stroke-linecap="round" />',
        buildArc(target.angle, 54, limit, '#d97706', 'φ'),
        buildArc(firstRoot.angle, 82, limit, '#2457d6', 'φ / n'),
        rootPoints,
      ].join('');
    }
    function applyPreset(preset) {
      const spec = presets[preset];
      radiusEl.value = String(spec.radius);
      angleEl.value = String(spec.angle);
    }

    presetEl.value = initialTemplatePreset;
    applyPreset(initialTemplatePreset);
    draw();
    presetEl.addEventListener('change', () => {
      applyPreset(presetEl.value);
      draw();
    });
    countEl.addEventListener('input', draw);
    radiusEl.addEventListener('input', draw);
    angleEl.addEventListener('input', draw);
  `;
}
