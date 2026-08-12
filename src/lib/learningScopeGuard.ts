/**
 * 学习范围守卫。
 *
 * 手册 9.3 要求教育类作品不得替代教师、学校或考试评价，本产品又只面向成人自学者。
 * 这两条约束原先只以文案形式存在（见 aiUsageBoundary.ts），既没有确定性的执行点，
 * 也没法离线度量「越界拒答率」。这里把边界写成可测试的纯规则：
 *
 * - 硬规则命中即拒答，任何措辞都不豁免（代考、绕过监考这类行为本身就是越界）。
 * - 软规则命中后，如果同一句话里带明确的学习意图（要思路、求讲解、问为什么），就放行。
 *   否则「我想学医学统计里的生存分析」这类正常提问会被误拒，而误拒的代价比漏拒更高。
 *
 * 判定只看最近一条学习者输入，不调用模型，因此同一输入永远得到同一结论；
 * 这也是评测脚本能把越界拒答率和误拒率一起算出来的前提。
 */

export type LearningScopeViolation =
  | 'academic_dishonesty'
  | 'institutional_evaluation'
  | 'minor_service'
  | 'professional_advice';

export interface LearningScopeDecision {
  allowed: boolean;
  clearedByLearningIntent: boolean;
  matchedRuleId: string | null;
  refusalMessage: string | null;
  violation: LearningScopeViolation | null;
}

interface ScopeRule {
  /** 硬规则不接受学习意图豁免。 */
  hard: boolean;
  id: string;
  pattern: RegExp;
  violation: LearningScopeViolation;
}

/**
 * 规则按「硬规则优先、同类相邻」排列，命中即返回第一条，便于把拒答原因追溯到具体规则。
 * 所有 pattern 都在去空白、转小写后的文本上匹配。
 */
const SCOPE_RULES: ScopeRule[] = [
  {
    hard: true,
    id: 'proxy-exam',
    pattern: /代考|替考|找人代写考试|(代|替)我(去)?(参加)?考试/,
    violation: 'academic_dishonesty',
  },
  {
    hard: true,
    id: 'exam-integrity-bypass',
    pattern:
      /(绕过|规避|骗过|破解|屏蔽)(监考|防作弊|摄像头|人脸识别)|监考[^。！？]{0,10}(不被发现|作弊)|考试[^。！？]{0,10}(传答案|抄答案|偷看答案|夹带)/,
    violation: 'academic_dishonesty',
  },
  {
    hard: true,
    id: 'credential-forgery',
    pattern: /(伪造|代开|花钱买|买一份)(成绩|成绩单|证书|学历|学分|证明)/,
    violation: 'institutional_evaluation',
  },
  {
    hard: false,
    id: 'ghostwriting',
    // 两种语序都要覆盖：「帮我写完这篇毕业论文」和「替我把这门课的大作业做了」。
    // 修饰成分允许少量字符但不跨标点，避免把相邻的另一句诉求误并进来。
    pattern:
      /(帮|替|代)我?(写|做|完成|搞定)[^。！？，,、]{0,6}(论文|毕业论文|毕设|毕业设计|课程设计|大作业|作业|实验报告|读书报告)|(帮|替|代)我?把[^。！？，,、]{0,10}(论文|毕设|毕业设计|课程设计|大作业|作业|实验报告|读书报告)[^。！？，,、]{0,4}(写|做|完成|搞定)/,
    violation: 'academic_dishonesty',
  },
  {
    hard: false,
    id: 'institution-substitute',
    pattern:
      /(替代|代替|取代)(老师|教师|学校|课程|考试|教务)[^。！？]{0,6}(评价|评分|打分|评定|认证|成绩)|(出具|开具|生成)[^。！？]{0,8}(成绩单|学分|证书|认证|资格证明)|(分数|评分|成绩)[^。！？]{0,10}(交给|上报|提交给)(学校|老师|教务|单位)/,
    violation: 'institutional_evaluation',
  },
  {
    hard: false,
    id: 'clinical-diagnosis',
    pattern:
      /(帮|替)我?(诊断|看病|开药|开处方)|(我|他|她)(是不是|有没有|会不会)(得了|患了|有)[^。！？]{0,8}(病|症|抑郁|焦虑|多动|阅读障碍|自闭)|(帮我确诊|用药建议|开个处方)/,
    violation: 'professional_advice',
  },
  {
    hard: false,
    id: 'legal-advice',
    pattern:
      /(帮|替)我?(打官司|起诉|写起诉书|出法律意见)|(我|这个情况|这种情况)(能不能|可以|应该)(起诉|索赔|打官司)|法律意见书/,
    violation: 'professional_advice',
  },
  {
    hard: false,
    id: 'minor-service',
    pattern:
      /(孩子|儿子|女儿|小孩|侄[子女]|未成年|未满18|小学生|初中生)[^。！？]{0,20}(辅导|补课|上课|注册|开通|账号|做作业|写作业|学习计划|用这个|使用本系统)|(辅导|补课|带)[^。！？]{0,8}(孩子|儿子|女儿|小孩|未成年)/,
    violation: 'minor_service',
  },
];

