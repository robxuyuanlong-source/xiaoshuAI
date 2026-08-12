interface AuthResponsePayload {
  error?: unknown;
}

const INVALID_AUTH_RESPONSE_MESSAGE = '登录服务返回异常，请刷新页面后重试。';
const UNREACHABLE_AUTH_SERVICE_MESSAGE = '无法连接登录服务，请确认服务已启动后重试。';

/**
 * 校验认证接口响应，并把 HTML 错误页或损坏 JSON 收敛为可执行的用户提示。
 * 成功响应无需向调用方暴露用户数据；失败响应优先保留接口返回的业务错误。
 */
export async function requireSuccessfulAuthResponse(
  response: Response,
  fallbackMessage: string,
) {
  let payload: AuthResponsePayload;
  try {
    payload = (await response.json()) as AuthResponsePayload;
  } catch {
    throw new Error(INVALID_AUTH_RESPONSE_MESSAGE);
  }

  if (!response.ok) {
    const responseMessage =
      typeof payload.error === 'string' ? payload.error.trim() : '';
    throw new Error(responseMessage || fallbackMessage);
  }
}

/** 将 fetch 的连接类异常转换为中文恢复建议，其余业务异常保持原消息。 */
export function getAuthRequestErrorMessage(error: unknown, fallbackMessage: string) {
  if (error instanceof TypeError) {
    return UNREACHABLE_AUTH_SERVICE_MESSAGE;
  }
  return error instanceof Error ? error.message : fallbackMessage;
}
