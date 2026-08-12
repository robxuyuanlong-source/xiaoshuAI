/**
 * 构造标准 CNN Demo 的关键导学回答。
 * 使用本地模板协议而不是内嵌任意 HTML，确保现场演示离线可用、画布稳定，
 * 同时把模拟曲线与真实训练结果明确区分。
 */
export function buildCnnOverfittingDemoResponse() {
  const artifact = {
    config: {
      focus: '先排除数据泄漏与 train/eval 模式错误，再比较单一正则化变量。',
      observationPrompt:
        '观察任务：从基线开始，一次只切换一种干预，记录最佳验证轮次与末轮泛化间隙。',
      preset: 'baseline',
    },
    subtitle: '把“训练 94%、验证 69%”拆成可验证的排查顺序',
    templateId: 'cnn-overfitting-lab',
    title: 'CNN 过拟合诊断实验',
  };

  return [
    '先不要同时加入所有正则化。固定数据划分与随机种子，依次只测试数据增强、weight decay、Dropout，并记录最佳 epoch、验证准确率和泛化间隙。这样才能知道哪项改动真正有效。',
    '',
    '下面的曲线是教学模拟，不是真实训练日志；它用来练习“先排边界错误，再做单变量实验”的诊断顺序。',
    '',
    '```interactive-template',
    JSON.stringify(artifact, null, 2),
    '```',
  ].join('\n');
}
