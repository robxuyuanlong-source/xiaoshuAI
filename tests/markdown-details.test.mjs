import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMarkdownDetails } from '../src/lib/markdownDetails.ts';

test('parseMarkdownDetails extracts collapsible answer blocks', () => {
  const segments = parseMarkdownDetails(`
题目如下。

<details>
<summary>点击查看答案</summary>

答案是 42。
</details>

继续下一题。
`);

  assert.deepEqual(segments, [
    { type: 'markdown', content: '\n题目如下。\n\n' },
    { type: 'details', summary: '点击查看答案', body: '答案是 42。', open: false },
    { type: 'markdown', content: '\n\n继续下一题。\n' },
  ]);
});

test('parseMarkdownDetails preserves open details blocks', () => {
  const segments = parseMarkdownDetails('<details open><summary>展开</summary>内容</details>');

  assert.deepEqual(segments, [
    { type: 'details', summary: '展开', body: '内容', open: true },
  ]);
});

test('parseMarkdownDetails leaves malformed details markup as markdown', () => {
  const raw = '<details>先出现正文<summary>标题</summary>内容</details>';
  const segments = parseMarkdownDetails(raw);

  assert.deepEqual(segments, [{ type: 'markdown', content: raw }]);
});
