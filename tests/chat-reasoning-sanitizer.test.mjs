import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createAssistantStreamingSanitizer,
  sanitizeAssistantResponseText,
} from '../src/lib/chatReasoningSanitizer.ts';

test('sanitizeAssistantResponseText removes leaked planning and keeps final answer', () => {
  const sanitized = sanitizeAssistantResponseText([
    '用户请求批改练习。',
    '输出结构：',
    '1. 批改结果',
    '2. 解析',
    '开始生成。',
    '"你的答案完全正确！"',
    'Wait, the prompt says "必须进行详细讲解".',
    "The user's input is \"我完成了\".",
    'So I should explain the derivation clearly.',
    'Okay.',
    "Let's write.",
    '批改结果：✅ **完全正确**。',
    '',
    '### 1. 解析',
    '你的 $a=1$、$b=-6$ 都正确。',
  ].join('\n'));

  assert.match(sanitized, /^批改结果/);
  assert.match(sanitized, /a=1/);
  assert.doesNotMatch(sanitized, /Wait, the prompt says/);
  assert.doesNotMatch(sanitized, /输出结构/);
  assert.doesNotMatch(sanitized, /Let's write/);
});

test('sanitizeAssistantResponseText removes think tags', () => {
  const sanitized = sanitizeAssistantResponseText([
    '<think>',
    'I should not show this.',
    '</think>',
    '批改结果：正确。',
  ].join('\n'));

  assert.equal(sanitized, '批改结果：正确。');
});

test('sanitizeAssistantResponseText keeps empty in-progress assistant messages empty', () => {
  assert.equal(sanitizeAssistantResponseText(''), '');
  assert.equal(sanitizeAssistantResponseText('   \n  '), '');
});

test('sanitizeAssistantResponseText keeps normal teaching answers', () => {
  const content = [
    '三角函数解决的核心问题是：**用角度和边长比例描述直角三角形**。',
    '',
    '### 1. 先看定义',
    '- $\\sin A = \\frac{\\text{对边}}{\\text{斜边}}$',
    '- $\\cos A = \\frac{\\text{邻边}}{\\text{斜边}}$',
    '',
    '接下来可以用一个小练习检查理解。',
  ].join('\n');

  assert.equal(sanitizeAssistantResponseText(content), content);
});

test('createAssistantStreamingSanitizer emits normal answer deltas progressively', () => {
  const sanitizer = createAssistantStreamingSanitizer();

  assert.equal(sanitizer.append('先看一个小例子'), '先看一个小例子');
  assert.equal(sanitizer.append('：$2x+1=5$'), '：$2x+1=5$');
  assert.deepEqual(sanitizer.finish(), {
    content: '先看一个小例子：$2x+1=5$',
    rawContent: '先看一个小例子：$2x+1=5$',
    replacement: null,
  });
});

test('createAssistantStreamingSanitizer hides split think blocks while streaming', () => {
  const sanitizer = createAssistantStreamingSanitizer();

  assert.equal(sanitizer.append('<thi'), '');
  assert.equal(sanitizer.append('nk>secret'), '');
  assert.equal(sanitizer.append('</think>最终答案'), '最终答案');
  assert.deepEqual(sanitizer.finish(), {
    content: '最终答案',
    rawContent: '<think>secret</think>最终答案',
    replacement: null,
  });
});

test('createAssistantStreamingSanitizer requests replacement after retroactive cleanup', () => {
  const sanitizer = createAssistantStreamingSanitizer();

  assert.equal(sanitizer.append('用户请求批改练习。\n'), '用户请求批改练习。');
  assert.equal(sanitizer.append('Wait, the prompt says "不要输出内部思考".\n'), '');
  assert.equal(sanitizer.append('批改结果：✅ **完全正确**。'), '');
  assert.deepEqual(sanitizer.finish(), {
    content: '批改结果：✅ **完全正确**。',
    rawContent: [
      '用户请求批改练习。',
      'Wait, the prompt says "不要输出内部思考".',
      '批改结果：✅ **完全正确**。',
    ].join('\n'),
    replacement: '批改结果：✅ **完全正确**。',
  });
});
