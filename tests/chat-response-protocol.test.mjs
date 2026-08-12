import assert from 'node:assert/strict';
import test from 'node:test';
import { parseStructuredChatResponse } from '../src/lib/chatResponseProtocol.ts';

test('parseStructuredChatResponse keeps empty streaming assistant messages blank', () => {
  const response = parseStructuredChatResponse({
    content: '',
    id: 'streaming-message',
    role: 'assistant',
  });

  assert.equal(response.answer, '');
  assert.deepEqual(response.segments, []);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse extracts answer, artifacts and followups', () => {
  const response = parseStructuredChatResponse({
    content: [
      '先看函数图像的变化。',
      '',
      '```interactive-html',
      '<title>函数图像</title><div>demo</div>',
      '```',
      '',
      '```follow-up-questions',
      '这一步为什么成立？',
      '如果换一个参数会怎样？',
      '```',
    ].join('\n'),
    id: 'message-1',
    role: 'assistant',
  });

  assert.equal(response.answer, '先看函数图像的变化。');
  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '函数图像');
  assert.deepEqual(response.followups, [
    '这一步为什么成立？',
    '如果换一个参数会怎样？',
  ]);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse extracts structured answer areas', () => {
  const response = parseStructuredChatResponse({
    content: [
      '先完成这个小检查。',
      '',
      '```answer-area',
      JSON.stringify({
        items: [
          {
            id: 'q1',
            prompt: '4x - 9 = 0 是一元一次方程吗？',
            responseFormat: {
              kind: 'single_choice',
              options: [
                { id: 'A', label: '是' },
                { id: 'B', label: '不是' },
              ],
            },
          },
        ],
        submitLabel: '提交答案',
        title: '小检查题',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-answer-area',
    role: 'assistant',
  });

  assert.equal(response.segments[1].type, 'answerArea');
  assert.equal(response.segments[1].answerArea.title, '小检查题');
  assert.equal(response.segments[1].answerArea.items[0].responseFormat.kind, 'single_choice');
  assert.equal(response.codeBlocks.length, 0);
});

test('parseStructuredChatResponse infers answer area from plain judgment exercises', () => {
  const response = parseStructuredChatResponse({
    content: [
      '### 5. 小检查题（确认是否跟上）',
      '请判断下列式子是否为一元一次方程，并说明理由：',
      '1. $4x - 9 = 0$',
      '2. $x^2 + 2x = 5$',
      '3. $3m - n = 7$',
      '',
      '> 完成判断后告诉我你的结论。',
      '',
      '```follow-up-questions',
      '为什么 $a \\neq 0$ 很重要？',
      '```',
    ].join('\n'),
    id: 'message-inferred-judgment',
    role: 'assistant',
  });

  const answerArea = response.segments.find((segment) => segment.type === 'answerArea');
  assert.ok(answerArea);
  assert.equal(answerArea.answerArea.items.length, 3);
  assert.equal(answerArea.answerArea.items[0].responseFormat.kind, 'true_false');
  assert.match(answerArea.answerArea.items[0].prompt, /是一元一次方程/);
  assert.deepEqual(response.followups, ['为什么 $a \\neq 0$ 很重要？']);
});

test('parseStructuredChatResponse infers answer area from plain choice exercises', () => {
  const response = parseStructuredChatResponse({
    content: [
      '### 练一练',
      '1. 下面哪个式子是一元一次方程？',
      'A. $x^2=1$',
      'B. $2x+3=7$',
      'C. $xy=4$',
    ].join('\n'),
    id: 'message-inferred-choice',
    role: 'assistant',
  });

  const answerArea = response.segments.find((segment) => segment.type === 'answerArea');
  assert.ok(answerArea);
  assert.equal(answerArea.answerArea.items[0].responseFormat.kind, 'single_choice');
  assert.equal(answerArea.answerArea.items[0].responseFormat.options[1].label, '$2x+3=7$');
});

test('parseStructuredChatResponse infers answer area from next-step practice prompts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '## 🚀 下一步建议',
      '',
      '你已经掌握了排雷的基本逻辑。接下来我们进入**变形实操**：',
      '试着把第 1 题 3x - 5 = 2x + 1 按照标准形式 ax + b = 0 的要求，一步步把项移到左边并合并。请告诉我整理后的 a 和 b 分别是多少？',
      '',
      '（你可以直接在回复中写出你的整理步骤，我会帮你核对每一步的依据。）',
    ].join('\n'),
    id: 'message-next-step',
    role: 'assistant',
  });

  const answerArea = response.segments.find((segment) => segment.type === 'answerArea');
  assert.ok(answerArea);
  assert.equal(answerArea.answerArea.title, '🚀 下一步建议');
  assert.equal(answerArea.answerArea.items[0].responseFormat.kind, 'fill_blank');
  assert.deepEqual(
    answerArea.answerArea.items[0].responseFormat.blanks.map((blank) => blank.id),
    ['a', 'b'],
  );
});

