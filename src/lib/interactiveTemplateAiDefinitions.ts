/**
 * AI experiment guidance and match rules used by the shared template selector.
 * Keeping these definitions separate prevents the cross-domain registry from
 * becoming a second implementation of the individual rendering templates.
 */

export const AI_TRACK_GUIDANCE = [
  '1. 明确区分教学模拟曲线与真实训练日志，不把示意数值写成真实实验结论。',
  '2. 同时展示训练指标、验证指标与泛化间隙，让诊断依据可以被复查。',
  '3. 优先支持单变量对照，提醒学习者先排除数据泄漏和运行模式错误。',
];

export const CNN_OVERFITTING_TEMPLATE_DEFINITION = {
  allowTopicOnly: true,
  guidance: [
    '1. 主画布同时展示训练准确率、验证准确率和最佳验证轮次，不能只给一条抽象曲线。',
    '2. 控件保留“干预方案 + 强度”，并把基线、数据增强、权重衰减和 Dropout 设计成单变量切换。',
    '3. 固定显示数据隔离与 model.eval() 检查项，避免把实现错误误判为模型容量问题。',
    '4. 页面必须标明数值是教学模拟；真实结论需要由实际训练日志支持。',
  ],
  id: 'cnn-overfitting-lab',
  matcherMode: 'any' as const,
  matchers: [
    /过拟合|泛化间隙/i,
    /训练准确率.{0,24}验证准确率/i,
    /Dropout.{0,24}(eval|验证)|(?:eval|验证).{0,24}Dropout/i,
  ],
  title: 'CNN 过拟合诊断实验',
  track: 'ai' as const,
  visualHintMatchers: [/曲线/i, /诊断/i, /对照实验/i, /正则化/i],
};
