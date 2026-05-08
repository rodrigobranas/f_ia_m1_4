import type { ErrorRequestHandler, Request, RequestHandler, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { ProviderError, toErrorPayload } from '../lib/httpError';

const SENSITIVE_QUERY_KEYS = new Set(['lat', 'lon', 'latitude', 'longitude']);

declare module 'express-serve-static-core' {
  interface Request {
    requestId?: string;
    startTimeMs?: number;
  }
}

export const requestContextMiddleware: RequestHandler = (req: Request, res: Response, next: NextFunction) => {
  const incoming = req.header('X-Request-Id');
  const requestId = incoming && incoming.trim().length > 0 ? incoming : randomUUID();
  req.requestId = requestId;
  req.startTimeMs = Date.now();
  res.setHeader('X-Request-Id', requestId);
  next();
};

export function sanitizeQueryString(url: string): string {
  const queryIndex = url.indexOf('?');
  if (queryIndex === -1) return url;
  const path = url.slice(0, queryIndex);
  const query = url.slice(queryIndex + 1);
  const params = new URLSearchParams(query);
  const sanitized = new URLSearchParams();
  for (const [key, value] of params.entries()) {
    sanitized.append(key, SENSITIVE_QUERY_KEYS.has(key.toLowerCase()) ? '***' : value);
  }
  const serialized = sanitized.toString();
  return serialized.length > 0 ? `${path}?${serialized}` : path;
}

function logAtLevel(level: 'info' | 'warn' | 'error', payload: Record<string, unknown>): void {
  const line = JSON.stringify({ level, ...payload });
  if (level === 'error') {
    console.error(line);
    return;
  }
  if (level === 'warn') {
    console.warn(line);
    return;
  }
  console.log(line);
}

function levelForStatus(status: number): 'info' | 'warn' | 'error' {
  if (status >= 500) return 'error';
  if (status >= 400) return 'warn';
  return 'info';
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const { status, body } = toErrorPayload(err);
  const route = sanitizeQueryString(req.originalUrl ?? req.url);
  const startedAt = req.startTimeMs ?? Date.now();
  const durationMs = Date.now() - startedAt;
  const providerStatus = err instanceof ProviderError ? err.providerStatus : undefined;

  logAtLevel(levelForStatus(status), {
    msg: 'request_failed',
    route,
    method: req.method,
    status,
    durationMs,
    providerStatus,
    errorCode: body.error,
    errorMessage: err instanceof Error ? err.message : String(err),
    requestId: req.requestId,
  });

  res.status(status).json(body);
};
