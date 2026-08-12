/**
 * 教育场景的 AI 使用边界文案。集中一处维护，保证测评、报告和隐私说明的口径一致：
 * 系统只做学习辅助，不承担教师评价、学校考试评定或资格认证的职责。
 */
export const AI_USAGE_BOUNDARY_COPY = {
  assessment:
    'AI 评分只用于定位薄弱点、安排下一步学习，不替代教师评价、学校考试评定或任何资格认证。若你认为判分有偏差，请以实际作答和权威资料为准，并在下一轮测评中补充说明。',
  plan:
    'AI 生成的阶段计划是可修改的建议，不替代教师、课程大纲或学校教学安排。请结合自身时间与真实课程要求调整。',
  report:
    '本报告只汇总你在本系统内的作答、练习和测评记录，用于自我复盘，不替代教师评价、学校考试评定、学历认证或职业决策依据。重要结论请查阅权威资料或咨询具备资质的专业人士。',
} as const;

export type AiUsageBoundaryScene = keyof typeof AI_USAGE_BOUNDARY_COPY;

export function getAiUsageBoundaryCopy(scene: AiUsageBoundaryScene) {
  return AI_USAGE_BOUNDARY_COPY[scene];
}
