import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAssessmentUncertaintyPolicy } from '../src/lib/assessmentUncertainty.ts';
import { canTransitionAgentWorkflow, summarizeAgentPayload } from '../src/lib/agentWorkflow.ts';
import { getAttachmentValidationError } from '../src/lib/attachmentPolicy.ts';
import { createRequestHash } from '../src/lib/idempotency.ts';
import { normalizeDiagnosisAnswers, scoreLearningDiagnosis } from '../src/lib/learningDiagnosis.ts';
import { executeStructuredModel } from '../src/lib/modelExecution.ts';

test('baseline diagnosis clamps answers and recommends a conservative start', () => {
  const answers = normalizeDiagnosisAnswers({
    conceptConfidence: -2,
    practiceFluency: 1,
    transferConfidence: 9,
  });
  assert.deepEqual(answers, {
    conceptConfidence: 0,
    practiceFluency: 1,
    transferConfidence: 3,
  });
  const result = scoreLearningDiagnosis(answers, 'starting');
  assert.equal(result.readinessScore, 45);
  assert.match(result.recommendedStart, /前置知识/);
});

test('agent workflow exposes legal transitions and redacts sensitive payloads', () => {
  assert.equal(canTransitionAgentWorkflow('diagnosing', 'planning'), true);
  assert.equal(canTransitionAgentWorkflow('planning', 'reporting'), false);
  const summary = summarizeAgentPayload({
    attachment: 'private.pdf',
    goal: '学习统计',
    password: 'never-log-this',
  });
  assert.match(summary, /学习统计/);
  assert.doesNotMatch(summary, /never-log-this|private\.pdf/);
});

test('attachment policy rejects oversized and excessive batches', () => {
  assert.match(getAttachmentValidationError([{ name: 'large.pdf', size: 11 * 1024 * 1024 }]), /10 MB/);
  assert.match(getAttachmentValidationError(new Array(5).fill(null).map((_, index) => ({ name: `${index}.pdf`, size: 1 }))), /最多上传 4/);
});

test('uncertain passing assessment is downgraded to review', () => {
  const evaluation = {
    fatalMisconceptions: [],
    nextActions: [],
    objectives: [],
    overallScore: 90,
    result: 'pass',
    summary: '表现良好。',
  };
  const adjusted = applyAssessmentUncertaintyPolicy(evaluation, 2, 3);
  assert.equal(adjusted.result, 'review');
  assert.match(adjusted.summary, /证据不完整/);
});

test('request hashes are stable across object key order', () => {
  assert.equal(createRequestHash({ goal: 'A', hours: 3 }), createRequestHash({ hours: 3, goal: 'A' }));
});

test('structured model output retries once after invalid JSON', async () => {
  let calls = 0;
  const result = await executeStructuredModel({
    generate: async (repairInstruction) => {
      calls += 1;
      return repairInstruction ? '{"ok":true}' : 'not json';
    },
    normalize: (value) => value && typeof value === 'object' && value.ok === true ? value : null,
  });
  assert.deepEqual(result, { ok: true });
  assert.equal(calls, 2);
});
