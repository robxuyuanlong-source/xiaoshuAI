import { toScriptValue } from './base.ts';

export function buildEigenvectorTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const angleEl = document.getElementById('slider-angle');
    const lengthEl = document.getElementById('slider-length');
    const angleValueEl = document.getElementById('value-angle');
    const lengthValueEl = document.getElementById('value-length');
    const matrixLabelEl = document.getElementById('matrix-label');
    const eigenLabelEl = document.getElementById('eigen-label');
    const alignmentLabelEl = document.getElementById('alignment-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 44;
    const xMin = -3.6;
    const xMax = 3.6;
    const yMin = -2.1;
    const yMax = 2.1;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const presets = {
      diagonal: {
        label: '对角拉伸',
        matrix: [[2, 0], [0, 0.55]],
        note: '两个坐标轴本身就是最容易识别的特征方向。',
      },
      symmetric: {
        label: '对称耦合',
        matrix: [[1.45, 0.75], [0.75, 1.05]],
        note: '耦合项会旋转“最稳定的拉伸方向”，但仍保留两条互相独立的特征方向。',
      },
      coupled: {
        label: '一般耦合',
        matrix: [[1.2, 1.0], [0.3, 1.4]],
        note: '一般向量会被拉向主特征方向，只有特征向量才会保持同线。',
      },
    };

    function formatNumber(value, digits = 2) {
      return Number(value).toFixed(digits).replace(/\\.?0+$/, '');
    }
    function xToSvg(x) {
      return padding + ((x - xMin) / (xMax - xMin)) * (width - padding * 2);
    }
    function yToSvg(y) {
      return height - padding - ((y - yMin) / (yMax - yMin)) * (height - padding * 2);
    }
    function normalizeVector(vector) {
      const length = Math.hypot(vector[0], vector[1]) || 1;
      let normalized = [vector[0] / length, vector[1] / length];
      if (normalized[1] < 0 || (Math.abs(normalized[1]) < 1e-6 && normalized[0] < 0)) {
        normalized = [-normalized[0], -normalized[1]];
      }
      return normalized;
    }
    function multiply(matrix, vector) {
      return [
        matrix[0][0] * vector[0] + matrix[0][1] * vector[1],
        matrix[1][0] * vector[0] + matrix[1][1] * vector[1],
      ];
    }
    function eigenvectorFor(matrix, lambda) {
      const a = matrix[0][0];
      const b = matrix[0][1];
      const c = matrix[1][0];
      const d = matrix[1][1];
      let vector = [b, lambda - a];
      if (Math.abs(vector[0]) + Math.abs(vector[1]) < 1e-6) {
        vector = [lambda - d, c];
      }
      if (Math.abs(vector[0]) + Math.abs(vector[1]) < 1e-6) {
        vector = [1, 0];
      }
      return normalizeVector(vector);
    }
    function getEigenData(matrix) {
      const a = matrix[0][0];
      const b = matrix[0][1];
      const c = matrix[1][0];
      const d = matrix[1][1];
      const trace = a + d;
      const determinant = a * d - b * c;
      const discriminant = Math.max(0, trace * trace - 4 * determinant);
      const root = Math.sqrt(discriminant);
      const lambda1 = (trace + root) / 2;
      const lambda2 = (trace - root) / 2;
      return {
        determinant,
        lambda1,
        lambda2,
        vector1: eigenvectorFor(matrix, lambda1),
        vector2: eigenvectorFor(matrix, lambda2),
      };
    }
    function angleOf(vector) {
      return (Math.atan2(vector[1], vector[0]) * 180) / Math.PI;
    }
    function angleDistance(a, b) {
      const delta = Math.abs((((a - b) % 180) + 180) % 180);
      return delta > 90 ? 180 - delta : delta;
    }
    function lineThrough(vector, color, label) {
      const scale = 3.4;
      const x1 = -vector[0] * scale;
      const y1 = -vector[1] * scale;
      const x2 = vector[0] * scale;
      const y2 = vector[1] * scale;
      return [
        '<line x1="' + xToSvg(x1) + '" y1="' + yToSvg(y1) + '" x2="' + xToSvg(x2) + '" y2="' + yToSvg(y2) + '" stroke="' + color + '" stroke-width="2.4" stroke-dasharray="10 8" />',
        '<text x="' + (xToSvg(x2) + 8) + '" y="' + (yToSvg(y2) - 8) + '" fill="' + color + '" font-size="12" font-weight="700">' + label + '</text>',
      ].join('');
    }
    function arrow(vector, color, label) {
      return [
        '<line x1="' + xToSvg(0) + '" y1="' + yToSvg(0) + '" x2="' + xToSvg(vector[0]) + '" y2="' + yToSvg(vector[1]) + '" stroke="' + color + '" stroke-width="4" stroke-linecap="round" />',
        '<circle cx="' + xToSvg(vector[0]) + '" cy="' + yToSvg(vector[1]) + '" r="6" fill="' + color + '" />',
        '<text x="' + (xToSvg(vector[0]) + 8) + '" y="' + (yToSvg(vector[1]) - 10) + '" fill="' + color + '" font-size="12" font-weight="700">' + label + '</text>',
      ].join('');
    }
    function buildGrid() {
      const grid = ['<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />'];
      for (let x = -3; x <= 3; x += 1) {
        grid.push('<line x1="' + xToSvg(x) + '" x2="' + xToSvg(x) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      for (let y = -2; y <= 2; y += 1) {
        grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(y) + '" y2="' + yToSvg(y) + '" stroke="rgba(23,32,51,0.08)" />');
      }
      grid.push('<line x1="' + xToSvg(0) + '" x2="' + xToSvg(0) + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.3" />');
      grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + yToSvg(0) + '" y2="' + yToSvg(0) + '" stroke="#6d7da6" stroke-width="1.3" />');
      return grid.join('');
    }
    function transformedCircle(matrix) {
      const points = [];
      for (let index = 0; index <= 80; index += 1) {
        const angle = (Math.PI * 2 * index) / 80;
        const mapped = multiply(matrix, [Math.cos(angle), Math.sin(angle)]);
        points.push((index === 0 ? 'M' : 'L') + ' ' + xToSvg(mapped[0]) + ' ' + yToSvg(mapped[1]));
      }
      return '<path d="' + points.join(' ') + '" fill="rgba(217,119,6,0.12)" stroke="rgba(217,119,6,0.42)" stroke-width="2.5" />';
    }
    function getStretchText(value) {
      if (value > 1.05) {
        return '沿该方向会被放大到约 ' + formatNumber(value) + ' 倍';
      }
      if (value < -0.05) {
        return '沿该方向会翻转并缩放到约 ' + formatNumber(Math.abs(value)) + ' 倍';
      }
      return '沿该方向会被压缩到约 ' + formatNumber(Math.abs(value)) + ' 倍';
    }
    function getAlignmentText(minDiff, transformed, vector, eigenData, note) {
      const scaleRatio = Math.hypot(transformed[0], transformed[1]) / Math.max(1e-6, Math.hypot(vector[0], vector[1]));
      if (minDiff < 6) {
        return '当前向量几乎贴着特征方向，所以 Av 仍落在同一直线上，只是长度按特征值比例改成约 ' + formatNumber(scaleRatio) + ' 倍。';
      }
      if (minDiff < 18) {
        return '当前向量已经接近特征方向，但还混有另一条特征方向的成分，所以 Av 开始朝主特征方向偏转。';
      }
      return note + ' 现在 v 距离最近特征方向约 ' + formatNumber(minDiff, 1) + '°，因此 Av 明显换了方向。';
    }
    function draw() {
      const spec = presets[presetEl.value];
      const matrix = spec.matrix;
      const eigenData = getEigenData(matrix);
      const angle = Number(angleEl.value);
      const length = Number(lengthEl.value);
      const radians = (angle * Math.PI) / 180;
      const vector = [length * Math.cos(radians), length * Math.sin(radians)];
      const transformed = multiply(matrix, vector);
      const direction1 = angleOf(eigenData.vector1);
      const direction2 = angleOf(eigenData.vector2);
      const diff1 = angleDistance(angle, direction1);
      const diff2 = angleDistance(angle, direction2);
      const minDiff = Math.min(diff1, diff2);

      angleValueEl.textContent = formatNumber(angle, 0) + '°';
      lengthValueEl.textContent = formatNumber(length);
      matrixLabelEl.textContent =
        spec.label +
        '，A = [[' +
        formatNumber(matrix[0][0]) +
        ', ' +
        formatNumber(matrix[0][1]) +
        '], [' +
        formatNumber(matrix[1][0]) +
        ', ' +
        formatNumber(matrix[1][1]) +
        ']]。';
      eigenLabelEl.textContent =
        'λ₁ ≈ ' +
        formatNumber(eigenData.lambda1) +
        '（绿色，' +
        getStretchText(eigenData.lambda1) +
        '）；λ₂ ≈ ' +
        formatNumber(eigenData.lambda2) +
        '（紫色，' +
        getStretchText(eigenData.lambda2) +
        '）。';
      alignmentLabelEl.textContent = getAlignmentText(
        minDiff,
        transformed,
        vector,
        eigenData,
        spec.note,
      );
      focusEl.textContent = focusText;

      graph.innerHTML = [
        buildGrid(),
        '<circle cx="' + xToSvg(0) + '" cy="' + yToSvg(0) + '" r="' + (xToSvg(1) - xToSvg(0)) + '" fill="rgba(36,87,214,0.06)" stroke="rgba(36,87,214,0.24)" stroke-width="2" />',
        transformedCircle(matrix),
        lineThrough(eigenData.vector1, '#0f9d7a', 'λ₁ 方向'),
        lineThrough(eigenData.vector2, '#8b5cf6', 'λ₂ 方向'),
        arrow(vector, '#2457d6', 'v'),
        arrow(transformed, '#d97706', 'Av'),
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    draw();
    presetEl.addEventListener('change', draw);
    angleEl.addEventListener('input', draw);
    lengthEl.addEventListener('input', draw);
  `;
}