test('parseStructuredChatResponse does not infer answer area from feedback-only next-step advice', () => {
  const response = parseStructuredChatResponse({
    content: [
      '## 下一步练习',
      '',
      '你算对了结果，但这里有一个更高效的习惯可以建立：先约分，再乘。这道题如果先约分——整数 8 和分母 4 同时除以 4——算式会变成 $\\frac{3}{1}\\times2=6$，全程心算就能完成，不容易因为大数乘除而出错。下次遇到分数乘整数，可以试着先看整数和分母有没有公因数，有的话先约掉再算，效率会高很多。',
    ].join('\n'),
    id: 'message-feedback-only-next-step',
    role: 'assistant',
  });

  assert.equal(response.segments.some((segment) => segment.type === 'answerArea'), false);
});

test('parseStructuredChatResponse infers lightweight answer area from retry calculation prompts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '## 一句话总结',
      '',
      '优先用倍数关系和整除规则来“扫一眼”，不需要动笔算。',
      '',
      '经过 5 ~ 10 次有意识的练习，这就会变成你的本能反应。要不要现在就用这个方法，重新试试 $\\frac{5}{6}\\times9$ 这道题？告诉我你的判断过程和结果。',
    ].join('\n'),
    id: 'message-retry-calculation',
    role: 'assistant',
  });

  const answerArea = response.segments.find((segment) => segment.type === 'answerArea');
  assert.ok(answerArea);
  assert.equal(answerArea.answerArea.items.length, 2);
  assert.equal(answerArea.answerArea.items[0].responseFormat.kind, 'single_choice');
  assert.equal(answerArea.answerArea.items[1].responseFormat.kind, 'numeric');
  assert.match(answerArea.answerArea.description, /不用打一大段过程/);
});

test('parseStructuredChatResponse keeps the actual self-check statement in inferred action answer areas', () => {
  const response = parseStructuredChatResponse({
    content: [
      '好的，我们来做一次快速自检。请观察下面的说法，直接告诉我它**对还是错**。',
      '',
      '---',
      '',
      '### 自检题',
      '',
      '**题目：**',
      '“37 是由 3 个一和 7 个十组成的。”',
      '',
      '- 这个说法正确还是错误？',
      '',
      '> 不必写解释，**只回答“对”或“错”** 就行。我等你回答后再给你反馈。',
    ].join('\n'),
    id: 'message-action-self-check',
    role: 'assistant',
  });

  const answerArea = response.segments.find((segment) => segment.type === 'answerArea');
  assert.ok(answerArea);
  assert.equal(answerArea.answerArea.title, '自检题');
  assert.match(answerArea.answerArea.items[0].prompt, /37 是由 3 个一和 7 个十组成的/);
  assert.match(answerArea.answerArea.items[0].prompt, /正确还是错误|对还是错/);
  assert.equal(answerArea.answerArea.items[0].responseFormat.kind, 'true_false');
});

