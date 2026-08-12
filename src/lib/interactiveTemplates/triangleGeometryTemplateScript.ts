import { toScriptValue } from './base.ts';

export function buildTriangleGeometryTemplateScript(focus: string, initialPreset: string) {
  return `
    const presetEl = document.getElementById('preset');
    const apexXEl = document.getElementById('slider-apex-x');
    const apexYEl = document.getElementById('slider-apex-y');
    const apexXValueEl = document.getElementById('value-apex-x');
    const apexYValueEl = document.getElementById('value-apex-y');
    const typeLabelEl = document.getElementById('type-label');
    const centerLabelEl = document.getElementById('center-label');
    const measureLabelEl = document.getElementById('measure-label');
    const focusEl = document.getElementById('focus');
    const graph = document.getElementById('graph');
    const width = 720;
    const height = 420;
    const padding = 42;
    const xMin = -2.2;
    const xMax = 2.2;
    const yMin = -1.4;
    const yMax = 3.2;
    const focusText = ${toScriptValue(focus)};
    const initialTemplatePreset = ${toScriptValue(initialPreset)};
    const baseLeft = { x: -1.45, y: -0.9 };
    const baseRight = { x: 1.45, y: -0.9 };

    function formatNumber(value, digits = 2) { return Number(value).toFixed(digits).replace(/\\.?0+$/, ''); }
    function toSvg(point) { return { x: padding + ((point.x - xMin) / (xMax - xMin)) * (width - padding * 2), y: height - padding - ((point.y - yMin) / (yMax - yMin)) * (height - padding * 2) }; }
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function midpoint(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
    function lineIntersection(a1, a2, b1, b2) {
      const denominator = (a1.x - a2.x) * (b1.y - b2.y) - (a1.y - a2.y) * (b1.x - b2.x);
      if (Math.abs(denominator) < 1e-6) return null;
      const detA = a1.x * a2.y - a1.y * a2.x;
      const detB = b1.x * b2.y - b1.y * b2.x;
      return { x: (detA * (b1.x - b2.x) - (a1.x - a2.x) * detB) / denominator, y: (detA * (b1.y - b2.y) - (a1.y - a2.y) * detB) / denominator };
    }
    function footOfPerpendicular(point, lineStart, lineEnd) {
      const dx = lineEnd.x - lineStart.x;
      const dy = lineEnd.y - lineStart.y;
      const t = ((point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy) / (dx * dx + dy * dy);
      return { x: lineStart.x + t * dx, y: lineStart.y + t * dy };
    }
    function incenter(a, b, c) {
      const sideA = dist(b, c);
      const sideB = dist(a, c);
      const sideC = dist(a, b);
      const sum = sideA + sideB + sideC;
      return { x: (sideA * a.x + sideB * b.x + sideC * c.x) / sum, y: (sideA * a.y + sideB * b.y + sideC * c.y) / sum };
    }
    function sideType(ab, bc, ca) {
      const rounded = [ab, bc, ca].map((value) => Math.round(value * 100));
      if (rounded[0] === rounded[1] && rounded[1] === rounded[2]) return '等边';
      return rounded[0] === rounded[1] || rounded[1] === rounded[2] || rounded[0] === rounded[2] ? '等腰' : '不等边';
    }
    function angleType(ab, bc, ca) {
      const [x, y, z] = [ab, bc, ca].map((value) => value * value).sort((left, right) => left - right);
      if (Math.abs(x + y - z) < 0.02) return '直角';
      return x + y > z ? '锐角' : '钝角';
    }
    function buildConstruction(preset, A, B, C) {
      if (preset === 'altitude') {
        const footA = footOfPerpendicular(A, B, C);
        const footB = footOfPerpendicular(B, A, C);
        const footC = footOfPerpendicular(C, A, B);
        return { center: lineIntersection(A, footA, B, footB), centerName: '垂心', lines: [[A, footA], [B, footB], [C, footC]], points: [footA, footB, footC], summary: '高线与对边垂直，垂心会随三角形形状变化而移动。' };
      }
      if (preset === 'angle-bisector') {
        const center = incenter(A, B, C);
        return {
          center,
          centerName: '内心',
          lines: [
            [A, lineIntersection(A, center, B, C)],
            [B, lineIntersection(B, center, A, C)],
            [C, lineIntersection(C, center, A, B)],
          ],
          points: [],
          summary: '角平分线把角一分为二，三条角平分线交于内心，且内心到三边距离相等。',
        };
      }
      const midAB = midpoint(A, B);
      const midBC = midpoint(B, C);
      const midCA = midpoint(C, A);
      return { center: { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 }, centerName: '重心', lines: [[A, midBC], [B, midCA], [C, midAB]], points: [midAB, midBC, midCA], summary: '中线连接顶点与对边中点，三条中线总交于重心。' };
    }
    function draw() {
      const A = { x: Number(apexXEl.value), y: Number(apexYEl.value) };
      const B = baseLeft;
      const C = baseRight;
      const ab = dist(A, B);
      const bc = dist(B, C);
      const ca = dist(C, A);
      const preset = presetEl.value;
      const construction = buildConstruction(preset, A, B, C);
      const area = Math.abs((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x)) / 2;
      const perimeter = ab + bc + ca;
      apexXValueEl.textContent = formatNumber(A.x);
      apexYValueEl.textContent = formatNumber(A.y);
      typeLabelEl.textContent = sideType(ab, bc, ca) + angleType(ab, bc, ca) + '三角形';
      centerLabelEl.textContent = construction.centerName + '约在 (' + formatNumber(construction.center.x) + ', ' + formatNumber(construction.center.y) + ')。' + construction.summary;
      measureLabelEl.textContent = '面积约 ' + formatNumber(area) + '，周长约 ' + formatNumber(perimeter) + '。';
      focusEl.textContent = focusText;

      const grid = [];
      for (let x = -2; x <= 2; x += 1) { const sx = toSvg({ x, y: 0 }).x; grid.push('<line x1="' + sx + '" x2="' + sx + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="rgba(23,32,51,0.08)" />'); }
      for (let y = -1; y <= 3; y += 1) { const sy = toSvg({ x: 0, y }).y; grid.push('<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + sy + '" y2="' + sy + '" stroke="rgba(23,32,51,0.08)" />'); }
      const triangle = [A, B, C].map(toSvg);
      const center = toSvg(construction.center);
      const lines = construction.lines.map(([from, to]) => {
        const start = toSvg(from);
        const end = toSvg(to);
        return '<line x1="' + start.x + '" y1="' + start.y + '" x2="' + end.x + '" y2="' + end.y + '" stroke="#d97706" stroke-width="3" stroke-dasharray="8 6" />';
      }).join('');
      const points = construction.points.map((point) => {
        const svgPoint = toSvg(point);
        return '<circle cx="' + svgPoint.x + '" cy="' + svgPoint.y + '" r="5" fill="#0f9d7a" />';
      }).join('');

      graph.innerHTML = [
        '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="20" fill="rgba(255,255,255,0.55)" />',
        ...grid,
        '<line x1="' + toSvg({ x: 0, y: 0 }).x + '" x2="' + toSvg({ x: 0, y: 0 }).x + '" y1="' + padding + '" y2="' + (height - padding) + '" stroke="#6d7da6" stroke-width="1.4" />',
        '<line x1="' + padding + '" x2="' + (width - padding) + '" y1="' + toSvg({ x: 0, y: 0 }).y + '" y2="' + toSvg({ x: 0, y: 0 }).y + '" stroke="#6d7da6" stroke-width="1.4" />',
        '<polygon points="' + triangle.map((point) => point.x + ',' + point.y).join(' ') + '" fill="rgba(36,87,214,0.08)" stroke="#2457d6" stroke-width="4" stroke-linejoin="round" />',
        lines,
        points,
        '<circle cx="' + center.x + '" cy="' + center.y + '" r="7" fill="#0f9d7a" />',
        '<text x="' + (center.x + 10) + '" y="' + (center.y - 10) + '" fill="#0f9d7a" font-size="13" font-weight="700">' + construction.centerName + '</text>',
        ['A', 'B', 'C'].map((label, index) => '<text x="' + (triangle[index].x + 10) + '" y="' + (triangle[index].y - 10) + '" fill="#2457d6" font-size="13" font-weight="700">' + label + '</text>').join(''),
      ].join('');
    }

    presetEl.value = initialTemplatePreset;
    draw();
    presetEl.addEventListener('change', draw);
    apexXEl.addEventListener('input', draw);
    apexYEl.addEventListener('input', draw);
  `;
}
