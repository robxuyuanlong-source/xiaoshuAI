import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyMathExpressionSuggestion,
  formatMathExpressionPreview,
  getMathExpressionIssue,
  getMathExpressionSuggestions,
} from '../src/lib/mathExpressionAssist.ts';

test('math expression suggestions include sqrt when typing s', () => {
  const suggestions = getMathExpressionSuggestions('s', 1);

  assert.equal(suggestions[0].id, 'sqrt');
  assert.ok(suggestions.some((suggestion) => suggestion.id === 'sin'));
});

test('math expression suggestion inserts function and moves cursor inside brackets', () => {
  const [sqrtSuggestion] = getMathExpressionSuggestions('s', 1);
  const applied = applyMathExpressionSuggestion('s', 1, sqrtSuggestion);

  assert.equal(applied.value, 'sqrt()');
  assert.equal(applied.cursorPosition, 5);
});

test('math expression validation catches incomplete expressions', () => {
  assert.equal(getMathExpressionIssue('sqrt(2'), '表达式还没写完整，缺少右括号。');
  assert.equal(getMathExpressionIssue('1/2'), null);
});

test('math expression preview formats common functions', () => {
  const preview = formatMathExpressionPreview('sqrt(2)/2 + 3*pi');

  assert.match(preview, /\\frac\{\\sqrt\{2\}\}\{2\}/);
  assert.match(preview, /\\pi/);
});
