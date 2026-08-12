import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildInteractiveTemplatePrompt,
  getInteractiveTemplateTelemetryDetails,
  selectInteractiveTemplate,
} from '../src/lib/interactiveTemplateLibrary.ts';

test('selectInteractiveTemplate matches sorting visualizer', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互动画演示快速排序的分区过程',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'sorting-visualizer');
  assert.equal(template?.track, 'algorithm');
});

test('selectInteractiveTemplate matches graph traversal visualizer', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互动画演示 BFS 和 DFS 的访问过程',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'graph-traversal-visualizer');
  assert.equal(template?.track, 'algorithm');
});

test('selectInteractiveTemplate matches stack and queue visualizer', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个交互实验，讲解栈和队列的入栈出栈、入队出队过程',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'stack-queue-visualizer');
  assert.equal(template?.track, 'algorithm');
});

test('selectInteractiveTemplate matches function graph requests with visual cues', () => {
  const template = selectInteractiveTemplate([
    {
      content: '解释函数图像如何随着参数变化',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'function-graph-explorer');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches CNN overfitting diagnosis requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '训练准确率 94%，验证准确率只有 69%，该怎么诊断？',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'cnn-overfitting-lab');
  assert.equal(template?.track, 'ai');
});

test('selectInteractiveTemplate matches integral area lab for accumulation demos', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请做一个交互实验，讲解定积分面积如何逐步累积',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'integral-area-lab');
});

test('selectInteractiveTemplate matches probability demos with explicit visual intent', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个能自己操作的概率分布演示页面',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'probability-distribution-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches epsilon-delta tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '我总被 epsilon-delta 证明卡住，给我做个交互实验',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'epsilon-delta-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches limit-and-continuity tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：极限与连续入门',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'limit-continuity-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches Taylor-series experiment requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '把泰勒展开做成可调参数的小实验',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'taylor-series-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches wave-equation tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释波动方程为什么不会像热方程那样把形状抹平',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'wave-equation-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches heat-equation tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释热方程为什么会先抹平高频细节',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'heat-equation-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches inverse-Laplace tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释逆拉普拉斯为什么常要先做部分分式展开',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'inverse-laplace-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches transfer-function tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释传递函数的极点为什么决定阶跃响应',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'transfer-function-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches convergence-test tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释比值判别法为什么要看极限是否小于 1',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'convergence-tests-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches Laplace tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释拉普拉斯变换为什么要乘 e^{-st}',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'laplace-transform-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches complex-roots tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释复数单位根为什么会均匀分布在单位圆上',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'complex-roots-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches direction-field tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释微分方程方向场到底应该怎么看',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'direction-field-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches complex-plane tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释复数乘以 i 为什么会在复平面上旋转 90 度',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'complex-plane-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches eigenvector tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释特征向量为什么在线性变换后方向不变',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'eigenvector-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches Newton iteration tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布讲解牛顿迭代为什么能一步步逼近零点',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'newton-iteration-lab');
  assert.equal(template?.track, 'math');
});

test('selectInteractiveTemplate matches linear-algebra stage tutoring via embedding keyword', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：线性代数与词嵌入基础',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'vector-similarity-lab');
});

test('selectInteractiveTemplate matches Fourier-series experiment requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '把傅里叶级数做成可调参数的小实验',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'fourier-series-lab');
});

test('selectInteractiveTemplate matches triangle geometry tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布讲解三角形三条中线为什么交于重心',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'triangle-geometry-lab');
});

test('selectInteractiveTemplate matches sequence convergence experiment requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个交互实验观察数列和级数是否收敛',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'sequence-convergence-lab');
});

test('selectInteractiveTemplate matches confidence-interval experiment requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个交互实验看置信区间为什么有时不覆盖真实均值',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'confidence-interval-lab');
});

test('selectInteractiveTemplate matches conic-sections tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请用交互画布解释抛物线的焦点和准线',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'conic-sections-lab');
});

test('selectInteractiveTemplate prefers wave-equation lab over Fourier lab', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个交互实验，解释弦振动里的傅里叶模态为什么只是往复切换而不衰减',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'wave-equation-lab');
});

test('selectInteractiveTemplate prefers heat-equation lab over Fourier lab', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个交互实验，解释热方程里的傅里叶模态为什么会按不同速度衰减',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'heat-equation-lab');
});

