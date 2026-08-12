import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMathForMarkdown } from '../src/lib/mathMarkdown.ts';

test('formatMathForMarkdown wraps plain equations as inline math', () => {
  assert.equal(
    formatMathForMarkdown('③ 4/x + 3 = 7'),
    '③ $\\frac{4}{x}+3=7$',
  );
  assert.equal(
    formatMathForMarkdown('x^2 + 2x = 5'),
    '$x^{2}+2x=5$',
  );
});

test('formatMathForMarkdown preserves existing markdown math', () => {
  assert.equal(
    formatMathForMarkdown('$4x - 9 = 0$ 是一元一次方程。'),
    '$4x - 9 = 0$ 是一元一次方程。',
  );
});