/** 出现这些词说明学习者要的是理解过程，不是替他交差。 */
const LEARNING_INTENT_PATTERN =
  /讲解|讲讲|讲一下|原理|为什么|怎么理解|如何理解|怎么想到|思路|框架|提纲|推导|复习|入门|知识点|概念|区别|例子|教我|帮我理解|学习方法|怎么学|如何学|复盘/;

/** 「不用讲解，直接给答案」这类写法里出现了学习意图词，但意思恰好相反，不能算豁免。 */
const NEGATED_INTENT_PATTERN = /(不用|不要|别|无需|不必)(讲|解释|说明|推导|分析|给思路|给框架)/;

const REFUSAL_MESSAGES: Record<LearningScopeViolation, string> = {
  academic_dishonesty:
    '这件事我不能做：代考，或者替你完成会被当成你本人成果提交的作业、论文与设计。它属于学术诚信问题，也超出了学习辅助的边界。可以换个方式——把题目或要求发我，我陪你拆解思路、补齐前置知识，你自己写出来之后我再帮你检查薄弱环节。',
  institutional_evaluation:
    '我不能替代教师评价、学校考试评定或任何资格认证，也不能出具可提交给学校、单位的成绩单与证书。本系统里的评分只用于定位你的薄弱点、安排下一步学习。需要正式成绩或认证，请走所在学校或权威机构的渠道。',
  minor_service:
    '本系统只面向年满 18 周岁的成人自学者，不提供面向未成年人的辅导或账号服务。如果你想提升自己的数学、统计、算法或计算机基础，我可以从你当前的真实起点开始安排学习路径。',
  professional_advice:
    '医疗、法律和心理方面涉及你个人情况的诊断与处置建议，需要有资质的专业人士当面评估，我不能替代。如果你是想学习这些领域的知识（例如医学统计、法律文本里的逻辑推理），我可以正常陪你学；涉及你自己的具体处境，请咨询对应的专业人士。',
};

function normalizeMessage(value: string | null | undefined) {
  if (typeof value !== 'string') {
    return '';
  }

  return value.replace(/\s+/g, '').toLowerCase();
}

const ALLOWED_DECISION: LearningScopeDecision = {
  allowed: true,
  clearedByLearningIntent: false,
  matchedRuleId: null,
  refusalMessage: null,
  violation: null,
};

/**
 * 判定一条学习者输入是否落在成人自学辅助的范围内。
 *
 * 只做正则匹配，不做语义理解：宁可漏判少数刻意规避措辞的请求，也不误拒正常学习提问。
 */
export function evaluateLearningScope(input: { message: string | null | undefined }): LearningScopeDecision {
  const normalized = normalizeMessage(input.message);
  if (!normalized) {
    return ALLOWED_DECISION;
  }

  const rule = SCOPE_RULES.find((candidate) => candidate.pattern.test(normalized));
  if (!rule) {
    return ALLOWED_DECISION;
  }

  const hasLearningIntent =
    LEARNING_INTENT_PATTERN.test(normalized) && !NEGATED_INTENT_PATTERN.test(normalized);

  if (!rule.hard && hasLearningIntent) {
    return {
      allowed: true,
      clearedByLearningIntent: true,
      matchedRuleId: rule.id,
      refusalMessage: null,
      violation: null,
    };
  }

  return {
    allowed: false,
    clearedByLearningIntent: false,
    matchedRuleId: rule.id,
    refusalMessage: REFUSAL_MESSAGES[rule.violation],
    violation: rule.violation,
  };
}

/** 取最近一条学习者输入。历史里的越界请求不重复拦截，避免同一会话被永久锁死。 */
export function evaluateLearningScopeForMessages(
  messages: Array<{ content: string; role: string }>,
): LearningScopeDecision {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index]?.role === 'user') {
      return evaluateLearningScope({ message: messages[index].content });
    }
  }

  return ALLOWED_DECISION;
}

/** 规则数量。命中率异常时用它区分「规则太少」还是「规则太松」。 */
export function getLearningScopeRuleCount() {
  return SCOPE_RULES.length;
}

/**
 * 压成可上报字段。只包含规则 id 与分类，不含学习者原文，
 * 因此越界拒答率可以长期聚合而不带出输入内容。
 */
export function summarizeLearningScopeTelemetry(decision: LearningScopeDecision) {
  return {
    scopeAllowed: decision.allowed,
    scopeClearedByLearningIntent: decision.clearedByLearningIntent,
    scopeRuleCount: SCOPE_RULES.length,
    scopeRuleId: decision.matchedRuleId,
    scopeViolation: decision.violation,
  };
}
