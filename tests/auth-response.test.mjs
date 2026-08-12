import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getAuthRequestErrorMessage,
  requireSuccessfulAuthResponse,
} from '../src/lib/authResponse.ts';

test('auth response preserves JSON business errors', async () => {
  const response = Response.json({ error: '用户名或密码错误。' }, { status: 400 });

  await assert.rejects(
    requireSuccessfulAuthResponse(response, '登录失败。'),
    /用户名或密码错误。/,
  );
});

test('auth response replaces HTML error pages with a recoverable message', async () => {
  const response = new Response('<!DOCTYPE html><title>Error</title>', {
    headers: { 'content-type': 'text/html' },
    status: 500,
  });

  await assert.rejects(
    requireSuccessfulAuthResponse(response, '登录失败。'),
    /登录服务返回异常，请刷新页面后重试。/,
  );
});

test('auth request maps network failures to a Chinese service hint', () => {
  assert.equal(
    getAuthRequestErrorMessage(new TypeError('Failed to fetch'), '登录失败。'),
    '无法连接登录服务，请确认服务已启动后重试。',
  );
});
