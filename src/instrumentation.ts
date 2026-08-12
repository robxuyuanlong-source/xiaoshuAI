import type { Instrumentation } from 'next';
import { logProductionError } from './lib/productionLogger';

export function register() {
  if (process.env.NODE_ENV === 'production') {
    console.info(JSON.stringify({ event: 'server_started', timestamp: new Date().toISOString() }));
  }
}

export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  logProductionError({
    context: {
      routePath: context.routePath,
      routeType: context.routeType,
      routerKind: context.routerKind,
    },
    error,
    method: request.method,
    path: request.path,
  });
};
