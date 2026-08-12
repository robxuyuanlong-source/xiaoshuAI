import assert from 'node:assert/strict';
import test from 'node:test';
import { getMathKnowledgePointById } from '../src/lib/mathKnowledgeCatalog.ts';
import {
  LEARNING_PLAN_ASSESSMENT_PROMPT,
  LEARNING_PLAN_GENERATOR_PROMPT,
  buildLearningPlanGenerationUserPrompt,
} from '../src/lib/learningPlanPrompts.ts';

function createMemory() {
  return {
    version: 1,
    updatedAt: 0,
    currentLevel: null,
    preferredStyles: [],
    masteredConcepts: [],
    weakPoints: [],
    recentGoals: [],
  };
}

test('learning plan generation prompt includes selected catalog knowledge point', () => {
  const point = getMathKnowledgePointById('g8-linear-function');
  assert.ok(point);

  const prompt = buildLearningPlanGenerationUserPrompt(
    {
      currentLevel: '会画图，但不会解释斜率',
      examFocus: true,
      goal: '我想学习初二数学「一次函数」。',
      knowledgePoint: {
        description: point.description,
        gradeLabel: point.gradeLabel,
        gradeLevel: point.gradeLevel,
        id: point.id,
        outcomes: point.outcomes,
        prerequisites: point.prerequisites,
        stageLabel: point.stageLabel,
        strand: point.strand,
        title: point.title,
      },
      materialsSummary: null,
      timeline: '4 周打基础',
      weeklyHours: 5,
    },
    createMemory(),
  );

  assert.match(prompt, /数据字典知识点：初中 · 初二 · 一次函数/);
  assert.match(prompt, /知识板块：函数/);
  assert.match(prompt, /前置知识：平面直角坐标系和一元一次方程/);
  assert.match(prompt, /每周投入：5 小时/);
});

test('assessment prompt asks for structured student answer controls', () => {
  assert.match(LEARNING_PLAN_ASSESSMENT_PROMPT, /responseFormat/);
  assert.match(LEARNING_PLAN_ASSESSMENT_PROMPT, /single_choice/);
  assert.match(LEARNING_PLAN_ASSESSMENT_PROMPT, /fill_blank/);
  assert.match(LEARNING_PLAN_ASSESSMENT_PROMPT, /short_text 最多 1 题/);
});

test('generation prompt allows non-catalog arbitrary learning plans', () => {
  assert.match(LEARNING_PLAN_GENERATOR_PROMPT, /没有数据字典知识点/);
  assert.match(LEARNING_PLAN_GENERATOR_PROMPT, /成人学习者输入的真实主题和能力目标/);
  assert.match(LEARNING_PLAN_GENERATOR_PROMPT, /不使用年级或未成年人话术/);
});