test('parseStructuredChatResponse turns stage review into continue-only action', () => {
  const response = parseStructuredChatResponse({
    content: [
      '## 阶段一回顾与下一步',
      '',
      '恭喜你！你已经成功攻克了阶段一的所有核心目标：1. ✅ 掌握了字面拆解（一元、一次、方程）。2. ✅ 能独立写出并识别标准形式 $ax+b=0$。3. ✅ 理解了 $a \\ne 0$ 的逻辑必要性。4. ✅ 区分了“整理标准形式”与“求解”的区别。',
      '',
      '```follow-up-questions',
      '阶段一测评的题型大概是什么样的？',
      '进入阶段二后，第一步通常会学什么？',
      '```',
    ].join('\n'),
    id: 'message-stage-review',
    role: 'assistant',
  });

  const answerArea = response.segments.find((segment) => segment.type === 'answerArea');
  assert.ok(answerArea);
  assert.equal(answerArea.answerArea.title, '阶段一回顾与下一步');
  assert.equal(answerArea.answerArea.submitLabel, '进入下一步');
  assert.equal(answerArea.answerArea.items[0].responseFormat.kind, 'continue');
});

test('parseStructuredChatResponse does not infer answer area from normal numbered explanations', () => {
  const response = parseStructuredChatResponse({
    content: [
      '### 2. 学习路径与完成标准',
      '1. 先理解定义。',
      '2. 再整理标准形式。',
      '3. 最后做题。',
    ].join('\n'),
    id: 'message-normal-list',
    role: 'assistant',
  });

  assert.equal(response.segments.some((segment) => segment.type === 'answerArea'), false);
});

test('parseStructuredChatResponse ignores incomplete follow-up warnings', () => {
  const response = parseStructuredChatResponse({
    content: [
      '这部分已经讲完了。',
      '',
      '```follow-up-questions',
      '我应该先练哪一步？',
    ].join('\n'),
    id: 'message-incomplete-followups',
    role: 'assistant',
  });

  assert.equal(response.warnings.length, 0);
  assert.equal(response.followups.length, 0);
});

