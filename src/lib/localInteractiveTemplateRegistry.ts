import { LOCAL_INTERACTIVE_TEMPLATE_ALGORITHM_REGISTRY } from './localInteractiveTemplateAlgorithmRegistry.ts';
import { renderConfidenceIntervalTemplate } from './interactiveTemplates/confidenceIntervalTemplate.ts';
import { renderComplexPlaneTemplate } from './interactiveTemplates/complexPlaneTemplate.ts';
import { renderComplexRootsTemplate } from './interactiveTemplates/complexRootsTemplate.ts';
import { renderConvergenceTestsTemplate } from './interactiveTemplates/convergenceTestsTemplate.ts';
import { renderConicSectionsTemplate } from './interactiveTemplates/conicSectionsTemplate.ts';
import { renderCnnOverfittingTemplate } from './interactiveTemplates/cnnOverfittingTemplate.ts';
import { renderDerivativeTangentTemplate } from './interactiveTemplates/derivativeTangentTemplate.ts';
import { renderDirectionFieldTemplate } from './interactiveTemplates/directionFieldTemplate.ts';
import { renderEigenvectorTemplate } from './interactiveTemplates/eigenvectorTemplate.ts';
import { renderEpsilonDeltaTemplate } from './interactiveTemplates/epsilonDeltaTemplate.ts';
import { renderFourierSeriesTemplate } from './interactiveTemplates/fourierSeriesTemplate.ts';
import { renderFunctionGraphTemplate } from './interactiveTemplates/functionGraphTemplate.ts';
import { renderHeatEquationTemplate } from './interactiveTemplates/heatEquationTemplate.ts';
import { renderIntegralAreaTemplate } from './interactiveTemplates/integralAreaTemplate.ts';
import { renderInverseLaplaceTemplate } from './interactiveTemplates/inverseLaplaceTemplate.ts';
import { renderLaplaceTransformTemplate } from './interactiveTemplates/laplaceTransformTemplate.ts';
import { renderLimitContinuityTemplate } from './interactiveTemplates/limitContinuityTemplate.ts';
import { renderNewtonIterationTemplate } from './interactiveTemplates/newtonIterationTemplate.ts';
import { renderProbabilityDistributionTemplate } from './interactiveTemplates/probabilityDistributionTemplate.ts';
import { renderSequenceConvergenceTemplate } from './interactiveTemplates/sequenceConvergenceTemplate.ts';
import { renderTaylorSeriesTemplate } from './interactiveTemplates/taylorSeriesTemplate.ts';
import { renderTransferFunctionTemplate } from './interactiveTemplates/transferFunctionTemplate.ts';
import { renderTriangleGeometryTemplate } from './interactiveTemplates/triangleGeometryTemplate.ts';
import { renderVectorSimilarityTemplate } from './interactiveTemplates/vectorSimilarityTemplate.ts';
import { renderVectorTransformTemplate } from './interactiveTemplates/vectorTransformTemplate.ts';
import { renderWaveEquationTemplate } from './interactiveTemplates/waveEquationTemplate.ts';
import type { LocalInteractiveTemplateRegistration } from './localInteractiveTemplateTypes.ts';

