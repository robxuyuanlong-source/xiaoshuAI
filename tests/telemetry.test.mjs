import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getTelemetryErrorMessage,
  normalizeTelemetryDetails,
} from '../src/lib/telemetry.ts';

test('normalizeTelemetryDetails keeps safe primitives and trims noisy payloads', () => {
  const normalized = normalizeTelemetryDetails({
    attachmentCount: 2,
    emptyValue: undefined,
    errors: ['first', { nested: true }],
    nested: { route: '/api/chat', status: 200 },
    whitespace: '  hello    telemetry  ',
  });

  assert.deepEqual(normalized, {
    attachmentCount: 2,
    errors: ['first', '{"nested":true}'],
    nested: '{"route":"/api/chat","status":200}',
    whitespace: 'hello telemetry',
  });
});

test('getTelemetryErrorMessage extracts useful error text', () => {
  assert.equal(
    getTelemetryErrorMessage(new Error('boom')),
    'boom',
  );
  assert.equal(getTelemetryErrorMessage(' plain failure '), 'plain failure');
  assert.equal(getTelemetryErrorMessage({ message: 'ignored' }), 'Unknown error');
});
