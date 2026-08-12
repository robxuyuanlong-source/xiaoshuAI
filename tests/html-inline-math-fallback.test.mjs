import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeInlineMathInHtml,
  normalizeInlineMathText,
} from '../src/lib/htmlInlineMathFallback.ts';

test('normalizeInlineMathText renders common trigonometry symbols', () => {
  assert.equal(
    normalizeInlineMathText('调整锐角 $\\theta$：$\\sin\\theta$ = 对边/斜边'),
    '调整锐角 θ：sin θ = 对边/斜边',
  );
});

test('normalizeInlineMathText renders simple fractions and powers', () => {
  assert.equal(
    normalizeInlineMathText('$\\cos 30^\\circ = \\frac{\\text{邻边}}{\\text{斜边}}$'),
    'cos 30° = 邻边/斜边',
  );
  assert.equal(normalizeInlineMathText('$x^2 + y^{10}$'), 'x² + y¹⁰');
});

test('normalizeInlineMathInHtml only normalizes visible html text', () => {
  const html = [
    '<label>调整锐角 $\\theta$</label>',
    '<script>const raw = "$\\theta$";</script>',
    '<pre>$\\sin\\theta$</pre>',
    '<p>$\\tan\\theta$ = 对边/邻边</p>',
  ].join('');

  assert.equal(
    normalizeInlineMathInHtml(html),
    [
      '<label>调整锐角 θ</label>',
      '<script>const raw = "$\\theta$";</script>',
      '<pre>$\\sin\\theta$</pre>',
      '<p>tan θ = 对边/邻边</p>',
    ].join(''),
  );
});