const LOCAL_INTERACTIVE_TEMPLATE_REGISTRY = {
  'cnn-overfitting-lab': {
    defaultTitle: 'CNN 过拟合诊断实验',
    example: {
      config: { preset: 'baseline' },
      subtitle: '一次只改变一个变量，比较训练曲线、验证曲线和泛化间隙',
      title: 'CNN 过拟合诊断实验',
    },
    presetHelp:
      '- config.preset 可选：`baseline`、`augmentation`、`weight-decay`、`dropout`',
    render: (config) =>
      renderCnnOverfittingTemplate(
        config as Parameters<typeof renderCnnOverfittingTemplate>[0],
      ),
  },
  'confidence-interval-lab': {
    defaultTitle: '置信区间实验',
    example: {
      config: { preset: '95' },
      subtitle: '观察区间覆盖率怎样在重复抽样里波动',
      title: '置信区间观察台',
    },
    presetHelp: '- config.preset 可选：`90`、`95`、`99`',
    render: (config) =>
      renderConfidenceIntervalTemplate(
        config as Parameters<typeof renderConfidenceIntervalTemplate>[0],
      ),
  },
  'complex-plane-lab': {
    defaultTitle: '复数平面与极坐标实验',
    example: {
      config: { preset: 'multiply-i' },
      subtitle: '观察复数乘法为什么会带来旋转与缩放',
      title: '复数平面观察台',
    },
    presetHelp: '- config.preset 可选：`polar`、`multiply-i`、`square`',
    render: (config) =>
      renderComplexPlaneTemplate(
        config as Parameters<typeof renderComplexPlaneTemplate>[0],
      ),
  },
  'complex-roots-lab': {
    defaultTitle: '复数单位根实验',
    example: {
      config: { preset: 'unit' },
      subtitle: '观察 z^n = w 的 n 个根为什么会均匀分布',
      title: '复数单位根观察台',
    },
    presetHelp: '- config.preset 可选：`unit`、`rotated`、`scaled`',
    render: (config) =>
      renderComplexRootsTemplate(
        config as Parameters<typeof renderComplexRootsTemplate>[0],
      ),
  },
  'convergence-tests-lab': {
    defaultTitle: '级数收敛判别法实验',
    example: {
      config: { preset: 'ratio' },
      subtitle: '观察判别量怎样跨过关键阈值 1',
      title: '收敛判别观察台',
    },
    presetHelp: '- config.preset 可选：`ratio`、`root`、`integral`',
    render: (config) =>
      renderConvergenceTestsTemplate(
        config as Parameters<typeof renderConvergenceTestsTemplate>[0],
      ),
  },
  'conic-sections-lab': {
    defaultTitle: '圆锥曲线实验',
    example: {
      config: { preset: 'parabola' },
      subtitle: '观察焦点、准线与曲线形状如何对应',
      title: '圆锥曲线观察台',
    },
    presetHelp: '- config.preset 可选：`parabola`、`ellipse`、`hyperbola`',
    render: (config) =>
      renderConicSectionsTemplate(
        config as Parameters<typeof renderConicSectionsTemplate>[0],
      ),
  },
  'derivative-tangent-lab': {
    defaultTitle: '导数与切线实验',
    example: {
      config: { preset: 'quadratic' },
      subtitle: '观察割线如何逐渐逼近切线',
      title: '导数与切线观察台',
    },
    presetHelp: '- config.preset 可选：`quadratic`、`cubic`、`sine`',
    render: (config) =>
      renderDerivativeTangentTemplate(
        config as Parameters<typeof renderDerivativeTangentTemplate>[0],
      ),
  },
  'direction-field-lab': {
    defaultTitle: '微分方程方向场实验',
    example: {
      config: { preset: 'linear' },
      subtitle: '观察局部斜率怎样一步步牵引出解曲线',
      title: '方向场观察台',
    },
    presetHelp: '- config.preset 可选：`linear`、`logistic`、`forcing`',
    render: (config) =>
      renderDirectionFieldTemplate(
        config as Parameters<typeof renderDirectionFieldTemplate>[0],
      ),
  },
  'eigenvector-lab': {
    defaultTitle: '特征值与特征向量实验',
    example: {
      config: { preset: 'symmetric' },
      subtitle: '观察哪些方向在线性变换后只缩放、不偏转',
      title: '特征向量观察台',
    },
    presetHelp: '- config.preset 可选：`diagonal`、`symmetric`、`coupled`',
    render: (config) =>
      renderEigenvectorTemplate(
        config as Parameters<typeof renderEigenvectorTemplate>[0],
      ),
  },
  'epsilon-delta-lab': {
    defaultTitle: 'epsilon-delta 直觉实验',
    example: {
      config: { preset: 'quadratic' },
      subtitle: '观察 epsilon 带与 delta 邻域怎样互相匹配',
      title: 'epsilon-delta 观察台',
    },
    presetHelp: '- config.preset 可选：`quadratic`、`absolute`、`sine`',
    render: (config) =>
      renderEpsilonDeltaTemplate(
        config as Parameters<typeof renderEpsilonDeltaTemplate>[0],
      ),
  },
  'fourier-series-lab': {
    defaultTitle: '傅里叶级数实验',
    example: {
      config: { preset: 'square' },
      subtitle: '观察部分和如何逐渐逼近目标波形',
      title: '傅里叶级数观察台',
    },
    presetHelp: '- config.preset 可选：`square`、`sawtooth`、`triangle`',
    render: (config) =>
      renderFourierSeriesTemplate(
        config as Parameters<typeof renderFourierSeriesTemplate>[0],
      ),
  },
  'function-graph-explorer': {
    defaultTitle: '函数图像探索器',
    example: {
      config: { preset: 'quadratic' },
      subtitle: '观察二次函数的开口方向、顶点位置和参数变化',
      title: '二次函数图像变化',
    },
    presetHelp: '- config.preset 可选：`quadratic`、`sine`、`exponential`',
    render: (config) =>
      renderFunctionGraphTemplate(
        config as Parameters<typeof renderFunctionGraphTemplate>[0],
      ),
  },
  'heat-equation-lab': {
    defaultTitle: '偏微分方程与热方程实验',
    example: {
      config: { preset: 'mixed' },
      subtitle: '观察热扩散为什么总是先抹平高频细节',
      title: '热方程观察台',
    },
    presetHelp: '- config.preset 可选：`mode`、`mixed`、`step`',
    render: (config) =>
      renderHeatEquationTemplate(
        config as Parameters<typeof renderHeatEquationTemplate>[0],
      ),
  },
  'integral-area-lab': {
    defaultTitle: '积分面积累积实验',
    example: {
      config: { preset: 'quadratic' },
      subtitle: '观察黎曼和如何逼近曲线下面积',
      title: '积分面积累积',
    },
    presetHelp: '- config.preset 可选：`quadratic`、`linear`、`sine`',
    render: (config) =>
      renderIntegralAreaTemplate(
        config as Parameters<typeof renderIntegralAreaTemplate>[0],
      ),
  },
  'inverse-laplace-lab': {
    defaultTitle: '逆拉普拉斯与部分分式实验',
    example: {
      config: { preset: 'distinct' },
      subtitle: '观察极点与部分分式怎样还原成时域结构',
      title: '逆拉普拉斯观察台',
    },
    presetHelp: '- config.preset 可选：`distinct`、`repeated`、`complex`',
    render: (config) =>
      renderInverseLaplaceTemplate(
        config as Parameters<typeof renderInverseLaplaceTemplate>[0],
      ),
  },
  'laplace-transform-lab': {
    defaultTitle: '拉普拉斯变换实验',
    example: {
      config: { preset: 'decay' },
      subtitle: '观察 e^{-st} 怎样把一段时间信号压成像函数 F(s)',
      title: '拉普拉斯观察台',
    },
    presetHelp: '- config.preset 可选：`decay`、`sine`、`pulse`',
    render: (config) =>
      renderLaplaceTransformTemplate(
        config as Parameters<typeof renderLaplaceTransformTemplate>[0],
      ),
  },
  'limit-continuity-lab': {
    defaultTitle: '极限与连续实验',
    example: {
      config: { preset: 'removable' },
      subtitle: '观察左右逼近与点值是否一致',
      title: '极限与连续观察台',
    },
    presetHelp: '- config.preset 可选：`removable`、`continuous`、`jump`',
    render: (config) =>
      renderLimitContinuityTemplate(
        config as Parameters<typeof renderLimitContinuityTemplate>[0],
      ),
  },
  'newton-iteration-lab': {
    defaultTitle: '牛顿迭代求根实验',
    example: {
      config: { preset: 'quadratic' },
      subtitle: '观察切线如何把零点近似一步步修正出来',
      title: '牛顿迭代观察台',
    },
    presetHelp: '- config.preset 可选：`quadratic`、`cubic`、`cosine`',
    render: (config) =>
      renderNewtonIterationTemplate(
        config as Parameters<typeof renderNewtonIterationTemplate>[0],
      ),
  },
  'probability-distribution-lab': {
    defaultTitle: '概率分布实验',
    example: {
      config: { preset: 'binomial' },
      subtitle: '观察理论分布和样本频率如何靠近',
      title: '概率分布观察台',
    },
    presetHelp: '- config.preset 可选：`normal`、`binomial`',
    render: (config) =>
      renderProbabilityDistributionTemplate(
        config as Parameters<typeof renderProbabilityDistributionTemplate>[0],
      ),
  },
  'sequence-convergence-lab': {
    defaultTitle: '数列与级数收敛实验',
    example: {
      config: { preset: 'p-series' },
      subtitle: '观察数列项与部分和是否一起趋于稳定',
      title: '收敛观察台',
    },
    presetHelp: '- config.preset 可选：`geometric`、`alternating`、`p-series`',
    render: (config) =>
      renderSequenceConvergenceTemplate(
        config as Parameters<typeof renderSequenceConvergenceTemplate>[0],
      ),
  },
  'taylor-series-lab': {
    defaultTitle: '泰勒展开实验',
    example: {
      config: { preset: 'exp' },
      subtitle: '观察局部导数信息如何拼出近似曲线',
      title: '泰勒展开观察台',
    },
    presetHelp: '- config.preset 可选：`exp`、`sine`、`log1p`',
    render: (config) =>
      renderTaylorSeriesTemplate(
        config as Parameters<typeof renderTaylorSeriesTemplate>[0],
      ),
  },
  'transfer-function-lab': {
    defaultTitle: '传递函数与系统响应实验',
    example: {
      config: { preset: 'underdamped' },
      subtitle: '观察极点怎样决定响应的快慢与振荡',
      title: '传递函数观察台',
    },
    presetHelp: '- config.preset 可选：`first-order`、`underdamped`、`overdamped`',
    render: (config) =>
      renderTransferFunctionTemplate(
        config as Parameters<typeof renderTransferFunctionTemplate>[0],
      ),
  },
  'triangle-geometry-lab': {
    defaultTitle: '三角形几何实验',
    example: {
      config: { preset: 'median' },
      subtitle: '观察关键构造线为何交于同一点',
      title: '三角形几何观察台',
    },
    presetHelp: '- config.preset 可选：`median`、`altitude`、`angle-bisector`',
    render: (config) =>
      renderTriangleGeometryTemplate(
        config as Parameters<typeof renderTriangleGeometryTemplate>[0],
      ),
  },
  'vector-similarity-lab': {
    defaultTitle: '向量相似度与词嵌入实验',
    example: {
      config: { preset: 'related' },
      subtitle: '观察向量方向、投影和语义接近之间的关系',
      title: '向量相似度观察台',
    },
    presetHelp: '- config.preset 可选：`related`、`topical`、`unrelated`、`opposite`',
    render: (config) =>
      renderVectorSimilarityTemplate(
        config as Parameters<typeof renderVectorSimilarityTemplate>[0],
      ),
  },
  'vector-transform-lab': {
    defaultTitle: '向量与线性变换实验',
    example: {
      config: { preset: 'rotation' },
      subtitle: '观察矩阵如何改变向量和单位方格',
      title: '线性变换实验台',
    },
    presetHelp: '- config.preset 可选：`rotation`、`shear`、`scale`',
    render: (config) =>
      renderVectorTransformTemplate(
        config as Parameters<typeof renderVectorTransformTemplate>[0],
      ),
  },
  'wave-equation-lab': {
    defaultTitle: '偏微分方程与波动方程实验',
    example: {
      config: { preset: 'mixed' },
      subtitle: '观察弦的振型怎样往复切换而不是被抹平',
      title: '波动方程观察台',
    },
    presetHelp: '- config.preset 可选：`mode`、`mixed`、`pluck`',
    render: (config) =>
      renderWaveEquationTemplate(
        config as Parameters<typeof renderWaveEquationTemplate>[0],
      ),
  },
  ...LOCAL_INTERACTIVE_TEMPLATE_ALGORITHM_REGISTRY,
} satisfies Record<string, LocalInteractiveTemplateRegistration>;

export type LocalInteractiveTemplateId = keyof typeof LOCAL_INTERACTIVE_TEMPLATE_REGISTRY;

export function getLocalInteractiveTemplateRegistration(templateId: string) {
  return LOCAL_INTERACTIVE_TEMPLATE_REGISTRY[
    templateId as LocalInteractiveTemplateId
  ] ?? null;
}

export function hasLocalInteractiveTemplateRegistration(templateId: string) {
  return getLocalInteractiveTemplateRegistration(templateId) !== null;
}