test('parseStructuredChatResponse emits warnings for incomplete blocks', () => {
  const response = parseStructuredChatResponse({
    content: [
      '继续看这个过程。',
      '',
      '```plantuml',
      '@startuml',
      'Alice -> Bob: hi',
    ].join('\n'),
    id: 'message-2',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.warnings.length, 1);
  assert.equal(response.warnings[0].code, 'incomplete_artifact');
});

test('parseStructuredChatResponse renders local interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看导数和切线。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'quadratic' },
        subtitle: '观察割线如何逼近切线',
        templateId: 'derivative-tangent-lab',
        title: '导数与切线观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '导数与切线观察台');
  assert.match(response.artifacts[0].html, /Interactive Math Lab/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders the local CNN overfitting lab', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们先比较基线和单变量干预。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'augmentation' },
        templateId: 'cnn-overfitting-lab',
        title: 'CNN 过拟合诊断实验',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-cnn-overfitting',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, 'CNN 过拟合诊断实验');
  assert.match(response.artifacts[0].html, /CNN 训练与验证准确率曲线/);
  assert.match(response.artifacts[0].html, /教学模拟数据/);
  assert.doesNotMatch(response.artifacts[0].html, /<canvas/i);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local probability interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看概率分布的采样效果。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'binomial' },
        subtitle: '观察理论分布和样本频率如何靠近',
        templateId: 'probability-distribution-lab',
        title: '概率分布观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3b',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '概率分布观察台');
  assert.match(response.artifacts[0].html, /概率分布画布/);
  assert.match(response.artifacts[0].html, /追加采样/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local sorting interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看快速排序和冒泡排序的直觉差异。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'bubble' },
        templateId: 'sorting-visualizer',
        title: '排序过程观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3sort',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '排序过程观察台');
  assert.match(response.artifacts[0].html, /Interactive Algorithm Lab/);
  assert.match(response.artifacts[0].html, /排序过程画布/);
  assert.match(response.artifacts[0].html, /单步推进/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local graph-traversal interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看 BFS 和 DFS 为什么会给出不同顺序。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'bfs' },
        templateId: 'graph-traversal-visualizer',
        title: '图遍历观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3graph',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '图遍历观察台');
  assert.match(response.artifacts[0].html, /Interactive Algorithm Lab/);
  assert.match(response.artifacts[0].html, /图遍历画布/);
  assert.match(response.artifacts[0].html, /辅助结构/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local stack-queue interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看栈和队列为什么出元素的顺序不同。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'stack' },
        templateId: 'stack-queue-visualizer',
        title: '栈与队列观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3queue',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '栈与队列观察台');
  assert.match(response.artifacts[0].html, /栈与队列画布/);
  assert.match(response.artifacts[0].html, /结构变化前后/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local limit-continuity interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看极限与连续如何对应。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'removable' },
        templateId: 'limit-continuity-lab',
        title: '极限与连续观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3bc',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '极限与连续观察台');
  assert.match(response.artifacts[0].html, /极限连续画布/);
  assert.match(response.artifacts[0].html, /连续性判断/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local epsilon-delta interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看 epsilon-delta 如何匹配两个邻域。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'quadratic' },
        templateId: 'epsilon-delta-lab',
        title: 'epsilon-delta 观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3be',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, 'epsilon-delta 观察台');
  assert.match(response.artifacts[0].html, /epsilon-delta 画布/);
  assert.match(response.artifacts[0].html, /邻域内最大偏差/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local Taylor interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看泰勒展开怎样逼近原函数。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'exp' },
        templateId: 'taylor-series-lab',
        title: '泰勒展开观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3bd',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '泰勒展开观察台');
  assert.match(response.artifacts[0].html, /泰勒展开画布/);
  assert.match(response.artifacts[0].html, /局部最大误差/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local wave-equation interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看波动方程里的振型为什么会来回振荡。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'mixed' },
        templateId: 'wave-equation-lab',
        title: '波动方程观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3a-wave',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '波动方程观察台');
  assert.match(response.artifacts[0].html, /波动方程画布/);
  assert.match(response.artifacts[0].html, /主导振型/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local heat-equation interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看热方程为什么会先消灭高频细节。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'mixed' },
        templateId: 'heat-equation-lab',
        title: '热方程观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3a-heat',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '热方程观察台');
  assert.match(response.artifacts[0].html, /热方程画布/);
  assert.match(response.artifacts[0].html, /主导模态/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local inverse-Laplace interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看逆拉普拉斯怎样把极点还原成时域结构。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'distinct' },
        templateId: 'inverse-laplace-lab',
        title: '逆拉普拉斯观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3a-inverse',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '逆拉普拉斯观察台');
  assert.match(response.artifacts[0].html, /逆拉普拉斯画布/);
  assert.match(response.artifacts[0].html, /部分分式 \/ 极点/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local transfer-function interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看传递函数的极点如何决定阶跃响应。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'underdamped' },
        templateId: 'transfer-function-lab',
        title: '传递函数观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3a-transfer',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '传递函数观察台');
  assert.match(response.artifacts[0].html, /传递函数响应画布/);
  assert.match(response.artifacts[0].html, /极点位置/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local convergence-test interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看级数收敛判别法如何抓住衰减速度。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'ratio' },
        templateId: 'convergence-tests-lab',
        title: '收敛判别观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3aa-convergence',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '收敛判别观察台');
  assert.match(response.artifacts[0].html, /收敛判别法画布/);
  assert.match(response.artifacts[0].html, /判别量/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local Laplace interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看拉普拉斯变换怎样把时间信号压成像函数。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'decay' },
        templateId: 'laplace-transform-lab',
        title: '拉普拉斯观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3ba-laplace',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '拉普拉斯观察台');
  assert.match(response.artifacts[0].html, /拉普拉斯变换画布/);
  assert.match(response.artifacts[0].html, /近似 F\(s\)/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local complex-roots interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看复数单位根为什么会等角分布。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'unit' },
        templateId: 'complex-roots-lab',
        title: '复数单位根观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3bb-roots',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '复数单位根观察台');
  assert.match(response.artifacts[0].html, /复数单位根画布/);
  assert.match(response.artifacts[0].html, /根的表达/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local direction-field interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看微分方程方向场怎样引导解曲线前进。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'linear' },
        templateId: 'direction-field-lab',
        title: '方向场观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3bc-direction',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '方向场观察台');
  assert.match(response.artifacts[0].html, /微分方程方向场画布/);
  assert.match(response.artifacts[0].html, /局部斜率与趋势/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local complex-plane interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看复数乘法为什么会带来旋转。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'multiply-i' },
        templateId: 'complex-plane-lab',
        title: '复数平面观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3bd-complex',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '复数平面观察台');
  assert.match(response.artifacts[0].html, /复数平面画布/);
  assert.match(response.artifacts[0].html, /极坐标表达/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local eigenvector interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看特征向量为什么在线性变换后仍保持同线。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'symmetric' },
        templateId: 'eigenvector-lab',
        title: '特征向量观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3beigen',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '特征向量观察台');
  assert.match(response.artifacts[0].html, /特征值向量画布/);
  assert.match(response.artifacts[0].html, /特征值与特征方向/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local Newton iteration interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看牛顿迭代如何利用切线逼近零点。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'quadratic' },
        templateId: 'newton-iteration-lab',
        title: '牛顿迭代观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3bf',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '牛顿迭代观察台');
  assert.match(response.artifacts[0].html, /牛顿迭代画布/);
  assert.match(response.artifacts[0].html, /当前估计与下一步/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local vector-similarity interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看词嵌入里的向量相似度。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'related' },
        templateId: 'vector-similarity-lab',
        title: '向量相似度观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3c',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '向量相似度观察台');
  assert.match(response.artifacts[0].html, /向量相似度画布/);
  assert.match(response.artifacts[0].html, /余弦相似度/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local Fourier interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看傅里叶级数如何逼近方波。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'square' },
        templateId: 'fourier-series-lab',
        title: '傅里叶级数观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3d',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '傅里叶级数观察台');
  assert.match(response.artifacts[0].html, /傅里叶级数画布/);
  assert.match(response.artifacts[0].html, /保留项数/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local triangle-geometry interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看三角形重心的几何构造。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'median' },
        templateId: 'triangle-geometry-lab',
        title: '三角形几何观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3e',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '三角形几何观察台');
  assert.match(response.artifacts[0].html, /三角形几何画布/);
  assert.match(response.artifacts[0].html, /几何构造/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local sequence-convergence interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看数列和级数为什么有时收敛有时发散。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'p-series' },
        templateId: 'sequence-convergence-lab',
        title: '收敛观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3f',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '收敛观察台');
  assert.match(response.artifacts[0].html, /数列收敛画布/);
  assert.match(response.artifacts[0].html, /收敛判断/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local confidence-interval interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看置信区间的覆盖率。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: '95' },
        templateId: 'confidence-interval-lab',
        title: '置信区间观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3g',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '置信区间观察台');
  assert.match(response.artifacts[0].html, /置信区间画布/);
  assert.match(response.artifacts[0].html, /重新抽样/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse renders local conic-sections interactive-template artifacts', () => {
  const response = parseStructuredChatResponse({
    content: [
      '我们来看圆锥曲线的焦点和准线。',
      '',
      '```interactive-template',
      JSON.stringify({
        config: { preset: 'parabola' },
        templateId: 'conic-sections-lab',
        title: '圆锥曲线观察台',
      }, null, 2),
      '```',
    ].join('\n'),
    id: 'message-3h',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 1);
  assert.equal(response.artifacts[0].title, '圆锥曲线观察台');
  assert.match(response.artifacts[0].html, /圆锥曲线画布/);
  assert.match(response.artifacts[0].html, /圆锥曲线类型/);
  assert.equal(response.warnings.length, 0);
});

test('parseStructuredChatResponse warns for invalid interactive-template blocks', () => {
  const response = parseStructuredChatResponse({
    content: [
      '先看这个画布。',
      '',
      '```interactive-template',
      '{ not-json }',
      '```',
    ].join('\n'),
    id: 'message-4',
    role: 'assistant',
  });

  assert.equal(response.artifacts.length, 0);
  assert.equal(response.warnings.length, 1);
  assert.equal(response.warnings[0].code, 'invalid_artifact');
});