test('selectInteractiveTemplate prefers inverse-Laplace lab over Laplace lab', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个交互实验，解释逆拉普拉斯和部分分式展开怎么配合使用',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'inverse-laplace-lab');
});

test('selectInteractiveTemplate prefers transfer-function lab over Laplace lab', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个交互实验，解释传递函数和阶跃响应的关系',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'transfer-function-lab');
});

test('selectInteractiveTemplate prefers convergence-test lab over generic sequence lab', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个交互实验，解释级数收敛判别法为什么看尾部衰减速度',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'convergence-tests-lab');
});

test('selectInteractiveTemplate matches topic-only Laplace stage tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：拉普拉斯变换与 s 域入门',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'laplace-transform-lab');
});

test('selectInteractiveTemplate matches topic-only wave-equation stage tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：偏微分方程与波动方程入门',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'wave-equation-lab');
});

test('selectInteractiveTemplate matches topic-only heat-equation stage tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：偏微分方程与热方程入门',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'heat-equation-lab');
});

test('selectInteractiveTemplate matches topic-only inverse-Laplace stage tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：逆拉普拉斯与部分分式展开',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'inverse-laplace-lab');
});

test('selectInteractiveTemplate matches topic-only transfer-function stage tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：传递函数与系统响应入门',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'transfer-function-lab');
});

test('selectInteractiveTemplate matches topic-only convergence-test stage tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：级数收敛判别法入门',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'convergence-tests-lab');
});

test('selectInteractiveTemplate prefers complex-roots lab over generic complex-plane lab', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个交互实验，解释复数单位根和棣莫弗公式的关系',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'complex-roots-lab');
});

test('selectInteractiveTemplate matches topic-only direction-field stage tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：常微分方程与方向场入门',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'direction-field-lab');
});

test('selectInteractiveTemplate matches topic-only complex-roots stage tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：复数单位根与棣莫弗公式',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'complex-roots-lab');
});

test('selectInteractiveTemplate matches topic-only complex stage tutoring requests', () => {
  const template = selectInteractiveTemplate([
    {
      content: '继续第 1 阶段导学：复数与欧拉公式入门',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'complex-plane-lab');
});

test('selectInteractiveTemplate prefers eigenvector lab over generic vector transform lab', () => {
  const template = selectInteractiveTemplate([
    {
      content: '做一个交互实验，解释矩阵特征值和特征向量在二维线性变换里的意义',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'eigenvector-lab');
});

test('selectInteractiveTemplate prefers Newton iteration over generic tangent labs', () => {
  const template = selectInteractiveTemplate([
    {
      content: '请做一个交互实验，解释牛顿迭代里的切线法怎么求根',
      role: 'user',
    },
  ]);

  assert.ok(template);
  assert.equal(template?.id, 'newton-iteration-lab');
});

test('selectInteractiveTemplate keeps non-visual probability questions on normal answer path', () => {
  const template = selectInteractiveTemplate([
    {
      content: '解释期望和方差分别是什么意思',
      role: 'user',
    },
  ]);

  assert.equal(template, null);
});

test('getInteractiveTemplateTelemetryDetails returns stable fields for matched and missing templates', () => {
  assert.deepEqual(
    getInteractiveTemplateTelemetryDetails({
      guidance: ['1. test'],
      id: 'heat-equation-lab',
      title: '偏微分方程与热方程实验',
      track: 'math',
    }),
    {
      interactiveTemplateId: 'heat-equation-lab',
      interactiveTemplateMatched: true,
      interactiveTemplateTrack: 'math',
    },
  );

  assert.deepEqual(getInteractiveTemplateTelemetryDetails(null), {
    interactiveTemplateId: null,
    interactiveTemplateMatched: false,
    interactiveTemplateTrack: null,
  });
});

test('buildInteractiveTemplatePrompt returns null for missing template', () => {
  assert.equal(buildInteractiveTemplatePrompt(null), null);
});

test('buildInteractiveTemplatePrompt includes shared and math-specific quality guidance', () => {
  const prompt = buildInteractiveTemplatePrompt({
    guidance: ['1. 测试模板要求。'],
    id: 'derivative-tangent-lab',
    title: '导数与切线实验',
    track: 'math',
  });

  assert.ok(prompt?.includes('高质量画布通用要求：'));
  assert.ok(prompt?.includes('数学画布额外要求：'));
  assert.ok(prompt?.includes('interactive-template'));
  assert.ok(prompt?.includes('测试模板要求'));
});
